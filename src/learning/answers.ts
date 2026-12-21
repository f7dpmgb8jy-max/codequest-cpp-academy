// Rättning av svar som inte kräver kompilering: luckor och radordning.
// Ren logik, används av övningsvyerna och testas i tests/unit/regression.test.ts.
import type { OrderExercise } from '../content/types';

const TOKEN = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[\p{L}_][\p{L}\p{N}_]*|\d[\d.]*\w*|<<=|>>=|<=>|::|->|\+\+|--|<<|>>|[<>=!+\-*/%&|]=|&&|\|\||\S/gu;

/** Telefonens tangentbord och kopierad text kan byta raka citattecken och -- mot typografiska tecken. */
export function plainQuotes(t: string): string {
  return t.replace(/[‘’‚′]/g, "'").replace(/[“”„″]/g, '"').replace(/[—–]/g, '--').replace(/…/g, '...');
}

/** Delar upp kod i ord, tal, texter och operatorer. Blanksteg mellan delarna räknas inte, men i texter gör de det. */
export function codeTokens(t: string): string[] {
  return plainQuotes(t).match(TOKEN) ?? [];
}

/** Samma kod oavsett mellanslag och radbrytningar: "i<5" och "i < 5" räknas lika, men inte "< =" och "<=". */
export function sameCode(a: string, b: string): boolean {
  const x = codeTokens(a);
  const y = codeTokens(b);
  return x.length === y.length && x.every((t, i) => t === y[i]);
}

export function fillSlotCorrect(accepted: string[], value: string): boolean {
  return accepted.some((a) => sameCode(a, value));
}

/** Rätt om de placerade raderna motsvarar huvudordningen eller en alternativ ordning. Rader med samma text är utbytbara. */
export function orderCorrect(ex: Pick<OrderExercise, 'lines' | 'alternatives'>, placed: number[]): boolean {
  const texts = placed.map((i) => ex.lines[i]);
  const orders = [ex.lines.map((_, i) => i), ...(ex.alternatives ?? [])];
  return orders.some((o) => o.length === texts.length && o.every((idx, k) => ex.lines[idx] === texts[k]));
}

/** Bygg kodraden: brickorna i rätt ordning, eller i en annan godkänd ordning. */
export function tilesCorrect(ex: { answer: string[]; alternatives?: string[][] }, placed: string[]): boolean {
  return [ex.answer, ...(ex.alternatives ?? [])].some((a) => a.length === placed.length && a.every((t, i) => t === placed[i]));
}

/** Para ihop: full poäng bara utan felförsök, sedan sjunker poängen med varje fel. */
export function matchScore(pairs: number, mistakes: number): number {
  return Math.max(0, 1 - mistakes / pairs);
}

export function blitzScore(statements: { answer: boolean }[], given: boolean[]): number {
  return statements.filter((s, i) => given[i] === s.answer).length / statements.length;
}

/** Första stället där koden skiljer sig från facit. Raden gäller facit. */
export function firstDifference(want: string, got: string): { line: number; want: string | null; got: string | null } | null {
  const rows = want.split('\n').flatMap((l, i) => codeTokens(l).map((t) => ({ t, line: i + 1 })));
  const g = codeTokens(got);
  for (let i = 0; i < Math.max(rows.length, g.length); i++) {
    if (rows[i]?.t !== g[i]) return { line: (rows[i] ?? rows[rows.length - 1])?.line ?? 1, want: rows[i]?.t ?? null, got: g[i] ?? null };
  }
  return null;
}
