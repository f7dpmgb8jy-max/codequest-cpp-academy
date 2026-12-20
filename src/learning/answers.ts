// Rättning av svar som inte kräver kompilering: luckor och radordning.
// Ren logik, används av övningsvyerna och testas i tests/unit/regression.test.ts.
import type { OrderExercise } from '../content/types';

/** Normaliserar blanksteg så att "i<5" och "i < 5" räknas lika. */
export function normalizeSlot(t: string): string {
  return t.trim().replace(/\s+/g, ' ').replace(/\s*([(){};,<>=+\-*/])\s*/g, '$1');
}

export function fillSlotCorrect(accepted: string[], value: string): boolean {
  return accepted.some((a) => normalizeSlot(a) === normalizeSlot(value));
}

/** Rätt om de placerade raderna motsvarar huvudordningen eller en alternativ ordning. Rader med samma text är utbytbara. */
export function orderCorrect(ex: Pick<OrderExercise, 'lines' | 'alternatives'>, placed: number[]): boolean {
  const texts = placed.map((i) => ex.lines[i]);
  const orders = [ex.lines.map((_, i) => i), ...(ex.alternatives ?? [])];
  return orders.some((o) => o.length === texts.length && o.every((idx, k) => ex.lines[idx] === texts[k]));
}
