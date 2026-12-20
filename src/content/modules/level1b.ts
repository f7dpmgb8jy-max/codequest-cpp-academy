import type { Module } from '../types';
import { cpp, REQ } from '../helpers';
import m05a from '../lessons/m05-1.md?raw';
import m06a from '../lessons/m06-1.md?raw';
import m06b from '../lessons/m06-2.md?raw';
import m07a from '../lessons/m07-1.md?raw';
import m07b from '../lessons/m07-2.md?raw';

export const m05: Module = {
  id: 'm05',
  level: 1,
  number: 5,
  title: 'Jämförelseoperatorer',
  topic: 'jamforelse',
  summary: '== != > < >= <=, = kontra ==, true/false och gränsvärden.',
  lessons: [{ id: 'm05-l1', title: 'Jämförelseoperatorer', minutes: 10, body: m05a }],
  generators: ['gen-compare'],
  exercises: [
    {
      id: 'm05-e01',
      kind: 'mcq',
      topic: 'jamforelse',
      difficulty: 1,
      title: 'Sant eller falskt?',
      goal: 'Räkna ut jämförelser till true eller false.',
      prompt: '`int gold = 25;` Vilka uttryck är `true`? Välj alla som stämmer.',
      options: ['gold > 25', 'gold >= 25', 'gold != 30', 'gold == 25', 'gold < 20'],
      correct: [1, 2, 3],
    },
    {
      id: 'm05-e02',
      kind: 'mcq',
      topic: 'jamforelse',
      difficulty: 1,
      title: '= eller ==',
      goal: 'Skilja på tilldelning och jämförelse.',
      prompt: 'Vilken rad **jämför** om spelarens level är 10?',
      options: ['level = 10', 'level == 10', 'level => 10', 'level := 10'],
      correct: [1],
    },
    {
      id: 'm05-e03',
      kind: 'predict',
      topic: 'jamforelse',
      difficulty: 2,
      title: 'bool skrivs ut som 1 och 0',
      goal: 'Veta hur bool skrivs ut med cout.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int hp = 0;
        bool dead = hp <= 0;
        cout << dead << endl;
        cout << (hp > 0) << endl;`,
      expected: '1\n0',
    },
    {
      id: 'm05-e04',
      kind: 'mcq',
      topic: 'jamforelse',
      difficulty: 2,
      title: 'Gränsvärde: köpa exakt',
      goal: 'Välja rätt operator vid ett gränsvärde.',
      prompt: 'Ett svärd kostar `price`. Spelaren ska kunna köpa det även när hon har **exakt** rätt summa. Vilket villkor är rätt?',
      options: ['gold > price', 'gold >= price', 'gold == price', 'price > gold'],
      correct: [1],
      explanation: 'Med > kan man inte köpa när gold == price. >= tar med gränsvärdet.',
    },
    {
      id: 'm05-e05',
      kind: 'mcq',
      topic: 'jamforelse',
      difficulty: 2,
      title: 'När dör spelaren?',
      goal: 'Formulera ett villkor med rätt gräns.',
      prompt: 'Spelaren är besegrad när hälsan är 0 **eller lägre**. Vilket villkor stämmer?',
      options: ['health < 0', 'health <= 0', 'health == 0', 'health != 0'],
      correct: [1],
      explanation: 'health == 0 missar fallet att skadan tar hälsan under noll, t.ex. -5.',
    },
    {
      id: 'm05-e06',
      kind: 'predict',
      topic: 'jamforelse',
      also: ['char'],
      difficulty: 2,
      title: 'Jämföra tecken',
      goal: 'Förstå att stora och små bokstäver är olika.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        char c = 'A';
        cout << (c == 'A') << (c == 'a') << (c != 'b') << endl;`,
      expected: '101',
    },
    {
      id: 'm05-e07',
      kind: 'fix',
      variant: 'logic',
      topic: 'jamforelse',
      also: ['ifelse'],
      difficulty: 2,
      title: 'Tilldelning i villkoret',
      goal: 'Upptäcka = där det ska vara ==.',
      prompt: 'Programmet ska skriva `Exakt level 5!` bara när level är 5. Med inmatningen `3` skriver det ändå `Exakt level 5!`. Hitta och rätta felet.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int level;
            cin >> level;
            if (level = 5) {
                cout << "Exakt level 5!" << endl;
            }
            cout << "Klar" << endl;
            return 0;
        }`,
      bugLines: [7],
      stdinHint: 't.ex. 3',
      tests: [
        { stdin: '3', expected: 'Klar' },
        { stdin: '5', expected: 'Exakt level 5!\nKlar' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int level;
            cin >> level;
            if (level == 5) {
                cout << "Exakt level 5!" << endl;
            }
            cout << "Klar" << endl;
            return 0;
        }`,
      hints: ['= sätter ett värde, == jämför.', 'Rad 7.'],
    },
    {
      id: 'm05-e08',
      kind: 'fill',
      topic: 'jamforelse',
      difficulty: 2,
      title: 'Bygg villkor',
      goal: 'Välja jämförelseoperator utifrån en regel.',
      prompt: 'Fyll i operatorerna: `canEnter` ska vara sant om level är minst 10, `isBoss` om enemyType är exakt 3.',
      code: cpp`
        int level = 12;
        int enemyType = 3;
        bool canEnter = level ___ 10;
        bool isBoss = enemyType ___ 3;
        cout << canEnter << isBoss << endl;`,
      answers: [['>='], ['==']],
      expectedOutput: '11',
    },
    {
      id: 'm05-e09',
      kind: 'write',
      topic: 'jamforelse',
      also: ['io'],
      difficulty: 2,
      title: 'Kan du köpa?',
      goal: 'Spara resultatet av jämförelser i bool-variabler.',
      prompt:
        'Läs in guld och pris. Skriv ut tre rader med 1 eller 0:\n\n```output\nRåd: 1\nExakt: 0\nÖver: 1\n```\n\n- Råd: guldet räcker (minst priset)\n- Exakt: guldet är exakt lika med priset\n- Över: guldet är strikt mer än priset\n\n(exempel för inmatningen `50 30`)',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int gold, price;
            cin >> gold >> price;

            return 0;
        }`,
      stdinHint: 'guld pris',
      tests: [
        { stdin: '50 30', expected: 'Råd: 1\nExakt: 0\nÖver: 1' },
        { stdin: '30 30', expected: 'Råd: 1\nExakt: 1\nÖver: 0' },
        { stdin: '10 30', expected: 'Råd: 0\nExakt: 0\nÖver: 0' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int gold, price;
            cin >> gold >> price;
            bool canAfford = gold >= price;
            bool exact = gold == price;
            bool more = gold > price;
            cout << "Råd: " << canAfford << endl;
            cout << "Exakt: " << exact << endl;
            cout << "Över: " << more << endl;
            return 0;
        }`,
      hints: ['bool canAfford = gold >= price;', 'Testa gränsfallet där gold == price.', 'Om du skriver jämförelsen direkt i cout behövs parenteser.'],
    },
  ],
};

export const m06: Module = {
  id: 'm06',
  level: 1,
  number: 6,
  title: 'If, else if och else',
  topic: 'ifelse',
  focus: true,
  summary: 'Villkor, kedjor, ordning, nästlade if och att förutse vilken kod som körs.',
  lessons: [
    { id: 'm06-l1', title: 'if, else if och else', minutes: 15, body: m06a },
    { id: 'm06-l2', title: 'Att förutse vilken kod som körs', minutes: 10, body: m06b },
  ],
  generators: ['gen-if-chain', 'gen-if-separate'],
  exercises: [
    {
      id: 'm06-e01',
      kind: 'predict',
      topic: 'ifelse',
      difficulty: 1,
      title: 'Körs blocket?',
      goal: 'Avgöra om ett if-block körs.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int health = 60;
        if (health < 50) {
            cout << "Skadad" << endl;
        }
        cout << "Fortsätt" << endl;`,
      expected: 'Fortsätt',
    },
    {
      id: 'm06-e02',
      kind: 'predict',
      topic: 'ifelse',
      difficulty: 1,
      title: 'if eller else',
      goal: 'Förstå att exakt ett av if/else körs.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int gold = 25;
        int price = 25;
        if (gold > price) {
            cout << "Köpt" << endl;
        } else {
            cout << "Inte råd" << endl;
        }`,
      expected: 'Inte råd',
      explanation: '25 > 25 är falskt, så else körs. (Med >= hade köpet gått igenom.)',
    },
    {
      id: 'm06-e03',
      kind: 'predict',
      topic: 'ifelse',
      difficulty: 2,
      title: 'Hälsostatus',
      goal: 'Följa en else-if-kedja uppifrån och ned.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int hp = 25;
        if (hp > 75) {
            cout << "Pigg" << endl;
        } else if (hp > 25) {
            cout << "Skadad" << endl;
        } else if (hp > 0) {
            cout << "Kritisk" << endl;
        } else {
            cout << "Besegrad" << endl;
        }`,
      expected: 'Kritisk',
      explanation: '25 > 75 nej, 25 > 25 nej (lika är inte större), 25 > 0 ja → Kritisk.',
    },
    {
      id: 'm06-e04',
      kind: 'predict',
      topic: 'ifelse',
      difficulty: 2,
      title: 'Separata if',
      goal: 'Förstå att separata if-satser kontrolleras var för sig.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int level = 7;
        if (level >= 3) {
            cout << "A";
        }
        if (level >= 5) {
            cout << "B";
        }
        if (level >= 10) {
            cout << "C";
        }
        cout << endl;`,
      expected: 'AB',
    },
    {
      id: 'm06-e05',
      kind: 'predict',
      topic: 'ifelse',
      difficulty: 2,
      title: 'Samma villkor i en kedja',
      goal: 'Jämföra en else-if-kedja med separata if.',
      prompt: 'Samma villkor som förra uppgiften, men nu i en kedja. Vad skrivs ut?',
      code: cpp`
        int level = 7;
        if (level >= 3) {
            cout << "A";
        } else if (level >= 5) {
            cout << "B";
        } else if (level >= 10) {
            cout << "C";
        }
        cout << endl;`,
      expected: 'A',
      explanation: 'I en kedja körs bara det första sanna blocket. Resten hoppas över.',
    },
    {
      id: 'm06-e06',
      kind: 'predict',
      topic: 'ifelse',
      difficulty: 3,
      title: 'Variabel ändras mellan villkoren',
      goal: 'Ta hänsyn till att tidigare block ändrar variabler.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int gold = 40;
        if (gold < 50) {
            gold += 20;
            cout << "Bonus ";
        }
        if (gold >= 50) {
            cout << "Rik ";
        } else {
            cout << "Fattig ";
        }
        cout << gold << endl;`,
      expected: 'Bonus Rik 60',
    },
    {
      id: 'm06-e07',
      kind: 'predict',
      topic: 'ifelse',
      difficulty: 3,
      title: 'Nästlade villkor',
      goal: 'Följa ett nästlat if.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        bool hasKey = true;
        int level = 4;
        if (hasKey) {
            if (level >= 5) {
                cout << "Dörren öppnas" << endl;
            } else {
                cout << "För låg level" << endl;
            }
        } else {
            cout << "Låst" << endl;
        }`,
      expected: 'För låg level',
    },
    {
      id: 'm06-e08',
      kind: 'mcq',
      topic: 'ifelse',
      difficulty: 3,
      title: 'Semikolon efter if',
      goal: 'Känna igen felet if (...);',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int hp = 80;
        if (hp < 10); {
            cout << "Kritiskt!" << endl;
        }`,
      options: ['Ingenting', 'Kritiskt!', 'Kompileringsfel', 'Programmet kraschar'],
      correct: [1],
      explanation: 'Semikolonet avslutar if-satsen. Blocket { } står då fristående och körs alltid.',
    },
    {
      id: 'm06-e09',
      kind: 'mcq',
      topic: 'ifelse',
      difficulty: 3,
      title: 'Fel ordning',
      goal: 'Förstå att det mest specifika villkoret ska stå först.',
      prompt: 'Vilka poäng ger någonsin utskriften "Legendarisk"?',
      code: cpp`
        if (score >= 50) {
            cout << "Bra";
        } else if (score >= 90) {
            cout << "Legendarisk";
        }`,
      options: ['Alla från 90 och uppåt', 'Bara exakt 90', 'Inga – villkoret nås aldrig när det är sant', 'Alla från 50 och uppåt'],
      correct: [2],
      explanation: 'Alla poäng ≥ 90 är också ≥ 50 och fångas av första villkoret. Byt plats på villkoren.',
    },
    {
      id: 'm06-e10',
      kind: 'fix',
      variant: 'logic',
      topic: 'ifelse',
      difficulty: 3,
      title: 'Rangordning i fel ordning',
      goal: 'Rätta ordningen i en else-if-kedja.',
      prompt: 'Rang: 1000+ XP = `Guld`, 500–999 = `Silver`, annars `Brons`. Programmet ger aldrig Guld. Rätta det.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int xp;
            cin >> xp;
            if (xp >= 500) {
                cout << "Silver" << endl;
            } else if (xp >= 1000) {
                cout << "Guld" << endl;
            } else {
                cout << "Brons" << endl;
            }
            return 0;
        }`,
      bugLines: [7, 9],
      stdinHint: 't.ex. 1200',
      tests: [
        { stdin: '1200', expected: 'Guld' },
        { stdin: '1000', expected: 'Guld' },
        { stdin: '999', expected: 'Silver' },
        { stdin: '500', expected: 'Silver' },
        { stdin: '499', expected: 'Brons' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int xp;
            cin >> xp;
            if (xp >= 1000) {
                cout << "Guld" << endl;
            } else if (xp >= 500) {
                cout << "Silver" << endl;
            } else {
                cout << "Brons" << endl;
            }
            return 0;
        }`,
      hints: ['Vad händer med xp = 1200 i första villkoret?', 'Det högsta kravet måste kontrolleras först.', 'Byt plats på villkoren (och utskrifterna).'],
    },
    {
      id: 'm06-e11',
      kind: 'fix',
      variant: 'syntax',
      topic: 'ifelse',
      difficulty: 2,
      title: 'else utan if',
      goal: 'Rätta syntaxfel i en if/else-struktur.',
      prompt: 'Programmet ska skriva `Vinst` om score är minst 100, annars `Förlust`. Det kompilerar inte. Rätta felen.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int score;
            cin >> score;
            if (score >= 100) {
                cout << "Vinst" << endl;
            }}
            else {
                cout << "Förlust" << endl;
            }
            return 0;
        }`,
      bugLines: [9],
      stdinHint: 't.ex. 120',
      tests: [
        { stdin: '120', expected: 'Vinst' },
        { stdin: '100', expected: 'Vinst' },
        { stdin: '99', expected: 'Förlust' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int score;
            cin >> score;
            if (score >= 100) {
                cout << "Vinst" << endl;
            } else {
                cout << "Förlust" << endl;
            }
            return 0;
        }`,
      hints: ['Räkna klammerparenteserna på rad 9.', 'En } för mycket stänger main för tidigt.'],
    },
    {
      id: 'm06-e12',
      kind: 'fill',
      topic: 'ifelse',
      difficulty: 2,
      title: 'Fyll i kedjan',
      goal: 'Skriva else if och else på rätt ställen.',
      prompt: 'Fyll i nyckelorden så att hp 40 ger `Skadad`.',
      code: cpp`
        int hp = 40;
        if (hp > 70) {
            cout << "Pigg" << endl;
        } ___ (hp > 20) {
            cout << "Skadad" << endl;
        } ___ {
            cout << "Kritisk" << endl;
        }`,
      answers: [['else if'], ['else']],
      expectedOutput: 'Skadad',
    },
    {
      id: 'm06-e13',
      kind: 'order',
      topic: 'ifelse',
      difficulty: 2,
      title: 'Sortera en if/else',
      goal: 'Bygga en if/else-struktur i rätt ordning.',
      prompt: 'Sortera raderna så att programmet skriver `Låst` när spelaren saknar nyckel.',
      lines: ['bool hasKey = false;', 'if (hasKey) {', 'cout << "Öppen" << endl;', '} else {', 'cout << "Låst" << endl;', '}'],
      expectedOutput: 'Låst',
    },
    {
      id: 'm06-e14',
      kind: 'trace',
      topic: 'ifelse',
      also: ['operatorer'],
      difficulty: 3,
      title: 'Spåra en strid',
      goal: 'Följa variabler genom flera if-satser.',
      prompt: 'Ange värdena efter respektive rad.',
      code: cpp`
        int hp = 30;
        int gold = 10;
        if (hp > 20) {
            hp -= 15;
            gold += 5;
        }
        if (hp > 20) {
            gold += 100;
        } else {
            hp += 10;
        }`,
      rows: [
        { label: 'Efter rad 6', variable: 'hp', answer: '15' },
        { label: 'Efter rad 6', variable: 'gold', answer: '15' },
        { label: 'Efter rad 11', variable: 'hp', answer: '25' },
        { label: 'Efter rad 11', variable: 'gold', answer: '15' },
      ],
    },
    {
      id: 'm06-e15',
      kind: 'write',
      topic: 'ifelse',
      difficulty: 2,
      title: 'Vapenbutiken',
      goal: 'Använda if/else med ett gränsvärde.',
      prompt:
        'Ett svärd kostar 50 guld. Läs in spelarens guld. Om guldet räcker: dra av priset och skriv `Du köpte svärdet. Guld kvar: X`. Annars: skriv `Du behöver Y guld till.`\n\nExempel: inmatning `80` → `Du köpte svärdet. Guld kvar: 30`. Inmatning `35` → `Du behöver 15 guld till.`',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            const int PRICE = 50;
            int gold;
            cin >> gold;

            return 0;
        }`,
      stdinHint: 'guld, t.ex. 80',
      tests: [
        { name: 'Mer än tillräckligt', stdin: '80', expected: 'Du köpte svärdet. Guld kvar: 30' },
        { name: 'Exakt rätt summa', stdin: '50', expected: 'Du köpte svärdet. Guld kvar: 0' },
        { name: 'För lite', stdin: '35', expected: 'Du behöver 15 guld till.' },
        { name: 'Inget guld', stdin: '0', expected: 'Du behöver 50 guld till.' },
      ],
      requires: [REQ.if, REQ.else],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            const int PRICE = 50;
            int gold;
            cin >> gold;
            if (gold >= PRICE) {
                gold -= PRICE;
                cout << "Du köpte svärdet. Guld kvar: " << gold << endl;
            } else {
                cout << "Du behöver " << PRICE - gold << " guld till." << endl;
            }
            return 0;
        }`,
      hints: ['Vilken operator låter spelaren köpa med exakt 50 guld?', 'if (gold >= PRICE) { ... } else { ... }', 'Hur mycket som saknas: PRICE - gold.', 'I if-blocket: gold -= PRICE; och sedan cout.'],
    },
    {
      id: 'm06-e16',
      kind: 'write',
      topic: 'ifelse',
      difficulty: 3,
      title: 'Hälsostatus',
      goal: 'Skriva en else-if-kedja med fyra utfall.',
      prompt:
        'Läs in hälsan (0–100). Skriv ut:\n\n- `Pigg` om hälsan är 75 eller mer\n- `Skadad` om den är 30–74\n- `Kritisk` om den är 1–29\n- `Besegrad` om den är 0 eller lägre',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int health;
            cin >> health;

            return 0;
        }`,
      stdinHint: 't.ex. 45',
      tests: [
        { stdin: '100', expected: 'Pigg' },
        { stdin: '75', expected: 'Pigg' },
        { stdin: '74', expected: 'Skadad' },
        { stdin: '30', expected: 'Skadad' },
        { stdin: '29', expected: 'Kritisk' },
        { stdin: '1', expected: 'Kritisk' },
        { stdin: '0', expected: 'Besegrad' },
        { stdin: '-5', expected: 'Besegrad' },
      ],
      requires: [REQ.elseIf],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int health;
            cin >> health;
            if (health >= 75) {
                cout << "Pigg" << endl;
            } else if (health >= 30) {
                cout << "Skadad" << endl;
            } else if (health >= 1) {
                cout << "Kritisk" << endl;
            } else {
                cout << "Besegrad" << endl;
            }
            return 0;
        }`,
      hints: ['Börja med det högsta gränsvärdet.', 'I en kedja behöver du inte kontrollera övre gränsen igen – den är redan utesluten.', 'if (health >= 75) ... else if (health >= 30) ... else if (health >= 1) ... else ...'],
    },
    {
      id: 'm06-e17',
      kind: 'write',
      topic: 'ifelse',
      also: ['operatorer'],
      difficulty: 3,
      title: 'Träff, kritisk eller miss',
      goal: 'Räkna ut ett värde och välja utskrift utifrån det.',
      prompt:
        'Läs in attack och fiendens rustning. Skada = attack − rustning.\n\n- Om skadan är 0 eller lägre: `Studsar!`\n- Om skadan är 10 eller mer: `Kritisk träff: X`\n- Annars: `Träff: X`\n\n(X är skadan.)',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {

            return 0;
        }`,
      stdinHint: 'attack rustning, t.ex. 15 4',
      tests: [
        { stdin: '15 4', expected: 'Kritisk träff: 11' },
        { stdin: '14 4', expected: 'Kritisk träff: 10' },
        { stdin: '13 4', expected: 'Träff: 9' },
        { stdin: '5 5', expected: 'Studsar!' },
        { stdin: '3 8', expected: 'Studsar!' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int attack, armor;
            cin >> attack >> armor;
            int damage = attack - armor;
            if (damage <= 0) {
                cout << "Studsar!" << endl;
            } else if (damage >= 10) {
                cout << "Kritisk träff: " << damage << endl;
            } else {
                cout << "Träff: " << damage << endl;
            }
            return 0;
        }`,
      hints: ['Räkna ut damage i en egen variabel först.', 'Tre utfall → if, else if, else.', 'Testa gränsfallen 0 och 10.'],
    },
    {
      id: 'm06-e18',
      kind: 'explain',
      topic: 'ifelse',
      difficulty: 2,
      title: 'Kedja eller separata if?',
      goal: 'Kunna motivera valet mellan else if och separata if.',
      prompt: 'Förklara skillnaden i beteende mellan de två varianterna, och när du skulle använda respektive.',
      code: cpp`
        // Variant 1
        if (gold >= 100) cout << "Rik ";
        if (level >= 10) cout << "Veteran ";

        // Variant 2
        if (gold >= 100) cout << "Rik ";
        else if (level >= 10) cout << "Veteran ";`,
      modelAnswer:
        'I variant 1 kontrolleras båda villkoren oberoende av varandra – en spelare med 150 guld och level 12 får både "Rik" och "Veteran". I variant 2 hoppas else if över om det första villkoret var sant, så samma spelare får bara "Rik". Separata if används när flera saker kan vara sanna samtidigt (titlar, bonusar). En kedja används när alternativen utesluter varandra (en status, ett menyval).',
      checklist: ['Separata if kontrolleras alla', 'I en kedja körs bara första sanna blocket', 'Exempel där båda är sanna', 'När man väljer respektive variant'],
    },
    {
      id: 'm06-e19',
      kind: 'review',
      topic: 'ifelse',
      also: ['debugging'],
      difficulty: 3,
      title: 'Granska: levelkrav',
      goal: 'Granska AI-kod med fel gränsvärde och fel ordning.',
      prompt: 'Granska koden. Markera raderna med fel och välj de påståenden som stämmer.',
      claim: 'Claude: "Den här koden ger rätt titel: level 1–9 Novis, 10–19 Krigare, 20 och uppåt Hjälte."',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int level;
            cin >> level;
            if (level > 10) {
                cout << "Krigare" << endl;
            } else if (level >= 20) {
                cout << "Hjälte" << endl;
            } else {
                cout << "Novis" << endl;
            }
            return 0;
        }`,
      bugLines: [7, 9],
      statements: [
        { text: 'Level 10 ger fel titel.', correct: true, why: '10 > 10 är falskt, så level 10 blir "Novis" i stället för "Krigare".' },
        { text: '"Hjälte" skrivs aldrig ut.', correct: true, why: 'Alla level ≥ 20 är också > 10 och fångas av första villkoret.' },
        { text: 'Koden kompilerar inte.', correct: false, why: 'Koden kompilerar – felen är logiska.' },
        { text: 'else-blocket körs aldrig.', correct: false, why: 'else körs för level ≤ 10.' },
      ],
      stdinHint: 't.ex. 25',
      tests: [
        { stdin: '25', expected: 'Hjälte' },
        { stdin: '20', expected: 'Hjälte' },
        { stdin: '10', expected: 'Krigare' },
        { stdin: '9', expected: 'Novis' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int level;
            cin >> level;
            if (level >= 20) {
                cout << "Hjälte" << endl;
            } else if (level >= 10) {
                cout << "Krigare" << endl;
            } else {
                cout << "Novis" << endl;
            }
            return 0;
        }`,
    },
  ],
};

export const m07: Module = {
  id: 'm07',
  level: 1,
  number: 7,
  title: 'Logiska operatorer',
  topic: 'logik',
  focus: true,
  summary: '&&, ||, !, sanningstabeller, parenteser och kombinerade villkor i spel.',
  lessons: [
    { id: 'm07-l1', title: '&&, || och !', minutes: 14, body: m07a },
    { id: 'm07-l2', title: 'Parenteser och kombinerade villkor', minutes: 10, body: m07b },
  ],
  generators: ['gen-logic-eval', 'gen-logic-predict'],
  exercises: [
    {
      id: 'm07-e01',
      kind: 'mcq',
      topic: 'logik',
      difficulty: 1,
      title: 'Sanningstabell för &&',
      goal: 'Kunna sanningstabellen för OCH.',
      prompt: 'När är `a && b` sant?',
      options: ['När minst en av dem är sann', 'Bara när båda är sanna', 'Bara när båda är falska', 'När exakt en är sann'],
      correct: [1],
    },
    {
      id: 'm07-e02',
      kind: 'mcq',
      topic: 'logik',
      difficulty: 1,
      title: 'Sanningstabell för ||',
      goal: 'Kunna sanningstabellen för ELLER.',
      prompt: 'När är `a || b` falskt?',
      options: ['När minst en av dem är falsk', 'Bara när båda är falska', 'Bara när båda är sanna', 'Aldrig'],
      correct: [1],
    },
    {
      id: 'm07-e03',
      kind: 'mcq',
      topic: 'logik',
      difficulty: 2,
      title: 'Välj rätt operator',
      goal: 'Översätta en spelregel till && eller ||.',
      prompt: '"Spelaren får gå in i grottan om hon har en fackla **eller** en lykta." Vilket villkor stämmer?',
      options: ['hasTorch && hasLantern', 'hasTorch || hasLantern', '!hasTorch || !hasLantern', 'hasTorch == hasLantern'],
      correct: [1],
    },
    {
      id: 'm07-e04',
      kind: 'mcq',
      topic: 'logik',
      difficulty: 2,
      title: 'Krav på både guld och level',
      goal: 'Översätta en regel med två krav.',
      prompt: '"Rustningen kan köpas om spelaren har minst 100 guld och minst level 5." Vilket villkor stämmer?',
      options: ['gold >= 100 || level >= 5', 'gold > 100 && level > 5', 'gold >= 100 && level >= 5', '!(gold < 100) || level >= 5'],
      correct: [2],
    },
    {
      id: 'm07-e05',
      kind: 'predict',
      topic: 'logik',
      difficulty: 2,
      title: 'Utvärdera villkor',
      goal: 'Räkna ut kombinerade villkor.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int gold = 80;
        int level = 6;
        bool hasKey = false;
        cout << (gold >= 50 && level >= 5) << endl;
        cout << (hasKey || level > 10) << endl;
        cout << (!hasKey && gold > 100) << endl;
        cout << (!hasKey || gold > 100) << endl;`,
      expected: '1\n0\n0\n1',
    },
    {
      id: 'm07-e06',
      kind: 'predict',
      topic: 'logik',
      also: ['ifelse'],
      difficulty: 2,
      title: 'Fienden attackerar',
      goal: 'Följa ett if med &&.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int playerHp = 40;
        int distance = 7;
        int range = 5;
        if (playerHp > 0 && distance <= range) {
            cout << "Attack!" << endl;
        } else {
            cout << "Väntar" << endl;
        }`,
      expected: 'Väntar',
    },
    {
      id: 'm07-e07',
      kind: 'predict',
      topic: 'logik',
      difficulty: 3,
      title: 'Parenteser avgör',
      goal: 'Förstå att parenteser ändrar betydelsen.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        bool hasKey = false;
        bool isMage = true;
        int mana = 15;
        cout << (hasKey || (isMage && mana >= 20)) << endl;
        cout << ((hasKey || isMage) && mana >= 10) << endl;`,
      expected: '0\n1',
    },
    {
      id: 'm07-e08',
      kind: 'mcq',
      topic: 'logik',
      also: ['char'],
      difficulty: 3,
      title: 'Alltid sant',
      goal: 'Upptäcka det klassiska felet x == a || b.',
      prompt: 'Vad är fel med villkoret?',
      code: cpp`
        if (choice == 'a' || 'A') {
            cout << "Attack" << endl;
        }`,
      options: [
        'Ingenting, det fungerar för både a och A',
        "Det är alltid sant, eftersom 'A' ensamt räknas som true",
        'Det kompilerar inte',
        'Det är aldrig sant',
      ],
      correct: [1],
      explanation: "Rätt: choice == 'a' || choice == 'A'. Varje sida av || måste vara en fullständig jämförelse.",
    },
    {
      id: 'm07-e09',
      kind: 'mcq',
      topic: 'logik',
      difficulty: 3,
      title: 'Intervall',
      goal: 'Skriva ett intervallvillkor korrekt.',
      prompt: 'Hur kontrollerar man att `hp` ligger mellan 1 och 30 (båda inräknade)?',
      options: ['1 <= hp <= 30', 'hp >= 1 && hp <= 30', 'hp >= 1 || hp <= 30', 'hp > 1 && hp < 30'],
      correct: [1],
      explanation: '1 <= hp <= 30 kompilerar men är alltid sant. || gör villkoret sant för alla tal.',
    },
    {
      id: 'm07-e10',
      kind: 'mcq',
      topic: 'logik',
      difficulty: 4,
      title: 'Negera ett villkor',
      goal: 'Använda De Morgans lag.',
      prompt: 'Striden pågår så länge `playerHp > 0 && enemyHp > 0`. Vilket villkor betyder att striden är **slut**?',
      options: ['playerHp <= 0 && enemyHp <= 0', 'playerHp <= 0 || enemyHp <= 0', 'playerHp < 0 || enemyHp < 0', '!playerHp && !enemyHp'],
      correct: [1],
      explanation: '!(A && B) är !A || !B. Striden är slut när någon av dem har 0 HP eller lägre.',
    },
    {
      id: 'm07-e11',
      kind: 'fill',
      topic: 'logik',
      difficulty: 2,
      title: 'Dörren',
      goal: 'Välja && eller || och !.',
      prompt: 'Dörren öppnas om spelaren har nyckeln ELLER redan har låst upp den. Larmet går om dörren INTE är öppen och spelaren försöker.',
      code: cpp`
        bool hasKey = false;
        bool unlockedBefore = true;
        bool open = hasKey ___ unlockedBefore;
        bool alarm = ___open;
        cout << open << alarm << endl;`,
      answers: [['||'], ['!']],
      expectedOutput: '10',
    },
    {
      id: 'm07-e12',
      kind: 'fix',
      variant: 'logic',
      topic: 'logik',
      difficulty: 3,
      title: '&& eller ||',
      goal: 'Rätta en blandning av && och ||.',
      prompt: 'Spelaren får köpa drakskölden om hon har minst 200 guld **och** minst level 8. Programmet låter spelare med för låg level köpa. Rätta det.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int gold, level;
            cin >> gold >> level;
            if (gold >= 200 || level >= 8) {
                cout << "Köpt" << endl;
            } else {
                cout << "Kraven uppfylls inte" << endl;
            }
            return 0;
        }`,
      bugLines: [7],
      stdinHint: 'guld level',
      tests: [
        { stdin: '250 9', expected: 'Köpt' },
        { stdin: '200 8', expected: 'Köpt' },
        { stdin: '500 3', expected: 'Kraven uppfylls inte' },
        { stdin: '100 10', expected: 'Kraven uppfylls inte' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int gold, level;
            cin >> gold >> level;
            if (gold >= 200 && level >= 8) {
                cout << "Köpt" << endl;
            } else {
                cout << "Kraven uppfylls inte" << endl;
            }
            return 0;
        }`,
      hints: ['Ska det räcka att ETT krav är uppfyllt?', 'Byt || mot &&.'],
    },
    {
      id: 'm07-e13',
      kind: 'fix',
      variant: 'logic',
      topic: 'logik',
      also: ['char'],
      difficulty: 3,
      title: 'Alltid attack',
      goal: 'Rätta villkoret choice == x || y.',
      prompt: 'Både `a` och `A` ska ge `Attack`, allt annat `Annat`. Programmet skriver alltid `Attack`. Rätta villkoret.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char choice;
            cin >> choice;
            if (choice == 'a' || 'A') {
                cout << "Attack" << endl;
            } else {
                cout << "Annat" << endl;
            }
            return 0;
        }`,
      bugLines: [7],
      stdinHint: 't.ex. d',
      tests: [
        { stdin: 'a', expected: 'Attack' },
        { stdin: 'A', expected: 'Attack' },
        { stdin: 'd', expected: 'Annat' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char choice;
            cin >> choice;
            if (choice == 'a' || choice == 'A') {
                cout << "Attack" << endl;
            } else {
                cout << "Annat" << endl;
            }
            return 0;
        }`,
      hints: ["Vad är värdet av 'A' ensamt som villkor?", 'Varje sida av || måste vara en jämförelse.'],
    },
    {
      id: 'm07-e14',
      kind: 'write',
      topic: 'logik',
      also: ['ifelse'],
      difficulty: 3,
      title: 'Portvakten',
      goal: 'Skriva villkor med && och ||.',
      prompt:
        'Läs in level och om spelaren har ett pass (1 = ja, 0 = nej). Spelaren släpps in om hon har pass **eller** är minst level 15. Skriv `Välkommen in` eller `Ingen åtkomst`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int level;
            bool hasPass;
            cin >> level >> hasPass;

            return 0;
        }`,
      stdinHint: 'level pass, t.ex. 12 1',
      tests: [
        { stdin: '12 1', expected: 'Välkommen in' },
        { stdin: '15 0', expected: 'Välkommen in' },
        { stdin: '20 1', expected: 'Välkommen in' },
        { stdin: '14 0', expected: 'Ingen åtkomst' },
      ],
      requires: [REQ.or],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int level;
            bool hasPass;
            cin >> level >> hasPass;
            if (hasPass || level >= 15) {
                cout << "Välkommen in" << endl;
            } else {
                cout << "Ingen åtkomst" << endl;
            }
            return 0;
        }`,
      hints: ['Räcker det att ett av villkoren är sant?', 'if (hasPass || level >= 15)'],
    },
    {
      id: 'm07-e15',
      kind: 'write',
      topic: 'logik',
      also: ['ifelse'],
      difficulty: 4,
      title: 'Magisk dörr',
      goal: 'Kombinera && och || med parenteser.',
      prompt:
        'Läs in: har nyckel (1/0), är magiker (1/0) och mana. Dörren öppnas om spelaren har nyckeln, **eller** är magiker **och** har minst 20 mana. Skriv `Öppen` eller `Stängd`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            bool hasKey, isMage;
            int mana;
            cin >> hasKey >> isMage >> mana;

            return 0;
        }`,
      stdinHint: 'nyckel magiker mana, t.ex. 0 1 25',
      tests: [
        { stdin: '1 0 0', expected: 'Öppen' },
        { stdin: '0 1 25', expected: 'Öppen' },
        { stdin: '0 1 20', expected: 'Öppen' },
        { stdin: '0 1 19', expected: 'Stängd' },
        { stdin: '0 0 99', expected: 'Stängd' },
      ],
      requires: [REQ.and, REQ.or],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            bool hasKey, isMage;
            int mana;
            cin >> hasKey >> isMage >> mana;
            if (hasKey || (isMage && mana >= 20)) {
                cout << "Öppen" << endl;
            } else {
                cout << "Stängd" << endl;
            }
            return 0;
        }`,
      hints: ['Det finns två sätt att öppna dörren.', 'Det andra sättet har två krav som båda måste vara uppfyllda.', 'hasKey || (isMage && mana >= 20)'],
    },
    {
      id: 'm07-e16',
      kind: 'write',
      topic: 'logik',
      also: ['ifelse'],
      difficulty: 3,
      title: 'Kritiskt läge',
      goal: 'Skriva ett intervallvillkor.',
      prompt: 'Läs in hälsan. Skriv `Kritiskt` om den är mellan 1 och 25 (båda inräknade), annars `OK`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hp;
            cin >> hp;

            return 0;
        }`,
      stdinHint: 't.ex. 18',
      tests: [
        { stdin: '18', expected: 'Kritiskt' },
        { stdin: '1', expected: 'Kritiskt' },
        { stdin: '25', expected: 'Kritiskt' },
        { stdin: '26', expected: 'OK' },
        { stdin: '0', expected: 'OK' },
      ],
      requires: [REQ.and],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hp;
            cin >> hp;
            if (hp >= 1 && hp <= 25) {
                cout << "Kritiskt" << endl;
            } else {
                cout << "OK" << endl;
            }
            return 0;
        }`,
      hints: ['Två jämförelser som båda måste vara sanna.', 'hp >= 1 && hp <= 25'],
    },
    {
      id: 'm07-e17',
      kind: 'review',
      topic: 'logik',
      also: ['debugging'],
      difficulty: 4,
      title: 'Granska: fiendens AI',
      goal: 'Hitta logiska fel i AI-genererade villkor.',
      prompt: 'Granska koden. Markera felaktiga rader och välj de påståenden som stämmer.',
      claim: 'Claude: "Fienden attackerar om spelaren lever och är inom räckvidd (5 rutor). Annars patrullerar den. Om fienden själv har under 10 HP flyr den i stället, oavsett allt annat."',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int playerHp, distance, enemyHp;
            cin >> playerHp >> distance >> enemyHp;
            if (playerHp > 0 || distance <= 5) {
                cout << "Attack" << endl;
            } else if (enemyHp < 10) {
                cout << "Flyr" << endl;
            } else {
                cout << "Patrullerar" << endl;
            }
            return 0;
        }`,
      bugLines: [7, 9],
      statements: [
        { text: 'Rad 7 borde använda && i stället för ||.', correct: true, why: 'Båda kraven ska vara uppfyllda för en attack.' },
        { text: 'Flykt-kontrollen måste komma först, eftersom den gäller "oavsett allt annat".', correct: true, why: 'Som det står nu attackerar en svag fiende i stället för att fly.' },
        { text: 'Räckviddsvillkoret borde vara distance < 5.', correct: false, why: '"Inom 5 rutor" inkluderar 5, så <= är rätt.' },
        { text: 'else-grenen är onödig.', correct: false, why: 'Patrullering är det tredje utfallet och behövs.' },
      ],
      stdinHint: 'playerHp distance enemyHp',
      tests: [
        { stdin: '50 3 40', expected: 'Attack' },
        { stdin: '50 5 40', expected: 'Attack' },
        { stdin: '50 8 40', expected: 'Patrullerar' },
        { stdin: '0 2 40', expected: 'Patrullerar' },
        { stdin: '50 3 5', expected: 'Flyr' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int playerHp, distance, enemyHp;
            cin >> playerHp >> distance >> enemyHp;
            if (enemyHp < 10) {
                cout << "Flyr" << endl;
            } else if (playerHp > 0 && distance <= 5) {
                cout << "Attack" << endl;
            } else {
                cout << "Patrullerar" << endl;
            }
            return 0;
        }`,
    },
  ],
};
