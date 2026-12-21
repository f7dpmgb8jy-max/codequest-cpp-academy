import { describe, expect, test } from 'vitest';
import { explainCode } from '../../src/intel/explainCode';
import { MODULES } from '../../src/content';

const at = (code: string, line: number) => explainCode(code).notes.filter((n) => n.line === line).map((n) => n.text).join(' ');
const body = (b: string) => `int main() {\n${b}\n}`;

describe('kodförklaring', () => {
  test.each([
    ['int hp = 100;', 'Skapar heltalet hp med värdet 100.'],
    ['const double p = 1.5;', 'Skapar decimaltalet p med värdet 1.5. const betyder att det inte får ändras.'],
    ['cout << "HP: " << hp << endl;', 'Skriver "HP: ", skriver värdet i hp och byter rad.'],
    ['cin >> val >> antal;', 'Väntar på inmatning och sparar den i val och antal.'],
    ['hp -= skada;', 'Minskar hp med skada.'],
    ['hp = hp - 5;', 'Räknar ut hp - 5 med det gamla värdet och lägger svaret i hp.'],
    ['guld = 50;', 'Ger guld det nya värdet 50.'],
    ['i++;', 'Ökar i med 1.'],
    ["if (hp > 0 && val == 'a') { }", "Om hp är större än 0 och val är lika med 'a': kör blocket."],
    ['while (hp > 0) { }', 'Upprepar blocket så länge hp är större än 0. Villkoret kontrolleras före varje varv.'],
    ['for (int i = 0; i < 5; i++) { }', 'Räkneloop: börjar med i = 0, fortsätter så länge i är mindre än 5. Efter varje varv: ökar i med 1. Det blir 5 varv.'],
    ['items.push_back(3);', 'Lägger till 3 sist i items.'],
    ['Enemy* t = nullptr;', 'Skapar pekaren t, som inte pekar på något än.'],
    ['int s = skada(20, 5);', 'Anropar skada(20, 5) och sparar resultatet i s.'],
    ['return 0;', 'Avslutar programmet. 0 betyder att allt gick bra.'],
  ])('%s', (code, want) => {
    expect(at(body(code), 2)).toBe(want);
  });
  test('else och else if', () => {
    const c = body('if (a) {\n} else if (b < 3) {\n} else {\n}');
    expect(at(c, 3)).toContain('Annars, om b är mindre än 3');
    expect(at(c, 4)).toContain('Annars, när inget villkor');
  });
  test('break i switch och i loop förklaras olika', () => {
    expect(at(body("switch (v) {\ncase 'a':\nbreak;\n}"), 4)).toContain('switch');
    expect(at(body('while (true) {\nbreak;\n}'), 3)).toBe('Lämnar loopen direkt.');
  });
  test('trasig kod och tom kod kraschar inte', () => {
    for (const c of ['', '}', 'int main( {', 'for (;;', 'cout <<', '#include', 'struct', 'if (', 'åäö 💥']) expect(() => explainCode(c)).not.toThrow();
  });
  test('alla exempel i kursen går att förklara, och nästan varje instruktion får en rad', () => {
    let lines = 0;
    let explained = 0;
    for (const m of MODULES)
      for (const e of m.exercises) {
        if (e.kind !== 'write' && e.kind !== 'fix') continue;
        const notes = new Set(explainCode(e.solution).notes.map((n) => n.line));
        e.solution.split('\n').forEach((l, i) => {
          if (!/;\s*$|\{\s*$/.test(l) || /^\s*(using|\}|\{|\/\/)/.test(l)) return;
          lines++;
          if (notes.has(i + 1)) explained++;
        });
      }
    expect(lines).toBeGreaterThan(500);
    expect(explained / lines).toBeGreaterThan(0.95);
  });
});
