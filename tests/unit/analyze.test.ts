import { describe, expect, test } from 'vitest';
import { analyze } from '../../src/intel/analyze';
import { ALL_EXERCISES } from '../../src/content';
import { MISSIONS } from '../../src/content/missions';
import { REFERENCE } from '../../src/content/reference';

const main = (body: string) => `#include <iostream>\nusing namespace std;\nint main() {\n${body}\n}`;
const rules = (code: string) => analyze(code).findings.map((f) => `${f.rule}:${f.line}`);
const has = (body: string, rule: string) => rules(main(body)).some((r) => r.startsWith(rule + ':'));

describe('symboler', () => {
  const a = analyze(`struct Item { string name; int price = 5; };
class Player { public: Player(int h) : hp(h) {} void hit(int d) { hp -= d; } private: int hp; };
int damage(int attack, const string& s);
void Player::go() {}
int main() { int hp = 100, mp; int arr[5]; for (int i = 0; i < 3; i++) { int inre = i; } }`);
  test('funktioner, klasser och variabler med typ och ägare', () => {
    const s = (n: string) => a.symbols.filter((x) => x.name === n);
    expect(s('damage')[0]).toMatchObject({ kind: 'funktion', type: 'int', hasBody: false, params: '(int attack, const string& s)' });
    expect(s('go')[0]).toMatchObject({ owner: 'Player', hasBody: true });
    expect(s('hp').map((x) => x.kind).sort()).toEqual(['medlem', 'variabel']);
    expect(s('arr')[0]).toMatchObject({ size: 5, type: 'int[]' });
    expect(s('Item')[0].kind).toBe('struct');
    expect(s('mp')[0].initialized).toBe(false);
  });
  test('scope: loopvariabeln gäller bara i loopen', () => {
    const i = a.symbols.find((x) => x.name === 'i')!;
    const hp = a.symbols.find((x) => x.name === 'hp' && x.kind === 'variabel')!;
    expect(i.scope.to).toBeLessThan(hp.scope.to);
  });
});

describe('logiska fel', () => {
  const cases: [string, string, string][] = [
    ['tilldelning', 'int hp = 3; if (hp = 5) { cout << hp; }', 'int hp = 3; if (hp == 5) { cout << hp; }'],
    ['tomt-block', 'int n = 3; while (n > 0); { n--; }', 'int n = 3; while (n > 0) { n--; }'],
    ['tomt-block', 'int n = 3; if (n > 0); cout << n;', 'int n = 3; if (n > 0) cout << n;'],
    ['oandlig', 'int n = 5; while (n > 0) { cout << n; }', 'int n = 5; while (n > 0) { cout << n; n--; }'],
    ['oandlig', 'while (true) { cout << 1; }', 'while (true) { cout << 1; break; }'],
    ['oandlig', 'int n = 5; int m = 2; while (n > 0) { m--; }', 'int n = 5; while (n > 0) { cin >> n; }'],
    ['fel-riktning', 'for (int i = 0; i < 10; i--) { cout << i; }', 'for (int i = 10; i > 0; i--) { cout << i; }'],
    ['fel-riktning', 'for (int i = 10; i > 0; i++) { cout << i; }', 'for (int i = 0; i < 10; i++) { cout << i; }'],
    ['ett-for-mycket', 'vector<int> v{1}; for (int i = 0; i <= v.size(); i++) { cout << v[i]; }', 'vector<int> v{1}; for (int i = 0; i < v.size(); i++) { cout << v[i]; }'],
    ['ett-for-mycket', 'int a[5]={1}; for (int i = 0; i <= 5; i++) { cout << a[i]; }', 'int a[5]={1}; for (int i = 1; i <= 5; i++) { cout << a[i-1]; }'],
    ['index', 'int a[5]={1}; cout << a[5];', 'int a[5]={1}; cout << a[4];'],
    ['alltid-falskt', 'int x=1; if (x > 10 && x < 5) { cout << x; }', 'int x=1; if (x > 5 && x < 10) { cout << x; }'],
    ['alltid-sant', 'int x=1; if (x < 10 || x > 5) { cout << x; }', 'int x=1; if (x < 5 || x > 10) { cout << x; }'],
    ['alltid-sant', "char c='a'; if (c != 'a' || c != 'b') { cout << c; }", "char c='a'; if (c != 'a' && c != 'b') { cout << c; }"],
    ['alltid-falskt', "char c='a'; if (c == 'a' && c == 'b') { cout << c; }", "char c='a'; if (c == 'a' || c == 'b') { cout << c; }"],
    ['ensamt-varde', "char c='a'; if (c == 'a' || 'b') { cout << c; }", "char c='a'; if (c == 'a' || c == 'b') { cout << c; }"],
    ['kedjad', 'int x=1; if (0 < x < 10) { cout << x; }', 'int x=1; if (0 < x && x < 10) { cout << x; }'],
    ['saknar-break', 'int v=1; switch (v) { case 1: cout << 1; case 2: cout << 2; break; }', 'int v=1; switch (v) { case 1: case 2: cout << 2; break; default: cout << 3; }'],
    ['heltalsdivision', 'int a=1, b=2; double m = a / b; cout << m;', 'double a=1; int b=2; double m = a / b; cout << m;'],
    ['oinitierad', 'int summa; summa = summa + 1; cout << summa;', 'int summa; cin >> summa; cout << summa;'],
    ['oanvand', 'int guld = 5; int hp = 3; cout << hp;', 'int hp = 3; cout << hp;'],
    ['strang-mot-char', 'char val = \'a\'; if (val == "a") { cout << val; }', 'string val = "a"; if (val == "a") { cout << val; }'],
    ['pilar', 'int x; cin << x;', 'int x; cin >> x; cout << x;'],
    ['skuggar', 'int hp = 10; if (hp > 5) { int hp = 3; cout << hp; } cout << hp;', 'int hp = 10; if (hp > 5) { hp = 3; } cout << hp;'],
  ];
  test.each(cases)('%s: %s', (rule, bad, good) => {
    expect(has(bad, rule)).toBe(true);
    expect(has(good, rule)).toBe(false);
  });
  test('funktion utan return', () => {
    expect(rules('int dubbel(int x) { x * 2; }')).toContain('saknar-return:1');
    expect(rules('int dubbel(int x) { return x * 2; }\nvoid f() {}\nint main() {}')).toEqual([]);
  });
  test('oparade klamrar pekar på raden där de öppnas', () => {
    const f = analyze('int main() {\n  if (true) {\n    int x = 1;\n}').findings.find((x) => x.rule === 'klammer')!;
    expect(f.line).toBe(1);
    expect(analyze('int main() { char c = \'{\'; string s = "}"; /* { */ }').findings.some((x) => x.rule === 'klammer')).toBe(false);
  });
  test('en variabel som ändras via funktion med referens räknas som ändrad', () => {
    expect(has('int hp = 5; while (hp > 0) { slag(hp); }', 'oandlig')).toBe(false);
  });
});

describe('inga falska larm på färdig kod', () => {
  test('modellösningar och referensexempel ger inga säkra fel', () => {
    const codes: [string, string][] = [];
    for (const e of ALL_EXERCISES) if ('solution' in e && typeof e.solution === 'string') codes.push([e.id, e.solution]);
    for (const m of MISSIONS) codes.push([m.id, (m as { solution: string }).solution]);
    for (const r of REFERENCE) codes.push([r.term, r.example]);
    expect(codes.length).toBeGreaterThan(150);
    const bad = codes.flatMap(([id, c]) => analyze(c).findings.filter((f) => f.severity === 'fel').map((f) => `${id} rad ${f.line}: ${f.rule}`));
    expect(bad).toEqual([]);
  });
});

test('använda begrepp hittas', () => {
  const c = analyze(main("char v; do { cin >> v; if (v == 'q' && true) break; } while (true);")).concepts.map((x) => x.id);
  expect(c).toEqual(expect.arrayContaining(['char', 'cin', 'if', 'break', 'do-while', 'logik']));
  expect(c).not.toContain('class');
});
test('1 000 rader analyseras snabbt', () => {
  const body = Array.from({ length: 1000 }, (_, i) => `  if (hp > ${i}) { hp -= 1; cout << hp << endl; }`).join('\n');
  const t = performance.now();
  analyze(main('int hp = 5000;\n' + body));
  expect(performance.now() - t).toBeLessThan(600);
});
