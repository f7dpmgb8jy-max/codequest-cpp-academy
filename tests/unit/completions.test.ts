import { CompletionContext } from '@codemirror/autocomplete';
import { EditorState } from '@codemirror/state';
import { describe, expect, test } from 'vitest';
import { contextCompletions } from '../../src/editor/completions';

/** | markerar markören. */
function suggest(code: string, explicit = false): string[] {
  const pos = code.indexOf('|');
  const doc = code.slice(0, pos) + code.slice(pos + 1);
  const r = contextCompletions(new CompletionContext(EditorState.create({ doc }), pos, explicit));
  if (!r) return [];
  const w = doc.slice(r.from, pos).toLowerCase();
  return r.options.filter((o) => o.label.toLowerCase().startsWith(w)).sort((a, b) => (b.boost ?? 0) - (a.boost ?? 0)).map((o) => o.label);
}
const body = (b: string) => `#include <iostream>\n#include <vector>\nusing namespace std;\nstruct Enemy { int hp; void hit(int d) { hp -= d; } };\nclass Boss : public Enemy { int phase; };\nint beraknaSkada(int attack, int armor) { return attack - armor; }\nint main() {\n${b}\n}`;

describe('sammanhangsstyrda förslag', () => {
  test('whi ger while, el ger else och else if', () => {
    expect(suggest(body('whi|'))).toContain('while');
    expect(suggest(body('if (true) {} el|'))).toEqual(expect.arrayContaining(['else', 'else if']));
  });
  test('ene ger den egna variabeln först', () => {
    expect(suggest(body('int enemyHealth = 5;\nene|'))[0]).toBe('enemyHealth');
  });
  test('funktioner, structs och parametrar', () => {
    expect(suggest(body('ber|'))[0]).toBe('beraknaSkada');
    expect(suggest(body('Ene|'))[0]).toBe('Enemy');
    expect(suggest('int f(int rustning) { return rus|; }')[0]).toBe('rustning');
  });
  test('variabler utanför sin räckvidd och senare deklarerade föreslås inte', () => {
    expect(suggest(body('if (true) { int bonus = 1; }\nbon|'))).not.toContain('bonus');
    expect(suggest(body('sen|\nint senare = 1;'))).not.toContain('senare');
    expect(suggest(body('att|'))).not.toContain('attack');
  });
  test('ett halvskrivet namn blir inte sitt eget förslag', () => {
    expect(suggest(body('int hpMax = 3;\nhpM|'))).toEqual(['hpMax']);
  });
  test('punkt visar medlemmar av rätt typ, även ärvda', () => {
    expect(suggest(body('Enemy e; e.|'))).toEqual(['hp', 'hit()']);
    expect(suggest(body('Boss b; b.|')).sort()).toEqual(['hit()', 'hp', 'phase']);
    expect(suggest(body('Enemy* p = nullptr; p->h|')).sort()).toEqual(['hit()', 'hp']);
    expect(suggest(body('vector<int> v; v.pu|'))).toEqual(['push_back()']);
    expect(suggest(body('vector<Enemy> v; v.|'))).not.toContain('hp');
    expect(suggest(body('string namn; namn.len|'))).toEqual(['length()']);
  });
  test('metoder föreslås utan punkt bara inuti klassen', () => {
    expect(suggest(body('hi|'))).not.toContain('hit');
    expect(suggest('class A {\n int liv;\n void slag() {}\n void b() {\n  sl|\n }\n};')[0]).toBe('slag');
    expect(suggest('class A { int liv; void b(); };\nvoid A::b() {\n  li|\n}')).toContain('liv');
  });
  test('bibliotek efter #include <', () => {
    expect(suggest('#include <vec|')).toEqual(['vector']);
    expect(suggest('#inc|')).toEqual(['#include']);
  });
  test('inga förslag i text, kommentarer eller tal', () => {
    expect(suggest(body('int hp = 1; cout << "h|";'))).toEqual([]);
    expect(suggest(body('int hp = 1; // h|'))).toEqual([]);
    expect(suggest(body('int hp = 1; /* h|'))).toEqual([]);
    expect(suggest(body('int hp = 10|'))).toEqual([]);
    expect(suggest(body('double d = 1.|'))).toEqual([]);
  });
  test('snabbt i 1000 rader', () => {
    const big = body(Array.from({ length: 1000 }, (_, i) => `    int v${i} = ${i};`).join('\n') + '\nv99|');
    const t = performance.now();
    expect(suggest(big)).toContain('v999');
    expect(performance.now() - t).toBeLessThan(400);
  });
});
