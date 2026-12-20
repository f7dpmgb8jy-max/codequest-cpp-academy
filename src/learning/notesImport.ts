// Import av anteckningsbokens sidor från en JSON-fil på enheten. Filen läses
// lokalt och sparas bara i webbläsarens lagring – den skickas ingenstans.
import type { NoteCode, NotePage } from '../content/notes';
import { TOPIC_LABEL } from '../content';
import type { Topic } from '../content/types';
import type { AppState } from '../lib/store';

export type NotesParseResult = { ok: true; pages: NotePage[] } | { ok: false; error: string };

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

function codes(v: unknown): NoteCode[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((c) => c && typeof c === 'object' && typeof c.title === 'string' && typeof c.code === 'string')
    .map((c) => ({ title: c.title, code: c.code, ...(typeof c.stdin === 'string' ? { stdin: c.stdin } : {}), ...(typeof c.output === 'string' ? { output: c.output } : {}) }));
}

export function parseNotesFile(text: string): NotesParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Filen är inte giltig JSON. Kontrollera att det är den exporterade anteckningsfilen.' };
  }
  const list = Array.isArray(data) ? data : data && typeof data === 'object' ? (data as { pages?: unknown }).pages : undefined;
  if (!Array.isArray(list) || list.length === 0) return { ok: false, error: 'Filen innehåller inga anteckningssidor (förväntade en lista "pages").' };
  const pages: NotePage[] = [];
  for (let i = 0; i < list.length; i++) {
    const p = list[i] as Record<string, unknown>;
    const label = p && typeof p.number === 'number' ? `Sida ${p.number}` : `Post ${i + 1}`;
    if (!p || typeof p !== 'object' || typeof p.number !== 'number') return { ok: false, error: `${label} saknar fältet "number".` };
    for (const f of ['title', 'original'] as const) {
      if (typeof p[f] !== 'string') return { ok: false, error: `${label} saknar textfältet "${f}".` };
    }
    pages.push({
      number: p.number,
      title: p.title as string,
      original: p.original as string,
      uncertain: strings(p.uncertain),
      topics: strings(p.topics).filter((t): t is Topic => t in TOPIC_LABEL),
      good: strings(p.good),
      misunderstandings: strings(p.misunderstandings),
      errors: Array.isArray(p.errors) ? p.errors.filter((e) => e && typeof e.what === 'string' && typeof e.why === 'string').map((e) => ({ what: e.what, why: e.why })) : [],
      corrected: codes(p.corrected),
      added: typeof p.added === 'string' ? p.added : '',
      commonMistakes: strings(p.commonMistakes),
      relatedModules: strings(p.relatedModules),
    });
  }
  pages.sort((a, b) => a.number - b.number);
  return { ok: true, pages };
}

/** Ersätter de importerade sidorna om filen är giltig. Vid fel ändras ingenting. */
export function applyNotesImport(s: AppState, text: string): NotesParseResult {
  const r = parseNotesFile(text);
  if (r.ok) s.importedNotes = r.pages;
  return r;
}
