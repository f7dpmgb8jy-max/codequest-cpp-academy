import { describe, test, expect } from 'vitest';
import { bestCombo, comboOf, openMistakes, runStats, startRetry } from '../../src/learning/run';
import { firstDifference } from '../../src/learning/answers';
import { defaultState, type Attempt } from '../../src/lib/store';
import { ALL_EXERCISES, MODULES } from '../../src/content';
import { COURSE, partTopics } from '../../src/content/course';
import { QUICK_KINDS } from '../../src/content/types';
import { nextTrainingItem } from '../../src/learning/training';
import { buildExam, resolveExercise } from '../../src/learning/session';
import { repetitionItems } from '../../src/learning/course';
import { dimensionOf } from '../../src/learning/profile';

const h = (id: string, score: number, retry = false) => ({ id, topic: 'for' as const, score, retry });

describe('rätt i rad', () => {
  test('räknas bakifrån och nollställs av ett fel', () => {
    expect(comboOf([])).toBe(0);
    expect(comboOf([h('a', 1), h('b', 0), h('c', 1), h('d', 1)])).toBe(2);
    expect(comboOf([h('a', 1), h('b', 0.5)])).toBe(0);
    expect(bestCombo([h('a', 1), h('b', 1), h('c', 0), h('d', 1)])).toBe(2);
  });
});

describe('missar kommer tillbaka i slutet av passet', () => {
  test('bara uppgifter vars senaste svar var fel, i ordning och utan dubbletter', () => {
    const r = startRetry([h('a', 0), h('b', 1), h('c', 0.5), h('a', 0), h('d', 0), h('d', 1)], 0);
    expect(r?.queue).toEqual(['c', 'a']);
  });
  test('ingen omgång om allt är rätt', () => {
    expect(startRetry([h('a', 1)], 0)).toBeNull();
    expect(startRetry([], 0)).toBeNull();
  });
  test('högst två omgångar och högst fem uppgifter per omgång', () => {
    const many = Array.from({ length: 9 }, (_, i) => h(`x${i}`, 0));
    expect(startRetry(many, 0)?.queue).toHaveLength(5);
    expect(startRetry(many, 1)).not.toBeNull();
    expect(startRetry(many, 2)).toBeNull();
  });
  test('statistiken skiljer första försöket från det som rättats efteråt', () => {
    const s = runStats([h('a', 0), h('b', 1), h('c', 0), h('a', 1, true), h('c', 0, true)]);
    expect(s).toEqual({ total: 3, right: 1, missed: 2, repaired: 1 });
  });
});

describe('mina misstag', () => {
  const at = (exerciseId: string, score: number, min: number, extra: Partial<Attempt> = {}): Attempt => ({
    at: new Date(Date.UTC(2026, 0, 1, 10, min)).toISOString(), exerciseId, baseId: exerciseId, topic: 'for', kind: 'mcq', difficulty: 1, score, hints: 0, solutionViewed: false, context: 'practice', ...extra,
  });
  const [a, b, c] = ALL_EXERCISES.filter((e) => e.kind === 'mcq').map((e) => e.id);
  test('senaste försöket avgör, nyast först', () => {
    const s = defaultState();
    s.attempts = [at(a, 0, 1), at(b, 0, 2), at(a, 1, 3), at(c, 0.5, 4)];
    expect(openMistakes(s)).toEqual([c, b]);
  });
  test('visad lösning räknas som olöst', () => {
    const s = defaultState();
    s.attempts = [at(a, 1, 1, { solutionViewed: true })];
    expect(openMistakes(s)).toEqual([a]);
  });
  test('borttagna övningar och fria textsvar tas inte med', () => {
    const s = defaultState();
    const free = ALL_EXERCISES.find((e) => e.kind === 'explain')!.id;
    s.attempts = [at('finns-inte', 0, 1), at(free, 0, 2, { kind: 'explain' })];
    expect(openMistakes(s)).toEqual([]);
  });
  test('genererade uppgifter kan göras om med samma värden', () => {
    const s = defaultState();
    s.attempts = [at('gen-tap-for~99', 0, 1)];
    expect(openMistakes(s)).toEqual(['gen-tap-for~99']);
    expect(resolveExercise('gen-tap-for~99')?.kind).toBe('tapline');
  });
});

describe('skriv ur minnet: första skillnaden', () => {
  test('visar vad som skiljer och på vilken rad', () => {
    expect(firstDifference('int i = 0;\ni--;', 'int i=0;\ni++;')).toEqual({ line: 2, want: '--', got: '++' });
  });
  test('saknad och överflödig kod', () => {
    expect(firstDifference('a = 1;', 'a = 1')).toEqual({ line: 1, want: ';', got: null });
    expect(firstDifference('a = 1;', 'a = 1;;')).toEqual({ line: 1, want: null, got: ';' });
    expect(firstDifference('a = 1;', 'a=1;')).toBeNull();
  });
});

describe('snabbövningarna i appen', () => {
  test('kursens steg har samma id och innehåll: inga snabbövningar i modulerna', () => {
    for (const m of MODULES) for (const e of m.exercises) expect(QUICK_KINDS, e.id).not.toContain(e.kind);
    for (const p of COURSE) for (const st of p.steps) expect(st.ref.startsWith('q-'), st.id).toBe(false);
  });
  test('snabbtypen ger bara snabbövningar i fokusämnena', () => {
    const s = defaultState();
    for (const topic of ['ifelse', 'logik', 'char', 'while', 'for', 'break', 'kombinera'] as const) {
      const history: { id: string; topic: typeof topic; score: number }[] = [];
      for (let i = 0; i < 25; i++) {
        const id = nextTrainingItem(s, { topics: [topic], difficulty: null, count: null, type: 'snabb' }, history, 900 + i);
        expect(QUICK_KINDS, id).toContain(resolveExercise(id)!.kind);
        history.push({ id, topic, score: 1 });
      }
    }
  });
  test('ett snabbpass upprepar inte samma uppgift, inte ens när allt blir fel', () => {
    const s = defaultState();
    for (let seed = 1; seed < 40; seed++) {
      const history: { id: string; topic: 'struktur' | 'kombinera'; score: number }[] = [];
      for (let i = 0; i < 8; i++) {
        const id = nextTrainingItem(s, { topics: ['struktur', 'kombinera'], difficulty: null, count: 8, type: 'snabb' }, history, seed * 100 + i);
        expect(history.map((x) => x.id), `frö ${seed}`).not.toContain(id);
        history.push({ id, topic: resolveExercise(id)!.topic as 'struktur', score: 0 });
      }
    }
  });
  test('efter två missar i rad i samma ämne byter passet ämne', () => {
    const s = defaultState();
    for (const type of ['snabb', 'mix'] as const) {
      for (let seed = 1; seed < 40; seed++) {
        const history = [{ id: 'gen-tap-for~1', topic: 'for' as const, score: 0 }, { id: 'gen-tap-for~2', topic: 'for' as const, score: 0 }];
        const ex = resolveExercise(nextTrainingItem(s, { topics: ['for', 'char'], difficulty: null, count: 8, type }, history, seed))!;
        expect([ex.topic, ...(ex.also ?? [])], `${type} ${seed}: ${ex.id}`).toContain('char');
      }
    }
  });
  test('prov innehåller aldrig skriv ur minnet (svaret visas ju först)', () => {
    const s = defaultState();
    for (let seed = 1; seed < 60; seed++) {
      for (const p of COURSE.slice(0, 10)) for (const id of buildExam('part', p.id, s, seed).items) expect(resolveExercise(id)?.kind, id).not.toBe('recall');
      for (const id of buildExam('kingdom', '', s, seed).items) expect(resolveExercise(id)?.kind, id).not.toBe('recall');
      for (const id of buildExam('weekly', '', s, seed).items) expect(resolveExercise(id)?.kind, id).not.toBe('recall');
    }
  });
  test('repetitionen i kursen kan innehålla snabbövningar', () => {
    const s = defaultState();
    const kinds = new Set<string>();
    for (let seed = 1; seed < 80; seed++) repetitionItems(s, partTopics(6), seed).forEach((id) => kinds.add(resolveExercise(id)!.kind));
    expect(QUICK_KINDS.some((k) => kinds.has(k))).toBe(true);
  });
  test('hitta felraden mäter att hitta fel, de andra mäter teori', () => {
    expect(dimensionOf('tapline')).toBe('fel');
    expect(dimensionOf('match')).toBe('teori');
  });
});
