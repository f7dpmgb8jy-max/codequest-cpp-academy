import { describe, test, expect } from 'vitest';
import { COURSE, findStep, findPart, lessonCards, partTopics } from '../../src/content/course';
import { MODULES, findLesson, getStaticExercise } from '../../src/content';
import { MISSIONS, findMission } from '../../src/content/missions';
import { PROJECTS } from '../../src/content/projects';
import m09 from '../../src/content/lessons/m09-1.md?raw';

describe('kursplan', () => {
  test('19 delar', () => expect(COURSE.length).toBe(19));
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
          s.kind === 'learn' ? findLesson(s.ref) : s.kind === 'exercise' ? getStaticExercise(s.ref) : s.kind === 'mission' ? findMission(s.ref) : s.kind === 'project' ? PROJECTS.find((x) => x.id === s.ref) : s.kind === 'unreal' ? UNREAL_TASKS.find((x) => x.id === s.ref) : findPart(s.ref);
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

import { UNREAL_TASKS } from '../../src/content/unreal';
import { buildExam } from '../../src/learning/session';
import { repetitionItems } from '../../src/learning/course';
import { defaultState } from '../../src/lib/store';
import { resolveExercise } from '../../src/learning/session';

describe('Unreal-delarna', () => {
  const unrealParts = COURSE.slice(15);
  test('del 16–19 är Unreal och har valfria Unreal-steg före delprovet', () => {
    expect(unrealParts.map((p) => p.id)).toEqual(['d16', 'd17', 'd18', 'd19']);
    for (const p of unrealParts) {
      const kinds = p.steps.map((s) => s.kind);
      expect(kinds, p.id).toContain('unreal');
      expect(kinds.lastIndexOf('unreal'), p.id).toBeLessThan(kinds.indexOf('exam'));
    }
    expect(COURSE.slice(0, 15).every((p) => p.steps.every((s) => s.kind !== 'unreal'))).toBe(true);
  });
  test('alla Unreal-uppgifter används och ref går att lösa upp', () => {
    const refs = COURSE.flatMap((p) => p.steps.filter((s) => s.kind === 'unreal').map((s) => s.ref));
    expect([...refs].sort()).toEqual(UNREAL_TASKS.map((t) => t.id).sort());
  });
  test('delprovet i del 18 har minst 7 frågor', () => {
    const plan = buildExam('part', 'd18', defaultState(), 1234);
    expect(plan.items.length).toBeGreaterThanOrEqual(7);
  });
  test('repetition i del 18 ger aldrig självbedömning', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const items = repetitionItems(defaultState(), partTopics(17), seed * 31);
      for (const id of items) expect(resolveExercise(id)?.kind, id).not.toBe('explain');
    }
  });
});

describe('Unreal-kod körs aldrig', () => {
  const UNREAL = /\b(UCLASS|UPROPERTY|UFUNCTION|GENERATED_BODY|UE_LOG|AActor|FVector|FRotator|TArray|FString|Super::|CreateDefaultSubobject|AddDynamic)\b/;
  const strip = (code: string) => code.replace(/\/\/.*$/gm, '');
  test('övningar med Unreal-kod rättas utan kompilering', () => {
    for (const m of MODULES) {
      for (const e of m.exercises) {
        const code = 'code' in e && e.code ? strip(e.code) : 'lines' in e ? e.lines.join('\n') : 'solution' in e && e.solution ? strip(e.solution) : '';
        if (!UNREAL.test(code)) continue;
        const ok =
          e.kind === 'mcq' || (e.kind === 'fill' && e.expectedOutput === undefined) || (e.kind === 'order' && e.expectedOutput === undefined) || (e.kind === 'review' && !e.tests);
        expect(ok, `${e.id} (${e.kind})`).toBe(true);
      }
    }
  });
});
