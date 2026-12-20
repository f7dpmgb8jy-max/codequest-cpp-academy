// Generatorer för nivå 1: variabler, operatorer, jämförelser, if/else och logiska operatorer.
// Varje generator räknar ut facit själv; testerna kör alla facit mot riktig g++.
import { rng } from '../../lib/random';
import type { McqExercise, PredictExercise, TraceExercise, WriteExercise } from '../types';
import { REQ } from '../helpers';
import { base, distinct, ind, lines, type Generator } from './util';

// ---------- Variabler: följ värdena ----------
export const genVarTrace: Generator = {
  id: 'gen-var-trace',
  topic: 'variabler',
  label: 'Följ variabler rad för rad',
  make(seed) {
    const r = rng(seed);
    const [a, b] = r.pick([
      ['hp', 'potion'],
      ['gold', 'price'],
      ['xp', 'bonus'],
      ['arrows', 'found'],
    ] as const);
    const vals: Record<string, number> = { [a]: r.int(20, 90), [b]: r.int(5, 30) };
    const code: string[] = [`int ${a} = ${vals[a]};`, `int ${b} = ${vals[b]};`];
    const rows: TraceExercise['rows'] = [];
    for (let line = 3; line <= 6; line++) {
      const op = r.int(0, 4);
      let target: string = a;
      if (op === 0) {
        code.push(`${a} = ${a} + ${b};`);
        vals[a] += vals[b];
      } else if (op === 1) {
        const k = r.int(2, 15);
        code.push(`${a} -= ${k};`);
        vals[a] -= k;
      } else if (op === 2) {
        const k = r.int(2, 3);
        code.push(`${b} *= ${k};`);
        vals[b] *= k;
        target = b;
      } else if (op === 3) {
        const k = r.int(1, 9);
        code.push(`${b} = ${a} - ${k};`);
        vals[b] = vals[a] - k;
        target = b;
      } else {
        code.push(`${b} = 0;`);
        vals[b] = 0;
        target = b;
      }
      if (line >= 4) rows.push({ label: `Efter rad ${line}`, variable: target, answer: String(vals[target]) });
    }
    rows.push({ label: `Efter rad 6`, variable: target2(rows, a, b), answer: String(vals[target2(rows, a, b)]) });
    return {
      ...base(this.id, seed, 'variabler', 2, 'Följ variablerna', 'Följa hur variabler ändras rad för rad.'),
      kind: 'trace',
      prompt: 'Ange variabelns värde efter respektive rad. Varje rad använder värdena som gäller just då.',
      code: code.join('\n'),
      rows,
      explanation: 'En tilldelning ändrar bara variabeln till vänster om =, och använder värdena som gäller just då.',
    };
  },
};
/** Den variabel på rad 6 som inte redan frågats om. */
function target2(rows: TraceExercise['rows'], a: string, b: string) {
  const asked = rows.find((x) => x.label === 'Efter rad 6')?.variable;
  return asked === a ? b : a;
}

// ---------- Operatorer: heltalsdivision och modulo ----------
export const genArithPredict: Generator = {
  id: 'gen-arith-predict',
  topic: 'operatorer',
  label: 'Förutse beräkningar (/ % och prioritet)',
  make(seed) {
    const r = rng(seed);
    const a = r.int(7, 60);
    const b = r.int(2, 9);
    const c = r.int(2, 6);
    const ops = r.shuffle([
      { text: `a / b`, v: Math.trunc(a / b) },
      { text: `a % b`, v: a % b },
      { text: `a + b * c`, v: a + b * c },
      { text: `(a + b) * c`, v: (a + b) * c },
      { text: `a - b - c`, v: a - b - c },
      { text: `a / b * b + a % b`, v: Math.trunc(a / b) * b + (a % b) },
    ]).slice(0, 3);
    return {
      ...base(this.id, seed, 'operatorer', 2, 'Räkna som C++', 'Förstå heltalsdivision, modulo och prioritetsordning.'),
      kind: 'predict',
      prompt: 'Vad skrivs ut? Tänk på att / mellan två int ger ett heltal.',
      code: lines(`int a = ${a};`, `int b = ${b};`, `int c = ${c};`, ...ops.map((o) => `cout << ${o.text} << endl;`)),
      expected: ops.map((o) => String(o.v)).join('\n'),
      explanation: `${a} / ${b} = ${Math.trunc(a / b)} (decimalerna kastas), ${a} % ${b} = ${a % b} (resten). * och / räknas före + och -.`,
    } satisfies PredictExercise;
  },
};

// ---------- Operatorer: skriv en beräkning ----------
export const genDamageCalc: Generator = {
  id: 'gen-damage-calc',
  topic: 'operatorer',
  label: 'Skriv en beräkning med inmatning',
  make(seed) {
    const r = rng(seed);
    if (r.chance(0.5)) {
      const hp = r.int(10, 30) * 10;
      const tests = distinct(r, 3, 2, 9).map((atk) => {
        const hits = r.int(1, Math.max(1, Math.floor(hp / atk / 2)));
        const dmg = atk * hits;
        return { stdin: `${atk} ${hits}`, expected: `Skada: ${dmg}\nKvar: ${hp - dmg}` };
      });
      return {
        ...base(this.id, seed, 'operatorer', 2, 'Total skada', 'Läsa in tal och räkna med dem.'),
        kind: 'write',
        prompt: `Fienden har ${hp} HP. Läs in hjältens attack och antal träffar. Skriv \`Skada: X\` (attack gånger träffar) och \`Kvar: Y\` (fiendens HP minus skadan).`,
        starter: lines('#include <iostream>', 'using namespace std;', '', 'int main() {', ind(1, `int enemyHp = ${hp};`), '', ind(1, 'return 0;'), '}'),
        stdinHint: 'attack och träffar, t.ex. 5 3',
        tests,
        requires: [REQ.cin],
        solution: lines(
          '#include <iostream>',
          'using namespace std;',
          '',
          'int main() {',
          ind(1, `int enemyHp = ${hp};`),
          ind(1, 'int attack;'),
          ind(1, 'int hits;'),
          ind(1, 'cin >> attack >> hits;'),
          ind(1, 'int damage = attack * hits;'),
          ind(1, 'cout << "Skada: " << damage << endl;'),
          ind(1, 'cout << "Kvar: " << enemyHp - damage << endl;'),
          ind(1, 'return 0;'),
          '}',
        ),
        hints: ['cin >> attack >> hits; läser två tal.', 'Spara skadan i en egen variabel.', 'Kvar = enemyHp - damage.'],
      } satisfies WriteExercise;
    }
    const players = r.int(2, 5);
    const tests = distinct(r, 3, 10, 99).map((gold) => ({
      stdin: String(gold),
      expected: `Var och en får: ${Math.trunc(gold / players)}\nKvar i kistan: ${gold % players}`,
    }));
    return {
      ...base(this.id, seed, 'operatorer', 2, 'Dela skatten', 'Använda / och % för att dela upp heltal.'),
      kind: 'write',
      prompt: `${players} spelare delar på en skatt. Läs in antal guldmynt. Skriv \`Var och en får: X\` och \`Kvar i kistan: Y\` (det som inte går att dela jämnt).`,
      starter: lines('#include <iostream>', 'using namespace std;', '', 'int main() {', ind(1, `int players = ${players};`), '', ind(1, 'return 0;'), '}'),
      stdinHint: 'antal guldmynt, t.ex. 23',
      tests,
      requires: [REQ.cin, REQ.modulo],
      solution: lines(
        '#include <iostream>',
        'using namespace std;',
        '',
        'int main() {',
        ind(1, `int players = ${players};`),
        ind(1, 'int gold;'),
        ind(1, 'cin >> gold;'),
        ind(1, 'cout << "Var och en får: " << gold / players << endl;'),
        ind(1, 'cout << "Kvar i kistan: " << gold % players << endl;'),
        ind(1, 'return 0;'),
        '}',
      ),
      hints: ['gold / players ger hur många var och en får (heltal).', 'gold % players ger resten.'],
    } satisfies WriteExercise;
  },
};

// ---------- Jämförelser ----------
export const genCompare: Generator = {
  id: 'gen-compare',
  topic: 'jamforelse',
  label: 'Jämförelser som ger 1 eller 0',
  make(seed) {
    const r = rng(seed);
    const a = r.int(1, 20);
    const b = r.chance(0.35) ? a : r.int(1, 20);
    const all = [
      { t: 'a < b', v: a < b },
      { t: 'a > b', v: a > b },
      { t: 'a <= b', v: a <= b },
      { t: 'a >= b', v: a >= b },
      { t: 'a == b', v: a === b },
      { t: 'a != b', v: a !== b },
    ];
    const ops = r.shuffle(all).slice(0, 4);
    return {
      ...base(this.id, seed, 'jamforelse', 1, 'Sant eller falskt?', 'Förstå att en jämförelse blir 1 (sant) eller 0 (falskt).'),
      kind: 'predict',
      prompt: 'Vad skrivs ut? En jämförelse skrivs ut som 1 (sant) eller 0 (falskt).',
      code: lines(`int a = ${a};`, `int b = ${b};`, ...ops.map((o) => `cout << (${o.t}) << endl;`)),
      expected: ops.map((o) => (o.v ? '1' : '0')).join('\n'),
      explanation: a === b ? 'a och b är lika, så <= och >= är sanna men < och > falska.' : `a är ${a < b ? 'mindre' : 'större'} än b.`,
    } satisfies PredictExercise;
  },
};

// ---------- if / else if / else ----------
export const genIfChain: Generator = {
  id: 'gen-if-chain',
  topic: 'ifelse',
  label: 'Vilken gren körs i en else if-kedja?',
  make(seed) {
    const r = rng(seed);
    const t1 = r.int(6, 9) * 10;
    const t2 = r.int(2, 4) * 10;
    // Ofta exakt på en gräns, eftersom det är där misstagen sker.
    const hp = r.pick([t1, t2, t1 - 1, t2 - 1, 0, r.int(1, 100), r.int(1, 100)]);
    const wrongOrder = r.chance(0.3);
    let code: string;
    let out: string;
    if (!wrongOrder) {
      code = lines(
        `int hp = ${hp};`,
        `if (hp >= ${t1}) {`,
        ind(1, 'cout << "Full styrka" << endl;'),
        `} else if (hp >= ${t2}) {`,
        ind(1, 'cout << "Skadad" << endl;'),
        '} else if (hp > 0) {',
        ind(1, 'cout << "Kritisk" << endl;'),
        '} else {',
        ind(1, 'cout << "Besegrad" << endl;'),
        '}',
        'cout << "Klar" << endl;',
      );
      out = hp >= t1 ? 'Full styrka' : hp >= t2 ? 'Skadad' : hp > 0 ? 'Kritisk' : 'Besegrad';
    } else {
      code = lines(
        `int hp = ${hp};`,
        'if (hp > 0) {',
        ind(1, 'cout << "Lever" << endl;'),
        `} else if (hp >= ${t1}) {`,
        ind(1, 'cout << "Full styrka" << endl;'),
        '} else {',
        ind(1, 'cout << "Besegrad" << endl;'),
        '}',
        'cout << "Klar" << endl;',
      );
      out = hp > 0 ? 'Lever' : hp >= t1 ? 'Full styrka' : 'Besegrad';
    }
    return {
      ...base(this.id, seed, 'ifelse', 2, 'Vilken gren körs?', 'Förstå att bara den första sanna grenen körs.'),
      kind: 'predict',
      prompt: 'Vad skrivs ut?',
      code,
      expected: `${out}\nKlar`,
      explanation: wrongOrder
        ? 'Villkoren prövas uppifrån. hp > 0 fångar alla positiva värden, så grenen "Full styrka" kan aldrig nås – ordningen är fel.'
        : `Villkoren prövas uppifrån och den första sanna grenen körs. Med hp = ${hp}: ${out}. Observera att >= inkluderar gränsvärdet.`,
    } satisfies PredictExercise;
  },
};

// ---------- Separata if kontra else if ----------
export const genIfSeparate: Generator = {
  id: 'gen-if-separate',
  topic: 'ifelse',
  label: 'Separata if eller else if?',
  make(seed) {
    const r = rng(seed);
    const [t1, t2, t3] = distinct(r, 3, 10, 90).sort((x, y) => y - x);
    const gold = r.pick([t1, t2, t3, r.int(0, 100), r.int(0, 100)]);
    const chained = r.chance(0.5);
    const kw = chained ? '} else if' : '}\nif';
    const code = lines(
      `int gold = ${gold};`,
      `if (gold >= ${t1}) {`,
      ind(1, 'cout << "Rustning" << endl;'),
      `${kw} (gold >= ${t2}) {`,
      ind(1, 'cout << "Svärd" << endl;'),
      `${kw} (gold >= ${t3}) {`,
      ind(1, 'cout << "Dryck" << endl;'),
      '}',
      'cout << "Butiken stänger" << endl;',
    );
    const bought: string[] = [];
    if (chained) {
      if (gold >= t1) bought.push('Rustning');
      else if (gold >= t2) bought.push('Svärd');
      else if (gold >= t3) bought.push('Dryck');
    } else {
      if (gold >= t1) bought.push('Rustning');
      if (gold >= t2) bought.push('Svärd');
      if (gold >= t3) bought.push('Dryck');
    }
    bought.push('Butiken stänger');
    return {
      ...base(this.id, seed, 'ifelse', 3, chained ? 'else if-kedja' : 'Tre separata if', 'Se skillnaden mellan separata if och en else if-kedja.'),
      kind: 'predict',
      prompt: 'Vad skrivs ut? Läs noga om det står `else if` eller bara `if`.',
      code,
      expected: bought.join('\n'),
      explanation: chained
        ? 'I en else if-kedja körs högst en gren: den första som är sann.'
        : 'Separata if prövas alla, var för sig. Flera kan alltså köras.',
    } satisfies PredictExercise;
  },
};

// ---------- Logiska operatorer: sant eller falskt ----------
export const genLogicEval: Generator = {
  id: 'gen-logic-eval',
  topic: 'logik',
  label: 'Värdera && || !',
  make(seed) {
    const r = rng(seed);
    const hp = r.int(0, 100);
    const gold = r.int(0, 50);
    const hasKey = r.chance(0.5);
    const X = r.pick([0, 25, 50, hp]);
    const Y = r.pick([10, 20, gold, gold + 1]);
    const A = { t: `hp > ${X}`, v: hp > X };
    const B = { t: `gold >= ${Y}`, v: gold >= Y };
    const C = { t: 'hasKey', v: hasKey };
    const tpl = r.pick([
      { t: `${A.t} && ${B.t}`, v: A.v && B.v },
      { t: `${A.t} || ${B.t}`, v: A.v || B.v },
      { t: `!(${A.t}) && ${C.t}`, v: !A.v && C.v },
      { t: `${A.t} && ${B.t} || ${C.t}`, v: (A.v && B.v) || C.v },
      { t: `${A.t} && (${B.t} || ${C.t})`, v: A.v && (B.v || C.v) },
      { t: `!${C.t} || ${B.t}`, v: !C.v || B.v },
      { t: `${C.t} && !(${B.t})`, v: C.v && !B.v },
    ]);
    const b = (v: boolean) => (v ? 'true' : 'false');
    return {
      ...base(this.id, seed, 'logik', 2, 'Sant eller falskt?', 'Värdera uttryck med &&, || och !.'),
      kind: 'mcq',
      prompt: 'Är villkoret sant eller falskt?',
      code: lines(`int hp = ${hp};`, `int gold = ${gold};`, `bool hasKey = ${b(hasKey)};`, '', `if (${tpl.t}) { ... }`),
      options: ['Sant (true)', 'Falskt (false)'],
      correct: [tpl.v ? 0 : 1],
      explanation: `Delarna: ${A.t} är ${b(A.v)}, ${B.t} är ${b(B.v)}, hasKey är ${b(C.v)}. && kräver att båda är sanna, || att minst en är sann, ! vänder värdet. && räknas före ||. Hela villkoret blir ${b(tpl.v)}.`,
    } satisfies McqExercise;
  },
};

// ---------- Logiska operatorer i if-satser ----------
export const genLogicPredict: Generator = {
  id: 'gen-logic-predict',
  topic: 'logik',
  label: 'Förutse if-satser med && och ||',
  make(seed) {
    const r = rng(seed);
    const hp = r.int(0, 60);
    const gold = r.int(0, 40);
    const hasKey = r.chance(0.5);
    const price = r.pick([gold, gold + 1, r.int(5, 35)]);
    const low = r.pick([hp, hp + 1, 20]);
    const code = lines(
      `int hp = ${hp};`,
      `int gold = ${gold};`,
      `bool hasKey = ${hasKey};`,
      `if (hasKey && gold >= ${price}) {`,
      ind(1, 'cout << "Porten öppnas" << endl;'),
      `} else if (!hasKey || hp < ${low}) {`,
      ind(1, 'cout << "Vänd tillbaka" << endl;'),
      '} else {',
      ind(1, 'cout << "Samla mer guld" << endl;'),
      '}',
      `if (hp == 0 || gold == 0) {`,
      ind(1, 'cout << "Varning!" << endl;'),
      '}',
    );
    const out: string[] = [];
    if (hasKey && gold >= price) out.push('Porten öppnas');
    else if (!hasKey || hp < low) out.push('Vänd tillbaka');
    else out.push('Samla mer guld');
    if (hp === 0 || gold === 0) out.push('Varning!');
    return {
      ...base(this.id, seed, 'logik', 3, 'Porten', 'Följa villkor med &&, || och ! i en if-kedja.'),
      kind: 'predict',
      prompt: 'Vad skrivs ut?',
      code,
      expected: out.join('\n'),
      explanation: `hasKey är ${hasKey}, gold >= ${price} är ${gold >= price}, hp < ${low} är ${hp < low}. Den andra if-satsen är separat och prövas alltid.`,
    } satisfies PredictExercise;
  },
};
