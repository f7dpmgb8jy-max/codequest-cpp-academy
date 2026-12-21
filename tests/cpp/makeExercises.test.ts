// Övningar gjorda av genererad kod: varje godkänd övning ska vara trasig på riktigt och gå att lösa.
import { afterAll, describe, expect, test } from 'vitest';
import { candidates, verifyExercise, type MadeKind } from '../../src/intel/makeExercises';
import { defaults, TEMPLATES } from '../../src/intel/generator';
import { rng } from '../../src/lib/random';
import { cleanup, runLocal } from './harness';

afterAll(cleanup);
const run = async (code: string, stdin: string) => {
  const r = await runLocal(code, stdin);
  return { phase: r.compileErrors ? ('compile' as const) : ('run' as const), stdout: r.stdout, killed: r.timedOut };
};

describe('övningar av kod', () => {
  const found: Record<string, number> = {};
  for (const kind of ['lucka', 'villkor', 'logik', 'output'] as MadeKind[])
    for (const t of TEMPLATES)
      test.concurrent(`${kind}: ${t.id}`, async () => {
        const p = defaults(t);
        const tests = t.tests(p);
        const v = await verifyExercise(candidates(t.code.A(p), kind, rng(7)), tests, run);
        if (!v.ok) return expect(v.reason).toBe('inget');
        found[kind] = (found[kind] ?? 0) + 1;
        expect(v.made.solution).toBe(t.code.A(p));
        if (kind !== 'output') expect(v.made.code).not.toBe(v.made.solution);
      });
  test('de flesta mallar ger en övning av varje sort', () => {
    for (const k of ['lucka', 'villkor', 'logik', 'output']) expect([k, (found[k] ?? 0) >= 7]).toEqual([k, true]);
  });
});
