// Generatorer för de prioriterade ämnena: char, continue/break, nästlade loopar,
// egna while- och for-program och inmatningsloopar. Varje frö ger nya värden.
import { rng } from '../../lib/random';
import type { PredictExercise, WriteExercise } from '../types';
import { REQ } from '../helpers';
import { base, ind, lines, ENEMIES, type Generator } from './util';

// ---------- char: vilken sorts tecken? ----------
export const genCharClass: Generator = {
  id: 'gen-char-class',
  topic: 'char',
  label: 'Tecken i intervall (siffra, liten, stor)',
  make(seed) {
    const r = rng(seed);
    const input = r.pick(['7', '0', '9', 'g', 'a', 'z', 'Q', 'A', 'Z', '#', '?', '+']);
    const digitFirst = r.chance(0.5);
    const isDigit = input >= '0' && input <= '9';
    const isLower = input >= 'a' && input <= 'z';
    const isUpper = input >= 'A' && input <= 'Z';
    const branches = digitFirst
      ? [`if (c >= '0' && c <= '9') {`, 'Siffra', `} else if (c >= 'a' && c <= 'z') {`, 'Liten bokstav', `} else if (c >= 'A' && c <= 'Z') {`, 'Stor bokstav']
      : [`if (c >= 'a' && c <= 'z') {`, 'Liten bokstav', `} else if (c >= 'A' && c <= 'Z') {`, 'Stor bokstav', `} else if (c >= '0' && c <= '9') {`, 'Siffra'];
    const code = lines(
      'char c;',
      'cin >> c;',
      branches[0],
      ind(1, `cout << "${branches[1]}" << endl;`),
      branches[2],
      ind(1, `cout << "${branches[3]}" << endl;`),
      branches[4],
      ind(1, `cout << "${branches[5]}" << endl;`),
      '} else {',
      ind(1, 'cout << "Annat tecken: " << c << endl;'),
      '}',
    );
    const out = isDigit ? 'Siffra' : isLower ? 'Liten bokstav' : isUpper ? 'Stor bokstav' : `Annat tecken: ${input}`;
    return {
      ...base(this.id, seed, 'char', 2, 'Vilket tecken?', 'Jämföra char med intervall och förstå att siffror och bokstäver ligger i ordning.'),
      kind: 'predict',
      prompt: `Spelaren skriver \`${input}\`. Vad skrivs ut?`,
      code,
      stdin: input,
      expected: out,
      explanation: "Tecknen '0'–'9', 'a'–'z' och 'A'–'Z' ligger i följd, så `c >= 'a' && c <= 'z'` betyder \"en liten bokstav\". Tecken som # och ? hamnar i else.",
    } satisfies PredictExercise;
  },
};

// ---------- char: skriv en tangentstyrning ----------
export const genCharWrite: Generator = {
  id: 'gen-char-write',
  topic: 'char',
  label: 'Skriv tangentstyrning med char',
  make(seed) {
    const r = rng(seed);
    const keys = r.pick([
      { up: 'w', left: 'a', down: 's', right: 'd' },
      { up: 'i', left: 'j', down: 'k', right: 'l' },
    ]);
    const map: [string, string][] = [
      [keys.up, 'Upp'],
      [keys.left, 'Vänster'],
      [keys.down, 'Ner'],
      [keys.right, 'Höger'],
    ];
    const expect = (c: string) => {
      const hit = map.find(([k]) => k === c.toLowerCase());
      return hit ? `Går ${hit[1].toLowerCase()}` : `Okänd tangent: ${c}`;
    };
    const inputs = [r.pick(map)[0], r.pick(map)[0].toUpperCase(), keys.right, keys.up.toUpperCase(), r.pick(['x', 'q', '5', 'P'])];
    const solution = lines(
      '#include <iostream>',
      'using namespace std;',
      '',
      'int main() {',
      ind(1, 'char key;'),
      ind(1, 'cin >> key;'),
      ...map.flatMap(([k, name], i) => [
        ind(1, `${i === 0 ? 'if' : '} else if'} (key == '${k}' || key == '${k.toUpperCase()}') {`),
        ind(2, `cout << "Går ${name.toLowerCase()}" << endl;`),
      ]),
      ind(1, '} else {'),
      ind(2, 'cout << "Okänd tangent: " << key << endl;'),
      ind(1, '}'),
      ind(1, 'return 0;'),
      '}',
    );
    return {
      ...base(this.id, seed, 'char', 3, 'Styr hjälten', 'Läsa in ett char och jämföra med både liten och stor bokstav.'),
      kind: 'write',
      prompt: `Läs in en tangent (char). Tangenterna är:\n\n${map.map(([k, n]) => `- \`${k}\` → \`Går ${n.toLowerCase()}\``).join('\n')}\n\nStora bokstäver ska fungera likadant (\`${keys.up.toUpperCase()}\` betyder också upp). Alla andra tecken ger \`Okänd tangent: X\` där X är tecknet.`,
      starter: lines('#include <iostream>', 'using namespace std;', '', 'int main() {', ind(1, 'char key;'), ind(1, 'cin >> key;'), '', ind(1, 'return 0;'), '}'),
      stdinHint: 'en tangent, t.ex. w',
      tests: [...new Set(inputs)].map((c) => ({ stdin: c, expected: expect(c) })),
      requires: [REQ.char, REQ.if, REQ.or],
      solution,
      hints: [
        `Jämför med enkla citattecken: key == '${keys.up}'.`,
        `Använd || för att godta både '${keys.up}' och '${keys.up.toUpperCase()}'.`,
        'Lägg det ogiltiga fallet i en avslutande else.',
        'Skriv ut tecknet i felmeddelandet med << key.',
      ],
    } satisfies WriteExercise;
  },
};

// ---------- continue och break ----------
export const genContinuePredict: Generator = {
  id: 'gen-continue-predict',
  topic: 'break',
  label: 'Förutse continue och break',
  make(seed) {
    const r = rng(seed);
    const n = r.int(6, 10);
    const k = r.int(2, 4);
    const withBreak = r.chance(0.6);
    const stop = r.int(4, n - 1);
    const printed: number[] = [];
    let last = 0;
    for (let i = 1; i <= n; i++) {
      last = i;
      if (i % k === 0) continue;
      if (withBreak && i > stop) break;
      printed.push(i);
    }
    const code = lines(
      'int last = 0;',
      `for (int i = 1; i <= ${n}; i++) {`,
      ind(1, 'last = i;'),
      ind(1, `if (i % ${k} == 0) {`),
      ind(2, 'continue;'),
      ind(1, '}'),
      withBreak && ind(1, `if (i > ${stop}) {`),
      withBreak && ind(2, 'break;'),
      withBreak && ind(1, '}'),
      ind(1, 'cout << i << " ";'),
      '}',
      'cout << endl << "Sista i: " << last << endl;',
    );
    return {
      ...base(this.id, seed, 'break', withBreak ? 3 : 2, withBreak ? 'Hoppa över och avbryt' : 'Hoppa över varv', 'Skilja på continue (nästa varv) och break (lämna loopen).'),
      kind: 'predict',
      prompt: 'Vad skrivs ut?',
      code,
      expected: `${printed.join(' ')}\nSista i: ${last}`,
      explanation: `continue hoppar direkt till nästa varv, så tal delbara med ${k} skrivs inte ut.${withBreak ? ` break avslutar hela loopen första gången i är större än ${stop} (och inte delbart med ${k}).` : ''}`,
    } satisfies PredictExercise;
  },
};

// ---------- nästlade loopar ----------
export const genNestedPredict: Generator = {
  id: 'gen-nested-predict',
  topic: 'for',
  label: 'Förutse nästlade loopar',
  make(seed) {
    const r = rng(seed);
    const rows = r.int(2, 4);
    const triangle = r.chance(0.5);
    const cols = r.int(2, 4);
    const out: string[] = [];
    for (let row = 1; row <= rows; row++) {
      const cells: string[] = [];
      for (let col = 1; col <= (triangle ? row : cols); col++) cells.push(triangle ? '*' : String(row * col));
      out.push(triangle ? cells.join('') : cells.join(' '));
    }
    const code = triangle
      ? lines(`for (int row = 1; row <= ${rows}; row++) {`, ind(1, 'for (int col = 1; col <= row; col++) {'), ind(2, 'cout << "*";'), ind(1, '}'), ind(1, 'cout << endl;'), '}')
      : lines(`for (int row = 1; row <= ${rows}; row++) {`, ind(1, `for (int col = 1; col <= ${cols}; col++) {`), ind(2, 'cout << row * col << " ";'), ind(1, '}'), ind(1, 'cout << endl;'), '}');
    return {
      ...base(this.id, seed, 'for', 3, triangle ? 'Trappa av stjärnor' : 'Multiplikationsrutnät', 'Följa en loop inuti en annan loop.'),
      kind: 'predict',
      prompt: 'Vad skrivs ut? (Mellanslag i slutet av en rad spelar ingen roll.)',
      code,
      expected: out.join('\n'),
      explanation: triangle
        ? 'Den inre loopen går lika många varv som radnumret, så rad 1 får en stjärna, rad 2 två och så vidare.'
        : `Den inre loopen går klart (${cols} varv) för varje varv i den yttre. endl kommer efter den inre loopen, alltså en gång per rad.`,
    } satisfies PredictExercise;
  },
};

// ---------- while: skriv en strid ----------
export const genWhileWrite: Generator = {
  id: 'gen-while-write',
  topic: 'while',
  label: 'Skriv en while-loop (strid)',
  make(seed) {
    const r = rng(seed);
    const enemy = r.pick(ENEMIES);
    const expect = (hp: number, dmg: number) => {
      const out: string[] = [];
      let n = 0;
      while (hp > 0) {
        hp -= dmg;
        if (hp < 0) hp = 0;
        n++;
        out.push(`${enemy} HP: ${hp}`);
      }
      out.push(`Besegrad efter ${n} slag`);
      return out.join('\n');
    };
    const d = r.int(3, 8);
    const cases: [number, number][] = [
      [d * r.int(2, 4), d],
      [r.int(10, 30), r.int(4, 9)],
      [r.int(1, 5), r.int(6, 12)],
      [0, r.int(1, 5)],
    ];
    const solution = lines(
      '#include <iostream>',
      'using namespace std;',
      '',
      'int main() {',
      ind(1, 'int hp;'),
      ind(1, 'int damage;'),
      ind(1, 'cin >> hp >> damage;'),
      ind(1, 'int hits = 0;'),
      ind(1, 'while (hp > 0) {'),
      ind(2, 'hp -= damage;'),
      ind(2, 'if (hp < 0) {'),
      ind(3, 'hp = 0;'),
      ind(2, '}'),
      ind(2, 'hits++;'),
      ind(2, `cout << "${enemy} HP: " << hp << endl;`),
      ind(1, '}'),
      ind(1, 'cout << "Besegrad efter " << hits << " slag" << endl;'),
      ind(1, 'return 0;'),
      '}',
    );
    return {
      ...base(this.id, seed, 'while', 3, `Besegra ${enemy}`, 'Skriva en while-loop som stannar vid rätt tillfälle och räknar varv.'),
      kind: 'write',
      prompt: `Läs in fiendens hp och skadan per slag. Så länge hp är större än 0: dra av skadan, sätt hp till 0 om det blev negativt, och skriv \`${enemy} HP: X\`. Skriv sist \`Besegrad efter N slag\`.\n\nOm hp redan är 0 från början ska loopen inte köras alls.`,
      starter: lines('#include <iostream>', 'using namespace std;', '', 'int main() {', ind(1, 'int hp;'), ind(1, 'int damage;'), ind(1, 'cin >> hp >> damage;'), '', ind(1, 'return 0;'), '}'),
      stdinHint: 'hp och skada, t.ex. 20 6',
      tests: cases.map(([hp, dmg]) => ({ stdin: `${hp} ${dmg}`, expected: expect(hp, dmg) })),
      requires: [REQ.while],
      solution,
      hints: [
        'Villkoret är hp > 0.',
        'Inne i loopen: dra av skadan, rätta negativt hp till 0, öka en räknare, skriv ut.',
        'Räknaren skapas före loopen och skrivs ut efter loopen.',
        'Testa med hp 0 – då ska bara slutraden komma.',
      ],
    } satisfies WriteExercise;
  },
};

// ---------- for: skriv vågor ----------
export const genForWrite: Generator = {
  id: 'gen-for-write',
  topic: 'for',
  label: 'Skriv en for-loop (vågor av fiender)',
  make(seed) {
    const r = rng(seed);
    const k = r.int(2, 5);
    const enemy = r.pick(ENEMIES);
    const expect = (n: number) => {
      const out: string[] = [];
      let sum = 0;
      for (let i = 1; i <= n; i++) {
        out.push(`Våg ${i}: ${i * k} ${enemy}`);
        sum += i * k;
      }
      out.push(`Totalt: ${sum}`);
      return out.join('\n');
    };
    const ns = [1, 3, r.int(4, 7), 0];
    const solution = lines(
      '#include <iostream>',
      'using namespace std;',
      '',
      'int main() {',
      ind(1, 'int waves;'),
      ind(1, 'cin >> waves;'),
      ind(1, 'int total = 0;'),
      ind(1, 'for (int i = 1; i <= waves; i++) {'),
      ind(2, `int count = i * ${k};`),
      ind(2, `cout << "Våg " << i << ": " << count << " ${enemy}" << endl;`),
      ind(2, 'total += count;'),
      ind(1, '}'),
      ind(1, 'cout << "Totalt: " << total << endl;'),
      ind(1, 'return 0;'),
      '}',
    );
    return {
      ...base(this.id, seed, 'for', 2, 'Fiendevågor', 'Skriva en for-loop som räknar från 1 och summerar.'),
      kind: 'write',
      prompt: `Läs in antal vågor. Våg nummer i har \`i * ${k}\` fiender. Skriv en rad per våg, \`Våg i: X ${enemy}\`, och sist \`Totalt: S\` (summan av alla fiender).\n\nExempel med 2 vågor:\n\n\`\`\`text\n${expect(2)}\n\`\`\``,
      starter: lines('#include <iostream>', 'using namespace std;', '', 'int main() {', ind(1, 'int waves;'), ind(1, 'cin >> waves;'), '', ind(1, 'return 0;'), '}'),
      stdinHint: 'antal vågor, t.ex. 3',
      tests: ns.map((n) => ({ stdin: String(n), expected: expect(n) })),
      requires: [REQ.for],
      solution,
      hints: [
        'for (int i = 1; i <= waves; i++) räknar från 1 till waves.',
        `Antalet i våg i är i * ${k}.`,
        'Skapa total = 0 före loopen och lägg till i varje varv.',
        'Med 0 vågor körs loopen inte, men Totalt: 0 ska ändå skrivas.',
      ],
    } satisfies WriteExercise;
  },
};

// ---------- kombinera: inmatningsloop ----------
export const genInputLoopPredict: Generator = {
  id: 'gen-input-loop-predict',
  topic: 'kombinera',
  label: 'Förutse en inmatningsloop med villkor',
  make(seed) {
    const r = rng(seed);
    const t = r.int(4, 8);
    const before = Array.from({ length: r.int(3, 5) }, () => r.int(1, 12));
    const after = Array.from({ length: r.int(1, 2) }, () => r.int(5, 15));
    const out: string[] = [];
    let total = 0;
    let count = 0;
    for (const x of before) {
      if (x >= t) {
        total += x;
        count++;
      } else out.push(`För svagt: ${x}`);
    }
    out.push(`Träffar: ${count}, skada: ${total}`);
    const stdin = [...before, 0, ...after].join(' ');
    return {
      ...base(this.id, seed, 'kombinera', 3, 'Läs tills 0', 'Kombinera en inmatningsloop, ett villkor och räknare.'),
      kind: 'predict',
      prompt: `Inmatningen är \`${stdin}\`. Vad skrivs ut?`,
      code: lines(
        'int x;',
        'int total = 0;',
        'int count = 0;',
        'while (cin >> x && x != 0) {',
        ind(1, `if (x >= ${t}) {`),
        ind(2, 'total += x;'),
        ind(2, 'count++;'),
        ind(1, '} else {'),
        ind(2, 'cout << "För svagt: " << x << endl;'),
        ind(1, '}'),
        '}',
        'cout << "Träffar: " << count << ", skada: " << total << endl;',
      ),
      stdin,
      expected: out.join('\n'),
      explanation: `Loopen läser ett tal per varv och slutar när talet är 0 – talen efter 0 läses aldrig. Tal under ${t} skrivs ut som för svaga, övriga räknas och summeras.`,
    } satisfies PredictExercise;
  },
};

export const FOCUS_GENERATORS: Generator[] = [genCharClass, genCharWrite, genContinuePredict, genNestedPredict, genWhileWrite, genForWrite, genInputLoopPredict];
