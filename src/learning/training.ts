// Fritt träningsläge och dagligt pass. Regelbaserat: ämnen där du svarar fel får fler
// uppgifter, och efter ett fel kommer en liknande uppgift direkt (samma generator med nya
// värden, eller samma ämne och helst samma övningstyp).
import { COURSE_TOPICS, fits, knownTopics } from './needs';
import { ALL_EXERCISES } from '../content';
import { findGenerator, generatorsForTopic, type Generator } from '../content/generators';
import type { Exercise, ExerciseKind, Topic } from '../content/types';
import { PRACTICAL_KINDS, QUICK_KINDS } from '../content/types';
import { rng, type Rng } from '../lib/random';
import type { AppState } from '../lib/store';
import { nextStep } from './course';
import { dimensionOf } from './profile';
import { currentLevel, dueTopics, weakTopics } from './session';

export type TrainingType = 'mix' | 'snabb' | 'teori' | 'lasa' | 'fel' | 'praktisk';

export const TRAINING_TYPE_LABEL: Record<TrainingType, string> = {
  mix: 'Blandat',
  snabb: 'Snabbövningar',
  teori: 'Teorifrågor',
  lasa: 'Läsa kod',
  fel: 'Hitta och rätta fel',
  praktisk: 'Skriva kod',
};

export interface TrainingConfig {
  topics: Topic[];
  /** 1–5, eller null för valfri svårighet. */
  difficulty: number | null;
  /** Antal uppgifter, null = obegränsat. */
  count: number | null;
  type: TrainingType;
}

export interface TrainingHistoryItem {
  id: string;
  topic: Topic;
  score: number;
  /** Uppgiften är en miss som kom tillbaka i slutet av passet. */
  retry?: boolean;
}

/** Fria textsvar kan inte rättas automatiskt och tas därför inte med i träningen. */
const EXCLUDED: ExerciseKind[] = ['explain'];

function kindMatches(kind: ExerciseKind, type: TrainingType): boolean {
  if (EXCLUDED.includes(kind)) return false;
  if (type === 'mix') return true;
  if (type === 'snabb') return QUICK_KINDS.includes(kind);
  if (type === 'praktisk') return PRACTICAL_KINDS.includes(kind);
  return dimensionOf(kind) === type;
}

function inTopic(e: Exercise, t: Topic) {
  return e.topic === t || Boolean(e.also?.includes(t));
}

// Vilka (typ, svårighet) en generator kan ge, provat på några frön en gång.
const genShapes = new Map<string, { kind: ExerciseKind; difficulty: number }[]>();
function shapes(g: Generator) {
  let list = genShapes.get(g.id);
  if (!list) {
    list = [];
    for (let seed = 1; seed <= 12; seed++) {
      const ex = g.make(seed * 104729);
      if (!list.some((x) => x.kind === ex.kind && x.difficulty === ex.difficulty)) list.push({ kind: ex.kind, difficulty: ex.difficulty });
    }
    genShapes.set(g.id, list);
  }
  return list;
}

interface Filter {
  type: TrainingType | null;
  difficulty: number | null;
  kind?: ExerciseKind;
}

function okShape(kind: ExerciseKind, difficulty: number, f: Filter) {
  if (EXCLUDED.includes(kind)) return false;
  if (f.kind && kind !== f.kind) return false;
  if (f.type && !kindMatches(kind, f.type)) return false;
  if (f.difficulty !== null && Math.abs(difficulty - f.difficulty) > 1) return false;
  return true;
}

/** Finns det snabbövningar i ämnet? */
export function hasQuick(t: Topic): boolean {
  return ALL_EXERCISES.some((e) => inTopic(e, t) && QUICK_KINDS.includes(e.kind)) || generatorsForTopic(t).some((g) => shapes(g).some((x) => QUICK_KINDS.includes(x.kind)));
}

/** Ett nytt frö till en generator som ger en övning som passar filtret. */
function generatedId(r: Rng, g: Generator, f: Filter, avoid: string, known: readonly Topic[]): string | null {
  for (let i = 0; i < 30; i++) {
    const id = `${g.id}~${r.int(1, 2 ** 30)}`;
    if (id === avoid) continue;
    const ex = g.make(Number(id.split('~')[1]));
    if (okShape(ex.kind, ex.difficulty, f) && fits(ex, known)) return id;
  }
  return null;
}

/** Väljer en uppgift i ett ämne, med gradvis lösare filter så att det aldrig tar slut. */
function pickInTopic(s: AppState, r: Rng, t: Topic, filters: Filter[], seen: Set<string>, known: readonly Topic[], avoid = '', freshOnly = false): string | null {
  for (const f of filters) {
    for (const allowSeen of freshOnly ? [false] : [false, true]) {
      const statics = ALL_EXERCISES.filter((e) => inTopic(e, t) && fits(e, known) && okShape(e.kind, e.difficulty, f) && e.id !== avoid && (allowSeen || !seen.has(e.id)));
      const gens = generatorsForTopic(t).filter((g) => shapes(g).some((x) => okShape(x.kind, x.difficulty, f)));
      const useGen = gens.length > 0 && (statics.length === 0 || r.chance(0.5));
      if (useGen) {
        const id = generatedId(r, r.pick(gens), f, avoid, known);
        if (id) return id;
      }
      if (statics.length) {
        const unsolved = statics.filter((e) => !s.exercises[e.id]?.solved || s.exercises[e.id]?.solutionViewed);
        const from = unsolved.length && r.chance(0.7) ? unsolved : statics;
        return r.pick(from).id;
      }
    }
  }
  return null;
}

function filtersFor(cfg: TrainingConfig, kind?: ExerciseKind): Filter[] {
  const list: Filter[] = [];
  if (kind) list.push({ type: cfg.type, difficulty: cfg.difficulty, kind });
  list.push({ type: cfg.type, difficulty: cfg.difficulty }, { type: cfg.type, difficulty: null }, { type: null, difficulty: null });
  return list;
}

/** Nästa uppgift i träningsläget. Ger alltid ett id som går att visa. */
export function nextTrainingItem(s: AppState, cfg: TrainingConfig, history: TrainingHistoryItem[], seed: number): string {
  const r = rng(seed);
  const seen = new Set(history.map((h) => h.id));
  const last = history[history.length - 1];
  const before = history[history.length - 2];
  // Två missar i rad i samma ämne: byt ämne en stund. Missarna kommer ändå tillbaka i slutet av passet.
  const stuck = Boolean(last && before && last.score < 1 && before.score < 1 && last.topic === before.topic);
  const learnt = knownTopics(s);
  // Väljer man själv ett ämne längre fram får det och allt före det vara med, men inget senare.
  const reach = Math.max(-1, ...cfg.topics.map((t) => COURSE_TOPICS.indexOf(t)));
  const known = [...new Set([...learnt, ...COURSE_TOPICS.slice(0, reach + 1)])];
  const all = cfg.topics.length ? cfg.topics : learnt;
  const others = all.filter((t) => t !== last?.topic);
  const pause = stuck && others.length > 0;
  const topics = pause ? others : all;
  // Ämnen med få snabbövningar skulle annars ge samma uppgift om och om igen.
  const freshOnly = cfg.type === 'snabb';
  const filters = (kind?: ExerciseKind) => filtersFor(cfg, kind).filter((f) => !freshOnly || f.type === 'snabb');

  // Efter ett fel: en liknande uppgift direkt.
  if (last && last.score < 1 && !pause) {
    const g = findGenerator(last.id.split('~')[0]);
    if (g && last.id.includes('~')) {
      const id = generatedId(r, g, { type: null, difficulty: null }, last.id, known);
      if (id) return id;
    }
    if (topics.includes(last.topic)) {
      const lastKind = ALL_EXERCISES.find((e) => e.id === last.id)?.kind;
      const id = pickInTopic(s, r, last.topic, filters(lastKind), seen, known, last.id, freshOnly);
      if (id) return id;
    }
  }

  // Ämnen med många fel i den här omgången och låg nivå väljs oftare.
  const weights = topics.map((t) => {
    const errors = history.filter((h) => h.topic === t && h.score < 1).length;
    return 1 + 2 * errors + (5 - currentLevel(t, s)) / 5;
  });
  let x = r.next() * weights.reduce((a, b) => a + b, 0);
  let topic = topics[topics.length - 1];
  for (let i = 0; i < topics.length; i++) {
    x -= weights[i];
    if (x <= 0) {
      topic = topics[i];
      break;
    }
  }
  const order = [topic, ...r.shuffle(topics.filter((t) => t !== topic)), ...r.shuffle(known)];
  if (freshOnly) {
    for (const t of order) {
      const id = pickInTopic(s, r, t, filters(), seen, known, '', true);
      if (id) return id;
    }
  }
  for (const t of order) {
    const id = pickInTopic(s, r, t, filtersFor(cfg), seen, known);
    if (id) return id;
  }
  // Sista utvägen: den allra första övningen kräver ingenting.
  return ALL_EXERCISES[0].id;
}

/** Ämnen till dagens pass: sådant som är dags att repetera, svaga ämnen och kursämnet man är i. Aldrig något nytt. */
export function dailyTopics(s: AppState): Topic[] {
  const out: Topic[] = [];
  const known = knownTopics(s);
  const add = (t: Topic | undefined) => {
    if (t && !out.includes(t) && (known.includes(t) || !COURSE_TOPICS.includes(t))) out.push(t);
  };
  dueTopics(s).slice(0, 2).forEach(add);
  weakTopics(s, 3).forEach(add);
  add(nextStep(s)?.step.topic);
  if (!out.length) add(known[0]);
  return out;
}

/** Dagligt pass: ungefär en uppgift per tre minuter, var tredje är praktisk. */
export function dailyPlan(s: AppState, minutes: 15 | 30 | 45 | 60, seed: number): string[] {
  const n = Math.round(minutes / 3);
  const topics = dailyTopics(s);
  const plan: string[] = [];
  const history: TrainingHistoryItem[] = [];
  for (let i = 0; plan.length < n && i < n * 20; i++) {
    const t = topics[plan.length % topics.length];
    const type: TrainingType = plan.length % 3 === 2 ? 'praktisk' : 'mix';
    const id = nextTrainingItem(s, { topics: [t], difficulty: null, count: null, type }, history, seed + i * 7919);
    if (plan.includes(id)) continue;
    plan.push(id);
    history.push({ id, topic: t, score: 1 });
  }
  return plan;
}
