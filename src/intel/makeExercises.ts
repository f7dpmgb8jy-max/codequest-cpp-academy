// Gör övningar av ett fungerande program. Reglerna ändrar syntaxträdet, inte texten på måfå, men en
// ändring behöver inte märkas i testerna. Därför måste verifyExercise köra varje förslag på riktigt
// innan det visas.
import type { ProjectTest } from '../lib/store';
import type { Rng } from '../lib/random';
import { applyEdits, type TextEdit } from './analyze';
import { ancestor, children, findAll, parse } from './ast';

export type MadeKind = 'lucka' | 'villkor' | 'logik' | 'output' | 'skriv-om';
export const MADE_LABEL: Record<MadeKind, string> = {
  lucka: 'Skriv raden som saknas',
  villkor: 'Rätta villkoret',
  logik: 'Hitta det logiska felet',
  output: 'Förutse output',
  'skriv-om': 'Skriv om från grunden',
};

export interface Made {
  kind: MadeKind;
  task: string;
  /** Koden eleven börjar med. */
  code: string;
  solution: string;
  /** Rad i lösningen som ändrades (0 = ingen). */
  line: number;
  why: string;
}

const FLIP: Record<string, string> = { '>=': '>', '>': '>=', '<=': '<', '<': '<=', '==': '!=', '!=': '==' };
const SIGN: Record<string, string> = { '-=': '+=', '+=': '-=' };

const lineAt = (code: string, n: number) => code.split('\n')[n - 1] ?? '';

/** Alla förslag i slumpad ordning. Inget av dem är verifierat. */
export function candidates(code: string, kind: MadeKind, r: Rng): Made[] {
  const s = parse(code);
  const made = (edits: TextEdit[], m: Omit<Made, 'kind' | 'code' | 'solution'>): Made => ({ kind, code: applyEdits(code, edits), solution: code, ...m });
  if (kind === 'output') return [{ kind, code, solution: code, line: 0, task: 'Läs koden och inmatningen. Skriv exakt vad programmet skriver ut.', why: '' }];
  if (kind === 'skriv-om') {
    const main = '#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}\n';
    return [{ kind, code: main, solution: code, line: 0, task: 'Skriv ett eget program som klarar samma testfall. Det får se ut hur du vill.', why: '' }];
  }
  if (kind === 'lucka') {
    const seen = new Set<number>();
    const list = findAll(s.root, 'ExpressionStatement', 'BreakStatement').filter((n) => {
      const line = s.line(n.from);
      const own = lineAt(code, line).trim() === s.text(n).trim();
      if (!own || seen.has(line) || s.line(n.to) !== line) return false;
      seen.add(line);
      return true;
    });
    return r.shuffle(list).map((n) => {
      const line = s.line(n.from);
      return made([{ from: n.from, to: n.to, insert: '// Skriv raden som saknas här' }], { line, task: 'En rad är borttagen. Skriv den så att alla testfall går igenom.', why: `Raden var: ${s.text(n)}` });
    });
  }
  if (kind === 'villkor') {
    const ops = findAll(s.root, 'CompareOp').filter((n) => FLIP[s.text(n)] && ancestor(n, 'ConditionClause', 'ForStatement'));
    return r.shuffle(ops).map((n) => {
      const op = s.text(n);
      return made([{ from: n.from, to: n.to, insert: FLIP[op] }], { line: s.line(n.from), task: 'Ett villkor har ändrats. Hitta det och rätta det.', why: `Det stod ${op} och blev ${FLIP[op]}. Skillnaden märks just på gränsen.` });
    });
  }
  // Logiskt fel: fel tecken i en uträkning, eller två rader i fel ordning.
  const sign = findAll(s.root, 'AssignmentExpression').flatMap((a) => {
    const op = children(a).find((c) => SIGN[s.text(c)]);
    if (!op) return [];
    const t = s.text(op);
    return [made([{ from: op.from, to: op.to, insert: SIGN[t] }], { line: s.line(op.from), task: 'Programmet kompilerar men räknar fel. Hitta felet och rätta det.', why: `Det stod ${t} och blev ${SIGN[t]}, så värdet ändras åt fel håll.` })];
  });
  const swaps = findAll(s.root, 'CompoundStatement').flatMap((b) => {
    const st = children(b).filter((c) => c.name.endsWith('Statement'));
    return st.slice(1).flatMap((n, i) => {
      const p = st[i];
      if (p.name !== 'ExpressionStatement' || n.name !== 'ExpressionStatement' || !/<</.test(s.text(p)) === !/<</.test(s.text(n))) return [];
      return [made([{ from: p.from, to: p.to, insert: s.text(n) }, { from: n.from, to: n.to, insert: s.text(p) }], { line: s.line(p.from), task: 'Programmet kompilerar men skriver fel värden. Hitta felet och rätta det.', why: 'Två rader hade bytt plats. Ordningen avgör vilket värde som skrivs ut.' })];
    });
  });
  return r.shuffle([...sign, ...swaps]);
}

export interface RunLike {
  phase: 'compile' | 'run' | 'service';
  stdout: string;
  killed?: boolean;
}

export type Verified = { ok: true; made: Made; tests: ProjectTest[] } | { ok: false; reason: 'inget' | 'tjanst' };

const same = (a: string, b: string) => a.trimEnd() === b.trimEnd();

/** Provar högst `tries` förslag. Bara ett som bevisligen ger fel resultat i minst ett testfall godtas. */
export async function verifyExercise(list: Made[], tests: ProjectTest[], run: (code: string, stdin: string) => Promise<RunLike>, tries = 4): Promise<Verified> {
  for (const m of list.slice(0, tries)) {
    if (m.kind === 'output' || m.kind === 'skriv-om') {
      const t = tests[0];
      const r = await run(m.solution, t.stdin);
      if (r.phase === 'service') return { ok: false, reason: 'tjanst' };
      if (r.phase !== 'run' || !same(r.stdout, t.expected)) return { ok: false, reason: 'inget' };
      return { ok: true, made: m, tests };
    }
    for (const t of tests) {
      const r = await run(m.code, t.stdin);
      if (r.phase === 'service') return { ok: false, reason: 'tjanst' };
      // En borttagen rad får ge kompileringsfel, men då vore det ingen övning i att tänka.
      if (r.phase === 'compile') break;
      if (r.killed || !same(r.stdout, t.expected)) return { ok: true, made: m, tests };
    }
  }
  return { ok: false, reason: 'inget' };
}
