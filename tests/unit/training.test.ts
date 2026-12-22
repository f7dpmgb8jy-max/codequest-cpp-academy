import { MODULES } from '../../src/content';
import { describe, test, expect } from 'vitest';
import { MODULES } from '../../src/content';
import { defaultState } from '../../src/lib/store';
import { TOPIC_LABEL } from '../../src/content';
import { GENERATORS, isGeneratedId } from '../../src/content/generators';
import { PRACTICAL_KINDS, type Topic } from '../../src/content/types';
import { resolveExercise, FOCUS_TOPICS } from '../../src/learning/session';
import { nextTrainingItem, dailyPlan, type TrainingConfig } from '../../src/learning/training';

const unlimited = (topics: Topic[], extra: Partial<TrainingConfig> = {}): TrainingConfig => ({ topics, difficulty: null, count: null, type: 'mix', ...extra });

describe('träningsläge', () => {
  test('obegränsad träning tar aldrig slut, i något ämne', () => {
    const s = defaultState();
    for (const topic of Object.keys(TOPIC_LABEL) as Topic[]) {
      const history: { id: string; topic: Topic; score: number }[] = [];
      for (let i = 0; i < 200; i++) {
        const id = nextTrainingItem(s, unlimited([topic]), history, 1000 + i);
        const ex = resolveExercise(id);
        expect(ex, `${topic} #${i}: ${id}`).toBeTruthy();
        history.push({ id, topic: ex!.topic, score: i % 3 === 0 ? 0 : 1 });
      }
    }
  });

  test('efter fel på en genererad uppgift kommer samma generator med nya värden', () => {
    const s = defaultState();
    const gen = GENERATORS.find((g) => g.topic === 'while')!;
    const first = `${gen.id}~123`;
    const next = nextTrainingItem(s, unlimited(['while']), [{ id: first, topic: 'while', score: 0 }], 7);
    expect(next.split('~')[0]).toBe(gen.id);
    expect(next).not.toBe(first);
  });

  test('efter fel på en vanlig uppgift kommer en uppgift i samma ämne', () => {
    const s = defaultState();
    for (let seed = 1; seed < 30; seed++) {
      const next = nextTrainingItem(s, unlimited(['ifelse', 'while', 'for']), [{ id: 'x', topic: 'for', score: 0 }], seed);
      const ex = resolveExercise(next)!;
      expect(ex.topic === 'for' || ex.also?.includes('for')).toBe(true);
    }
  });

  test('typfiltret praktisk ger bara skriv-, rätta- och granskauppgifter', () => {
    const s = defaultState();
    const history: { id: string; topic: Topic; score: number }[] = [];
    for (let i = 0; i < 60; i++) {
      const id = nextTrainingItem(s, unlimited(['while', 'for', 'kombinera'], { type: 'praktisk' }), history, 50 + i);
      const ex = resolveExercise(id)!;
      expect(PRACTICAL_KINDS, `${id} är ${ex.kind}`).toContain(ex.kind);
      history.push({ id, topic: ex.topic, score: 1 });
    }
  });

  test('svårighetsfiltret håller sig nära vald nivå när det går', () => {
    const s = defaultState();
    const history: { id: string; topic: Topic; score: number }[] = [];
    for (let i = 0; i < 40; i++) {
      const id = nextTrainingItem(s, unlimited(['ifelse'], { difficulty: 1 }), history, 300 + i);
      const ex = resolveExercise(id)!;
      expect(ex.difficulty).toBeLessThanOrEqual(2);
      history.push({ id, topic: ex.topic, score: 1 });
    }
  });

  test('fel i ett ämne ger fler uppgifter i det ämnet', () => {
    const s = defaultState();
    const history: { id: string; topic: Topic; score: number }[] = [];
    for (let i = 0; i < 6; i++) history.push({ id: `x${i}`, topic: 'char', score: 0 }, { id: `y${i}`, topic: 'while', score: 1 });
    // Sista svaret är rätt, så regeln "samma ämne direkt efter fel" gäller inte.
    history.push({ id: 'z', topic: 'while', score: 1 });
    let charCount = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const ex = resolveExercise(nextTrainingItem(s, unlimited(['char', 'while']), history, seed))!;
      if (ex.topic === 'char') charCount++;
    }
    expect(charCount).toBeGreaterThan(60);
  });

  test('dagligt pass: rätt antal unika, lösbara uppgifter', () => {
    const s = defaultState();
    expect(dailyPlan(s, 60, 42).length).toBeGreaterThanOrEqual(8);
    for (const m of MODULES.slice(0, 4)) for (const l of m.lessons) s.lessonsDone[l.id] = 'x';
    for (const [min, n] of [[15, 5], [30, 10], [45, 15], [60, 20]] as const) {
      const plan = dailyPlan(s, min, 42);
      expect(plan).toHaveLength(n);
      expect(new Set(plan).size).toBe(n);
      plan.forEach((id) => expect(resolveExercise(id), id).toBeTruthy());
      expect(plan.some((id) => PRACTICAL_KINDS.includes(resolveExercise(id)!.kind))).toBe(true);
    }
  });

  test('fokusämnena har minst två generatorer var och några skrivuppgifter', () => {
    for (const t of FOCUS_TOPICS) expect(GENERATORS.filter((g) => g.topic === t).length, t).toBeGreaterThanOrEqual(2);
    const writes = GENERATORS.filter((g) => FOCUS_TOPICS.includes(g.topic) && g.make(1).kind === 'write');
    expect(writes.length).toBeGreaterThanOrEqual(3);
    expect(isGeneratedId(`${GENERATORS[0].id}~1`)).toBe(true);
  });
});
