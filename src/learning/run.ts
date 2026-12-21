// Ett träningspass i taget: rätt i rad, missar som kommer tillbaka i slutet och vilka
// uppgifter som fortfarande är olösta sedan tidigare. Ren logik utan gränssnitt.
import type { AppState } from '../lib/store';
import { resolveExercise } from './session';
import type { TrainingHistoryItem } from './training';

const MAX_ROUNDS = 2;
const MAX_PER_ROUND = 5;

/** Antal rätt i rad just nu. */
export function comboOf(history: { score: number }[]): number {
  let n = 0;
  for (let i = history.length - 1; i >= 0 && history[i].score === 1; i--) n++;
  return n;
}

export function bestCombo(history: { score: number }[]): number {
  let best = 0;
  let n = 0;
  for (const h of history) {
    n = h.score === 1 ? n + 1 : 0;
    best = Math.max(best, n);
  }
  return best;
}

export interface Retry {
  round: number;
  queue: string[];
}

/** Nästa omgång med det som fortfarande är fel i passet, eller null när inget är kvar att ta igen. */
export function startRetry(history: TrainingHistoryItem[], roundsDone: number): Retry | null {
  if (roundsDone >= MAX_ROUNDS) return null;
  const last = new Map<string, number>();
  for (const h of history) {
    last.delete(h.id); // ny plats i ordningen
    last.set(h.id, h.score);
  }
  const queue = [...last].filter(([, score]) => score < 1).map(([id]) => id).slice(0, MAX_PER_ROUND);
  return queue.length ? { round: roundsDone + 1, queue } : null;
}

/** Första försöket räknas för sig, och missar som sedan blev rätt för sig. */
export function runStats(history: TrainingHistoryItem[]) {
  const first = history.filter((h) => !h.retry);
  const missed = new Set(first.filter((h) => h.score < 1).map((h) => h.id));
  const repaired = new Set(history.filter((h) => h.retry && h.score === 1 && missed.has(h.id)).map((h) => h.id));
  return { total: first.length, right: first.filter((h) => h.score === 1).length, missed: missed.size, repaired: repaired.size };
}

/** Uppgifter vars senaste försök var fel (eller där lösningen visades), nyast först. */
export function openMistakes(s: AppState): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (let i = s.attempts.length - 1; i >= 0; i--) {
    const a = s.attempts[i];
    if (seen.has(a.exerciseId)) continue;
    seen.add(a.exerciseId);
    if ((a.score < 1 || a.solutionViewed) && a.kind !== 'explain' && resolveExercise(a.exerciseId)) out.push(a.exerciseId);
  }
  return out;
}
