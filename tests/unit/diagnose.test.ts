import { expect, test } from 'vitest';
import { parseDiagnostics } from '../../src/compiler/backends';
import type { RunResult } from '../../src/compiler/types';
import { diagnose } from '../../src/intel/diagnose';

const compile = (text: string): RunResult => ({ phase: 'compile', diagnostics: parseDiagnostics(text), compilerOutput: text, stdout: '', stderr: '', exitCode: null, killed: false, truncated: false, backend: 'X', durationMs: 1 });

test('semikolon: hjälpen pekar på rätt rad både när g++ pekar på raden och på raden efter', () => {
  // g++ 14 pekar på slutet av raden vid vissa fel och på nästa rad vid andra.
  const same = diagnose(compile("<source>:3:21: error: expected ';' before 'return'"), '#include <iostream>\nint main() {\n    std::cout << "a"\n    return 0;\n}\n')!;
  expect(same.suspect).toBe(3);
  for (const t of [same.hint, same.why, same.explanation]) expect(t).not.toMatch(/raden före|raden efter|OVANFÖR/);
  const next = diagnose(compile("<source>:4:5: error: expected ',' or ';' before 'cout'"), 'using namespace std;\nint main() {\n    int hp = 100\n    cout << hp;\n}\n')!;
  expect(next.suspect).toBe(3);
  expect(next.hint).toMatch(/raden före/);
});
