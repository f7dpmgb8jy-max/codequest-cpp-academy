// Vad användaren har fått lära sig hittills. Repetition, träning och prov visar bara sådant.
import { COURSE, partTopics } from '../content/course';
import { exerciseNeeds, missing } from '../content/needs';
import { MISSIONS } from '../content/missions';
import { findModule } from '../content';
import type { Exercise, Topic } from '../content/types';
import type { AppState } from '../lib/store';

/** Ämnena i den ordning kursen lär ut dem. */
export const COURSE_TOPICS: Topic[] = partTopics(COURSE.length - 1);

/** Ämnen som är genomgångna i kursen när man kommer till ett visst steg. */
export function topicsBefore(stepId: string): Topic[] {
  const out: Topic[] = [];
  for (const p of COURSE)
    for (const s of p.steps) {
      if (s.kind === 'learn' && s.topic && !out.includes(s.topic)) out.push(s.topic);
      if (s.id === stepId) return out;
    }
  return out;
}

/**
 * Ämnen som användaren har läst en lektion om. Den som har gjort nivåtestet räknas också som
 * bekant med allt före den plats testet föreslog. Ett försök på en uppgift räcker inte.
 */
export function knownTopics(s: AppState): Topic[] {
  const start = MISSIONS.find((m) => m.id === s.diagnosis?.startMission);
  const placed = start ? COURSE_TOPICS.indexOf(findModule(start.module)!.topic) : 0;
  const read = COURSE.flatMap((p) => p.steps).filter((st) => st.kind === 'learn' && s.lessonsDone[st.ref]).map((st) => st.topic);
  const out = COURSE_TOPICS.filter((t, i) => i < placed || read.includes(t));
  return out.length ? out : COURSE_TOPICS.slice(0, 1);
}

/** Kan uppgiften visas utan att något okänt dyker upp? */
export const fits = (ex: Exercise | undefined, known: readonly Topic[]): boolean => Boolean(ex) && missing(exerciseNeeds(ex!), known).length === 0;
