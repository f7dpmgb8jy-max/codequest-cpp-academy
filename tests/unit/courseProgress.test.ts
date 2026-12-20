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
