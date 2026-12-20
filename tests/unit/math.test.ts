import { describe, test, expect } from 'vitest';
import { MATH_MODULES, MATH_EXERCISES } from '../../src/content/math';
import { ALL_EXERCISES, MODULES, TOPIC_LABEL, getStaticExercise } from '../../src/content';
import { COURSE } from '../../src/content/course';

describe('spelmatematik', () => {
  test('14 moduler i ordning, enkel matte först', () => {
    expect(MATH_MODULES).toHaveLength(14);
    expect(MATH_MODULES.map((m) => m.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
    expect(MATH_MODULES[0].title).toMatch(/räkning/i);
    expect(MATH_MODULES[13].title).toMatch(/Unreal/);
    expect(TOPIC_LABEL.matte).toBeTruthy();
  });
  test('varje modul: lektion, minst 2 förståelsefrågor och 2 räkneuppgifter', () => {
    for (const m of MATH_MODULES) {
      expect(m.topic).toBe('matte');
      expect(m.lessons.length, m.id).toBeGreaterThanOrEqual(1);
      expect(m.exercises.filter((e) => e.kind === 'mcq').length, m.id).toBeGreaterThanOrEqual(2);
      expect(m.exercises.filter((e) => e.kind === 'fill').length, m.id).toBeGreaterThanOrEqual(2);
    }
    expect(MATH_MODULES.filter((m) => m.exercises.some((e) => e.kind === 'predict' || e.kind === 'write')).length).toBeGreaterThanOrEqual(12);
  });
  test('räkneuppgifter godtar decimalkomma', () => {
    for (const e of MATH_EXERCISES) {
      if (e.kind !== 'fill') continue;
      for (const alts of e.answers) if (alts[0].includes('.')) expect(alts, e.id).toContain(alts[0].replace('.', ','));
    }
  });
  test('fristående spår: inte i kursen men går att öva på', () => {
    const courseModules = COURSE.flatMap((p) => p.modules);
    for (const m of MATH_MODULES) {
      expect(MODULES).not.toContain(m);
      expect(courseModules).not.toContain(m.id);
    }
    for (const e of MATH_EXERCISES) {
      expect(ALL_EXERCISES).toContain(e);
      expect(getStaticExercise(e.id)).toBe(e);
    }
  });
});
