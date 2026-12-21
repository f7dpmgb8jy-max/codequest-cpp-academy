// Projektlogik utan gränssnitt: filnamn, import, export och zip-arkiv.
import { getState, update, type ProjectFile, type WorkshopFile } from '../lib/store';
import type { RunRequest } from '../compiler';

export const MAX_FILES = 30;
export const MAX_FILE_CHARS = 300_000;
const NAME = /^[A-Za-z0-9_][A-Za-z0-9_-]*\.(cpp|cc|h|hpp|txt|md)$/;

export const mainName = (p: Pick<WorkshopFile, 'mainName'>) => p.mainName ?? 'main.cpp';
export const projectFiles = (p: WorkshopFile): ProjectFile[] => [{ name: mainName(p), code: p.code }, ...(p.files ?? [])];

/** null = namnet duger, annars en förklaring. */
export function fileNameError(name: string, taken: string[]): string | null {
  if (!NAME.test(name)) return 'Använd bokstäver a–z, siffror och _ följt av .cpp eller .h, till exempel Enemy.h.';
  if (taken.some((t) => t.toLowerCase() === name.toLowerCase())) return 'Det finns redan en fil med det namnet.';
  return null;
}

/** Bara C++-filer skickas till kompilatorn. Anteckningar i projektet stannar på enheten. */
export function runRequest(p: WorkshopFile): RunRequest {
  const files = (p.files ?? []).filter((f) => /\.(cpp|cc|h|hpp)$/.test(f.name)).map((f) => ({ name: f.name, code: f.code }));
  return { code: p.code, stdin: p.stdin, ...(files.length ? { files } : {}) };
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function addProject(p: Partial<WorkshopFile> & { name: string; code: string }): string {
  const id = newId();
  update((s) => {
    s.workshop.unshift({ stdin: '', ...p, id, updatedAt: new Date().toISOString() });
  });
  return id;
}

export const findProject = (id: string) => getState().workshop.find((x) => x.id === id);

export function patchProject(id: string, p: Partial<WorkshopFile>) {
  update((s) => {
    const f = s.workshop.find((x) => x.id === id);
    if (f) Object.assign(f, p, { updatedAt: new Date().toISOString() });
  });
}

export function looksUnreal(code: string): boolean {
  return /\b(UCLASS|UPROPERTY|UFUNCTION|GENERATED_BODY|USTRUCT|UENUM)\s*\(|#include\s+"(CoreMinimal|[\w/]+\.generated)\.h"|\bSuper::\w+/.test(code);
}

// ---------- Export ----------

const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'projekt';

export interface ProjectExport {
  app: 'codequest-projekt';
  version: 1;
  project: Omit<WorkshopFile, 'id' | 'updatedAt'>;
}

export function exportProject(p: WorkshopFile): string {
  const { id: _id, updatedAt: _u, ...project } = p;
  return JSON.stringify({ app: 'codequest-projekt', version: 1, project } satisfies ProjectExport, null, 1);
}

/** Import är data från en fil och kan vara vad som helst: allt kontrolleras innan det sparas. */
export function parseProject(text: string): Partial<WorkshopFile> & { name: string; code: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Filen går inte att läsa som ett projekt.');
  }
  const e = raw as Partial<ProjectExport>;
  if (!e || e.app !== 'codequest-projekt' || !e.project || typeof e.project !== 'object') throw new Error('Filen är inte ett CodeQuest-projekt.');
  const p = e.project as unknown as Record<string, unknown>;
  const str = (v: unknown, max = MAX_FILE_CHARS) => (typeof v === 'string' ? v.slice(0, max) : '');
  if (typeof p.code !== 'string') throw new Error('Projektet saknar kod.');
  const main = typeof p.mainName === 'string' && NAME.test(p.mainName) ? p.mainName : 'main.cpp';
  const taken = [main];
  const files: ProjectFile[] = [];
  for (const f of Array.isArray(p.files) ? p.files.slice(0, MAX_FILES) : []) {
    if (!f || typeof f.name !== 'string' || typeof f.code !== 'string' || fileNameError(f.name, taken)) continue;
    taken.push(f.name);
    files.push({ name: f.name, code: str(f.code) });
  }
  const tests = (Array.isArray(p.tests) ? p.tests.slice(0, 50) : [])
    .filter((t) => t && typeof t.expected === 'string')
    .map((t) => ({ name: str(t.name, 80), stdin: str(t.stdin, 5000), expected: str(t.expected, 20_000) }));
  return {
    name: str(p.name, 80) || 'Importerat projekt', code: str(p.code), mainName: main, stdin: str(p.stdin, 5000), files, tests,
    folder: str(p.folder, 40), kind: p.kind === 'unreal' ? 'unreal' : 'cpp', plan: str(p.plan, 50_000), docs: str(p.docs, 50_000),
  };
}

/** Delar upp klistrad text från till exempel Claude Code i filer. Filnamnet tas från raden före kodblocket eller från en kommentar i det. */
export function splitPasted(text: string): ProjectFile[] {
  const out: ProjectFile[] = [];
  const put = (name: string, code: string) => {
    const base = name.split('/').pop()!;
    if (NAME.test(base) && !out.some((f) => f.name === base)) out.push({ name: base, code: code.replace(/^\n+/, '').trimEnd() + '\n' });
  };
  const file = /[\w/.-]+\.(?:cpp|cc|hpp|h)\b/g;
  for (const m of text.matchAll(/^[ \t]*```[a-zA-Z+]*[ \t]*\n([\s\S]*?)^[ \t]*```/gm)) {
    const before = text.slice(0, m.index).trimEnd().split('\n').at(-1) ?? '';
    const named = [...new Set(before.match(file) ?? [])];
    const inner = m[1].match(/^\s*\/\/\s*(?:fil|file)?:?\s*([\w/.-]+\.(?:cpp|cc|h|hpp))\s*$/im)?.[1];
    put((named.length === 1 ? named[0] : undefined) ?? inner ?? (out.length ? '' : 'main.cpp'), m[1]);
  }
  if (out.length) return out;
  const parts = text.split(/^\s*\/\/\s*(?:=+\s*)?(?:fil|file):\s*([\w/.-]+\.(?:cpp|cc|h|hpp)).*$/im);
  for (let i = 1; i < parts.length; i += 2) put(parts[i], parts[i + 1]);
  return out.length ? out : [{ name: 'main.cpp', code: text }];
}

export function joinFiles(files: ProjectFile[]): string {
  return files.map((f) => `// fil: ${f.name}\n${f.code.trimEnd()}\n`).join('\n');
}

// ---------- Zip (utan komprimering) ----------

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function zip(files: ProjectFile[]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const header = (sig: number, size: number, fields: [number, 2 | 4][]) => {
    const b = new Uint8Array(size);
    const v = new DataView(b.buffer);
    v.setUint32(0, sig, true);
    let p = 4;
    for (const [val, w] of fields) {
      if (w === 2) v.setUint16(p, val, true);
      else v.setUint32(p, val, true);
      p += w;
    }
    return b;
  };
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = enc.encode(f.code);
    const crc = crc32(data);
    // Flagga 0x800: filnamn i UTF-8. Datum 1980-01-01, eftersom arkivet inte ska bero på när det skapas.
    const common: [number, 2 | 4][] = [[0x800, 2], [0, 2], [0, 2], [33, 2], [crc, 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]];
    const local = header(0x04034b50, 30, [[20, 2], ...common]);
    chunks.push(local, name, data);
    central.push(header(0x02014b50, 46, [[20, 2], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]]), name);
    offset += local.length + name.length + data.length;
  }
  const size = central.reduce((n, c) => n + c.length, 0);
  const all = [...chunks, ...central, header(0x06054b50, 22, [[0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [offset, 4], [0, 2]])];
  const out = new Uint8Array(all.reduce((n, c) => n + c.length, 0));
  let p = 0;
  for (const c of all) {
    out.set(c, p);
    p += c.length;
  }
  return out;
}

export function download(name: string, data: BlobPart, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

export function downloadProject(p: WorkshopFile, as: 'zip' | 'json' | 'fil') {
  if (as === 'json') download(`${slug(p.name)}.codequest.json`, exportProject(p), 'application/json');
  else if (as === 'fil') download(mainName(p), p.code, 'text/plain');
  else download(`${slug(p.name)}.zip`, zip([...projectFiles(p), ...(p.docs ? [{ name: 'LASMIG.md', code: p.docs }] : [])]), 'application/zip');
}
