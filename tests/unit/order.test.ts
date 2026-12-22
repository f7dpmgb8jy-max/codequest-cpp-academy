// Användaren blev klar med del 2 och fick en uppgift med if/else som aldrig hade gåtts igenom.
// De här testerna vaktar att inget i kursen, repetitionen, proven eller träningen kommer för tidigt.
import { describe, expect, test } from 'vitest';
import { findLesson } from '../../src/content';
import { COURSE, stepNeeds } from '../../src/content/course';
import { codeNeeds, exerciseNeeds, missing, textNeeds } from '../../src/content/needs';
import { knownTopics, topicsBefore } from '../../src/learning/needs';
import { nextStep, repetitionItems } from '../../src/learning/course';
import { buildExam, resolveExercise, weakTopics } from '../../src/learning/session';
import { dailyPlan, dailyTopics, nextTrainingItem } from '../../src/learning/training';
import { defaultState } from '../../src/lib/store';

const lacks = (id: string, known: ReturnType<typeof topicsBefore>) => missing(exerciseNeeds(resolveExercise(id)!), known);
/** Någon som har läst alla lektioner i de första n delarna. */
const after = (n: number) => {
  const s = defaultState();
  COURSE.slice(0, n).forEach((p) => p.steps.forEach((st) => {
    if (st.kind === 'learn') s.lessonsDone[st.ref] = 'x';
    if (st.kind === 'exercise') s.exercises[st.ref] = { tries: 1, best: 1, solved: true, independent: true, solutionViewed: false, lastAt: '2026-01-01T00:00:00Z' };
    if (st.kind === 'mission') s.missions[st.ref] = { tries: 1, hints: 0, solutionViewed: false, done: 'x' };
    if (!['learn', 'exercise', 'mission'].includes(st.kind)) s.course.done[st.id] = 'x';
  }));
  return s;
};

describe('vad en uppgift kräver', () => {
  test('känner igen begrepp i kod men inte i strängar och kommentarer', () => {
    expect(codeNeeds('if (hp > 0) { cout << "x"; } else { }')).toEqual(expect.arrayContaining(['ifelse', 'jamforelse']));
    expect(codeNeeds('cout << "if while for" << endl; // else')).toEqual([]);
    expect(codeNeeds('#include <iostream>\ncout << a << b;')).toEqual([]);
    expect(textNeeds('En vanlig text om vad som händer.')).toEqual([]);
    expect(textNeeds('Skriv en `while (x < 3)`')).toEqual(expect.arrayContaining(['while', 'jamforelse']));
  });
});

describe('kursen kommer i ordning', () => {
  test('ingen övning eller uppdrag använder något som inte är genomgånget', () => {
    const bad = COURSE.flatMap((p) => p.steps.map((st) => [st.ref, missing(stepNeeds(st), topicsBefore(st.id))] as const)).filter(([, m]) => m.length);
    expect(bad).toEqual([]);
  });
  test('ingen lektion visar kod med något som kommer senare', () => {
    const bad = COURSE.flatMap((p) => p.steps.filter((st) => st.kind === 'learn').map((st) => [st.ref, missing(textNeeds(findLesson(st.ref)!.lesson.body), topicsBefore(st.id))] as const)).filter(([, m]) => m.length);
    // while (true) behöver break. Lektionen förklarar ordet där det används.
    expect(bad).toEqual([['m09-l2', ['break']]]);
  });
  test('repetitionerna tar bara upp det som är genomgånget just där', () => {
    for (const p of COURSE)
      for (const st of p.steps.filter((x) => x.kind === 'repeat')) {
        const known = topicsBefore(st.id);
        for (let seed = 1; seed <= 25; seed++) {
          const ids = repetitionItems(defaultState(), known, seed * 31);
          expect(ids, st.id).toHaveLength(5);
          for (const id of ids) expect(lacks(id, known), `${st.id} ${id}`).toEqual([]);
        }
      }
  });
  test('delproven tar bara upp det som är genomgånget', () => {
    for (const p of COURSE) {
      const known = topicsBefore(p.steps.at(-1)!.id);
      for (let seed = 1; seed <= 15; seed++) for (const id of buildExam('part', p.id, defaultState(), seed * 37).items) expect(lacks(id, known), `${p.id} ${id}`).toEqual([]);
    }
  });
  test('den som var klar med del 1 och 2 fortsätter i del 3 och får behålla stegens id', () => {
    expect(nextStep(after(2))?.part.id).toBe('d3');
    // Repetition, prov och projekt sparas på stegets id. Listan är tagen från version 3.0.
    const fixed = COURSE.flatMap((p) => p.steps.filter((st) => !['learn', 'exercise', 'mission'].includes(st.kind)).map((st) => st.id)).join(' ');
    expect(fixed).toBe('d1-16 d1-29 d1-30 d2-15 d2-26 d2-27 d3-10 d3-25 d3-26 d4-12 d4-25 d4-26 d5-16 d5-31 d5-32 d6-12 d6-23 d6-24 d6-25 d7-14 d7-22 d7-23 d8-10 d8-19 d8-31 d8-32 d9-12 d9-24 d9-25 d9-26 d10-9 d10-13 d10-14 d10-15 d10-16 d11-14 d11-15 d12-13 d12-14 d13-15 d13-16 d14-15 d14-16 d15-15 d15-16 d15-17 d16-11 d16-12 d16-13 d17-11 d17-12 d17-13 d17-14 d18-11 d18-12 d18-13 d19-11 d19-12 d19-13 d19-14 d19-15 d19-16 d19-17');
  });
});

describe('träningen håller sig till det som är genomgånget', () => {
  test('ny användare, efter del 2 och efter del 4', () => {
    for (const n of [0, 2, 4]) {
      const s = after(n);
      const known = knownTopics(s);
      expect(missing(dailyTopics(s), known)).toEqual([]);
      expect(missing(weakTopics(s, 5), known)).toEqual([]);
      for (let seed = 1; seed <= 8; seed++) for (const id of dailyPlan(s, 30, seed * 101)) expect(lacks(id, known), `${n} ${id}`).toEqual([]);
    }
  });
  test('väljer man själv ett senare ämne får man det, men inget som kommer ännu senare', () => {
    const s = after(2);
    const allowed = topicsBefore(COURSE[2].steps.at(-1)!.id);
    for (let seed = 1; seed <= 60; seed++) {
      const id = nextTrainingItem(s, { topics: ['ifelse'], difficulty: null, count: null, type: 'mix' }, [], seed * 97);
      expect(lacks(id, allowed), id).toEqual([]);
    }
  });
  test('ett försök på en uppgift räcker inte för att ämnet ska räknas som genomgånget', () => {
    const s = after(2);
    s.topics.ifelse = { nKnowledge: 1, knowledge: 0, nPractical: 0, practical: 0, independentSolves: 0, wrongStreak: 1, difficulty: 1 } as never;
    expect(knownTopics(s)).not.toContain('ifelse');
    expect(weakTopics(s, 9)).not.toContain('ifelse');
  });
});
