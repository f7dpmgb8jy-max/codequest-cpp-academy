// Spelmatematik: ett frivilligt spår vid sidan av kursen. Enkel matte först.
import type { Exercise } from '../types';
import { MATH_PART1 } from './part1';
import { MATH_PART2 } from './part2';
import type { MathModule } from './util';

export type { MathModule } from './util';

export const MATH_MODULES: MathModule[] = [...MATH_PART1, ...MATH_PART2];
export const MATH_EXERCISES: Exercise[] = MATH_MODULES.flatMap((m) => m.exercises);

export function findMathModule(id: string): MathModule | undefined {
  return MATH_MODULES.find((m) => m.id === id);
}

export function mathModuleOfExercise(id: string): MathModule | undefined {
  return MATH_MODULES.find((m) => m.exercises.some((e) => e.id === id));
}
