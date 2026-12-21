import { getState } from '../lib/store';
import { BACKENDS } from './backends';
import type { CompilerBackend, RunRequest, RunResult } from './types';
import { CLIENT_TIMEOUT_MS } from './types';

export * from './types';

export function activeBackend(): CompilerBackend {
  const id = getState().settings.compiler;
  return BACKENDS.find((b) => b.id === id) ?? BACKENDS[0];
}

/**
 * Kör C++-kod via vald tjänst. Om tjänsten inte svarar provas den andra
 * automatiskt. Påhittade resultat visas aldrig: om ingen tjänst svarar blir
 * resultatet phase "service" med ett förklarande meddelande.
 */
export async function runCode(req: RunRequest, stop?: AbortSignal): Promise<RunResult> {
  const primary = activeBackend();
  const order = [primary, ...BACKENDS.filter((b) => b !== primary)];
  let last: RunResult | null = null;
  for (const backend of order) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), CLIENT_TIMEOUT_MS);
    const halt = () => ctrl.abort();
    if (stop?.aborted) ctrl.abort();
    stop?.addEventListener('abort', halt);
    try {
      const res = await backend.run(req, ctrl.signal);
      if (stop?.aborted) return { ...res, phase: 'service', timedOut: false, stopped: true, serviceMessage: 'Du stoppade körningen.' };
      if (res.phase !== 'service') return res;
      last = res;
      // Vid avbrott (tidsgräns) ska vi inte köra samma oändliga loop hos nästa tjänst.
      if (ctrl.signal.aborted) return res;
    } finally {
      clearTimeout(timer);
      stop?.removeEventListener('abort', halt);
    }
  }
  return last!;
}

/** Öppnar OnlineGDB med koden kopierad till urklipp (reservväg utan kompilator). */
export async function copyForOnlineGdb(code: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(code);
    return true;
  } catch {
    return false;
  }
}

/** Standardmall: lägger till include, using och main runt ett kodutdrag. */
export function wrapProgram(snippet: string): string {
  if (/\bint\s+main\s*\(/.test(snippet)) return snippet;
  const body = snippet
    .split('\n')
    .map((l) => (l.trim() ? '    ' + l : l))
    .join('\n');
  return `#include <iostream>\n#include <string>\n#include <vector>\nusing namespace std;\n\nint main() {\n${body}\n    return 0;\n}\n`;
}
