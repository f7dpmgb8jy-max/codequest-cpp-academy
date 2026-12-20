// Framsteg i kursen. Ett steg räknas som klart så här:
// lektion = läst, övning = besvarad minst en gång, uppdrag = godkänt,
// repetition/delprov/stort prov = sparat i state.course.done.
import { COURSE, partTopics, type CoursePart, type CourseStep } from '../content/course';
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

export function nextStep(s: AppState): { part: CoursePart; step: CourseStep; index: number } | null {
  for (const part of COURSE) {
    const index = part.steps.findIndex((st) => !stepDone(s, st));
    if (index !== -1) return { part, step: part.steps[index], index };
  }
  return null;
}

export function partProgress(s: AppState, part: CoursePart): { done: number; total: number } {
  return { done: part.steps.filter((st) => stepDone(s, st)).length, total: part.steps.length };
}

export function markStepDone(stepId: string): void {
  update((s) => {
    s.course.done[stepId] ??= new Date().toISOString();
  });
}

/**
 * Repetition: n frågor från alla ämnen hittills. Vikt per ämne 1 + 3·(1 − nivå/5),
 * ej övade ämnen vikt 2 – svaga kommer oftare, starka mer sällan men aldrig aldrig.
 * De första n−1 är snabba frågor, den sista får vara en kodövning.
 */
export function repetitionItems(s: AppState, partIndex: number, seed: number, n = 5): string[] {
  const r = rng(seed);
  const topics = partTopics(partIndex);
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
    const cand = pickExercises(s, draw(), 4, { practical, seed: r.int(1, 2 ** 30) });
    const id = cand.find((c) => !out.includes(c) && resolveExercise(c)?.kind !== 'explain');
    if (id) out.push(id);
  }
  return out;
}
