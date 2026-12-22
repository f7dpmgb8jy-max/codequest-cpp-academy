import { describe, expect, test } from 'vitest';
import type { Topic } from '../../src/content/types';
import { compose } from '../../src/intel/compose';
import { COURSE_TOPICS } from '../../src/learning/needs';

const PART2: Topic[] = ['struktur', 'variabler', 'operatorer', 'io'];

describe('byggaren i appen', () => {
  test('efter del 2 finns varken if eller loopar i min nivå', () => {
    for (const q of ['ett textspel i rymden', 'ett quiz om djur', 'en meny med spela, highscore och avsluta', 'en miniräknare']) {
      const b = compose(q, 'niva', PART2)!;
      expect(b.fresh, q).toEqual([]);
      expect(b.code, q).toMatch(/cin >>/);
    }
  });
  test('något nytt lägger till if och förklarar det, men inga loopar', () => {
    const b = compose('ett textspel i rymden', 'nytt', PART2)!;
    expect(b.fresh).toEqual(['jamforelse', 'ifelse']);
    expect(b.code).toMatch(/\/\/ NYTT: koden i if/);
    expect(Math.max(...b.code.split('\n').filter((l) => l.includes('//')).map((l) => l.length))).toBeLessThan(56);
  });
  test('min nivå växer med kursen', () => {
    const lens = [PART2, COURSE_TOPICS.slice(0, 7), COURSE_TOPICS].map((k) => compose('ett quiz om rymden', 'niva', k)!.code);
    expect(new Set(lens).size).toBe(3);
    expect(compose('ett quiz om rymden', 'niva', COURSE_TOPICS)!.code).toBe(compose('ett quiz om rymden', 'bast', PART2)!.code);
  });
  test('läser namn, antal, ämne och menyval ur beskrivningen', () => {
    expect(compose('ett äventyr i skogen med två val om en hjälte som heter Arin', 'niva', PART2)!.got).toEqual(['Textäventyr i skogen', '2 val i ordning', 'hjälte: Arin']);
    expect(compose('en meny med Spela, inställningar och avsluta', 'bast', PART2)!.code).toContain('{"Spela", "Inställningar", "Avsluta"}');
    expect(compose('en strid där fienden har 60 hp', 'niva', PART2)!.got).toContain('fiendens hp: 60');
  });
  test('säger till när den inte klarar önskemålet', () => {
    expect(compose('ett quiz om bilar', 'niva', PART2)!.note).toMatch(/inga frågor om bilar/);
    expect(compose('en strid', 'niva', PART2)!.note).toMatch(/enklaste versionen/);
    expect(compose('en bokningssida för en frisör', 'niva', PART2)).toBeNull();
  });
  test('text ur beskrivningen kan inte bryta sig ur en sträng', () => {
    expect(compose('en meny med a"; system("x"), hej\\ och då', 'niva', PART2)?.code ?? '').not.toMatch(/system\(|\\ /);
  });
});
