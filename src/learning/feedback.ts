// Regelbaserad återkoppling: vilken sorts fel det är, varför, vilket begrepp som ska repeteras
// och en liknande uppgift med nya värden. Ingen AI – bara jämförelser av utskrift och kodkrav.
import { ALL_EXERCISES, moduleForTopic, TOPIC_LABEL } from '../content';
import { findGenerator } from '../content/generators';
import type { Exercise, Topic } from '../content/types';
import type { GradeResult } from '../compiler/grading';
import { normalizeOutput } from '../compiler/grading';
import { rng } from '../lib/random';

export type FeedbackKind = 'tjanst' | 'syntax' | 'tidsgrans' | 'logik' | 'lasfel' | 'format' | 'koncept' | 'delvis' | 'ratt';

export const FEEDBACK_TEXT: Record<FeedbackKind, { title: string; why: string }> = {
  tjanst: {
    title: 'Nätverks- eller tjänstfel',
    why: 'Kompileringstjänsten gick inte att nå. Det säger ingenting om din kod och räknas inte som ett försök. Försök igen om en stund.',
  },
  syntax: {
    title: 'Syntaxfel (kompilerar inte)',
    why: 'Kompilatorn förstår inte koden. Läs det första felet: radnumret visar ungefär var det är. Vanligt är saknat semikolon, saknad } eller ett felstavat namn.',
  },
  tidsgrans: {
    title: 'Programmet tog för lång tid',
    why: 'Programmet stoppades efter tidsgränsen. Oftast är det en oändlig loop: villkoret blir aldrig falskt, till exempel för att variabeln i villkoret aldrig ändras inuti loopen.',
  },
  logik: {
    title: 'Logikfel (fel resultat)',
    why: 'Koden kör men gör inte det uppgiften ber om. Följ ett testfall rad för rad och skriv upp variablernas värden – leta efter fel villkor, < mot <=, eller en variabel som ändras på fel ställe.',
  },
  lasfel: {
    title: 'Fel förutsägelse',
    why: 'Programmet skriver ut något annat än du trodde. Gå igenom koden rad för rad som datorn gör och skriv upp varje variabels värde när det ändras. Vid loopar: en rad per varv.',
  },
  format: {
    title: 'Nästan rätt – bara formen skiljer',
    why: 'Värdena stämmer, men utskriften skiljer sig i mellanslag eller stora och små bokstäver. Jämför din utskrift tecken för tecken med den förväntade.',
  },
  koncept: {
    title: 'Rätt utskrift, men inte med rätt verktyg',
    why: 'Programmet ger rätt resultat, men uppgiften tränar ett visst begrepp som inte används (se kodkraven). Skriv om lösningen så att den använder det.',
  },
  delvis: {
    title: 'Delvis rätt',
    why: 'Några testfall går igenom, andra inte. Titta på de testfall som misslyckas – ofta är det ett gränsfall som 0, lika med eller ett ogiltigt val.',
  },
  ratt: {
    title: 'Rätt',
    why: 'Alla testfall och kodkrav är uppfyllda.',
  },
};

/** Jämför utan blanksteg och skiftläge: samma innehåll men annan form. */
function sameIgnoringForm(a: string, b: string): boolean {
  const f = (s: string) => normalizeOutput(s).toLowerCase().replace(/\s+/g, '');
  return f(a) === f(b);
}

export function classifyGrade(g: GradeResult): FeedbackKind {
  if (g.status === 'service') return 'tjanst';
  if (g.status === 'compile') return 'syntax';
  if (g.status === 'passed') return 'ratt';
  if (g.outcomes.some((o) => o.run.killed)) return 'tidsgrans';
  const failed = g.outcomes.filter((o) => !o.passed);
  if (failed.length === 0) return 'koncept';
  if (failed.every((o) => sameIgnoringForm(o.actual, o.test.expected))) return 'format';
  return failed.length === g.outcomes.length ? 'logik' : 'delvis';
}

/** För svar i text (förutsäg utskriften). */
export function classifyAnswer(expected: string, given: string): FeedbackKind {
  if (normalizeOutput(expected) === normalizeOutput(given)) return 'ratt';
  return sameIgnoringForm(expected, given) ? 'format' : 'lasfel';
}

export type HelpLabel = 'Självständigt' | 'Med ledtrådar' | 'Med lösning';

export function helpLabel(hints: number, solutionViewed: boolean): HelpLabel {
  if (solutionViewed) return 'Med lösning';
  return hints > 0 ? 'Med ledtrådar' : 'Självständigt';
}

/** En liknande uppgift: samma generator med nya värden, annars samma ämne och helst samma typ. */
export function similarExercise(ex: Exercise, seed: number): string | null {
  const r = rng(seed);
  if (ex.generator && findGenerator(ex.generator)) {
    for (let i = 0; i < 5; i++) {
      const id = `${ex.generator}~${r.int(1, 2 ** 30)}`;
      if (id !== ex.id) return id;
    }
  }
  const inTopic = (e: Exercise) => e.id !== ex.id && e.kind !== 'explain' && (e.topic === ex.topic || Boolean(e.also?.includes(ex.topic)));
  const sameKind = ALL_EXERCISES.filter((e) => inTopic(e) && e.kind === ex.kind);
  const pool = sameKind.length ? sameKind : ALL_EXERCISES.filter(inTopic);
  if (!pool.length) return null;
  const close = pool.filter((e) => Math.abs(e.difficulty - ex.difficulty) <= 1);
  return r.pick(close.length ? close : pool).id;
}

/** Länk till ämnets första lektion: begreppet att läsa på. */
export function conceptLink(topic: Topic): { href: string; label: string } | null {
  const m = moduleForTopic(topic);
  const lesson = m?.lessons[0];
  return lesson ? { href: `/lektion/${lesson.id}`, label: lesson.title === TOPIC_LABEL[topic] ? lesson.title : `${TOPIC_LABEL[topic]}: ${lesson.title}` } : null;
}
