// Uppdrag: en guidad stig från "Hej!" till små system. Varje uppdrag säger vad du ska
// försöka göra och vilken output som ska komma ut. Koden körs mot testfall; blir det fel
// ger appen tips. Alla lösningar verifieras mot g++ i tests/cpp.
import type { CodeRequirement, TestCase } from './types';
import { cpp, REQ } from './helpers';
import { OOP } from './modules/level3';
import { MODERN } from './modules/level4';

export interface Mission {
  id: string;
  chapter: number;
  title: string;
  /** Vad du ska försöka göra (Markdown). */
  brief: string;
  starter: string;
  tests: TestCase[];
  requires?: CodeRequirement[];
  /** Stegvisa tips, från en knuff till nästan lösningen. */
  hints: string[];
  solution: string;
  /** Uppdragsspecifika tips som visas om koden matchar mönstret och svaret är fel. */
  tips?: { match: string; text: string }[];
  stdinHint?: string;
  /** Modul med lektion om ämnet. */
  module: string;
}

export interface Chapter {
  number: number;
  title: string;
  summary: string;
}

export const CHAPTERS: Chapter[] = [
  { number: 1, title: 'Första stegen', summary: 'Skriv ut text med cout.' },
  { number: 2, title: 'Variabler', summary: 'Spara värden och använd dem.' },
  { number: 3, title: 'Inmatning och räkning', summary: 'Läs in med cin och räkna.' },
  { number: 4, title: 'Beslut', summary: 'if, else if och else.' },
  { number: 5, title: 'Tecken och menyer', summary: 'char, && och ||.' },
  { number: 6, title: 'Loopar', summary: 'while och for.' },
  { number: 7, title: 'Spelloopar', summary: 'break, menyer och strider.' },
  { number: 8, title: 'Funktioner', summary: 'Dela upp koden i delar.' },
  { number: 9, title: 'Listor och text', summary: 'vector och string.' },
  { number: 10, title: 'Små system', summary: 'struct och allt tillsammans.' },
  { number: 11, title: 'Klasser', summary: 'Egna typer med data och funktioner.' },
  { number: 12, title: 'Inkapsling', summary: 'private, konstruktorer och regler.' },
  { number: 13, title: 'Arv', summary: 'Basklasser, virtual och override.' },
  { number: 14, title: 'Pekare', summary: 'Referenser, pekare och nullptr.' },
  { number: 15, title: 'Modern C++', summary: 'auto, unique_ptr, lambdas och algoritmer.' },
];

const START = (extra = '', includes = '') => cpp`
  #include <iostream>${includes}
  using namespace std;

  int main() {${extra}
      // Skriv din kod här

      return 0;
  }`;
const STR = '\n#include <string>';
const VEC = '\n#include <string>\n#include <vector>';

const NO_ANSWER = (n: string, label = 'Skriver inte in svaret direkt') => ({ pattern: `<<\\s*"[^"]*\\b${n}\\b`, label, forbid: true });

export const MISSIONS: Mission[] = [
  // ---------------- Kapitel 1 ----------------
  {
    id: 'q01',
    chapter: 1,
    title: 'Hej!',
    module: 'm01',
    brief: 'Ditt allra första program. Få datorn att skriva **Hej!**\n\nAnvänd `cout << "..." << endl;` inuti main.',
    starter: START(),
    tests: [{ expected: 'Hej!' }],
    hints: ['Text skrivs inom dubbla citattecken: "Hej!"', 'cout << "Hej!" << endl;', 'Glöm inte semikolon i slutet av raden.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          cout << "Hej!" << endl;
          return 0;
      }`,
    tips: [{ match: "cout\\s*>>", text: 'cout använder << (pilarna pekar mot cout). >> används med cin.' }],
  },
  {
    id: 'q02',
    chapter: 1,
    title: 'Två rader',
    module: 'm01',
    brief: 'Skriv två rader. `endl` gör att nästa utskrift hamnar på en ny rad.',
    starter: START(),
    tests: [{ expected: 'Välkommen till CodeQuest!\nLåt äventyret börja.' }],
    hints: ['Två cout-rader, en för varje textrad.', 'Avsluta varje rad med << endl;'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          cout << "Välkommen till CodeQuest!" << endl;
          cout << "Låt äventyret börja." << endl;
          return 0;
      }`,
  },
  {
    id: 'q03',
    chapter: 1,
    title: 'Hjältekortet',
    module: 'm01',
    brief: 'Skriv ut ett hjältekort med tre rader, exakt som i förväntad output.',
    starter: START(),
    tests: [{ expected: 'Namn: Arin\nKlass: Riddare\nNivå: 1' }],
    hints: ['Tre cout-rader.', 'Mellanslaget efter kolon måste vara med.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          cout << "Namn: Arin" << endl;
          cout << "Klass: Riddare" << endl;
          cout << "Nivå: 1" << endl;
          return 0;
      }`,
  },
  {
    id: 'q04',
    chapter: 1,
    title: 'Rita ett svärd',
    module: 'm01',
    brief: 'Rita svärdet med text. Bakstreck `\\` är speciellt i C++-text: skriv `\\\\` för att få ett bakstreck.',
    starter: START(),
    tests: [{ expected: '  /\\\n  ||\n ====\n  ||' }],
    hints: ['Fyra cout-rader. Mellanslagen i början räknas.', 'Första raden: cout << "  /\\\\" << endl;'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          cout << "  /\\" << endl;
          cout << "  ||" << endl;
          cout << " ====" << endl;
          cout << "  ||" << endl;
          return 0;
      }`,
    tips: [{ match: '"\\s*/\\\\"', text: 'Ett ensamt \\ före " gör citattecknet till text. Skriv två bakstreck: \\\\' }],
  },
  {
    id: 'q05',
    chapter: 1,
    title: 'Drakens röst',
    module: 'm01',
    brief: 'Citattecken inuti text skrivs `\\"`. Skriv ut repliken exakt.',
    starter: START(),
    tests: [{ expected: 'Draken sa: "Ge mig guldet!"' }],
    hints: ['\\" blir ett citattecken i utskriften.', 'cout << "Draken sa: \\"Ge mig guldet!\\"" << endl;'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          cout << "Draken sa: \"Ge mig guldet!\"" << endl;
          return 0;
      }`,
  },

  // ---------------- Kapitel 2 ----------------
  {
    id: 'q06',
    chapter: 2,
    title: 'Spara HP',
    module: 'm02',
    brief: 'Skapa en variabel `int hp = 100;` och skriv ut den efter texten `HP: `.',
    starter: START(),
    tests: [{ expected: 'HP: 100' }],
    requires: [{ pattern: 'int\\s+hp\\s*=', label: 'Skapar variabeln hp' }, { pattern: '<<\\s*hp\\b', label: 'Skriver ut hp med cout' }, NO_ANSWER('100')],
    hints: ['int hp = 100;', 'cout << "HP: " << hp << endl;'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int hp = 100;
          cout << "HP: " << hp << endl;
          return 0;
      }`,
  },
  {
    id: 'q07',
    chapter: 2,
    title: 'Hitta guld',
    module: 'm03',
    brief: 'Du har 50 guld och hittar 25 till. Låt **programmet** räkna ut summan: ändra variabeln och skriv ut den.',
    starter: START('\n    int gold = 50;'),
    tests: [{ expected: 'Guld: 75' }],
    requires: [{ pattern: 'gold\\s*(\\+=|=\\s*gold\\s*\\+)', label: 'Ökar gold' }, NO_ANSWER('75')],
    hints: ['gold += 25; ökar värdet med 25.', 'Skriv sedan ut gold, inte talet 75.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int gold = 50;
          gold += 25;
          cout << "Guld: " << gold << endl;
          return 0;
      }`,
  },
  {
    id: 'q08',
    chapter: 2,
    title: 'Namn och nivå',
    module: 'm02',
    brief: 'Skapa `string name = "Mira";` och `int level = 3;`. Skriv ut dem i en mening.',
    starter: START('', STR),
    tests: [{ expected: 'Mira är nivå 3' }],
    requires: [{ pattern: 'string\\s+name', label: 'Skapar string name' }, { pattern: 'int\\s+level', label: 'Skapar int level' }],
    hints: ['cout << name << " är nivå " << level << endl;', 'Mellanslagen ligger inuti texten.'],
    solution: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      int main() {
          string name = "Mira";
          int level = 3;
          cout << name << " är nivå " << level << endl;
          return 0;
      }`,
  },
  {
    id: 'q09',
    chapter: 2,
    title: 'Byt vapen mellan händerna',
    module: 'm02',
    brief: 'Vänster hand har skada 5, höger 9. Byt värdena med hjälp av en tredje variabel, och skriv ut dem.',
    starter: START('\n    int left = 5;\n    int right = 9;'),
    tests: [{ expected: 'Vänster: 9, Höger: 5' }],
    requires: [{ pattern: 'left\\s*=\\s*right', label: 'left får rights värde' }],
    hints: ['Om du skriver left = right; försvinner det gamla värdet i left.', 'Spara först: int temp = left;', 'temp = left; left = right; right = temp;'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int left = 5;
          int right = 9;
          int temp = left;
          left = right;
          right = temp;
          cout << "Vänster: " << left << ", Höger: " << right << endl;
          return 0;
      }`,
  },

  // ---------------- Kapitel 3 ----------------
  {
    id: 'q10',
    chapter: 3,
    title: 'Vad heter du?',
    module: 'm04',
    brief: 'Läs in ett namn med `cin` och hälsa.',
    starter: START('', STR),
    stdinHint: 'ett namn, t.ex. Arin',
    tests: [
      { stdin: 'Arin', expected: 'Hej, Arin!' },
      { stdin: 'Mira', expected: 'Hej, Mira!' },
    ],
    requires: [REQ.cin],
    hints: ['string name;', 'cin >> name;', 'cout << "Hej, " << name << "!" << endl;'],
    solution: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      int main() {
          string name;
          cin >> name;
          cout << "Hej, " << name << "!" << endl;
          return 0;
      }`,
    tips: [{ match: 'cin\\s*<<', text: 'cin använder >> (pilarna pekar mot variabeln).' }],
  },
  {
    id: 'q11',
    chapter: 3,
    title: 'Skadan',
    module: 'm03',
    brief: 'Läs in attack och rustning. Skadan är attack minus rustning.',
    starter: START(),
    stdinHint: 'två tal, t.ex. 12 4',
    tests: [
      { stdin: '12 4', expected: 'Skada: 8' },
      { stdin: '30 11', expected: 'Skada: 19' },
    ],
    requires: [REQ.cin],
    hints: ['int attack; int armor;', 'cin >> attack >> armor;', 'cout << "Skada: " << attack - armor << endl;'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int attack;
          int armor;
          cin >> attack >> armor;
          cout << "Skada: " << attack - armor << endl;
          return 0;
      }`,
  },
  {
    id: 'q12',
    chapter: 3,
    title: 'Dela bytet',
    module: 'm03',
    brief: 'Läs in guld och antal spelare. Skriv hur mycket var och en får och hur mycket som blir över. `%` ger resten.',
    starter: START(),
    stdinHint: 'guld och spelare, t.ex. 23 4',
    tests: [
      { stdin: '23 4', expected: 'Var och en: 5\nÖver: 3' },
      { stdin: '30 3', expected: 'Var och en: 10\nÖver: 0' },
    ],
    requires: [REQ.modulo],
    hints: ['gold / players ger hela delar.', 'gold % players ger resten.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int gold;
          int players;
          cin >> gold >> players;
          cout << "Var och en: " << gold / players << endl;
          cout << "Över: " << gold % players << endl;
          return 0;
      }`,
  },
  {
    id: 'q13',
    chapter: 3,
    title: 'Speltid',
    module: 'm03',
    brief: 'Läs in antal sekunder och skriv dem som minuter och sekunder.',
    starter: START(),
    stdinHint: 'sekunder, t.ex. 135',
    tests: [
      { stdin: '135', expected: '2 min 15 s' },
      { stdin: '59', expected: '0 min 59 s' },
      { stdin: '600', expected: '10 min 0 s' },
    ],
    hints: ['En minut är 60 sekunder.', 'minuter = sek / 60, sekunder = sek % 60'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int seconds;
          cin >> seconds;
          cout << seconds / 60 << " min " << seconds % 60 << " s" << endl;
          return 0;
      }`,
  },
  {
    id: 'q14',
    chapter: 3,
    title: 'Medelskada',
    module: 'm03',
    brief: 'Läs in tre träffar och skriv medelvärdet (heltal räcker – decimalerna försvinner med int).',
    starter: START(),
    stdinHint: 'tre tal, t.ex. 10 20 31',
    tests: [
      { stdin: '10 20 31', expected: 'Medel: 20' },
      { stdin: '5 5 6', expected: 'Medel: 5' },
    ],
    hints: ['Summera först, dela sedan.', '(a + b + c) / 3 – parenteserna behövs.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int a;
          int b;
          int c;
          cin >> a >> b >> c;
          cout << "Medel: " << (a + b + c) / 3 << endl;
          return 0;
      }`,
    tips: [{ match: 'a\\s*\\+\\s*b\\s*\\+\\s*c\\s*/\\s*3', text: 'Utan parenteser delas bara c med 3. Skriv (a + b + c) / 3.' }],
  },

  // ---------------- Kapitel 4 ----------------
  {
    id: 'q15',
    chapter: 4,
    title: 'Lever hjälten?',
    module: 'm06',
    brief: 'Läs in HP. Mer än 0 → `Lever`, annars `Besegrad`.',
    starter: START(),
    stdinHint: 'HP, t.ex. 12',
    tests: [
      { stdin: '12', expected: 'Lever' },
      { stdin: '0', expected: 'Besegrad' },
      { stdin: '-5', expected: 'Besegrad' },
    ],
    requires: [REQ.if, REQ.else],
    hints: ['if (hp > 0) { ... } else { ... }', 'Testa med 0: ska ge Besegrad.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int hp;
          cin >> hp;
          if (hp > 0) {
              cout << "Lever" << endl;
          } else {
              cout << "Besegrad" << endl;
          }
          return 0;
      }`,
    tips: [{ match: 'hp\\s*>=\\s*0', text: '>= 0 betyder att 0 HP räknas som levande. Ska det vara > 0?' }],
  },
  {
    id: 'q16',
    chapter: 4,
    title: 'Har du råd?',
    module: 'm06',
    brief: 'Läs in guld och pris. Räcker guldet: skriv `Köpt! Kvar: X`. Annars `För dyrt`.',
    starter: START(),
    stdinHint: 'guld och pris, t.ex. 50 30',
    tests: [
      { stdin: '50 30', expected: 'Köpt! Kvar: 20' },
      { stdin: '30 30', expected: 'Köpt! Kvar: 0' },
      { stdin: '10 30', expected: 'För dyrt' },
    ],
    requires: [REQ.if],
    hints: ['Exakt rätt summa räcker – använd >=.', 'Kvar = gold - price.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int gold;
          int price;
          cin >> gold >> price;
          if (gold >= price) {
              cout << "Köpt! Kvar: " << gold - price << endl;
          } else {
              cout << "För dyrt" << endl;
          }
          return 0;
      }`,
  },
  {
    id: 'q17',
    chapter: 4,
    title: 'Hälsomätaren',
    module: 'm06',
    brief: 'Läs in HP. 70 eller mer: `Stark`. 30 eller mer: `Skadad`. Över 0: `Kritisk`. Annars `Besegrad`.',
    starter: START(),
    stdinHint: 'HP',
    tests: [
      { stdin: '70', expected: 'Stark' },
      { stdin: '69', expected: 'Skadad' },
      { stdin: '30', expected: 'Skadad' },
      { stdin: '1', expected: 'Kritisk' },
      { stdin: '0', expected: 'Besegrad' },
    ],
    requires: [REQ.elseIf],
    hints: ['Börja med det högsta villkoret.', 'if (hp >= 70) ... else if (hp >= 30) ... else if (hp > 0) ... else ...'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int hp;
          cin >> hp;
          if (hp >= 70) {
              cout << "Stark" << endl;
          } else if (hp >= 30) {
              cout << "Skadad" << endl;
          } else if (hp > 0) {
              cout << "Kritisk" << endl;
          } else {
              cout << "Besegrad" << endl;
          }
          return 0;
      }`,
    tips: [{ match: 'if\\s*\\(\\s*hp\\s*>\\s*0\\s*\\)[\\s\\S]*else\\s+if\\s*\\(\\s*hp\\s*>=\\s*70', text: 'Villkoren prövas uppifrån. hp > 0 fångar allt – lägg det högsta villkoret först.' }],
  },
  {
    id: 'q18',
    chapter: 4,
    title: 'Vems tur?',
    module: 'm06',
    brief: 'Läs in turnumret. Jämn tur: `Hjältens tur`. Udda: `Fiendens tur`.',
    starter: START(),
    stdinHint: 'tur, t.ex. 4',
    tests: [
      { stdin: '4', expected: 'Hjältens tur' },
      { stdin: '7', expected: 'Fiendens tur' },
      { stdin: '0', expected: 'Hjältens tur' },
    ],
    requires: [REQ.modulo],
    hints: ['Ett tal är jämnt om resten vid delning med 2 är 0.', 'if (turn % 2 == 0)'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int turn;
          cin >> turn;
          if (turn % 2 == 0) {
              cout << "Hjältens tur" << endl;
          } else {
              cout << "Fiendens tur" << endl;
          }
          return 0;
      }`,
  },
  {
    id: 'q19',
    chapter: 4,
    title: 'Den låsta porten',
    module: 'm07',
    brief: 'Läs in om du har nyckel (1 eller 0) och hur mycket guld du har. Porten öppnas med nyckel **och** minst 10 guld i tull.\n\n- Ingen nyckel: `Du behöver en nyckel`\n- Nyckel men under 10 guld: `Du behöver mer guld`\n- Annars: `Porten öppnas`',
    starter: START(),
    stdinHint: 'nyckel och guld, t.ex. 1 15',
    tests: [
      { stdin: '1 15', expected: 'Porten öppnas' },
      { stdin: '1 10', expected: 'Porten öppnas' },
      { stdin: '0 50', expected: 'Du behöver en nyckel' },
      { stdin: '1 3', expected: 'Du behöver mer guld' },
    ],
    requires: [REQ.and],
    hints: ['if (key == 1 && gold >= 10)', 'Sedan else if (key == 0) och sist else.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int key;
          int gold;
          cin >> key >> gold;
          if (key == 1 && gold >= 10) {
              cout << "Porten öppnas" << endl;
          } else if (key == 0) {
              cout << "Du behöver en nyckel" << endl;
          } else {
              cout << "Du behöver mer guld" << endl;
          }
          return 0;
      }`,
    tips: [{ match: '[^=!<>]=\\s*1\\s*&&|\\(\\s*key\\s*=\\s*[01]\\s*\\)', text: '= sätter ett värde, == jämför. I villkor ska det vara ==.' }],
  },

  // ---------------- Kapitel 5 ----------------
  {
    id: 'q20',
    chapter: 5,
    title: 'Grottan',
    module: 'm08',
    brief: 'Läs in ett tecken. `j` eller `J`: `Du går in i grottan`. `n` eller `N`: `Du vänder om`. Annat: `Svara j eller n`.',
    starter: START(),
    stdinHint: 'ett tecken',
    tests: [
      { stdin: 'j', expected: 'Du går in i grottan' },
      { stdin: 'J', expected: 'Du går in i grottan' },
      { stdin: 'N', expected: 'Du vänder om' },
      { stdin: 'x', expected: 'Svara j eller n' },
    ],
    requires: [REQ.char, REQ.or],
    hints: ['char answer; cin >> answer;', "Tecken skrivs med enkla citattecken: 'j'", "if (answer == 'j' || answer == 'J')"],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          char answer;
          cin >> answer;
          if (answer == 'j' || answer == 'J') {
              cout << "Du går in i grottan" << endl;
          } else if (answer == 'n' || answer == 'N') {
              cout << "Du vänder om" << endl;
          } else {
              cout << "Svara j eller n" << endl;
          }
          return 0;
      }`,
    tips: [
      { match: "==\\s*\"[a-zA-Z]\"", text: 'Ett tecken skrivs med enkla citattecken: \'j\', inte "j".' },
      { match: "==\\s*'j'\\s*\\|\\|\\s*'J'", text: "Varje del måste vara en hel jämförelse: answer == 'j' || answer == 'J'." },
    ],
  },
  {
    id: 'q21',
    chapter: 5,
    title: 'Stridsmenyn',
    module: 'm08',
    brief: 'Läs in ett val: `a` = `Du attackerar!`, `f` = `Du försvarar dig.`, `d` = `Du dricker en dryck.` Stora bokstäver ska också fungera. Annat: `Ogiltigt val`.',
    starter: START(),
    stdinHint: 'a, f eller d',
    tests: [
      { stdin: 'a', expected: 'Du attackerar!' },
      { stdin: 'F', expected: 'Du försvarar dig.' },
      { stdin: 'd', expected: 'Du dricker en dryck.' },
      { stdin: 'q', expected: 'Ogiltigt val' },
    ],
    requires: [REQ.char],
    hints: ['Samma mönster som i Grottan, med tre val.', "choice == 'f' || choice == 'F'"],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          char choice;
          cin >> choice;
          if (choice == 'a' || choice == 'A') {
              cout << "Du attackerar!" << endl;
          } else if (choice == 'f' || choice == 'F') {
              cout << "Du försvarar dig." << endl;
          } else if (choice == 'd' || choice == 'D') {
              cout << "Du dricker en dryck." << endl;
          } else {
              cout << "Ogiltigt val" << endl;
          }
          return 0;
      }`,
  },
  {
    id: 'q22',
    chapter: 5,
    title: 'Runläsaren',
    module: 'm08',
    brief: "Läs in ett tecken. Är det en siffra (`'0'`–`'9'`): `Siffra`. En bokstav a–z eller A–Z: `Bokstav`. Annars `Annat tecken`.",
    starter: START(),
    stdinHint: 'ett tecken',
    tests: [
      { stdin: '7', expected: 'Siffra' },
      { stdin: 'g', expected: 'Bokstav' },
      { stdin: 'Q', expected: 'Bokstav' },
      { stdin: '#', expected: 'Annat tecken' },
    ],
    requires: [REQ.and, REQ.or],
    hints: ["Tecken kan jämföras med < och >: c >= '0' && c <= '9'", "Bokstav: (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z')"],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          char c;
          cin >> c;
          if (c >= '0' && c <= '9') {
              cout << "Siffra" << endl;
          } else if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z')) {
              cout << "Bokstav" << endl;
          } else {
              cout << "Annat tecken" << endl;
          }
          return 0;
      }`,
  },

  // ---------------- Kapitel 6 ----------------
  {
    id: 'q23',
    chapter: 6,
    title: 'Nedräkning',
    module: 'm09',
    brief: 'Läs in ett tal N. Räkna ned från N till 1, ett tal per rad, och skriv sedan `Start!`.',
    starter: START(),
    stdinHint: 'N, t.ex. 3',
    tests: [
      { stdin: '3', expected: '3\n2\n1\nStart!' },
      { stdin: '1', expected: '1\nStart!' },
    ],
    requires: [{ pattern: '\\b(for|while)\\s*\\(', label: 'Använder en loop' }],
    hints: ['while (n > 0) { ... }', 'Skriv ut n, minska sedan med n--.', 'Skriv Start! efter loopen.'],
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
  },
  {
    id: 'q24',
    chapter: 6,
    title: 'Stridsropet',
    module: 'm10',
    brief: 'Läs in N och skriv `För kungariket!` N gånger.',
    starter: START(),
    stdinHint: 'N',
    tests: [
      { stdin: '3', expected: 'För kungariket!\nFör kungariket!\nFör kungariket!' },
      { stdin: '1', expected: 'För kungariket!' },
    ],
    requires: [REQ.for],
    hints: ['for (int i = 0; i < n; i++)', 'Lägg cout-raden mellan { och }.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int n;
          cin >> n;
          for (int i = 0; i < n; i++) {
              cout << "För kungariket!" << endl;
          }
          return 0;
      }`,
    tips: [{ match: 'i\\s*<=\\s*n', text: 'Med i = 0 och i <= n blir det ett varv för mycket. Använd i < n (eller börja på 1).' }],
  },
  {
    id: 'q25',
    chapter: 6,
    title: 'XP-summan',
    module: 'm10',
    brief: 'Nivå 1 ger 1 XP, nivå 2 ger 2 XP och så vidare. Läs in N och skriv summan för nivå 1 till N.',
    starter: START(),
    stdinHint: 'N',
    tests: [
      { stdin: '4', expected: 'Summa: 10' },
      { stdin: '1', expected: 'Summa: 1' },
      { stdin: '10', expected: 'Summa: 55' },
    ],
    requires: [{ pattern: '\\b(for|while)\\s*\\(', label: 'Använder en loop' }],
    hints: ['Skapa int sum = 0; före loopen.', 'I loopen: sum += i;', 'Skriv ut efter loopen.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int n;
          cin >> n;
          int sum = 0;
          for (int i = 1; i <= n; i++) {
              sum += i;
          }
          cout << "Summa: " << sum << endl;
          return 0;
      }`,
  },
  {
    id: 'q26',
    chapter: 6,
    title: 'Samla mynt',
    module: 'm09',
    brief: 'Läs in mynt tills talet 0 kommer. Skriv sedan totalen och hur många högar det var (0 räknas inte).',
    starter: START(),
    stdinHint: 't.ex. 5 10 3 0',
    tests: [
      { stdin: '5 10 3 0', expected: 'Totalt: 18\nHögar: 3' },
      { stdin: '0', expected: 'Totalt: 0\nHögar: 0' },
    ],
    requires: [REQ.while],
    hints: ['Läs första värdet före loopen.', 'while (coins != 0) { total += coins; count++; cin >> coins; }'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int coins;
          int total = 0;
          int count = 0;
          cin >> coins;
          while (coins != 0) {
              total += coins;
              count++;
              cin >> coins;
          }
          cout << "Totalt: " << total << endl;
          cout << "Högar: " << count << endl;
          return 0;
      }`,
  },
  {
    id: 'q27',
    chapter: 6,
    title: 'Gånger-tabellen',
    module: 'm10',
    brief: 'Läs in ett tal och skriv dess gångertabell från 1 till 5, i formatet `3 x 1 = 3`.',
    starter: START(),
    stdinHint: 'ett tal',
    tests: [
      { stdin: '3', expected: '3 x 1 = 3\n3 x 2 = 6\n3 x 3 = 9\n3 x 4 = 12\n3 x 5 = 15' },
      { stdin: '7', expected: '7 x 1 = 7\n7 x 2 = 14\n7 x 3 = 21\n7 x 4 = 28\n7 x 5 = 35' },
    ],
    requires: [REQ.for],
    hints: ['for (int i = 1; i <= 5; i++)', 'cout << n << " x " << i << " = " << n * i << endl;'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int n;
          cin >> n;
          for (int i = 1; i <= 5; i++) {
              cout << n << " x " << i << " = " << n * i << endl;
          }
          return 0;
      }`,
  },
  {
    id: 'q28',
    chapter: 6,
    title: 'Gissa talet',
    module: 'm09',
    brief: 'Det hemliga talet är 7. Läs in gissningar tills rätt tal kommer. Skriv `För lågt` eller `För högt` efter varje fel gissning, och till sist `Rätt på N försök!`.',
    starter: START('\n    int secret = 7;'),
    stdinHint: 't.ex. 3 9 7',
    tests: [
      { stdin: '3 9 7', expected: 'För lågt\nFör högt\nRätt på 3 försök!' },
      { stdin: '7', expected: 'Rätt på 1 försök!' },
    ],
    requires: [REQ.while],
    hints: ['Räkna försöken i en variabel.', 'Läs en gissning, öka försök, jämför.', 'Loopen fortsätter så länge guess != secret.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int secret = 7;
          int guess;
          int tries = 0;
          cin >> guess;
          tries++;
          while (guess != secret) {
              if (guess < secret) {
                  cout << "För lågt" << endl;
              } else {
                  cout << "För högt" << endl;
              }
              cin >> guess;
              tries++;
          }
          cout << "Rätt på " << tries << " försök!" << endl;
          return 0;
      }`,
  },
  {
    id: 'q29',
    chapter: 6,
    title: 'Rita en mur',
    module: 'm10',
    brief: 'Läs in bredd och höjd. Rita en mur av `#` med så många tecken per rad och så många rader.',
    starter: START(),
    stdinHint: 'bredd höjd, t.ex. 4 2',
    tests: [
      { stdin: '4 2', expected: '####\n####' },
      { stdin: '1 3', expected: '#\n#\n#' },
    ],
    requires: [REQ.for],
    hints: ['En loop för raderna och en loop inuti för tecknen.', 'Efter den inre loopen: cout << endl;'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int w;
          int h;
          cin >> w >> h;
          for (int row = 0; row < h; row++) {
              for (int col = 0; col < w; col++) {
                  cout << "#";
              }
              cout << endl;
          }
          return 0;
      }`,
  },

  // ---------------- Kapitel 7 ----------------
  {
    id: 'q30',
    chapter: 7,
    title: 'Fällan',
    module: 'm11',
    brief: 'Läs in tal ett i taget. Vid det första negativa talet: skriv `Fälla vid steg N!` (N = vilket tal i ordningen) och avbryt med `break`.',
    starter: START(),
    stdinHint: 't.ex. 4 2 -1 5',
    tests: [
      { stdin: '4 2 -1 5', expected: 'Fälla vid steg 3!' },
      { stdin: '-8', expected: 'Fälla vid steg 1!' },
    ],
    requires: [REQ.break],
    hints: ['while (true) eller while (cin >> x)', 'Räkna steg med en variabel.', 'if (x < 0) { cout ...; break; }'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int x;
          int step = 0;
          while (cin >> x) {
              step++;
              if (x < 0) {
                  cout << "Fälla vid steg " << step << "!" << endl;
                  break;
              }
          }
          return 0;
      }`,
  },
  {
    id: 'q31',
    chapter: 7,
    title: 'Huvudmenyn',
    module: 'm11',
    brief: 'Läs kommandon i en loop: `h` = `Hej, äventyrare!`, `s` = `Allt väl.`, `q` = `Hejdå!` och avsluta. Allt annat: `Okänt kommando`.',
    starter: START(),
    stdinHint: 't.ex. h x s q',
    tests: [
      { stdin: 'h x s q', expected: 'Hej, äventyrare!\nOkänt kommando\nAllt väl.\nHejdå!' },
      { stdin: 'q', expected: 'Hejdå!' },
    ],
    requires: [REQ.char, REQ.break],
    hints: ['while (true) { char c; cin >> c; ... }', "if (c == 'q') { cout << \"Hejdå!\" << endl; break; }"],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          while (true) {
              char c;
              cin >> c;
              if (c == 'q') {
                  cout << "Hejdå!" << endl;
                  break;
              } else if (c == 'h') {
                  cout << "Hej, äventyrare!" << endl;
              } else if (c == 's') {
                  cout << "Allt väl." << endl;
              } else {
                  cout << "Okänt kommando" << endl;
              }
          }
          return 0;
      }`,
  },
  {
    id: 'q32',
    chapter: 7,
    title: 'Striden',
    module: 'm12',
    brief: 'Hjälten har 30 HP och gör 8 skada. Läs in fiendens HP och skada. De slår varannan gång, hjälten först. Fienden slår bara om den lever. Skriv sedan antal rundor och vem som vann.\n\nFörsta raden: `Rundor: N`. Andra raden: `Seger!` eller `Förlust!`.',
    starter: START('\n    int hp = 30;\n    int attack = 8;'),
    stdinHint: 'fiendens HP och skada, t.ex. 20 6',
    tests: [
      { stdin: '20 6', expected: 'Rundor: 3\nSeger!' },
      { stdin: '50 12', expected: 'Rundor: 3\nFörlust!' },
      { stdin: '8 99', expected: 'Rundor: 1\nSeger!' },
    ],
    requires: [REQ.while, REQ.and],
    hints: ['while (hp > 0 && enemyHp > 0)', 'I loopen: fienden tar skada, sedan om den lever: hjälten tar skada. rounds++.', 'Efter loopen: if (hp > 0) Seger annars Förlust.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          int hp = 30;
          int attack = 8;
          int enemyHp;
          int enemyAttack;
          cin >> enemyHp >> enemyAttack;
          int rounds = 0;
          while (hp > 0 && enemyHp > 0) {
              enemyHp -= attack;
              if (enemyHp > 0) {
                  hp -= enemyAttack;
              }
              rounds++;
          }
          cout << "Rundor: " << rounds << endl;
          if (hp > 0) {
              cout << "Seger!" << endl;
          } else {
              cout << "Förlust!" << endl;
          }
          return 0;
      }`,
    tips: [{ match: 'hp\\s*>\\s*0\\s*\\|\\|', text: 'Med || fortsätter striden tills båda har fallit. Striden ska sluta när någon faller: använd &&.' }],
  },
  {
    id: 'q33',
    chapter: 7,
    title: 'Marknaden',
    module: 'm12',
    brief: 'Du har 100 guld. Läs in varunummer tills 0 kommer. `1` = Dryck (20 guld), `2` = Svärd (50 guld). Skriv `Köpt Dryck, kvar 80` och så vidare, eller `För lite guld`. Okänt nummer: `Finns inte`. Sist: `Guld kvar: X`.',
    starter: START('\n    int gold = 100;'),
    stdinHint: 't.ex. 2 2 1 0',
    tests: [
      { stdin: '2 2 1 0', expected: 'Köpt Svärd, kvar 50\nKöpt Svärd, kvar 0\nFör lite guld\nGuld kvar: 0' },
      { stdin: '1 9 0', expected: 'Köpt Dryck, kvar 80\nFinns inte\nGuld kvar: 80' },
    ],
    requires: [REQ.while],
    hints: ['Läs numret i loopen och avsluta vid 0.', 'Bestäm namn och pris, kontrollera sedan om guldet räcker.'],
    solution: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      int main() {
          int gold = 100;
          int item;
          while (cin >> item && item != 0) {
              string name;
              int price;
              if (item == 1) {
                  name = "Dryck";
                  price = 20;
              } else if (item == 2) {
                  name = "Svärd";
                  price = 50;
              } else {
                  cout << "Finns inte" << endl;
                  continue;
              }
              if (gold >= price) {
                  gold -= price;
                  cout << "Köpt " << name << ", kvar " << gold << endl;
              } else {
                  cout << "För lite guld" << endl;
              }
          }
          cout << "Guld kvar: " << gold << endl;
          return 0;
      }`,
  },

  // ---------------- Kapitel 8 ----------------
  {
    id: 'q34',
    chapter: 8,
    title: 'Hälsningsfunktionen',
    module: 'm13',
    brief: 'Skriv funktionen `void greet(string name)` som skriver `Välkommen, NAMN!`. Läs in två namn i main och anropa funktionen för båda.',
    starter: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      // Skriv funktionen greet här

      int main() {

          return 0;
      }`,
    stdinHint: 'två namn',
    tests: [{ stdin: 'Arin Mira', expected: 'Välkommen, Arin!\nVälkommen, Mira!' }],
    requires: [REQ.func('greet')],
    hints: ['void greet(string name) { cout << ... ; }', 'Funktionen ska stå ovanför main.', 'I main: läs a och b, anropa greet(a); greet(b);'],
    solution: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      void greet(string name) {
          cout << "Välkommen, " << name << "!" << endl;
      }

      int main() {
          string a;
          string b;
          cin >> a >> b;
          greet(a);
          greet(b);
          return 0;
      }`,
  },
  {
    id: 'q35',
    chapter: 8,
    title: 'Skadeformeln',
    module: 'm13',
    brief: 'Skriv `int calcDamage(int attack, int armor)` som returnerar attack minus rustning, men **aldrig under 0**. Läs in två par och skriv skadan för varje.',
    starter: cpp`
      #include <iostream>
      using namespace std;

      // Skriv calcDamage här

      int main() {

          return 0;
      }`,
    stdinHint: 'fyra tal: attack rustning attack rustning',
    tests: [
      { stdin: '12 4 3 9', expected: '8\n0' },
      { stdin: '5 5 20 1', expected: '0\n19' },
    ],
    requires: [REQ.func('calcDamage'), { pattern: '\\breturn\\b', label: 'Använder return' }],
    hints: ['int damage = attack - armor;', 'if (damage < 0) return 0;', 'I main: cout << calcDamage(a, b) << endl;'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      int calcDamage(int attack, int armor) {
          int damage = attack - armor;
          if (damage < 0) {
              return 0;
          }
          return damage;
      }

      int main() {
          int a1;
          int r1;
          int a2;
          int r2;
          cin >> a1 >> r1 >> a2 >> r2;
          cout << calcDamage(a1, r1) << endl;
          cout << calcDamage(a2, r2) << endl;
          return 0;
      }`,
  },
  {
    id: 'q36',
    chapter: 8,
    title: 'Lever de?',
    module: 'm13',
    brief: 'Skriv `bool isAlive(int hp)`. Läs in tre HP-värden och skriv `Lever` eller `Död` för vart och ett, med hjälp av funktionen.',
    starter: cpp`
      #include <iostream>
      using namespace std;

      int main() {

          return 0;
      }`,
    stdinHint: 'tre tal',
    tests: [{ stdin: '10 0 -3', expected: 'Lever\nDöd\nDöd' }],
    requires: [REQ.func('isAlive'), { pattern: '\\bbool\\s+isAlive', label: 'Returnerar bool' }],
    hints: ['bool isAlive(int hp) { return hp > 0; }', 'Använd en for-loop som går tre varv i main.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      bool isAlive(int hp) {
          return hp > 0;
      }

      int main() {
          for (int i = 0; i < 3; i++) {
              int hp;
              cin >> hp;
              if (isAlive(hp)) {
                  cout << "Lever" << endl;
              } else {
                  cout << "Död" << endl;
              }
          }
          return 0;
      }`,
  },
  {
    id: 'q37',
    chapter: 8,
    title: 'Läkande dryck',
    module: 'm13',
    brief: 'Skriv `void heal(int& hp, int amount)` som ökar hp men **aldrig över 100**. `&` gör att funktionen ändrar originalet. Läs in hp och två mängder och skriv `HP: X` efter varje läkning.',
    starter: cpp`
      #include <iostream>
      using namespace std;

      int main() {

          return 0;
      }`,
    stdinHint: 'hp mängd mängd, t.ex. 40 30 50',
    tests: [
      { stdin: '40 30 50', expected: 'HP: 70\nHP: 100' },
      { stdin: '95 1 1', expected: 'HP: 96\nHP: 97' },
    ],
    requires: [REQ.func('heal'), { pattern: 'int\\s*&\\s*hp', label: 'Tar hp som referens (int&)' }],
    hints: ['hp += amount; if (hp > 100) hp = 100;', 'Utan & ändras bara en kopia.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      void heal(int& hp, int amount) {
          hp += amount;
          if (hp > 100) {
              hp = 100;
          }
      }

      int main() {
          int hp;
          int a;
          int b;
          cin >> hp >> a >> b;
          heal(hp, a);
          cout << "HP: " << hp << endl;
          heal(hp, b);
          cout << "HP: " << hp << endl;
          return 0;
      }`,
  },

  // ---------------- Kapitel 9 ----------------
  {
    id: 'q38',
    chapter: 9,
    title: 'Ryggsäcken',
    module: 'm17',
    brief: 'Läs in föremål (ett ord var) tills ordet `klar` kommer. Spara dem i en `vector<string>`. Skriv `Du bär N saker:` och sedan varje sak som `- Svärd`.',
    starter: START('', VEC),
    stdinHint: 't.ex. Svärd Rep Fackla klar',
    tests: [
      { stdin: 'Svärd Rep Fackla klar', expected: 'Du bär 3 saker:\n- Svärd\n- Rep\n- Fackla' },
      { stdin: 'klar', expected: 'Du bär 0 saker:' },
    ],
    requires: [REQ.vector, REQ.pushBack],
    hints: ['vector<string> bag;', 'while (cin >> item && item != "klar") bag.push_back(item);', 'for (string s : bag) cout << "- " << s << endl;'],
    solution: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      int main() {
          vector<string> bag;
          string item;
          while (cin >> item && item != "klar") {
              bag.push_back(item);
          }
          cout << "Du bär " << bag.size() << " saker:" << endl;
          for (string s : bag) {
              cout << "- " << s << endl;
          }
          return 0;
      }`,
  },
  {
    id: 'q39',
    chapter: 9,
    title: 'Topplistan',
    module: 'm17',
    brief: 'Läs in N och sedan N poäng. Spara dem i en vector och skriv högsta och lägsta poäng.',
    starter: START('', VEC),
    stdinHint: 'N följt av N tal, t.ex. 4 30 75 12 60',
    tests: [
      { stdin: '4 30 75 12 60', expected: 'Högst: 75\nLägst: 12' },
      { stdin: '1 9', expected: 'Högst: 9\nLägst: 9' },
    ],
    requires: [REQ.vector],
    hints: ['Läs in i en loop med push_back.', 'Starta high och low med första värdet.', 'Jämför varje värde med high och low.'],
    solution: cpp`
      #include <iostream>
      #include <vector>
      using namespace std;

      int main() {
          int n;
          cin >> n;
          vector<int> scores;
          for (int i = 0; i < n; i++) {
              int x;
              cin >> x;
              scores.push_back(x);
          }
          int high = scores[0];
          int low = scores[0];
          for (int s : scores) {
              if (s > high) high = s;
              if (s < low) low = s;
          }
          cout << "Högst: " << high << endl;
          cout << "Lägst: " << low << endl;
          return 0;
      }`,
  },
  {
    id: 'q40',
    chapter: 9,
    title: 'Spegelordet',
    module: 'm18',
    brief: 'Läs in ett ord (utan å, ä, ö). Skriv det baklänges och sedan antal bokstäver.',
    starter: START('', STR),
    stdinHint: 'ett ord, t.ex. drake',
    tests: [
      { stdin: 'drake', expected: 'ekard\n5' },
      { stdin: 'x', expected: 'x\n1' },
    ],
    hints: ['word.length() ger antal tecken.', 'for (int i = word.length() - 1; i >= 0; i--) cout << word[i];'],
    solution: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      int main() {
          string word;
          cin >> word;
          for (int i = (int)word.length() - 1; i >= 0; i--) {
              cout << word[i];
          }
          cout << endl << word.length() << endl;
          return 0;
      }`,
  },
  {
    id: 'q41',
    chapter: 9,
    title: 'Hemliga meddelandet',
    module: 'm18',
    brief: 'Läs in en hel rad med `getline`. Räkna hur många gånger tecknet `*` förekommer och skriv `Stjärnor: N`.',
    starter: START('', STR),
    stdinHint: 'en rad text',
    tests: [
      { stdin: 'gå * norr ** sedan *\n', expected: 'Stjärnor: 4' },
      { stdin: 'inga här\n', expected: 'Stjärnor: 0' },
    ],
    requires: [REQ.getline],
    hints: ['string line; getline(cin, line);', "for (char c : line) if (c == '*') count++;"],
    solution: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      int main() {
          string line;
          getline(cin, line);
          int count = 0;
          for (char c : line) {
              if (c == '*') {
                  count++;
              }
          }
          cout << "Stjärnor: " << count << endl;
          return 0;
      }`,
  },

  // ---------------- Kapitel 10 ----------------
  {
    id: 'q42',
    chapter: 10,
    title: 'Hjältens struct',
    module: 'm19',
    brief: 'Skapa `struct Hero` med `name`, `hp` och `attack`. Läs in värdena till en Hero och skriv kortet:\n\n```output\n== Arin ==\nHP: 40\nAttack: 7\n```',
    starter: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      // struct Hero här

      int main() {

          return 0;
      }`,
    stdinHint: 'namn hp attack',
    tests: [
      { stdin: 'Arin 40 7', expected: '== Arin ==\nHP: 40\nAttack: 7' },
      { stdin: 'Bo 1 99', expected: '== Bo ==\nHP: 1\nAttack: 99' },
    ],
    requires: [REQ.struct],
    hints: ['struct Hero { string name; int hp; int attack; };', 'Hero h; cin >> h.name >> h.hp >> h.attack;'],
    solution: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      struct Hero {
          string name;
          int hp;
          int attack;
      };

      int main() {
          Hero h;
          cin >> h.name >> h.hp >> h.attack;
          cout << "== " << h.name << " ==" << endl;
          cout << "HP: " << h.hp << endl;
          cout << "Attack: " << h.attack << endl;
          return 0;
      }`,
    tips: [{ match: '\\}\\s*\\n\\s*int\\s+main', text: 'En struct-definition måste avslutas med semikolon: };' }],
  },
  {
    id: 'q43',
    chapter: 10,
    title: 'Fiendelistan',
    module: 'm19',
    brief: 'Läs in N och sedan N fiender (namn och HP). Spara dem som structs i en vector. Skriv `Starkast: NAMN (HP)` och `Total HP: X`.',
    starter: START('', VEC),
    stdinHint: 't.ex. 3 Orc 40 Troll 70 Goblin 15',
    tests: [
      { stdin: '3 Orc 40 Troll 70 Goblin 15', expected: 'Starkast: Troll (70)\nTotal HP: 125' },
      { stdin: '1 Råtta 3', expected: 'Starkast: Råtta (3)\nTotal HP: 3' },
    ],
    requires: [REQ.struct, REQ.vector],
    hints: ['struct Enemy { string name; int hp; };', 'vector<Enemy> enemies; push_back i en loop.', 'Spara index för den starkaste.'],
    solution: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      struct Enemy {
          string name;
          int hp;
      };

      int main() {
          int n;
          cin >> n;
          vector<Enemy> enemies;
          for (int i = 0; i < n; i++) {
              Enemy e;
              cin >> e.name >> e.hp;
              enemies.push_back(e);
          }
          int best = 0;
          int total = 0;
          for (int i = 0; i < (int)enemies.size(); i++) {
              total += enemies[i].hp;
              if (enemies[i].hp > enemies[best].hp) {
                  best = i;
              }
          }
          cout << "Starkast: " << enemies[best].name << " (" << enemies[best].hp << ")" << endl;
          cout << "Total HP: " << total << endl;
          return 0;
      }`,
  },
  {
    id: 'q44',
    chapter: 10,
    title: 'Uppdragsloggen',
    module: 'm19',
    brief: 'Kommandon i en loop:\n\n- `n NAMN` – nytt uppdrag\n- `k NR` – markera nummer NR som klart (1 är första)\n- `v` – visa alla som `1. [ ] Namn` eller `1. [x] Namn`\n- `q` – avsluta\n\nAnvänd en struct med namn och bool done.',
    starter: START('', VEC),
    stdinHint: 't.ex. n Vargar n Brunnen k 1 v q',
    tests: [
      { stdin: 'n Vargar n Brunnen k 1 v q', expected: '1. [x] Vargar\n2. [ ] Brunnen' },
      { stdin: 'n Draken v k 1 v q', expected: '1. [ ] Draken\n1. [x] Draken' },
    ],
    requires: [REQ.struct, REQ.vector],
    hints: ['struct Quest { string name; bool done; };', 'while (cin >> cmd && cmd != \'q\')', 'k: quests[nr - 1].done = true;'],
    solution: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      struct Quest {
          string name;
          bool done;
      };

      int main() {
          vector<Quest> quests;
          char cmd;
          while (cin >> cmd && cmd != 'q') {
              if (cmd == 'n') {
                  Quest q;
                  cin >> q.name;
                  q.done = false;
                  quests.push_back(q);
              } else if (cmd == 'k') {
                  int nr;
                  cin >> nr;
                  if (nr >= 1 && nr <= (int)quests.size()) {
                      quests[nr - 1].done = true;
                  }
              } else if (cmd == 'v') {
                  for (int i = 0; i < (int)quests.size(); i++) {
                      string mark = " ";
                      if (quests[i].done) mark = "x";
                      cout << i + 1 << ". [" << mark << "] " << quests[i].name << endl;
                  }
              }
          }
          return 0;
      }`,
  },
  {
    id: 'q45',
    chapter: 10,
    title: 'Mini-RPG',
    module: 'm21',
    brief: 'Hjälten har 50 HP och attack 10. Läs in N fiender (namn, HP, attack). Hjälten möter dem i tur och ordning. Varje runda slår hjälten först, och fienden slår tillbaka om den lever.\n\n- Besegrad fiende: `NAMN besegrad! HP kvar: X`\n- Hjälten faller: `Hjälten föll mot NAMN` och programmet slutar\n- Alla besegrade: `Alla fiender besegrade!`\n\nAnvänd en struct och en funktion för striden.',
    starter: START('', VEC),
    stdinHint: 't.ex. 2 Goblin 20 4 Orc 30 9',
    tests: [
      { stdin: '2 Goblin 20 4 Orc 30 9', expected: 'Goblin besegrad! HP kvar: 46\nOrc besegrad! HP kvar: 28\nAlla fiender besegrade!' },
      { stdin: '2 Drake 100 20 Orc 5 1', expected: 'Hjälten föll mot Drake' },
    ],
    requires: [REQ.struct, { pattern: '\\b(void|bool|int)\\s+\\w+\\s*\\([^)]*\\)\\s*\\{[\\s\\S]*int\\s+main', label: 'Har en egen funktion' }],
    hints: ['struct Enemy { string name; int hp; int attack; };', 'bool fight(int& heroHp, Enemy e) – returnerar true om hjälten vann.', 'Loopa över fienderna och avbryt om fight returnerar false.'],
    solution: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      struct Enemy {
          string name;
          int hp;
          int attack;
      };

      bool fight(int& heroHp, Enemy e) {
          while (heroHp > 0 && e.hp > 0) {
              e.hp -= 10;
              if (e.hp > 0) {
                  heroHp -= e.attack;
              }
          }
          return heroHp > 0;
      }

      int main() {
          int n;
          cin >> n;
          vector<Enemy> enemies;
          for (int i = 0; i < n; i++) {
              Enemy e;
              cin >> e.name >> e.hp >> e.attack;
              enemies.push_back(e);
          }
          int hp = 50;
          for (const Enemy& e : enemies) {
              if (fight(hp, e)) {
                  cout << e.name << " besegrad! HP kvar: " << hp << endl;
              } else {
                  cout << "Hjälten föll mot " << e.name << endl;
                  return 0;
              }
          }
          cout << "Alla fiender besegrade!" << endl;
          return 0;
      }`,
  },
  // ---------------- Kapitel 11: Klasser ----------------
  {
    id: 'q46',
    chapter: 11,
    title: 'Din första klass',
    module: 'm22',
    brief: 'Skriv en klass `Lamp` med ett publikt `bool on = false` och en medlemsfunktion `void toggle()` som slår om lampan.\n\nLäs ett tal N och anropa `toggle()` N gånger. Skriv sedan `Tänd` eller `Släckt`.',
    starter: START(),
    stdinHint: 't.ex. 3',
    tests: [
      { stdin: '3', expected: 'Tänd' },
      { stdin: '2', expected: 'Släckt' },
      { stdin: '0', expected: 'Släckt' },
    ],
    requires: [OOP.class, REQ.call('toggle'), REQ.for],
    hints: ['class Lamp { public: bool on = false; void toggle() { ... } };', 'toggle: on = !on;', 'Skapa en Lamp i main och anropa lamp.toggle() i en for-loop.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      class Lamp {
      public:
          bool on = false;
          void toggle() {
              on = !on;
          }
      };

      int main() {
          int n;
          cin >> n;
          Lamp lamp;
          for (int i = 0; i < n; i++) {
              lamp.toggle();
          }
          if (lamp.on) {
              cout << "Tänd" << endl;
          } else {
              cout << "Släckt" << endl;
          }
          return 0;
      }`,
    tips: [{ match: '^(?![\\s\\S]*\\};)[\\s\\S]*class', text: 'Glöm inte semikolonet efter klassens avslutande }: `};`' }],
  },
  {
    id: 'q47',
    chapter: 11,
    title: 'Fiender i en lista',
    module: 'm22',
    brief: 'Skriv en klass `Enemy` med `string name`, `int health` och en const-funktion `bool isAlive() const`.\n\nLäs N fiender (namn och HP) till en `vector<Enemy>`. Skriv namnet på alla som lever, en per rad, och till sist `Levande: X`.',
    starter: START('', VEC),
    stdinHint: 't.ex. 3 Orc 10 Varg 0 Troll 5',
    tests: [
      { stdin: '3 Orc 10 Varg 0 Troll 5', expected: 'Orc\nTroll\nLevande: 2' },
      { stdin: '1 Slem 0', expected: 'Levande: 0' },
    ],
    requires: [OOP.class, OOP.constMethod, REQ.vector, REQ.pushBack],
    hints: ['Klassen: två publika medlemmar och isAlive() const som returnerar health > 0.', 'Läs varje fiende till ett Enemy-objekt och push_back:a det.', 'Loopa med for (const Enemy& e : enemies) och räkna.'],
    solution: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      class Enemy {
      public:
          string name;
          int health;
          bool isAlive() const {
              return health > 0;
          }
      };

      int main() {
          int n;
          cin >> n;
          vector<Enemy> enemies;
          for (int i = 0; i < n; i++) {
              Enemy e;
              cin >> e.name >> e.health;
              enemies.push_back(e);
          }
          int alive = 0;
          for (const Enemy& e : enemies) {
              if (e.isAlive()) {
                  cout << e.name << endl;
                  alive++;
              }
          }
          cout << "Levande: " << alive << endl;
          return 0;
      }`,
  },
  {
    id: 'q48',
    chapter: 11,
    title: 'Giftmolnet',
    module: 'm22',
    brief: 'Samma `Enemy` som förra uppdraget, men nu med en medlemsfunktion `void takeDamage(int amount)`.\n\nLäs N fiender och sedan giftets skada D. Ge **varje** fiende D skada i en loop som ändrar objekten i listan. Skriv sedan `NAMN: HP` för varje fiende (HP kan bli negativt).',
    starter: START('', VEC),
    stdinHint: 't.ex. 2 Orc 20 Varg 6 8',
    tests: [
      { stdin: '2 Orc 20 Varg 6 8', expected: 'Orc: 12\nVarg: -2' },
      { stdin: '1 Troll 50 0', expected: 'Troll: 50' },
    ],
    requires: [OOP.class, REQ.call('takeDamage'), { pattern: 'for\\s*\\(\\s*Enemy\\s*&', label: 'Ändrar objekten via en referens i loopen' }],
    hints: ['takeDamage: health -= amount;', 'Loopen som ger skada måste vara for (Enemy& e : enemies).', 'Utan & ändrar du bara kopior.'],
    solution: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      class Enemy {
      public:
          string name;
          int health;
          void takeDamage(int amount) {
              health -= amount;
          }
      };

      int main() {
          int n;
          cin >> n;
          vector<Enemy> enemies;
          for (int i = 0; i < n; i++) {
              Enemy e;
              cin >> e.name >> e.health;
              enemies.push_back(e);
          }
          int d;
          cin >> d;
          for (Enemy& e : enemies) {
              e.takeDamage(d);
          }
          for (const Enemy& e : enemies) {
              cout << e.name << ": " << e.health << endl;
          }
          return 0;
      }`,
    tips: [{ match: 'for\\s*\\(\\s*Enemy\\s+\\w+\\s*:', text: 'for (Enemy e : enemies) ger en kopia av varje fiende. Använd Enemy& för att ändra objekten i listan.' }],
  },
  // ---------------- Kapitel 12: Konstruktorer och inkapsling ----------------
  {
    id: 'q49',
    chapter: 12,
    title: 'Hjälten skapas',
    module: 'm23',
    brief: 'Skriv en klass `Hero` med **private** `name` och `level`. Konstruktorn `Hero(string n, int lvl)` ska använda en initieringslista. Lägg till `void print() const` som skriver `NAMN (nivå L)`.\n\nLäs namn och nivå och skapa hjälten med konstruktorn. Anropa print.',
    starter: START('', STR),
    stdinHint: 't.ex. Arin 3',
    tests: [
      { stdin: 'Arin 3', expected: 'Arin (nivå 3)' },
      { stdin: 'Mira 12', expected: 'Mira (nivå 12)' },
    ],
    requires: [OOP.class, OOP.private, OOP.initList, OOP.constMethod],
    hints: ['private: string name; int level;', 'Hero(string n, int lvl) : name(n), level(lvl) {}', 'I main: läs n och lvl, skapa Hero h(n, lvl); och anropa h.print();'],
    solution: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      class Hero {
      private:
          string name;
          int level;

      public:
          Hero(string n, int lvl) : name(n), level(lvl) {}
          void print() const {
              cout << name << " (nivå " << level << ")" << endl;
          }
      };

      int main() {
          string n;
          int lvl;
          cin >> n >> lvl;
          Hero h(n, lvl);
          h.print();
          return 0;
      }`,
  },
  {
    id: 'q50',
    chapter: 12,
    title: 'HP som håller sig inom gränserna',
    module: 'm23',
    brief: 'Skriv en klass `Health` med private `hp` och `max`. Konstruktorn tar max och startar på max. `void change(int amount)` ändrar hp men håller det mellan 0 och max. `int get() const` returnerar hp.\n\nLäs max och sedan N ändringar (positiva = läkning, negativa = skada). Skriv hp efter varje ändring, en per rad.',
    starter: START(),
    stdinHint: 't.ex. 50 3 -20 40 -90',
    tests: [
      { stdin: '50 3 -20 40 -90', expected: '30\n50\n0' },
      { stdin: '10 2 5 -3', expected: '10\n7' },
    ],
    requires: [OOP.class, OOP.private, OOP.ctor, OOP.constMethod],
    hints: ['Konstruktorn: Health(int m) : hp(m), max(m) {}', 'change: lägg till amount, och rätta sedan om hp > max eller hp < 0.', 'I main: en for-loop som läser N tal, anropar change och skriver get().'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      class Health {
      private:
          int hp;
          int max;

      public:
          Health(int m) : hp(m), max(m) {}
          void change(int amount) {
              hp += amount;
              if (hp > max) {
                  hp = max;
              }
              if (hp < 0) {
                  hp = 0;
              }
          }
          int get() const {
              return hp;
          }
      };

      int main() {
          int m, n;
          cin >> m >> n;
          Health h(m);
          for (int i = 0; i < n; i++) {
              int a;
              cin >> a;
              h.change(a);
              cout << h.get() << endl;
          }
          return 0;
      }`,
  },
  {
    id: 'q51',
    chapter: 12,
    title: 'Låst skattkista',
    module: 'm23',
    brief: 'Skriv en klass `Chest` med private `gold` och `code`. Konstruktorn tar båda. `bool open(int guess)` returnerar true om koden stämmer. `int take(int guess)` returnerar allt guld och tömmer kistan om koden stämmer, annars 0.\n\nLäs guld och kod och skapa kistan. Läs sedan gissningar tills en stämmer: skriv `Fel kod` för varje fel. Skriv till sist `Du fick G guld`.',
    starter: START(),
    stdinHint: 't.ex. 120 42 7 13 42',
    tests: [
      { stdin: '120 42 7 13 42', expected: 'Fel kod\nFel kod\nDu fick 120 guld' },
      { stdin: '5 1 1', expected: 'Du fick 5 guld' },
    ],
    requires: [OOP.class, OOP.private, OOP.ctor, REQ.while],
    hints: ['private: int gold; int code;', 'open returnerar guess == code. take anropar open och tömmer gold.', 'while-loop: läs en gissning, och skriv Fel kod tills open returnerar true.'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      class Chest {
      private:
          int gold;
          int code;

      public:
          Chest(int g, int c) : gold(g), code(c) {}
          bool open(int guess) const {
              return guess == code;
          }
          int take(int guess) {
              if (!open(guess)) {
                  return 0;
              }
              int g = gold;
              gold = 0;
              return g;
          }
      };

      int main() {
          int g, c;
          cin >> g >> c;
          Chest chest(g, c);
          int guess;
          cin >> guess;
          while (!chest.open(guess)) {
              cout << "Fel kod" << endl;
              cin >> guess;
          }
          cout << "Du fick " << chest.take(guess) << " guld" << endl;
          return 0;
      }`,
  },
  // ---------------- Kapitel 13: Arv och polymorfism ----------------
  {
    id: 'q52',
    chapter: 13,
    title: 'Hjälten ärver',
    module: 'm24',
    brief: 'Skriv en basklass `Character` med protected `name` och `health`, en konstruktor och `void print() const` som skriver `NAMN: HP`.\n\nSkriv `Hero : public Character` med en extra private `potions = 2` och `void drink()` som ger +30 HP om det finns drycker kvar (och minskar antalet).\n\nLäs namn, HP och hur många gånger hjälten försöker dricka. Anropa drink så många gånger och sedan print.',
    starter: START('', STR),
    stdinHint: 't.ex. Arin 40 3',
    tests: [
      { stdin: 'Arin 40 3', expected: 'Arin: 100' },
      { stdin: 'Mira 10 1', expected: 'Mira: 40' },
      { stdin: 'Bo 5 0', expected: 'Bo: 5' },
    ],
    requires: [OOP.inherit, { pattern: '\\bprotected\\s*:', label: 'Har protected-medlemmar' }, { pattern: ':\\s*Character\\s*\\(', label: 'Anropar basklassens konstruktor' }],
    hints: ['Character(string n, int hp) : name(n), health(hp) {}', 'Hero(string n, int hp) : Character(n, hp) {}', 'drink: if (potions > 0) { health += 30; potions--; }'],
    solution: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      class Character {
      protected:
          string name;
          int health;

      public:
          Character(string n, int hp) : name(n), health(hp) {}
          void print() const {
              cout << name << ": " << health << endl;
          }
      };

      class Hero : public Character {
      private:
          int potions = 2;

      public:
          Hero(string n, int hp) : Character(n, hp) {}
          void drink() {
              if (potions > 0) {
                  health += 30;
                  potions--;
              }
          }
      };

      int main() {
          string n;
          int hp, times;
          cin >> n >> hp >> times;
          Hero h(n, hp);
          for (int i = 0; i < times; i++) {
              h.drink();
          }
          h.print();
          return 0;
      }`,
  },
  {
    id: 'q53',
    chapter: 13,
    title: 'Monstrens attacker',
    module: 'm24',
    brief: 'Skriv en basklass `Monster` med `virtual int attack() const` som returnerar 3. Skriv `Goblin` (attack 5) och `Dragon` (attack 25) som använder override.\n\nSkriv `int hit(const Monster& m, int hp)` som returnerar hp minus monstrets attack.\n\nSpelaren har 100 HP. Läs tecken tills `x`: `g` = goblin, `d` = drake, annat = vanligt monster. Låt varje monster slå med hit. Skriv till sist `HP: H`.',
    starter: START(),
    stdinHint: 't.ex. g d m x',
    tests: [
      { stdin: 'g d m x', expected: 'HP: 67' },
      { stdin: 'x', expected: 'HP: 100' },
      { stdin: 'd d d d x', expected: 'HP: 0' },
    ],
    requires: [OOP.inherit, OOP.virtual, OOP.override, REQ.func('hit')],
    hints: ['class Monster { public: virtual int attack() const { return 3; } };', 'class Goblin : public Monster { public: int attack() const override { return 5; } };', 'hit: return hp - m.attack();'],
    solution: cpp`
      #include <iostream>
      using namespace std;

      class Monster {
      public:
          virtual ~Monster() = default;
          virtual int attack() const {
              return 3;
          }
      };

      class Goblin : public Monster {
      public:
          int attack() const override {
              return 5;
          }
      };

      class Dragon : public Monster {
      public:
          int attack() const override {
              return 25;
          }
      };

      int hit(const Monster& m, int hp) {
          return hp - m.attack();
      }

      int main() {
          int hp = 100;
          char c;
          cin >> c;
          while (c != 'x') {
              if (c == 'g') {
                  hp = hit(Goblin(), hp);
              } else if (c == 'd') {
                  hp = hit(Dragon(), hp);
              } else {
                  hp = hit(Monster(), hp);
              }
              cin >> c;
          }
          cout << "HP: " << hp << endl;
          return 0;
      }`,
    tips: [{ match: '^(?![\\s\\S]*virtual)[\\s\\S]*override', text: 'override kräver att basklassens funktion är virtual.' }],
  },
  {
    id: 'q54',
    chapter: 13,
    title: 'Beskriv enheterna',
    module: 'm24',
    brief: 'Skriv en basklass `Unit` med protected `name`, en konstruktor och `virtual void describe() const` som skriver `Enhet: NAMN`.\n\nSkriv `Knight : public Unit` vars describe först anropar `Unit::describe()` och sedan skriver `Har svärd`.\n\nLäs ett namn och en typ (`k` = riddare, annat = enhet). Skapa rätt objekt och anropa describe.',
    starter: START('', STR),
    stdinHint: 't.ex. Sven k',
    tests: [
      { stdin: 'Sven k', expected: 'Enhet: Sven\nHar svärd' },
      { stdin: 'Bo u', expected: 'Enhet: Bo' },
    ],
    requires: [OOP.inherit, OOP.virtual, OOP.override, { pattern: 'Unit\\s*::\\s*describe\\s*\\(', label: 'Anropar basklassens describe' }],
    hints: ['Knight(string n) : Unit(n) {}', 'I Knight: void describe() const override { Unit::describe(); cout << "Har svärd" << endl; }', 'I main: if (type == \'k\') { Knight k(name); k.describe(); } else { ... }'],
    solution: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      class Unit {
      protected:
          string name;

      public:
          Unit(string n) : name(n) {}
          virtual ~Unit() = default;
          virtual void describe() const {
              cout << "Enhet: " << name << endl;
          }
      };

      class Knight : public Unit {
      public:
          Knight(string n) : Unit(n) {}
          void describe() const override {
              Unit::describe();
              cout << "Har svärd" << endl;
          }
      };

      int main() {
          string name;
          char type;
          cin >> name >> type;
          if (type == 'k') {
              Knight k(name);
              k.describe();
          } else {
              Unit u(name);
              u.describe();
          }
          return 0;
      }`,
  },
  {
    id: 'q55',
    chapter: 13,
    title: 'Bossstriden',
    module: 'm24',
    brief: 'Skriv en basklass `Fighter` med protected `name` och `hp`, en konstruktor, `bool alive() const`, `void takeHit(int d)` och `virtual int strike(int round) const` som returnerar 6.\n\nSkriv `Boss : public Fighter` vars strike gör ett tungt slag på 15 när rundan är delbar med 4, och annars 4.\n\nHjälten (`Hjälte`, 60 HP, Fighter) och bossen (namn och HP läses in) turas om, hjälten först, med runda 1, 2, 3 … Varje gång någon slår ökar rundan. Den som når 0 HP förlorar. Skriv `VINNARE vinner` och antal rundor: `Rundor: R`.',
    starter: START('', STR),
    stdinHint: 't.ex. Lich 30',
    tests: [
      { stdin: 'Lich 30', expected: 'Hjälte vinner\nRundor: 9' },
      { stdin: 'Titan 200', expected: 'Titan vinner\nRundor: 14' },
      { stdin: 'Imp 6', expected: 'Hjälte vinner\nRundor: 1' },
    ],
    requires: [OOP.inherit, OOP.virtual, OOP.override, OOP.constMethod],
    hints: [
      'Börja med Fighter: konstruktor, alive, takeHit och en virtuell strike.',
      'Boss(string n, int hp) : Fighter(n, hp) {} och strike med override som kollar round % 4 == 0.',
      'En while-loop: hjälten slår bossen med hero.strike(round), round++, sedan bossen om den lever.',
    ],
    solution: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      class Fighter {
      protected:
          string name;
          int hp;

      public:
          Fighter(string n, int h) : name(n), hp(h) {}
          virtual ~Fighter() = default;
          bool alive() const {
              return hp > 0;
          }
          void takeHit(int d) {
              hp -= d;
          }
          string getName() const {
              return name;
          }
          virtual int strike(int round) const {
              return 6;
          }
      };

      class Boss : public Fighter {
      public:
          Boss(string n, int h) : Fighter(n, h) {}
          int strike(int round) const override {
              if (round % 4 == 0) {
                  return 15;
              }
              return 4;
          }
      };

      int main() {
          string n;
          int h;
          cin >> n >> h;
          Fighter hero("Hjälte", 60);
          Boss boss(n, h);
          int round = 1;
          while (hero.alive() && boss.alive()) {
              boss.takeHit(hero.strike(round));
              if (!boss.alive()) {
                  break;
              }
              round++;
              hero.takeHit(boss.strike(round));
              if (!hero.alive()) {
                  break;
              }
              round++;
          }
          if (hero.alive()) {
              cout << hero.getName() << " vinner" << endl;
          } else {
              cout << boss.getName() << " vinner" << endl;
          }
          cout << "Rundor: " << round << endl;
          return 0;
      }`,
  },
  // ---------------- Kapitel 14: Referenser och pekare ----------------
  {
    id: 'q56',
    chapter: 14,
    title: 'Byt vapen',
    module: 'm25',
    brief: 'Skriv en funktion `void swapWeapons(string& a, string& b)` som byter plats på två vapen.\n\nLäs två vapen, anropa funktionen och skriv `Höger: A, Vänster: B` med de nya värdena (första vapnet är i höger hand från början).',
    starter: START('', STR),
    stdinHint: 't.ex. Svärd Sköld',
    tests: [
      { stdin: 'Svärd Sköld', expected: 'Höger: Sköld, Vänster: Svärd' },
      { stdin: 'Yxa Fackla', expected: 'Höger: Fackla, Vänster: Yxa' },
    ],
    requires: [REQ.func('swapWeapons'), MODERN.refParam],
    hints: ['Parametrarna måste vara referenser, annars byts bara kopior.', 'Använd en tillfällig variabel: string tmp = a;', 'a = b; b = tmp;'],
    solution: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      void swapWeapons(string& a, string& b) {
          string tmp = a;
          a = b;
          b = tmp;
      }

      int main() {
          string right, left;
          cin >> right >> left;
          swapWeapons(right, left);
          cout << "Höger: " << right << ", Vänster: " << left << endl;
          return 0;
      }`,
    tips: [{ match: 'swapWeapons\\s*\\(\\s*string\\s+\\w+\\s*,', text: 'Utan & får funktionen kopior. Skriv string& a, string& b.' }],
  },
  {
    id: 'q57',
    chapter: 14,
    title: 'Välj mål',
    module: 'm25',
    brief: 'Läs N fiender (namn och HP). Använd en pekare `Enemy* target = nullptr;`.\n\nLäs kommandon tills `x`:\n- `t I` – sikta på fiende nummer I (från 0)\n- `a` – gör 10 skada på målet och skriv `NAMN: HP`, eller `Inget mål` om du inte siktat\n\nSkriv till sist alla fiender som `NAMN HP`.',
    starter: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      class Enemy {
      public:
          string name;
          int health;
      };

      int main() {
          // Skriv din kod här

          return 0;
      }`,
    stdinHint: 't.ex. 2 Orc 30 Varg 15 a t 1 a a t 0 a x',
    tests: [
      { stdin: '2 Orc 30 Varg 15 a t 1 a a t 0 a x', expected: 'Inget mål\nVarg: 5\nVarg: -5\nOrc: 20\nOrc 20\nVarg -5' },
      { stdin: '1 Slem 8 x', expected: 'Slem 8' },
    ],
    requires: [MODERN.pointer, MODERN.nullptr, MODERN.arrow],
    hints: ['Läs fienderna först, så att vectorn inte ändras medan du pekar in i den.', 'Kommandot t: target = &enemies[i];', 'Kommandot a: if (target == nullptr) { ... } else { target->health -= 10; ... }'],
    solution: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      class Enemy {
      public:
          string name;
          int health;
      };

      int main() {
          int n;
          cin >> n;
          vector<Enemy> enemies(n);
          for (Enemy& e : enemies) {
              cin >> e.name >> e.health;
          }
          Enemy* target = nullptr;
          char cmd;
          cin >> cmd;
          while (cmd != 'x') {
              if (cmd == 't') {
                  int i;
                  cin >> i;
                  target = &enemies[i];
              } else if (cmd == 'a') {
                  if (target == nullptr) {
                      cout << "Inget mål" << endl;
                  } else {
                      target->health -= 10;
                      cout << target->name << ": " << target->health << endl;
                  }
              }
              cin >> cmd;
          }
          for (const Enemy& e : enemies) {
              cout << e.name << " " << e.health << endl;
          }
          return 0;
      }`,
  },
  {
    id: 'q58',
    chapter: 14,
    title: 'Närmaste fiende',
    module: 'm25',
    brief: 'Skriv en funktion `Enemy* closest(vector<Enemy>& enemies)` som returnerar en pekare till fienden med minst avstånd, eller `nullptr` om listan är tom.\n\nLäs N fiender (namn och avstånd). Skriv `Närmast: NAMN (D m)` eller `Ingen fiende`.',
    starter: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      class Enemy {
      public:
          string name;
          int distance;
      };

      int main() {
          // Skriv din kod här

          return 0;
      }`,
    stdinHint: 't.ex. 3 Orc 12 Varg 4 Troll 9',
    tests: [
      { stdin: '3 Orc 12 Varg 4 Troll 9', expected: 'Närmast: Varg (4 m)' },
      { stdin: '0', expected: 'Ingen fiende' },
      { stdin: '2 A 5 B 5', expected: 'Närmast: A (5 m)' },
    ],
    requires: [{ pattern: '\\*\\s*closest\\s*\\([^)]*\\)\\s*\\{', label: 'Definierar funktionen closest() som returnerar en pekare' }, MODERN.nullptr, MODERN.arrow],
    hints: ['Enemy* best = nullptr; och loopa med for (Enemy& e : enemies).', 'Byt om best == nullptr || e.distance < best->distance. Returnera best.', 'I main: Enemy* c = closest(enemies); och kontrollera nullptr innan du skriver.'],
    solution: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      class Enemy {
      public:
          string name;
          int distance;
      };

      Enemy* closest(vector<Enemy>& enemies) {
          Enemy* best = nullptr;
          for (Enemy& e : enemies) {
              if (best == nullptr || e.distance < best->distance) {
                  best = &e;
              }
          }
          return best;
      }

      int main() {
          int n;
          cin >> n;
          vector<Enemy> enemies(n);
          for (Enemy& e : enemies) {
              cin >> e.name >> e.distance;
          }
          Enemy* c = closest(enemies);
          if (c == nullptr) {
              cout << "Ingen fiende" << endl;
          } else {
              cout << "Närmast: " << c->name << " (" << c->distance << " m)" << endl;
          }
          return 0;
      }`,
  },
  {
    id: 'q59',
    chapter: 14,
    title: 'Hord via pekare',
    module: 'm25',
    brief: 'Klasserna `Monster` (skada 5), `Goblin` (skada 7) och `Dragon` (skada 30) finns i startkoden, liksom ett objekt av varje sort.\n\nLäs en rad tecken tills `x` (`m`, `g` eller `d`) och lägg till en **pekare** till rätt objekt i en `vector<Monster*>`. Loopa sedan över vectorn och summera skadan. Skriv `Antal: N` och `Skada: S`.',
    starter: cpp`
      #include <iostream>
      #include <vector>
      using namespace std;

      class Monster {
      public:
          virtual ~Monster() = default;
          virtual int damage() const {
              return 5;
          }
      };

      class Goblin : public Monster {
      public:
          int damage() const override {
              return 7;
          }
      };

      class Dragon : public Monster {
      public:
          int damage() const override {
              return 30;
          }
      };

      int main() {
          Monster monster;
          Goblin goblin;
          Dragon dragon;
          // Skriv din kod här

          return 0;
      }`,
    stdinHint: 't.ex. g d m g x',
    tests: [
      { stdin: 'g d m g x', expected: 'Antal: 4\nSkada: 49' },
      { stdin: 'x', expected: 'Antal: 0\nSkada: 0' },
    ],
    requires: [{ pattern: 'vector\\s*<\\s*Monster\\s*\\*\\s*>', label: 'Använder vector<Monster*>' }, MODERN.arrow],
    hints: ['vector<Monster*> horde;', 'horde.push_back(&goblin); för g, och så vidare.', 'for (Monster* m : horde) { total += m->damage(); }'],
    solution: cpp`
      #include <iostream>
      #include <vector>
      using namespace std;

      class Monster {
      public:
          virtual ~Monster() = default;
          virtual int damage() const {
              return 5;
          }
      };

      class Goblin : public Monster {
      public:
          int damage() const override {
              return 7;
          }
      };

      class Dragon : public Monster {
      public:
          int damage() const override {
              return 30;
          }
      };

      int main() {
          Monster monster;
          Goblin goblin;
          Dragon dragon;
          vector<Monster*> horde;
          char c;
          cin >> c;
          while (c != 'x') {
              if (c == 'g') {
                  horde.push_back(&goblin);
              } else if (c == 'd') {
                  horde.push_back(&dragon);
              } else {
                  horde.push_back(&monster);
              }
              cin >> c;
          }
          int total = 0;
          for (Monster* m : horde) {
              total += m->damage();
          }
          cout << "Antal: " << horde.size() << endl;
          cout << "Skada: " << total << endl;
          return 0;
      }`,
    tips: [{ match: 'vector\\s*<\\s*Monster\\s*>', text: 'En vector<Monster> kopierar bara Monster-delen av goblinen och draken. Använd vector<Monster*>.' }],
  },
  // ---------------- Kapitel 15: Modern C++ ----------------
  {
    id: 'q60',
    chapter: 15,
    title: 'Dubbel loot',
    module: 'm26',
    brief: 'Läs N guldbelopp till en `vector<int>`. Dubbla alla med en loop `for (auto& g : loot)`. Skriv sedan beloppen på en rad, med mellanslag emellan, och på nästa rad `Summa: S`.',
    starter: START('', VEC),
    stdinHint: 't.ex. 3 5 10 7',
    tests: [
      { stdin: '3 5 10 7', expected: '10 20 14\nSumma: 44' },
      { stdin: '1 0', expected: '0\nSumma: 0' },
    ],
    requires: [{ pattern: 'for\\s*\\(\\s*auto\\s*&', label: 'Ändrar med for (auto& ...)' }],
    hints: ['Läs in i en vector med push_back.', 'for (auto& g : loot) { g *= 2; }', 'Skriv ut med for (const auto& g : loot).'],
    solution: cpp`
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      int main() {
          int n;
          cin >> n;
          vector<int> loot;
          for (int i = 0; i < n; i++) {
              int g;
              cin >> g;
              loot.push_back(g);
          }
          for (auto& g : loot) {
              g *= 2;
          }
          int sum = 0;
          for (const auto& g : loot) {
              cout << g << " ";
              sum += g;
          }
          cout << endl;
          cout << "Summa: " << sum << endl;
          return 0;
      }`,
  },
  {
    id: 'q61',
    chapter: 15,
    title: 'Sortera fienderna',
    module: 'm26',
    brief: 'Läs N fiender (namn och HP). Sortera dem med `sort` och en lambda så att **lägst HP kommer först** (vid lika: namnet i bokstavsordning). Skriv `NAMN HP` för varje.',
    starter: cpp`
      #include <algorithm>
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      struct Enemy {
          string name;
          int health;
      };

      int main() {
          // Skriv din kod här

          return 0;
      }`,
    stdinHint: 't.ex. 3 Orc 30 Varg 12 Troll 30',
    tests: [
      { stdin: '3 Orc 30 Varg 12 Troll 30', expected: 'Varg 12\nOrc 30\nTroll 30' },
      { stdin: '2 B 1 A 2', expected: 'B 1\nA 2' },
    ],
    requires: [MODERN.sort, MODERN.lambda],
    hints: ['sort(enemies.begin(), enemies.end(), [](const Enemy& a, const Enemy& b) { ... });', 'Om hälsan skiljer sig: return a.health < b.health;', 'Annars: return a.name < b.name;'],
    solution: cpp`
      #include <algorithm>
      #include <iostream>
      #include <string>
      #include <vector>
      using namespace std;

      struct Enemy {
          string name;
          int health;
      };

      int main() {
          int n;
          cin >> n;
          vector<Enemy> enemies(n);
          for (auto& e : enemies) {
              cin >> e.name >> e.health;
          }
          sort(enemies.begin(), enemies.end(), [](const Enemy& a, const Enemy& b) {
              if (a.health != b.health) {
                  return a.health < b.health;
              }
              return a.name < b.name;
          });
          for (const auto& e : enemies) {
              cout << e.name << " " << e.health << endl;
          }
          return 0;
      }`,
  },
  {
    id: 'q62',
    chapter: 15,
    title: 'Horden med smarta pekare',
    module: 'm26',
    brief: 'Samma klasser som i "Hord via pekare" (Monster 5, Goblin 7, Dragon 30), men nu skapar du ett **nytt** objekt för varje tecken med `make_unique` och lägger det i en `vector<unique_ptr<Monster>>`.\n\nLäs tecken tills `x`. Skriv skadan för varje monster på egen rad, och till sist `Skada: S`.',
    starter: cpp`
      #include <iostream>
      #include <memory>
      #include <vector>
      using namespace std;

      class Monster {
      public:
          virtual ~Monster() = default;
          virtual int damage() const {
              return 5;
          }
      };

      class Goblin : public Monster {
      public:
          int damage() const override {
              return 7;
          }
      };

      class Dragon : public Monster {
      public:
          int damage() const override {
              return 30;
          }
      };

      int main() {
          // Skriv din kod här

          return 0;
      }`,
    stdinHint: 't.ex. d g x',
    tests: [
      { stdin: 'd g x', expected: '30\n7\nSkada: 37' },
      { stdin: 'm x', expected: '5\nSkada: 5' },
    ],
    requires: [MODERN.uniquePtr, MODERN.makeUnique, MODERN.ptrVector],
    hints: ['vector<unique_ptr<Monster>> horde;', 'horde.push_back(make_unique<Goblin>()); för g, och så vidare.', 'for (const auto& m : horde) { cout << m->damage() << endl; ... }'],
    solution: cpp`
      #include <iostream>
      #include <memory>
      #include <vector>
      using namespace std;

      class Monster {
      public:
          virtual ~Monster() = default;
          virtual int damage() const {
              return 5;
          }
      };

      class Goblin : public Monster {
      public:
          int damage() const override {
              return 7;
          }
      };

      class Dragon : public Monster {
      public:
          int damage() const override {
              return 30;
          }
      };

      int main() {
          vector<unique_ptr<Monster>> horde;
          char c;
          cin >> c;
          while (c != 'x') {
              if (c == 'g') {
                  horde.push_back(make_unique<Goblin>());
              } else if (c == 'd') {
                  horde.push_back(make_unique<Dragon>());
              } else {
                  horde.push_back(make_unique<Monster>());
              }
              cin >> c;
          }
          int total = 0;
          for (const auto& m : horde) {
              cout << m->damage() << endl;
              total += m->damage();
          }
          cout << "Skada: " << total << endl;
          return 0;
      }`,
  },
  {
    id: 'q63',
    chapter: 15,
    title: 'Slagfältsrapport',
    module: 'm26',
    brief: 'Läs N HP-värden och en gräns G. Använd `count_if` med lambdas för att räkna de döda (HP ≤ 0) och de starka (HP > G – fånga G i lambdan). Använd `find_if` för att hitta den första starka.\n\nSkriv `Döda: D`, `Starka: S` och `Första starka: H` (eller `Ingen stark`).',
    starter: cpp`
      #include <algorithm>
      #include <iostream>
      #include <vector>
      using namespace std;

      int main() {
          // Skriv din kod här

          return 0;
      }`,
    stdinHint: 't.ex. 5 30 0 12 0 50 20',
    tests: [
      { stdin: '5 30 0 12 0 50 20', expected: 'Döda: 2\nStarka: 2\nFörsta starka: 30' },
      { stdin: '2 0 5 10', expected: 'Döda: 1\nStarka: 0\nIngen stark' },
    ],
    requires: [{ pattern: '\\bcount_if\\s*\\(', label: 'Använder count_if' }, { pattern: '\\bfind_if\\s*\\(', label: 'Använder find_if' }, MODERN.lambda],
    hints: ['int dead = count_if(hp.begin(), hp.end(), [](int h) { return h <= 0; });', 'Fånga gränsen: [g](int h) { return h > g; }', 'auto it = find_if(...); och kontrollera it != hp.end().'],
    solution: cpp`
      #include <algorithm>
      #include <iostream>
      #include <vector>
      using namespace std;

      int main() {
          int n;
          cin >> n;
          vector<int> hp(n);
          for (auto& h : hp) {
              cin >> h;
          }
          int g;
          cin >> g;
          int dead = count_if(hp.begin(), hp.end(), [](int h) {
              return h <= 0;
          });
          int strong = count_if(hp.begin(), hp.end(), [g](int h) {
              return h > g;
          });
          auto it = find_if(hp.begin(), hp.end(), [g](int h) {
              return h > g;
          });
          cout << "Döda: " << dead << endl;
          cout << "Starka: " << strong << endl;
          if (it != hp.end()) {
              cout << "Första starka: " << *it << endl;
          } else {
              cout << "Ingen stark" << endl;
          }
          return 0;
      }`,
  },
];

export function findMission(id: string): Mission | undefined {
  return MISSIONS.find((m) => m.id === id);
}

export function nextMissionId(id: string): string | undefined {
  const i = MISSIONS.findIndex((m) => m.id === id);
  return MISSIONS[i + 1]?.id;
}
