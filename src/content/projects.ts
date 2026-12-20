// Projekt: kravspecifikation, startkod och testbara delmål. Ingen färdig lösning finns i appen
// (referenslösningarna som testerna använder ligger i tests/cpp/projectSolutions.ts).
// Delmålens tester använder läget "contains": de nyckelrader som står i kraven ska finnas i
// rätt ordning, men menyer och extra text får du formulera fritt.
import type { Project } from './types';
import { cpp, REQ } from './helpers';
import { OOP } from './modules/level3';
import { MODERN } from './modules/level4';

const STATUS = (hp: number, gold: number, atk: number, day: number) => `HP: ${hp}/100 | Guld: ${gold} | Attack: ${atk} | Dag: ${day}`;

export const PROJECTS: Project[] = [
  {
    id: 'p-kingdom',
    level: 1,
    title: 'Medieval Kingdom',
    summary: 'Nivå 1:s slutprojekt: ett textbaserat rollspel med meny, butik, vila, utforskning och strider. Cirka 100–180 rader.',
    prerequisites: ['ifelse', 'logik', 'char', 'while', 'break'],
    spec: `
Du bygger ett litet textrollspel i **en enda main-funktion** (funktioner kommer på nivå 2). Allt du behöver finns i modul 1–12.

**Startvärden:** HP 100 (max 100), guld 20, attack 8, dag 1.

**Statusraden** skrivs exakt så här:
\`\`\`output
HP: 100/100 | Guld: 20 | Attack: 8 | Dag: 1
\`\`\`

**Menyval** (både liten och stor bokstav ska fungera):

| Val | Vad händer |
|---|---|
| s | Visa statusraden |
| v | Vila: +25 HP (aldrig över 100), dagen ökar med 1 |
| b | Butik: läs in ett nummer. 1 = Läkedryck 10 guld (+30 HP), 2 = Bättre svärd 25 guld (attack +4), 0 = lämna |
| u | Utforska: varannan gång strid, varannan gång en kista |
| q | Avsluta |

**Utforskning:** utforskning nummer 1 ger en Goblin (HP 20, skada 4, belöning 10 guld), nummer 3 en Varg (HP 30, skada 7, belöning 20), nummer 5 och senare ett Troll (HP 60, skada 15, belöning 50). Jämna nummer ger en kista med 15 guld.

**Strid:** läs in \`a\` (attackera) eller \`f\` (fly) tills någon faller. Fienden slår tillbaka bara om den lever. HP visas aldrig under 0.

**Slut:** att besegra Trollet räddar kungariket. Faller du är spelet slut. Avslutas spelet på något sätt skrivs alltid \`Dagar i kungariket: D\` sist.

> Tips: Bygg ett delmål i taget och kör testerna efter varje. Planera variablerna innan du skriver loopen.
`.trim(),
    starter: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      int main() {
          // Delmål 1: variabler, namn och välkomst

          return 0;
      }`,
    milestones: [
      {
        id: 'k1',
        title: 'Hjälten anländer',
        spec: 'Läs in hjältens namn (ett ord). Skriv `Välkommen till Kungariket, NAMN!` och sedan statusraden.',
        stdinHint: 'namn, t.ex. Arin',
        tests: [{ name: 'Välkomst', stdin: 'Arin\nq\n', mode: 'contains', expected: `Välkommen till Kungariket, Arin!\n${STATUS(100, 20, 8, 1)}` }],
        requires: [REQ.cin],
        hints: ['Skapa en variabel per värde: hp, gold, attack, day.', 'string name; cin >> name;'],
      },
      {
        id: 'k2',
        title: 'Huvudmenyn',
        spec: 'Gör en loop som läser ett menyval (char). `s` visar statusraden, `q` skriver `Farväl, NAMN!` och avslutar, allt annat ger `Ogiltigt val`. Efter loopen: `Dagar i kungariket: D`.',
        stdinHint: 't.ex. Arin s x q',
        tests: [
          { name: 'Meny', stdin: 'Arin\ns\nx\nQ\n', mode: 'contains', expected: `${STATUS(100, 20, 8, 1)}\n${STATUS(100, 20, 8, 1)}\nOgiltigt val\nFarväl, Arin!\nDagar i kungariket: 1` },
        ],
        requires: [REQ.while, REQ.char, REQ.or],
        hints: ["Läs valet i loopen: while (cin >> choice)", "Stor och liten bokstav: choice == 's' || choice == 'S'", 'Använd break för q.'],
      },
      {
        id: 'k3',
        title: 'Vila',
        spec: '`v` ger +25 HP (max 100) och ökar dagen. Skriv `Du vilar. HP: H/100`.',
        stdinHint: 't.ex. Arin v s q',
        tests: [{ name: 'Vila', stdin: 'Arin\nv\ns\nq\n', mode: 'contains', expected: `Du vilar. HP: 100/100\n${STATUS(100, 20, 8, 2)}\nDagar i kungariket: 2` }],
        hints: ['Öka hp först, kontrollera sedan om den är över 100.', 'day++'],
      },
      {
        id: 'k4',
        title: 'Butiken',
        spec: '`b` läser in ett nummer. Texter: `Du köpte en läkedryck. HP: H/100`, `Du köpte ett bättre svärd. Attack: A`, `Du har inte råd.`, `Du lämnar butiken.` och `Ogiltigt val` för andra nummer.',
        stdinHint: 't.ex. Arin b 2 b 1 b 0 s q',
        tests: [
          {
            name: 'Butik',
            stdin: 'Arin\nb\n2\nb\n1\nb\n0\nb\n9\ns\nq\n',
            mode: 'contains',
            expected: `Du har inte råd.\nDu köpte en läkedryck. HP: 100/100\nDu lämnar butiken.\nOgiltigt val\n${STATUS(100, 10, 8, 1)}`,
          },
        ],
        requires: [REQ.elseIf],
        hints: ['Nästla en if för "har råd" inuti varje vara.', 'Glöm inte att dra av guldet.'],
      },
      {
        id: 'k5',
        title: 'Utforska och strida',
        spec: '`u` räknar utforskningar. Jämna: `Du hittar en kista med 15 guld!`. Udda: `Fiende: NAMN (HP: H)` och en stridsloop. `a`: `Du slår NAMN. NAMN HP: H` och sedan, om fienden lever, `NAMN slår dig. Din HP: H`. `f`: `Du flyr!`. Annat: `Ogiltigt val`. Vinst: `Du besegrade NAMN och får G guld!`.',
        stdinHint: 't.ex. Arin u a a a u s q',
        tests: [
          {
            name: 'Goblin och kista',
            stdin: 'Arin\nu\na\na\na\nu\ns\nq\n',
            mode: 'contains',
            expected: [
              'Fiende: Goblin (HP: 20)',
              'Du slår Goblin. Goblin HP: 12',
              'Goblin slår dig. Din HP: 96',
              'Du slår Goblin. Goblin HP: 4',
              'Goblin slår dig. Din HP: 92',
              'Du slår Goblin. Goblin HP: 0',
              'Du besegrade Goblin och får 10 guld!',
              'Du hittar en kista med 15 guld!',
              STATUS(92, 45, 8, 1),
            ].join('\n'),
          },
          { name: 'Fly', stdin: 'Arin\nu\nx\nf\ns\nq\n', mode: 'contains', expected: `Fiende: Goblin (HP: 20)\nOgiltigt val\nDu flyr!\n${STATUS(100, 20, 8, 1)}` },
        ],
        requires: [REQ.and, REQ.break, REQ.modulo],
        hints: [
          'Räkna utforskningar i en variabel. explorations % 2 == 0 betyder jämnt.',
          'Sätt fiendens namn, HP, skada och belöning med if/else if innan striden.',
          'Stridsloopen: while (hp > 0 && enemyHp > 0 && cin >> action)',
          'Fly med break – det avslutar bara stridsloopen, inte huvudmenyn.',
        ],
      },
      {
        id: 'k6',
        title: 'Seger eller nederlag',
        spec: 'Besegrat Troll: `Du har räddat Kungariket!` och spelet slutar. HP 0: `Du har fallit. Spelet är slut.` och spelet slutar. Båda följs av `Dagar i kungariket: D`.',
        stdinHint: 'en hel spelomgång',
        tests: [
          {
            name: 'Seger',
            stdin: 'Arin\nu\na\na\na\nu\nb\n2\nu\na\na\na\nv\nu\nu\na\na\na\na\na\n',
            mode: 'contains',
            expected: [
              'Du köpte ett bättre svärd. Attack: 12',
              'Fiende: Varg (HP: 30)',
              'Du besegrade Varg och får 20 guld!',
              'Du vilar. HP: 100/100',
              'Fiende: Troll (HP: 60)',
              'Troll slår dig. Din HP: 40',
              'Du besegrade Troll och får 50 guld!',
              'Du har räddat Kungariket!',
              'Dagar i kungariket: 2',
            ].join('\n'),
          },
          {
            name: 'Nederlag',
            stdin: 'Arin\nu\nf\nu\nu\nf\nu\nu\na\na\na\na\na\na\na\na\n',
            mode: 'contains',
            expected: 'Fiende: Troll (HP: 60)\nTroll slår dig. Din HP: 10\nTroll slår dig. Din HP: 0\nDu har fallit. Spelet är slut.\nDagar i kungariket: 1',
          },
        ],
        hints: ['Använd en bool gameOver som huvudloopen kontrollerar.', 'Sätt HP till 0 om den blir negativ.', 'Skriv dagraden efter huvudloopen så att den alltid kommer sist.'],
      },
    ],
  },
  {
    id: 'p-inventory',
    level: 2,
    title: 'Inventariesystem',
    summary: 'Ett inventarie med structs, vector och funktioner: lägga till, visa, ta bort, viktgräns och sökning.',
    prerequisites: ['structs', 'vectors', 'funktioner'],
    spec: `
Bygg ett kommandostyrt inventarie.

\`\`\`cpp-norun
struct Item {
    string name;   // ett ord
    int value;     // guld
    int weight;    // kg
};
\`\`\`

| Kommando | Vad händer |
|---|---|
| \`l NAMN VÄRDE VIKT\` | Lägg till. Skriv \`NAMN lades till.\` |
| \`v\` | Visa alla som \`1. Svärd - 30 guld, 5 kg\`, sedan \`Totalt: V guld, W/20 kg\`. Tomt: \`Inventariet är tomt.\` före totalraden |
| \`t N\` | Ta bort nummer N: \`NAMN togs bort.\` eller \`Finns inte.\` |
| \`d\` | Dyraste föremålet: \`Dyrast: NAMN (V guld)\` |
| \`q\` | Avsluta med \`Hejdå!\` |

Maxvikten är 20 kg. Ett föremål som skulle göra inventariet för tungt läggs inte till: \`För tungt! (W/20 kg)\` där W är nuvarande vikt.
`.trim(),
    starter: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      struct Item {
          string name;
          int value;
          int weight;
      };

      int main() {
          vector<Item> items;

          return 0;
      }`,
    milestones: [
      {
        id: 'i1',
        title: 'Lägg till och visa',
        spec: 'Kommandona `l`, `v` och `q`.',
        tests: [
          { name: 'Två föremål', stdin: 'l Svärd 30 5 l Dryck 10 1 v q', mode: 'contains', expected: 'Svärd lades till.\nDryck lades till.\n1. Svärd - 30 guld, 5 kg\n2. Dryck - 10 guld, 1 kg\nTotalt: 40 guld, 6/20 kg\nHejdå!' },
          { name: 'Tomt', stdin: 'v q', mode: 'contains', expected: 'Inventariet är tomt.\nTotalt: 0 guld, 0/20 kg' },
        ],
        requires: [REQ.struct, REQ.vector, REQ.pushBack],
        hints: ['while (cin >> cmd && cmd != \'q\')', 'Läs direkt in i ett Item: cin >> it.name >> it.value >> it.weight;'],
      },
      {
        id: 'i2',
        title: 'Ta bort',
        spec: 'Kommandot `t N` (1-baserat).',
        tests: [{ name: 'Ta bort', stdin: 'l Svärd 30 5 l Dryck 10 1 t 1 t 7 v q', mode: 'contains', expected: 'Svärd togs bort.\nFinns inte.\n1. Dryck - 10 guld, 1 kg' }],
        hints: ['Kontrollera 1 <= n <= size().', 'items.erase(items.begin() + (n - 1));', 'Skriv namnet innan du tar bort föremålet.'],
      },
      {
        id: 'i3',
        title: 'Viktgräns',
        spec: 'Max 20 kg totalt.',
        tests: [{ name: 'För tungt', stdin: 'l Rustning 50 15 l Yxa 25 8 l Rep 2 5 v q', mode: 'contains', expected: 'Rustning lades till.\nFör tungt! (15/20 kg)\nRep lades till.\nTotalt: 52 guld, 20/20 kg' }],
        requires: [REQ.const],
        hints: ['const int MAX_WEIGHT = 20;', 'Exakt 20 kg är tillåtet: använd >.'],
      },
      {
        id: 'i4',
        title: 'Funktioner och sökning',
        spec: 'Kommandot `d`. Dela upp koden: `int totalWeight(const vector<Item>& items)` och `void printInventory(const vector<Item>& items)` ska finnas.',
        tests: [
          { name: 'Dyrast', stdin: 'l Svärd 30 5 l Amulett 80 1 l Dryck 10 1 d q', mode: 'contains', expected: 'Dyrast: Amulett (80 guld)' },
          { name: 'Dyrast i tomt', stdin: 'd q', mode: 'contains', expected: 'Inventariet är tomt.\nHejdå!' },
        ],
        requires: [REQ.func('totalWeight'), REQ.func('printInventory'), { pattern: 'const\\s+vector\\s*<\\s*Item\\s*>\\s*&', label: 'Tar vectorn som const-referens' }],
        hints: ['Spara index för det dyraste föremålet.', 'Flytta loopen som visar föremålen till printInventory.'],
      },
    ],
  },
  {
    id: 'p-combat',
    level: 2,
    title: 'Turbaserad strid',
    summary: 'Tre fiender i rad med structs och funktioner: attack, dryck, försvar och nivåhöjning.',
    prerequisites: ['structs', 'funktioner', 'vectors', 'while'],
    spec: `
\`\`\`cpp-norun
struct Fighter {
    string name;
    int hp;
    int maxHp;
    int attack;
    int defense;
    int potions;
};
\`\`\`

**Hjälten:** "Hjälte", 50/50 HP, attack 9, försvar 2, 2 drycker.
**Fiender i ordning:** Goblin (25 HP, attack 6, försvar 1), Orc (40, 9, 3), Drake (50, 12, 4).

**Skada** = angriparens attack − försvararens försvar, minst 1. Skriv den som funktionen \`int calcDamage(const Fighter& attacker, const Fighter& defender)\`.

Varje strid börjar med \`Fiende: NAMN (H HP)\`. Varje tur läses ett val:

| Val | Text | Fienden slår tillbaka? |
|---|---|---|
| \`a\` | \`Hjälte gör D skada. NAMN: H/MAX\` | ja, om den lever |
| \`d\` | \`Hjälte dricker en dryck. HP: H/MAX (N kvar)\` (+20, aldrig över max). Utan drycker: \`Inga drycker kvar.\` | ja (inte om dryck saknades) |
| \`f\` | \`Hjälte försvarar sig.\` | ja, med halverad skada (minst 1) |

Fiendens attack: \`NAMN gör D skada. Hjälte: H/MAX\`. HP går aldrig under 0.

Besegrad fiende: \`NAMN är besegrad!\`, sedan får hjälten +2 attack och +15 HP (aldrig över max): \`Hjälte blir starkare! Attack: A, HP: H/MAX\`. Alla besegrade: \`Alla fiender besegrade!\`. Hjälten faller: \`Hjälte har fallit mot NAMN.\`
`.trim(),
    starter: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      struct Fighter {
          string name;
          int hp;
          int maxHp;
          int attack;
          int defense;
          int potions;
      };

      int main() {
          Fighter hero = {"Hjälte", 50, 50, 9, 2, 2};

          return 0;
      }`,
    milestones: [
      {
        id: 'c1',
        title: 'Första striden',
        spec: 'calcDamage och en strid mot Goblin med bara `a`.',
        tests: [
          {
            name: 'Goblin',
            stdin: 'a a a a',
            mode: 'contains',
            expected: 'Fiende: Goblin (25 HP)\nHjälte gör 8 skada. Goblin: 17/25\nGoblin gör 4 skada. Hjälte: 46/50\nHjälte gör 8 skada. Goblin: 9/25\nGoblin gör 4 skada. Hjälte: 42/50\nHjälte gör 8 skada. Goblin: 1/25\nGoblin gör 4 skada. Hjälte: 38/50\nHjälte gör 8 skada. Goblin: 0/25\nGoblin är besegrad!',
          },
        ],
        requires: [REQ.struct, REQ.func('calcDamage')],
        hints: ['calcDamage returnerar attack - defense, men minst 1.', 'Stridsloopen: while (hero.hp > 0 && enemy.hp > 0 && cin >> action)'],
      },
      {
        id: 'c2',
        title: 'Dryck och försvar',
        spec: 'Valen `d` och `f`.',
        tests: [
          {
            name: 'Dryck och försvar',
            stdin: 'f d d d a',
            mode: 'contains',
            expected: 'Hjälte försvarar sig.\nGoblin gör 2 skada. Hjälte: 48/50\nHjälte dricker en dryck. HP: 50/50 (1 kvar)\nGoblin gör 4 skada. Hjälte: 46/50\nHjälte dricker en dryck. HP: 50/50 (0 kvar)\nGoblin gör 4 skada. Hjälte: 46/50\nInga drycker kvar.\nHjälte gör 8 skada. Goblin: 17/25',
          },
        ],
        hints: ['En bool defending som gäller under den här turen.', 'continue hoppar över fiendens tur när dryck saknas.'],
      },
      {
        id: 'c3',
        title: 'Tre fiender',
        spec: 'Alla tre fiender i en vector, nivåhöjning, seger och nederlag.',
        tests: [
          {
            name: 'Seger',
            stdin: 'a a a a a a a a a a a d a d a a a a',
            mode: 'contains',
            expected: 'Goblin är besegrad!\nHjälte blir starkare! Attack: 11, HP: 50/50\nFiende: Orc (40 HP)\nOrc är besegrad!\nHjälte blir starkare! Attack: 13, HP: 37/50\nFiende: Drake (50 HP)\nHjälte dricker en dryck. HP: 37/50 (1 kvar)\nDrake gör 10 skada. Hjälte: 7/50\nDrake är besegrad!\nAlla fiender besegrade!',
          },
          {
            name: 'Nederlag',
            stdin: 'a a a a a a a a a a a a a a',
            mode: 'contains',
            expected: 'Fiende: Drake (50 HP)\nDrake gör 10 skada. Hjälte: 0/50\nHjälte har fallit mot Drake.',
          },
        ],
        requires: [REQ.vector, { pattern: 'Fighter\\s*&', label: 'Använder Fighter som referens' }],
        hints: ['for (Fighter& enemy : enemies) – referens så att ändringar sparas.', 'Bryt med return 0; om hjälten faller.'],
      },
    ],
  },
  {
    id: 'p-dungeon',
    level: 2,
    title: 'Slutprojekt: Fängelsehålan',
    summary: 'Nivå 2:s slutprojekt. Planera först, bygg sedan en karta av rum med structs, vector och funktioner.',
    prerequisites: ['structs', 'vectors', 'funktioner', 'strings', 'debugging'],
    planning: [
      'Skriv med egna ord vad spelet ska göra, i fem meningar.',
      'Lista all data: vilka structs behövs och vilka fält har de?',
      'Lista funktionerna med namn, parametrar och returtyp. Vilka ändrar data (&) och vilka läser bara (const &)?',
      'Skriv main i pseudokod: start, loop, slut.',
      'Bestäm i vilken ordning du bygger, och hur du testar varje del.',
      'Skriv en instruktion till Claude som ber om granskning av din plan – inte om kod.',
    ],
    spec: `
Spelaren rör sig mellan sex rum. Rummen ligger i en \`vector<Room>\` och varje rum har index till grannrummen (-1 = ingen dörr).

| # | Rum | Norr | Söder | Öster | Väster | Guld | Fara |
|---|---|---|---|---|---|---|---|
| 0 | Porthallen | – | 3 | 1 | – | 0 | 0 |
| 1 | Vaktrummet | – | – | 2 | 0 | 10 | 0 |
| 2 | Skattkammaren | – | 5 | – | 1 | 40 | 15 |
| 3 | Brunnen | 0 | – | 4 | – | 5 | 0 |
| 4 | Fängelsehålan | – | – | 5 | 3 | 0 | 10 |
| 5 | Utgången | 2 | – | – | 4 | 0 | 0 |

Spelaren börjar i rum 0 med 20 HP och 0 guld. Kommandon: \`n\` \`s\` \`o\` \`v\` (norr, söder, öster, väster), \`t\` (titta), \`q\`.

- Varje gång spelaren kommer in i ett rum (även i början): \`Du är i: NAMN\`.
- Första besöket: guld plockas upp (\`Du hittar G guld! (Totalt: T)\`) och fara skadar (\`Ett monster anfaller! Du förlorar D HP. (HP: H)\`).
- HP 0: \`Du har fallit i fängelsehålan.\` och spelet slutar.
- Rum 5: \`Du har hittat utgången med T guld!\` och spelet slutar.
- Ingen dörr: \`Du kan inte gå dit.\`
- \`t\`: \`Du är i: NAMN\` och \`Utgångar:\` följt av de riktningar som finns, i ordningen norr söder öster väster, t.ex. \`Utgångar: norr öster\`.
`.trim(),
    starter: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      // Din plan först! Skriv structs och funktioner här.

      int main() {

          return 0;
      }`,
    milestones: [
      {
        id: 'd1',
        title: 'Kartan och förflyttning',
        spec: 'Rum, förflyttning, `t` och `Du kan inte gå dit.`',
        tests: [
          {
            name: 'Gå runt',
            stdin: 'o o v v n s t q',
            mode: 'contains',
            expected: 'Du är i: Porthallen\nDu är i: Vaktrummet\nDu är i: Skattkammaren\nDu är i: Vaktrummet\nDu är i: Porthallen\nDu kan inte gå dit.\nDu är i: Brunnen\nDu är i: Brunnen\nUtgångar: norr öster',
          },
        ],
        requires: [REQ.struct, REQ.vector],
        hints: ['struct Room { string name; int north, south, east, west; ... };', 'Spara spelarens rum som ett index.', 'Ett nytt rum = rooms[index].'],
      },
      {
        id: 'd2',
        title: 'Guld och besök',
        spec: 'Guld plockas bara upp vid första besöket.',
        tests: [{ name: 'Guld en gång', stdin: 'o v o o q', mode: 'contains', expected: 'Du hittar 10 guld! (Totalt: 10)\nDu är i: Porthallen\nDu är i: Vaktrummet\nDu är i: Skattkammaren\nDu hittar 40 guld! (Totalt: 50)' }],
        hints: ['Ett fält bool visited i Room.', 'Rummen måste ändras i vectorn: använd referens, Room& r = rooms[i];'],
      },
      {
        id: 'd3',
        title: 'Faror, seger och nederlag',
        spec: 'Fara, utgången och HP 0. Använd minst två egna funktioner.',
        tests: [
          { name: 'Utgången', stdin: 'o o s', mode: 'contains', expected: 'Ett monster anfaller! Du förlorar 15 HP. (HP: 5)\nDu är i: Utgången\nDu har hittat utgången med 50 guld!' },
          { name: 'Fallen', stdin: 'o o v v s o', mode: 'contains', expected: 'Du är i: Fängelsehålan\nEtt monster anfaller! Du förlorar 10 HP. (HP: 0)\nDu har fallit i fängelsehålan.' },
        ],
        requires: [{ pattern: '\\b(void|bool|int)\\s+\\w+\\s*\\([^)]*(Room|Player)[^)]*\\)\\s*\\{', label: 'Har en funktion som tar Room eller Player' }],
        hints: ['En funktion enterRoom(...) som sköter allt som händer när man går in i ett rum.', 'Låt den returnera false när spelet är slut.'],
      },
    ],
  },
  {
    id: 'p-oop',
    level: 4,
    title: 'Arenan',
    summary: 'Ett stridsspel med klasser: basklass, arv, virtual, override och en vector med pekare.',
    prerequisites: ['klasser', 'inkapsling', 'arv', 'pekare', 'modern'],
    spec: `
Bygg en arena där en hjälte möter monster i tur och ordning. Använd klasser:

\`\`\`cpp-norun
class Unit {                 // basklass: name, hp, alive(), takeDamage(d), virtual attack(round)
class Hero : public Unit     // "Hjälte", 80 HP, attack alltid 10
class Monster : public Unit  // basklass för monstren, med virtual string type()
class Goblin : public Monster   // typ "Goblin", attack 4
class Orc : public Monster      // typ "Orc", attack 7
class Dragon : public Monster   // typ "Drake", attack 15 om rundan är delbar med 3, annars 6
\`\`\`

**Indata:** antal monster N, sedan N rader \`TYP NAMN HP\` där TYP är \`g\`, \`o\` eller \`d\`. Lagra monstren i en \`vector\` med pekare, helst \`vector<unique_ptr<Monster>>\`.

**Lista:** \`Arena: N monster\`, sedan \`TYP NAMN (HP HP)\` för varje monster.

**Strid:** rundorna räknas från 1 och ökar med 1 varje gång hjälten slår, genom hela arenan. Hjälten slår först. HP går aldrig under 0.

| Händelse | Text |
|---|---|
| Hjälten slår | \`Runda R: Hjälte slår NAMN (H kvar)\` |
| Monstret lever och slår tillbaka | \`NAMN slår tillbaka: D skada (H kvar)\` (H = hjältens HP) |
| Monstret dör | \`NAMN är besegrad!\` |
| Hjälten dör | \`Hjälte föll mot NAMN.\` och programmet slutar |
| Alla besegrade | \`Seger! Hjälte har H HP kvar.\` |
`.trim(),
    starter: cpp`
      #include <iostream>
      #include <memory>
      #include <string>
      #include <vector>
      using namespace std;

      // Skriv klasserna här

      int main() {

          return 0;
      }`,
    milestones: [
      {
        id: 'o1',
        title: 'Arenans monster',
        spec: 'Klasserna och listan över monstren.',
        tests: [
          { name: 'Tre monster', stdin: '3 g Gnask 20 o Brak 35 d Smaug 40', mode: 'contains', expected: 'Arena: 3 monster\nGoblin Gnask (20 HP)\nOrc Brak (35 HP)\nDrake Smaug (40 HP)' },
          { name: 'Tom arena', stdin: '0', mode: 'contains', expected: 'Arena: 0 monster' },
        ],
        requires: [OOP.inherit, MODERN.ptrVector],
        hints: ['Börja med Unit och Monster, sedan de tre monsterklasserna.', 'type() ska vara virtual i Monster och override i varje monster.', 'Skapa rätt monster med make_unique<Goblin>(name, hp) beroende på typen.'],
      },
      {
        id: 'o2',
        title: 'Hjälten slår',
        spec: 'Hjälten slår varje monster tills det är besegrat.',
        tests: [
          { name: 'Två monster', stdin: '2 o Brak 15 g Gnask 5', mode: 'contains', expected: 'Runda 1: Hjälte slår Brak (5 kvar)\nRunda 2: Hjälte slår Brak (0 kvar)\nBrak är besegrad!\nRunda 3: Hjälte slår Gnask (0 kvar)\nGnask är besegrad!' },
        ],
        requires: [REQ.call('takeDamage')],
        hints: ['En for-loop över monstren, och i den en while-loop så länge både hjälten och monstret lever.', 'takeDamage ska se till att HP aldrig går under 0.', 'Öka rundan efter varje slag.'],
      },
      {
        id: 'o3',
        title: 'Monstren slår tillbaka',
        spec: 'Varje monster slår med sin egen attack. Draken slår hårt var tredje runda.',
        tests: [
          {
            name: 'Hela arenan',
            stdin: '3 g Gnask 20 o Brak 35 d Smaug 40',
            mode: 'contains',
            expected: 'Gnask slår tillbaka: 4 skada (76 kvar)\nBrak slår tillbaka: 7 skada (69 kvar)\nBrak slår tillbaka: 7 skada (55 kvar)\nRunda 7: Hjälte slår Smaug (30 kvar)\nSmaug slår tillbaka: 6 skada (49 kvar)\nSmaug slår tillbaka: 6 skada (43 kvar)\nSmaug slår tillbaka: 15 skada (28 kvar)\nSmaug är besegrad!',
          },
        ],
        requires: [OOP.virtual, OOP.override],
        hints: ['attack(int round) ska vara virtual i Unit och override i varje klass.', 'Anropa m->attack(round) via pekaren – då väljs rätt monsters attack.', 'Drakens attack: if (round % 3 == 0) return 15; return 6;'],
      },
      {
        id: 'o4',
        title: 'Seger eller förlust',
        spec: 'Slutet av spelet.',
        tests: [
          { name: 'Seger', stdin: '3 g Gnask 20 o Brak 35 d Smaug 40', mode: 'contains', expected: 'Seger! Hjälte har 28 HP kvar.' },
          { name: 'Förlust', stdin: '2 d Smaug 200 g Gnask 10', mode: 'contains', expected: 'Runda 9: Hjälte slår Smaug (110 kvar)\nSmaug slår tillbaka: 15 skada (0 kvar)\nHjälte föll mot Smaug.' },
          { name: 'Ett slag', stdin: '1 g Gnask 5', mode: 'contains', expected: 'Gnask är besegrad!\nSeger! Hjälte har 80 HP kvar.' },
        ],
        hints: ['Kontrollera efter varje monster om hjälten fortfarande lever.', 'Skriv Hjälte föll mot NAMN. och avsluta med return 0;'],
      },
    ],
  },
];
