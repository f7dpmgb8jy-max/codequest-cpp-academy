// Kursen: hela innehållet som en väg i delar. Stegen härleds från modulerna
// (lektioner, övningar), uppdragen och projekten så att inget behöver skrivas två gånger.
// Ordning per modul: lär dig → några lätta frågor → (nästa lektion …) → skriv kod →
// svårare övningar → repetition. Varje del slutar med stort prov (om något) och delprov.
import { findModule, getStaticExercise } from './index';
import { MISSIONS, type Mission } from './missions';
import { codeNeeds, exerciseNeeds, missing, textNeeds } from './needs';
import { findUnrealTask } from './unreal';
import type { Exercise, ExerciseKind, Topic } from './types';

export type StepKind = 'learn' | 'exercise' | 'mission' | 'repeat' | 'exam' | 'project' | 'unreal';

export interface CourseStep {
  id: string;
  kind: StepKind;
  /** Lektion-, övnings-, uppdrags-, del- (repeat/exam) eller projekt-id. */
  ref: string;
  title: string;
  topic?: Topic;
}

export interface CoursePart {
  id: string;
  number: number;
  title: string;
  summary: string;
  modules: string[];
  projects: string[];
  /** Valfria projekt i Unreal Engine (id i UNREAL_TASKS), före delprovet. */
  unreal: string[];
  steps: CourseStep[];
}

export const STEP_LABEL: Record<StepKind, string> = {
  learn: 'Lär dig',
  exercise: 'Övning',
  mission: 'Skriv kod',
  repeat: 'Repetition',
  exam: 'Delprov',
  project: 'Stort prov',
  unreal: 'I Unreal (valfritt)',
};

const PLAN: Omit<CoursePart, 'steps'>[] = [
  { id: 'd1', number: 1, title: 'Hej och variabler', summary: 'Ditt första program, cout och att spara värden.', modules: ['m01', 'm02'], projects: [], unreal: [] },
  { id: 'd2', number: 2, title: 'Räkna och fråga', summary: 'Matematik, cin och att läsa in från spelaren.', modules: ['m03', 'm04'], projects: [], unreal: [] },
  { id: 'd3', number: 3, title: 'Jämförelser och if', summary: 'Låt programmet välja väg.', modules: ['m05', 'm06'], projects: [], unreal: [] },
  { id: 'd4', number: 4, title: 'Logik och menyer', summary: '&&, ||, ! och menyer med char.', modules: ['m07', 'm08'], projects: [], unreal: [] },
  { id: 'd5', number: 5, title: 'while och for', summary: 'Upprepa kod med loopar.', modules: ['m09', 'm10'], projects: [], unreal: [] },
  { id: 'd6', number: 6, title: 'Spelloopar', summary: 'break, continue och allt tillsammans.', modules: ['m11', 'm12'], projects: ['p-kingdom'], unreal: [] },
  { id: 'd7', number: 7, title: 'Funktioner', summary: 'Dela upp koden och förstå scope.', modules: ['m13', 'm14'], projects: [], unreal: [] },
  { id: 'd8', number: 8, title: 'Val och listor', summary: 'switch, arrays och vector.', modules: ['m15', 'm16', 'm17'], projects: [], unreal: [] },
  { id: 'd9', number: 9, title: 'Text och strukturer', summary: 'string och struct.', modules: ['m18', 'm19'], projects: ['p-inventory'], unreal: [] },
  { id: 'd10', number: 10, title: 'Felsök och bygg', summary: 'Hitta fel, granska kod och bygg större program.', modules: ['m20', 'm21'], projects: ['p-combat', 'p-dungeon'], unreal: [] },
  { id: 'd11', number: 11, title: 'Klasser och objekt', summary: 'Egna typer med både data och funktioner.', modules: ['m22'], projects: [], unreal: [] },
  { id: 'd12', number: 12, title: 'Konstruktorer och inkapsling', summary: 'private, getters, setters och konstruktorer.', modules: ['m23'], projects: [], unreal: [] },
  { id: 'd13', number: 13, title: 'Arv och polymorfism', summary: 'Basklasser, virtual och override – så som Unreal är byggt.', modules: ['m24'], projects: [], unreal: [] },
  { id: 'd14', number: 14, title: 'Referenser och pekare', summary: 'Adresser, pekare, nullptr och ->, som i all Unreal-kod.', modules: ['m25'], projects: [], unreal: [] },
  { id: 'd15', number: 15, title: 'Modern C++', summary: 'auto, unique_ptr, lambdas och algoritmer. Avslutas med ett stort prov.', modules: ['m26'], projects: ['p-oop'], unreal: [] },
  { id: 'd16', number: 16, title: 'Unreal-klasser', summary: 'Från vanlig C++ till Unreal: makron, prefix, UPROPERTY och Unreals typer.', modules: ['m27'], projects: [], unreal: ['u1'] },
  { id: 'd17', number: 17, title: 'Actors och Components', summary: 'BeginPlay, Tick, DeltaTime och komponenter.', modules: ['m28'], projects: [], unreal: ['u2', 'u3'] },
  { id: 'd18', number: 18, title: 'Unreal i praktiken', summary: 'Kollisioner, events, Cast och att granska AI-genererad Unreal-kod.', modules: ['m29'], projects: [], unreal: ['u4'] },
  { id: 'd19', number: 19, title: 'Spelsystem i Unreal', summary: 'Character, Enhanced Input, liv, interaktion, inventory och uppdrag som komponenter.', modules: ['m30'], projects: [], unreal: ['u5', 'u6', 'u7', 'u8', 'u9'] },
];

const PROJECT_TITLE: Record<string, string> = {
  'p-kingdom': 'Bygg Medieval Kingdom',
  'p-inventory': 'Bygg ett inventariesystem',
  'p-combat': 'Bygg ett stridssystem',
  'p-dungeon': 'Planera och bygg en dungeon',
  'p-oop': 'Bygg arenan med klasser',
};

const KIND_RANK: Partial<Record<ExerciseKind, number>> = { mcq: 0, predict: 1, fill: 2, order: 3, trace: 4, visualize: 5, fix: 6, review: 7, write: 8 };
const EASY: ExerciseKind[] = ['mcq', 'predict', 'fill', 'order', 'trace', 'visualize'];
const PER_LESSON = 3;
const PER_MODULE = 8;

function exerciseStep(e: Exercise): Omit<CourseStep, 'id'> {
  return { kind: 'exercise', ref: e.id, title: e.title, topic: e.topic };
}

function buildSteps(plan: Omit<CoursePart, 'steps'>): CourseStep[] {
  const out: Omit<CourseStep, 'id'>[] = [];
  for (const mid of plan.modules) {
    const mod = findModule(mid)!;
    const usable = mod.exercises
      .filter((e) => e.kind !== 'explain')
      .sort((a, b) => a.difficulty - b.difficulty || (KIND_RANK[a.kind] ?? 9) - (KIND_RANK[b.kind] ?? 9));
    const easy = usable.filter((e) => EASY.includes(e.kind));
    const hard = usable.filter((e) => !EASY.includes(e.kind));
    let used = 0;
    for (const lesson of mod.lessons) {
      out.push({ kind: 'learn', ref: lesson.id, title: lesson.title, topic: mod.topic });
      for (const e of easy.splice(0, PER_LESSON)) {
        out.push(exerciseStep(e));
        used++;
      }
    }
    // Skriv kod-uppdrag varvade med svårare övningar och de lätta som är kvar.
    const missions = MISSIONS.filter((x) => x.module === mid);
    while (missions.length || (used < PER_MODULE && (hard.length || easy.length))) {
      const m = missions.shift();
      if (m) out.push({ kind: 'mission', ref: m.id, title: m.title, topic: mod.topic });
      if (used < PER_MODULE && (hard.length || easy.length)) {
        const next = hard.length && (used % 2 === 1 || !easy.length) ? hard.shift()! : easy.shift()!;
        out.push(exerciseStep(next));
        used++;
      }
    }
    out.push({ kind: 'repeat', ref: plan.id, title: 'Repetition: blandat från allt hittills', topic: mod.topic });
  }
  for (const p of plan.projects) out.push({ kind: 'project', ref: p, title: PROJECT_TITLE[p] ?? p });
  for (const u of plan.unreal) out.push({ kind: 'unreal', ref: u, title: findUnrealTask(u)?.title ?? u });
  out.push({ kind: 'exam', ref: plan.id, title: `Delprov: ${plan.title}` });
  return out.map((s, i) => ({ ...s, id: `${plan.id}-${i + 1}` }));
}

export function missionNeeds(m: Mission): Topic[] {
  return [...new Set([...codeNeeds(`${m.starter}\n${m.solution}`), ...textNeeds([m.brief, ...m.hints].join('\n'))])];
}

export function stepNeeds(step: CourseStep): Topic[] {
  if (step.kind === 'exercise') return exerciseNeeds(getStaticExercise(step.ref)!);
  if (step.kind === 'mission') return missionNeeds(MISSIONS.find((m) => m.id === step.ref)!);
  return [];
}

/**
 * Ett steg får inte använda något som inte är genomgånget. Behöver det ett senare ämne väntar det
 * tills lektionen om ämnet är läst, och hamnar före repetitionen där. Stegens id sätts innan
 * ordningen ändras, så att sparade framsteg fortfarande hör till rätt steg.
 */
function inOrder(steps: CourseStep[], known: Topic[]): CourseStep[] {
  const out: CourseStep[] = [];
  let waiting: CourseStep[] = [];
  for (const step of steps) {
    if (step.kind === 'learn' && step.topic && !known.includes(step.topic)) known.push(step.topic);
    if (!['learn', 'exercise', 'mission'].includes(step.kind)) {
      const ready = waiting.filter((w) => !missing(stepNeeds(w), known).length || step.kind === 'exam');
      out.push(...ready);
      waiting = waiting.filter((w) => !ready.includes(w));
    }
    if (missing(stepNeeds(step), known).length) waiting.push(step);
    else out.push(step);
  }
  return out;
}

const taught: Topic[] = [];
export const COURSE: CoursePart[] = PLAN.map((p) => ({ ...p, steps: inOrder(buildSteps(p), taught) }));

const stepIndex = new Map<string, { part: CoursePart; step: CourseStep; index: number }>();
COURSE.forEach((part) => part.steps.forEach((step, index) => stepIndex.set(step.id, { part, step, index })));

export function findPart(id: string): CoursePart | undefined {
  return COURSE.find((p) => p.id === id);
}

export function findStep(id: string) {
  return stepIndex.get(id);
}

export function partIndex(id: string): number {
  return COURSE.findIndex((p) => p.id === id);
}

/** Ämnen som tas upp i del 0..index (i kursordning, utan dubbletter). */
export function partTopics(index: number): Topic[] {
  const topics: Topic[] = [];
  for (const p of COURSE.slice(0, index + 1))
    for (const mid of p.modules) {
      const t = findModule(mid)!.topic;
      if (!topics.includes(t)) topics.push(t);
    }
  return topics;
}

/** Delar upp en lektion i kort, ett per ##-avsnitt. En inledning med bara rubrik blir inget kort. */
export function lessonCards(body: string): { title: string; body: string }[] {
  const chunks = body.split(/^(?=## )/m);
  const cards: { title: string; body: string }[] = [];
  for (const chunk of chunks) {
    const lines = chunk.trim().split('\n');
    const head = lines[0].match(/^#{1,2}\s+(.*)$/);
    const rest = (head ? lines.slice(1) : lines).join('\n').trim();
    if (head && !rest) continue;
    cards.push({ title: head ? head[1].trim() : '', body: rest });
  }
  return cards.length ? cards : [{ title: '', body: body.trim() }];
}
