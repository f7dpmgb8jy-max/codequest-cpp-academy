import type { Module } from '../types';
import { cpp, REQ } from '../helpers';
import { vizBattle, vizCountUp, vizCountdown, vizMenu, vizNegativeHp } from '../viz';
import m08a from '../lessons/m08-1.md?raw';
import m09a from '../lessons/m09-1.md?raw';
import m09b from '../lessons/m09-2.md?raw';
import m09c from '../lessons/m09-3.md?raw';

export const m08: Module = {
  id: 'm08',
  level: 1,
  number: 8,
  title: 'Char och interaktiva menyer',
  topic: 'char',
  focus: true,
  summary: "char, 'a' kontra \"a\", cin med char, stora/små bokstäver, menyer och ogiltiga val.",
  lessons: [{ id: 'm08-l1', title: 'char och interaktiva menyer', minutes: 14, body: m08a }],
  generators: ['gen-char-menu'],
  exercises: [
    {
      id: 'm08-e01',
      kind: 'mcq',
      topic: 'char',
      difficulty: 1,
      title: 'Vad är en char?',
      goal: 'Veta vad char kan lagra.',
      prompt: 'Vilka deklarationer är korrekta? Välj alla som stämmer.',
      options: ["char c = 'x';", 'char c = "x";', "char c = 'xy';", "char c = '7';", "char c = '#';"],
      correct: [0, 3, 4],
      explanation: "char håller exakt ett tecken inom enkla citattecken. '7' är tecknet sju, inte talet.",
    },
    {
      id: 'm08-e02',
      kind: 'mcq',
      topic: 'char',
      difficulty: 1,
      title: 'char eller string',
      goal: 'Välja mellan char och string.',
      prompt: 'Vilken typ passar för ett menyval där spelaren skriver en bokstav, t.ex. a, d eller f?',
      options: ['char', 'string', 'int', 'bool'],
      correct: [0],
    },
    {
      id: 'm08-e03',
      kind: 'predict',
      topic: 'char',
      difficulty: 2,
      title: 'cin läser ett tecken',
      goal: 'Förstå att cin >> char läser ett tecken i taget.',
      prompt: 'Inmatningen är `attack`. Vad skrivs ut?',
      code: cpp`
        char first, second;
        cin >> first >> second;
        cout << first << "-" << second << endl;`,
      stdin: 'attack',
      expected: 'a-t',
      explanation: 'Varje cin >> char läser nästa tecken. Resten av ordet ligger kvar för senare inläsningar.',
    },
    {
      id: 'm08-e04',
      kind: 'predict',
      topic: 'char',
      also: ['ifelse'],
      difficulty: 2,
      title: 'Stort A',
      goal: 'Förstå att stora och små bokstäver är olika tecken.',
      prompt: 'Inmatningen är `A`. Vad skrivs ut?',
      code: cpp`
        char choice;
        cin >> choice;
        if (choice == 'a') {
            cout << "Attack" << endl;
        } else {
            cout << "Ogiltigt val" << endl;
        }`,
      stdin: 'A',
      expected: 'Ogiltigt val',
    },
    {
      id: 'm08-e05',
      kind: 'fix',
      variant: 'syntax',
      topic: 'char',
      difficulty: 1,
      title: 'Fel citattecken i villkor',
      goal: 'Använda enkla citattecken för char.',
      prompt: 'Programmet kompilerar inte. Rätta det så att `q` ger `Avslutar` och allt annat `Fortsätter`.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char choice;
            cin >> choice;
            if (choice == "q") {
                cout << "Avslutar" << endl;
            } else {
                cout << "Fortsätter" << endl;
            }
            return 0;
        }`,
      bugLines: [7],
      stdinHint: 't.ex. q',
      tests: [
        { stdin: 'q', expected: 'Avslutar' },
        { stdin: 'x', expected: 'Fortsätter' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char choice;
            cin >> choice;
            if (choice == 'q') {
                cout << "Avslutar" << endl;
            } else {
                cout << "Fortsätter" << endl;
            }
            return 0;
        }`,
      hints: ['"q" är en sträng. Ett tecken skrivs med enkla citattecken.'],
    },
    {
      id: 'm08-e06',
      kind: 'fill',
      topic: 'char',
      also: ['logik'],
      difficulty: 2,
      title: 'Både stort och litet',
      goal: 'Acceptera både stor och liten bokstav.',
      prompt: "Fyll i så att både 'h' och 'H' ger Läker.",
      code: cpp`
        char choice = 'H';
        if (choice == 'h' ___ choice == ___) {
            cout << "Läker" << endl;
        }`,
      answers: [['||'], ["'H'"]],
      expectedOutput: 'Läker',
    },
    {
      id: 'm08-e07',
      kind: 'order',
      topic: 'char',
      difficulty: 2,
      title: 'Bygg en meny',
      goal: 'Ordna delarna i en menystruktur.',
      prompt: "Sortera raderna så att inmatningen `d` ger `Du försvarar dig`.",
      lines: [
        'char choice;',
        'cin >> choice;',
        "if (choice == 'a') {",
        'cout << "Du attackerar" << endl;',
        "} else if (choice == 'd') {",
        'cout << "Du försvarar dig" << endl;',
        '} else {',
        'cout << "Ogiltigt" << endl;',
        '}',
      ],
      stdin: 'd',
      expectedOutput: 'Du försvarar dig',
    },
    {
      id: 'm08-e08',
      kind: 'mcq',
      topic: 'char',
      difficulty: 3,
      title: 'Tecken som tal',
      goal: 'Förstå att char kan jämföras med < och >.',
      prompt: "Vad gör villkoret `c >= 'a' && c <= 'z'`?",
      options: ['Kontrollerar om c är en liten bokstav a–z', 'Kontrollerar om c är exakt a eller z', 'Kompilerar inte', 'Kontrollerar om c är en siffra'],
      correct: [0],
    },
    {
      id: 'm08-e09',
      kind: 'write',
      topic: 'char',
      also: ['ifelse'],
      difficulty: 2,
      title: 'Stridsmeny',
      goal: 'Skriva en meny med char och if/else if/else.',
      prompt:
        'Läs in ett val. `a` → `Du attackerar!`, `d` → `Du försvarar dig!`, `f` → `Du flyr!`. Allt annat → `Ogiltigt val`. Både små och stora bokstäver ska fungera.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char choice;
            cin >> choice;

            return 0;
        }`,
      stdinHint: 't.ex. a',
      tests: [
        { stdin: 'a', expected: 'Du attackerar!' },
        { stdin: 'A', expected: 'Du attackerar!' },
        { stdin: 'd', expected: 'Du försvarar dig!' },
        { stdin: 'F', expected: 'Du flyr!' },
        { stdin: 'x', expected: 'Ogiltigt val' },
      ],
      requires: [REQ.char, REQ.elseIf],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char choice;
            cin >> choice;
            if (choice == 'a' || choice == 'A') {
                cout << "Du attackerar!" << endl;
            } else if (choice == 'd' || choice == 'D') {
                cout << "Du försvarar dig!" << endl;
            } else if (choice == 'f' || choice == 'F') {
                cout << "Du flyr!" << endl;
            } else {
                cout << "Ogiltigt val" << endl;
            }
            return 0;
        }`,
      hints: ['En else-if-kedja med ett villkor per menyval.', "Varje villkor: choice == 'a' || choice == 'A'", 'Sista else fångar ogiltiga val.'],
    },
    {
      id: 'm08-e10',
      kind: 'write',
      topic: 'char',
      also: ['ifelse', 'operatorer'],
      difficulty: 3,
      title: 'Meny som ändrar värden',
      goal: 'Låta ett menyval ändra variabler.',
      prompt:
        'Spelaren har 50 HP och fienden 40 HP. Läs in ett val:\n\n- `a`: fienden tar 12 skada. Skriv `Fiende: X`\n- `h`: spelaren läker 20. Skriv `Du: X`\n- annat: `Ogiltigt val`',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int health = 50;
            int enemyHealth = 40;
            char choice;
            cin >> choice;

            return 0;
        }`,
      stdinHint: 'a eller h',
      tests: [
        { stdin: 'a', expected: 'Fiende: 28' },
        { stdin: 'h', expected: 'Du: 70' },
        { stdin: 'z', expected: 'Ogiltigt val' },
      ],
      requires: [REQ.char],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int health = 50;
            int enemyHealth = 40;
            char choice;
            cin >> choice;
            if (choice == 'a') {
                enemyHealth -= 12;
                cout << "Fiende: " << enemyHealth << endl;
            } else if (choice == 'h') {
                health += 20;
                cout << "Du: " << health << endl;
            } else {
                cout << "Ogiltigt val" << endl;
            }
            return 0;
        }`,
      hints: ['Ändra variabeln inuti rätt block.', 'enemyHealth -= 12; följt av cout.'],
    },
    {
      id: 'm08-e11',
      kind: 'fix',
      variant: 'logic',
      topic: 'char',
      difficulty: 3,
      title: 'Menyn visar stora bokstäver',
      goal: 'Matcha menyns bokstäver med villkoren.',
      prompt: 'Menyn visar `A - Attack` och `B - Block`. Spelare skriver därför `A` och `B`, men får alltid `Ogiltigt`. Rätta så att både stora och små bokstäver fungerar.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char choice;
            cout << "A - Attack" << endl;
            cout << "B - Block" << endl;
            cin >> choice;
            if (choice == 'a') {
                cout << "Attack" << endl;
            } else if (choice == 'b') {
                cout << "Block" << endl;
            } else {
                cout << "Ogiltigt" << endl;
            }
            return 0;
        }`,
      bugLines: [9, 11],
      stdinHint: 'A eller B',
      tests: [
        { stdin: 'A', expected: 'A - Attack\nB - Block\nAttack' },
        { stdin: 'b', expected: 'A - Attack\nB - Block\nBlock' },
        { stdin: 'B', expected: 'A - Attack\nB - Block\nBlock' },
        { stdin: 'c', expected: 'A - Attack\nB - Block\nOgiltigt' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char choice;
            cout << "A - Attack" << endl;
            cout << "B - Block" << endl;
            cin >> choice;
            if (choice == 'a' || choice == 'A') {
                cout << "Attack" << endl;
            } else if (choice == 'b' || choice == 'B') {
                cout << "Block" << endl;
            } else {
                cout << "Ogiltigt" << endl;
            }
            return 0;
        }`,
      hints: ["'A' och 'a' är olika tecken.", "Lägg till || choice == 'A' i första villkoret.", 'Alternativ: char lower = tolower(choice); och jämför med lower.'],
    },
    {
      id: 'm08-e12',
      kind: 'write',
      topic: 'char',
      also: ['logik'],
      difficulty: 3,
      title: 'Bokstav, siffra eller annat',
      goal: 'Jämföra tecken med intervall.',
      prompt: "Läs in ett tecken. Skriv `Bokstav` om det är a–z eller A–Z, `Siffra` om det är 0–9, annars `Symbol`.",
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char c;
            cin >> c;

            return 0;
        }`,
      stdinHint: 't.ex. g',
      tests: [
        { stdin: 'g', expected: 'Bokstav' },
        { stdin: 'Q', expected: 'Bokstav' },
        { stdin: '7', expected: 'Siffra' },
        { stdin: '#', expected: 'Symbol' },
      ],
      requires: [REQ.and],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char c;
            cin >> c;
            if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z')) {
                cout << "Bokstav" << endl;
            } else if (c >= '0' && c <= '9') {
                cout << "Siffra" << endl;
            } else {
                cout << "Symbol" << endl;
            }
            return 0;
        }`,
      hints: ["Tecken kan jämföras med <= och >=, t.ex. c >= 'a'.", 'Ett intervall kräver två jämförelser med &&.', 'Två intervall för bokstäver kombineras med ||.'],
    },
    {
      id: 'm08-e13',
      kind: 'explain',
      topic: 'char',
      difficulty: 2,
      title: 'Varför fungerade inte A?',
      goal: 'Kunna förklara ett vanligt menyfel.',
      prompt: "En spelare skriver `A` i menyn nedan och får `Ogiltigt val`. Förklara varför, och föreslå två sätt att rätta det.",
      code: cpp`
        cout << "A - Attack" << endl;
        cin >> choice;
        if (choice == 'a') {
            cout << "Attack" << endl;
        } else {
            cout << "Ogiltigt val" << endl;
        }`,
      modelAnswer:
        "'A' och 'a' är två olika tecken (olika teckenkoder), så choice == 'a' är falskt när användaren skriver A. Menyn visar dessutom stora bokstäver, så användaren förväntar sig att A fungerar. Lösning 1: jämför med båda: choice == 'a' || choice == 'A'. Lösning 2: gör om inmatningen till liten bokstav med tolower(choice) innan jämförelsen.",
      checklist: ["'A' och 'a' är olika tecken", 'Menyn och villkoret stämmer inte överens', "Rättning med || choice == 'A'", 'Rättning med tolower'],
    },
    {
      id: 'm08-e14',
      kind: 'review',
      topic: 'char',
      also: ['debugging', 'logik'],
      difficulty: 3,
      title: 'Granska: butiksmeny',
      goal: 'Granska en AI-genererad meny med char.',
      prompt: 'Granska koden. Markera felaktiga rader och välj de påståenden som stämmer.',
      claim: 'Claude: "Menyn hanterar k (köp) och s (sälj), med både stora och små bokstäver, och säger till vid ogiltiga val."',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char choice;
            cin >> choice;
            if (choice == 'k' || 'K') {
                cout << "Köper" << endl;
            } else if (choice == 's' && choice == 'S') {
                cout << "Säljer" << endl;
            } else {
                cout << "Ogiltigt" << endl;
            }
            return 0;
        }`,
      bugLines: [7, 9],
      statements: [
        { text: "Rad 7 är alltid sann, så 'Köper' skrivs för alla inmatningar.", correct: true, why: "'K' ensamt räknas som true." },
        { text: "Rad 9 kan aldrig bli sann, eftersom choice inte kan vara både 's' och 'S'.", correct: true, why: '&& kräver båda samtidigt. Det ska vara ||.' },
        { text: 'Programmet borde använda string i stället för char.', correct: false, why: 'char är rätt val för en bokstav.' },
        { text: 'Det saknas ett else för ogiltiga val.', correct: false, why: 'else finns på rad 11.' },
      ],
      stdinHint: 'k, S eller x',
      tests: [
        { stdin: 'K', expected: 'Köper' },
        { stdin: 's', expected: 'Säljer' },
        { stdin: 'S', expected: 'Säljer' },
        { stdin: 'x', expected: 'Ogiltigt' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char choice;
            cin >> choice;
            if (choice == 'k' || choice == 'K') {
                cout << "Köper" << endl;
            } else if (choice == 's' || choice == 'S') {
                cout << "Säljer" << endl;
            } else {
                cout << "Ogiltigt" << endl;
            }
            return 0;
        }`,
    },
  ],
};

export const m09: Module = {
  id: 'm09',
  level: 1,
  number: 9,
  title: 'While-loopar',
  topic: 'while',
  focus: true,
  summary: 'Villkor, iterationer, räknare, oändliga loopar, while(true), flera villkor och menyer i loopar.',
  lessons: [
    { id: 'm09-l1', title: 'while: grunderna', minutes: 15, body: m09a },
    { id: 'm09-l2', title: 'Räknare, nedräkning och oändliga loopar', minutes: 12, body: m09b },
    { id: 'm09-l3', title: 'Flera villkor och if inuti loopar', minutes: 15, body: m09c },
  ],
  generators: ['gen-while-count', 'gen-while-battle', 'gen-while-iterations'],
  exercises: [
    {
      id: 'm09-v01',
      kind: 'visualize',
      topic: 'while',
      difficulty: 1,
      title: 'Steg för steg: räkna till 3',
      goal: 'Se hur villkoret kontrolleras före varje iteration.',
      prompt: 'Tryck på Nästa steg och följ hur villkor, variabler och output förändras.',
      ...vizCountUp(),
    },
    {
      id: 'm09-v02',
      kind: 'visualize',
      topic: 'while',
      difficulty: 2,
      title: 'Steg för steg: minska först',
      goal: 'Se hur ordningen i kroppen påverkar outputen.',
      prompt: 'Här minskas timer innan utskriften. Förutse vad som skrivs ut.',
      ...vizCountdown(),
    },
    {
      id: 'm09-v03',
      kind: 'visualize',
      topic: 'while',
      difficulty: 2,
      title: 'Steg för steg: hälsan blir negativ',
      goal: 'Förstå att villkoret bara kontrolleras i början av varje iteration.',
      prompt: 'Följ loopen och se när den faktiskt avslutas.',
      ...vizNegativeHp(),
    },
    {
      id: 'm09-v04',
      kind: 'visualize',
      topic: 'while',
      also: ['logik'],
      difficulty: 3,
      title: 'Steg för steg: strid',
      goal: 'Följa en loop med två villkor och ett if inuti.',
      prompt: 'Följ striden runda för runda.',
      ...vizBattle(),
    },
    {
      id: 'm09-v05',
      kind: 'visualize',
      topic: 'while',
      also: ['char'],
      difficulty: 3,
      title: 'Steg för steg: meny i en loop',
      goal: 'Se hur en meny läser nya val varje varv.',
      prompt: 'Inmatningen är `k x k q`. Följ hur choice och potions ändras.',
      ...vizMenu(),
    },
    {
      id: 'm09-e01',
      kind: 'mcq',
      topic: 'while',
      difficulty: 1,
      title: 'När kontrolleras villkoret?',
      goal: 'Veta när while kontrollerar sitt villkor.',
      prompt: 'När kontrolleras villkoret i en while-loop?',
      options: ['Bara en gång, innan loopen börjar', 'Före varje iteration', 'Efter varje rad i kroppen', 'Bara när variabeln ändras'],
      correct: [1],
    },
    {
      id: 'm09-e02',
      kind: 'predict',
      topic: 'while',
      difficulty: 1,
      title: 'Enkel räknare',
      goal: 'Förutse output från en enkel while-loop.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int i = 2;
        while (i <= 8) {
            cout << i << " ";
            i += 2;
        }
        cout << endl;`,
      expected: '2 4 6 8',
    },
    {
      id: 'm09-e03',
      kind: 'predict',
      topic: 'while',
      difficulty: 2,
      title: 'Inuti eller utanför',
      goal: 'Skilja på kod inuti och efter loopen.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int gold = 0;
        int day = 1;
        while (day <= 3) {
            gold += 10;
            day++;
        }
        cout << "Dag " << day << ": " << gold << " guld" << endl;`,
      expected: 'Dag 4: 30 guld',
      explanation: 'Utskriften står efter loopen och körs en gång. day är 4 när loopen slutar.',
    },
    {
      id: 'm09-e04',
      kind: 'predict',
      topic: 'while',
      difficulty: 2,
      title: 'Noll iterationer',
      goal: 'Förstå att kroppen kan köras noll gånger.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int arrows = 0;
        while (arrows > 0) {
            cout << "Skjuter" << endl;
            arrows--;
        }
        cout << "Slut på pilar" << endl;`,
      expected: 'Slut på pilar',
    },
    {
      id: 'm09-e05',
      kind: 'mcq',
      topic: 'while',
      difficulty: 2,
      title: 'Antal iterationer',
      goal: 'Räkna iterationer.',
      prompt: 'Hur många gånger körs kroppen?',
      code: cpp`
        int x = 10;
        while (x > 1) {
            x = x / 2;
        }`,
      options: ['2', '3', '4', '5'],
      correct: [1],
      explanation: '10 → 5 → 2 → 1. Tre iterationer. Sedan är 1 > 1 falskt.',
    },
    {
      id: 'm09-e06',
      kind: 'mcq',
      topic: 'while',
      difficulty: 2,
      title: 'Oändlig loop',
      goal: 'Känna igen en oändlig loop.',
      prompt: 'Vilken loop är oändlig? Välj alla som stämmer.',
      options: [
        'int hp = 10; while (hp > 0) { hp -= 3; }',
        'int hp = 10; while (hp > 0) { hp += 3; }',
        'int hp = 10; while (hp > 0) { cout << hp; }',
        'int hp = 10; while (hp != 0) { hp -= 3; }',
      ],
      correct: [1, 2, 3],
      explanation: 'hp += 3 går åt fel håll, utan förändring ändras aldrig villkoret, och 10 → 7 → 4 → 1 → -2 hoppar förbi exakt 0.',
    },
    {
      id: 'm09-e07',
      kind: 'trace',
      topic: 'while',
      difficulty: 2,
      title: 'Spåra en summa',
      goal: 'Följa en summa genom flera iterationer.',
      prompt: 'Ange värdena efter varje iteration (direkt efter rad 5 varje varv).',
      code: cpp`
        int round = 1;
        int total = 0;
        while (round <= 3) {
            total += round * 5;
            round++;
        }`,
      rows: [
        { label: 'Iteration 1', variable: 'total', answer: '5' },
        { label: 'Iteration 2', variable: 'total', answer: '15' },
        { label: 'Iteration 3', variable: 'total', answer: '30' },
        { label: 'Efter rad 6', variable: 'round', answer: '4' },
      ],
    },
    {
      id: 'm09-e08',
      kind: 'fill',
      topic: 'while',
      difficulty: 1,
      title: 'Fyll i loopen',
      goal: 'Skriva villkor och förändring i en while-loop.',
      prompt: 'Fyll i så att programmet skriver 5 4 3 2 1.',
      code: cpp`
        int n = 5;
        while (n ___ 0) {
            cout << n << " ";
            ___;
        }
        cout << endl;`,
      answers: [['>', '>= 1'], ['n--', '--n', 'n -= 1', 'n = n - 1']],
      expectedOutput: '5 4 3 2 1',
    },
    {
      id: 'm09-e09',
      kind: 'order',
      topic: 'while',
      difficulty: 2,
      title: 'Sortera nedräkningen',
      goal: 'Ordna startvärde, villkor, kropp och förändring.',
      prompt: 'Sortera så att utskriften blir `3 2 1 Start!`.',
      lines: ['int t = 3;', 'while (t > 0) {', 'cout << t << " ";', 't--;', '}', 'cout << "Start!" << endl;'],
      expectedOutput: '3 2 1 Start!',
    },
    {
      id: 'm09-e10',
      kind: 'fix',
      variant: 'logic',
      topic: 'while',
      difficulty: 2,
      title: 'Loopen tar aldrig slut',
      goal: 'Rätta en oändlig loop.',
      prompt: 'Programmet ska skriva `Vila 1` till `Vila 3` och sedan `Utvilad`. Det fastnar i en oändlig loop. Rätta det.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int night = 1;
            while (night <= 3) {
                cout << "Vila " << night << endl;
            }
            cout << "Utvilad" << endl;
            return 0;
        }`,
      bugLines: [6, 7, 8],
      tests: [{ expected: 'Vila 1\nVila 2\nVila 3\nUtvilad' }],
      requires: [REQ.while],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int night = 1;
            while (night <= 3) {
                cout << "Vila " << night << endl;
                night++;
            }
            cout << "Utvilad" << endl;
            return 0;
        }`,
      hints: ['Vilken rad ska göra att villkoret till slut blir falskt?', 'night ändras aldrig.', 'Lägg till night++; inuti loopen.'],
    },
    {
      id: 'm09-e11',
      kind: 'fix',
      variant: 'logic',
      topic: 'while',
      also: ['logik'],
      difficulty: 3,
      title: 'Striden slutar inte',
      goal: 'Rätta ett loopvillkor med fel logisk operator.',
      prompt: 'Striden ska pågå så länge **båda** lever. Nu fortsätter den efter att fienden besegrats och skriver negativa värden. Rätta det.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hero = 30;
            int orc = 20;
            while (hero > 0 || orc > 0) {
                orc -= 8;
                hero -= 3;
                cout << hero << " " << orc << endl;
            }
            return 0;
        }`,
      bugLines: [7],
      tests: [{ expected: '27 12\n24 4\n21 -4' }],
      requires: [REQ.and],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hero = 30;
            int orc = 20;
            while (hero > 0 && orc > 0) {
                orc -= 8;
                hero -= 3;
                cout << hero << " " << orc << endl;
            }
            return 0;
        }`,
      hints: ['Fråga: när ska loopen FORTSÄTTA?', 'Båda ska leva → båda villkoren måste vara sanna.', 'Byt || mot &&.'],
    },
    {
      id: 'm09-e12',
      kind: 'fix',
      variant: 'logic',
      topic: 'while',
      difficulty: 3,
      title: 'Summan nollställs',
      goal: 'Upptäcka en variabel som deklareras på fel ställe.',
      prompt: 'Programmet ska summera guld från tre kistor (10, 20, 30) och skriva `Totalt: 60`. Det skriver `Totalt: 0`. Rätta det.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int chest = 1;
            int total = 0;
            while (chest <= 3) {
                int total = 0;
                total += chest * 10;
                chest++;
            }
            cout << "Totalt: " << total << endl;
            return 0;
        }`,
      bugLines: [8],
      tests: [{ expected: 'Totalt: 60' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int chest = 1;
            int total = 0;
            while (chest <= 3) {
                total += chest * 10;
                chest++;
            }
            cout << "Totalt: " << total << endl;
            return 0;
        }`,
      hints: ['Hur många variabler heter total?', 'Raden int total = 0; inuti loopen skapar en NY variabel varje varv.', 'Ta bort rad 8.'],
      explanation: 'Den inre total döljer den yttre. Den yttre förblir 0 och det är den som skrivs ut.',
    },
    {
      id: 'm09-e13',
      kind: 'write',
      topic: 'while',
      difficulty: 1,
      title: 'Nedräkning',
      goal: 'Skriva en enkel while-loop.',
      prompt: 'Läs in ett tal n. Använd en while-loop för att skriva ut n, n−1, … 1 på varsin rad, och sedan `Start!`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int n;
            cin >> n;

            return 0;
        }`,
      stdinHint: 't.ex. 3',
      tests: [
        { stdin: '3', expected: '3\n2\n1\nStart!' },
        { stdin: '1', expected: '1\nStart!' },
        { stdin: '0', expected: 'Start!' },
      ],
      requires: [REQ.while],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int n;
            cin >> n;
            while (n > 0) {
                cout << n << endl;
                n--;
            }
            cout << "Start!" << endl;
            return 0;
        }`,
      hints: ['Loopen ska fortsätta så länge n är större än 0.', 'Minska n i varje varv.', 'Start! skrivs efter loopen.'],
    },
    {
      id: 'm09-e14',
      kind: 'write',
      topic: 'while',
      also: ['operatorer'],
      difficulty: 2,
      title: 'Spara till svärdet',
      goal: 'Använda en räknare och en summa i samma loop.',
      prompt:
        'Spelaren tjänar ett fast antal guld per dag och vill köpa ett svärd. Läs in guld per dag och svärdets pris. Använd en while-loop som lägger till guld dag för dag tills det räcker. Skriv ut `Dagar: X` och `Guld: Y`.\n\nExempel: `15 50` → 4 dagar och 60 guld.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int perDay, price;
            cin >> perDay >> price;

            return 0;
        }`,
      stdinHint: 'guld-per-dag pris',
      tests: [
        { stdin: '15 50', expected: 'Dagar: 4\nGuld: 60' },
        { stdin: '10 50', expected: 'Dagar: 5\nGuld: 50' },
        { stdin: '100 30', expected: 'Dagar: 1\nGuld: 100' },
      ],
      requires: [REQ.while],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int perDay, price;
            cin >> perDay >> price;
            int gold = 0;
            int days = 0;
            while (gold < price) {
                gold += perDay;
                days++;
            }
            cout << "Dagar: " << days << endl;
            cout << "Guld: " << gold << endl;
            return 0;
        }`,
      hints: ['Två variabler behövs: gold och days, båda börjar på 0.', 'Loopen fortsätter så länge guldet INTE räcker.', 'while (gold < price) { gold += perDay; days++; }'],
    },
    {
      id: 'm09-e15',
      kind: 'write',
      topic: 'while',
      also: ['logik', 'ifelse'],
      difficulty: 3,
      title: 'Stridsloop',
      goal: 'Skriva en loop med två villkor och if inuti.',
      prompt:
        'Hjälten har 30 HP och slår 9. Draken har HP enligt inmatningen och slår 7. Varje runda: hjälten slår först. Om draken lever slår den tillbaka. Skriv varje runda som `Runda R: hjälte H, drake D`. Efter striden: `Seger!` eller `Nederlag!`.\n\nExempel för `20`:\n\n```output\nRunda 1: hjälte 23, drake 11\nRunda 2: hjälte 16, drake 2\nRunda 3: hjälte 16, drake -7\nSeger!\n```',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hero = 30;
            int dragon;
            cin >> dragon;

            return 0;
        }`,
      stdinHint: 'drakens HP, t.ex. 20',
      tests: [
        { stdin: '20', expected: 'Runda 1: hjälte 23, drake 11\nRunda 2: hjälte 16, drake 2\nRunda 3: hjälte 16, drake -7\nSeger!' },
        { stdin: '9', expected: 'Runda 1: hjälte 30, drake 0\nSeger!' },
        {
          stdin: '60',
          expected:
            'Runda 1: hjälte 23, drake 51\nRunda 2: hjälte 16, drake 42\nRunda 3: hjälte 9, drake 33\nRunda 4: hjälte 2, drake 24\nRunda 5: hjälte -5, drake 15\nNederlag!',
        },
      ],
      requires: [REQ.while, REQ.and],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hero = 30;
            int dragon;
            cin >> dragon;
            int round = 1;
            while (hero > 0 && dragon > 0) {
                dragon -= 9;
                if (dragon > 0) {
                    hero -= 7;
                }
                cout << "Runda " << round << ": hjälte " << hero << ", drake " << dragon << endl;
                round++;
            }
            if (hero > 0) {
                cout << "Seger!" << endl;
            } else {
                cout << "Nederlag!" << endl;
            }
            return 0;
        }`,
      hints: [
        'Villkoret: striden fortsätter så länge båda lever.',
        'Inuti loopen: drake -= 9, sedan if (dragon > 0) hero -= 7.',
        'En räknare round som ökar varje varv.',
        'Efter loopen: if (hero > 0) Seger annars Nederlag.',
      ],
    },
    {
      id: 'm09-e16',
      kind: 'write',
      topic: 'while',
      also: ['char', 'ifelse'],
      difficulty: 3,
      title: 'Drycksbutiken',
      goal: 'Bygga en meny som upprepas med while.',
      prompt:
        'Spelaren har guld enligt första inmatningen. Sedan kommer val i en loop: `k` köper en dryck för 20 guld (`Köpt!` eller `För lite guld`), `q` avslutar, allt annat ger `Okänt val`. Efter loopen: `Drycker: X, guld: Y`.\n\nExempel `50 k k k q`:\n\n```output\nKöpt!\nKöpt!\nFör lite guld\nDrycker: 2, guld: 10\n```',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int gold;
            cin >> gold;
            int potions = 0;
            char choice = ' ';

            return 0;
        }`,
      stdinHint: 'guld och val, t.ex. 50 k k k q',
      tests: [
        { stdin: '50 k k k q', expected: 'Köpt!\nKöpt!\nFör lite guld\nDrycker: 2, guld: 10' },
        { stdin: '20 x k q', expected: 'Okänt val\nKöpt!\nDrycker: 1, guld: 0' },
        { stdin: '100 q', expected: 'Drycker: 0, guld: 100' },
      ],
      requires: [REQ.while],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int gold;
            cin >> gold;
            int potions = 0;
            char choice = ' ';
            while (choice != 'q') {
                cin >> choice;
                if (choice == 'k') {
                    if (gold >= 20) {
                        gold -= 20;
                        potions++;
                        cout << "Köpt!" << endl;
                    } else {
                        cout << "För lite guld" << endl;
                    }
                } else if (choice != 'q') {
                    cout << "Okänt val" << endl;
                }
            }
            cout << "Drycker: " << potions << ", guld: " << gold << endl;
            return 0;
        }`,
      hints: [
        "Loopen fortsätter så länge choice inte är 'q'.",
        'Läs in choice först i varje varv.',
        "För att 'q' inte ska ge 'Okänt val': else if (choice != 'q').",
        'Köp: ett nästlat if som kontrollerar guldet.',
      ],
    },
    {
      id: 'm09-e17',
      kind: 'write',
      topic: 'while',
      also: ['logik'],
      difficulty: 3,
      title: 'Validera inmatning',
      goal: 'Använda while för att fråga igen tills inmatningen är giltig.',
      prompt:
        'Läs in en svårighetsgrad. Så länge den inte är 1, 2 eller 3: skriv `Ogiltigt` och läs in igen. Skriv sedan `Vald: X`.\n\nExempel `7 0 2` →\n\n```output\nOgiltigt\nOgiltigt\nVald: 2\n```',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int level;
            cin >> level;

            return 0;
        }`,
      stdinHint: 't.ex. 7 0 2',
      tests: [
        { stdin: '7 0 2', expected: 'Ogiltigt\nOgiltigt\nVald: 2' },
        { stdin: '3', expected: 'Vald: 3' },
        { stdin: '4 1', expected: 'Ogiltigt\nVald: 1' },
      ],
      requires: [REQ.while],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int level;
            cin >> level;
            while (level < 1 || level > 3) {
                cout << "Ogiltigt" << endl;
                cin >> level;
            }
            cout << "Vald: " << level << endl;
            return 0;
        }`,
      hints: ['När är inmatningen OGILTIG? För låg eller för hög.', 'while (level < 1 || level > 3)', 'Läs in igen inuti loopen.'],
    },
    {
      id: 'm09-e18',
      kind: 'write',
      topic: 'while',
      also: ['break'],
      difficulty: 3,
      title: 'Huvudmeny med while(true)',
      goal: 'Använda while(true) och break för en meny.',
      prompt:
        'Gör en meny i `while (true)`. Läs in ett tal: `1` → `Utforskar`, `2` → `Vilar`, `0` → avsluta loopen med break, annat → `Okänt`. Efter loopen: `Spelet avslutat`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int choice;

            return 0;
        }`,
      stdinHint: 't.ex. 1 2 5 0',
      tests: [
        { stdin: '1 2 5 0', expected: 'Utforskar\nVilar\nOkänt\nSpelet avslutat' },
        { stdin: '0', expected: 'Spelet avslutat' },
      ],
      requires: [{ pattern: '\\bwhile\\s*\\(\\s*true\\s*\\)', label: 'Använder while (true)' }, REQ.break],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int choice;
            while (true) {
                cin >> choice;
                if (choice == 0) {
                    break;
                } else if (choice == 1) {
                    cout << "Utforskar" << endl;
                } else if (choice == 2) {
                    cout << "Vilar" << endl;
                } else {
                    cout << "Okänt" << endl;
                }
            }
            cout << "Spelet avslutat" << endl;
            return 0;
        }`,
      hints: ['while (true) { ... }', 'Läs in valet först i loopen.', 'if (choice == 0) { break; }'],
    },
    {
      id: 'm09-e19',
      kind: 'explain',
      topic: 'while',
      difficulty: 2,
      title: 'Förklara loopen',
      goal: 'Beskriva en loop med egna ord: start, villkor, förändring, slut.',
      prompt: 'Förklara vad loopen gör, hur många gånger den körs och vad som skrivs ut.',
      code: cpp`
        int hp = 100;
        int turns = 0;
        while (hp > 50) {
            hp -= 20;
            turns++;
        }
        cout << turns << " " << hp << endl;`,
      modelAnswer:
        'hp startar på 100 och turns på 0. Loopen fortsätter så länge hp är större än 50. Varje varv minskar hp med 20 och turns ökar med 1. Värden: 100 → 80 → 60 → 40. Efter tre varv är hp 40 och villkoret 40 > 50 är falskt, så loopen slutar. Utskriften blir "3 40".',
      checklist: ['Startvärden', 'Villkoret och när det blir falskt', 'Vad som ändras varje varv', 'Antal iterationer (3)', 'Utskriften 3 40'],
    },
    {
      id: 'm09-e20',
      kind: 'review',
      topic: 'while',
      also: ['debugging'],
      difficulty: 4,
      title: 'Granska: regenerering',
      goal: 'Granska en AI-skriven loop med flera fel.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Spelaren regenererar 15 HP per tur tills hon når max (100). HP får aldrig överstiga max. Programmet skriver ut antal turer."',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hp;
            cin >> hp;
            int turns = 0;
            while (hp < 100) {
                hp += 15;
            }
            cout << "Turer: " << turns << endl;
            cout << "HP: " << hp << endl;
            return 0;
        }`,
      bugLines: [9, 10],
      statements: [
        { text: 'turns ökas aldrig, så det står alltid "Turer: 0".', correct: true, why: 'turns++ saknas i loopen.' },
        { text: 'HP kan bli större än 100.', correct: true, why: 'Från t.ex. 90 blir det 105. HP måste begränsas till 100.' },
        { text: 'Loopen är oändlig.', correct: false, why: 'hp ökar varje varv, så villkoret blir till slut falskt.' },
        { text: 'Villkoret borde vara hp <= 100.', correct: false, why: 'Då skulle loopen köra ett varv till när hp redan är 100.' },
      ],
      stdinHint: 'start-HP, t.ex. 60',
      tests: [
        { stdin: '60', expected: 'Turer: 3\nHP: 100' },
        { stdin: '100', expected: 'Turer: 0\nHP: 100' },
        { stdin: '90', expected: 'Turer: 1\nHP: 100' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hp;
            cin >> hp;
            int turns = 0;
            while (hp < 100) {
                hp += 15;
                turns++;
            }
            if (hp > 100) {
                hp = 100;
            }
            cout << "Turer: " << turns << endl;
            cout << "HP: " << hp << endl;
            return 0;
        }`,
    },
  ],
};
