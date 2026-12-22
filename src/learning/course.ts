// Framsteg i kursen. Ett steg räknas som klart så här:
// lektion = läst, övning = besvarad minst en gång, uppdrag = godkänt,
// repetition/delprov/stort prov/Unreal-projekt = sparat i state.course.done.
// Unreal-projekten är valfria: de hoppas över av "Fortsätt" och räknas inte i delens framsteg.
import { COURSE, type CoursePart, type CourseStep } from '../content/course';
import type { Topic } from '../content/types';
import { update, type AppState } from '../lib/store';
import { rng } from '../lib/random';
import { topicLevel } from './progress';
import { pickExercises, resolveExercise } from './session';

export function stepDone(s: AppState, step: CourseStep): boolean {
  switch (step.kind) {
    case 'learn':
      return Boolean(s.lessonsDone[step.ref]);
    case 'exercise':
      return (s.exercises[step.ref]?.tries ?? 0) > 0;
    case 'mission':
      return Boolean(s.missions[step.ref]?.done);
    default:
      return Boolean(s.course.done[step.id]);
  }
}

export function isOptional(step: CourseStep): boolean {
  return step.kind === 'unreal';
}

export function nextStep(s: AppState): { part: CoursePart; step: CourseStep; index: number } | null {
  for (const part of COURSE) {
    const index = part.steps.findIndex((st) => !isOptional(st) && !stepDone(s, st));
    if (index !== -1) return { part, step: part.steps[index], index };
  }
  return null;
}

export function partProgress(s: AppState, part: CoursePart): { done: number; total: number } {
  const required = part.steps.filter((st) => !isOptional(st));
  return { done: required.filter((st) => stepDone(s, st)).length, total: required.length };
}

/** Antal obligatoriska och valfria steg i en del. Översikt och lista använder samma räkning. */
export function partCounts(part: CoursePart): { required: number; optional: number } {
  const optional = part.steps.filter(isOptional).length;
  return { required: part.steps.length - optional, optional };
}

/** Stegets nummer bland de obligatoriska stegen. Valfria steg numreras inte. */
export function stepPosition(part: CoursePart, index: number): { n: number; of: number; optional: boolean } {
  const { required } = partCounts(part);
  const optional = isOptional(part.steps[index]);
  const n = part.steps.slice(0, index + 1).filter((st) => !isOptional(st)).length;
  return { n, of: required, optional };
}

export function markStepDone(stepId: string): void {
  update((s) => {
    s.course.done[stepId] ??= new Date().toISOString();
  });
}

/**
 * Repetition: n frågor från ämnena i `topics`, och inget i frågorna får kräva något annat. Vikt per ämne 1 + 3·(1 − nivå/5),
 * ej övade ämnen vikt 2 – svaga kommer oftare, starka mer sällan men aldrig aldrig.
 * De första n−1 är snabba frågor, den sista får vara en kodövning.
 */
export function repetitionItems(s: AppState, topics: readonly Topic[], seed: number, n = 5): string[] {
  const r = rng(seed);
  const weights = topics.map((t) => {
    const st = s.topics[t];
    if (!st || st.nKnowledge + st.nPractical === 0) return 2;
    return 1 + 3 * (1 - topicLevel(st) / 5);
  });
  const total = weights.reduce((a, b) => a + b, 0);
  const draw = (): Topic => {
    let x = r.next() * total;
    for (let i = 0; i < topics.length; i++) if ((x -= weights[i]) <= 0) return topics[i];
    return topics[topics.length - 1];
  };
  const out: string[] = [];
  let guard = 0;
  while (out.length < n && guard++ < 200) {
    const practical = out.length === n - 1 ? undefined : false;
    const cand = pickExercises(s, draw(), 4, { practical, seed: r.int(1, 2 ** 30), known: topics });
    const id = cand.find((c) => !out.includes(c) && resolveExercise(c)?.kind !== 'explain');
    if (id) out.push(id);
  }
  return out;
}

/** Ny lista med index i växlat (sorterad). */
export function toggled(list: number[], index: number): number[] {
  return list.includes(index) ? list.filter((x) => x !== index) : [...list, index].sort((a, b) => a - b);
}

export function toggleCheck(stepId: string, index: number): void {
  update((s) => {
    s.course.checks[stepId] = toggled(s.course.checks[stepId] ?? [], index);
  });
}
