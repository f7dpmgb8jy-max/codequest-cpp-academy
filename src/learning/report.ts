// Veckorapport och "Redo för Medieval Kingdom?". Ren logik ur sparade försök –
// räknar inte XP, bara faktiska resultat.
import type { Topic } from '../content/types';
import { TOPIC_LABEL } from '../content';
import { PROJECTS } from '../content/projects';
import { addDays, localDate } from '../lib/dates';
import type { AppState } from '../lib/store';
import { masteryLevel, recommendedPath, skillProfile } from './profile';

export interface WeeklyReport {
  minutes: number;
  solved: number;
  improved: Topic[];
  weak: Topic[];
  review: Topic[];
  nextGoal: string;
}

const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;

/** De senaste 7 dagarna inklusive idag (svensk tid). */
export function weeklyReport(s: AppState, today = localDate()): WeeklyReport {
  const from = addDays(today, -6);
  const inWeek = (d: string) => d >= from && d <= today;
  const minutes = Math.round(Object.entries(s.studySeconds).reduce((a, [d, sec]) => a + (inWeek(d) ? sec : 0), 0) / 60);
  const week = s.attempts.filter((a) => inWeek(localDate(new Date(a.at))));
  const before = s.attempts.filter((a) => localDate(new Date(a.at)) < from);
  const solved = week.filter((a) => a.score >= 1).length;
  const topics = [...new Set(week.map((a) => a.topic))];
  const scores = (list: typeof week, t: Topic) => list.filter((a) => a.topic === t).map((a) => a.score);
  const improved = topics.filter((t) => {
    const now = scores(week, t);
    const then = scores(before, t);
    return now.length >= 2 && then.length >= 2 && mean(now) - mean(then) >= 0.2;
  });
  const weak = topics.filter((t) => {
    const now = scores(week, t);
    return now.length >= 2 && mean(now) < 0.6;
  });
  const review = (Object.keys(s.topics) as Topic[]).filter((t) => {
    const due = s.topics[t]?.srs?.due;
    return Boolean(due && due <= today);
  });
  const next = recommendedPath(s)[0];
  const nextGoal = next
    ? `Nå nivå ${Math.min(5, Math.max(3, next.level + 1))} i ${TOPIC_LABEL[next.topic]}.`
    : 'Alla prioriterade områden ligger på nivå 4 eller högre. Gå vidare i kursen.';
  return { minutes, solved, improved, weak, review, nextGoal };
}

export const KINGDOM_LEVEL = 3;

/** Redo för Medieval Kingdom: nivå ≥ 3 i alla projektets förkunskaper. */
export function kingdomReadiness(s: AppState): { ready: boolean; missing: { topic: Topic; level: number }[] } {
  const project = PROJECTS.find((p) => p.id === 'p-kingdom');
  const prof = skillProfile(s);
  const missing = (project?.prerequisites ?? [])
    .map((topic) => ({ topic, level: masteryLevel(prof[topic]) }))
    .filter((x) => x.level < KINGDOM_LEVEL);
  return { ready: missing.length === 0, missing };
}
