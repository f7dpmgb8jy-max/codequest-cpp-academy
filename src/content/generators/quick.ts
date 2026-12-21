// Generatorer för snabbövningarna: para ihop, bygg kodraden, hitta felraden, blixtrunda
// och skriv ur minnet. Varje facit kontrolleras mot g++ i tests/cpp.
import { rng, type Rng } from '../../lib/random';
import type { BlitzExercise, BlitzStatement, MatchExercise, RecallExercise, TaplineExercise, TilesExercise } from '../types';
import { base, distinct, ENEMIES, ind, ITEMS, lines, type Generator } from './util';

/** Väljer n par med olika högersidor, så att det bara finns ett sätt att para ihop dem. */
function uniquePairs(r: Rng, all: { left: string; right: string }[], n: number) {
  const out: { left: string; right: string }[] = [];
  for (const p of r.shuffle(all)) if (out.length < n && !out.some((o) => o.right === p.right || o.left === p.left)) out.push(p);
  return out;
}

const range = (from: number, to: number, step = 1) => {
  const out: number[] = [];
  for (let i = from; step > 0 ? i <= to : i >= to; i += step) out.push(i);
  return out.join(' ');
};

/** Utan mellanslag, så att koden ryms på halva mobilskärmen. Bara för ensiffriga tal. */
const digits = (from: number, to: number, step = 1) => range(from, to, step).replace(/ /g, '');

// ---------- Para ihop ----------
const matchValues: Generator = {
  id: 'gen-match-varde',
  topic: 'operatorer',
  label: 'Para ihop uttryck och värde',
  make(seed) {
    const r = rng(seed);
    const all: { left: string; right: string }[] = [];
    for (let i = 0; i < 4; i++) {
      const b = r.int(2, 6);
      const a = b * r.int(1, 5) + r.int(1, b - 1);
      const [x, y, z] = [r.int(2, 9), r.int(2, 6), r.int(2, 4)];
      all.push(
        { left: `${a} / ${b}`, right: String(Math.floor(a / b)) },
        { left: `${a} % ${b}`, right: String(a % b) },
        { left: `${x} + ${y} * ${z}`, right: String(x + y * z) },
        { left: `(${x} + ${y}) * ${z}`, right: String((x + y) * z) },
      );
    }
    return {
      ...base(this.id, seed, 'operatorer', 2, 'Vad blir uttrycket?', 'Räkna ut heltalsdivision, rest och uttryck med parenteser.'),
      kind: 'match',
      prompt: 'Para ihop varje uttryck med sitt värde.',
      pairs: uniquePairs(r, all, 5),
      leftCode: true,
      rightCode: true,
      check: 'value',
      explanation: 'Division mellan två heltal kastar decimalerna: `7 / 2` är 3. `%` ger resten: `7 % 2` är 1. Gånger och delat räknas före plus och minus, om inte parenteser säger något annat.',
    } satisfies MatchExercise;
  },
};

const matchConditions: Generator = {
  id: 'gen-match-villkor',
  topic: 'logik',
  label: 'Para ihop beskrivning och villkor',
  make(seed) {
    const r = rng(seed);
    const lo = r.int(1, 4) * 10;
    const hi = lo + r.int(2, 5) * 10;
    const pairs = [
      { left: `hp är mellan ${lo} och ${hi} (${lo} och ${hi} räknas med)`, right: `hp >= ${lo} && hp <= ${hi}` },
      { left: `hp är mindre än ${lo} eller större än ${hi}`, right: `hp < ${lo} || hp > ${hi}` },
      { left: 'Spelaren lever och har en nyckel', right: 'hp > 0 && nyckel' },
      { left: 'Spelaren har en nyckel eller en dyrk', right: 'nyckel || dyrk' },
      { left: 'Spelaren har ingen nyckel', right: '!nyckel' },
      { left: 'Spelaren har varken nyckel eller dyrk', right: '!nyckel && !dyrk' },
    ];
    return {
      ...base(this.id, seed, 'logik', 2, 'Från ord till villkor', 'Översätta en mening till &&, || och !.'),
      kind: 'match',
      prompt: 'Para ihop varje beskrivning med rätt villkor.',
      pairs: r.shuffle(pairs).slice(0, 4),
      rightCode: true,
      explanation: '`&&` betyder att båda sidorna måste vara sanna. `||` räcker med en. `!` vänder på värdet. "Varken A eller B" blir `!a && !b`.',
    } satisfies MatchExercise;
  },
};

const matchForLoops: Generator = {
  id: 'gen-match-for',
  topic: 'for',
  label: 'Para ihop for-loop och utskrift',
  make(seed) {
    const r = rng(seed);
    const n = r.int(3, 5);
    const a = r.int(1, 2);
    const head = (h: string) => `for (${h}) cout << i << " ";`;
    const pairs = [
      { left: head(`int i = 0; i < ${n}; i++`), right: range(0, n - 1) },
      { left: head(`int i = 0; i <= ${n}; i++`), right: range(0, n) },
      { left: head(`int i = ${a}; i <= ${n}; i++`), right: range(a, n) },
      { left: head(`int i = ${n}; i > 0; i--`), right: range(n, 1, -1) },
      { left: head(`int i = 0; i <= ${n * 2}; i += 2`), right: range(0, n * 2, 2) },
    ];
    return {
      ...base(this.id, seed, 'for', 2, 'Vilken loop skriver vad?', 'Se skillnad på start, villkor och steg i en for-loop.'),
      kind: 'match',
      prompt: 'Para ihop varje loop med det den skriver ut.',
      pairs: r.shuffle(pairs).slice(0, 4),
      leftCode: true,
      rightCode: true,
      check: 'output',
      explanation: 'Läs loopen i tre delar: var börjar `i`, hur länge fortsätter loopen, och hur ändras `i`? `<` stannar ett steg tidigare än `<=`.',
    } satisfies MatchExercise;
  },
};

const matchWhile: Generator = {
  id: 'gen-match-while',
  topic: 'while',
  label: 'Para ihop while-loop och utskrift',
  make(seed) {
    const r = rng(seed);
    const n = r.int(3, 5);
    const step = r.int(2, 3);
    const top = step * r.int(2, 3) + 1;
    const pairs = [
      { left: `int n = ${n};\nwhile (n > 0) {\n    cout << n;\n    n--;\n}`, right: digits(n, 1, -1) },
      { left: `int n = ${n};\nwhile (n > 0) {\n    n--;\n    cout << n;\n}`, right: digits(n - 1, 0, -1) },
      { left: `int n = 1;\nwhile (n < ${top}) {\n    cout << n;\n    n += ${step};\n}`, right: digits(1, top - 1, step) },
      { left: `int n = ${n};\nwhile (n < ${n}) {\n    n++;\n}\ncout << "slut";`, right: 'slut' },
    ];
    return {
      ...base(this.id, seed, 'while', 3, 'Vilken while skriver vad?', 'Se att ordningen på raderna i loopen avgör vad som skrivs ut.'),
      kind: 'match',
      prompt: 'Para ihop varje kodbit med det den skriver ut.',
      pairs,
      leftCode: true,
      rightCode: true,
      check: 'output',
      explanation: 'Villkoret kontrolleras före varje varv. Om `n--` står före utskriften skrivs det nya värdet ut. Är villkoret falskt från början körs loopen inte alls.',
    } satisfies MatchExercise;
  },
};

// ---------- Bygg kodraden ----------
const tilesFor: Generator = {
  id: 'gen-tiles-for',
  topic: 'for',
  label: 'Bygg en for-loop',
  make(seed) {
    const r = rng(seed);
    const a = r.int(0, 4);
    const b = a + r.int(3, 5);
    const down = r.chance(0.4);
    const answer = down ? ['for (', `int i = ${b};`, `i >= ${a};`, 'i--', ') {'] : ['for (', `int i = ${a};`, `i <= ${b};`, 'i++', ') {'];
    const distractors = down ? [`i > ${a};`, 'i++', `int i = ${a};`] : [`i < ${b};`, 'i--', `int i = ${b};`];
    const out = down ? range(b, a, -1) : range(a, b);
    return {
      ...base(this.id, seed, 'for', 2, 'Bygg loopens första rad', 'Skriva en for-loop med rätt start, villkor och steg.'),
      kind: 'tiles',
      prompt: `Bygg raden så att programmet skriver ut \`${out}\`.`,
      answer,
      distractors: r.shuffle(distractors).slice(0, 2),
      after: '    cout << i << " ";\n}',
      expectedOutput: out,
      explanation: `Ordningen är alltid start; villkor; steg. ${down ? 'När loopen räknar ned behövs `i--` och ett villkor med `>` eller `>=`.' : `Med \`<=\` kommer ${b} med. Med \`<\` stannar loopen på ${b - 1}.`}`,
    } satisfies TilesExercise;
  },
};

const tilesLogic: Generator = {
  id: 'gen-tiles-logik',
  topic: 'logik',
  label: 'Bygg ett villkor med && eller ||',
  make(seed) {
    const r = rng(seed);
    const and = r.chance(0.5);
    const gold = r.int(2, 9) * 10;
    const level = r.int(3, 8);
    const answer = ['if (', `guld >= ${gold}`, and ? '&&' : '||', `niva >= ${level}`, ') {'];
    // Värdena väljs så att && och || ger olika svar.
    return {
      ...base(this.id, seed, 'logik', 2, 'Bygg villkoret', 'Välja mellan && och || och skriva hela villkoret.'),
      kind: 'tiles',
      prompt: and
        ? `Dörren öppnas bara om spelaren har minst ${gold} guld **och** är minst nivå ${level}. Bygg raden.`
        : `Dörren öppnas om spelaren har minst ${gold} guld **eller** är minst nivå ${level}. Bygg raden.`,
      before: `int guld = ${gold};\nint niva = ${level - 1};`,
      answer,
      alternatives: [['if (', `niva >= ${level}`, and ? '&&' : '||', `guld >= ${gold}`, ') {']],
      distractors: r.shuffle([and ? '||' : '&&', `guld > ${gold}`]),
      after: '    cout << "Öppen";\n} else {\n    cout << "Stängd";\n}',
      expectedOutput: and ? 'Stängd' : 'Öppen',
      explanation: '"Och" blir `&&`, "eller" blir `||`. "Minst" betyder att gränsen räknas med, alltså `>=` och inte `>`.',
    } satisfies TilesExercise;
  },
};

const tilesChar: Generator = {
  id: 'gen-tiles-char',
  topic: 'char',
  label: 'Bygg ett menyval med char',
  make(seed) {
    const r = rng(seed);
    const [key, text] = r.pick([['a', 'Attack'], ['f', 'Flykt'], ['n', 'Nytt spel'], ['k', 'Köp'], ['s', 'Spara']] as const);
    const both = r.chance(0.5);
    const up = key.toUpperCase();
    const answer = both ? ['if (', `val == '${key}'`, '||', `val == '${up}'`, ')'] : ['if (', 'val', '==', `'${key}'`, ')'];
    return {
      ...base(this.id, seed, 'char', 2, 'Bygg menyvalet', 'Jämföra en char med rätt citattecken och rätt operator.'),
      kind: 'tiles',
      prompt: both ? `Raden ska gälla om spelaren skriver \`${key}\` **eller** \`${up}\`. Bygg den.` : `Raden ska gälla om spelaren skrev \`${key}\`. Bygg den.`,
      before: `char val = '${both ? up : key}';`,
      answer,
      alternatives: both ? [['if (', `val == '${up}'`, '||', `val == '${key}'`, ')']] : [['if (', `'${key}'`, '==', 'val', ')']],
      distractors: both ? ['&&', `'${up}'`] : ['=', `"${key}"`],
      after: `    cout << "${text}";`,
      expectedOutput: text,
      explanation: both
        ? `Hela jämförelsen måste stå på båda sidorna om \`||\`. \`val == '${key}' || '${up}'\` är alltid sant, eftersom ett tecken i sig räknas som sant.`
        : 'Ett tecken skrivs med enkla citattecken. Dubbla citattecken betyder text. `==` jämför, medan `=` ger variabeln ett nytt värde.',
    } satisfies TilesExercise;
  },
};

const tilesWhile: Generator = {
  id: 'gen-tiles-while',
  topic: 'while',
  label: 'Bygg raden som gör att loopen tar slut',
  make(seed) {
    const r = rng(seed);
    const dmg = r.int(2, 6) * 5;
    const hits = r.int(2, 4);
    const enemy = r.pick(ENEMIES);
    const hp = dmg * hits;
    return {
      ...base(this.id, seed, 'while', 2, 'Få striden att ta slut', 'Se till att variabeln i villkoret ändras i loopen.'),
      kind: 'tiles',
      prompt: `${enemy} har ${hp} hp och tar ${dmg} skada varje varv. Bygg raden som saknas i loopen.`,
      before: `int hp = ${hp};\nint skada = ${dmg};\nint varv = 0;\nwhile (hp > 0) {`,
      answer: ['hp', '-=', 'skada', ';'],
      distractors: r.shuffle(['+=', 'varv', '==']).slice(0, 2),
      after: '    varv++;\n}\ncout << varv;',
      expectedOutput: String(hits),
      explanation: 'Villkoret är `hp > 0`, så `hp` måste minska i loopen. Annars blir villkoret aldrig falskt. `hp -= skada;` är samma sak som `hp = hp - skada;`.',
    } satisfies TilesExercise;
  },
};

// ---------- Hitta felraden ----------
const tapWhile: Generator = {
  id: 'gen-tap-while',
  topic: 'while',
  label: 'Hitta felraden i en while-loop',
  make(seed) {
    const r = rng(seed);
    const n = r.int(3, 6);
    const v = r.int(0, 2);
    const code = [
      `int n = ${n};`,
      'cout << "Start" << endl;',
      v === 1 ? 'while (n < 0) {' : 'while (n > 0) {',
      ind(1, 'cout << n << " ";'),
      ind(1, v === 0 ? 'n++;' : 'n--;'),
      '}',
      v === 2 ? 'cout << "Kvar: " << n + 1 << endl;' : 'cout << "Klar" << endl;',
    ];
    const line = [5, 3, 7][v];
    const fixed = [ind(1, 'n--;'), 'while (n > 0) {', 'cout << "Kvar: " << n << endl;'][v];
    return {
      ...base(this.id, seed, 'while', 2, 'Nedräkningen gör fel', 'Följa en while-loop och se vilken rad som inte stämmer.'),
      kind: 'tapline',
      prompt: `Programmet ska räkna ned från ${n} till 1${v === 2 ? ' och sedan skriva att 0 är kvar' : ' och sedan skriva Klar'}. En rad är fel. Vilken?`,
      code: lines(...code),
      line,
      fixed,
      expectedOutput: `Start\n${range(n, 1, -1)} ${v === 2 ? 'Kvar: 0' : 'Klar'}`,
      explanation: [
        '`n++` gör `n` större, så `n > 0` blir aldrig falskt. Loopen fortsätter. Nedräkning kräver `n--`.',
        `\`n\` börjar på ${n}, så \`n < 0\` är falskt direkt och loopen körs inte alls.`,
        'Loopen slutar när `n > 0` är falskt, alltså när `n` är 0. Då ska `n` skrivas ut som det är.',
      ][v],
    } satisfies TaplineExercise;
  },
};

const tapIf: Generator = {
  id: 'gen-tap-if',
  topic: 'ifelse',
  label: 'Hitta felraden i en if-kedja',
  make(seed) {
    const r = rng(seed);
    const hi = r.int(7, 9) * 10;
    const lo = r.int(3, 5) * 10;
    const v = r.int(0, 2);
    const hp = v === 0 ? hi - 10 : v === 1 ? hi + 5 : lo;
    const code = lines(
      `int hp = ${hp};`,
      v === 0 ? `if (hp = ${hi}) {` : v === 1 ? `if (hp < ${hi}) {` : `if (hp >= ${hi}) {`,
      ind(1, 'cout << "Stark" << endl;'),
      v === 2 ? `} else if (hp > ${lo}) {` : `} else if (hp >= ${lo}) {`,
      ind(1, 'cout << "Okej" << endl;'),
      '} else {',
      ind(1, 'cout << "Svag" << endl;'),
      '}',
    );
    return {
      ...base(this.id, seed, 'ifelse', 2, 'Fel text visas', 'Kontrollera varje villkor med ett värde på gränsen.'),
      kind: 'tapline',
      prompt: `Från ${hi} hp är spelaren Stark, från ${lo} hp Okej, annars Svag. Med ${hp} hp ska det alltså stå **${v === 1 ? 'Stark' : 'Okej'}**. Vilken rad är fel?`,
      code,
      line: v === 2 ? 4 : 2,
      fixed: v === 2 ? `} else if (hp >= ${lo}) {` : `if (hp >= ${hi}) {`,
      expectedOutput: v === 1 ? 'Stark' : 'Okej',
      explanation: [
        '`=` ger `hp` ett nytt värde i stället för att jämföra. Allt utom 0 räknas som sant, så det står alltid Stark.',
        `\`<\` är åt fel håll. "Från ${hi}" betyder ${hi} eller mer, alltså \`>=\`.`,
        `"Från ${lo}" betyder att ${lo} räknas med. \`>\` missar just det värdet.`,
      ][v],
    } satisfies TaplineExercise;
  },
};

const tapFor: Generator = {
  id: 'gen-tap-for',
  topic: 'for',
  label: 'Hitta felraden i en summa',
  make(seed) {
    const r = rng(seed);
    const n = r.int(4, 7);
    const v = r.int(0, 2);
    const sum = (n * (n + 1)) / 2;
    const code = lines(
      v === 0 ? 'int summa = 1;' : 'int summa = 0;',
      v === 1 ? `for (int i = 1; i < ${n}; i++) {` : `for (int i = 1; i <= ${n}; i++) {`,
      ind(1, v === 2 ? 'summa = i;' : 'summa += i;'),
      '}',
      'cout << "Summa: " << summa << endl;',
    );
    return {
      ...base(this.id, seed, 'for', 2, 'Summan blir fel', 'Hitta vanliga fel när en loop räknar ihop en summa.'),
      kind: 'tapline',
      prompt: `Programmet ska räkna ihop 1 till ${n}. Svaret ska bli ${sum}. Vilken rad är fel?`,
      code,
      line: [1, 2, 3][v],
      fixed: ['int summa = 0;', `for (int i = 1; i <= ${n}; i++) {`, ind(1, 'summa += i;')][v],
      expectedOutput: `Summa: ${sum}`,
      explanation: [
        'En summa ska börja på 0. Annars är den för stor redan från början.',
        `\`i < ${n}\` stannar på ${n - 1}. För att få med ${n} behövs \`<=\`.`,
        '`summa = i` skriver över det gamla värdet. `summa += i` lägger till.',
      ][v],
    } satisfies TaplineExercise;
  },
};

const tapBreak: Generator = {
  id: 'gen-tap-break',
  topic: 'break',
  label: 'Hitta felraden med break och continue',
  make(seed) {
    const r = rng(seed);
    const n = r.int(5, 7);
    const stop = r.int(3, n - 1);
    const skip = r.chance(0.5);
    const all = Array.from({ length: n }, (_, i) => i + 1);
    const out = skip ? all.filter((x) => x !== stop) : all.filter((x) => x < stop);
    return {
      ...base(this.id, seed, 'break', 2, skip ? 'Rum som ska hoppas över' : 'Rum där spelaren ska stanna', 'Välja rätt mellan break och continue.'),
      kind: 'tapline',
      prompt: skip ? `Spelaren går genom rum 1 till ${n} men ska hoppa över rum ${stop}. Vilken rad är fel?` : `Spelaren går från rum 1 och ska stanna innan rum ${stop}. Vilken rad är fel?`,
      code: lines(`for (int rum = 1; rum <= ${n}; rum++) {`, ind(1, `if (rum == ${stop}) {`), ind(2, skip ? 'break;' : 'continue;'), ind(1, '}'), ind(1, 'cout << rum << " ";'), '}'),
      line: 3,
      fixed: ind(2, skip ? 'continue;' : 'break;'),
      expectedOutput: out.join(' '),
      explanation: '`break` lämnar hela loopen. `continue` hoppar över resten av det här varvet och fortsätter med nästa.',
    } satisfies TaplineExercise;
  },
};

const tapCombine: Generator = {
  id: 'gen-tap-kombinera',
  topic: 'kombinera',
  label: 'Hitta felraden i en strid',
  make(seed) {
    const r = rng(seed);
    const dmg = r.int(2, 4) * 10;
    const hits = r.int(2, 4);
    const hp = dmg * hits;
    const enemy = r.pick(ENEMIES);
    const v = r.int(0, 2);
    return {
      ...base(this.id, seed, 'kombinera', 3, 'Striden räknar fel', 'Följa en hel strid med loop, villkor och räknare.'),
      kind: 'tapline',
      prompt: `${enemy} har ${hp} hp och tar ${dmg} skada per slag. Programmet ska räkna slagen och ge 50 guld när fienden är död. Vilken rad är fel?`,
      code: lines(
        `int fiendeHp = ${hp};`,
        'int slag = 0;',
        'int guld = 0;',
        v === 0 ? 'while (fiendeHp >= 0) {' : 'while (fiendeHp > 0) {',
        ind(1, `fiendeHp -= ${dmg};`),
        ind(1, v === 1 ? 'slag = 1;' : 'slag++;'),
        '}',
        v === 2 ? 'if (fiendeHp > 0) {' : 'if (fiendeHp <= 0) {',
        ind(1, 'guld += 50;'),
        '}',
        'cout << slag << " slag, " << guld << " guld" << endl;',
      ),
      line: [4, 6, 8][v],
      fixed: ['while (fiendeHp > 0) {', ind(1, 'slag++;'), 'if (fiendeHp <= 0) {'][v],
      expectedOutput: `${hits} slag, 50 guld`,
      explanation: [
        'Med `>= 0` körs ett varv till när fienden redan har 0 hp. Villkoret ska vara `> 0`.',
        '`slag = 1` nollställer räknaren varje varv. `slag++` ökar den med ett.',
        'Efter loopen är `fiendeHp` 0 eller mindre. Belöningen ska därför ges när `fiendeHp <= 0`.',
      ][v],
    } satisfies TaplineExercise;
  },
};

// ---------- Blixtrunda ----------
function boolStatement(expr: string, value: boolean, why: string): BlitzStatement {
  return { text: `\`${expr}\` är sant`, answer: value, why, check: { expr } };
}

const blitzCompare: Generator = {
  id: 'gen-blitz-jamfor',
  topic: 'jamforelse',
  label: 'Blixtrunda: jämförelser',
  make(seed) {
    const r = rng(seed);
    const [a, b] = distinct(r, 2, 3, 12);
    const w = (v: boolean, t: string) => `${t}, så det är ${v ? 'sant' : 'falskt'}.`;
    const st: BlitzStatement[] = [
      boolStatement('a < b', a < b, w(a < b, `${a} < ${b}`)),
      boolStatement(`a >= ${a}`, true, `a är ${a}, och \`>=\` räknar med samma värde.`),
      boolStatement(`b > ${b}`, false, `b är exakt ${b}. \`>\` räknar inte med samma värde.`),
      boolStatement('a != b', true, `${a} och ${b} är olika.`),
      boolStatement('a == b', false, `${a} och ${b} är olika.`),
      boolStatement(`a + 1 <= ${a}`, false, `a + 1 är ${a + 1}, och det är större än ${a}.`),
      boolStatement(`b <= ${b + 1}`, true, `${b} är mindre än ${b + 1}.`),
    ];
    return {
      ...base(this.id, seed, 'jamforelse', 1, 'Sant eller falskt?', 'Avgöra jämförelser snabbt, även på gränsen.'),
      kind: 'blitz',
      prompt: 'Avgör varje påstående. Titta på variablernas värden först.',
      code: `int a = ${a};\nint b = ${b};`,
      statements: r.shuffle(st).slice(0, 6),
    } satisfies BlitzExercise;
  },
};

const blitzLogic: Generator = {
  id: 'gen-blitz-logik',
  topic: 'logik',
  label: 'Blixtrunda: &&, || och !',
  make(seed) {
    const r = rng(seed);
    const hp = r.int(1, 9) * 10;
    const key = r.chance(0.5);
    const sword = !key;
    const lim = r.int(2, 8) * 10;
    const big = hp > lim;
    const say = (v: boolean) => (v ? 'sant' : 'falskt');
    const st: BlitzStatement[] = [
      boolStatement(`hp > ${lim} && nyckel`, big && key, `\`hp > ${lim}\` är ${say(big)} och \`nyckel\` är ${say(key)}. \`&&\` kräver båda.`),
      boolStatement(`hp > ${lim} || nyckel`, big || key, `\`hp > ${lim}\` är ${say(big)} och \`nyckel\` är ${say(key)}. För \`||\` räcker en.`),
      boolStatement('!nyckel', !key, `\`nyckel\` är ${say(key)}, och \`!\` vänder på det.`),
      boolStatement('nyckel || svard', true, 'En av dem är sann, och det räcker för `||`.'),
      boolStatement('nyckel && svard', false, 'Bara en av dem är sann. `&&` kräver båda.'),
      boolStatement('!(nyckel && svard)', true, '`nyckel && svard` är falskt, och `!` vänder det till sant.'),
      boolStatement('hp > 0 && hp <= 100', true, `${hp} ligger mellan 1 och 100.`),
      boolStatement('hp < 0 || hp > 100', false, `${hp} är varken under 0 eller över 100.`),
    ];
    return {
      ...base(this.id, seed, 'logik', 2, 'Blixtrunda i logik', 'Räkna ut && , || och ! utan att köra koden.'),
      kind: 'blitz',
      prompt: 'Avgör varje påstående. Räkna ut vänster sida, höger sida och sedan hela villkoret.',
      code: `int hp = ${hp};\nbool nyckel = ${key};\nbool svard = ${sword};`,
      statements: r.shuffle(st).slice(0, 6),
    } satisfies BlitzExercise;
  },
};

const blitzChar: Generator = {
  id: 'gen-blitz-char',
  topic: 'char',
  label: 'Blixtrunda: tecken',
  make(seed) {
    const r = rng(seed);
    const c = r.pick(['a', 'k', 'z', 'B', 'M', '4', '9']);
    const lower = c >= 'a' && c <= 'z';
    const digit = c >= '0' && c <= '9';
    const other = r.pick(['b', 'q', 'T', '7'].filter((x) => x !== c));
    const st: BlitzStatement[] = [
      boolStatement(`c == '${c}'`, true, `\`c\` innehåller just tecknet ${c}.`),
      boolStatement(`c == '${other}'`, false, `\`c\` är ${c}, inte ${other}.`),
      boolStatement("c >= 'a' && c <= 'z'", lower, lower ? `${c} är en liten bokstav.` : `${c} är inte en liten bokstav.`),
      boolStatement("c >= '0' && c <= '9'", digit, digit ? `${c} är en siffra.` : `${c} är inte en siffra.`),
      boolStatement("'a' == 'A'", false, 'Stor och liten bokstav är två olika tecken.'),
      boolStatement("'5' == 5", false, "Tecknet '5' har koden 53. Det är inte talet 5."),
      boolStatement("'b' - 'a' == 1", true, 'Bokstäverna ligger i ordning, så b kommer ett steg efter a.'),
    ];
    return {
      ...base(this.id, seed, 'char', 2, 'Blixtrunda med tecken', 'Jämföra tecken och skilja tecken från tal.'),
      kind: 'blitz',
      prompt: 'Avgör varje påstående om tecknet.',
      code: `char c = '${c}';`,
      statements: r.shuffle(st).slice(0, 6),
    } satisfies BlitzExercise;
  },
};

const blitzLoops: Generator = {
  id: 'gen-blitz-varv',
  topic: 'while',
  label: 'Blixtrunda: hur många varv?',
  make(seed) {
    const r = rng(seed);
    const n = r.int(3, 6);
    const count = (code: string, rounds: number, claim: number, why: string): BlitzStatement => ({
      text: `\`${code}\` körs ${claim} varv`,
      answer: rounds === claim,
      why,
      check: { code: `int varv = 0;\n${code.replace(/\{.*\}$/, (m) => m.replace('{', '{ varv++;'))}\ncout << varv;`, output: String(claim) },
    });
    const c = (x: number) => (r.chance(0.5) ? x : x + r.pick([-1, 1]));
    const step = r.int(2, 3);
    const upTo = step * r.int(2, 4);
    const st = [
      count(`int i = 0; while (i < ${n}) { i++; }`, n, c(n), `i går från 0 till ${n - 1}. Det är ${n} varv.`),
      count(`int i = 0; while (i <= ${n}) { i++; }`, n + 1, c(n + 1), `i går från 0 till ${n}. Det är ${n + 1} varv.`),
      count(`int i = 1; while (i <= ${n}) { i++; }`, n, c(n), `i går från 1 till ${n}. Det är ${n} varv.`),
      count(`int i = ${n}; while (i > 0) { i--; }`, n, c(n), `i går från ${n} ned till 1. Det är ${n} varv.`),
      count(`int i = ${n}; while (i < ${n}) { i++; }`, 0, r.pick([0, 1]), `${n} < ${n} är falskt direkt, så loopen körs inte.`),
      count(`int i = 0; while (i < ${upTo}) { i += ${step}; }`, upTo / step, c(upTo / step), `i ökar med ${step} varje varv och når ${upTo} efter ${upTo / step} varv.`),
    ];
    return {
      ...base(this.id, seed, 'while', 2, 'Hur många varv?', 'Räkna varv genom att titta på start, villkor och steg.'),
      kind: 'blitz',
      prompt: 'Stämmer antalet varv?',
      statements: r.shuffle(st).slice(0, 5),
    } satisfies BlitzExercise;
  },
};

const blitzBreak: Generator = {
  id: 'gen-blitz-break',
  topic: 'break',
  label: 'Blixtrunda: break och continue',
  make(seed) {
    const r = rng(seed);
    const n = r.int(4, 6);
    const k = r.int(2, n - 1);
    const all = Array.from({ length: n }, (_, i) => i + 1);
    const head = `for (int i = 1; i <= ${n}; i++) `;
    const st = (body: string, real: string, wrong: string, why: string): BlitzStatement => {
      const claim = r.chance(0.5) ? real : wrong;
      return { text: `\`${head}{ ${body} }\` skriver \`${claim}\``, answer: claim === real, why, check: { code: `${head}{ ${body} }`, output: claim } };
    };
    const without = all.filter((x) => x !== k).join('');
    const before = all.filter((x) => x < k).join('');
    const upto = all.filter((x) => x <= k).join('');
    return {
      ...base(this.id, seed, 'break', 3, 'Blixtrunda: break eller continue', 'Se vad break och continue gör beroende på var de står.'),
      kind: 'blitz',
      prompt: 'Skriver loopen ut det som påstås?',
      statements: r.shuffle([
        st(`if (i == ${k}) break; cout << i;`, before, upto, `Loopen lämnas när i är ${k}, innan ${k} hinner skrivas ut.`),
        st(`cout << i; if (i == ${k}) break;`, upto, before, `Utskriften kommer före \`break\`, så ${k} hinner skrivas ut.`),
        st(`if (i == ${k}) continue; cout << i;`, without, before, `Bara varvet där i är ${k} hoppar över utskriften. Sedan fortsätter loopen.`),
        st(`cout << i; if (i == ${k}) continue;`, all.join(''), without, '`continue` står sist och hoppar inte över något.'),
      ]),
    } satisfies BlitzExercise;
  },
};

// ---------- Skriv ur minnet ----------
const recallFor: Generator = {
  id: 'gen-recall-for',
  topic: 'for',
  label: 'Skriv en for-loop ur minnet',
  make(seed) {
    const r = rng(seed);
    const n = r.int(3, 9);
    const v = r.int(0, 2);
    const code = [
      `for (int i = 1; i <= ${n}; i++) {\n    cout << i << endl;\n}`,
      `for (int i = ${n}; i > 0; i--) {\n    cout << i << " ";\n}`,
      `int summa = 0;\nfor (int i = 0; i < ${n}; i++) {\n    summa += i;\n}\ncout << summa;`,
    ][v];
    const out = [Array.from({ length: n }, (_, i) => i + 1).join('\n'), range(n, 1, -1), String((n * (n - 1)) / 2)][v];
    return {
      ...base(this.id, seed, 'for', 2, 'For-loop ur minnet', 'Kunna skriva en for-loop utan att titta.'),
      kind: 'recall',
      prompt: 'Läs koden, förstå vad varje del gör, dölj den och skriv den sedan själv.',
      code,
      expectedOutput: out,
      explanation: 'Mellanslag och radbrytningar spelar ingen roll i rättningen, men alla tecken och namn ska vara med.',
    } satisfies RecallExercise;
  },
};

const recallIf: Generator = {
  id: 'gen-recall-if',
  topic: 'ifelse',
  label: 'Skriv if/else ur minnet',
  make(seed) {
    const r = rng(seed);
    const price = r.int(3, 9) * 10;
    const have = price + r.pick([-10, 0, 20]);
    const item = r.pick(ITEMS);
    return {
      ...base(this.id, seed, 'ifelse', 2, 'If/else ur minnet', 'Kunna skriva if och else med rätt klamrar utan att titta.'),
      kind: 'recall',
      prompt: 'Läs koden, dölj den och skriv den sedan själv.',
      code: `int guld = ${have};\nif (guld >= ${price}) {\n    cout << "${item}";\n} else {\n    cout << "För dyrt";\n}`,
      expectedOutput: have >= price ? item : 'För dyrt',
      explanation: 'Villkoret står i vanliga parenteser. Det som ska köras står i klamrar. Efter `else` finns inget villkor.',
    } satisfies RecallExercise;
  },
};

const recallWhile: Generator = {
  id: 'gen-recall-while',
  topic: 'while',
  label: 'Skriv en while-loop ur minnet',
  make(seed) {
    const r = rng(seed);
    const dmg = r.int(1, 4) * 5;
    const hits = r.int(2, 4);
    return {
      ...base(this.id, seed, 'while', 2, 'While-loop ur minnet', 'Kunna skriva en while-loop som tar slut, utan att titta.'),
      kind: 'recall',
      prompt: 'Läs koden, dölj den och skriv den sedan själv.',
      code: `int hp = ${dmg * hits};\nwhile (hp > 0) {\n    hp -= ${dmg};\n    cout << hp << endl;\n}`,
      expectedOutput: Array.from({ length: hits }, (_, i) => dmg * (hits - 1 - i)).join('\n'),
      explanation: 'Tre delar behövs: ett startvärde, ett villkor och en rad i loopen som ändrar variabeln i villkoret.',
    } satisfies RecallExercise;
  },
};

export const QUICK_GENERATORS: Generator[] = [
  matchValues,
  matchConditions,
  matchForLoops,
  matchWhile,
  tilesFor,
  tilesLogic,
  tilesChar,
  tilesWhile,
  tapWhile,
  tapIf,
  tapFor,
  tapBreak,
  tapCombine,
  blitzCompare,
  blitzLogic,
  blitzChar,
  blitzLoops,
  blitzBreak,
  recallFor,
  recallIf,
  recallWhile,
];
