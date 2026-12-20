// Referensbiblioteket: sökbara uppslag med förklaring, syntax, vanliga misstag och ett körbart exempel.
// Alla exempel kompileras och kontrolleras i testerna.
import { cpp } from './helpers';

export interface RefEntry {
  term: string;
  /** Andra sökord, t.ex. engelska namn. */
  aliases?: string[];
  category: 'Grunder' | 'Utskrift och inmatning' | 'Operatorer' | 'Villkor' | 'Loopar' | 'Funktioner' | 'Data' | 'Text' | 'Fel och felsökning';
  what: string;
  when: string;
  syntax: string;
  mistakes: string[];
  example: string;
  stdin?: string;
  output?: string;
  module: string;
}

export const REFERENCE: RefEntry[] = [
  {
    term: '#include',
    category: 'Grunder',
    what: 'Hämtar in ett bibliotek så att du kan använda det i programmet.',
    when: 'Överst i filen. <iostream> för cout/cin, <string> för string, <vector> för vector.',
    syntax: '#include <iostream>',
    mistakes: ['Semikolon efter #include (ska inte finnas)', 'Glömma <string> eller <vector>'],
    example: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      int main() {
          string name = "Arin";
          cout << name << endl;
          return 0;
      }`,
    output: 'Arin',
    module: 'm01',
  },
  {
    term: 'using namespace std',
    aliases: ['std::', 'namespace'],
    category: 'Grunder',
    what: 'Gör att du kan skriva cout i stället för std::cout.',
    when: 'I små övningsprogram. I större projekt och i Unreal skriver man ofta std:: i stället.',
    syntax: 'using namespace std;',
    mistakes: ['Glömma std;', 'Tro att den bara behövs för text – den gäller allt i standardbiblioteket'],
    example: cpp`
      std::cout << "Med std::" << std::endl;
      cout << "Utan std::" << endl;`,
    output: 'Med std::\nUtan std::',
    module: 'm01',
  },
  {
    term: 'main',
    aliases: ['int main', 'return 0'],
    category: 'Grunder',
    what: 'Funktionen där programmet börjar köra.',
    when: 'Varje program har exakt en main.',
    syntax: 'int main() {\n    // kod\n    return 0;\n}',
    mistakes: ['Skriva main() utan int', 'Lägga kod utanför main'],
    example: cpp`
      #include <iostream>
      using namespace std;

      int main() {
          cout << "Programmet startar här" << endl;
          return 0;
      }`,
    output: 'Programmet startar här',
    module: 'm01',
  },
  {
    term: 'int',
    aliases: ['heltal', 'variabel'],
    category: 'Data',
    what: 'Datatyp för heltal.',
    when: 'HP, guld, poäng, antal – allt som räknas i hela tal.',
    syntax: 'int hp = 100;',
    mistakes: ['Glömma startvärde (värdet blir då okänt)', 'Heltalsdivision: 7 / 2 blir 3'],
    example: cpp`
      int hp = 100;
      hp = hp - 30;
      cout << hp << endl;`,
    output: '70',
    module: 'm02',
  },
  {
    term: 'double',
    aliases: ['decimaltal', 'float'],
    category: 'Data',
    what: 'Datatyp för decimaltal.',
    when: 'Hastighet, procent, tid. Unreal använder ofta float.',
    syntax: 'double speed = 2.5;',
    mistakes: ['Använda komma i stället för punkt: 2,5', 'Tro att 7 / 2 blir 3.5 – minst ett av talen måste vara decimaltal'],
    example: cpp`
      double speed = 2.5;
      cout << speed * 2 << endl;
      cout << 7 / 2.0 << endl;`,
    output: '5\n3.5',
    module: 'm02',
  },
  {
    term: 'bool',
    aliases: ['true', 'false', 'sant', 'falskt'],
    category: 'Data',
    what: 'Datatyp som bara kan vara true eller false.',
    when: 'Flaggor: lever spelaren, har hen nyckeln, är spelet slut.',
    syntax: 'bool alive = true;',
    mistakes: ['cout skriver 1 och 0, inte true och false'],
    example: cpp`
      bool hasKey = true;
      cout << hasKey << endl;
      if (hasKey) {
          cout << "Dörren öppnas" << endl;
      }`,
    output: '1\nDörren öppnas',
    module: 'm02',
  },
  {
    term: 'char',
    aliases: ['tecken', "'a'"],
    category: 'Data',
    what: 'Datatyp för ett enda tecken.',
    when: 'Menyval och tangenter: a, b, q.',
    syntax: "char choice = 'a';",
    mistakes: ["Dubbla citattecken \"a\" i stället för enkla 'a'", "'a' och 'A' är olika tecken", 'cin läser bara ett tecken'],
    example: cpp`
      char choice;
      cin >> choice;
      if (choice == 'a' || choice == 'A') {
          cout << "Attack!" << endl;
      }`,
    stdin: 'A',
    output: 'Attack!',
    module: 'm08',
  },
  {
    term: 'string',
    aliases: ['text', 'sträng'],
    category: 'Text',
    what: 'Datatyp för text.',
    when: 'Namn, meddelanden, dialog.',
    syntax: 'string name = "Arin";',
    mistakes: ['Glömma #include <string>', 'Enkla citattecken för text'],
    example: cpp`
      string name = "Arin";
      cout << "Hej " + name << endl;
      cout << name.length() << endl;`,
    output: 'Hej Arin\n4',
    module: 'm18',
  },
  {
    term: 'const',
    aliases: ['konstant'],
    category: 'Data',
    what: 'Gör en variabel omöjlig att ändra efter att den fått sitt värde.',
    when: 'Värden som aldrig ändras: MAX_HP, priser, gränser. Även för parametrar som bara läses: const string&.',
    syntax: 'const int MAX_HP = 100;',
    mistakes: ['Försöka ändra en const (kompileringsfel)'],
    example: cpp`
      const int MAX_HP = 100;
      int hp = 120;
      if (hp > MAX_HP) {
          hp = MAX_HP;
      }
      cout << hp << endl;`,
    output: '100',
    module: 'm14',
  },
  {
    term: 'cout',
    aliases: ['<<', 'utskrift', 'print'],
    category: 'Utskrift och inmatning',
    what: 'Skriver ut text och värden.',
    when: 'All utskrift till skärmen.',
    syntax: 'cout << "Text" << variabel << endl;',
    mistakes: ['>> i stället för <<', 'Glömma mellanslag i texten', 'Citattecken runt ett variabelnamn'],
    example: cpp`
      int gold = 25;
      cout << "Guld: " << gold << endl;`,
    output: 'Guld: 25',
    module: 'm04',
  },
  {
    term: 'endl',
    aliases: ['\\n', 'ny rad'],
    category: 'Utskrift och inmatning',
    what: 'Avslutar raden så att nästa utskrift hamnar på en ny rad.',
    when: 'Efter varje rad du skriver ut. "\\n" fungerar också.',
    syntax: 'cout << "Hej" << endl;',
    mistakes: ['Glömma endl så att allt hamnar på samma rad'],
    example: cpp`
      cout << "Rad 1" << endl;
      cout << "Rad 2\n";
      cout << "A";
      cout << "B" << endl;`,
    output: 'Rad 1\nRad 2\nAB',
    module: 'm04',
  },
  {
    term: 'cin',
    aliases: ['>>', 'inmatning', 'input'],
    category: 'Utskrift och inmatning',
    what: 'Läser in värden som användaren skriver.',
    when: 'När programmet behöver ett tal, ett ord eller ett tecken.',
    syntax: 'cin >> variabel;',
    mistakes: ['<< i stället för >>', 'cin >> läser bara ett ord – använd getline för en hel rad'],
    example: cpp`
      int a;
      int b;
      cin >> a >> b;
      cout << a + b << endl;`,
    stdin: '4 6',
    output: '10',
    module: 'm04',
  },
  {
    term: 'getline',
    aliases: ['cin.ignore', 'hel rad'],
    category: 'Text',
    what: 'Läser in en hel rad text, med mellanslag.',
    when: 'Fullständiga namn eller meningar. Efter cin >> behövs cin.ignore() först.',
    syntax: 'getline(cin, text);',
    mistakes: ['Glömma cin.ignore() efter cin >> så att getline läser en tom rad'],
    example: cpp`
      int age;
      string name;
      cin >> age;
      cin.ignore();
      getline(cin, name);
      cout << name << " (" << age << ")" << endl;`,
    stdin: '25\nMira Stål\n',
    output: 'Mira Stål (25)',
    module: 'm18',
  },
  {
    term: 'Aritmetiska operatorer',
    aliases: ['+', '-', '*', '/', 'räkna'],
    category: 'Operatorer',
    what: '+ - * / räknar som i matte, men / mellan heltal kastar decimalerna.',
    when: 'Skada, guld, poäng.',
    syntax: 'int total = a + b * c;',
    mistakes: ['7 / 2 blir 3 med int', '* och / räknas före + och -'],
    example: cpp`
      cout << 2 + 3 * 4 << endl;
      cout << (2 + 3) * 4 << endl;
      cout << 7 / 2 << endl;`,
    output: '14\n20\n3',
    module: 'm03',
  },
  {
    term: '%',
    aliases: ['modulo', 'rest'],
    category: 'Operatorer',
    what: 'Resten vid heltalsdivision.',
    when: 'Jämnt/udda (x % 2 == 0), var n:te gång, dela upp i grupper.',
    syntax: 'int rest = a % b;',
    mistakes: ['Använda % med double'],
    example: cpp`
      cout << 17 % 5 << endl;
      int turn = 4;
      if (turn % 2 == 0) {
          cout << "Jämn tur" << endl;
      }`,
    output: '2\nJämn tur',
    module: 'm03',
  },
  {
    term: '+= -= ++ --',
    aliases: ['+=', '-=', '++', '--', 'öka', 'minska'],
    category: 'Operatorer',
    what: 'Kortformer för att ändra en variabel.',
    when: 'hp -= damage; gold += 10; i++',
    syntax: 'x += 5;   // samma som x = x + 5;',
    mistakes: ['Skriva =+ i stället för +=', 'Glömma att ++ ändrar variabeln'],
    example: cpp`
      int gold = 10;
      gold += 5;
      gold -= 3;
      gold++;
      cout << gold << endl;`,
    output: '13',
    module: 'm03',
  },
  {
    term: 'Jämförelseoperatorer',
    aliases: ['==', '!=', '<', '>', '<=', '>='],
    category: 'Operatorer',
    what: 'Jämför två värden. Resultatet är sant (1) eller falskt (0).',
    when: 'I villkor för if, while och for.',
    syntax: 'if (hp <= 0) { ... }',
    mistakes: ['= (tilldelning) i stället för == (jämförelse)', 'Glömma att >= inkluderar lika med'],
    example: cpp`
      int x = 10;
      cout << (x == 10) << (x > 10) << (x >= 10) << (x != 5) << endl;`,
    output: '1011',
    module: 'm05',
  },
  {
    term: '&& || !',
    aliases: ['&&', '||', '!', 'och', 'eller', 'inte', 'logiska operatorer'],
    category: 'Operatorer',
    what: '&& = och (båda sanna), || = eller (minst en sann), ! = inte (vänder värdet).',
    when: 'Villkor som beror på flera saker: lever båda, har nyckel eller guld.',
    syntax: 'if (hp > 0 && enemyHp > 0) { ... }',
    mistakes: ['|| där det ska vara &&', "Skriva choice == 'a' || 'A' (fel) i stället för choice == 'a' || choice == 'A'", '&& räknas före ||'],
    example: cpp`
      int hp = 20;
      bool hasKey = false;
      if (hp > 0 && !hasKey) {
          cout << "Lever men saknar nyckel" << endl;
      }
      if (hp <= 0 || hasKey) {
          cout << "Visas inte" << endl;
      }`,
    output: 'Lever men saknar nyckel',
    module: 'm07',
  },
  {
    term: 'if',
    aliases: ['om', 'villkor'],
    category: 'Villkor',
    what: 'Kör ett kodblock bara om villkoret är sant.',
    when: 'Beslut: har spelaren råd, är fienden besegrad.',
    syntax: 'if (villkor) {\n    // körs om sant\n}',
    mistakes: ['Semikolon efter if (...);', '= i stället för =='],
    example: cpp`
      int gold = 30;
      if (gold >= 25) {
          cout << "Du har råd" << endl;
      }`,
    output: 'Du har råd',
    module: 'm06',
  },
  {
    term: 'else if / else',
    aliases: ['else', 'else if', 'annars'],
    category: 'Villkor',
    what: 'else if prövar ett nytt villkor om de tidigare var falska. else körs om inget annat matchade.',
    when: 'Flera alternativ där högst ett ska köras.',
    syntax: 'if (a) {\n} else if (b) {\n} else {\n}',
    mistakes: ['Fel ordning: ett brett villkor först fångar allt', 'Separata if när bara ett alternativ ska köras'],
    example: cpp`
      int hp = 45;
      if (hp >= 70) {
          cout << "Stark" << endl;
      } else if (hp >= 30) {
          cout << "Skadad" << endl;
      } else {
          cout << "Kritisk" << endl;
      }`,
    output: 'Skadad',
    module: 'm06',
  },
  {
    term: 'switch',
    aliases: ['case', 'default'],
    category: 'Villkor',
    what: 'Väljer en gren utifrån ett exakt värde (int, char eller enum).',
    when: 'Menyer med många exakta val.',
    syntax: "switch (choice) {\n    case 'a':\n        ...\n        break;\n    default:\n        ...\n}",
    mistakes: ['Glömma break så att nästa case också körs', 'Försöka använda switch med string'],
    example: cpp`
      char choice = 'b';
      switch (choice) {
          case 'a':
              cout << "Attack" << endl;
              break;
          case 'b':
              cout << "Försvar" << endl;
              break;
          default:
              cout << "Ogiltigt" << endl;
      }`,
    output: 'Försvar',
    module: 'm15',
  },
  {
    term: 'enum',
    aliases: ['enum class'],
    category: 'Data',
    what: 'En egen typ med namngivna värden.',
    when: 'Tillstånd och kategorier: spelläge, vapentyp. Vanligt i Unreal (UENUM).',
    syntax: 'enum class State { Menu, Playing, GameOver };',
    mistakes: ['Glömma typnamnet: State::Menu'],
    example: cpp`
      #include <iostream>
      using namespace std;

      enum class State { Menu, Playing, GameOver };

      int main() {
          State s = State::Playing;
          if (s == State::Playing) {
              cout << "Spelet pågår" << endl;
          }
          return 0;
      }`,
    output: 'Spelet pågår',
    module: 'm15',
  },
  {
    term: 'while',
    aliases: ['loop', 'slinga'],
    category: 'Loopar',
    what: 'Upprepar ett block så länge villkoret är sant.',
    when: 'När du inte vet i förväg hur många varv: strider, menyer, inmatning tills något händer.',
    syntax: 'while (villkor) {\n    // ändra något som påverkar villkoret\n}',
    mistakes: ['Glömma att ändra variabeln (oändlig loop)', 'Fel villkor så att loopen aldrig körs'],
    example: cpp`
      int enemyHp = 25;
      int hits = 0;
      while (enemyHp > 0) {
          enemyHp -= 10;
          hits++;
      }
      cout << hits << " träffar" << endl;`,
    output: '3 träffar',
    module: 'm09',
  },
  {
    term: 'for',
    aliases: ['for-loop', 'i++'],
    category: 'Loopar',
    what: 'En loop med start, villkor och steg på samma rad.',
    when: 'När du vet hur många varv: räkna, gå igenom en array.',
    syntax: 'for (int i = 0; i < n; i++) {\n}',
    mistakes: ['< kontra <= (ett varv för mycket eller lite)', 'Kommatecken i stället för semikolon'],
    example: cpp`
      for (int i = 1; i <= 3; i++) {
          cout << "Våg " << i << endl;
      }`,
    output: 'Våg 1\nVåg 2\nVåg 3',
    module: 'm10',
  },
  {
    term: 'Range-based for',
    aliases: ['for (auto', 'for each', ':'],
    category: 'Loopar',
    what: 'Går igenom varje element i en vector, array eller string.',
    when: 'När du behöver varje element men inte indexet.',
    syntax: 'for (int x : values) { }',
    mistakes: ['Ändra en kopia: använd & för att ändra elementen, for (int& x : values)'],
    example: cpp`
      vector<int> loot = {5, 10, 20};
      int sum = 0;
      for (int g : loot) {
          sum += g;
      }
      cout << sum << endl;`,
    output: '35',
    module: 'm17',
  },
  {
    term: 'break',
    aliases: ['avbryt'],
    category: 'Loopar',
    what: 'Avslutar den innersta loopen (eller switch) direkt.',
    when: 'Avsluta en meny med q, sluta leta när något hittats.',
    syntax: "if (choice == 'q') {\n    break;\n}",
    mistakes: ['Tro att break avslutar programmet', 'I nästlade loopar avslutas bara den innersta'],
    example: cpp`
      for (int i = 1; i <= 10; i++) {
          if (i == 4) {
              break;
          }
          cout << i << " ";
      }
      cout << endl << "Klar" << endl;`,
    output: '1 2 3\nKlar',
    module: 'm11',
  },
  {
    term: 'continue',
    category: 'Loopar',
    what: 'Hoppar över resten av varvet och fortsätter med nästa.',
    when: 'Hoppa över vissa värden, t.ex. besegrade fiender.',
    syntax: 'if (hp == 0) {\n    continue;\n}',
    mistakes: ['Blanda ihop med break', 'I en while-loop: se till att variabeln ändras före continue'],
    example: cpp`
      for (int i = 1; i <= 5; i++) {
          if (i == 3) {
              continue;
          }
          cout << i << " ";
      }
      cout << endl;`,
    output: '1 2 4 5',
    module: 'm11',
  },
  {
    term: 'while (true)',
    aliases: ['oändlig loop', 'spelloop'],
    category: 'Loopar',
    what: 'En loop som bara slutar med break (eller return).',
    when: 'Menyer och spelloopar där slutet bestäms inuti loopen.',
    syntax: 'while (true) {\n    ...\n    if (klar) break;\n}',
    mistakes: ['Ingen break som kan nås – programmet fastnar'],
    example: cpp`
      int gold = 0;
      while (true) {
          gold += 15;
          if (gold >= 40) {
              break;
          }
      }
      cout << gold << endl;`,
    output: '45',
    module: 'm11',
  },
  {
    term: 'Funktion',
    aliases: ['function', 'void', 'return', 'anrop'],
    category: 'Funktioner',
    what: 'Ett namngivet kodblock som kan anropas, ta emot parametrar och returnera ett värde.',
    when: 'När samma kod behövs flera gånger, eller för att dela upp ett program i tydliga delar.',
    syntax: 'int calcDamage(int attack, int armor) {\n    return attack - armor;\n}',
    mistakes: ['Glömma return i en funktion som inte är void', 'Definiera funktionen efter main utan deklaration'],
    example: cpp`
      #include <iostream>
      using namespace std;

      int calcDamage(int attack, int armor) {
          return attack - armor;
      }

      int main() {
          cout << calcDamage(12, 4) << endl;
          return 0;
      }`,
    output: '8',
    module: 'm13',
  },
  {
    term: 'Referens &',
    aliases: ['&', 'referens', 'pass by reference', 'const &'],
    category: 'Funktioner',
    what: 'En parameter med & är ett annat namn för originalet, så funktionen kan ändra det.',
    when: 'När funktionen ska ändra en variabel (takeDamage), eller const & för att slippa kopiera stora värden.',
    syntax: 'void heal(int& hp, int amount) { hp += amount; }',
    mistakes: ['Glömma & så att bara en kopia ändras'],
    example: cpp`
      #include <iostream>
      using namespace std;

      void heal(int& hp, int amount) {
          hp += amount;
      }

      int main() {
          int hp = 50;
          heal(hp, 20);
          cout << hp << endl;
          return 0;
      }`,
    output: '70',
    module: 'm13',
  },
  {
    term: 'Scope',
    aliases: ['räckvidd', 'lokal variabel', 'global'],
    category: 'Funktioner',
    what: 'En variabel finns bara inom de { } där den skapades.',
    when: 'Alltid – det avgör var en variabel kan användas.',
    syntax: '{\n    int x = 5;   // finns bara här\n}',
    mistakes: ["'x' was not declared in this scope: variabeln skapades i ett annat block", 'Skapa en ny variabel med samma namn i ett inre block (skuggning)'],
    example: cpp`
      int gold = 10;
      if (gold > 5) {
          int bonus = 3;
          gold += bonus;
      }
      cout << gold << endl;`,
    output: '13',
    module: 'm14',
  },
  {
    term: 'Array',
    aliases: ['[]', 'index'],
    category: 'Data',
    what: 'En lista med fast storlek. Index börjar på 0.',
    when: 'Ett känt antal värden. I modern C++ (och Unreal: TArray) används oftare vector.',
    syntax: 'int hp[3] = {10, 20, 30};',
    mistakes: ['Index utanför arrayen (hp[3] i en array med 3 element)', 'Börja räkna på 1'],
    example: cpp`
      int hp[3] = {10, 20, 30};
      cout << hp[0] << " " << hp[2] << endl;`,
    output: '10 30',
    module: 'm16',
  },
  {
    term: 'vector',
    aliases: ['push_back', 'size', 'erase', 'lista', 'TArray'],
    category: 'Data',
    what: 'En lista som kan växa och krympa.',
    when: 'Inventarier, fiender, uppdrag. Motsvarar TArray i Unreal.',
    syntax: 'vector<string> items;\nitems.push_back("Svärd");',
    mistakes: ['Läsa items[0] när listan är tom', 'Glömma #include <vector>', 'Ta bort element i en framåtloop och hoppa över nästa'],
    example: cpp`
      vector<string> items;
      items.push_back("Svärd");
      items.push_back("Dryck");
      cout << items.size() << " " << items[1] << endl;`,
    output: '2 Dryck',
    module: 'm17',
  },
  {
    term: 'struct',
    aliases: ['medlem', 'punkt', 'USTRUCT'],
    category: 'Data',
    what: 'En egen datatyp som samlar flera variabler.',
    when: 'Player, Enemy, Item. I Unreal finns USTRUCT och klasser med samma idé.',
    syntax: 'struct Enemy {\n    string name;\n    int hp;\n};',
    mistakes: ['Glömma semikolon efter }', 'Skicka en struct utan & och förvänta sig att originalet ändras'],
    example: cpp`
      #include <iostream>
      #include <string>
      using namespace std;

      struct Enemy {
          string name;
          int hp;
      };

      int main() {
          Enemy e = {"Orc", 40};
          e.hp -= 15;
          cout << e.name << ": " << e.hp << endl;
          return 0;
      }`,
    output: 'Orc: 25',
    module: 'm19',
  },
  {
    term: 'Kompileringsfel',
    aliases: ['error', 'syntaxfel', 'expected', 'was not declared'],
    category: 'Fel och felsökning',
    what: 'Koden följer inte C++:s regler och kan inte byggas. Kompilatorn anger fil, rad och kolumn.',
    when: 'Läs alltid det första felet först – senare fel är ofta följdfel.',
    syntax: "main.cpp:5:13: error: expected ';' before 'int'",
    mistakes: ['Rätta på fel rad: ett saknat semikolon rapporteras ofta på raden efter'],
    example: cpp`
      // Rätt version av ett vanligt fel: semikolon saknades efter första raden
      int gold = 50;
      int bonus = 10;
      cout << gold + bonus << endl;`,
    output: '60',
    module: 'm20',
  },
  {
    term: 'Logiskt fel',
    aliases: ['bugg', 'debug', 'felsökning'],
    category: 'Fel och felsökning',
    what: 'Programmet kör men gör fel sak. Kompilatorn hittar inte sådana fel.',
    when: 'Testa med gränsvärden (0, exakt gränsen, tom lista) och skriv ut variabler med debug-utskrifter.',
    syntax: 'cout << "DEBUG hp=" << hp << endl;',
    mistakes: ['Testa bara med "vanliga" värden', 'Ändra flera saker samtidigt'],
    example: cpp`
      int hp = 10;
      int damage = 10;
      hp -= damage;
      cout << "DEBUG hp=" << hp << endl;
      if (hp <= 0) {
          cout << "Besegrad" << endl;
      }`,
    output: 'DEBUG hp=0\nBesegrad',
    module: 'm20',
  },
];
