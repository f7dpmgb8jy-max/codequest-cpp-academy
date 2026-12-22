import type { Module } from '../types';
import { cpp, REQ } from '../helpers';
import m01a from '../lessons/m01-1.md?raw';
import m01b from '../lessons/m01-2.md?raw';
import m02a from '../lessons/m02-1.md?raw';
import m03a from '../lessons/m03-1.md?raw';
import m04a from '../lessons/m04-1.md?raw';

export const m01: Module = {
  id: 'm01',
  level: 1,
  number: 1,
  title: 'Programmets grundstruktur',
  topic: 'struktur',
  summary: 'Källkod, kompilator, main, #include, semikolon, klammerparenteser och kommentarer.',
  lessons: [
    { id: 'm01-l1', title: 'Vad är ett program?', minutes: 8, body: m01a },
    { id: 'm01-l2', title: 'Syntax: ; { } och kommentarer', minutes: 8, body: m01b },
  ],
  exercises: [
    {
      id: 'm01-e01',
      kind: 'mcq',
      topic: 'struktur',
      difficulty: 1,
      title: 'Vad gör kompilatorn?',
      goal: 'Förstå skillnaden mellan kompilering och körning.',
      prompt: 'Vad är kompilatorns uppgift?',
      options: [
        'Den kör programmet rad för rad medan du skriver.',
        'Den kontrollerar att källkoden följer C++:s regler och översätter den till ett körbart program.',
        'Den hittar alla logiska fel i programmet.',
        'Den sparar källkoden i en fil.',
      ],
      correct: [1],
      explanation: 'Kompilatorn översätter källkod till maskinkod. Den hittar syntaxfel men inte logiska fel – ett program kan kompilera och ändå göra fel sak.',
    },
    {
      id: 'm01-e02',
      kind: 'mcq',
      topic: 'struktur',
      difficulty: 1,
      title: 'Kompilerar betyder inte rätt',
      goal: 'Veta att kompilatorn inte upptäcker logiska fel.',
      prompt: 'Ett program kompilerar utan fel men räknar ut fel skada. Vad stämmer?',
      options: [
        'Det kan inte hända – kompilatorn hade hittat felet.',
        'Det är ett logiskt fel. Det upptäcks genom att köra och testa programmet.',
        'Det är ett syntaxfel.',
        'Felet sitter i #include.',
      ],
      correct: [1],
      explanation: 'Logiska fel följer språkets regler men gör fel sak. De hittas genom att testa, spåra värden och läsa koden noga.',
    },
    {
      id: 'm01-e03',
      kind: 'mcq',
      topic: 'struktur',
      difficulty: 1,
      title: 'Var startar programmet?',
      goal: 'Känna till main-funktionens roll.',
      prompt: 'Var börjar ett C++-program att köras?',
      options: ['På första raden i filen', 'I funktionen int main()', 'Vid #include', 'Vid using namespace std;'],
      correct: [1],
      explanation: 'Körningen startar alltid i main. #include och using behandlas när programmet kompileras.',
    },
    {
      id: 'm01-e04',
      kind: 'mcq',
      topic: 'struktur',
      difficulty: 2,
      title: 'Var ska semikolon stå?',
      goal: 'Veta vilka rader som avslutas med semikolon.',
      prompt: 'Vilka rader ska avslutas med semikolon? Välj alla som stämmer.',
      options: ['using namespace std', 'int main()', 'cout << "Hej" << endl', '}', 'return 0'],
      correct: [0, 2, 4],
      explanation: 'Instruktioner som using, utskrifter och return avslutas med ;. Raden som öppnar blocket, int main(), och } som stänger det gör det inte.',
    },
    {
      id: 'm01-e05',
      kind: 'fix',
      variant: 'syntax',
      topic: 'struktur',
      difficulty: 1,
      title: 'Rätta grundprogrammet',
      goal: 'Känna igen och rätta de vanligaste syntaxfelen i programmets grundstruktur.',
      prompt: 'Programmet ska skriva ut `Hej, äventyrare!`. Det innehåller två fel. Markera raderna och rätta sedan koden.',
      code: cpp`
        #include <iostream>
        using namespace std

        main() {
            cout << "Hej, äventyrare!" << endl;
            return 0;
        }`,
      bugLines: [2, 4],
      tests: [{ expected: 'Hej, äventyrare!' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            cout << "Hej, äventyrare!" << endl;
            return 0;
        }`,
      hints: [
        'Titta på slutet av rad 2.',
        'Vilken returtyp ska main ha?',
        'Rad 2 saknar ; och rad 4 saknar int.',
        'Skriv `using namespace std;` och `int main() {`.',
      ],
      explanation: 'using-raden är en instruktion och behöver ;. main måste ha returtypen int.',
    },
    {
      id: 'm01-e06',
      kind: 'fix',
      variant: 'syntax',
      topic: 'struktur',
      difficulty: 2,
      title: 'Saknade tecken',
      goal: 'Hitta saknat semikolon och saknad klammerparentes.',
      prompt: 'Programmet ska skriva två rader. Hitta felen och rätta dem.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            cout << "Level 1" << endl
            cout << "Start!" << endl;
            return 0;
        `,
      bugLines: [5, 7],
      tests: [{ expected: 'Level 1\nStart!' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            cout << "Level 1" << endl;
            cout << "Start!" << endl;
            return 0;
        }`,
      hints: ['Räkna { och } i programmet.', 'Kompilatorn rapporterar ofta semikolonfelet på raden EFTER.', 'Rad 5 saknar ; och programmet saknar en avslutande }.'],
    },
    {
      id: 'm01-e07',
      kind: 'order',
      topic: 'struktur',
      difficulty: 1,
      title: 'Bygg ett program',
      goal: 'Känna till ordningen i ett C++-programs grundstruktur.',
      prompt: 'Sortera raderna så att programmet skriver ut `Redo!`.',
      lines: ['#include <iostream>', 'using namespace std;', 'int main() {', 'cout << "Redo!" << endl;', 'return 0;', '}'],
      expectedOutput: 'Redo!',
    },
    {
      id: 'm01-e08',
      kind: 'predict',
      topic: 'struktur',
      difficulty: 1,
      title: 'Kommentarer',
      goal: 'Förstå att kommentarer inte körs.',
      prompt: 'Vad skriver programmet ut?',
      code: cpp`
        // cout << "A" << endl;
        cout << "B" << endl;
        /* cout << "C" << endl; */
        cout << "D" << endl; // cout << "E";`,
      expected: 'B\nD',
      explanation: 'Allt efter // på en rad och allt mellan /* och */ ignoreras.',
    },
    {
      id: 'm01-e09',
      kind: 'write',
      topic: 'struktur',
      also: ['io'],
      difficulty: 1,
      title: 'Ditt första program',
      goal: 'Skriva ett komplett program från grunden.',
      prompt: 'Skriv ett komplett program (include, using, main) som skriver ut exakt två rader:\n\n`CodeQuest`\n`Level 1`',
      starter: '',
      tests: [{ expected: 'CodeQuest\nLevel 1' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            cout << "CodeQuest" << endl;
            cout << "Level 1" << endl;
            return 0;
        }`,
      hints: ['Börja med #include <iostream>.', 'Glöm inte int main() { och }.', 'Använd cout och endl två gånger.', 'Struktur: include, using namespace std;, int main() { två cout-rader, return 0; }'],
    },
    {
      id: 'm01-e10',
      kind: 'explain',
      topic: 'struktur',
      difficulty: 2,
      title: 'Förklara grundstrukturen',
      goal: 'Kunna förklara varje rad i ett minimalt program med egna ord.',
      prompt: 'Förklara med egna ord vad varje rad gör.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            cout << "Hej" << endl;
            return 0;
        }`,
      modelAnswer:
        'Rad 1 hämtar in biblioteket iostream som innehåller cout och cin. Rad 2 gör att vi kan skriva cout i stället för std::cout. Rad 4 startar main-funktionen där programmet börjar köras; { öppnar dess block. Rad 5 skriver ut Hej och avslutar raden med endl. Rad 6 avslutar main och returnerar 0, vilket betyder att programmet lyckades. Rad 7 stänger main-blocket.',
      checklist: ['iostream behövs för cout', 'using namespace std; slipper std::', 'main är där körningen startar', 'endl ger ny rad', 'return 0 betyder att allt gick bra'],
    },
  ],
};

export const m02: Module = {
  id: 'm02',
  level: 1,
  number: 2,
  title: 'Variabler och datatyper',
  topic: 'variabler',
  summary: 'int, float, double, bool, char, string, deklaration, initiering, tilldelning och const.',
  lessons: [{ id: 'm02-l1', title: 'Variabler och datatyper', minutes: 12, body: m02a }],
  generators: ['gen-var-trace'],
  exercises: [
    {
      id: 'm02-e01',
      kind: 'mcq',
      topic: 'variabler',
      difficulty: 1,
      title: 'Välj rätt datatyp',
      goal: 'Välja datatyp efter vilket värde som ska lagras.',
      prompt: 'Vilken datatyp passar bäst för att lagra om spelaren lever eller inte?',
      options: ['int', 'string', 'bool', 'char'],
      correct: [2],
      explanation: 'bool har två värden, true och false – perfekt för ja/nej-tillstånd som isAlive.',
    },
    {
      id: 'm02-e02',
      kind: 'mcq',
      topic: 'variabler',
      difficulty: 1,
      title: 'Datatyper i spel',
      goal: 'Koppla datatyper till spelvärden.',
      prompt: 'Vilka deklarationer är korrekta? Välj alla som stämmer.',
      options: ['int gold = 150;', 'string name = "Mira";', "char rank = 'S';", 'bool isAlive = "true";', 'double speed = 3.5;'],
      correct: [0, 1, 2, 4],
      explanation: '"true" med citattecken är en sträng, inte ett bool-värde. Rätt är bool isAlive = true;',
    },
    {
      id: 'm02-e03',
      kind: 'predict',
      topic: 'variabler',
      difficulty: 1,
      title: 'Tilldelning ersätter',
      goal: 'Förstå att en tilldelning ersätter det gamla värdet.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int gold = 10;
        gold = 25;
        gold = gold + 5;
        cout << gold << endl;`,
      expected: '30',
    },
    {
      id: 'm02-e04',
      kind: 'predict',
      topic: 'variabler',
      difficulty: 2,
      title: 'int kapar decimaler',
      goal: 'Förstå vad som händer när ett decimaltal läggs i en int.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int a = 9.8;
        double b = 9.8;
        cout << a << " " << b << endl;`,
      expected: '9 9.8',
      explanation: 'int kan inte lagra decimaler – de kapas bort (ingen avrundning). 9.8 blir 9.',
    },
    {
      id: 'm02-e05',
      kind: 'fix',
      variant: 'syntax',
      topic: 'variabler',
      difficulty: 2,
      title: 'Dubbel deklaration',
      goal: 'Skilja på deklaration och tilldelning.',
      prompt: 'Programmet ska skriva ut spelarens nya hälsa (`Health: 70`). Det kompilerar inte. Hitta och rätta felet.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int health = 100;
            int health = 70;
            cout << "Health: " << health << endl;
            return 0;
        }`,
      bugLines: [6],
      tests: [{ expected: 'Health: 70' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int health = 100;
            health = 70;
            cout << "Health: " << health << endl;
            return 0;
        }`,
      hints: ['En variabel deklareras bara en gång.', 'Ta bort datatypen på rad 6.'],
    },
    {
      id: 'm02-e06',
      kind: 'fix',
      variant: 'syntax',
      topic: 'variabler',
      also: ['char'],
      difficulty: 2,
      title: 'Fel citattecken',
      goal: 'Använda rätt citattecken för char och string.',
      prompt: 'Rätta deklarationerna så att programmet skriver ut `Arin A`.',
      code: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            string name = 'Arin';
            char rank = "A";
            cout << name << " " << rank << endl;
            return 0;
        }`,
      bugLines: [6, 7],
      tests: [{ expected: 'Arin A' }],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            string name = "Arin";
            char rank = 'A';
            cout << name << " " << rank << endl;
            return 0;
        }`,
      hints: ['string använder dubbla citattecken.', 'char använder enkla citattecken.'],
    },
    {
      id: 'm02-e07',
      kind: 'fill',
      topic: 'variabler',
      difficulty: 1,
      title: 'Skapa en karaktär',
      goal: 'Deklarera variabler med rätt typ.',
      prompt: 'Fyll i datatyperna.',
      code: cpp`
        ___ name = "Mira";
        ___ level = 3;
        ___ isAlive = true;
        cout << name << " " << level << " " << isAlive << endl;`,
      answers: [['string'], ['int'], ['bool']],
      expectedOutput: 'Mira 3 1',
    },
    {
      id: 'm02-e08',
      kind: 'trace',
      topic: 'variabler',
      difficulty: 2,
      title: 'Följ variablerna',
      goal: 'Följa hur variabler ändras rad för rad.',
      prompt: 'Ange variablernas värde efter respektive rad.',
      code: cpp`
        int hp = 50;
        int potion = 20;
        hp = hp + potion;
        potion = 0;
        hp = hp - 35;`,
      rows: [
        { label: 'Efter rad 3', variable: 'hp', answer: '70' },
        { label: 'Efter rad 4', variable: 'potion', answer: '0' },
        { label: 'Efter rad 5', variable: 'hp', answer: '35' },
      ],
    },
    {
      id: 'm02-e09',
      kind: 'mcq',
      topic: 'variabler',
      difficulty: 2,
      title: 'Oinitierad variabel',
      goal: 'Förstå risken med variabler utan startvärde.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int damage;
        cout << damage << endl;`,
      options: ['0', 'Ett kompileringsfel', 'Ett okänt värde – det kan bli vad som helst', 'damage'],
      correct: [2],
      explanation: 'En lokal variabel utan startvärde innehåller det som råkade finnas i minnet. Ge alltid ett startvärde: int damage = 0;',
    },
    {
      id: 'm02-e10',
      kind: 'write',
      topic: 'variabler',
      also: ['io'],
      difficulty: 2,
      title: 'Karaktärskort',
      goal: 'Deklarera variabler av flera typer och skriva ut dem.',
      prompt:
        'Skapa variablerna `name` (string, "Arin"), `level` (int, 5), `speed` (double, 4.5) och `rank` (char, \'B\'). Skriv ut exakt:\n\n```output\nNamn: Arin\nLevel: 5\nFart: 4.5\nRang: B\n```',
      starter: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            // skapa variablerna här

            return 0;
        }`,
      tests: [{ expected: 'Namn: Arin\nLevel: 5\nFart: 4.5\nRang: B' }],
      requires: [
        { pattern: '\\bstring\\s+name\\b', label: 'Variabeln name är en string' },
        { pattern: '\\bint\\s+level\\b', label: 'Variabeln level är en int' },
        { pattern: '\\bdouble\\s+speed\\b', label: 'Variabeln speed är en double' },
        { pattern: '\\bchar\\s+rank\\b', label: 'Variabeln rank är en char' },
      ],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            string name = "Arin";
            int level = 5;
            double speed = 4.5;
            char rank = 'B';
            cout << "Namn: " << name << endl;
            cout << "Level: " << level << endl;
            cout << "Fart: " << speed << endl;
            cout << "Rang: " << rank << endl;
            return 0;
        }`,
      hints: ['Varje rad i utskriften är en egen cout med endl.', 'Kom ihåg mellanslaget efter kolonet i texten.', 'char använder enkla citattecken.'],
    },
    {
      id: 'm02-e11',
      kind: 'mcq',
      topic: 'variabler',
      difficulty: 2,
      title: 'const',
      goal: 'Förstå vad const gör.',
      prompt: 'Vad händer med `const int MAX_HP = 100;` följt av `MAX_HP = 150;`?',
      options: ['MAX_HP blir 150', 'MAX_HP förblir 100 utan felmeddelande', 'Kompileringsfel – en const kan inte ändras', 'Programmet kraschar när det körs'],
      correct: [2],
    },
  ],
};

export const m03: Module = {
  id: 'm03',
  level: 1,
  number: 3,
  title: 'Matematik och operatorer',
  topic: 'operatorer',
  summary: '+ - * / %, +=, -=, ++, heltalsdivision och operatorprioritet.',
  lessons: [{ id: 'm03-l1', title: 'Matematik och operatorer', minutes: 12, body: m03a }],
  generators: ['gen-arith-predict', 'gen-damage-calc'],
  exercises: [
    {
      id: 'm03-e01',
      kind: 'predict',
      topic: 'operatorer',
      difficulty: 1,
      title: 'Heltalsdivision',
      goal: 'Förstå att int / int ger ett heltal.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int gold = 17;
        int players = 5;
        cout << gold / players << endl;
        cout << gold % players << endl;`,
      expected: '3\n2',
      explanation: '17 / 5 = 3 med resten 2. Med två int blir divisionen ett heltal.',
    },
    {
      id: 'm03-e02',
      kind: 'predict',
      topic: 'operatorer',
      difficulty: 2,
      title: 'Sammansatta operatorer',
      goal: 'Följa +=, -=, *= och ++.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int x = 10;
        x += 5;
        x *= 2;
        x -= 4;
        x++;
        cout << x << endl;`,
      expected: '27',
      explanation: '10 → 15 → 30 → 26 → 27.',
    },
    {
      id: 'm03-e03',
      kind: 'predict',
      topic: 'operatorer',
      difficulty: 2,
      title: 'Operatorprioritet',
      goal: 'Räkna med * före +.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int base = 6;
        int bonus = 3;
        cout << base + bonus * 2 << endl;
        cout << (base + bonus) * 2 << endl;`,
      expected: '12\n18',
    },
    {
      id: 'm03-e04',
      kind: 'mcq',
      topic: 'operatorer',
      difficulty: 2,
      title: 'Medelvärde som blir fel',
      goal: 'Upptäcka heltalsdivision i en double-beräkning.',
      prompt: 'Vad skrivs ut, och varför?',
      code: cpp`
        int total = 7;
        int count = 2;
        double average = total / count;
        cout << average << endl;`,
      options: ['3.5', '3, eftersom divisionen görs med heltal innan resultatet läggs i average', '4, eftersom det avrundas', 'Kompileringsfel'],
      correct: [1],
      explanation: 'total / count räknas med int (=3) innan det sparas i double. Rätt: (double)total / count.',
    },
    {
      id: 'm03-e05',
      kind: 'mcq',
      topic: 'operatorer',
      difficulty: 2,
      title: 'Modulo i spel',
      goal: 'Använda % för att avgöra jämna rundor.',
      prompt: 'Vilken uträkning blir 0 för alla jämna `turn` och 1 för alla udda?',
      options: ['turn / 2', 'turn % 2', 'turn - 2', 'turn * 2'],
      correct: [1],
      explanation: '`turn % 2` är resten när turn delas med 2. Jämna tal ger resten 0, udda ger 1.',
    },
    {
      id: 'm03-e06',
      kind: 'fill',
      topic: 'operatorer',
      difficulty: 1,
      title: 'Skada och läkning',
      goal: 'Använda -= och +=.',
      prompt: 'Fyll i operatorerna så att hälsan först minskar med 30 och sedan ökar med 10. Utskriften ska bli `80`.',
      code: cpp`
        int health = 100;
        health ___ 30;
        health ___ 10;
        cout << health << endl;`,
      answers: [['-='], ['+=']],
      expectedOutput: '80',
    },
    {
      id: 'm03-e07',
      kind: 'trace',
      topic: 'operatorer',
      difficulty: 2,
      title: 'Stridsberäkning',
      goal: 'Följa en beräkning steg för steg.',
      prompt: 'Ange värdena.',
      code: cpp`
        int attack = 12;
        int armor = 5;
        int damage = attack - armor;
        damage *= 2;
        int enemyHp = 40 - damage;`,
      rows: [
        { label: 'Efter rad 3', variable: 'damage', answer: '7' },
        { label: 'Efter rad 4', variable: 'damage', answer: '14' },
        { label: 'Efter rad 5', variable: 'enemyHp', answer: '26' },
      ],
    },
    {
      id: 'm03-e08',
      kind: 'write',
      topic: 'operatorer',
      difficulty: 1,
      title: 'Health: 65',
      goal: 'Skapa en variabel och förändra den med en operator.',
      prompt: 'Skapa en variabel `health` med värdet 100. Minska den med 35 med hjälp av `-=`. Skriv ut exakt `Health: 65`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {

            return 0;
        }`,
      tests: [{ expected: 'Health: 65' }],
      requires: [{ pattern: '-=', label: 'Använder -=' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int health = 100;
            health -= 35;
            cout << "Health: " << health << endl;
            return 0;
        }`,
      hints: ['int health = 100;', 'health -= 35;', 'Skriv ut texten "Health: " följt av variabeln.'],
    },
    {
      id: 'm03-e09',
      kind: 'write',
      topic: 'operatorer',
      also: ['io'],
      difficulty: 2,
      title: 'Dela bytet',
      goal: 'Använda heltalsdivision och modulo i en beräkning.',
      prompt:
        'Läs in totalt guld och antal spelare. Skriv ut hur mycket varje spelare får och hur mycket som blir över:\n\n```output\nVar och en: 7\nÖver: 2\n```\n\n(för inmatningen `23 3`)',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int gold, players;
            cin >> gold >> players;

            return 0;
        }`,
      stdinHint: 't.ex. 23 3',
      tests: [
        { stdin: '23 3', expected: 'Var och en: 7\nÖver: 2' },
        { stdin: '100 4', expected: 'Var och en: 25\nÖver: 0' },
        { stdin: '5 7', expected: 'Var och en: 0\nÖver: 5' },
      ],
      requires: [REQ.modulo],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int gold, players;
            cin >> gold >> players;
            cout << "Var och en: " << gold / players << endl;
            cout << "Över: " << gold % players << endl;
            return 0;
        }`,
      hints: ['/ med två int ger hela delar.', '% ger resten.', 'cout << "Var och en: " << gold / players << endl;'],
    },
    {
      id: 'm03-e10',
      kind: 'fix',
      variant: 'logic',
      topic: 'operatorer',
      difficulty: 3,
      title: 'Fel medelskada',
      goal: 'Rätta ett logiskt fel orsakat av heltalsdivision.',
      prompt: 'Programmet ska skriva ut medelskadan av tre slag (7, 9 och 9), alltså `Medel: 8.33333`. Det skriver i stället `Medel: 8`. Rätta det logiska felet.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hit1 = 7;
            int hit2 = 9;
            int hit3 = 9;
            double average = (hit1 + hit2 + hit3) / 3;
            cout << "Medel: " << average << endl;
            return 0;
        }`,
      bugLines: [8],
      tests: [{ expected: 'Medel: 8.33333' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hit1 = 7;
            int hit2 = 9;
            int hit3 = 9;
            double average = (hit1 + hit2 + hit3) / 3.0;
            cout << "Medel: " << average << endl;
            return 0;
        }`,
      hints: ['Båda sidor av / är heltal.', 'Gör en av sidorna till ett decimaltal.', 'Dela med 3.0 i stället för 3.'],
    },
    {
      id: 'm03-e11',
      kind: 'order',
      topic: 'operatorer',
      difficulty: 2,
      title: 'Levla upp',
      goal: 'Ordna beräkningar så att de ger rätt resultat.',
      prompt: 'Spelaren får 250 XP. Varje hel hundring XP ger en level, resten blir kvar som XP. Sortera raderna så att utskriften blir `Level 3 XP 50`.',
      lines: ['int level = 1;', 'int xp = 0;', 'xp += 250;', 'level += xp / 100;', 'xp = xp % 100;', 'cout << "Level " << level << " XP " << xp << endl;'],
      alternatives: [[1, 0, 2, 3, 4, 5]],
      explanation: 'level måste räknas ut innan xp minskas till resten – annars blir xp / 100 noll.',
      expectedOutput: 'Level 3 XP 50',
    },
  ],
};

export const m04: Module = {
  id: 'm04',
  level: 1,
  number: 4,
  title: 'Input och output',
  topic: 'io',
  summary: 'cout, cin, endl, flera värden, ersätta eller förändra värden och felaktig inmatning.',
  lessons: [{ id: 'm04-l1', title: 'Input och output', minutes: 12, body: m04a }],
  exercises: [
    {
      id: 'm04-e01',
      kind: 'predict',
      topic: 'io',
      difficulty: 1,
      title: 'endl eller inte',
      goal: 'Förstå när en ny rad börjar.',
      prompt: 'Vad skrivs ut? Tänk på var raderna bryts.',
      code: cpp`
        cout << "Guld:";
        cout << 50;
        cout << endl;
        cout << "HP: " << 80 << endl;`,
      expected: 'Guld:50\nHP: 80',
    },
    {
      id: 'm04-e02',
      kind: 'predict',
      topic: 'io',
      difficulty: 2,
      title: 'Läs in och räkna',
      goal: 'Följa ett program som läser inmatning.',
      prompt: 'Inmatningen är `12 30`. Vad skrivs ut?',
      code: cpp`
        int a, b;
        cin >> a >> b;
        cout << a + b << endl;
        cout << b - a << endl;`,
      stdin: '12 30',
      expected: '42\n18',
    },
    {
      id: 'm04-e03',
      kind: 'mcq',
      topic: 'io',
      difficulty: 1,
      title: 'Pilarnas riktning',
      goal: 'Komma ihåg << för cout och >> för cin.',
      prompt: 'Vilka rader är korrekta? Välj alla som stämmer.',
      options: ['cout << gold;', 'cin >> gold;', 'cout >> gold;', 'cin << gold;'],
      correct: [0, 1],
      explanation: 'Data flödar mot cout (<<) och från cin till variabeln (>>).',
    },
    {
      id: 'm04-e04',
      kind: 'fix',
      variant: 'syntax',
      topic: 'io',
      difficulty: 1,
      title: 'Pilarna åt fel håll',
      goal: 'Rätta fel riktning på << och >>.',
      prompt: 'Programmet läser in guld och skriver ut det. Rätta felen.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int gold;
            cin << gold;
            cout >> "Du har " >> gold >> " guld" >> endl;
            return 0;
        }`,
      bugLines: [6, 7],
      stdinHint: 't.ex. 40',
      tests: [
        { stdin: '40', expected: 'Du har 40 guld' },
        { stdin: '0', expected: 'Du har 0 guld' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int gold;
            cin >> gold;
            cout << "Du har " << gold << " guld" << endl;
            return 0;
        }`,
      hints: ['cin använder >>.', 'cout använder <<.'],
    },
    {
      id: 'm04-e05',
      kind: 'fix',
      variant: 'logic',
      topic: 'io',
      also: ['operatorer'],
      difficulty: 2,
      title: 'Drycken ersätter hälsan',
      goal: 'Skilja på att ersätta och att förändra ett värde.',
      prompt: 'Spelaren har 50 HP och dricker en dryck. Inmatningen är hur mycket drycken läker. Med inmatningen `30` ska utskriften bli `HP: 80`, men programmet skriver `HP: 30`. Rätta det logiska felet.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int health = 50;
            cin >> health;
            cout << "HP: " << health << endl;
            return 0;
        }`,
      bugLines: [6],
      stdinHint: 't.ex. 30',
      tests: [
        { stdin: '30', expected: 'HP: 80' },
        { stdin: '5', expected: 'HP: 55' },
      ],
      requires: [{ pattern: '\\+=|health\\s*=\\s*health\\s*\\+|=\\s*\\w+\\s*\\+\\s*health', label: 'Lägger till värdet till health' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int health = 50;
            int potion;
            cin >> potion;
            health += potion;
            cout << "HP: " << health << endl;
            return 0;
        }`,
      hints: ['cin >> health ersätter det gamla värdet.', 'Läs in i en ny variabel.', 'int potion; cin >> potion; health += potion;'],
    },
    {
      id: 'm04-e06',
      kind: 'write',
      topic: 'io',
      difficulty: 2,
      title: 'Hälsning',
      goal: 'Läsa in en string och ett int och skriva ut dem.',
      prompt: 'Läs in ett namn (ett ord) och en level. Skriv ut exakt:\n\n```output\nVälkommen Arin!\nDu är level 4.\n```\n\n(för inmatningen `Arin 4`)',
      starter: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {

            return 0;
        }`,
      stdinHint: 't.ex. Arin 4',
      tests: [
        { stdin: 'Arin 4', expected: 'Välkommen Arin!\nDu är level 4.' },
        { stdin: 'Mira 12', expected: 'Välkommen Mira!\nDu är level 12.' },
      ],
      requires: [REQ.cin],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            string name;
            int level;
            cin >> name >> level;
            cout << "Välkommen " << name << "!" << endl;
            cout << "Du är level " << level << "." << endl;
            return 0;
        }`,
      hints: ['Deklarera string name; och int level;', 'cin >> name >> level;', 'Utropstecknet och punkten skrivs som text efter variablerna.'],
    },
    {
      id: 'm04-e07',
      kind: 'write',
      topic: 'io',
      also: ['operatorer'],
      difficulty: 2,
      title: 'Köp drycker',
      goal: 'Kombinera inmatning med beräkning.',
      prompt:
        'En dryck kostar 15 guld. Läs in hur mycket guld spelaren har och hur många drycker hon köper. Skriv ut totalpriset och guldet som blir kvar:\n\n```output\nPris: 45\nKvar: 55\n```\n\n(för inmatningen `100 3`). Du behöver inte hantera fallet att guldet inte räcker.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            const int PRICE = 15;

            return 0;
        }`,
      stdinHint: 'guld antal, t.ex. 100 3',
      tests: [
        { stdin: '100 3', expected: 'Pris: 45\nKvar: 55' },
        { stdin: '30 2', expected: 'Pris: 30\nKvar: 0' },
        { stdin: '50 0', expected: 'Pris: 0\nKvar: 50' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            const int PRICE = 15;
            int gold, amount;
            cin >> gold >> amount;
            int total = PRICE * amount;
            gold -= total;
            cout << "Pris: " << total << endl;
            cout << "Kvar: " << gold << endl;
            return 0;
        }`,
      hints: ['Läs in två int.', 'Totalpris = PRICE * antal.', 'Minska guldet med totalpriset med -='],
    },
    {
      id: 'm04-e08',
      kind: 'mcq',
      topic: 'io',
      also: ['strings'],
      difficulty: 3,
      title: 'cin och mellanslag',
      goal: 'Veta att cin >> string läser ett ord.',
      prompt: 'Inmatningen är `Sir Arin`. Vad skrivs ut?',
      code: cpp`
        string name;
        cin >> name;
        cout << "Hej " << name << endl;`,
      options: ['Hej Sir Arin', 'Hej Sir', 'Hej Arin', 'Hej'],
      correct: [1],
      explanation: 'cin >> läser fram till första blanksteget. För hela raden används getline(cin, name).',
    },
    {
      id: 'm04-e09',
      kind: 'order',
      topic: 'io',
      difficulty: 1,
      title: 'Fråga och svara',
      goal: 'Ordna deklaration, inmatning och utskrift.',
      prompt: 'Sortera raderna så att programmet frågar efter guld, läser in det och skriver ut det dubbla. Med inmatningen `20` ska sista raden bli `Dubbelt: 40`.',
      lines: ['int gold;', 'cout << "Guld? ";', 'cin >> gold;', 'gold *= 2;', 'cout << "Dubbelt: " << gold << endl;'],
      alternatives: [[1, 0, 2, 3, 4]],
      stdin: '20',
      expectedOutput: 'Guld? Dubbelt: 40',
    },
  ],
};
