// Regelbaserad anpassning: väljer övningar, bygger dagens pass och prov, skapar Claude-prompter
// och studierapporter. Ingen AI – bara tydliga regler utifrån försök, fel, tips och repetition.
import { ALL_EXERCISES, MODULES, TOPIC_LABEL, getStaticExercise, moduleOfExercise } from '../content';
import { GENERATORS, generatorsForTopic, makeGenerated } from '../content/generators';
import { COURSE, partTopics } from '../content/course';
import { findVisualization } from '../content/visualizations';
import type { Exercise, Module, Topic } from '../content/types';
import { PRACTICAL_KINDS } from '../content/types';
import { addDays, daysBetween, localDate, weekStart } from '../lib/dates';
import { newSeed, rng } from '../lib/random';
import type { AppState } from '../lib/store';
import { isDue, LEVEL_NAMES, topicLevel } from './progress';
import { COURSE_TOPICS, fits, knownTopics } from './needs';

export function resolveExercise(id: string): Exercise | undefined {
  return getStaticExercise(id) ?? makeGenerated(id) ?? findVisualization(id);
}

/** Ämnen som projektbeskrivningen pekar ut som svaga – prioriteras. */
export const FOCUS_TOPICS: Topic[] = ['ifelse', 'logik', 'char', 'while', 'for', 'break', 'kombinera'];

export function moduleProgress(m: Module, s: AppState) {
  const lessons = m.lessons.filter((l) => s.lessonsDone[l.id]).length;
  const solved = m.exercises.filter((e) => s.exercises[e.id]?.solved).length;
  const exam = s.exams.filter((e) => e.type === 'module' && e.refId === m.id).sort((a, b) => b.date.localeCompare(a.date))[0];
  const total = m.lessons.length + m.exercises.length;
  return { lessons, solved, exam, pct: total ? (lessons + solved) / total : 0, done: Boolean(exam?.passed) || (lessons === m.lessons.length && solved >= Math.ceil(m.exercises.length * 0.7)) };
}

export function nextLesson(s: AppState) {
  for (const m of MODULES) for (const l of m.lessons) if (!s.lessonsDone[l.id]) return { module: m, lesson: l };
  return null;
}

/** Hur stark användaren är i ett ämne just nu (0–5), med självskattningen bara som start. */
export function currentLevel(topic: Topic, s: AppState): number {
  const t = s.topics[topic];
  const lvl = topicLevel(t);
  if (t && t.nKnowledge + t.nPractical > 0) return lvl;
  const self = s.settings.selfAssessment[topic];
  // Självskattning räknas som högst nivå 2 tills den bekräftats med övningar.
  return self === undefined ? 0 : Math.min(2, Math.round(self / 2));
}

export function weakTopics(s: AppState, n = 3): Topic[] {
  const touched = new Set<Topic>();
  for (const m of MODULES) if (m.lessons.some((l) => s.lessonsDone[l.id])) touched.add(m.topic);
  Object.keys(s.topics).forEach((t) => touched.add(t as Topic));
  FOCUS_TOPICS.forEach((t) => touched.add(t));
  // Ett ämne som inte är genomgånget är inte svagt, det är nytt.
  const known = knownTopics(s);
  const scored = [...touched, known[0]].filter((t, i, l) => l.indexOf(t) === i && (known.includes(t) || !COURSE_TOPICS.includes(t))).map((topic) => {
    const t = s.topics[topic];
    let w = 5 - currentLevel(topic, s);
    if (FOCUS_TOPICS.includes(topic)) w += 1;
    if (t?.wrongStreak) w += t.wrongStreak;
    if (isDue(t)) w += 1.5;
    return { topic, w };
  });
  return scored.sort((a, b) => b.w - a.w).slice(0, n).map((x) => x.topic);
}

export function dueTopics(s: AppState): Topic[] {
  return (Object.keys(s.topics) as Topic[]).filter((t) => isDue(s.topics[t]));
}

function recentlyDone(s: AppState, id: string, days = 2) {
  const st = s.exercises[id];
  return Boolean(st && daysBetween(st.lastAt.slice(0, 10), localDate()) < days);
}

/**
 * Väljer övningar i ett ämne. Olösta statiska övningar nära rätt svårighet först,
 * sedan genererade (nya värden varje gång). Lösningsvisade räknas som olösta.
 * Med `known` väljs bara uppgifter som inte kräver något utöver de ämnena.
 */
export function pickExercises(s: AppState, topic: Topic, count: number, opts: { difficulty?: number; practical?: boolean; seed?: number; known?: readonly Topic[] } = {}): string[] {
  const r = rng(opts.seed ?? newSeed());
  const target = opts.difficulty ?? s.topics[topic]?.difficulty ?? 2;
  let pool = ALL_EXERCISES.filter((e) => e.topic === topic || e.also?.includes(topic));
  const ok = (e: Exercise | undefined) => !opts.known || fits(e, opts.known);
  pool = pool.filter(ok);
  if (opts.practical !== undefined) pool = pool.filter((e) => PRACTICAL_KINDS.includes(e.kind) === opts.practical);
  const fresh = pool.filter((e) => !(s.exercises[e.id]?.solved && !s.exercises[e.id]?.solutionViewed) && !recentlyDone(s, e.id, 1));
  const ranked = r.shuffle(fresh).sort((a, b) => Math.abs(a.difficulty - target) - Math.abs(b.difficulty - target));
  const out = ranked.slice(0, count).map((e) => e.id);
  const gens = generatorsForTopic(topic).filter((g) => opts.practical === undefined || (g.make(1).kind === 'write') === opts.practical);
  let guard = 0;
  while (out.length < count && gens.length && guard++ < 50) {
    const id = `${r.pick(gens).id}~${r.int(1, 2 ** 30)}`;
    if (ok(makeGenerated(id))) out.push(id);
  }
  // Fyll på med repetition av redan lösta om inget annat finns.
  if (out.length < count) out.push(...r.shuffle(pool.map((e) => e.id).filter((id) => !out.includes(id))).slice(0, count - out.length));
  return out;
}

export interface SessionItem {
  label: string;
  reason: string;
  kind: 'lesson' | 'exercise';
  id: string;
}

/** Dagens pass: repetition, svagt område, nytt innehåll, kod och en kort quiz. */
export function dailySession(s: AppState, seed = Number(localDate().replace(/-/g, ''))): SessionItem[] {
  const items: SessionItem[] = [];
  const used = new Set<string>();
  const known = knownTopics(s);
  const add = (topic: Topic, label: string, reason: string, n: number, practical?: boolean) => {
    for (const id of pickExercises(s, topic, n + 2, { practical, seed: seed + items.length * 31, known })) {
      if (used.has(id) || n <= 0) continue;
      used.add(id);
      items.push({ label, reason, kind: 'exercise', id });
      n--;
    }
  };
  const due = dueTopics(s);
  if (due.length) add(due[0], 'Repetition', `${TOPIC_LABEL[due[0]]} är dags att repetera`, 2);
  const weak = weakTopics(s, 2);
  add(weak[0], 'Svagt område', `${TOPIC_LABEL[weak[0]]} behöver mer träning`, 2);
  const next = nextLesson(s);
  if (next) items.push({ label: 'Nytt', reason: `Modul ${next.module.number}: ${next.module.title}`, kind: 'lesson', id: next.lesson.id });
  const codeTopic = next && known.includes(next.module.topic) ? next.module.topic : weak[1] ?? weak[0];
  add(codeTopic, 'Kod', `Skriv eller rätta kod i ${TOPIC_LABEL[codeTopic]}`, 1, true);
  add(weak[1] ?? weak[0], 'Snabbquiz', `Kort kontroll av ${TOPIC_LABEL[weak[1] ?? weak[0]]}`, 2, false);
  return items;
}

// ---------- Prov ----------

export interface ExamPlan {
  type: 'diagnostic' | 'module' | 'weekly' | 'final' | 'part' | 'kingdom';
  refId: string;
  title: string;
  description: string;
  items: string[];
}

const KNOWLEDGE_KINDS = ['mcq', 'predict', 'fill', 'order', 'trace'];
/** Passar inte i prov: fria svar bedöms av dig själv, och skriv ur minnet visar svaret först. */
const NOT_IN_EXAM: (string | undefined)[] = ['explain', 'recall'];

/** Generatorer med frågor som går att använda i prov. */
function examGenerators(topic: Topic) {
  return generatorsForTopic(topic).filter((g) => {
    const kind = g.make(1).kind;
    return kind !== 'write' && !NOT_IN_EXAM.includes(kind);
  });
}

function sampleFrom(r: ReturnType<typeof rng>, list: Exercise[], n: number) {
  return r.shuffle(list).slice(0, n).map((e) => e.id);
}

export function buildExam(type: ExamPlan['type'], refId: string, s: AppState, seed = newSeed()): ExamPlan {
  const r = rng(seed);
  if (type === 'part') return buildPartExam(refId, s, r);
  if (type === 'module') {
    const m = MODULES.find((x) => x.id === refId)!;
    const known = COURSE_TOPICS.slice(0, COURSE_TOPICS.indexOf(m.topic) + 1);
    const own = m.exercises.filter((e) => fits(e, known));
    const k = sampleFrom(r, own.filter((e) => KNOWLEDGE_KINDS.includes(e.kind)), 6);
    const p = sampleFrom(r, own.filter((e) => e.kind === 'write' || e.kind === 'fix'), 2);
    const gens = (m.generators ?? []).map((g) => `${g}~${r.int(1, 2 ** 30)}`).filter((id) => fits(makeGenerated(id), known)).slice(0, 2);
    return { type, refId, title: `Modulprov: ${m.title}`, description: 'Kunskapsfrågor och kodning. Inga tips under provet. Godkänt: minst 70 % på båda delarna.', items: [...k, ...gens, ...p] };
  }
  if (type === 'diagnostic') {
    const topics: Topic[] = ['variabler', 'io', 'operatorer', 'ifelse', 'logik', 'char', 'while', 'for', 'break', 'kombinera'];
    const items: string[] = [];
    for (const t of topics) {
      const g = examGenerators(t)[0];
      if (g) items.push(`${g.id}~${r.int(1, 2 ** 30)}`);
      else items.push(...sampleFrom(r, ALL_EXERCISES.filter((e) => e.topic === t && KNOWLEDGE_KINDS.includes(e.kind)), 1));
    }
    items.push(...sampleFrom(r, ALL_EXERCISES.filter((e) => ['ifelse', 'while', 'logik'].includes(e.topic) && e.kind === 'write' && e.difficulty <= 3), 2));
    return { type, refId: 'diag', title: 'Diagnostiskt prov', description: 'Visar var du står i nivå 1:s ämnen. Resultatet ersätter självskattningen som startpunkt.', items };
  }
  if (type === 'kingdom') {
    // En kunskapsfråga per förkunskap, en kombinerad läsuppgift och två koduppgifter i spelstil.
    const prereq: Topic[] = ['ifelse', 'logik', 'char', 'while', 'break'];
    const items: string[] = [];
    for (const t of [...prereq, 'kombinera' as Topic]) {
      const gens = examGenerators(t);
      if (gens.length) items.push(`${r.pick(gens).id}~${r.int(1, 2 ** 30)}`);
      else items.push(...sampleFrom(r, ALL_EXERCISES.filter((e) => e.topic === t && KNOWLEDGE_KINDS.includes(e.kind)), 1));
    }
    const writes = (topics: Topic[]) => ALL_EXERCISES.filter((e) => topics.includes(e.topic) && (e.kind === 'write' || e.kind === 'fix') && e.difficulty >= 2 && e.difficulty <= 3);
    items.push(...sampleFrom(r, writes(['while', 'break']), 1), ...sampleFrom(r, writes(['ifelse', 'char', 'logik']), 1));
    return {
      type,
      refId: 'p-kingdom',
      title: 'Redo för Medieval Kingdom?',
      description: 'Kontrollerar förkunskaperna till slutprojektet: if/else, logik, char, while och break. Inga tips. Godkänt: minst 70 % på både kunskap och kod.',
      items,
    };
  }
  if (type === 'weekly') {
    const since = addDays(localDate(), -7);
    const topics = [...new Set(s.attempts.filter((a) => a.at.slice(0, 10) >= since).map((a) => a.topic))];
    const list = topics.length ? topics : weakTopics(s, 3);
    const items = list.slice(0, 5).flatMap((t) =>
      pickExercises(s, t, 6, { seed: r.int(1, 1e9), known: knownTopics(s) })
        .filter((id) => !NOT_IN_EXAM.includes(resolveExercise(id)?.kind))
        .slice(0, 2),
    );
    return { type, refId: weekStart(localDate()), title: 'Veckoprov', description: 'Blandade frågor från veckans ämnen.', items: items.slice(0, 10) };
  }
  const level = Number(refId);
  const mods = MODULES.filter((m) => m.level === level);
  const items = [
    ...sampleFrom(r, mods.flatMap((m) => m.exercises.filter((e) => KNOWLEDGE_KINDS.includes(e.kind))), 10),
    ...sampleFrom(r, mods.flatMap((m) => m.exercises.filter((e) => e.kind === 'write' && e.difficulty >= 2)), 3),
  ];
  return { type, refId, title: `Slutprov nivå ${level}`, description: 'Hela nivån. Kunskap och kodning redovisas var för sig.', items };
}

/** Delprov: 6 kunskapsfrågor och 2 kodövningar ur delen, plus 2 repetitionsfrågor från tidigare delar. */
function buildPartExam(partId: string, s: AppState, r: ReturnType<typeof rng>): ExamPlan {
  const i = COURSE.findIndex((p) => p.id === partId);
  const part = COURSE[i];
  const mods = part.modules.map((id) => MODULES.find((m) => m.id === id)!);
  const ownTopics = [...new Set(mods.map((m) => m.topic))];
  const known = partTopics(i);
  const exs = mods.flatMap((m) => m.exercises.filter((e) => e.kind !== 'explain' && fits(e, known)));
  const knowledge = sampleFrom(r, exs.filter((e) => KNOWLEDGE_KINDS.includes(e.kind)), 6);
  const gens = ownTopics.flatMap((t) => examGenerators(t));
  for (let tries = 0; knowledge.length < 6 && gens.length && tries < 60; tries++) {
    const id = `${r.pick(gens).id}~${r.int(1, 2 ** 30)}`;
    if (fits(makeGenerated(id), known)) knowledge.push(id);
  }
  const practicalPool = r.shuffle(exs.filter((e) => e.kind === 'write' || e.kind === 'fix' || e.kind === 'review'));
  const practical = practicalPool.slice(0, 2 + Math.max(0, 6 - knowledge.length)).map((e) => e.id);
  const earlier = COURSE.slice(0, i).flatMap((p) => p.modules.map((id) => MODULES.find((m) => m.id === id)!.topic));
  const review: string[] = [];
  for (const t of r.shuffle([...new Set(earlier)]).slice(0, 2)) {
    const id = pickExercises(s, t, 4, { practical: false, seed: r.int(1, 2 ** 30), known }).find((c) => !NOT_IN_EXAM.includes(resolveExercise(c)?.kind));
    if (id) review.push(id);
  }
  return {
    type: 'part',
    refId: partId,
    title: `Delprov ${part.number}: ${part.title}`,
    description: 'Frågor och kod från delen, plus lite repetition. Inga tips under provet. Godkänt: minst 70 %.',
    items: [...knowledge, ...review, ...practical],
  };
}

// ---------- Hjälp från Claude (kopierbar prompt, inget API-anrop) ----------

export function claudePrompt(ex: Exercise, code: string | undefined, error: string | undefined, attempts: number): string {
  const lines = [
    'Jag lär mig C++ (målet är spelutveckling i Unreal Engine) och har fastnat på en övning.',
    'Ge mig ledtrådar och förklara tankesättet – ge mig INTE hela lösningen. Ställ gärna en motfråga.',
    '',
    `Ämne: ${TOPIC_LABEL[ex.topic]}`,
    `Övning: ${ex.title}`,
    `Mål: ${ex.goal}`,
    `Uppgift: ${ex.prompt}`,
    `Antal försök hittills: ${attempts}`,
  ];
  if (code) lines.push('', 'Min kod:', '```cpp', code, '```');
  if (error) lines.push('', 'Fel / resultat:', '```', error.slice(0, 3000), '```');
  return lines.join('\n');
}

// ---------- Studierapport ----------

export function studyReport(s: AppState): string {
  const total = Object.values(s.studySeconds).reduce((a, b) => a + b, 0);
  const week = weekStart(localDate());
  const weekSec = Object.entries(s.studySeconds).filter(([d]) => d >= week).reduce((a, [, v]) => a + v, 0);
  const topics = Object.keys(TOPIC_LABEL) as Topic[];
  const lines = [
    '# Studierapport – CodeQuest C++',
    `Datum: ${localDate()}`,
    '',
    `- Total studietid: ${(total / 3600).toFixed(1)} h (denna vecka ${Math.round(weekSec / 60)} min)`,
    `- Lektioner klara: ${Object.keys(s.lessonsDone).length}`,
    `- Övningar lösta: ${Object.values(s.exercises).filter((e) => e.solved).length}`,
    `- Uppdrag klara: ${Object.values(s.missions ?? {}).filter((m) => m.done).length} (varav ${Object.values(s.missions ?? {}).filter((m) => m.done && m.independent).length} utan att visa lösningen)`,
    `- XP: ${s.xp}`,
    '',
    '## Nivå per ämne',
    ...topics.filter((t) => s.topics[t]).map((t) => `- ${TOPIC_LABEL[t]}: ${LEVEL_NAMES[topicLevel(s.topics[t])]} (kunskap ${Math.round((s.topics[t]!.knowledge) * 100)} %, kod ${Math.round(s.topics[t]!.practical * 100)} %)`),
    '',
    '## Svaga områden just nu',
    ...weakTopics(s, 3).map((t) => `- ${TOPIC_LABEL[t]}`),
    '',
    '## Vanligaste kompileringsfel',
    ...Object.entries(s.errorStats).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `- ${k}: ${v}`),
    '',
    '## Prov',
    ...s.exams.slice(-8).map((e) => `- ${e.date} ${e.type} ${e.refId}: kunskap ${Math.round(e.knowledge * 100)} %${e.practical !== null ? `, kod ${Math.round(e.practical * 100)} %` : ''} ${e.passed ? '(godkänt)' : ''}`),
  ];
  return lines.join('\n');
}

export function moduleTitle(exId: string): string {
  const m = moduleOfExercise.get(exId);
  if (m) return `Modul ${m.number}: ${m.title}`;
  const g = GENERATORS.find((x) => exId.startsWith(x.id + '~'));
  return g ? `Genererad: ${g.label}` : '';
}
