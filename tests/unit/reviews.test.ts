import { describe, test, expect } from 'vitest';
import { REVIEW_EXERCISES, REVIEW_TAG_LABEL } from '../../src/content/reviews';
import { ALL_EXERCISES, getStaticExercise } from '../../src/content';

describe('AI-kodgranskning', () => {
  test('minst en granskning per kategori och tre jämförelser', () => {
    for (const tag of Object.keys(REVIEW_TAG_LABEL)) {
      expect(REVIEW_EXERCISES.filter((e) => e.reviewTags?.includes(tag as never)).length, tag).toBeGreaterThanOrEqual(1);
    }
    expect(REVIEW_EXERCISES.filter((e) => e.kind === 'review').length).toBeGreaterThanOrEqual(8);
    expect(REVIEW_EXERCISES.filter((e) => e.reviewTags?.includes('jamfor')).length).toBeGreaterThanOrEqual(3);
  });
  test('granskningar med testfall har också en lösning', () => {
    const withTests = REVIEW_EXERCISES.filter((e) => e.kind === 'review' && e.tests);
    expect(withTests.length).toBeGreaterThanOrEqual(7);
    withTests.forEach((e) => expect(e.kind === 'review' && e.solution, e.id).toBeTruthy());
  });
  test('ingår i alla övningar och går att slå upp', () => {
    for (const e of REVIEW_EXERCISES) {
      expect(ALL_EXERCISES).toContain(e);
      expect(getStaticExercise(e.id)).toBe(e);
    }
  });
});
