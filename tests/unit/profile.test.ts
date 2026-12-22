import { describe, test, expect } from 'vitest';
import { defaultState, migrate, type AppState, type Attempt } from '../../src/lib/store';
import { skillProfile, masteryLevel, recommendedPath, dimensionOf } from '../../src/learning/profile';
import type { Topic } from '../../src/content/types';

function att(topic: Topic, kind: string, score: number, extra: Partial<Attempt> = {}): Attempt {
  return { at: '2026-12-20T10:00:00.000Z', exerciseId: 'x', baseId: 'x', topic, kind, difficulty: 2, score, hints: 0, solutionViewed: false, context: 'practice', ...extra };
}

describe('kunskapsprofil', () => {
  test('tomt state ger tom profil', () => {
    expect(skillProfile(defaultState())).toEqual({});
  });
  test('dimensioner per övningstyp', () => {
    expect(dimensionOf('mcq')).toBe('teori');
    expect(dimensionOf('predict')).toBe('lasa');
    expect(dimensionOf('trace')).toBe('lasa');
    expect(dimensionOf('fix')).toBe('fel');
    expect(dimensionOf('review')).toBe('fel');
    expect(dimensionOf('write')).toBe('praktisk');
  });
  test('flervalsfrågor ger teori men inte behärskning', () => {
    const s = defaultState();
    s.attempts.push(att('while', 'mcq', 1), att('while', 'mcq', 1), att('while', 'mcq', 1));
    const p = skillProfile(s).while!;
    expect(p.teori).toBeGreaterThanOrEqual(3);
    expect(p.praktisk).toBe(0);
    expect(masteryLevel(p)).toBeLessThanOrEqual(3);
  });
  test('visad lösning ger ingen självständighet och aldrig nivå 4–5', () => {
    const s = defaultState();
    for (let i = 0; i < 6; i++) s.attempts.push(att('for', 'mcq', 1), att('for', 'predict', 1), att('for', 'write', 1, { solutionViewed: true }));
    const p = skillProfile(s).for!;
    expect(p.sjalvstandig).toBe(0);
    expect(masteryLevel(p)).toBeLessThan(4);
  });
  test('självständiga koduppgifter krävs för behärskning', () => {
    const s = defaultState();
    for (let i = 0; i < 6; i++) s.attempts.push(att('for', 'mcq', 1), att('for', 'predict', 1), att('for', 'fix', 1), att('for', 'write', 1));
    const p = skillProfile(s).for!;
    expect(p.sjalvstandig).toBe(5);
    expect(masteryLevel(p)).toBe(5);
  });
  test('klarade uppdrag räknas som praktiska för modulens ämne', () => {
    const s = defaultState();
    s.missions.q22 = { done: '2026-12-20T10:00:00.000Z', tries: 1, hints: 0, solutionViewed: false, independent: true };
    const p = skillProfile(s);
    const topics = Object.keys(p);
    expect(topics.length).toBe(1);
    const only = p[topics[0] as Topic]!;
    expect(only.praktisk).toBeGreaterThanOrEqual(1);
    expect(only.sjalvstandig).toBeGreaterThanOrEqual(1);
  });
  test('rekommenderad väg tar aldrig upp något som inte är genomgånget', () => {
    const s = defaultState();
    expect(recommendedPath(s).map((p) => p.topic)).toEqual(['struktur']);
    for (const l of ['m01-l1', 'm02-l1', 'm03-l1', 'm04-l1', 'm05-l1', 'm06-l1']) s.lessonsDone[l] = 'x';
    expect(recommendedPath(s)[0].topic).toBe('ifelse');
    expect(recommendedPath(s).map((p) => p.topic)).not.toContain('while');
  });
  test('v2-sparfil utan nya fält behåller xp, försök och kurs', () => {
    const old = { ...defaultState(), xp: 420, attempts: [att('ifelse', 'mcq', 1)], course: { done: { 'd1-1': 'x' }, startedAt: 'x' } } as unknown as Partial<AppState>;
    delete (old as Record<string, unknown>).importedNotes;
    const m = migrate(JSON.parse(JSON.stringify(old)));
    expect(m.xp).toBe(420);
    expect(m.attempts).toHaveLength(1);
    expect(m.course.done['d1-1']).toBe('x');
    expect(m.course.checks).toEqual({});
  });
});
