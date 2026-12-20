// Framsteg i kursen. Ett steg räknas som klart så här:
// lektion = läst, övning = besvarad minst en gång, uppdrag = godkänt,
// repetition/delprov/stort prov = sparat i state.course.done.
import { COURSE, type CoursePart, type CourseStep } from '../content/course';
import { update, type AppState } from '../lib/store';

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
