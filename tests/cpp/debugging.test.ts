// Felsökningsfallen ska ha riktiga fel: meddelandet, den felaktiga outputen och lösningen kontrolleras med g++.
import { afterAll, describe, expect, test } from 'vitest';
import { DEBUG_CASES } from '../../src/content/debugging';
import { parseDiagnostics } from '../../src/compiler/backends';
import { assessByRules } from '../../src/intel/rubric';
import { applyEdits } from '../../src/intel/analyze';
import { diagnose } from '../../src/intel/diagnose';
import type { RunResult } from '../../src/compiler/types';
import { cleanup, runLocal } from './harness';

afterAll(cleanup);
const norm = (s: string) => s.split('\n').map((l) => l.trimEnd()).join('\n').trim();

describe('Debugging Academy', () => {
  for (const c of DEBUG_CASES) {
    test.concurrent(`${c.id}: ${c.title}`, async () => {
      const bad = await runLocal(c.code, c.stdin);
      const good = await runLocal(c.solution, c.stdin);
      expect(good.compileErrors).toBe('');
      expect(norm(good.stdout)).toBe(c.expected);
      const changed = c.code.split('\n')[c.line - 1];
      expect(changed, 'raden finns').toBeDefined();
      if (c.kind === 'syntax' || c.kind === 'compile' || c.kind === 'link') {
        expect(bad.compiled).toBe(false);
        expect(bad.compileErrors).toContain(c.message!);
      } else {
        expect(bad.compiled).toBe(true);
        if (c.wrongOutput) expect(norm(bad.stdout)).toBe(c.wrongOutput);
        else expect(bad.timedOut || bad.code !== 0).toBe(true);
        expect(norm(bad.stdout)).not.toBe(c.expected);
      }
      expect(assessByRules(c.rubric, c.rubric.model).verdict, 'modellsvaret godkänns').toBe('ratt');
      expect(assessByRules(c.rubric, 'jag vet inte').verdict).not.toBe('ratt');
      expect(c.causes[c.correct]).toBeTruthy();
    });
  }
});

describe('rättningsförslag kompilerar på riktigt', () => {
  for (const c of DEBUG_CASES.filter((x) => ['syntax', 'compile'].includes(x.kind))) {
    test.concurrent(c.id, async () => {
      const bad = await runLocal(c.code, c.stdin);
      const r: RunResult = { ok: false, phase: 'compile', stdout: '', stderr: bad.compileErrors, diagnostics: parseDiagnostics(bad.compileErrors), exitCode: null, backend: 'test' } as unknown as RunResult;
      const d = diagnose(r, c.code, c.stdin)!;
      expect(d).not.toBeNull();
      expect(d.category, d.original).not.toBe('ovrigt');
      if (!d.fix) return;
      const fixed = await runLocal(applyEdits(c.code, d.fix.edits), c.stdin);
      expect(fixed.compileErrors, d.fix.what).not.toContain(d.original);
    });
  }
});
