// Framsteg i uppdragsläget. Uppdragen är en guide: fel försök sänker ingenting,
// först när ett uppdrag klaras räknas det in i ämnesnivåerna (via recordAttempt).
import { MISSIONS, type Mission } from '../content/missions';
import { findModule } from '../content';
import type { Exercise } from '../content/types';
import { update, type AppState, type MissionState } from '../lib/store';
import { recordAttempt } from './progress';

export const emptyMission = (): MissionState => ({ tries: 0, hints: 0, solutionViewed: false });

export function missionIndex(id: string) {
  return MISSIONS.findIndex((m) => m.id === id);
}

/** Nästa uppdrag: första ej klarade från rekommenderad start, annars första ej klarade alls. */
export function nextMission(s: AppState): Mission | null {
  const start = s.diagnosis ? Math.max(0, missionIndex(s.diagnosis.startMission)) : 0;
  const after = MISSIONS.slice(start).find((m) => !s.missions[m.id]?.done);
  return after ?? MISSIONS.find((m) => !s.missions[m.id]?.done) ?? null;
}

export function missionsDone(s: AppState) {
  return MISSIONS.filter((m) => s.missions[m.id]?.done).length;
}

export function chapterProgress(s: AppState, chapter: number) {
  const list = MISSIONS.filter((m) => m.chapter === chapter);
  return { done: list.filter((m) => s.missions[m.id]?.done).length, total: list.length };
}

export function noteMissionCheck(id: string) {
  update((s) => {
    const m = (s.missions[id] ??= emptyMission());
    m.tries++;
  });
}

export function noteMissionHint(id: string, shown: number) {
  update((s) => {
    const m = (s.missions[id] ??= emptyMission());
    m.hints = Math.max(m.hints, shown);
  });
}

export function noteMissionSolution(id: string) {
  update((s) => {
    const m = (s.missions[id] ??= emptyMission());
    m.solutionViewed = true;
  });
}

/** Markerar uppdraget som klarat. Returnerar true första gången. */
export function completeMission(mission: Mission, s: AppState): boolean {
  const prev = s.missions[mission.id];
  if (prev?.done) return false;
  const hints = prev?.hints ?? 0;
  const solutionViewed = prev?.solutionViewed ?? false;
  update((d) => {
    const m = (d.missions[mission.id] ??= emptyMission());
    m.done = new Date().toISOString();
    m.independent = !m.solutionViewed;
  });
  const mod = findModule(mission.module);
  if (mod) {
    const pseudo = {
      id: `uppdrag-${mission.id}`,
      kind: 'write',
      topic: mod.topic,
      difficulty: Math.min(5, 1 + Math.floor(mission.chapter / 3)),
      title: `Uppdrag: ${mission.title}`,
    } as unknown as Exercise;
    recordAttempt(pseudo, { score: 1, hints, solutionViewed, context: 'practice' });
  }
  return true;
}

/** Text att kopiera till en egen Claude-chatt. Appen anropar ingen AI själv. */
export function missionPrompt(m: Mission, code: string, expected: string, actual: string | null, tries: number): string {
  const lines = [
    'Jag lär mig C++ (målet är spelutveckling i Unreal Engine) och har fastnat på ett uppdrag.',
    'Ge mig ledtrådar och förklara tankesättet – ge mig INTE hela lösningen. Ställ gärna en motfråga.',
    '',
    `Uppdrag: ${m.title}`,
    `Beskrivning: ${m.brief.replace(/\*\*/g, '')}`,
    `Antal försök: ${tries}`,
    '',
    'Förväntad output:',
    '```',
    expected,
    '```',
    '',
    'Min kod:',
    '```cpp',
    code,
    '```',
  ];
  if (actual !== null) lines.push('', 'Mitt program skrev / felet blev:', '```', actual.slice(0, 3000) || '(ingen output)', '```');
  return lines.join('\n');
}
