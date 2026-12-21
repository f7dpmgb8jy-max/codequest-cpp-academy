// Regelbaserat adaptivt system: registrerar försök, uppdaterar kunskapsnivå per ämne,
// anpassar svårighetsgrad, schemalägger repetition (spaced repetition) och delar ut XP.
// XP är motivation. Kunskapsnivån bygger enbart på faktisk prestation.
import type { Exercise, Topic } from '../content/types';
import { PRACTICAL_KINDS } from '../content/types';
import { getState, update, type AppState, type TopicState } from '../lib/store';
import { addDays, localDate } from '../lib/dates';

export function emptyTopic(): TopicState {
  return {
    knowledge: 0,
    practical: 0,
    nKnowledge: 0,
    nPractical: 0,
    independentSolves: 0,
    difficulty: 1,
    rightStreak: 0,
    wrongStreak: 0,
    lastPracticed: null,
    srs: null,
    diagnosed: null,
  };
}

export interface AttemptInput {
  score: number; // 0..1
  hints: number;
  solutionViewed: boolean;
  context: 'lesson' | 'practice' | 'daily' | 'exam' | 'project';
  error?: string;
}

/** Poäng som används för kunskapsnivån: lösning visad = inget självständigt resultat. */
export function effectiveScore(a: AttemptInput): number {
  if (a.solutionViewed) return 0;
  const penalty = Math.min(0.4, a.hints * 0.1);
  return Math.max(0, a.score * (1 - penalty));
}

function ema(old: number, n: number, value: number, alpha: number) {
  // De första försöken väger tyngre så att nivån inte fastnar på 0.
  const a = Math.max(alpha, 1 / (n + 1));
  return old + (value - old) * a;
}

const XP_BY_KIND: Record<string, number> = {
  mcq: 5,
  predict: 5,
  fill: 5,
  order: 5,
  trace: 8,
  explain: 5,
  visualize: 10,
  fix: 15,
  review: 20,
  match: 5,
  tiles: 5,
  tapline: 5,
  blitz: 5,
  recall: 8,
  write: 25,
};

export const GENERATED_XP_DAILY_CAP = 100;

export function addXp(s: AppState, amount: number, reason: string) {
  if (amount <= 0) return;
  s.xp += amount;
  s.xpLog.push({ at: new Date().toISOString(), amount, reason });
}

function updateTopic(t: TopicState, ex: Exercise, eff: number, a: AttemptInput, weight: number, today: string) {
  const practical = PRACTICAL_KINDS.includes(ex.kind);
  if (practical) {
    t.practical = ema(t.practical, t.nPractical, eff, 0.3 * weight);
    t.nPractical++;
    if (weight === 1 && a.score === 1 && a.hints <= 2 && !a.solutionViewed) t.independentSolves++;
  } else {
    t.knowledge = ema(t.knowledge, t.nKnowledge, eff, 0.25 * weight);
    t.nKnowledge++;
  }
  t.lastPracticed = today;
  if (weight < 1) return;

  // Svårighetsgrad: upp efter tre starka svar på aktuell nivå, ned efter två svaga.
  if (eff >= 0.8) {
    t.rightStreak++;
    t.wrongStreak = 0;
    if (t.rightStreak >= 3 && ex.difficulty >= t.difficulty) {
      t.difficulty = Math.min(5, t.difficulty + 1);
      t.rightStreak = 0;
    }
  } else if (eff < 0.5) {
    t.wrongStreak++;
    t.rightStreak = 0;
    if (t.wrongStreak >= 2) {
      t.difficulty = Math.max(1, t.difficulty - 1);
      t.wrongStreak = 0;
    }
  }

  // Spaced repetition: 1 → 3 → 7 → 14 → 30 dagar ungefär, anpassat efter hur det går.
  if (!t.srs) {
    t.srs = { interval: 1, due: addDays(today, 1), ease: 2.3 };
  } else if (today >= t.srs.due) {
    if (eff >= 0.8) {
      const next = Math.max(t.srs.interval + 1, Math.round(t.srs.interval * t.srs.ease));
      t.srs.interval = Math.min(60, next);
      t.srs.ease = Math.min(3, t.srs.ease + 0.05);
    } else if (eff < 0.5) {
      t.srs.interval = 1;
      t.srs.ease = Math.max(1.4, t.srs.ease - 0.2);
    }
    t.srs.due = addDays(today, t.srs.interval);
  } else if (eff < 0.5) {
    t.srs.interval = 1;
    t.srs.due = addDays(today, 1);
  }
}

export function recordAttempt(ex: Exercise, a: AttemptInput) {
  const today = localDate();
  const eff = effectiveScore(a);
  const baseId = ex.generator ?? ex.id;
  update((s) => {
    s.attempts.push({
      at: new Date().toISOString(),
      exerciseId: ex.id,
      baseId,
      topic: ex.topic,
      also: ex.also,
      kind: ex.kind,
      difficulty: ex.difficulty,
      score: a.score,
      hints: a.hints,
      solutionViewed: a.solutionViewed,
      context: a.context,
      error: a.error,
    });
    const prev = s.exercises[ex.id];
    const firstSolve = a.score === 1 && !a.solutionViewed && !prev?.solved;
    s.exercises[ex.id] = {
      tries: (prev?.tries ?? 0) + 1,
      best: Math.max(prev?.best ?? 0, a.score),
      solved: Boolean(prev?.solved) || (a.score === 1 && !a.solutionViewed),
      independent: Boolean(prev?.independent) || (a.score === 1 && a.hints <= 2 && !a.solutionViewed),
      solutionViewed: Boolean(prev?.solutionViewed) || a.solutionViewed,
      lastAt: new Date().toISOString(),
    };
    const t = (s.topics[ex.topic] ??= emptyTopic());
    updateTopic(t, ex, eff, a, 1, today);
    for (const other of ex.also ?? []) {
      const o = (s.topics[other] ??= emptyTopic());
      updateTopic(o, ex, eff, a, 0.5, today);
    }

    // XP bara första gången en övning löses utan att lösningen visats.
    if (firstSolve && a.context !== 'exam') {
      let xp = XP_BY_KIND[ex.kind] ?? 5;
      if (ex.kind === 'write' && a.hints >= 3) xp = 10;
      if (ex.generator) {
        xp = Math.ceil(xp / 2);
        const used = s.xpGeneratedByDay[today] ?? 0;
        xp = Math.max(0, Math.min(xp, GENERATED_XP_DAILY_CAP - used));
        s.xpGeneratedByDay[today] = used + xp;
      }
      addXp(s, xp, ex.title);
    }
  });
}

export function completeLesson(lessonId: string, title: string) {
  update((s) => {
    if (s.lessonsDone[lessonId]) return;
    s.lessonsDone[lessonId] = new Date().toISOString();
    addXp(s, 20, `Lektion: ${title}`);
  });
}

// ---------- Nivåer ----------

export const LEVEL_NAMES = ['Ej testad', 'Introducerad', 'Grundläggande', 'Förstår', 'Kan använda', 'Behärskar'];

/**
 * Kunskapsnivå 0–5. Flervalsfrågor m.m. kan som mest ge nivå 3.
 * Nivå 4–5 kräver självständigt lösta koduppgifter.
 */
export function topicLevel(t: TopicState | undefined): number {
  if (!t) return 0;
  const n = t.nKnowledge + t.nPractical;
  if (n < 3 && t.diagnosed !== null) return t.diagnosed;
  if (n === 0) return 0;
  const k = t.nKnowledge ? t.knowledge : t.practical;
  const p = t.practical;
  if (t.nPractical >= 3 && p >= 0.85 && t.independentSolves >= 3 && k >= 0.8) return 5;
  if (t.nPractical >= 2 && p >= 0.7 && t.independentSolves >= 2 && k >= 0.7) return 4;
  if (k >= 0.7) return 3;
  if (k >= 0.45) return 2;
  return 1;
}

export function isDue(t: TopicState | undefined, today = localDate()): boolean {
  return Boolean(t?.srs && t.srs.due <= today);
}

export function topicStats(topic: Topic, s: AppState = getState()) {
  const list = s.attempts.filter((a) => a.topic === topic);
  const correct = list.filter((a) => a.score === 1).length;
  return {
    attempts: list.length,
    correct,
    wrong: list.filter((a) => a.score < 0.5).length,
    hints: list.reduce((n, a) => n + a.hints, 0),
    solutions: list.filter((a) => a.solutionViewed).length,
  };
}

// ---------- XP-titlar ----------

export const TITLES: { xp: number; title: string }[] = [
  { xp: 0, title: 'Beginner' },
  { xp: 300, title: 'Apprentice' },
  { xp: 900, title: 'Code Explorer' },
  { xp: 2000, title: 'Junior Programmer' },
  { xp: 4000, title: 'System Builder' },
  { xp: 7000, title: 'C++ Developer' },
];

export function titleFor(xp: number) {
  let current = TITLES[0];
  let next: (typeof TITLES)[number] | null = null;
  for (const t of TITLES) {
    if (xp >= t.xp) current = t;
    else {
      next = t;
      break;
    }
  }
  return { current, next };
}
