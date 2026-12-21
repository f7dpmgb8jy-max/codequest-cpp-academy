import { describe, expect, test } from 'vitest';
import { ALL_EXERCISES } from '../../src/content';
import { EXPLAIN_RUBRICS, FREE_QUESTIONS } from '../../src/content/freeText';
import { assessByRules } from '../../src/intel/rubric';

describe('bedömning med egna ord', () => {
  for (const q of FREE_QUESTIONS) {
    test(`${q.id}: rätt, delvis och fel hålls isär`, () => {
      const v = (a: string) => assessByRules(q.rubric, a).verdict;
      expect(q.samples.good.map(v), 'rätta svar').toEqual(q.samples.good.map(() => 'ratt'));
      expect(q.samples.partial.map(v), 'halva svar').toEqual(q.samples.partial.map(() => 'delvis'));
      expect(q.samples.wrong.map(v), 'felaktiga svar').toEqual(q.samples.wrong.map(() => 'fel'));
      expect(v(q.rubric.model), 'modellsvaret').toBe('ratt');
    });
  }
  test('alla förklara-uppgifter i kursen har en matris, och modellsvaret täcker den', () => {
    for (const e of ALL_EXERCISES) {
      if (e.kind !== 'explain') continue;
      expect(EXPLAIN_RUBRICS[e.id], e.id).toBeDefined();
      const a = assessByRules(EXPLAIN_RUBRICS[e.id], e.modelAnswer);
      expect([e.id, a.missing, a.misconceptions]).toEqual([e.id, [], []]);
      expect(assessByRules(EXPLAIN_RUBRICS[e.id], 'jag vet inte riktigt vad det gör').verdict).not.toBe('ratt');
    }
  });
  test('korta svar, "vet inte" och helt andra svar ger osäker, aldrig rätt', () => {
    for (const a of ['', 'ja', 'vet inte riktigt', 'jag gillar pannkakor med sylt', 'asdf asdf asdf asdf'])
      expect(assessByRules(FREE_QUESTIONS[0].rubric, a).verdict).toBe('osaker');
  });
  test('stora bokstäver och typografiska citattecken spelar ingen roll', () => {
    expect(assessByRules(FREE_QUESTIONS[3].rubric, '‘A’ ÄR EN CHAR OCH “A” ÄR EN STRING').verdict).toBe('ratt');
  });
  test('säkerheten är aldrig full', () => {
    expect(assessByRules(FREE_QUESTIONS[0].rubric, FREE_QUESTIONS[0].rubric.model).confidence).toBeLessThan(0.9);
  });
});
