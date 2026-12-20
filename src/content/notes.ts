// Mina anteckningar: transkription av användarens handskrivna anteckningsbok.
// Innehållet är personligt och ligger i notes.private.ts, som inte checkas in (se .gitignore)
// förrän användaren har godkänt att det publiceras. Saknas filen visas bara egna anteckningar.
import type { Topic } from './types';

export interface NoteCode {
  title: string;
  code: string;
  stdin?: string;
  output?: string;
}

export interface NotePage {
  number: number;
  title: string;
  /** Det användaren skrev, ordagrant. [?] markerar osäker läsning av handstilen. */
  original: string;
  uncertain: string[];
  topics: Topic[];
  /** Det som stämmer och är bra. */
  good: string[];
  /** Missförstånd i texten. */
  misunderstandings: string[];
  /** Fel i koden och varför. */
  errors: { what: string; why: string }[];
  /** Korrigerad version, separat från originalet. */
  corrected: NoteCode[];
  /** Tillägg (Markdown): det som inte stod i anteckningen. */
  added: string;
  commonMistakes: string[];
  /** Moduler med relaterade lektioner och övningar. */
  relatedModules: string[];
}

const privateFiles = import.meta.glob<{ PAGES: NotePage[] }>('./notes.private.ts', { eager: true });

export const NOTE_PAGES: NotePage[] = Object.values(privateFiles)[0]?.PAGES ?? [];

/** Alla anteckningssidor: inbyggda (bara lokalt, ej publicerade) och importerade från fil. Importerade vinner vid samma sidnummer. */
export function allNotePages(s: { importedNotes?: NotePage[] }): NotePage[] {
  const byNumber = new Map<number, NotePage>();
  for (const p of NOTE_PAGES) byNumber.set(p.number, p);
  for (const p of s.importedNotes ?? []) byNumber.set(p.number, p);
  return [...byNumber.values()].sort((a, b) => a.number - b.number);
}
