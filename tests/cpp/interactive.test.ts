// Det som körs i appen: samma tillägg, riktig kompilator, ett svar i taget.
import { mkdtempSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parseSession, RUNTIME, RUNTIME_NAME, sessionStdin } from '../../src/compiler/interactive';

function build(code: string) {
  const dir = mkdtempSync(join(tmpdir(), 'cq-int-'));
  writeFileSync(join(dir, 'main.cpp'), code);
  writeFileSync(join(dir, RUNTIME_NAME), RUNTIME);
  execFileSync('g++', ['-std=c++20', '-Wall', '-Werror', 'main.cpp', RUNTIME_NAME, '-o', 'a'], { cwd: dir });
  return (answers: string[], ended = false) => {
    const r = spawnSync(join(dir, 'a'), { input: sessionStdin(1766400000, ended, answers), encoding: 'utf8', timeout: 4000 });
    return { ...parseSession(r.stdout, answers), code: r.status };
  };
}
const text = (s: { parts: { text: string }[] }) => s.parts.map((p) => p.text).join('|');

test('frågor i tur och ordning: programmet väntar vid varje cin', () => {
  const run = build(`#include <iostream>
using namespace std;
int main() { char a, b; cout << "Fråga 1: A, B eller C? "; cin >> a; cout << (a == 'B' ? "Rätt!" : "Fel.") << "\\nFråga 2: A, B eller C? "; cin >> b; cout << "Du svarade " << a << b << endl; }`);
  expect(run([])).toMatchObject({ waiting: true, parts: [{ kind: 'ut', text: 'Fråga 1: A, B eller C? ' }] });
  expect(text(run(['B']))).toBe('Fråga 1: A, B eller C? |B|Rätt!\nFråga 2: A, B eller C? ');
  const end = run(['B', 'C']);
  expect(end).toMatchObject({ waiting: false, code: 0 });
  expect(text(end)).toContain('Du svarade BC');
});
test('getline efter cin, tom rad och flera värden på en rad', () => {
  const run = build(`#include <iostream>
#include <string>
using namespace std;
int main() { int x, y; string s; cin >> x >> y; cin.ignore(); cout << "Namn? "; getline(cin, s); cout << x + y << s << "!"; }`);
  expect(run([]).waiting).toBe(true);
  expect(run(['2 3']).waiting).toBe(true);
  expect(text(run(['2', '3', 'Sir Arin']))).toBe('2|3|Namn? |Sir Arin|5Sir Arin!');
  expect(text(run(['2 3', '']))).toContain('5!');
});
test('slumpen är samma i hela omgången, och pauser hoppas över', () => {
  const run = build(`#include <iostream>
#include <cstdlib>
#include <ctime>
#include <random>
#include <chrono>
#include <thread>
using namespace std;
int main() { ios::sync_with_stdio(false); cin.tie(nullptr); srand(time(0)); random_device r; mt19937 g(r()); this_thread::sleep_for(chrono::seconds(30)); cout << rand() << " " << g() << "? "; int x; cin >> x; cout << rand(); }`);
  const first = text(run([]));
  expect(first).toMatch(/^\d+ \d+\? $/);
  expect(text(run(['1'])).startsWith(first)).toBe(true);
});
test('scanf och printf', () => {
  const run = build(`#include <cstdio>
int main() { int x; printf("Tal? "); if (scanf("%d", &x) != 1) return 3; printf("%d\\n", x * 2); }`);
  expect(run([])).toMatchObject({ waiting: true });
  expect(text(run(['21']))).toBe('Tal? |21|42\n');
});
test('slut på inmatning avslutar en läsloop, och krascher märks', () => {
  const run = build(`#include <iostream>
#include <vector>
using namespace std;
int main() { int x, sum = 0; while (cin >> x) sum += x; cout << sum << endl; vector<int> v; return v.at(sum); }`);
  expect(run(['1', '2']).waiting).toBe(true);
  const end = run(['1', '2'], true);
  expect(end.waiting).toBe(false);
  expect(text(end)).toContain('3\n');
  expect(end.code).not.toBe(0);
});
