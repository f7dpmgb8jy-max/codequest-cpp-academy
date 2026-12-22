import { describe, expect, test } from 'vitest';
import { choices, parseSession, readsInput, sessionStdin } from '../../src/compiler/interactive';

const I = (n: number) => `\x02cqI${n}\x03`;
const W = (n: number) => `\x02cqW${n}\x03`;

describe('interaktiv körning', () => {
  test('program som läser inmatning känns igen, men inte i text och kommentarer', () => {
    expect(readsInput('int x; cin >> x;')).toBe(true);
    expect(readsInput('getline(cin, namn);')).toBe(true);
    expect(readsInput('scanf("%d", &x);')).toBe(true);
    expect(readsInput('// cin >> x;\ncout << "cin >> x";')).toBe(false);
    expect(readsInput('int main() {}', [{ name: 'a.cpp', code: 'cin >> x;' }])).toBe(true);
  });
  test('första raden är styrdata, sedan ett svar per rad', () => {
    expect(sessionStdin(1766400000, false, ['A', 'två ord'])).toBe('1766400000 0\nA\ntvå ord\n');
    expect(sessionStdin(5, true, [])).toBe('5 1\n');
  });
  test('svaren vävs in där programmet läste dem', () => {
    const s = parseSession(`Fråga 1? ${I(0)}Rätt!\nFråga 2? ${W(1)}\n`, ['B']);
    expect(s.waiting).toBe(true);
    expect(s.parts).toEqual([
      { kind: 'ut', text: 'Fråga 1? ' },
      { kind: 'in', text: 'B' },
      { kind: 'ut', text: 'Rätt!\nFråga 2? ' },
    ]);
  });
  test('ett klart program väntar inte', () => {
    const s = parseSession(`Namn? ${I(0)}Hej Arin\n`, ['Arin']);
    expect(s.waiting).toBe(false);
    expect(s.parts.at(-1)).toEqual({ kind: 'ut', text: 'Hej Arin\n' });
  });
});

describe('svarsknappar', () => {
  const v = (t: string) => choices(t).map((c) => c.value);
  test('alternativ på egna rader', () => {
    expect(choices('Vad gör du?\nA) Slå\nB) Fly\nC) Prata\n> ')).toEqual([
      { value: 'A', label: 'Slå' },
      { value: 'B', label: 'Fly' },
      { value: 'C', label: 'Prata' },
    ]);
    expect(v('1. Svärd (20 guld)\n2. Sköld\nDitt val: ')).toEqual(['1', '2']);
    expect(v('a = attackera\nd = försvara\nVal: ')).toEqual(['a', 'd']);
    expect(v('[1] Spela\n[2] Avsluta\n')).toEqual(['1', '2']);
  });
  test('alternativ på samma rad', () => {
    expect(v('1 = spela, 0 = avsluta: ')).toEqual(['1', '0']);
    expect(v('Vill du gå vidare? (j/n) ')).toEqual(['j', 'n']);
    expect(v('Välj (A/B/C): ')).toEqual(['A', 'B', 'C']);
    expect(v('a) Slå  b) Fly  c) Prata: ')).toEqual(['a', 'b', 'c']);
  });
  test('ingen gissning när frågan är öppen, och bara den senaste frågan räknas', () => {
    expect(v('Vad heter du? ')).toEqual([]);
    expect(v('HP = 50\nGuld = 3\nHur mycket betalar du? ')).toEqual([]);
    expect(v('A) Gammal\nB) Gammal\n\nVad heter du? ')).toEqual([]);
    expect(v('Poäng: 1\nFråga 2: Störst?\nA) Mus\nB) Elefant\nSvar: ')).toEqual(['A', 'B']);
  });
});
