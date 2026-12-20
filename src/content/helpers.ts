import type { VizStep } from './types';

/** Tar bort gemensamt indrag och inledande/avslutande tomrader. */
export function dedent(s: string): string {
  const lines = s.replace(/^\n/, '').replace(/\n\s*$/, '').split('\n');
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length));
  return lines.map((l) => l.slice(Math.min(indent, l.match(/^ */)![0].length))).join('\n');
}

/** Taggad mall för C++-kod: String.raw (så att \n stannar som text) + dedent. */
export function cpp(strings: TemplateStringsArray, ...vals: unknown[]): string {
  return dedent(String.raw({ raw: strings.raw }, ...vals));
}

/** Taggad mall för markdown-text. */
export function md(strings: TemplateStringsArray, ...vals: unknown[]): string {
  return dedent(String.raw({ raw: strings.raw }, ...vals));
}

/** Bygger ett fullständigt program runt en kropp. */
export function program(body: string, includes: string[] = ['iostream', 'string']): string {
  const inc = includes.map((i) => `#include <${i}>`).join('\n');
  const b = body
    .split('\n')
    .map((l) => (l.trim() ? '    ' + l : ''))
    .join('\n');
  return `${inc}\nusing namespace std;\n\nint main() {\n${b}\n    return 0;\n}`;
}

/** Spelar in stegen för en visualiserad loop. Radnummer avser den visade koden. */
export class Tracer {
  steps: VizStep[] = [];
  vars: Record<string, string> = {};
  out = '';
  iter = 0;
  set(name: string, v: string | number | boolean) {
    this.vars[name] = typeof v === 'boolean' ? (v ? 'true' : 'false') : String(v);
  }
  print(s: string | number) {
    this.out += String(s);
  }
  step(line: number, note: string, cond?: { text: string; value: boolean }) {
    this.steps.push({ line, vars: { ...this.vars }, note, cond, iteration: this.iter || undefined, output: this.out });
  }
}

/** Vanliga kodkrav för uppgifter som ska träna en viss konstruktion. */
export const REQ = {
  while: { pattern: '\\bwhile\\s*\\(', label: 'Använder en while-loop' },
  for: { pattern: '\\bfor\\s*\\(', label: 'Använder en for-loop' },
  if: { pattern: '\\bif\\s*\\(', label: 'Använder if' },
  elseIf: { pattern: '\\belse\\s+if\\s*\\(', label: 'Använder else if' },
  else: { pattern: '\\belse\\b', label: 'Använder else' },
  and: { pattern: '&&', label: 'Använder && (OCH)' },
  or: { pattern: '\\|\\|', label: 'Använder || (ELLER)' },
  not: { pattern: '!(?!=)', label: 'Använder ! (INTE)' },
  break: { pattern: '\\bbreak\\s*;', label: 'Använder break' },
  continue: { pattern: '\\bcontinue\\s*;', label: 'Använder continue' },
  char: { pattern: '\\bchar\\b', label: 'Använder char' },
  cin: { pattern: '\\bcin\\s*>>', label: 'Läser in med cin' },
  switch: { pattern: '\\bswitch\\s*\\(', label: 'Använder switch' },
  vector: { pattern: '\\bvector\\s*<', label: 'Använder vector' },
  pushBack: { pattern: '\\.push_back\\s*\\(', label: 'Använder push_back' },
  struct: { pattern: '\\bstruct\\s+\\w+', label: 'Definierar en struct' },
  getline: { pattern: '\\bgetline\\s*\\(', label: 'Använder getline' },
  modulo: { pattern: '%', label: 'Använder modulo %' },
  const: { pattern: '\\bconst\\b', label: 'Använder const' },
  func: (name: string) => ({ pattern: `\\b\\w[\\w<>:]*\\s+${name}\\s*\\([^)]*\\)\\s*\\{`, label: `Definierar funktionen ${name}()` }),
  call: (name: string) => ({ pattern: `\\b${name}\\s*\\(`, label: `Anropar ${name}()` }),
  noWhileTrue: { pattern: '\\bwhile\\s*\\(\\s*true\\s*\\)', label: 'Använder inte while(true)', forbid: true },
};
