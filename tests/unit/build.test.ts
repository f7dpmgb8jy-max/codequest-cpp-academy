import { describe, expect, test } from 'vitest';
import { answerText, buildPrompt, claudeLink, newInCode, nextNew } from '../../src/intel/buildPrompt';
import type { Topic } from '../../src/content/types';

const PART2: Topic[] = ['struktur', 'variabler', 'operatorer', 'io'];

describe('uppdraget till Claude', () => {
  test('min nivå: säger vad jag kan och förbjuder resten', () => {
    const t = buildPrompt('en miniräknare', 'niva', PART2);
    expect(t).toContain('en miniräknare');
    expect(t).toMatch(/Det här kan jag: .*cin och cout/);
    expect(t).toMatch(/Använd INTE: .*if, else if och else.*while-loopar/);
  });
  test('något nytt: exakt en sak, nästa i kursen, och den förbjuds inte', () => {
    expect(nextNew(PART2)).toBe('jamforelse');
    const known: Topic[] = [...PART2, 'jamforelse'];
    const t = buildPrompt('x', 'nytt', known);
    expect(t).toMatch(/precis en ny sak: if, else if och else/);
    expect(t.match(/Använd INTE: .*/)![0]).not.toContain('else if');
  });
  test('bäst: inga förbud', () => {
    expect(buildPrompt('x', 'bast', PART2)).not.toContain('Använd INTE');
  });
  test('länken ryms och innehåller texten', () => {
    const u = new URL(claudeLink(buildPrompt('ett spel & en butik #1', 'niva', PART2)));
    expect(u.origin).toBe('https://claude.ai');
    expect(u.searchParams.get('q')).toContain('ett spel & en butik #1');
    expect(claudeLink('å'.repeat(9000))).toBe('https://claude.ai/new');
  });
  test('kontrollen av koden är appens egen', () => {
    expect(newInCode('int main() { int x; cin >> x; if (x > 1) { } }', PART2)).toEqual(['jamforelse', 'ifelse']);
  });
  test('förklaringen skiljs från koden', () => {
    expect(answerText('Här är spelet:\n```cpp\nint main(){}\n```\nSå fungerar det.')).toBe('Här är spelet:\n\nSå fungerar det.');
    expect(answerText('int main(){}')).toBe('');
  });
});
