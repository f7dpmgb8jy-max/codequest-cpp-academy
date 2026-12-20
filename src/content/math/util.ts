// Hjälpfunktioner för spelmatematikens övningar. Svaren räknas ut i koden där det går,
// så att facit inte bygger på huvudräkning.
import { dedent } from '../helpers';
import type { Difficulty, FillExercise, McqExercise, Module } from '../types';

export interface MathModule extends Module {
  /** Interaktiv bild som visas på modulsidan. */
  playground?: 'points' | 'lerp' | 'angle';
}

/** Ett talsvar som också godtas med decimalkomma. */
export function num(x: number | string): string[] {
  const s = typeof x === 'number' ? String(Math.round(x * 1e6) / 1e6) : x;
  return s.includes('.') ? [s, s.replace('.', ',')] : [s];
}

export function mcq(id: string, difficulty: Difficulty, title: string, prompt: string, options: string[], correct: number, explanation: string): McqExercise {
  return { id, kind: 'mcq', topic: 'matte', difficulty, title, goal: 'Förstå begreppet.', prompt, options, correct: [correct], explanation };
}

/** Räkneuppgift: luckor (___) som fylls i med tal. */
export function calc(id: string, difficulty: Difficulty, title: string, prompt: string, code: string, answers: (number | string)[], explanation: string, hints?: string[]): FillExercise {
  return { id, kind: 'fill', topic: 'matte', difficulty, title, goal: 'Räkna ut svaret.', prompt, code, answers: answers.map(num), explanation, hints };
}

/** Lektionstext: som md`` men escapes tolkas (\` blir `), så att kodstaket kan skrivas i mallen. */
export function lesson(strings: TemplateStringsArray, ...vals: unknown[]): string {
  return dedent(strings.reduce((acc, s, i) => acc + s + (i < vals.length ? String(vals[i]) : ''), ''));
}
