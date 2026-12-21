// Teknisk uppdragsbeskrivning att klistra in i Claude Code. Appen skickar den ingenstans: du ser hela
// texten och kopierar den själv.
import { classifyResult } from '../compiler/classify';
import type { RunResult } from '../compiler/types';
import type { WorkshopFile } from '../lib/store';
import { projectFiles } from './project';

export interface TestReport {
  name: string;
  stdin: string;
  expected: string;
  actual: string;
  passed: boolean;
}

export interface ClaudeOptions {
  change: string;
  result: RunResult | null;
  tests: TestReport[];
  includePlan: boolean;
  /** Be om ledtrådar i stället för färdig kod. */
  learn: boolean;
}

export function claudeText(p: WorkshopFile, o: ClaudeOptions): string {
  const files = projectFiles(p);
  const out = [
    `# Uppdrag: ${p.name}`,
    '',
    p.kind === 'unreal' ? 'Unreal Engine 5, C++. Koden har inte kompilerats i Unreal än om inget annat står nedan.' : `C++20, konsolprogram. ${files.length === 1 ? 'En fil' : `${files.length} filer`}. Kompileras med g++ -std=c++20 -Wall.`,
    '',
    '## Önskad ändring',
    o.change.trim() || '(Beskriv vad du vill ha gjort.)',
    '',
    '## Så vill jag att du arbetar',
    o.learn ? '- Jag lär mig. Ge ledtrådar och förklara tankesättet först. Visa färdig kod bara om jag ber om det.' : '- Ändra bara det som behövs. Behåll namn och struktur i övrigt.',
    '- Förklara varje ändring kort på svenska, och säg vilka antaganden du gör.',
    '- Nämn vad jag ska testa, även gränsfall.',
    '- Säg till om något i beskrivningen är oklart i stället för att gissa.',
    '- Skriv varje fil i ett eget kodblock med filnamnet på raden före.',
  ];
  if (o.includePlan && p.plan?.trim()) out.push('', '## Plan', p.plan.trim());
  if (o.includePlan && p.docs?.trim()) out.push('', '## Dokumentation', p.docs.trim());
  for (const f of files) out.push('', `### ${f.name}`, '```cpp', f.code.trimEnd(), '```');
  if (o.result && o.result.phase !== 'service') {
    const c = classifyResult(o.result, { code: p.code, stdin: p.stdin });
    out.push('', '## Senaste körningen', `${c.label} (${o.result.backend}).`);
    const text = o.result.phase === 'compile' ? o.result.compilerOutput : o.result.stdout + (o.result.stderr ? `\n[stderr]\n${o.result.stderr}` : '');
    if (p.stdin) out.push('Inmatning:', '```', p.stdin, '```');
    out.push(o.result.phase === 'compile' ? 'Kompilatorns meddelande:' : 'Output:', '```', text.slice(0, 4000) || '(tom)', '```');
  } else out.push('', '## Senaste körningen', 'Koden är inte körd efter den senaste ändringen.');
  if (o.tests.length) {
    out.push('', '## Testresultat', ...o.tests.map((t) => `- ${t.passed ? 'Godkänt' : 'UNDERKÄNT'}: ${t.name}`));
    for (const t of o.tests.filter((x) => !x.passed).slice(0, 5)) out.push('', `Test "${t.name}"`, 'Inmatning:', '```', t.stdin || '(ingen)', '```', 'Förväntat:', '```', t.expected, '```', 'Fick:', '```', t.actual.slice(0, 1500) || '(ingen output)', '```');
  }
  return out.join('\n');
}
