// Samlar allt utbildningsinnehåll. Nya moduler läggs till i MODULES.
import type { Exercise, Level, Module, Topic } from './types';
import { m01, m02, m03, m04 } from './modules/level1a';
import { m05, m06, m07 } from './modules/level1b';
import { m08, m09 } from './modules/level1c';
import { m10, m11, m12 } from './modules/level1d';
import { m13, m14, m15, m16 } from './modules/level2a';
import { m17, m18, m19, m20, m21 } from './modules/level2b';
import { m22, m23, m24 } from './modules/level3';
import { m25, m26 } from './modules/level4';
import { m27, m28, m29 } from './modules/level5';
import { m30 } from './modules/level5b';
import { REVIEW_EXERCISES } from './reviews';
import { MATH_EXERCISES } from './math';
import { QUICK_EXERCISES } from './quick';

export const LEVELS: Level[] = [
  { number: 1, title: 'C++ Fundamentals', subtitle: 'Nivå 1', available: true, description: 'Programmets grunder: variabler, villkor, loopar och hur delarna samverkar.' },
  { number: 2, title: 'Independent C++ Programmer', subtitle: 'Nivå 2', available: true, description: 'Funktioner, scope, switch, arrays, vectors, strings, structs, felsökning och större projekt.' },
  { number: 3, title: 'Objektorienterad programmering', subtitle: 'Nivå 3', available: true, description: 'Klasser, konstruktorer, inkapsling, arv och polymorfism – grunden för Unreals klasser.' },
  { number: 4, title: 'Modern C++', subtitle: 'Nivå 4', available: true, description: 'Smarta pekare, referenser på djupet, templates, lambdas och standardbibliotekets algoritmer.' },
  { number: 5, title: 'Unreal Engine C++', subtitle: 'Nivå 5', available: true, description: 'UCLASS, UPROPERTY, Actors, Components, Gameplay Framework och samspelet med Blueprints.' },
  { number: 6, title: 'AI-assisterad spelutveckling', subtitle: 'Nivå 6', available: false, description: 'Arbeta med Claude Code i större spelprojekt: specificera, granska, felsöka och refaktorera.' },
];

export const MODULES: Module[] = [m01, m02, m03, m04, m05, m06, m07, m08, m09, m10, m11, m12,
  m13, m14, m15, m16, m17, m18, m19, m20, m21,
  m22, m23, m24, m25, m26,
  m27, m28, m29, m30,
];

export const TOPIC_LABEL: Record<Topic, string> = {
  struktur: 'Programstruktur',
  variabler: 'Variabler och datatyper',
  operatorer: 'Matematik och operatorer',
  io: 'Input och output',
  jamforelse: 'Jämförelseoperatorer',
  ifelse: 'if och else',
  logik: 'Logiska operatorer',
  char: 'char och menyer',
  while: 'while-loopar',
  for: 'for-loopar',
  break: 'break och continue',
  kombinera: 'Kombinera system',
  funktioner: 'Funktioner',
  scope: 'Scope',
  switch: 'switch och enum',
  arrays: 'Arrays',
  vectors: 'Vectors',
  strings: 'Strings',
  structs: 'Structs',
  debugging: 'Debugging och granskning',
  klasser: 'Klasser och objekt',
  inkapsling: 'Konstruktorer och inkapsling',
  arv: 'Arv och polymorfism',
  pekare: 'Referenser och pekare',
  modern: 'Modern C++',
  unreal: 'Unreal-klasser',
  actors: 'Actors och Components',
  unrealpraktik: 'Unreal i praktiken',
  matte: 'Spelmatematik',
};

// Granskningsövningarna och snabbövningarna hör inte till någon modul men finns i träningen.
export const ALL_EXERCISES: Exercise[] = [...MODULES.flatMap((m) => m.exercises), ...REVIEW_EXERCISES, ...MATH_EXERCISES, ...QUICK_EXERCISES];
const byId = new Map(ALL_EXERCISES.map((e) => [e.id, e]));
export const moduleOfExercise = new Map<string, Module>();
MODULES.forEach((m) => m.exercises.forEach((e) => moduleOfExercise.set(e.id, m)));

export function findModule(id: string) {
  return MODULES.find((m) => m.id === id);
}

export function getStaticExercise(id: string): Exercise | undefined {
  return byId.get(id);
}

export function findLesson(id: string) {
  for (const m of MODULES) {
    const l = m.lessons.find((x) => x.id === id);
    if (l) return { module: m, lesson: l };
  }
  return undefined;
}

export function moduleForTopic(topic: Topic): Module | undefined {
  return MODULES.find((m) => m.topic === topic);
}
