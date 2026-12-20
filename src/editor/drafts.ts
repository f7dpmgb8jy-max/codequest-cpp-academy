// Utkast sparas automatiskt i savedCode. Prov har en egen nyckel, så att en tidigare
// lösning av samma övning aldrig dyker upp i ett prov, och provutkast rensas efter provet.
import type { AppState } from '../lib/store';

const EXAM_PREFIX = 'prov:';

export function draftKey(id: string, exam: boolean): string {
  return exam ? `${EXAM_PREFIX}${id}` : id;
}

export function initialDraft(s: AppState, id: string, exam: boolean, fallback: string): string {
  return s.savedCode[draftKey(id, exam)] ?? fallback;
}

export function clearExamDrafts(s: AppState) {
  for (const k of Object.keys(s.savedCode)) if (k.startsWith(EXAM_PREFIX)) delete s.savedCode[k];
}
