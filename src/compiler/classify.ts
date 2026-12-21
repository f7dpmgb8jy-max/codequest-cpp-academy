// Sorterar ett körresultat i en feltyp, så att hjälpen blir rätt: ett syntaxfel, ett länkfel
// och ett nätverksfel har helt olika orsaker. Allt härleds ur tjänstens verkliga svar.
import type { RunRequest, RunResult } from './types';
import { stripForChecks } from './strip';

export type ErrorKind = 'ok' | 'syntax' | 'compile' | 'link' | 'runtime' | 'timeout' | 'output' | 'input' | 'network' | 'stopped';

export interface Classification {
  kind: ErrorKind;
  label: string;
  what: string;
}

const INFO: Record<ErrorKind, Omit<Classification, 'kind'>> = {
  ok: { label: 'Körde klart', what: 'Programmet kompilerade och avslutades. Det betyder inte att det gör rätt sak – jämför med vad du ville.' },
  syntax: { label: 'Syntaxfel', what: 'Koden följer inte språkets skrivregler. Kompilatorn kan inte läsa den, så programmet kördes aldrig.' },
  compile: { label: 'Kompileringsfel', what: 'Koden går att läsa men betyder inte något giltigt, till exempel ett namn som inte finns eller fel datatyp. Programmet kördes aldrig.' },
  link: { label: 'Länkningsfel', what: 'Varje fil kompilerade, men delarna gick inte att foga ihop: något som används finns ingenstans, eller finns två gånger.' },
  runtime: { label: 'Körningsfel', what: 'Koden kompilerade, men programmet kraschade medan det kördes.' },
  timeout: { label: 'Tidsgräns', what: 'Programmet blev aldrig klart. Oftast en oändlig loop eller ett cin som väntar på mer inmatning.' },
  output: { label: 'För mycket output', what: 'Programmet skrev ut så mycket att det stoppades. Oftast en loop som aldrig slutar.' },
  input: { label: 'Inmatning saknas', what: 'Programmet läser med cin men inmatningsrutan var tom. Variabeln fick då inget riktigt värde.' },
  stopped: { label: 'Stoppad', what: 'Du stoppade körningen innan resultatet kom. Koden är varken godkänd eller underkänd.' },
  network: { label: 'Tjänsten svarade inte', what: 'Koden kompilerades inte. Det säger ingenting om huruvida den är rätt eller fel.' },
};

const SYNTAX_RE = /^(expected|missing terminating|stray|unterminated|extra|'else' without)|expected .* (before|at end of|after)/;

export function classifyResult(r: RunResult, req?: Pick<RunRequest, 'code' | 'stdin'>): Classification {
  const of = (kind: ErrorKind): Classification => ({ kind, ...INFO[kind] });
  if (r.stopped) return of('stopped');
  if (r.phase === 'service') return of(r.timedOut ? 'timeout' : 'network');
  if (r.phase === 'compile') {
    const first = r.diagnostics.find((d) => d.severity === 'error');
    if (first && /undefined reference|multiple definition/.test(first.message)) return of('link');
    if (!first && /ld returned|undefined reference/.test(r.compilerOutput)) return of('link');
    return of(first && SYNTAX_RE.test(first.message) ? 'syntax' : 'compile');
  }
  if (r.killed) return of(r.truncated ? 'output' : 'timeout');
  if (r.exitCode !== null && r.exitCode > 128 && r.exitCode < 160) return of('runtime');
  if (/Program terminated with signal|terminate called/.test(r.stderr)) return of('runtime');
  if (req && !req.stdin.trim() && /\bcin\s*>>|getline\s*\(\s*(std::)?cin/.test(stripForChecks(req.code))) return of('input');
  return of('ok');
}
