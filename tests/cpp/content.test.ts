// Verifierar allt innehåll mot en riktig kompilator (g++ lokalt):
// facit för förutse-output, referenslösningar mot testfall, att felkod verkligen är fel,
// ifyllda luckor, sorterade rader, kodanalys (trace), visualiseringar och lektionernas kodexempel.
import { availableParallelism } from 'node:os';
import { describe, test, expect, afterAll, vi } from 'vitest';
import { MODULES, ALL_EXERCISES } from '../../src/content/index';
import { GENERATORS } from '../../src/content/generators';
import { PROJECTS } from '../../src/content/projects';
import { NOTE_PAGES } from '../../src/content/notes';
import { REFERENCE } from '../../src/content/reference';
import { compareOutput, normalizeOutput, checkRequirements } from '../../src/compiler/grading';
import { wrapProgram } from '../../src/compiler';
import { assembleOrder } from '../../src/components/exercises/orderUtil';
import type { Exercise, TestCase } from '../../src/content/types';
import { runLocal, cleanup } from './harness';
import { PROJECT_SOLUTIONS } from './projectSolutions';
import { MISSIONS, CHAPTERS } from '../../src/content/missions';
import { DIAGNOSTIC, diagnosticChapter } from '../../src/content/diagnostic';
import { findModule } from '../../src/content/index';
import { VISUALIZATIONS } from '../../src/content/visualizations';
import { REVIEW_EXERCISES } from '../../src/content/reviews';
import { MATH_MODULES } from '../../src/content/math';
import { QUICK_EXERCISES } from '../../src/content/quick';
import { sameCode, tilesCorrect } from '../../src/learning/answers';

afterAll(cleanup);

// Testerna delar på kärnorna, så ett enskilt test kan få vänta länge på sin tur.
vi.setConfig({ testTimeout: 600_000, maxConcurrency: 8 });
const PARALLEL = Math.max(1, availableParallelism());

async function expectTests(code: string, tests: TestCase[], label: string) {
  for (const t of tests) {
    const r = await runLocal(code, t.stdin ?? '');
    expect(r.compileErrors, `${label}: kompilerar`).toBe('');
    expect(r.timedOut, `${label}: tidsgräns`).toBe(false);
    const c = compareOutput(t, r.stdout);
    expect(c.passed, `${label} stdin=${JSON.stringify(t.stdin)}: ${c.detail}\n--- output:\n${r.stdout}`).toBe(true);
  }
}

async function failsSomeTest(code: string, tests: TestCase[], reqs: Exercise extends { requires?: infer R } ? R : never) {
  const r0 = await runLocal(code, tests[0]?.stdin ?? '');
  if (!r0.compiled) return true;
  if (reqs && checkRequirements(code, reqs as never).some((x) => !x.ok)) return true;
  for (const t of tests) {
    const r = await runLocal(code, t.stdin ?? '');
    if (r.timedOut || !compareOutput(t, r.stdout).passed) return true;
  }
  return false;
}

function fillCode(code: string, answers: string[][]) {
  let i = 0;
  return code.replace(/___/g, () => answers[i++][0]);
}

/** Kör flera kodbitar i samma program (varsitt block) och ger utskriften från var och en. */
async function runParts(setup: string, parts: string[], label: string): Promise<string[]> {
  const body = parts.map((p) => `{\n${p}\n}\ncout << "@@";`).join('\n');
  const r = await runLocal(wrapProgram(`${setup}\ncout << boolalpha;\n${body}`));
  expect(r.compiled, `${label}: ${r.compileErrors}`).toBe(true);
  expect(r.timedOut, label).toBe(false);
  return r.stdout.split('@@').slice(0, parts.length).map((x) => x.trim());
}

const tilesProgram = (ex: { before?: string; after?: string }, row: string[]) => wrapProgram([ex.before, row.join(' '), ex.after].filter((x) => x !== undefined).join('\n'));

/** Vilken sorts bricka det är: bara lika sorter är rimliga att förväxla. */
const tileClass = (t: string) => (t === ';' ? 'slut' : /^[^\w"'\s]+$/.test(t) ? 'tecken' : 'ord');

/** Distraktorer som ger samma utskrift för just de här värdena. */
const sameOutput: string[] = [];
/** Granskade för hand: svaret är ändå fel enligt uppgiftstexten (t.ex. > i stället för "minst"). */
const SAME_OUTPUT_OK: string[] = [
  'gen-tiles-logik', // guld > gränsen: "minst" betyder >=
  'gen-tiles-char', // val = 'k' och || 'K' är alltid sanna, det är just felet som tränas
];

async function verifyExercise(ex: Exercise) {
  switch (ex.kind) {
    case 'match': {
      expect(ex.pairs.length, ex.id).toBeGreaterThanOrEqual(3);
      expect(new Set(ex.pairs.map((p) => p.left)).size, `${ex.id} unika vänstersidor`).toBe(ex.pairs.length);
      expect(new Set(ex.pairs.map((p) => p.right)).size, `${ex.id} unika högersidor`).toBe(ex.pairs.length);
      if (ex.check) {
        const out = await runParts('', ex.pairs.map((p) => (ex.check === 'value' ? `cout << (${p.left});` : p.left)), ex.id);
        expect(out, `${ex.id} facit`).toEqual(ex.pairs.map((p) => p.right));
      }
      break;
    }
    case 'tiles': {
      expect(ex.distractors.length, ex.id).toBeGreaterThan(0);
      if (ex.expectedOutput === undefined) break;
      const want = normalizeOutput(ex.expectedOutput);
      for (const row of [ex.answer, ...(ex.alternatives ?? [])]) {
        const r = await runLocal(tilesProgram(ex, row), ex.stdin ?? '');
        expect(r.compileErrors, `${ex.id} ${row.join(' ')}`).toBe('');
        expect(normalizeOutput(r.stdout), `${ex.id} facit`).toBe(want);
      }
      // En distraktor på en plats där den passar får inte ge ett lika bra program som räknas som fel.
      for (const d of ex.distractors) {
        for (let i = 0; i < ex.answer.length; i++) {
          if (tileClass(d) !== tileClass(ex.answer[i])) continue;
          const row = ex.answer.map((t, k) => (k === i ? d : t));
          if (tilesCorrect(ex, row)) continue;
          const r = await runLocal(tilesProgram(ex, row), ex.stdin ?? '');
          const same = r.compiled && !r.timedOut && normalizeOutput(r.stdout) === want;
          if (same) sameOutput.push(`${ex.id}: ${row.join(' ')}`);
          expect(same && !SAME_OUTPUT_OK.includes(ex.generator ?? ex.id), `${ex.id}: "${row.join(' ')}" ger samma resultat men räknas som fel`).toBe(false);
        }
      }
      break;
    }
    case 'tapline': {
      const rows = ex.code.split('\n');
      expect(rows[ex.line - 1]?.trim(), `${ex.id} rad ${ex.line}`).toBeTruthy();
      expect(sameCode(rows[ex.line - 1], ex.fixed), `${ex.id}: rättningen är samma som felet`).toBe(false);
      const want = normalizeOutput(ex.expectedOutput);
      const good = await runLocal(wrapProgram(rows.map((l, i) => (i === ex.line - 1 ? ex.fixed : l)).join('\n')), ex.stdin ?? '');
      expect(good.compileErrors, `${ex.id} rättad`).toBe('');
      expect(normalizeOutput(good.stdout), `${ex.id} rättad`).toBe(want);
      const bad = await runLocal(wrapProgram(ex.code), ex.stdin ?? '');
      expect(bad.compiled && !bad.timedOut && normalizeOutput(bad.stdout) === want, `${ex.id}: felkoden ger redan rätt svar`).toBe(false);
      break;
    }
    case 'blitz': {
      expect(ex.statements.length, ex.id).toBeGreaterThanOrEqual(4);
      expect(new Set(ex.statements.map((s) => s.text)).size, `${ex.id} unika påståenden`).toBe(ex.statements.length);
      const exprs = ex.statements.filter((s) => s.check && 'expr' in s.check);
      if (exprs.length) {
        const out = await runParts(ex.code ?? '', exprs.map((s) => `cout << bool(${(s.check as { expr: string }).expr});`), ex.id);
        exprs.forEach((s, i) => expect(out[i], `${ex.id}: ${s.text}`).toBe(String(s.answer)));
      }
      const codes = ex.statements.filter((s) => s.check && 'code' in s.check);
      if (codes.length) {
        // boolalpha stängs av: påståenden om utskrift gäller vanlig cout.
        const out = await runParts('', codes.map((s) => `cout << noboolalpha;\n${(s.check as { code: string }).code}`), ex.id);
        codes.forEach((s, i) => expect(out[i] === (s.check as { output: string }).output, `${ex.id}: ${s.text} (gav ${out[i]})`).toBe(s.answer));
      }
      break;
    }
    case 'recall': {
      const isFunction = ex.expectedOutput === undefined;
      const r = await runLocal(isFunction ? `#include <iostream>\nusing namespace std;\n${ex.code}\nint main() { return 0; }` : wrapProgram(ex.code), ex.stdin ?? '');
      expect(r.compiled, `${ex.id}: ${r.compileErrors}`).toBe(true);
      if (!isFunction) expect(normalizeOutput(r.stdout), `${ex.id} facit`).toBe(normalizeOutput(ex.expectedOutput!));
      break;
    }
    case 'predict': {
      const r = await runLocal(wrapProgram(ex.code), ex.stdin ?? '');
      expect(r.compileErrors, ex.id).toBe('');
      expect(normalizeOutput(r.stdout), `${ex.id} facit`).toBe(normalizeOutput(ex.expected));
      break;
    }
    case 'write': {
      expect(ex.tests.length, ex.id).toBeGreaterThan(0);
      await expectTests(ex.solution, ex.tests, `${ex.id} lösning`);
      const reqs = checkRequirements(ex.solution, ex.requires);
      expect(reqs.filter((r) => !r.ok).map((r) => r.req.label), `${ex.id} kodkrav i lösningen`).toEqual([]);
      break;
    }
    case 'fix': {
      await expectTests(ex.solution, ex.tests, `${ex.id} lösning`);
      expect(checkRequirements(ex.solution, ex.requires).every((r) => r.ok), `${ex.id} kodkrav`).toBe(true);
      expect(await failsSomeTest(ex.code, ex.tests, ex.requires as never), `${ex.id}: felkoden ska inte klara testerna`).toBe(true);
      if (ex.bugLines?.length) {
        const lines = ex.bugLines.map((n) => ex.code.split('\n')[n - 1]);
        lines.forEach((line, i) => {
          expect(line, `${ex.id} bugLine ${ex.bugLines![i]}`).toBeDefined();
          expect(line.trim(), `${ex.id} bugLine ${ex.bugLines![i]} är tom`).not.toBe('');
        });
        // Ett syntaxfel kan sitta på en klammer (saknat ;). Ett logikfel ska peka på minst en rad med kod.
        if (ex.kind !== 'fix' || ex.variant !== 'syntax') {
          expect(lines.some((l) => l.trim().replace(/[{};]/g, '') !== ''), `${ex.id}: felraderna ${ex.bugLines} är bara klamrar`).toBe(true);
        }
      }
      break;
    }
    case 'review': {
      if (ex.solution && ex.tests) {
        await expectTests(ex.solution, ex.tests, `${ex.id} lösning`);
        expect(await failsSomeTest(ex.code, ex.tests, undefined as never), `${ex.id}: AI-koden ska ha fel`).toBe(true);
      }
      expect(ex.statements.some((s) => s.correct), ex.id).toBe(true);
      break;
    }
    case 'fill': {
      expect((ex.code.match(/___/g) ?? []).length, `${ex.id} antal luckor`).toBe(ex.answers.length);
      if (ex.expectedOutput !== undefined) {
        const r = await runLocal(wrapProgram(fillCode(ex.code, ex.answers)), ex.stdin ?? '');
        expect(r.compileErrors, ex.id).toBe('');
        expect(normalizeOutput(r.stdout), `${ex.id} facit`).toBe(normalizeOutput(ex.expectedOutput));
      }
      break;
    }
    case 'order': {
      if (ex.expectedOutput !== undefined) {
        const orders = [ex.lines.map((_, i) => i), ...(ex.alternatives ?? [])];
        for (const o of orders) {
          const code = assembleOrder(o.map((i) => ex.lines[i]));
          const r = await runLocal(wrapProgram(code), ex.stdin ?? '');
          expect(r.compileErrors, `${ex.id} ${o}`).toBe('');
          expect(normalizeOutput(r.stdout), `${ex.id} ordning ${o}`).toBe(normalizeOutput(ex.expectedOutput));
        }
      }
      break;
    }
    case 'trace': {
      // Lägger in en utskrift efter rad N för rader med etiketten "Efter rad N".
      const lines = ex.code.split('\n');
      for (const row of ex.rows) {
        const m = /Efter rad (\d+)/.exec(row.label);
        if (!m) continue;
        const n = Number(m[1]);
        const instrumented = [...lines.slice(0, n), `cout << "@@" << ${row.variable} << "@@" << endl; return 0;`, ...lines.slice(n)].join('\n');
        const r = await runLocal(wrapProgram(instrumented));
        expect(r.compileErrors, `${ex.id} ${row.label}`).toBe('');
        const got = /@@(.*)@@/.exec(r.stdout)?.[1];
        expect(got, `${ex.id} ${row.label} ${row.variable}`).toBe(row.answer);
      }
      break;
    }
    case 'visualize': {
      const r = await runLocal(wrapProgram(ex.code), ex.stdin ?? '');
      expect(r.compileErrors, ex.id).toBe('');
      const last = ex.steps[ex.steps.length - 1];
      expect(normalizeOutput(last.output), `${ex.id} visualiseringens output`).toBe(normalizeOutput(r.stdout));
      ex.steps.forEach((s) => expect(s.line <= ex.code.split('\n').length, `${ex.id} steg-rad`).toBe(true));
      ex.checkpoints.forEach((c) => expect(c.atStep < ex.steps.length, `${ex.id} checkpoint`).toBe(true));
      break;
    }
    case 'mcq':
      expect(ex.correct.length, ex.id).toBeGreaterThan(0);
      ex.correct.forEach((c) => expect(c < ex.options.length, ex.id).toBe(true));
      break;
    case 'explain':
      expect(ex.checklist.length, ex.id).toBeGreaterThan(0);
      break;
  }
}

test('unika id:n', () => {
  const ids = ALL_EXERCISES.map((e) => e.id);
  expect(ids.length).toBe(new Set(ids).size);
});

for (const m of MODULES) {
  describe.concurrent(`${m.id} ${m.title}`, () => {
    for (const ex of m.exercises) {
      test(`${ex.id} (${ex.kind}) ${ex.title}`, () => verifyExercise(ex));
    }
    for (const l of m.lessons) {
      test(`lektion ${l.id}: kodexempel kompilerar`, async () => {
        const blocks = [...l.body.matchAll(/```cpp\n([\s\S]*?)```/g)].map((x) => x[1]);
        for (const b of blocks) {
          const r = await runLocal(wrapProgram(b), '1\n2\n3\n0\nq\n');
          expect(r.compileErrors, `${l.id}:\n${b}`).toBe('');
        }
      });
    }
  });
}

describe.concurrent('generatorer', () => {
  for (const g of GENERATORS) {
    test(`${g.id}: 25 frön ger korrekt facit`, async () => {
      const seeds = Array.from({ length: 25 }, (_, i) => i + 1);
      // Några frön åt gången: kompileringen är det som tar tid.
      await Promise.all(
        Array.from({ length: PARALLEL }, async () => {
          for (let seed = seeds.shift(); seed !== undefined; seed = seeds.shift()) {
            const ex = g.make(seed * 7919);
            expect(ex.generator).toBe(g.id);
            await verifyExercise(ex);
          }
        }),
      );
    });
  }
});

describe.concurrent('spelmatematik', () => {
  for (const m of MATH_MODULES) {
    for (const ex of m.exercises) {
      test(`${ex.id} (${ex.kind}) ${ex.title}`, () => verifyExercise(ex));
    }
    for (const l of m.lessons) {
      test(`lektion ${l.id}: kodexempel kompilerar`, async () => {
        const blocks = [...l.body.matchAll(/```cpp\n([\s\S]*?)```/g)].map((x) => x[1]);
        expect(blocks.length, l.id).toBeGreaterThan(0);
        for (const b of blocks) {
          const r = await runLocal(wrapProgram(b));
          expect(r.compileErrors, `${l.id}:\n${b}`).toBe('');
        }
      });
    }
  }
});

describe.concurrent('snabbövningar', () => {
  for (const ex of QUICK_EXERCISES) test(`${ex.id} (${ex.kind}) ${ex.title}`, () => verifyExercise(ex));
});

describe.concurrent('granskning', () => {
  for (const ex of REVIEW_EXERCISES) {
    test(`${ex.id} (${ex.kind}) ${ex.title}`, async () => {
      await verifyExercise(ex);
      if (ex.kind === 'review') expect(ex.bugLines.length, ex.id).toBeGreaterThan(0);
      // Kodexemplen i jämförelserna kompilerar (funktioner får ett tomt main).
      for (const [, b] of ex.prompt.matchAll(/```cpp\n([\s\S]*?)```/g)) {
        const isFunc = /^\w[\w<>&:]*\s+\w+\([^)]*\)\s*\{/m.test(b);
        const code = isFunc ? `#include <iostream>\n#include <vector>\nusing namespace std;\n${b}\nint main() { return 0; }` : wrapProgram(b);
        const r = await runLocal(code);
        expect(r.compileErrors, `${ex.id}:\n${b}`).toBe('');
      }
    });
  }
});

describe.concurrent('visualiseringar', () => {
  test('13 begrepp finns', () => {
    expect(VISUALIZATIONS.map((v) => v.id)).toHaveLength(13);
    expect(new Set(VISUALIZATIONS.map((v) => v.id)).size).toBe(13);
  });
  for (const v of VISUALIZATIONS) {
    test(`${v.id}: sista stegets utskrift = g++`, async () => {
      await verifyExercise(v);
      // Varje steg pekar på en rad med kod (inte en tom rad).
      const lines = v.code.split('\n');
      v.steps.forEach((s, i) => expect(lines[s.line - 1]?.trim(), `${v.id} steg ${i} rad ${s.line}`).toBeTruthy());
    });
  }
});

describe.concurrent('projekt', () => {
  for (const p of PROJECTS) {
    test(`${p.id}: referenslösning klarar alla delmål`, async () => {
      const sol = PROJECT_SOLUTIONS[p.id];
      expect(sol, `${p.id} saknar referenslösning`).toBeTruthy();
      for (const ms of p.milestones) {
        await expectTests(sol, ms.tests, `${p.id}/${ms.id}`);
        const reqs = checkRequirements(sol, ms.requires);
        expect(reqs.filter((r) => !r.ok).map((r) => r.req.label), `${p.id}/${ms.id} kodkrav`).toEqual([]);
      }
    });
  }
});

describe.concurrent('mina anteckningar', () => {
  // Transkriptionen är privat (notes.private.ts, inte incheckad) och kan saknas, t.ex. i CI.
  if (!NOTE_PAGES.length) test.skip('ingen privat transkription finns', () => {});
  for (const page of NOTE_PAGES) {
    test(`sida ${page.number}: korrigerad kod kompilerar och ger angiven output`, async () => {
      for (const ex of page.corrected) {
        const r = await runLocal(wrapProgram(ex.code), ex.stdin ?? '');
        expect(r.compileErrors, `sida ${page.number}: ${ex.title}`).toBe('');
        if (ex.output !== undefined) expect(normalizeOutput(r.stdout), `sida ${page.number}: ${ex.title}`).toBe(normalizeOutput(ex.output));
      }
    });
  }
});

describe.concurrent('referensbibliotek', () => {
  test('alla exempel kompilerar', async () => {
    for (const e of REFERENCE) {
      const r = await runLocal(wrapProgram(e.example), e.stdin ?? '');
      expect(r.compileErrors, e.term).toBe('');
      if (e.output !== undefined) expect(normalizeOutput(r.stdout), e.term).toBe(normalizeOutput(e.output));
    }
  });
});

test('hänvisningar till moduler finns', async () => {
  const { findModule } = await import('../../src/content/index');
  for (const e of REFERENCE) expect(findModule(e.module), e.term).toBeTruthy();
  for (const p of NOTE_PAGES) p.relatedModules.forEach((m) => expect(findModule(m), `sida ${p.number}`).toBeTruthy());
});

describe.concurrent('uppdrag', () => {
  test('unika id och giltiga kapitel/moduler', () => {
    const ids = MISSIONS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of MISSIONS) {
      expect(CHAPTERS.some((c) => c.number === m.chapter), `${m.id} kapitel`).toBe(true);
      expect(findModule(m.module), `${m.id} modul ${m.module}`).toBeTruthy();
      expect(m.tests.length, m.id).toBeGreaterThan(0);
      expect(m.hints.length, m.id).toBeGreaterThan(0);
      for (const t of m.tips ?? []) expect(() => new RegExp(t.match), `${m.id} tipsmönster`).not.toThrow();
    }
  });
  for (const m of MISSIONS) {
    test(`${m.id} ${m.title}`, async () => {
      await expectTests(m.solution, m.tests, `${m.id} lösning`);
      const reqs = checkRequirements(m.solution, m.requires);
      expect(reqs.filter((r) => !r.ok).map((r) => r.req.label), `${m.id} kodkrav`).toEqual([]);
      // startkoden ska kompilera men inte redan vara rätt
      expect(await failsSomeTest(m.starter, m.tests, m.requires as never), `${m.id} startkod är redan rätt`).toBe(true);
    });
  }
});

describe.concurrent('diagnostest', () => {
  DIAGNOSTIC.forEach((q, i) => {
    test(`fråga ${i + 1} ${q.area}`, async () => {
      const r = await runLocal(wrapProgram(q.code), '');
      expect(r.compileErrors).toBe('');
      expect(normalizeOutput(r.stdout)).toBe(normalizeOutput(q.options[q.answer]));
      expect(new Set(q.options.map(normalizeOutput)).size, 'unika alternativ').toBe(q.options.length);
      expect(CHAPTERS.some((c) => c.number === q.chapter)).toBe(true);
    });
  });
  test('startkapitel', () => {
    expect(diagnosticChapter([])).toBe(1);
    expect(diagnosticChapter(DIAGNOSTIC.map((q) => q.answer))).toBe(10);
    expect(diagnosticChapter([0, 0, 0, null])).toBe(4);
  });
});

afterAll(() => {
  if (sameOutput.length) console.log('Distraktorer med samma utskrift:\n' + [...new Set(sameOutput)].join('\n'));
});
