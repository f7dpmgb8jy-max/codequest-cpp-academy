// Lokal lagring av all studiedata. En enda JSON-post i localStorage (versionerad).
// Export/import av samma JSON gör det möjligt att flytta mellan enheter.
import { useSyncExternalStore } from 'react';
import type { Topic } from '../content/types';
import type { NotePage } from '../content/notes';

export const STORAGE_KEY = 'codequest:v1';
export const SCHEMA_VERSION = 2;
/** En sparfil som inte gick att läsa läggs undan här i stället för att skrivas över. */
export const BROKEN_KEY = 'codequest:v1-trasig';
/** Säkerhetskopia av sparfilen från före kursen (version 1). */
export const BACKUP_KEY = 'codequest:v1-backup';

export interface Attempt {
  at: string; // ISO-tid
  exerciseId: string;
  baseId: string; // generator-id eller samma som exerciseId
  topic: Topic;
  also?: Topic[];
  kind: string;
  difficulty: number;
  score: number; // 0..1
  hints: number;
  solutionViewed: boolean;
  /** Var i appen: lektion, träning, dagens pass, prov. */
  context: 'lesson' | 'practice' | 'daily' | 'exam' | 'project';
  error?: string; // felkategori vid kompileringsfel
}

export interface Srs {
  interval: number; // dagar
  due: string; // YYYY-MM-DD
  ease: number;
}

export interface TopicState {
  knowledge: number; // 0..1, glidande medelvärde av kunskapsfrågor
  practical: number; // 0..1, glidande medelvärde av koduppgifter
  nKnowledge: number;
  nPractical: number;
  independentSolves: number;
  difficulty: number; // aktuell rekommenderad svårighetsgrad 1..5
  rightStreak: number;
  wrongStreak: number;
  lastPracticed: string | null;
  srs: Srs | null;
  diagnosed: number | null; // nivå 0..5 från diagnostiskt prov
}

export interface ExerciseStatus {
  tries: number;
  best: number;
  solved: boolean;
  independent: boolean;
  solutionViewed: boolean;
  lastAt: string;
}

/** En fil utöver huvudfilen i ett projekt i Studion. */
export interface ProjectFile {
  name: string;
  code: string;
}

export interface ProjectTest {
  name: string;
  stdin: string;
  expected: string;
}

/**
 * Ett program i Studion. Fälten efter updatedAt tillkom i 3.0 och är valfria, så att äldre program
 * och säkerhetskopior fungerar oförändrade.
 */
export interface WorkshopFile {
  id: string;
  name: string;
  /** Huvudfilen (den med main). */
  code: string;
  stdin: string;
  updatedAt: string;
  mainName?: string;
  files?: ProjectFile[];
  folder?: string;
  /** Unreal-kod kan inte kompileras i appen. */
  kind?: 'cpp' | 'unreal';
  tests?: ProjectTest[];
  plan?: string;
  docs?: string;
}

/** Egen statistik för Debugging Academy. */
export interface DebugStat {
  tries: number;
  solved: boolean;
  /** Högsta hjälpnivå som använts (0 = helt själv). */
  help: number;
  explained: boolean;
  at: string;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExamResult {
  id: string;
  type: 'diagnostic' | 'module' | 'weekly' | 'final' | 'part' | 'kingdom';
  refId: string; // modul-id eller nivå
  date: string;
  knowledge: number; // 0..1
  practical: number | null; // 0..1, null om inga praktiska uppgifter
  score: number;
  passed: boolean;
  perTopic: Partial<Record<Topic, number>>;
}

export interface ProjectState {
  code: string;
  milestonesDone: Record<string, string>;
  plan: Record<number, string>;
  completedAt?: string;
}

export interface MissionState {
  /** Tidpunkt när uppdraget klarades första gången. */
  done?: string;
  tries: number;
  hints: number;
  solutionViewed: boolean;
  /** Klarat utan att ha visat lösningen. */
  independent?: boolean;
}

export interface Diagnosis {
  at: string;
  /** Valt alternativ per fråga, null = vet inte. */
  answers: (number | null)[];
  chapter: number;
  startMission: string;
}

export interface Settings {
  theme: 'auto' | 'light' | 'dark';
  fontSize: number;
  compiler: 'ce' | 'wandbox';
  compileNoticeSeen: boolean;
  dailyMinutes: number;
  daysPerWeek: number;
  showStreak: boolean;
  /** Ljudeffekter i övningar och prov. */
  sound: 'av' | 'lag' | 'normal';
  /** Kort ljud för varje knapp. */
  tapSound: boolean;
  selfAssessment: Partial<Record<Topic, number>>;
  /** Hur förklaringar formuleras. */
  explainStyle: 'enkel' | 'niva' | 'teknisk' | 'unreal';
}

export interface AppState {
  version: number;
  createdAt: string;
  settings: Settings;
  lessonsDone: Record<string, string>;
  attempts: Attempt[];
  exercises: Record<string, ExerciseStatus>;
  topics: Partial<Record<Topic, TopicState>>;
  xp: number;
  xpLog: { at: string; amount: number; reason: string }[];
  xpGeneratedByDay: Record<string, number>;
  studySeconds: Record<string, number>;
  savedCode: Record<string, string>;
  workshop: WorkshopFile[];
  notes: Note[];
  /** Anteckningsbokens sidor, importerade från en lokal JSON-fil. Lämnar aldrig enheten. */
  importedNotes: NotePage[];
  exams: ExamResult[];
  projects: Record<string, ProjectState>;
  errorStats: Record<string, number>;
  milestones: Record<string, string>;
  lastLocation: { path: string; title: string } | null;
  missions: Record<string, MissionState>;
  diagnosis: Diagnosis | null;
  debug: Record<string, DebugStat>;
  /** Kursen: klara steg som inte syns i andra fält (repetition, delprov, stort prov). */
  course: { done: Record<string, string>; startedAt: string; checks: Record<string, number[]> };
  /** När en säkerhetskopia senast sparades, och när påminnelsen senast sköts upp. */
  backup?: { savedAt?: string; laterAt?: string };
}

/** Självskattning från projektbeskrivningen (0–5). Används som startpunkt, inte som bevis. */
export const DEFAULT_SELF_ASSESSMENT: Partial<Record<Topic, number>> = {
  variabler: 4,
  io: 4,
  operatorer: 3,
  ifelse: 3,
  logik: 1,
  char: 1,
  for: 2,
  while: 2,
  break: 2,
  kombinera: 1,
};

export function defaultState(): AppState {
  return {
    version: SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    settings: {
      theme: 'dark',
      fontSize: 16,
      compiler: 'ce',
      compileNoticeSeen: false,
      dailyMinutes: 45,
      daysPerWeek: 4,
      showStreak: false,
      sound: 'normal',
      tapSound: true,
      selfAssessment: {},
      explainStyle: 'niva',
    },
    lessonsDone: {},
    attempts: [],
    exercises: {},
    topics: {},
    xp: 0,
    xpLog: [],
    xpGeneratedByDay: {},
    studySeconds: {},
    importedNotes: [],
    savedCode: {},
    workshop: [],
    notes: [],
    exams: [],
    projects: {},
    errorStats: {},
    milestones: {},
    lastLocation: null,
    missions: {},
    diagnosis: null,
    debug: {},
    course: { done: {}, startedAt: new Date().toISOString(), checks: {} },
  };
}

/** Fyller i saknade fält så att äldre sparfiler fungerar med nyare appversioner. */
export function migrate(raw: unknown): AppState {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<AppState>;
  if ((r.version ?? 1) < 2) {
    // Kursen börjar från noll: behåll bara inställningar och användarens egna filer.
    return {
      ...base,
      settings: { ...base.settings, ...(r.settings ?? {}), selfAssessment: {} },
      workshop: r.workshop ?? [],
      notes: r.notes ?? [],
      savedCode: r.savedCode ?? {},
    };
  }
  return {
    ...base,
    ...r,
    version: SCHEMA_VERSION,
    settings: { ...base.settings, ...(r.settings ?? {}) },
    course: { ...base.course, ...(r.course ?? {}) },
  } as AppState;
}

function load(): AppState {
  let txt: string | null = null;
  try {
    txt = localStorage.getItem(STORAGE_KEY);
    if (!txt) return defaultState();
    const raw = JSON.parse(txt);
    if ((raw?.version ?? 1) < 2 && !localStorage.getItem(BACKUP_KEY)) {
      try {
        localStorage.setItem(BACKUP_KEY, txt);
      } catch {
        // Ingen plats för säkerhetskopian: nollställ inte, behåll framstegen hellre än att förlora dem.
        return migrate({ ...raw, version: SCHEMA_VERSION });
      }
    }
    const migrated = migrate(raw);
    if ((raw?.version ?? 1) < 2) localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    return migrated;
  } catch {
    try {
      if (txt) localStorage.setItem(BROKEN_KEY, txt);
    } catch {
      /* ingen plats: då finns originalet kvar tills nästa sparning */
    }
    return defaultState();
  }
}

let state: AppState = typeof localStorage !== 'undefined' ? load() : defaultState();
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let saveError: string | null = null;

function save() {
  saveTimer = null;
  const before = saveError;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    saveError = null;
  } catch (e) {
    saveError = 'Lagringen kan vara full.';
    console.error(e);
  }
  // Varningen ska synas direkt, inte först när något annat ändras.
  if (before !== saveError) listeners.forEach((l) => l());
}

function persist() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 250);
}

export function flushSave() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  save();
}

export function getSaveError() {
  return saveError;
}

export function getState(): AppState {
  return state;
}

/** Uppdaterar tillståndet med en mutation på en kopia. */
export function update(mutator: (draft: AppState) => void) {
  const draft = structuredClone(state);
  mutator(draft);
  if (draft.attempts.length > 3000) draft.attempts = draft.attempts.slice(-3000);
  if (draft.xpLog.length > 500) draft.xpLog = draft.xpLog.slice(-500);
  state = draft;
  persist();
  listeners.forEach((l) => l());
}

export function replaceState(next: AppState) {
  state = next;
  persist();
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

export function exportJson(): string {
  return JSON.stringify({ app: 'codequest-cpp-academy', exportedAt: new Date().toISOString(), state }, null, 1);
}

export function importJson(text: string): AppState {
  const parsed = JSON.parse(text);
  const raw = parsed && parsed.app === 'codequest-cpp-academy' ? parsed.state : parsed;
  if (!raw || typeof raw !== 'object' || !('settings' in raw)) {
    throw new Error('Filen ser inte ut som en CodeQuest-säkerhetskopia.');
  }
  return migrate(raw);
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSave);
  // Appen kan vara öppen i två flikar (eller i Safari och på hemskärmen). Utan detta skriver den
  // flik som sparar sist över den andras framsteg.
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY || !e.newValue || saveTimer) return;
    try {
      state = migrate(JSON.parse(e.newValue));
      listeners.forEach((l) => l());
    } catch {
      /* ofullständig skrivning: behåll det vi har */
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushSave();
  });
}
