import { describe, test, expect } from 'vitest';
import { outputTips, diffLines, matchTips } from '../../src/learning/missionTips';

const has = (tips: string[], word: string) => tips.some((t) => t.includes(word));

describe('automatiska tips', () => {
  test('ingen output', () => {
    expect(has(outputTips('Hej!', '', 'int main(){}'), 'cout')).toBe(true);
    expect(has(outputTips('Hej!', '', 'int main(){ if(false) cout << "Hej!"; }'), 'inuti main')).toBe(true);
  });
  test('stora/små bokstäver', () => expect(has(outputTips('Hej!', 'hej!', ''), 'stora och små')).toBe(true));
  test('saknad endl', () => expect(has(outputTips('Hej!\nHejdå!', 'Hej!Hejdå!', ''), 'endl')).toBe(true));
  test('mellanslag', () => expect(has(outputTips('HP: 100', 'HP:100', ''), 'mellanslag')).toBe(true));
  test('skiljetecken', () => expect(has(outputTips('Hej!', 'Hej', ''), 'skiljetecknen')).toBe(true));
  test('fel ordning', () => expect(has(outputTips('A\nB', 'B\nA', ''), 'ordning')).toBe(true));
  test('off by one', () => {
    const t = outputTips('Varv: 5', 'Varv: 4', 'for (int i = 0; i < 4; i++) {}');
    expect(has(t, 'exakt 1')).toBe(true);
    expect(has(t, 'beräkning')).toBe(true);
  });
  test('heltalsdivision', () => expect(has(outputTips('Snitt: 3.5', 'Snitt: 3', 'cout << a / 2;'), 'decimalerna')).toBe(true));
  test('rad saknas', () => expect(has(outputTips('1\n2\n3', '1\n2', 'while (i < 2)'), 'saknas')).toBe(true));
  test('oändlig loop-misstanke', () => expect(has(outputTips('1\n2', '1\n2\n3\n4\n5\n6\n7', 'while (true)'), 'för många varv')).toBe(true));
  test('stavfel', () => expect(has(outputTips('Draken anfaller!\nSlut', 'Draken anfallr!\nSlut', ''), 'nästan rätt')).toBe(true));
  test('= i villkor', () => expect(has(outputTips('A\nB', 'X', 'if (hp = 0) {}'), '==')).toBe(true));
  test('diffLines markerar skillnader', () => {
    const d = diffLines('a\nb', 'a\nc\nd');
    expect(d.map((x) => x.same)).toEqual([true, false, false]);
  });
  test('matchTips', () => expect(matchTips('cout >> x;', [{ match: 'cout\\s*>>', text: 'pilar' }])).toEqual(['pilar']));
});
