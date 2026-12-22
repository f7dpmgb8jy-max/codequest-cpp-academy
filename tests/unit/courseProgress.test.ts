import { describe, test, expect } from 'vitest';
import { migrate, defaultState } from '../../src/lib/store';
import { COURSE } from '../../src/content/course';
import { stepDone, nextStep, partProgress } from '../../src/learning/course';

describe('nollställning till kursen', () => {
  const note = { id: 'n1', title: 'T', body: 'B', createdAt: 'x', updatedAt: 'x' };
  test('v1 nollställs men behåller inställningar, anteckningar och kodverkstad', () => {
    const s = migrate({ version: 1, xp: 500, lessonsDone: { a: 'x' }, settings: { fontSize: 20 }, notes: [note], workshop: [{ id: 'w' }] });
    expect(s.version).toBe(2);
    expect(s.xp).toBe(0);
    expect(s.lessonsDone).toEqual({});
    expect(s.settings.fontSize).toBe(20);
    expect(s.notes).toEqual([note]);
    expect(s.workshop).toHaveLength(1);
    expect(s.course.done).toEqual({});
    expect(s.settings.selfAssessment).toEqual({});
  });
  test('ny användare har ingen självskattning (börjar från noll)', () => {
    expect(defaultState().settings.selfAssessment).toEqual({});
  });
  test('v2 behålls', () => {
    const s = migrate({ ...defaultState(), xp: 120 });
    expect(s.xp).toBe(120);
  });
});

describe('framsteg i kursen', () => {
  test('nytt tillstånd börjar på första steget', () => {
    expect(nextStep(defaultState())?.step.id).toBe(COURSE[0].steps[0].id);
  });
  test('klar lektion flyttar fram till steg 2', () => {
    const s = defaultState();
    s.lessonsDone[COURSE[0].steps[0].ref] = 'x';
    expect(stepDone(s, COURSE[0].steps[0])).toBe(true);
    expect(nextStep(s)?.step.id).toBe(COURSE[0].steps[1].id);
  });
  test('övning räknas som klar när den besvarats', () => {
    const s = defaultState();
    const ex = COURSE[0].steps.find((x) => x.kind === 'exercise')!;
    expect(stepDone(s, ex)).toBe(false);
    s.exercises[ex.ref] = { tries: 1, best: 0, solved: false, independent: false, solutionViewed: false, lastAt: 'x' };
    expect(stepDone(s, ex)).toBe(true);
  });
  test('uppdrag, repetition och prov', () => {
    const s = defaultState();
    const m = COURSE[0].steps.find((x) => x.kind === 'mission')!;
    s.missions[m.ref] = { tries: 1, hints: 0, solutionViewed: false, done: 'x' };
    expect(stepDone(s, m)).toBe(true);
    const exam = COURSE[0].steps.at(-1)!;
    expect(stepDone(s, exam)).toBe(false);
    s.course.done[exam.id] = 'x';
    expect(stepDone(s, exam)).toBe(true);
  });
  test('partProgress', () => {
    const s = defaultState();
    s.lessonsDone[COURSE[0].steps[0].ref] = 'x';
    expect(partProgress(s, COURSE[0])).toEqual({ done: 1, total: COURSE[0].steps.length });
  });
  test('allt klart ger null', () => {
    const s = defaultState();
    COURSE.forEach((p) => p.steps.forEach((st) => (s.course.done[st.id] = 'x')));
    for (const p of COURSE) for (const st of p.steps) {
      if (st.kind === 'learn') s.lessonsDone[st.ref] = 'x';
      if (st.kind === 'mission') s.missions[st.ref] = { tries: 1, hints: 0, solutionViewed: false, done: 'x' };
      if (st.kind === 'exercise') s.exercises[st.ref] = { tries: 1, best: 1, solved: true, independent: true, solutionViewed: false, lastAt: 'x' };
    }
    expect(nextStep(s)).toBeNull();
  });
});

import { repetitionItems } from '../../src/learning/course';
import { partTopics } from '../../src/content/course';
import { resolveExercise } from '../../src/learning/session';
import { emptyTopic } from '../../src/learning/progress';

describe('adaptiv repetition', () => {
  test('5 unika frågor som går att lösa upp, utan självbedömning, från rätt ämnen', () => {
    const s = defaultState();
    for (let seed = 1; seed < 40; seed++) {
      const ids = repetitionItems(s, partTopics(4), seed);
      expect(ids).toHaveLength(5);
      expect(new Set(ids).size).toBe(5);
      for (const id of ids) {
        const ex = resolveExercise(id);
        expect(ex, id).toBeTruthy();
        expect(ex!.kind).not.toBe('explain');
        const topics = [ex!.topic, ...(ex!.also ?? [])];
        expect(topics.some((t) => partTopics(4).includes(t)), id).toBe(true);
      }
    }
  });
  test('svaga ämnen kommer oftare, starka ändå ibland', () => {
    const s = defaultState();
    s.topics.while = { ...emptyTopic(), nKnowledge: 6, knowledge: 0.2 };
    s.topics.ifelse = { ...emptyTopic(), nKnowledge: 6, knowledge: 0.95, nPractical: 4, practical: 0.95, independentSolves: 4 };
    let w = 0;
    let i = 0;
    for (let seed = 1; seed <= 200; seed++)
      for (const id of repetitionItems(s, partTopics(4), seed)) {
        const t = resolveExercise(id)!.topic;
        if (t === 'while') w++;
        if (t === 'ifelse') i++;
      }
    expect(w).toBeGreaterThan(i);
    expect(i).toBeGreaterThan(0);
  });
  test('del 1 fungerar för ny användare', () => {
    expect(repetitionItems(defaultState(), partTopics(0), 7)).toHaveLength(5);
  });
});

import { buildExam } from '../../src/learning/session';
import { findModule } from '../../src/content';

describe('delprov', () => {
  test('varje del ger ett delprov med rätt innehåll', () => {
    COURSE.forEach((part, i) => {
      const plan = buildExam('part', part.id, defaultState(), 11 + i);
      expect(plan.type).toBe('part');
      expect(plan.items.length, part.id).toBeGreaterThanOrEqual(7);
      let own = 0;
      for (const id of plan.items) {
        const ex = resolveExercise(id);
        expect(ex, id).toBeTruthy();
        expect(ex!.kind).not.toBe('explain');
        // Egna ämnen = delens modulämnen (m21 i del 10 har t.ex. kombinera, som introducerades tidigare).
        const ownTopics = part.modules.map((m) => findModule(m)!.topic);
        if (ownTopics.includes(ex!.topic) || ex!.also?.some((t) => ownTopics.includes(t))) own++;
      }
      expect(own, part.id).toBeGreaterThanOrEqual(5);
    });
  });
});

import { toggled } from '../../src/learning/course';
import { UNREAL_TASKS, findUnrealTask } from '../../src/content/unreal';

describe('Unreal-checklistor', () => {
  test('äldre v2-sparfil får tomma bockar', () => {
    const s = migrate({ ...defaultState(), course: { done: {}, startedAt: 'x' } });
    expect(s.course.checks).toEqual({});
  });
  test('toggled lägger till och tar bort', () => {
    expect(toggled([], 2)).toEqual([2]);
    expect(toggled([0, 2], 2)).toEqual([0]);
    expect(toggled([3], 1)).toEqual([1, 3]);
  });
  test('uppgifterna har checklista och Claude-text', () => {
    expect(UNREAL_TASKS.length).toBeGreaterThanOrEqual(4);
    for (const t of UNREAL_TASKS) {
      expect(t.checklist.length, t.id).toBeGreaterThanOrEqual(3);
      expect(t.claudePrompt.length, t.id).toBeGreaterThan(20);
      expect(findUnrealTask(t.id)).toBe(t);
    }
  });
});

import { isOptional } from '../../src/learning/course';
import type { AppState } from '../../src/lib/store';

/** Markerar alla obligatoriska steg som klara på det sätt stepDone läser dem. */
function completeRequired(s: AppState): void {
  for (const part of COURSE) {
    for (const st of part.steps) {
      if (isOptional(st)) continue;
      if (st.kind === 'learn') s.lessonsDone[st.ref] = new Date().toISOString();
      else if (st.kind === 'exercise') s.exercises[st.ref] = { ...(s.exercises[st.ref] ?? {}), tries: 1 } as AppState['exercises'][string];
      else if (st.kind === 'mission') s.missions[st.ref] = { ...(s.missions[st.ref] ?? {}), done: new Date().toISOString() } as AppState['missions'][string];
      else s.course.done[st.id] = new Date().toISOString();
    }
  }
}

describe('valfria Unreal-steg', () => {
  test('bara unreal-steg är valfria', () => {
    expect(isOptional({ id: 'x-1', kind: 'unreal', ref: 'u1', title: '' })).toBe(true);
    expect(isOptional({ id: 'x-2', kind: 'exam', ref: 'd1', title: '' })).toBe(false);
  });
  test('valfria steg stoppar inte "fortsätt" och räknas inte i delens framsteg', () => {
    const s = defaultState();
    completeRequired(s);
    expect(nextStep(s)).toBeNull();
    for (const part of COURSE) {
      const p = partProgress(s, part);
      expect(p.done).toBe(p.total);
    }
  });
});
