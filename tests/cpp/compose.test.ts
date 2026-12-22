// Allt byggaren kan sätta ihop, i alla steg: kompileras utan varningar och spelas igenom.
import { afterAll, describe, expect, test } from 'vitest';
import { compose } from '../../src/intel/compose';
import type { BuildLevel } from '../../src/intel/buildPrompt';
import type { Topic } from '../../src/content/types';
import { COURSE_TOPICS } from '../../src/learning/needs';
import { cleanup, runLocal } from './harness';

afterAll(cleanup);

const upTo = (t: Topic) => COURSE_TOPICS.slice(0, COURSE_TOPICS.indexOf(t) + 1);
const AT: [string, Topic[], BuildLevel][] = [
  ['bara cin', upTo('io'), 'niva'],
  ['if', upTo('ifelse'), 'niva'],
  ['if nytt', upTo('io'), 'nytt'],
  ['while', upTo('while'), 'niva'],
  ['funktioner', upTo('funktioner'), 'niva'],
  ['bäst', upTo('io'), 'bast'],
];
const run = async (q: string, known: Topic[], level: BuildLevel, stdin: string) => {
  const b = compose(q, level, known)!;
  const r = await runLocal(b.code, stdin);
  expect(r.compileErrors, b.code).toBe('');
  expect(r.timedOut).toBe(false);
  return r.stdout;
};

describe('byggaren', () => {
  for (const [name, known, level] of AT) {
    for (const [world, hp] of [['rymden', 13], ['skogen', 10], ['ett spökhus', 11], ['en grotta med en drake', 5]] as const)
      test.concurrent(`äventyr i ${world}, ${name}`, async () => {
        const out = await run(`ett textspel i ${world}`, known, level, 'Arin A A A');
        expect(out).toContain(name === 'bara cin' ? 'Arin, du valde A, A, A.' : `Arin, du slutade med HP: ${hp}`);
      });
    for (const about of ['C++', 'matte', 'rymden', 'djur', 'Sverige'])
      test.concurrent(`quiz om ${about}, ${name}`, async () => {
        const out = await run(`ett quiz om ${about} med 5 frågor`, known, level, 'Arin B A C B A');
        expect(out).toContain(name === 'bara cin' ? 'Fråga 1: B\nFråga 2: A\nFråga 3: C\nFråga 4: B\nFråga 5: A' : 'Arin, du slutade med Poäng: 5\nBra jobbat!');
      });
    test.concurrent(`meny, ${name}`, async () => {
      const out = await run('en meny med spela, highscore och avsluta', known, level, '2\n3\n');
      expect(out).toContain(name === 'bara cin' ? 'Du valde nummer 2.' : 'Du valde: Highscore');
      if (!['bara cin', 'if', 'if nytt'].includes(name)) expect(out).toMatch(/Hej då!\n$/);
    });
    test.concurrent(`miniräknare, ${name}`, async () => {
      const out = await run('en miniräknare', known, level, '6 4 * N');
      expect(out).toContain(name === 'bara cin' ? 'Gånger: 24' : 'Svar: 24');
      expect(await run('en miniräknare', known, level, '')).not.toBe('');
    });
  }
  test.concurrent('fel svar frågas om igen i while-steget', async () => {
    expect(await run('ett textspel i rymden', upTo('while'), 'niva', 'Arin X A A A')).toMatch(/Skriv A, B eller C: /);
  });
});
