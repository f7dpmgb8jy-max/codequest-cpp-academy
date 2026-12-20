// Generatorer för char, loopar, break, kombinerade program, funktioner och arrayer.
import { rng } from '../../lib/random';
import type { McqExercise, PredictExercise, WriteExercise } from '../types';
import { REQ } from '../helpers';
import { base, distinct, ind, lines, numberOptions, ENEMIES, ITEMS, type Generator } from './util';

// ---------- char-meny ----------
export const genCharMenu: Generator = {
  id: 'gen-char-menu',
  topic: 'char',
  label: 'char-meny med inmatning',
  make(seed) {
    const r = rng(seed);
    const [k1, k2] = r.shuffle(['a', 'f', 'd', 'k', 's', 'm']).slice(0, 2);
    const upper1 = r.chance(0.5);
    const upper2 = r.chance(0.5);
    const input = r.pick([k1, k2, k1.toUpperCase(), k2.toUpperCase(), 'x']);
    const cond1 = upper1 ? `choice == '${k1}' || choice == '${k1.toUpperCase()}'` : `choice == '${k1}'`;
    const cond2 = upper2 ? `choice == '${k2}' || choice == '${k2.toUpperCase()}'` : `choice == '${k2}'`;
    const code = lines(
      'char choice;',
      'cin >> choice;',
      `if (${cond1}) {`,
      ind(1, 'cout << "Attack!" << endl;'),
      `} else if (${cond2}) {`,
      ind(1, 'cout << "Försvar" << endl;'),
      '} else {',
      ind(1, 'cout << "Ogiltigt val: " << choice << endl;'),
      '}',
    );
    const m1 = input === k1 || (upper1 && input === k1.toUpperCase());
    const m2 = input === k2 || (upper2 && input === k2.toUpperCase());
    const out = m1 ? 'Attack!' : m2 ? 'Försvar' : `Ogiltigt val: ${input}`;
    return {
      ...base(this.id, seed, 'char', 2, 'Menyval', 'Förstå att char jämförs exakt, även stora och små bokstäver.'),
      kind: 'predict',
      prompt: `Spelaren skriver \`${input}\`. Vad skrivs ut?`,
      code,
      stdin: input,
      expected: out,
      explanation: "'a' och 'A' är olika tecken. En jämförelse med == matchar bara exakt samma tecken.",
    } satisfies PredictExercise;
  },
};

// ---------- while: räkna ----------
export const genWhileCount: Generator = {
  id: 'gen-while-count',
  topic: 'while',
  label: 'Förutse en while-loop',
  make(seed) {
    const r = rng(seed);
    const variant = r.int(0, 2);
    if (variant === 0) {
      const start = r.int(0, 5);
      const step = r.int(1, 4);
      const end = start + step * r.int(2, 5) + r.int(0, step - 1);
      const op = r.pick(['<', '<=']);
      const vals: number[] = [];
      for (let i = start; op === '<' ? i < end : i <= end; i += step) vals.push(i);
      return {
        ...base(this.id, seed, 'while', 2, 'Räkna uppåt', 'Följa en while-loop varv för varv.'),
        kind: 'predict',
        prompt: 'Vad skrivs ut?',
        code: lines(`int i = ${start};`, `while (i ${op} ${end}) {`, ind(1, 'cout << i << " ";'), ind(1, `i += ${step};`), '}', 'cout << endl << "Slut: " << i << endl;'),
        expected: `${vals.join(' ')}\nSlut: ${vals[vals.length - 1] + step}`,
        explanation: `Loopen fortsätter så länge i ${op} ${end}. Efter sista varvet har i redan ökats en gång till, därför blir slutvärdet ${vals[vals.length - 1] + step}.`,
      } satisfies PredictExercise;
    }
    if (variant === 1) {
      const start = r.int(5, 15);
      const step = r.int(2, 4);
      const vals: number[] = [];
      for (let i = start; i > 0; i -= step) vals.push(i);
      return {
        ...base(this.id, seed, 'while', 2, 'Nedräkning', 'Följa en nedräknande while-loop.'),
        kind: 'predict',
        prompt: 'Vad skrivs ut?',
        code: lines(`int arrows = ${start};`, 'while (arrows > 0) {', ind(1, 'cout << arrows << " ";'), ind(1, `arrows -= ${step};`), '}', 'cout << endl << "Pilar kvar: " << arrows << endl;'),
        expected: `${vals.join(' ')}\nPilar kvar: ${vals[vals.length - 1] - step}`,
        explanation: 'Villkoret kontrolleras före varje varv. När arrows inte längre är större än 0 slutar loopen, och värdet kan då ha hunnit bli negativt.',
      } satisfies PredictExercise;
    }
    const startGold = r.int(1, 5);
    const limit = r.int(20, 120);
    let g = startGold;
    let days = 0;
    while (g < limit) {
      g *= 2;
      days++;
    }
    return {
      ...base(this.id, seed, 'while', 3, 'Fördubbla guldet', 'Följa en while-loop där antalet varv inte syns direkt.'),
      kind: 'predict',
      prompt: 'Vad skrivs ut?',
      code: lines(`int gold = ${startGold};`, 'int days = 0;', `while (gold < ${limit}) {`, ind(1, 'gold *= 2;'), ind(1, 'days++;'), '}', 'cout << days << " " << gold << endl;'),
      expected: `${days} ${g}`,
      explanation: 'Skriv upp gold och days efter varje varv tills villkoret blir falskt.',
    } satisfies PredictExercise;
  },
};

// ---------- while: strid ----------
export const genWhileBattle: Generator = {
  id: 'gen-while-battle',
  topic: 'while',
  label: 'Stridsloop med två villkor',
  make(seed) {
    const r = rng(seed);
    const enemy = r.pick(ENEMIES);
    let hp = r.int(20, 50);
    let ehp = r.int(15, 45);
    const atk = r.int(6, 14);
    const dmg = r.int(5, 12);
    const guarded = r.chance(0.6);
    const code = lines(
      `int hp = ${hp};`,
      `int enemyHp = ${ehp};`,
      'int rounds = 0;',
      'while (hp > 0 && enemyHp > 0) {',
      ind(1, `enemyHp -= ${atk};`),
      guarded ? ind(1, 'if (enemyHp > 0) {') : false,
      ind(guarded ? 2 : 1, `hp -= ${dmg};`),
      guarded ? ind(1, '}') : false,
      ind(1, 'rounds++;'),
      '}',
      'cout << "Rundor: " << rounds << endl;',
      'if (hp > 0) {',
      ind(1, `cout << "${enemy} besegrad, HP kvar: " << hp << endl;`),
      '} else {',
      ind(1, 'cout << "Hjälten föll" << endl;'),
      '}',
    );
    let rounds = 0;
    while (hp > 0 && ehp > 0) {
      ehp -= atk;
      if (!guarded || ehp > 0) hp -= dmg;
      rounds++;
    }
    return {
      ...base(this.id, seed, 'while', 3, `Strid mot ${enemy}`, 'Följa en stridsloop som slutar när någon faller.'),
      kind: 'predict',
      prompt: 'Vad skrivs ut? Skriv gärna upp hp och enemyHp efter varje varv.',
      code,
      expected: `Rundor: ${rounds}\n${hp > 0 ? `${enemy} besegrad, HP kvar: ${hp}` : 'Hjälten föll'}`,
      explanation: guarded
        ? 'Fienden slår bara tillbaka om den fortfarande lever. Loopen slutar när någon av dem har 0 eller mindre.'
        : 'Här slår fienden även i varvet då den besegras, eftersom det inte finns någon kontroll. && betyder att båda måste leva för att striden ska fortsätta.',
    } satisfies PredictExercise;
  },
};

// ---------- while: antal varv ----------
export const genWhileIterations: Generator = {
  id: 'gen-while-iterations',
  topic: 'while',
  label: 'Hur många varv kör loopen?',
  make(seed) {
    const r = rng(seed);
    const start = r.int(0, 3);
    const step = r.int(1, 3);
    const end = r.int(5, 15);
    const op = r.pick(['<', '<=', '!=']);
    let count = 0;
    let infinite = false;
    for (let i = start; ; i += step) {
      const ok = op === '<' ? i < end : op === '<=' ? i <= end : i !== end;
      if (!ok) break;
      count++;
      if (count > 1000) {
        infinite = true;
        break;
      }
    }
    const code = lines(`int i = ${start};`, 'int count = 0;', `while (i ${op} ${end}) {`, ind(1, 'count++;'), ind(1, `i += ${step};`), '}');
    if (infinite) {
      return {
        ...base(this.id, seed, 'while', 3, 'Hur många varv?', 'Upptäcka en oändlig loop.'),
        kind: 'mcq',
        prompt: 'Hur många gånger körs loopen?',
        code,
        options: [String(Math.floor((end - start) / step)), String(Math.floor((end - start) / step) + 1), 'Den slutar aldrig', '0'],
        correct: [2],
        explanation: `i hoppar förbi ${end} utan att någonsin bli exakt ${end}, så villkoret i != ${end} är alltid sant. Använd < i stället för !=.`,
      } satisfies McqExercise;
    }
    const opts = numberOptions(count, [count + 1, count - 1, Math.floor((end - start) / step)]);
    return {
      ...base(this.id, seed, 'while', 2, 'Hur många varv?', 'Räkna loopvarv och se skillnaden mellan < och <=.'),
      kind: 'mcq',
      prompt: 'Hur många gånger körs loopen (vilket värde har count efteråt)?',
      code,
      ...opts,
      explanation: `i får värdena ${Array.from({ length: count }, (_, k) => start + k * step).join(', ')} medan villkoret är sant, alltså ${count} varv.`,
    } satisfies McqExercise;
  },
};

// ---------- for: förutse ----------
export const genForPredict: Generator = {
  id: 'gen-for-predict',
  topic: 'for',
  label: 'Förutse en for-loop',
  make(seed) {
    const r = rng(seed);
    const v = r.int(0, 3);
    if (v === 0) {
      const a = r.int(0, 4);
      const s = r.int(1, 3);
      const b = a + s * r.int(2, 5);
      const vals: number[] = [];
      for (let i = a; i <= b; i += s) vals.push(i);
      return {
        ...base(this.id, seed, 'for', 1, 'Räkna med for', 'Läsa start, villkor och ökning i en for-loop.'),
        kind: 'predict',
        prompt: 'Vad skrivs ut?',
        code: lines(`for (int i = ${a}; i <= ${b}; i += ${s}) {`, ind(1, 'cout << i << " ";'), '}', 'cout << endl;'),
        expected: vals.join(' '),
        explanation: `Start ${a}, så länge i <= ${b}, öka med ${s} efter varje varv.`,
      } satisfies PredictExercise;
    }
    if (v === 1) {
      const a = r.int(4, 9);
      const b = r.int(0, 2);
      const vals: number[] = [];
      for (let i = a; i > b; i--) vals.push(i);
      return {
        ...base(this.id, seed, 'for', 2, 'Baklänges', 'Följa en for-loop som räknar nedåt.'),
        kind: 'predict',
        prompt: 'Vad skrivs ut?',
        code: lines(`for (int i = ${a}; i > ${b}; i--) {`, ind(1, 'cout << i << " ";'), '}', 'cout << endl << "Start!" << endl;'),
        expected: `${vals.join(' ')}\nStart!`,
        explanation: `i > ${b} betyder att ${b} själv inte skrivs ut.`,
      } satisfies PredictExercise;
    }
    if (v === 2) {
      const n = r.int(3, 6);
      const k = r.int(2, 10);
      let total = 0;
      for (let i = 1; i <= n; i++) total += i * k;
      return {
        ...base(this.id, seed, 'for', 2, 'Summera XP', 'Följa en ackumulator i en for-loop.'),
        kind: 'predict',
        prompt: 'Vad skrivs ut?',
        code: lines('int xp = 0;', `for (int level = 1; level <= ${n}; level++) {`, ind(1, `xp += level * ${k};`), '}', 'cout << "XP: " << xp << endl;'),
        expected: `XP: ${total}`,
        explanation: `xp ökar med ${Array.from({ length: n }, (_, i) => (i + 1) * k).join(' + ')} = ${total}.`,
      } satisfies PredictExercise;
    }
    const rows = r.int(2, 4);
    const cols = r.int(2, 5);
    const tri = r.chance(0.5);
    const out: string[] = [];
    for (let i = 0; i < rows; i++) out.push('#'.repeat(tri ? i + 1 : cols));
    return {
      ...base(this.id, seed, 'for', 3, 'Nästlad loop', 'Följa en loop inuti en loop.'),
      kind: 'predict',
      prompt: 'Vad skrivs ut?',
      code: lines(`for (int i = 0; i < ${rows}; i++) {`, ind(1, `for (int j = 0; j < ${tri ? 'i + 1' : cols}; j++) {`), ind(2, 'cout << "#";'), ind(1, '}'), ind(1, 'cout << endl;'), '}'),
      expected: out.join('\n'),
      explanation: tri ? 'Den inre loopen kör i + 1 varv, så raderna blir längre och längre.' : `Den inre loopen kör ${cols} varv för varje varv i den yttre.`,
    } satisfies PredictExercise;
  },
};

// ---------- for: skriv ----------
export const genForCount: Generator = {
  id: 'gen-for-count',
  topic: 'for',
  label: 'Skriv en for-loop',
  make(seed) {
    const r = rng(seed);
    const v = r.int(0, 2);
    const ns = distinct(r, 3, 1, 7);
    const head = ['#include <iostream>', 'using namespace std;', '', 'int main() {', ind(1, 'int n;'), ind(1, 'cin >> n;')];
    const starter = lines(...head, '', ind(1, 'return 0;'), '}');
    if (v === 0) {
      const word = r.pick(['Våg', 'Runda', 'Nivå', 'Dag']);
      return {
        ...base(this.id, seed, 'for', 2, `${word} 1 till N`, 'Skriva en for-loop som räknar uppåt.'),
        kind: 'write',
        prompt: `Läs in N. Skriv \`${word} 1\`, \`${word} 2\` … \`${word} N\` på var sin rad.`,
        starter,
        stdinHint: 't.ex. 3',
        tests: ns.map((n) => ({ stdin: String(n), expected: Array.from({ length: n }, (_, i) => `${word} ${i + 1}`).join('\n') })),
        requires: [REQ.for],
        solution: lines(...head, ind(1, 'for (int i = 1; i <= n; i++) {'), ind(2, `cout << "${word} " << i << endl;`), ind(1, '}'), ind(1, 'return 0;'), '}'),
        hints: ['for (int i = 1; i <= n; i++)', 'Skriv texten och i i loopen.'],
      } satisfies WriteExercise;
    }
    if (v === 1) {
      const word = r.pick(['Start!', 'Eld!', 'Anfall!']);
      return {
        ...base(this.id, seed, 'for', 2, 'Nedräkning', 'Skriva en for-loop som räknar nedåt.'),
        kind: 'write',
        prompt: `Läs in N. Räkna ned från N till 1 på samma rad med mellanslag, och skriv sedan \`${word}\` på en ny rad.`,
        starter,
        stdinHint: 't.ex. 3',
        tests: ns.map((n) => ({ stdin: String(n), expected: `${Array.from({ length: n }, (_, i) => n - i).join(' ')}\n${word}` })),
        requires: [REQ.for],
        solution: lines(...head, ind(1, 'for (int i = n; i >= 1; i--) {'), ind(2, 'cout << i << " ";'), ind(1, '}'), ind(1, `cout << endl << "${word}" << endl;`), ind(1, 'return 0;'), '}'),
        hints: ['Börja på n och minska med i--.', 'Villkoret ska vara i >= 1.'],
      } satisfies WriteExercise;
    }
    const k = r.int(5, 25);
    return {
      ...base(this.id, seed, 'for', 3, 'Total belöning', 'Summera i en for-loop.'),
      kind: 'write',
      prompt: `Uppdrag nummer i ger i × ${k} guld. Läs in N (antal klarade uppdrag) och skriv \`Totalt: X\` där X är summan för uppdrag 1 till N.`,
      starter,
      stdinHint: 't.ex. 3',
      tests: ns.map((n) => ({ stdin: String(n), expected: `Totalt: ${((n * (n + 1)) / 2) * k}` })),
      requires: [REQ.for],
      solution: lines(...head, ind(1, 'int total = 0;'), ind(1, 'for (int i = 1; i <= n; i++) {'), ind(2, `total += i * ${k};`), ind(1, '}'), ind(1, 'cout << "Totalt: " << total << endl;'), ind(1, 'return 0;'), '}'),
      hints: ['Skapa int total = 0; före loopen.', `Lägg till i * ${k} i varje varv.`, 'Skriv ut efter loopen.'],
    } satisfies WriteExercise;
  },
};

// ---------- break och continue ----------
export const genBreakPredict: Generator = {
  id: 'gen-break-predict',
  topic: 'break',
  label: 'Förutse break och continue',
  make(seed) {
    const r = rng(seed);
    const v = r.int(0, 2);
    if (v === 0) {
      const n = r.int(6, 10);
      const stop = r.int(2, n);
      const vals: number[] = [];
      for (let i = 1; i <= n; i++) {
        if (i === stop) break;
        vals.push(i);
      }
      return {
        ...base(this.id, seed, 'break', 2, 'Avbryt loopen', 'Förstå att break avslutar loopen direkt.'),
        kind: 'predict',
        prompt: 'Vad skrivs ut?',
        code: lines(`for (int i = 1; i <= ${n}; i++) {`, ind(1, `if (i == ${stop}) {`), ind(2, 'break;'), ind(1, '}'), ind(1, 'cout << i << " ";'), '}', 'cout << endl << "Klar" << endl;'),
        expected: `${vals.join(' ')}\nKlar`,
        explanation: `När i blir ${stop} körs break innan utskriften, så ${stop} skrivs aldrig ut. Koden efter loopen körs som vanligt.`,
      } satisfies PredictExercise;
    }
    if (v === 1) {
      const n = r.int(6, 10);
      const m = r.int(2, 4);
      const vals: number[] = [];
      for (let i = 1; i <= n; i++) {
        if (i % m === 0) continue;
        vals.push(i);
      }
      return {
        ...base(this.id, seed, 'break', 3, 'Hoppa över', 'Skilja på continue och break.'),
        kind: 'predict',
        prompt: 'Vad skrivs ut?',
        code: lines(`for (int i = 1; i <= ${n}; i++) {`, ind(1, `if (i % ${m} == 0) {`), ind(2, 'continue;'), ind(1, '}'), ind(1, 'cout << i << " ";'), '}', 'cout << endl;'),
        expected: vals.join(' '),
        explanation: `continue hoppar till nästa varv. Talen som är delbara med ${m} hoppas över, men loopen fortsätter till ${n}.`,
      } satisfies PredictExercise;
    }
    const goal = r.int(30, 90);
    const per = r.int(7, 20);
    let gold = 0;
    let trips = 0;
    for (;;) {
      gold += per;
      trips++;
      if (gold >= goal) break;
    }
    return {
      ...base(this.id, seed, 'break', 3, 'Samla tills målet nås', 'Följa en while (true)-loop med break.'),
      kind: 'predict',
      prompt: 'Vad skrivs ut?',
      code: lines('int gold = 0;', 'int trips = 0;', 'while (true) {', ind(1, `gold += ${per};`), ind(1, 'trips++;'), ind(1, `if (gold >= ${goal}) {`), ind(2, 'break;'), ind(1, '}'), '}', 'cout << trips << " resor, " << gold << " guld" << endl;'),
      expected: `${trips} resor, ${gold} guld`,
      explanation: 'while (true) körs tills break nås. Kontrollen sker efter att guldet lagts till.',
    } satisfies PredictExercise;
  },
};

// ---------- Kombinera: butik ----------
export const genShopWrite: Generator = {
  id: 'gen-shop-write',
  topic: 'kombinera',
  label: 'Skriv en butik (if, cin, beräkning)',
  make(seed) {
    const r = rng(seed);
    const names = r.shuffle(ITEMS).slice(0, 3);
    const prices = distinct(r, 3, 5, 60);
    const menu = names.map((n, i) => `${i + 1}. ${n} (${prices[i]} guld)`);
    const cases: { gold: number; choice: number }[] = [
      { gold: prices[0] + r.int(0, 20), choice: 1 },
      { gold: Math.max(0, prices[1] - r.int(1, 5)), choice: 2 },
      { gold: prices[2], choice: 3 },
      { gold: r.int(0, 80), choice: r.pick([0, 4, 7]) },
    ];
    const expect = (g: number, c: number) => {
      if (c < 1 || c > 3) return 'Ogiltigt val';
      const p = prices[c - 1];
      return g >= p ? `Köpt: ${names[c - 1]}. Guld kvar: ${g - p}` : `För lite guld. Du behöver ${p - g} till.`;
    };
    const solution = lines(
      '#include <iostream>',
      '#include <string>',
      'using namespace std;',
      '',
      'int main() {',
      ind(1, 'int gold;'),
      ind(1, 'int choice;'),
      ind(1, 'cin >> gold >> choice;'),
      ind(1, 'int price = 0;'),
      ind(1, 'string item;'),
      ind(1, 'if (choice == 1) {'),
      ind(2, `price = ${prices[0]};`),
      ind(2, `item = "${names[0]}";`),
      ind(1, '} else if (choice == 2) {'),
      ind(2, `price = ${prices[1]};`),
      ind(2, `item = "${names[1]}";`),
      ind(1, '} else if (choice == 3) {'),
      ind(2, `price = ${prices[2]};`),
      ind(2, `item = "${names[2]}";`),
      ind(1, '} else {'),
      ind(2, 'cout << "Ogiltigt val" << endl;'),
      ind(2, 'return 0;'),
      ind(1, '}'),
      ind(1, 'if (gold >= price) {'),
      ind(2, 'cout << "Köpt: " << item << ". Guld kvar: " << gold - price << endl;'),
      ind(1, '} else {'),
      ind(2, 'cout << "För lite guld. Du behöver " << price - gold << " till." << endl;'),
      ind(1, '}'),
      ind(1, 'return 0;'),
      '}',
    );
    return {
      ...base(this.id, seed, 'kombinera', 3, 'Byns butik', 'Kombinera inmatning, if/else och beräkningar.'),
      kind: 'write',
      prompt: `Butiken säljer:\n\n${menu.map((m) => `- ${m}`).join('\n')}\n\nLäs in spelarens guld och ett val (1–3). Skriv \`Köpt: NAMN. Guld kvar: X\` om spelaren har råd, annars \`För lite guld. Du behöver Y till.\` Ett val utanför 1–3 ger \`Ogiltigt val\`.`,
      starter: lines('#include <iostream>', '#include <string>', 'using namespace std;', '', 'int main() {', ind(1, 'int gold;'), ind(1, 'int choice;'), ind(1, 'cin >> gold >> choice;'), '', ind(1, 'return 0;'), '}'),
      stdinHint: 'guld och val, t.ex. 50 2',
      tests: cases.map((c) => ({ stdin: `${c.gold} ${c.choice}`, expected: expect(c.gold, c.choice) })),
      requires: [REQ.if, REQ.elseIf],
      solution,
      hints: [
        'Ta reda på pris och namn först, beroende på valet.',
        'Hantera ogiltigt val i else-grenen.',
        'Jämför sedan gold >= price.',
        'Saknat guld = price - gold.',
      ],
    } satisfies WriteExercise;
  },
};

// ---------- Funktioner ----------
export const genFuncPredict: Generator = {
  id: 'gen-func-predict',
  topic: 'funktioner',
  label: 'Förutse funktionsanrop',
  make(seed) {
    const r = rng(seed);
    const v = r.int(0, 2);
    const inc = ['#include <iostream>', 'using namespace std;', ''];
    if (v === 0) {
      const a = r.int(2, 4);
      const b = r.int(1, 9);
      const p = r.int(1, 10);
      const q = r.int(1, 5);
      const f = (x: number) => x * a + b;
      return {
        ...base(this.id, seed, 'funktioner', 2, 'Returvärden', 'Följa returvärden, även när en funktion anropas inuti en annan.'),
        kind: 'predict',
        prompt: 'Vad skrivs ut?',
        code: lines(...inc, 'int calcDamage(int power) {', ind(1, `return power * ${a} + ${b};`), '}', '', 'int main() {', ind(1, `cout << calcDamage(${p}) << endl;`), ind(1, `cout << calcDamage(calcDamage(${q})) << endl;`), ind(1, 'return 0;'), '}'),
        expected: `${f(p)}\n${f(f(q))}`,
        explanation: `calcDamage(${q}) = ${f(q)}, och det värdet skickas in igen: calcDamage(${f(q)}) = ${f(f(q))}.`,
      } satisfies PredictExercise;
    }
    if (v === 1) {
      const hp = r.int(10, 60);
      const amt = r.int(5, 30);
      const ref = r.chance(0.5);
      return {
        ...base(this.id, seed, 'funktioner', 3, ref ? 'Referensparameter' : 'Kopia eller original?', 'Förstå skillnaden mellan värdeparameter och referens.'),
        kind: 'predict',
        prompt: 'Vad skrivs ut?',
        code: lines(...inc, `void heal(int${ref ? '&' : ''} hp, int amount) {`, ind(1, 'hp += amount;'), ind(1, 'cout << "I funktionen: " << hp << endl;'), '}', '', 'int main() {', ind(1, `int hp = ${hp};`), ind(1, `heal(hp, ${amt});`), ind(1, 'cout << "I main: " << hp << endl;'), ind(1, 'return 0;'), '}'),
        expected: `I funktionen: ${hp + amt}\nI main: ${ref ? hp + amt : hp}`,
        explanation: ref ? 'int& hp är en referens: funktionen ändrar originalet i main.' : 'int hp är en kopia: ändringen i funktionen påverkar inte variabeln i main.',
      } satisfies PredictExercise;
    }
    const lo = 0;
    const hi = r.int(50, 100);
    const vals = [r.int(-20, -1), r.int(1, hi - 1), r.int(hi + 1, hi + 50)];
    const clamp = (x: number) => (x < lo ? lo : x > hi ? hi : x);
    const order = r.shuffle(vals);
    return {
      ...base(this.id, seed, 'funktioner', 2, 'Begränsa värden', 'Följa en funktion med flera return.'),
      kind: 'predict',
      prompt: 'Vad skrivs ut?',
      code: lines(...inc, 'int clampHp(int hp, int maxHp) {', ind(1, 'if (hp < 0) {'), ind(2, 'return 0;'), ind(1, '}'), ind(1, 'if (hp > maxHp) {'), ind(2, 'return maxHp;'), ind(1, '}'), ind(1, 'return hp;'), '}', '', 'int main() {', ...order.map((x) => ind(1, `cout << clampHp(${x}, ${hi}) << endl;`)), ind(1, 'return 0;'), '}'),
      expected: order.map((x) => String(clamp(x))).join('\n'),
      explanation: 'return avslutar funktionen direkt. Resten av funktionen körs inte.',
    } satisfies PredictExercise;
  },
};

// ---------- Arrayer ----------
export const genArrayIndex: Generator = {
  id: 'gen-array-index',
  topic: 'arrays',
  label: 'Index och loopar i arrayer',
  make(seed) {
    const r = rng(seed);
    const arr = Array.from({ length: 5 }, () => r.int(1, 40));
    const i = r.int(0, 4);
    const from = r.int(0, 2);
    const to = r.int(from + 1, 5);
    const j = r.int(0, 4);
    const after = [...arr];
    after[j] *= 2;
    let sum = 0;
    for (let k = from; k < to; k++) sum += after[k];
    return {
      ...base(this.id, seed, 'arrays', 2, 'Lootlistan', 'Använda index som börjar på 0 och loopa över en del av en array.'),
      kind: 'predict',
      prompt: 'Vad skrivs ut?',
      code: lines(`int loot[5] = {${arr.join(', ')}};`, `cout << loot[${i}] << endl;`, `loot[${j}] = loot[${j}] * 2;`, 'int sum = 0;', `for (int k = ${from}; k < ${to}; k++) {`, ind(1, 'sum += loot[k];'), '}', 'cout << sum << endl;'),
      expected: `${arr[i]}\n${sum}`,
      explanation: `Index börjar på 0, så loot[${i}] är det ${i + 1}:a värdet. Loopen summerar index ${from} till ${to - 1} efter att loot[${j}] har fördubblats.`,
    } satisfies PredictExercise;
  },
};
