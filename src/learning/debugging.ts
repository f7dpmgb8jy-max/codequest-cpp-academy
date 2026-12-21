// Statistik och avtagande hjälp för felsökningsträningen. Egen statistik: den räknas inte in i kursen.
import { DEBUG_CASES, type DebugCase, type DebugKind } from '../content/debugging';
import type { AppState } from '../lib/store';

export interface KindStat {
  total: number;
  solved: number;
  /** Lösta utan mer än en ledtråd. */
  own: number;
}

export function debugStats(s: AppState): Record<DebugKind, KindStat> {
  const out = {} as Record<DebugKind, KindStat>;
  for (const c of DEBUG_CASES) {
    const k = (out[c.kind] ??= { total: 0, solved: 0, own: 0 });
    const d = s.debug[c.id];
    k.total++;
    if (d?.solved) k.solved++;
    if (d?.solved && d.help <= 2) k.own++;
  }
  return out;
}

/** Hur mycket hjälp som är öppen: ju fler du har löst själv, desto fler egna försök krävs först. */
export function openHelp(own: number, tries: number): number {
  if (own < 2) return 5;
  if (own < 4) return tries >= 1 ? 5 : 3;
  return tries >= 2 ? 5 : tries === 1 ? 3 : 2;
}

export function nextCase(s: AppState, after?: string): DebugCase | undefined {
  const i = DEBUG_CASES.findIndex((c) => c.id === after);
  const order = [...DEBUG_CASES.slice(i + 1), ...DEBUG_CASES.slice(0, i + 1)];
  return order.find((c) => !s.debug[c.id]?.solved && c.id !== after && !c.advanced) ?? order.find((c) => !s.debug[c.id]?.solved && c.id !== after);
}
