// Gemensamma hjälpfunktioner för parametriska övningar.
import type { Difficulty, Exercise, Topic } from '../types';
import type { Rng } from '../../lib/random';

export interface Generator {
  id: string;
  topic: Topic;
  /** Kort beskrivning som visas i Träning. */
  label: string;
  make(seed: number): Exercise;
}

export function base(gen: string, seed: number, topic: Topic, difficulty: Difficulty, title: string, goal: string) {
  return { id: `${gen}~${seed}`, topic, difficulty, title, goal, generator: gen };
}

/** Bygger kod av rader med indrag i steg om fyra mellanslag ("  " i början = en nivå). */
export function lines(...rows: (string | false | undefined)[]): string {
  return rows.filter((r): r is string => typeof r === 'string').join('\n');
}

export function ind(level: number, s: string): string {
  return ' '.repeat(level * 4) + s;
}

/** Plockar unika tal ur ett intervall. */
export function distinct(r: Rng, n: number, min: number, max: number): number[] {
  const out = new Set<number>();
  while (out.size < n) out.add(r.int(min, max));
  return [...out];
}

/** Svarsalternativ med siffror: rätt svar plus närliggande felsvar, sorterade. */
export function numberOptions(correct: number, distractors: number[]): { options: string[]; correct: number[] } {
  const set = new Set<number>([correct]);
  for (const d of distractors) if (d >= 0 && set.size < 4) set.add(d);
  let k = 1;
  while (set.size < 4) {
    set.add(correct + k);
    if (set.size < 4 && correct - k >= 0) set.add(correct - k);
    k++;
  }
  const sorted = [...set].sort((a, b) => a - b);
  return { options: sorted.map(String), correct: [sorted.indexOf(correct)] };
}

export const ENEMIES = ['Orc', 'Goblin', 'Troll', 'Varg', 'Skelett', 'Bandit', 'Drake', 'Spindel'];
export const ITEMS = ['Svärd', 'Sköld', 'Dryck', 'Båge', 'Hjälm', 'Fackla', 'Yxa', 'Karta', 'Rep', 'Amulett'];
