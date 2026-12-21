// Bedömning av svar med egna ord utifrån en fast matris: nyckelidéer, missförstånd, modellsvar och
// följdfråga. Den regelbaserade kontrollen letar efter ord och uttryck för varje idé. Den förstår inte
// språk, så resultatet är alltid preliminärt och påverkar aldrig kunskapsnivån på egen hand.

export interface Idea {
  label: string;
  /** Reguljära uttryck. Det räcker att ett stämmer. Körs på text med små bokstäver. */
  any: string[];
}

export interface Misconception extends Idea {
  why: string;
}

export interface Rubric {
  ideas: Idea[];
  misconceptions: Misconception[];
  model: string;
  followUp: string;
}

export type Verdict = 'ratt' | 'delvis' | 'fel' | 'osaker';

export interface Assessment {
  verdict: Verdict;
  understood: string[];
  missing: string[];
  misconceptions: { label: string; why: string }[];
  /** 0..1, hur mycket resultatet går att lita på. */
  confidence: number;
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  ratt: 'Nyckelidéerna finns med',
  delvis: 'En bit på väg',
  fel: 'Något verkar missuppfattat',
  osaker: 'Går inte att avgöra',
};

/** Små bokstäver, enhetliga citattecken, inga dubbla blanksteg. Stavning och skiljetecken ska inte spela roll. */
export function normalizeAnswer(t: string): string {
  return t.toLowerCase().replace(/[“”„"]/g, '"').replace(/[‘’´`]/g, "'").replace(/\s+/g, ' ').trim();
}

const hit = (t: string, i: Idea) => i.any.some((p) => new RegExp(p).test(t));

export function assessByRules(rubric: Rubric, answer: string): Assessment {
  const t = normalizeAnswer(answer);
  const words = t.split(' ').filter((w) => /[a-zåäö]/.test(w)).length;
  const understood = rubric.ideas.filter((i) => hit(t, i)).map((i) => i.label);
  const missing = rubric.ideas.filter((i) => !hit(t, i)).map((i) => i.label);
  const misconceptions = rubric.misconceptions.filter((m) => hit(t, m)).map(({ label, why }) => ({ label, why }));
  const unsure = /^(jag )?(vet inte|vet ej|ingen aning|\?+)/.test(t);
  let verdict: Verdict;
  if (misconceptions.length) verdict = 'fel';
  else if (words < 3 || unsure) verdict = 'osaker';
  else if (!missing.length) verdict = 'ratt';
  else if (understood.length) verdict = 'delvis';
  else verdict = 'osaker';
  // Inga träffar betyder oftast att svaret är formulerat på ett sätt som reglerna inte känner till.
  const confidence = verdict === 'osaker' ? 0.2 : verdict === 'ratt' ? 0.7 : misconceptions.length ? 0.6 : 0.5;
  return { verdict, understood, missing, misconceptions, confidence };
}
