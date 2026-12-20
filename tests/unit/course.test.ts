import { describe, test, expect } from 'vitest';
import { COURSE, findStep, findPart, lessonCards, partTopics } from '../../src/content/course';
import { MODULES, findLesson, getStaticExercise } from '../../src/content';
import { MISSIONS, findMission } from '../../src/content/missions';
import { PROJECTS } from '../../src/content/projects';
import m09 from '../../src/content/lessons/m09-1.md?raw';

describe('kursplan', () => {
  test('15 delar', () => expect(COURSE.length).toBe(15));
  test('varje modul i exakt en del', () => {
    for (const m of MODULES) expect(COURSE.filter((p) => p.modules.includes(m.id)).length, m.id).toBe(1);
  });
  test('varje uppdrag finns som steg', () => {
    const refs = new Set(COURSE.flatMap((p) => p.steps.filter((s) => s.kind === 'mission').map((s) => s.ref)));
    for (const m of MISSIONS) expect(refs.has(m.id), m.id).toBe(true);
  });
  test('inga självbedömda övningar', () => {
    for (const s of COURSE.flatMap((p) => p.steps).filter((s) => s.kind === 'exercise')) expect(getStaticExercise(s.ref)?.kind, s.ref).not.toBe('explain');
  });
  test('alla ref går att lösa upp', () => {
    for (const p of COURSE)
      for (const s of p.steps) {
        const ok =
          s.kind === 'learn' ? findLesson(s.ref) : s.kind === 'exercise' ? getStaticExercise(s.ref) : s.kind === 'mission' ? findMission(s.ref) : s.kind === 'project' ? PROJECTS.find((x) => x.id === s.ref) : findPart(s.ref);
        expect(ok, `${s.id} ${s.kind} ${s.ref}`).toBeTruthy();
      }
  });
  test('unika steg-id och findStep', () => {
    const ids = COURSE.flatMap((p) => p.steps.map((s) => s.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(findStep(ids[3])?.step.id).toBe(ids[3]);
  });
  test('varje del slutar med delprov', () => {
    for (const p of COURSE) expect(p.steps.at(-1)?.kind, p.id).toBe('exam');
  });
  test('stora prov i del 6 och 10', () => {
    expect(COURSE[5].steps.some((s) => s.kind === 'project')).toBe(true);
    expect(COURSE[9].steps.some((s) => s.kind === 'project')).toBe(true);
  });
  test('kursen börjar med att lära sig och har repetition', () => {
    expect(COURSE[0].steps[0].kind).toBe('learn');
    for (const p of COURSE) expect(p.steps.some((s) => s.kind === 'repeat'), p.id).toBe(true);
  });
  test('lektionskort', () => {
    expect(lessonCards('Text utan rubrik')).toHaveLength(1);
    const n = (m09.match(/^## /gm) ?? []).length;
    expect(lessonCards(m09).length).toBe(n); // inledning med bara rubrik blir inget eget kort
    expect(lessonCards(m09)[0].title).toBe('Varför loopar?');
    const withIntro = lessonCards('# Titel\n\nInledande text.\n\n## Del A\n\nA');
    expect(withIntro.map((c) => c.title)).toEqual(['Titel', 'Del A']);
  });
  test('ämnen växer med delarna', () => {
    const a = partTopics(0);
    const b = partTopics(1);
    expect(a.every((t) => b.includes(t))).toBe(true);
    expect(b.length).toBeGreaterThan(a.length);
  });
});
