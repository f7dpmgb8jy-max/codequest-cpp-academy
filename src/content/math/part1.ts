// Spelmatematik 1–7: räkning, decimaler, procent, formler, logik, slump och 2D-koordinater.
import { cpp, REQ } from '../helpers';
import type { PredictExercise, WriteExercise } from '../types';
import { calc, lesson, mcq, type MathModule } from './util';

const x01: MathModule = {
  id: 'x01',
  level: 0,
  number: 1,
  title: 'Grundläggande räkning',
  topic: 'matte',
  summary: 'De fyra räknesätten, prioritetsordning och heltalsdivision – grunden för all skadeberäkning.',
  lessons: [
    {
      id: 'x01-l1',
      title: 'Räkna som datorn',
      minutes: 8,
      body: lesson`
        Spel räknar hela tiden: skada, guld, poäng och tid. Datorn följer samma regler som i skolan.

        **Prioritetsordning:** först det som står inom parentes, sedan \`*\` och \`/\`, sist \`+\` och \`-\`.

        | Uttryck | Uträkning | Svar |
        |---|---|---|
        | \`3 + 4 * 2\` | 4 · 2 = 8, sedan 3 + 8 | 11 |
        | \`(3 + 4) * 2\` | 3 + 4 = 7, sedan 7 · 2 | 14 |
        | \`20 - 6 / 2\` | 6 / 2 = 3, sedan 20 − 3 | 17 |

        **Heltalsdivision:** när båda talen är heltal (\`int\`) tar C++ bort decimalerna. \`7 / 2\` blir 3, inte 3,5.

        **Modulo \`%\`** ger resten: \`7 % 2\` är 1. Det används till exempel för "var tredje runda": \`round % 3 == 0\`.

        \`\`\`cpp
        int baseDamage = 12;
        int bonus = 5;
        int damage = baseDamage * 3 + bonus;
        cout << "Skada: " << damage << endl;
        cout << "Delat på 2 spelare: " << damage / 2 << endl;
        cout << "Över: " << damage % 2 << endl;
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x01-e01', 1, 'Prioritetsordning', 'Vad blir `3 + 4 * 2`?', ['14', '11', '10', '24'], 1, 'Multiplikation före addition: 4 · 2 = 8, sedan 3 + 8 = 11.'),
    mcq('x01-e02', 1, 'Heltalsdivision', 'Vad blir `7 / 2` i C++ när båda är `int`?', ['3,5', '4', '3', '1'], 2, 'Heltalsdivision tar bort decimalerna, den avrundar inte.'),
    calc('x01-e03', 1, 'Skada med bonus', 'Ett svärd gör 12 skada per slag. Spelaren slår 3 gånger och får 5 i bonus.', 'Skada = 12 * 3 + 5 = ___', [12 * 3 + 5], 'Multiplikationen först: 36, sedan + 5.'),
    calc('x01-e04', 2, 'Guld kvar', 'Du har 250 guld och köper 3 drycker för 45 guld styck.', 'Guld kvar = 250 - 3 * 45 = ___', [250 - 3 * 45], '3 · 45 = 135, och 250 − 135 = 115.'),
    calc('x01-e05', 2, 'Rest', 'Hur många pilar blir över om 23 pilar delas lika mellan 4 spelare?', '23 % 4 = ___', [23 % 4], '4 · 5 = 20, och 23 − 20 = 3.'),
    {
      id: 'x01-e06',
      kind: 'predict',
      topic: 'matte',
      difficulty: 2,
      title: 'Räkna i C++',
      goal: 'Använda prioritetsordning, heltalsdivision och modulo i kod.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int dmg = 10 + 4 * 3;
        cout << dmg << endl;
        cout << dmg / 4 << " " << dmg % 4 << endl;`,
      expected: '22\n5 2',
      explanation: '10 + 12 = 22. 22 / 4 = 5 (heltal) och resten är 2.',
    } satisfies PredictExercise,
  ],
};

const x02: MathModule = {
  id: 'x02',
  level: 0,
  number: 2,
  title: 'Decimaltal och negativa tal',
  topic: 'matte',
  summary: 'double för fart och tid, negativa tal för koordinater och skuld.',
  lessons: [
    {
      id: 'x02-l1',
      title: 'Decimaler och minustecken',
      minutes: 8,
      body: lesson`
        **Decimaltal** behövs för fart, tid och procent. I C++ heter typen \`double\`, och decimaltecknet är en **punkt**: \`2.5\`.

        - \`int\` – heltal: liv, guld, antal fiender.
        - \`double\` – decimaltal: hastighet 2.5, tid 0.016 sekunder.

        Om du lägger ett decimaltal i en \`int\` försvinner decimalerna: \`(int) 7.9\` blir 7.

        **Negativa tal** används för koordinater till vänster om eller under origo, eller för en skada som drar av liv.

        | Uttryck | Svar |
        |---|---|
        | \`-5 + 3\` | -2 |
        | \`-4 - 6\` | -10 |
        | \`-2 * -3\` | 6 |
        | \`2.5 * 4\` | 10 |

        \`\`\`cpp
        double speed = 2.5;
        int frames = 4;
        cout << "Sträcka: " << speed * frames << endl;
        int x = -3;
        x = x + 5;
        cout << "x: " << x << endl;
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x02-e01', 1, 'Minus minus', 'Vad blir `-4 - 6`?', ['2', '-2', '-10', '10'], 2, 'Du står på −4 och går 6 steg till vänster: −10.'),
    mcq('x02-e02', 1, 'Rätt typ', 'Vilken typ passar för en hastighet på 2.5 meter per sekund?', ['int', 'double', 'char', 'bool'], 1, 'double kan lagra decimaler. En int skulle bli 2.'),
    calc('x02-e03', 1, 'Negativ koordinat', 'Fienden står på x = -8 och går 3 steg åt höger.', 'x = -8 + 3 = ___', [-8 + 3], '−8 + 3 = −5.'),
    calc('x02-e04', 1, 'Sträcka', 'En pil flyger 2.5 meter per frame i 4 frames.', 'Sträcka = 2.5 * 4 = ___', [2.5 * 4], '2,5 · 4 = 10.'),
    calc('x02-e05', 2, 'Minus gånger minus', 'Vad blir produkten?', '-2 * -3 = ___', [-2 * -3], 'Minus gånger minus blir plus.'),
    {
      id: 'x02-e06',
      kind: 'predict',
      topic: 'matte',
      difficulty: 2,
      title: 'int och double',
      goal: 'Se skillnaden mellan heltal och decimaltal i kod.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        double speed = 2.5;
        int frames = 4;
        cout << speed * frames << endl;
        int rounded = 7.9;
        cout << rounded << endl;
        cout << -5 + 3 << endl;`,
      expected: '10\n7\n-2',
      explanation: '2,5 · 4 = 10 (C++ skriver inte ut ,0). När 7,9 läggs i en int försvinner decimalerna, så den blir 7.',
    } satisfies PredictExercise,
  ],
};

const x03: MathModule = {
  id: 'x03',
  level: 0,
  number: 3,
  title: 'Procent och bråk',
  topic: 'matte',
  summary: 'Rustning, kritiska träffar, hälsoprocent och rabatter.',
  lessons: [
    {
      id: 'x03-l1',
      title: 'Procent i spel',
      minutes: 10,
      body: lesson`
        **Procent** betyder "hundradelar". 25 % är 25/100 = 0.25.

        - 25 % av 80 = 0.25 · 80 = 20
        - Rustning som tar bort 30 % av skadan: kvar blir 100 % − 30 % = 70 %. Skada 50 blir 50 · 0.7 = 35.

        **Bråk** är samma sak skrivet på ett annat sätt: 3/4 = 0.75 = 75 %.

        **Hälsa i procent** räknas \`hp * 100 / maxHp\`. Multiplicera först! Med heltal blir \`hp / maxHp\` annars 0 så fort hp är mindre än maxHp.

        \`\`\`cpp
        int hp = 45;
        int maxHp = 60;
        cout << "Hälsa: " << hp * 100 / maxHp << "%" << endl;
        double armor = 0.25;
        cout << "Skada efter rustning: " << 80 * (1 - armor) << endl;
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x03-e01', 1, 'Procent av', 'Hur mycket är 20 % av 150?', ['20', '30', '75', '130'], 1, '0,2 · 150 = 30.'),
    mcq('x03-e02', 1, 'Bråk som decimal', 'Vad är 3/4 som decimaltal?', ['0.34', '0.75', '1.33', '0.25'], 1, '3 delat med 4 är 0,75.'),
    calc('x03-e03', 1, 'Procent', 'Räkna ut.', '40 % av 250 = ___', [0.4 * 250], '0,4 · 250 = 100.'),
    calc('x03-e04', 2, 'Rustning', 'En attack gör 80 skada. Rustningen tar bort 25 % av skadan.', 'Skada som går igenom = ___', [80 * 0.75], '100 % − 25 % = 75 %, och 0,75 · 80 = 60.'),
    calc('x03-e05', 2, 'Hälsoprocent', 'Spelaren har 30 av 120 hp.', 'Hälsa = ___ %', [(30 * 100) / 120], '30 · 100 / 120 = 25.'),
    {
      id: 'x03-e06',
      kind: 'predict',
      topic: 'matte',
      difficulty: 2,
      title: 'Procent i C++',
      goal: 'Räkna procent med heltal i rätt ordning.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int hp = 45;
        int maxHp = 60;
        cout << hp * 100 / maxHp << "%" << endl;
        cout << hp / maxHp * 100 << "%" << endl;
        double armor = 0.25;
        cout << 80 * (1 - armor) << endl;`,
      expected: '75%\n0%\n60',
      explanation: '45 · 100 / 60 = 75. Men 45 / 60 är 0 med heltal, och 0 · 100 = 0. Ordningen spelar roll!',
    } satisfies PredictExercise,
  ],
};

const x04: MathModule = {
  id: 'x04',
  level: 0,
  number: 4,
  title: 'Algebra och formler',
  topic: 'matte',
  summary: 'Formler med variabler, sätta in värden och lösa ut en okänd.',
  lessons: [
    {
      id: 'x04-l1',
      title: 'Formler är små program',
      minutes: 10,
      body: lesson`
        En **formel** beskriver hur ett värde räknas ut av andra värden. I spel finns formler överallt:

        - \`damage = 5 + 2 * level\`
        - \`xpNeeded = 100 * level\`
        - \`price = basePrice - discount\`

        **Sätta in:** om level är 4 blir damage = 5 + 2 · 4 = 13.

        **Lösa ut:** vilken level ger damage 21? Gör samma sak på båda sidor:

        | Steg | Uträkning |
        |---|---|
        | Formeln | 21 = 5 + 2 · level |
        | − 5 på båda sidor | 16 = 2 · level |
        | / 2 på båda sidor | level = 8 |

        En formel blir en **funktion** i C++:

        \`\`\`cpp
        #include <iostream>
        using namespace std;

        int damageFor(int level) {
            return 5 + 2 * level;
        }

        int main() {
            cout << damageFor(4) << endl;
            cout << damageFor(10) << endl;
            return 0;
        }
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x04-e01', 1, 'Sätt in', '`damage = 5 + 2 * level`. Vad blir damage när level är 4?', ['13', '28', '11', '9'], 0, '2 · 4 = 8, och 5 + 8 = 13.'),
    mcq('x04-e02', 2, 'Lös ut', '`damage = 5 + 2 * level`. Vilken level ger damage 21?', ['10', '8', '13', '16'], 1, '21 − 5 = 16, och 16 / 2 = 8.'),
    calc('x04-e03', 1, 'XP-krav', '`xpNeeded = 100 * level`', 'level 7 → xpNeeded = ___', [100 * 7], '100 · 7 = 700.'),
    calc('x04-e04', 2, 'Ekvation', 'Lös ut x.', '5 + 3x = 20  →  x = ___', [(20 - 5) / 3], '20 − 5 = 15, och 15 / 3 = 5.'),
    {
      id: 'x04-e05',
      kind: 'write',
      topic: 'matte',
      also: ['funktioner'],
      difficulty: 2,
      title: 'Formeln som funktion',
      goal: 'Skriva en formel som en funktion med returvärde.',
      prompt: 'Skriv funktionen `int damageFor(int level)` som returnerar `5 + 2 * level`. main läser in en level och skriver `Skada: X`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        // Skriv damageFor här

        int main() {
            int level;
            cin >> level;

            return 0;
        }`,
      stdinHint: 'en level, t.ex. 4',
      tests: [
        { stdin: '4', expected: 'Skada: 13' },
        { stdin: '1', expected: 'Skada: 7' },
        { stdin: '0', expected: 'Skada: 5' },
        { stdin: '20', expected: 'Skada: 45' },
      ],
      requires: [REQ.func('damageFor'), REQ.call('damageFor')],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int damageFor(int level) {
            return 5 + 2 * level;
        }

        int main() {
            int level;
            cin >> level;
            cout << "Skada: " << damageFor(level) << endl;
            return 0;
        }`,
      hints: ['Funktionen ska stå före main.', 'return 5 + 2 * level;', 'Anropa damageFor(level) inne i cout-raden.'],
    } satisfies WriteExercise,
  ],
};

const x05: MathModule = {
  id: 'x05',
  level: 0,
  number: 5,
  title: 'Logik',
  topic: 'matte',
  summary: 'Sant och falskt, OCH, ELLER och INTE – grunden för alla villkor.',
  lessons: [
    {
      id: 'x05-l1',
      title: 'Sanningstabeller',
      minutes: 10,
      body: lesson`
        Ett **påstående** är antingen sant (\`true\`) eller falskt (\`false\`). \`hp > 0\` är sant när hp är 5 och falskt när hp är 0.

        I C++ skrivs OCH som \`&&\` och ELLER som \`||\`.

        | A | B | A OCH B | A ELLER B |
        |---|---|---|---|
        | sant | sant | sant | sant |
        | sant | falskt | falskt | sant |
        | falskt | sant | falskt | sant |
        | falskt | falskt | falskt | falskt |

        **INTE** \`!\` vänder på värdet: \`!true\` är \`false\`.

        Två användbara regler:

        - \`!(hp > 0)\` betyder samma sak som \`hp <= 0\`.
        - \`!(a && b)\` är samma som \`!a || !b\` ("inte båda" = "minst en är falsk").

        När \`cout\` skriver ut ett \`bool\` blir \`true\` siffran 1 och \`false\` siffran 0.

        \`\`\`cpp
        bool hasKey = true;
        bool isLocked = true;
        cout << (hasKey && isLocked) << endl;
        cout << !isLocked << endl;
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x05-e01', 1, 'OCH', 'Vad är `true && false`?', ['true', 'false'], 1, '&& kräver att båda är sanna.'),
    mcq('x05-e02', 2, 'Motsatsen', 'Vilket uttryck betyder samma sak som `!(hp > 0)`?', ['hp < 0', 'hp <= 0', 'hp != 0', 'hp >= 0'], 1, 'Motsatsen till "större än 0" är "mindre än eller lika med 0".'),
    calc('x05-e03', 1, 'ELLER', 'Skriv true eller false.', 'true || false = ___', ['true'], '|| räcker med att en är sann.'),
    calc('x05-e04', 1, 'INTE', 'Skriv true eller false.', '!(5 > 3) = ___', ['false'], '5 > 3 är sant, och ! vänder det till falskt.'),
    {
      id: 'x05-e05',
      kind: 'predict',
      topic: 'matte',
      also: ['logik'],
      difficulty: 2,
      title: 'bool i utskrift',
      goal: 'Räkna ut logiska uttryck och se hur bool skrivs ut.',
      prompt: 'Vad skrivs ut? (true skrivs som 1 och false som 0)',
      code: cpp`
        bool a = 5 > 3;
        bool b = 2 > 4;
        cout << (a && b) << (a || b) << !b << endl;`,
      expected: '011',
      explanation: 'a är sant och b falskt. a && b = 0, a || b = 1, !b = 1.',
    } satisfies PredictExercise,
  ],
};

const x06: MathModule = {
  id: 'x06',
  level: 0,
  number: 6,
  title: 'Sannolikhet och slump',
  topic: 'matte',
  summary: 'Tärningar, kritiska träffar, chanser i procent och slumptal i ett intervall.',
  lessons: [
    {
      id: 'x06-l1',
      title: 'Chans och slump',
      minutes: 10,
      body: lesson`
        **Sannolikhet** = antal lyckade utfall / antal möjliga utfall.

        - En sexa på en tärning: 1 av 6 ≈ 17 %.
        - En etta eller tvåa: 2 av 6 ≈ 33 %.

        **Två händelser i rad** (som inte påverkar varandra): multiplicera. Två kritiska träffar i rad med 20 % chans: 0.2 · 0.2 = 0.04 = 4 %.

        **Slumptal i C++:** \`rand()\` ger ett stort slumptal. Med modulo får du ett intervall:

        | Kod | Ger |
        |---|---|
        | \`rand() % 6\` | 0 till 5 |
        | \`rand() % 6 + 1\` | 1 till 6 (en tärning) |
        | \`rand() % 100 < 20\` | sant i ungefär 20 % av fallen |

        Slump går inte att rätta automatiskt, så i övningarna får du ett "slumptal" som redan är bestämt.

        \`\`\`cpp
        int r = 47; // låtsas att rand() gav 47
        int dice = r % 6 + 1;
        cout << "Tärningen visar " << dice << endl;
        bool crit = r % 100 < 20;
        cout << "Kritisk: " << crit << endl;
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x06-e01', 1, 'Tärning', 'Hur stor är chansen att slå en sexa med en vanlig tärning?', ['1/2', '1/6', '1/3', '6/1'], 1, 'Ett lyckat utfall av sex möjliga.'),
    mcq('x06-e02', 2, 'Två i rad', 'En kritisk träff har 20 % chans. Hur stor är chansen för två kritiska träffar i rad?', ['40 %', '20 %', '4 %', '10 %'], 2, '0,2 · 0,2 = 0,04 = 4 %.'),
    calc('x06-e03', 1, 'Utfall', 'Hur många av tärningens sex sidor är 1 eller 2?', 'Chansen är ___ av 6', [2], 'Ettan och tvåan: två sidor.'),
    calc('x06-e04', 2, 'Intervall', 'Vilket är det största tal `rand() % 10` kan ge?', 'rand() % 10 ger 0 till ___', [9], 'Resten vid division med 10 är alltid 0–9.'),
    {
      id: 'x06-e05',
      kind: 'predict',
      topic: 'matte',
      difficulty: 2,
      title: 'Från slumptal till tärning',
      goal: 'Förstå hur modulo gör ett slumptal till ett intervall.',
      prompt: 'Anta att slumptalen blev 47 och 12. Vad skrivs ut?',
      code: cpp`
        int r1 = 47;
        int r2 = 12;
        cout << r1 % 6 + 1 << " " << r2 % 6 + 1 << endl;
        cout << (r1 % 100 < 20) << (r2 % 100 < 20) << endl;`,
      expected: '6 1\n01',
      explanation: '47 % 6 = 5, plus 1 = 6. 12 % 6 = 0, plus 1 = 1. Bara 12 är under 20, så bara den andra blir en kritisk träff.',
    } satisfies PredictExercise,
  ],
};

const x07: MathModule = {
  id: 'x07',
  level: 0,
  number: 7,
  title: '2D-koordinater',
  topic: 'matte',
  summary: 'Punkter (x, y), förflyttning och origo – hur ett 2D-spel vet var saker är.',
  playground: 'points',
  lessons: [
    {
      id: 'x07-l1',
      title: 'Punkter i ett rutnät',
      minutes: 10,
      body: lesson`
        En position i 2D skrivs **(x, y)**. x säger hur långt åt höger, y hur långt uppåt. Punkten (0, 0) kallas **origo**.

        - (3, 2) är 3 steg åt höger och 2 upp.
        - (-2, 1) är 2 steg åt vänster och 1 upp.

        **Flytta en punkt:** lägg till förflyttningen på varje koordinat för sig. Spelaren på (3, 4) som flyttar (2, -1) hamnar på (3 + 2, 4 − 1) = (5, 3).

        Obs: på skärmen räknas y ofta **nedåt** från övre vänstra hörnet. I Unreal (3D) är Z uppåt. Kontrollera alltid vilket system ett spel använder.

        Prova bilden nedanför lektionen: flytta spelaren och fienden och se koordinaterna.

        \`\`\`cpp
        int x = 3;
        int y = 4;
        x += 2;
        y -= 1;
        cout << "(" << x << ", " << y << ")" << endl;
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x07-e01', 1, 'Flytta i x', 'Spelaren står på (2, 3) och går 4 steg åt höger. Var står hen nu?', ['(6, 3)', '(2, 7)', '(6, 7)', '(-2, 3)'], 0, 'Höger ändrar bara x: 2 + 4 = 6.'),
    mcq('x07-e02', 1, 'Origo', 'Vilken punkt är origo?', ['(1, 1)', '(0, 0)', '(0, 1)', 'Övre vänstra hörnet alltid'], 1, 'Origo är (0, 0). Var den syns på skärmen beror på spelet.'),
    calc('x07-e03', 1, 'Förflyttning', 'Spelaren på (3, 4) flyttar (2, -1).', 'Ny position = (___, ___)', [5, 3], 'x: 3 + 2 = 5, y: 4 − 1 = 3.'),
    calc('x07-e04', 1, 'Vänster om origo', 'Fienden står på x = -2 och flyttas 3 steg åt höger.', 'x = ___', [1], '−2 + 3 = 1.'),
    {
      id: 'x07-e05',
      kind: 'predict',
      topic: 'matte',
      difficulty: 1,
      title: 'Position i kod',
      goal: 'Flytta en punkt med två variabler.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int x = 3;
        int y = 4;
        x += 2;
        y -= 1;
        cout << "(" << x << ", " << y << ")" << endl;
        x = x - 10;
        cout << "(" << x << ", " << y << ")" << endl;`,
      expected: '(5, 3)\n(-5, 3)',
      explanation: 'Först (5, 3). Sedan 5 − 10 = −5 i x.',
    } satisfies PredictExercise,
  ],
};

export const MATH_PART1 = [x01, x02, x03, x04, x05, x06, x07];
