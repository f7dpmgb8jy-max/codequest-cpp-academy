import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { compactDiff, diffCode } from '../../src/intel/diff';
import { migrate, SCHEMA_VERSION, type WorkshopFile } from '../../src/lib/store';
import { exportProject, fileNameError, looksUnreal, parseProject, runRequest, splitPasted, zip, joinFiles } from '../../src/studio/project';

const P: WorkshopFile = { id: 'a', name: 'Mitt spel', code: 'int main(){}', stdin: '1', updatedAt: 'x', files: [{ name: 'Enemy.h', code: 'struct Enemy{};' }, { name: 'plan.md', code: 'hemligt' }] };
afterEach(() => void vi.unstubAllGlobals());

describe('projekt', () => {
  test('bara kodfiler skickas till kompilatorn', () => {
    expect(runRequest(P).files).toEqual([{ name: 'Enemy.h', code: 'struct Enemy{};' }]);
    expect(runRequest({ ...P, files: undefined })).toEqual({ code: 'int main(){}', stdin: '1' });
  });
  test('filnamn: sökvägar, okända ändelser och dubbletter stoppas', () => {
    for (const bad of ['../x.cpp', 'a b.cpp', 'x.exe', '', '.cpp', 'å.cpp']) expect(fileNameError(bad, [])).toBeTruthy();
    expect(fileNameError('enemy.h', ['Enemy.h'])).toMatch(/redan/);
    expect(fileNameError('Player_2.cpp', ['main.cpp'])).toBeNull();
  });
  test('export och import ger samma projekt', () => {
    const back = parseProject(exportProject(P));
    expect(back).toMatchObject({ name: 'Mitt spel', code: P.code, stdin: '1', files: P.files });
  });
  test('import: skräp ger ett begripligt fel och farliga namn släpps inte in', () => {
    for (const bad of ['{', '[]', 'null', '{"app":"annat"}', '{"app":"codequest-projekt","project":{}}']) expect(() => parseProject(bad)).toThrow(/Filen|Projektet/);
    const p = parseProject(JSON.stringify({ app: 'codequest-projekt', project: { code: 'x', name: 5, files: [{ name: '../../etc/x.cpp', code: '' }, null, { name: 'ok.h', code: 'y' }, { name: 'OK.h', code: 'z' }], kind: '<script>' } }));
    expect(p.files).toEqual([{ name: 'ok.h', code: 'y' }]);
    expect(p.kind).toBe('cpp');
    expect(p.name).toBe('Importerat projekt');
  });
  test('zip-arkivet går att packa upp med ett vanligt program', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cq-zip-'));
    writeFileSync(join(dir, 'p.zip'), zip([{ name: 'main.cpp', code: 'cout << "åäö";\n' }, { name: 'Enemy.h', code: '' }]));
    execFileSync('python3', ['-I', '-m', 'zipfile', '-e', join(dir, 'p.zip'), dir]);
    expect(readFileSync(join(dir, 'main.cpp'), 'utf8')).toBe('cout << "åäö";\n');
    expect(readFileSync(join(dir, 'Enemy.h'), 'utf8')).toBe('');
  });
  test('klistrad kod från Claude delas upp i filer', () => {
    const t = 'Här är koden:\n\n### Enemy.h\n```cpp\n#pragma once\n```\n\n**src/main.cpp**\n```cpp\nint main() {}\n```\nKlart!';
    expect(splitPasted(t)).toEqual([{ name: 'Enemy.h', code: '#pragma once\n' }, { name: 'main.cpp', code: 'int main() {}\n' }]);
    expect(splitPasted(joinFiles([{ name: 'main.cpp', code: 'a\n' }, { name: 'b.h', code: 'b\n' }]))).toEqual([{ name: 'main.cpp', code: 'a\n' }, { name: 'b.h', code: 'b\n' }]);
    expect(splitPasted('int main() {}')).toEqual([{ name: 'main.cpp', code: 'int main() {}' }]);
  });
  test('inklistrat svar: filnamnet hittas i kommentar, fetstil och löpande text före kodblocket', () => {
    for (const before of ['// Enemy.h', '**Enemy.h**', 'Fil: `src/Enemy.h` (ändrad)', 'Här är nya Enemy.h:\n', '#### 2. Enemy.h'])
      expect(splitPasted(`Hej!\n\n${before}\n\`\`\`cpp\nint x;\n\`\`\`\nKlart.`), before).toEqual([{ name: 'Enemy.h', code: 'int x;\n' }]);
    // Två namn på raden är tvetydigt: hellre main.cpp, som användaren ser i jämförelsen, än en gissning.
    expect(splitPasted('Enemy.h och Enemy.cpp\n```cpp\nint x;\n```')[0].name).toBe('main.cpp');
  });
  test('Unreal-kod känns igen, vanlig C++ gör det inte', () => {
    expect(looksUnreal('UCLASS()\nclass AEnemy')).toBe(true);
    expect(looksUnreal('void A::BeginPlay(){ Super::BeginPlay(); }')).toBe(true);
    expect(looksUnreal('#include <iostream>\nclass Enemy { void Tick(); };')).toBe(false);
  });
});

describe('jämförelse', () => {
  test('visar ändrade rader med rätt radnummer', () => {
    const d = diffCode('a\nb\nc\nd', 'a\nx\nc\nd\ne');
    expect(d.filter((r) => r.type !== 'same')).toEqual([{ type: 'del', text: 'b', a: 2 }, { type: 'add', text: 'x', b: 2 }, { type: 'add', text: 'e', b: 5 }]);
    expect(d.at(-2)).toEqual({ type: 'same', text: 'd', a: 4, b: 4 });
  });
  test('lika text ger ingen ändring, och stora filer går fort', () => {
    expect(diffCode('a\nb', 'a\nb').every((r) => r.type === 'same')).toBe(true);
    const big = Array.from({ length: 3000 }, (_, i) => `rad ${i}`);
    const t = performance.now();
    const d = diffCode(big.join('\n'), [...big].reverse().join('\n'));
    expect(performance.now() - t).toBeLessThan(1500);
    expect(d.filter((r) => r.type !== 'add')).toHaveLength(3000);
  });
  test('kompakt vy hoppar över oförändrade rader', () => {
    const a = Array.from({ length: 50 }, (_, i) => String(i));
    const b = [...a];
    b[25] = 'ny';
    const c = compactDiff(diffCode(a.join('\n'), b.join('\n')));
    expect(c.length).toBeLessThan(10);
    expect(c.some((r) => r?.text === 'ny')).toBe(true);
  });
});

describe('uppgradering från 2.1', () => {
  test('gamla program, framsteg och inställningar är oförändrade, nya fält får startvärden', () => {
    const old = { version: SCHEMA_VERSION, xp: 420, workshop: [{ id: 'q', name: 'Program 1', code: 'x', stdin: '', updatedAt: 'y' }], lessonsDone: { a: 'b' }, notes: [{ id: 'n' }], settings: { theme: 'light', fontSize: 18 }, course: { done: { k: 'd' }, startedAt: 's', checks: {} } };
    const m = migrate(structuredClone(old));
    expect(m).toMatchObject(old);
    expect(m.debug).toEqual({});
    expect(m.settings).toMatchObject({ theme: 'light', localAi: { on: false, model: null }, explainStyle: 'niva' });
  });
});

describe('lagring', () => {
  const fake = (init: Record<string, string>) => {
    const data = new Map(Object.entries(init));
    return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
  };
  test('en trasig sparfil läggs undan i stället för att gå förlorad', async () => {
    const ls = fake({ 'codequest:v1': '{"version":2,"xp":99' });
    vi.stubGlobal('localStorage', ls);
    vi.resetModules();
    const m = await import('../../src/lib/store');
    expect(m.getState().xp).toBe(0);
    expect(ls.data.get(m.BROKEN_KEY)).toBe('{"version":2,"xp":99');
  });
  test('full lagring meddelas direkt', async () => {
    const ls = { ...fake({}), setItem: () => { throw new Error('QuotaExceeded'); } };
    vi.stubGlobal('localStorage', ls);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.resetModules();
    const m = await import('../../src/lib/store');
    m.update((s) => void (s.xp = 1));
    m.flushSave();
    expect(m.getSaveError()).toMatch(/full/);
  });
});

describe('stoppa en körning', () => {
  test('ger inget resultat och provar inte nästa tjänst', async () => {
    const f = vi.fn((_u: string, init: RequestInit) => new Promise((_r, rej) => init.signal!.addEventListener('abort', () => rej(new DOMException('x', 'AbortError')))));
    vi.stubGlobal('fetch', f);
    const { runCode } = await import('../../src/compiler');
    const { classifyResult } = await import('../../src/compiler/classify');
    const c = new AbortController();
    const p = runCode({ code: 'int main(){while(true);}', stdin: '' }, c.signal);
    await Promise.resolve();
    c.abort();
    const r = await p;
    expect(r).toMatchObject({ phase: 'service', stopped: true, stdout: '' });
    expect(classifyResult(r).kind).toBe('stopped');
    expect(f).toHaveBeenCalledTimes(1);
  });
});
