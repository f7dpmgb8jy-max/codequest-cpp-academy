// Datamodell för utbildningsinnehållet. Allt innehåll är statisk data i src/content/.
// Nya nivåer, moduler och övningar läggs till genom att lägga till data – sparade
// studieresultat är kopplade till stabila id:n och försvinner inte.

export type Topic =
  | 'struktur'
  | 'variabler'
  | 'operatorer'
  | 'io'
  | 'jamforelse'
  | 'ifelse'
  | 'logik'
  | 'char'
  | 'while'
  | 'for'
  | 'break'
  | 'kombinera'
  | 'funktioner'
  | 'scope'
  | 'switch'
  | 'arrays'
  | 'vectors'
  | 'strings'
  | 'structs'
  | 'debugging'
  | 'klasser'
  | 'inkapsling'
  | 'arv'
  | 'pekare'
  | 'modern'
  | 'unreal'
  | 'actors'
  | 'unrealpraktik'
  | 'matte';

export type Difficulty = 1 | 2 | 3 | 4 | 5;

export type ExerciseKind =
  | 'mcq' // A. förståelsefråga
  | 'predict' // B. förutse output
  | 'fix' // C/D/H. hitta syntaxfel, logiskt fel, förbättra kod
  | 'fill' // E. fyll i saknad kod
  | 'order' // F. sortera kodrader
  | 'write' // G. skriv kod från grunden
  | 'trace' // I. stegvis kodanalys
  | 'visualize' // J. visualiserad loop
  | 'explain' // K. skriv en förklaring (självbedömning)
  | 'review'; // L. AI-kodgranskning

export const KIND_LABEL: Record<ExerciseKind, string> = {
  mcq: 'Förståelse',
  predict: 'Förutse output',
  fix: 'Hitta och rätta fel',
  fill: 'Fyll i kod',
  order: 'Sortera rader',
  write: 'Skriv kod',
  trace: 'Kodanalys',
  visualize: 'Visualiserad loop',
  explain: 'Förklara',
  review: 'AI-kodgranskning',
};

/** Praktiska uppgifter (kod som körs) räknas separat från kunskapsfrågor. */
export const PRACTICAL_KINDS: ExerciseKind[] = ['write', 'fix', 'review'];

export interface TestCase {
  name?: string;
  stdin?: string;
  /** exact: hela outputen måste stämma (efter normalisering av radslut och avslutande blanksteg).
   *  contains: varje rad i `expected` måste finnas i outputen, i den ordningen. */
  mode?: 'exact' | 'contains';
  expected: string;
}

export interface CodeRequirement {
  /** Reguljärt uttryck som körs mot koden utan kommentarer och strängar. */
  pattern: string;
  label: string;
  /** Om true får mönstret INTE förekomma. */
  forbid?: boolean;
}

/** Kategorier i AI-kodgranskningen. */
export type ReviewTag = 'logik' | 'oandlig' | 'jamforelse' | 'scope' | 'halsa' | 'lofte' | 'forbattra' | 'jamfor';

interface Base {
  id: string;
  /** Vad en granskningsövning tränar (AI-utvecklarläget). */
  reviewTags?: ReviewTag[];
  kind: ExerciseKind;
  topic: Topic;
  /** Övriga ämnen som övningen också tränar. */
  also?: Topic[];
  difficulty: Difficulty;
  title: string;
  /** Lärandemål: vad du ska kunna efter övningen. */
  goal: string;
  /** Uppgiftstext (enkel markdown). */
  prompt: string;
  /** Ledtrådar i stigande tydlighet (upp till fyra). */
  hints?: string[];
  /** Förklaring som visas efter svar. */
  explanation?: string;
  /** Sätts av generatorer: grund-id utan frö. */
  generator?: string;
}

export interface McqExercise extends Base {
  kind: 'mcq';
  code?: string;
  options: string[];
  /** Index för rätta alternativ. Fler än ett ger flervalsfråga. */
  correct: number[];
}

export interface PredictExercise extends Base {
  kind: 'predict';
  code: string;
  stdin?: string;
  expected: string;
}

export interface FixExercise extends Base {
  kind: 'fix';
  variant: 'syntax' | 'logic' | 'improve';
  code: string;
  /** Rader (1-baserade) som innehåller felen. Används i steget "markera raderna". */
  bugLines?: number[];
  tests: TestCase[];
  requires?: CodeRequirement[];
  solution: string;
  stdinHint?: string;
}

export interface FillExercise extends Base {
  kind: 'fill';
  /** Kod där varje lucka skrivs ___ */
  code: string;
  /** Accepterade svar per lucka. Blanksteg normaliseras. */
  answers: string[][];
  /** Förväntad output när första svaret fylls i (verifieras med g++). */
  expectedOutput?: string;
  stdin?: string;
}

export interface OrderExercise extends Base {
  kind: 'order';
  /** Raderna i rätt ordning. Indrag läggs till automatiskt. */
  lines: string[];
  /** Andra godkända ordningar, som index i `lines`. */
  alternatives?: number[][];
  expectedOutput?: string;
  stdin?: string;
}

export interface WriteExercise extends Base {
  kind: 'write';
  starter: string;
  tests: TestCase[];
  requires?: CodeRequirement[];
  solution: string;
  /** Kort beskrivning av vad som ska skrivas i stdin-rutan när man testar själv. */
  stdinHint?: string;
}

export interface TraceRow {
  /** T.ex. "Efter rad 4" eller "Iteration 2". */
  label: string;
  variable: string;
  answer: string;
}

export interface TraceExercise extends Base {
  kind: 'trace';
  code: string;
  rows: TraceRow[];
}

export interface VizStep {
  line: number;
  vars: Record<string, string>;
  note: string;
  cond?: { text: string; value: boolean };
  iteration?: number;
  output: string;
}

export interface VisualizeExercise extends Base {
  kind: 'visualize';
  code: string;
  /** Inmatning som programmet läser (visas för användaren). */
  stdin?: string;
  steps: VizStep[];
  /** Kontrollfrågor som ställs när man nått steget med samma index. */
  checkpoints: { atStep: number; question: string; options: string[]; correct: number }[];
}

export interface ExplainExercise extends Base {
  kind: 'explain';
  code: string;
  modelAnswer: string;
  checklist: string[];
}

export interface ReviewExercise extends Base {
  kind: 'review';
  /** Beskrivning av vad koden påstås göra. */
  claim: string;
  code: string;
  bugLines: number[];
  statements: { text: string; correct: boolean; why: string }[];
  /** Valfritt rättningssteg. */
  tests?: TestCase[];
  solution?: string;
  stdinHint?: string;
}

export type Exercise =
  | McqExercise
  | PredictExercise
  | FixExercise
  | FillExercise
  | OrderExercise
  | WriteExercise
  | TraceExercise
  | VisualizeExercise
  | ExplainExercise
  | ReviewExercise;

export interface Lesson {
  id: string;
  title: string;
  minutes: number;
  /** Enkel markdown. Kodblock med ```cpp blir körbara. */
  body: string;
}

export interface Module {
  id: string; // t.ex. "m09"
  level: number;
  number: number;
  title: string;
  topic: Topic;
  summary: string;
  /** Extra stor modul (svagt område). */
  focus?: boolean;
  lessons: Lesson[];
  exercises: Exercise[];
  /** Id:n på generatorer som hör till modulen. */
  generators?: string[];
}

export interface Level {
  number: number;
  title: string;
  subtitle: string;
  available: boolean;
  description: string;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  spec: string;
  tests: TestCase[];
  requires?: CodeRequirement[];
  hints: string[];
  stdinHint?: string;
}

export interface Project {
  id: string;
  level: number;
  title: string;
  summary: string;
  /** Ämnen som bör vara på nivå 3+ innan projektet rekommenderas. */
  prerequisites: Topic[];
  spec: string;
  starter: string;
  milestones: ProjectMilestone[];
  /** Planeringssteg innan kodning (nivå 2:s slutprojekt). */
  planning?: string[];
}
