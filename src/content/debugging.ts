// Debugging Academy: trasiga program med riktiga fel. Meddelandet i `message` kommer från g++ och
// kontrolleras i testerna, liksom att lösningen ger rätt output.
import type { Rubric } from '../intel/rubric';
import { cpp } from './helpers';
import type { Topic } from './types';

export type DebugKind = 'syntax' | 'compile' | 'link' | 'runtime' | 'logic' | 'loop';

export const DEBUG_KIND_LABEL: Record<DebugKind, string> = {
  syntax: 'Syntaxfel',
  compile: 'Kompileringsfel',
  link: 'Länkningsfel',
  runtime: 'Körningsfel',
  logic: 'Logiskt fel',
  loop: 'Loopar',
};

export interface DebugCase {
  id: string;
  kind: DebugKind;
  topic: Topic;
  title: string;
  /** Vad programmet ska göra. */
  task: string;
  code: string;
  stdin?: string;
  /** Text som finns i kompilatorns eller programmets verkliga felmeddelande. Saknas vid logiska fel. */
  message?: string;
  /** Vad det trasiga programmet skriver ut vid logiska fel. */
  wrongOutput?: string;
  expected: string;
  solution: string;
  /** Rad som behöver ändras. */
  line: number;
  causes: string[];
  correct: number;
  rubric: Rubric;
  /** Vad du ska ta med dig till nästa gång. */
  lesson: string;
  /** Kräver att du kommit till pekare i kursen. */
  advanced?: boolean;
}

const r = (ideas: [string, string[]][], model: string, followUp: string, misconceptions: Rubric['misconceptions'] = []): Rubric => ({ ideas: ideas.map(([label, any]) => ({ label, any })), misconceptions, model, followUp });
const head = '#include <iostream>\nusing namespace std;\n\n';

export const DEBUG_CASES: DebugCase[] = [
  {
    id: 'db-semikolon', kind: 'syntax', topic: 'struktur', title: 'Raden som inte är fel', task: 'Skriv ut spelarens hp.',
    code: head + cpp`
      int main() {
          int hp = 100
          cout << "HP: " << hp << endl;
          return 0;
      }`,
    message: "expected ',' or ';' before 'cout'", expected: 'HP: 100', line: 5,
    solution: head + cpp`
      int main() {
          int hp = 100;
          cout << "HP: " << hp << endl;
          return 0;
      }`,
    causes: ['cout är felstavat', 'Raden före saknar semikolon', 'iostream saknas', 'hp har fel datatyp'], correct: 1,
    rubric: r([['Ett semikolon saknas', ['semikolon', ';', 'semi']], ['Felet är på raden före', ['före', 'ovanför', 'innan', 'rad 5', 'förra', 'int hp']]], 'Raden int hp = 100 saknar semikolon. Kompilatorn läser vidare och märker det först vid cout på raden efter.', 'Varför pekar meddelandet på cout?'),
    lesson: '"expected ; before X" betyder nästan alltid: titta på det som står precis före X.',
  },
  {
    id: 'db-stavfel', kind: 'compile', topic: 'variabler', title: 'Ett namn som inte finns', task: 'Fienden tar 10 i skada.',
    code: head + cpp`
      int main() {
          int enemyHealth = 50;
          enemyHelth = enemyHealth - 10;
          cout << enemyHealth << endl;
          return 0;
      }`,
    message: "'enemyHelth' was not declared in this scope", expected: '40', line: 6,
    solution: head + cpp`
      int main() {
          int enemyHealth = 50;
          enemyHealth = enemyHealth - 10;
          cout << enemyHealth << endl;
          return 0;
      }`,
    causes: ['Variabeln har fel datatyp', 'enemyHealth behöver vara const', 'Namnet är felstavat på rad 6', 'Det går inte att räkna med hp'], correct: 2,
    rubric: r([['Namnet är felstavat', ['stav', 'saknar? (ett )?a', 'fel namn', 'helth', 'utan a', 'skriv(et|it) fel', 'bokstav', 'olika namn']], ['Kompilatorn känner inte igen det', ['känner inte', 'finns inte', 'aldrig (har )?(skapa|deklarera)', 'helt annat', 'inte deklarera', 'inte skapa', 'tror', 'annan variabel', 'inte samma']]], 'På rad 6 står enemyHelth utan a. Kompilatorn ser det som ett helt annat namn, och det har aldrig skapats.', 'Vad hade hänt om du skrivit EnemyHealth med stort E?'),
    lesson: '"was not declared" = kompilatorn känner inte igen namnet. Jämför bokstav för bokstav, även stora och små.',
  },
  {
    id: 'db-odeklarerad', kind: 'compile', topic: 'variabler', title: 'Guldet som aldrig skapades', task: 'Ge spelaren 50 guld och skriv ut det.',
    code: head + cpp`
      int main() {
          gold = 50;
          cout << "Guld: " << gold << endl;
          return 0;
      }`,
    message: "'gold' was not declared in this scope", expected: 'Guld: 50', line: 5,
    solution: head + cpp`
      int main() {
          int gold = 50;
          cout << "Guld: " << gold << endl;
          return 0;
      }`,
    causes: ['Datatypen saknas när variabeln skapas', 'gold är ett reserverat ord', '50 är för stort', 'cout kan inte skriva ut tal'], correct: 0,
    rubric: r([['Variabeln har inte skapats', ['inte (skapa|deklarera)', 'skapa', 'deklarera', 'finns inte']], ['Datatypen saknas', ['datatyp', '\\bint\\b', '\\btyp']]], 'gold får ett värde men har aldrig skapats. Första gången måste datatypen stå framför: int gold = 50;', 'När ska du inte skriva int framför?'),
    lesson: 'Första gången: datatyp + namn. Alla gånger efter det: bara namnet.',
  },
  {
    id: 'db-datatyp', kind: 'compile', topic: 'variabler', title: 'Text i en int', task: 'Spara spelarens nivå.',
    code: head + cpp`
      int main() {
          int level = "7";
          cout << level + 1 << endl;
          return 0;
      }`,
    message: "invalid conversion from 'const char*' to 'int'", expected: '8', line: 5,
    solution: head + cpp`
      int main() {
          int level = 7;
          cout << level + 1 << endl;
          return 0;
      }`,
    causes: ['level är ett upptaget namn', 'int kan inte vara 7', 'Man kan inte skriva + i cout', '"7" är text, inte ett tal'], correct: 3,
    rubric: r([['"7" är text', ['text', 'string', 'sträng', 'citattecken', 'citat', 'fnutt']], ['int behöver ett tal', ['\\btal', '\\bint\\b', 'heltal', 'nummer', 'siffra']]], '"7" med citattecken är text. En int kan bara innehålla ett heltal, så citattecknen ska bort.', 'Vad betyder const char* i meddelandet?'),
    lesson: '"invalid conversion from A to B" = du ger ett A till något som vill ha ett B. const char* är kompilatorns namn på text.',
  },
  {
    id: 'db-char', kind: 'compile', topic: 'char', title: 'Fel sorts citattecken', task: 'Kontrollera menyvalet.',
    code: head + cpp`
      int main() {
          char val;
          cin >> val;
          if (val == "a") {
              cout << "Attack" << endl;
          }
          return 0;
      }`,
    stdin: 'a', message: 'ISO C++ forbids comparison between pointer and integer', expected: 'Attack', line: 7,
    solution: head + cpp`
      int main() {
          char val;
          cin >> val;
          if (val == 'a') {
              cout << "Attack" << endl;
          }
          return 0;
      }`,
    causes: ["En char jämförs med text i stället för med ett tecken", 'cin kan inte läsa char', '== ska vara =', 'if saknar semikolon'], correct: 0,
    rubric: r([['"a" är text', ['text', 'string', 'sträng', 'dubbla']], ['En char jämförs med enkla citattecken', ['enkla', "'a'", '\\bchar\\b', 'ett tecken']]], "val är en char, men \"a\" med dubbla citattecken är text. Ett enda tecken skrivs 'a' med enkla citattecken.", 'Vad är skillnaden mellan "a" och \'a\' för kompilatorn?'),
    lesson: 'Meddelandet nämner "pointer" fast du inte använder några pekare. Text i C++ är egentligen en adress, därav ordet. Se det som: text jämförs med tecken.',
  },
  {
    id: 'db-header', kind: 'compile', topic: 'vectors', title: 'Biblioteket som saknas', task: 'Räkna föremålen i ryggsäcken.',
    code: head + cpp`
      int main() {
          vector<int> items = {3, 1, 2};
          cout << items.size() << endl;
          return 0;
      }`,
    message: "'vector' was not declared in this scope", expected: '3', line: 1,
    solution: '#include <iostream>\n#include <vector>\nusing namespace std;\n\n' + cpp`
      int main() {
          vector<int> items = {3, 1, 2};
          cout << items.size() << endl;
          return 0;
      }`,
    causes: ['vector är felstavat', 'int kan inte ligga i en vector', '#include <vector> saknas', 'size() finns inte'], correct: 2,
    rubric: r([['En include saknas', ['include', 'bibliotek', 'header', 'inkludera']], ['Det gäller vector', ['vector']]], 'vector finns i ett eget bibliotek. Utan #include <vector> känner kompilatorn inte till ordet.', 'Vilket bibliotek behöver du för getline och string?'),
    lesson: '"was not declared" om något ur standardbiblioteket betyder oftast att en #include saknas.',
  },
  {
    id: 'db-klammer', kind: 'syntax', topic: 'struktur', title: 'Filen tar slut för tidigt', task: 'Varna när hp är lågt.',
    code: head + cpp`
      int main() {
          int hp = 15;
          if (hp < 20) {
              cout << "Varning" << endl;
          cout << "Klar" << endl;
          return 0;
      }`,
    message: "expected '}' at end of input", expected: 'Varning\nKlar', line: 7,
    solution: head + cpp`
      int main() {
          int hp = 15;
          if (hp < 20) {
              cout << "Varning" << endl;
          }
          cout << "Klar" << endl;
          return 0;
      }`,
    causes: ['return 0 står fel', 'if-blocket stängs aldrig', 'main saknar parenteser', 'Sista raden behöver semikolon'], correct: 1,
    rubric: r([['En } saknas', ['}', 'klammer', 'måsvinge', 'stäng', 'parentes']], ['Det är if-blocket som är öppet', ['\\bif\\b', 'efter varning', 'rad 7', 'rad 8', 'blocket']]], 'if-blocket som öppnas på rad 7 stängs aldrig. Den sista } stänger därför if i stället för main, och filen tar slut medan main är öppen.', 'Varför pekar kompilatorn på sista raden?'),
    lesson: '"at end of input" = något är fortfarande öppet. Börja uppifrån och para ihop { med }.',
  },
  {
    id: 'db-anrop', kind: 'compile', topic: 'funktioner', title: 'För få argument', task: 'Räkna ut skada minus rustning.',
    code: head + cpp`
      int skada(int attack, int rustning) {
          return attack - rustning;
      }

      int main() {
          cout << skada(20) << endl;
          return 0;
      }`,
    message: "too few arguments to function 'int skada(int, int)'", expected: '15', line: 9,
    solution: head + cpp`
      int skada(int attack, int rustning) {
          return attack - rustning;
      }

      int main() {
          cout << skada(20, 5) << endl;
          return 0;
      }`,
    causes: ['Funktionen saknar return', 'Funktionen ska stå efter main', 'Anropet skickar ett värde men funktionen vill ha två', 'skada måste vara void'], correct: 2,
    rubric: r([['Funktionen vill ha två värden', ['två', '2 ', 'rustning', 'båda', 'både']], ['Anropet skickar bara ett', ['bara (ett|en|1|20)', 'skickar bara', 'saknas', 'för få', 'ett (värde|argument|tal)', 'glöm']]], 'skada behöver både attack och rustning, men anropet skickar bara 20. Rustningen är 5, så det ska stå skada(20, 5).', 'Vad händer om du byter plats på argumenten?'),
    lesson: 'Meddelandet visar hela funktionens första rad. Räkna parametrarna och jämför med ditt anrop.',
  },
  {
    id: 'db-likamed', kind: 'logic', topic: 'jamforelse', title: 'Alla får högsta nivån', task: 'Skriv "Max" bara om level är 10, annars "Fortsätt".',
    code: head + cpp`
      int main() {
          int level = 3;
          if (level = 10) {
              cout << "Max" << endl;
          } else {
              cout << "Fortsätt" << endl;
          }
          return 0;
      }`,
    wrongOutput: 'Max', expected: 'Fortsätt', line: 6,
    solution: head + cpp`
      int main() {
          int level = 3;
          if (level == 10) {
              cout << "Max" << endl;
          } else {
              cout << "Fortsätt" << endl;
          }
          return 0;
      }`,
    causes: ['level borde vara double', 'Villkoret tilldelar i stället för att jämföra', 'else saknar villkor', 'cout står på fel plats'], correct: 1,
    rubric: r([['= ändrar värdet', ['=', 'tilldel', 'sätter', 'ändrar', 'ger']], ['== behövs för att jämföra', ['==', 'jämför', 'dubbel', 'två lika', 'kolla']]], 'level = 10 sätter level till 10 i stället för att jämföra. Resultatet 10 räknas som sant, så "Max" skrivs alltid. Det ska stå ==.', 'Vad skulle skrivas ut om det stod if (level = 0)?'),
    lesson: 'Programmet kompilerar, så kompilatorn säger inget. Läs kompilatorns varningar även när koden fungerar.',
  },
  {
    id: 'db-oandlig', kind: 'loop', topic: 'while', title: 'Loopen som aldrig slutar', task: 'Räkna ned från 3 till 1.',
    code: head + cpp`
      int main() {
          int n = 3;
          while (n > 0) {
              cout << n << endl;
          }
          return 0;
      }`,
    message: 'tidsgräns', expected: '3\n2\n1', line: 7,
    solution: head + cpp`
      int main() {
          int n = 3;
          while (n > 0) {
              cout << n << endl;
              n--;
          }
          return 0;
      }`,
    causes: ['Villkoret är falskt från början', 'n ändras aldrig i loopen', 'while ska vara if', 'endl stoppar loopen'], correct: 1,
    rubric: r([['n ändras aldrig', ['ändras (aldrig|inte)', 'minska', 'n--', 'samma', 'alltid 3', 'räknas inte']], ['Villkoret förblir sant', ['alltid sant', 'hela tiden', 'aldrig (falskt|slut)', 'för alltid', 'oändlig', 'sant']]], 'n är 3 hela tiden eftersom inget i loopen ändrar det. n > 0 är därför alltid sant. Lägg till n-- i loopen.', 'Vad händer om n-- står före cout?'),
    lesson: 'Fråga alltid om en loop: vilken variabel får den att sluta, och var ändras den?',
  },
  {
    id: 'db-loopvillkor', kind: 'loop', topic: 'for', title: 'Loopen som aldrig börjar', task: 'Skriv ut 1 till 4.',
    code: head + cpp`
      int main() {
          for (int i = 1; i > 4; i++) {
              cout << i << " ";
          }
          cout << "klar" << endl;
          return 0;
      }`,
    wrongOutput: 'klar', expected: '1 2 3 4 klar', line: 5,
    solution: head + cpp`
      int main() {
          for (int i = 1; i <= 4; i++) {
              cout << i << " ";
          }
          cout << "klar" << endl;
          return 0;
      }`,
    causes: ['i borde börja på 0', 'Villkoret är falskt redan från början', 'i++ ska vara i--', 'cout saknar endl'], correct: 1,
    rubric: r([['Villkoret är falskt från början', ['falskt', 'inte (är )?sant', 'aldrig', '1 (är )?(inte )?(större|>)', 'från början', 'direkt']], ['Jämförelsen är åt fel håll', ['fel håll', '<', 'mindre', 'större än', 'omvänt', 'tecken']]], 'i börjar på 1, och 1 > 4 är falskt. Loopen körs därför inte ens en gång. Villkoret ska vara i <= 4.', 'Vad skriver programmet om villkoret är i < 4?'),
    lesson: 'Loopvillkoret säger när loopen ska fortsätta, inte när den ska sluta.',
  },
  {
    id: 'db-offbyone', kind: 'loop', topic: 'arrays', title: 'Ett varv för mycket', task: 'Räkna ihop alla fem skadevärden.',
    code: '#include <iostream>\n#include <vector>\nusing namespace std;\n\n' + cpp`
      int main() {
          vector<int> skada = {4, 6, 2, 8, 5};
          int summa = 0;
          for (int i = 0; i <= 5; i++) {
              summa += skada.at(i);
          }
          cout << summa << endl;
          return 0;
      }`,
    message: 'std::out_of_range', expected: '25', line: 8,
    solution: '#include <iostream>\n#include <vector>\nusing namespace std;\n\n' + cpp`
      int main() {
          vector<int> skada = {4, 6, 2, 8, 5};
          int summa = 0;
          for (int i = 0; i < 5; i++) {
              summa += skada.at(i);
          }
          cout << summa << endl;
          return 0;
      }`,
    causes: ['summa har fel startvärde', 'i <= 5 ger sex varv, men det finns fem platser', 'vector kan inte innehålla int', '+= räknar fel'], correct: 1,
    rubric: r([['Loopen går ett varv för långt', ['ett (varv )?för (mycket|många|långt)', 'sex', '6', '<=', 'för långt', 'en gång för']], ['Sista index är 4', ['\\b4\\b', 'fyra', 'börjar på (0|noll)', 'finns inte', 'utanför']]], 'Med i <= 5 blir det sex varv, 0 till 5. Listan har fem platser med index 0 till 4, så plats 5 finns inte. Använd <.', 'Hur skriver du villkoret så att det fungerar även om listan blir längre?'),
    lesson: 'I meddelandet står "__n (which is 5) >= this->size() (which is 5)": du bad om plats 5 i en lista med 5 platser.',
  },
  {
    id: 'db-scope', kind: 'compile', topic: 'scope', title: 'Bonusen som försvann', task: 'Ge 50 i bonus om nivån är minst 5.',
    code: head + cpp`
      int main() {
          int level = 6;
          if (level >= 5) {
              int bonus = 50;
          }
          cout << "Bonus: " << bonus << endl;
          return 0;
      }`,
    message: "'bonus' was not declared in this scope", expected: 'Bonus: 50', line: 7,
    solution: head + cpp`
      int main() {
          int level = 6;
          int bonus = 0;
          if (level >= 5) {
              bonus = 50;
          }
          cout << "Bonus: " << bonus << endl;
          return 0;
      }`,
    causes: ['bonus är felstavat', 'Villkoret är falskt', 'bonus finns bara inuti if-blocket', 'cout kan inte skriva ut bonus'], correct: 2,
    rubric: r([['bonus skapas inuti if', ['i(nuti|nne i|nnanför)?[^.]*(if|block)', 'scope']], ['Den finns inte utanför', ['utanför', 'försvinner', 'finns inte', 'bara', 'efter', 'slut']]], 'bonus skapas inuti if-blocket och försvinner vid }. Skapa den före if och ge den bara ett nytt värde inuti.', 'Varför ska bonus ha startvärdet 0?'),
    lesson: '"in this scope" betyder "här". Namnet kan finnas någon annanstans i filen.',
  },
  {
    id: 'db-return', kind: 'logic', topic: 'funktioner', title: 'Läkningen som inte räknas', task: 'heal ska ge tillbaka hp plus 20, men högst 100.',
    code: head + cpp`
      int heal(int hp) {
          int nytt = hp + 20;
          if (nytt > 100) {
              return 100;
          }
          return hp;
      }

      int main() {
          cout << heal(50) << " " << heal(95) << endl;
          return 0;
      }`,
    wrongOutput: '50 100', expected: '70 100', line: 9,
    solution: head + cpp`
      int heal(int hp) {
          int nytt = hp + 20;
          if (nytt > 100) {
              return 100;
          }
          return nytt;
      }

      int main() {
          cout << heal(50) << " " << heal(95) << endl;
          return 0;
      }`,
    causes: ['Funktionen returnerar det gamla värdet', 'if-villkoret är omvänt', 'heal borde vara void', 'hp + 20 räknas fel'], correct: 0,
    rubric: r([['Fel variabel returneras', ['return(era)?[^.]*(hp|fel|gamla)', '(hp|fel|gamla)[^.]*return', 'gamla']], ['nytt ska returneras', ['nytt', 'nya']]], 'Uträkningen sparas i nytt, men sista raden returnerar hp, alltså det gamla värdet. Den ska returnera nytt.', 'Varför blev heal(95) ändå rätt?'),
    lesson: 'När ett testfall är rätt och ett annat fel: vilken väg genom koden skiljer dem åt?',
  },
  {
    id: 'db-index', kind: 'runtime', topic: 'vectors', title: 'Kraschen i ryggsäcken', task: 'Skriv ut det sista föremålet.',
    code: '#include <iostream>\n#include <string>\n#include <vector>\nusing namespace std;\n\n' + cpp`
      int main() {
          vector<string> items = {"svärd", "sköld", "dryck"};
          cout << items.at(items.size()) << endl;
          return 0;
      }`,
    message: 'std::out_of_range', expected: 'dryck', line: 8,
    solution: '#include <iostream>\n#include <string>\n#include <vector>\nusing namespace std;\n\n' + cpp`
      int main() {
          vector<string> items = {"svärd", "sköld", "dryck"};
          cout << items.at(items.size() - 1) << endl;
          return 0;
      }`,
    causes: ['vector är tom', 'Sista platsen är size() - 1, inte size()', 'at finns inte för string', 'dryck är felstavat'], correct: 1,
    rubric: r([['size() är 3', ['size', '\\b3\\b', 'tre', 'antal']], ['Sista index är 2', ['- ?1', '\\b2\\b', 'börjar på (0|noll)', 'en mindre', 'utanför', 'finns inte', 'minus']]], 'size() är 3, men index börjar på 0, så sista platsen är 2. Skriv items.size() - 1.', 'Vad händer med size() - 1 om listan är tom?'),
    lesson: 'Programmet kompilerade men kraschade. Då handlar felet om värden, inte om hur koden är skriven.',
  },
  {
    id: 'db-noll', kind: 'runtime', topic: 'operatorer', title: 'Delat med ingenting', task: 'Räkna ut snittskadan. Utan träffar ska det bli 0.',
    code: head + cpp`
      int main() {
          int total, hits;
          cin >> total >> hits;
          int snitt = total / hits;
          cout << snitt << endl;
          return 0;
      }`,
    stdin: '0 0', message: 'SIGFPE', expected: '0', line: 7,
    solution: head + cpp`
      int main() {
          int total, hits;
          cin >> total >> hits;
          int snitt = 0;
          if (hits != 0) {
              snitt = total / hits;
          }
          cout << snitt << endl;
          return 0;
      }`,
    causes: ['cin läser fel ordning', 'hits kan vara 0, och då går det inte att dela', 'snitt måste vara string', 'total är för stort'], correct: 1,
    rubric: r([['hits är 0', ['hits', 'noll', '\\b0\\b']], ['Division med noll går inte', ['dela', 'division', 'delat']]], 'När hits är 0 delar programmet med noll, och då kraschar det. Kontrollera hits före divisionen.', 'Vilka fler indata skulle du testa?'),
    lesson: 'SIGFPE på heltal betyder nästan alltid division med noll. Testa alltid med 0.',
  },
  {
    id: 'db-lank', kind: 'link', topic: 'funktioner', title: 'Ett löfte utan kod', task: 'Skriv en hälsning med en funktion.',
    code: head + cpp`
      void halsa();

      int main() {
          halsa();
          return 0;
      }

      void hallsa() {
          cout << "Hej!" << endl;
      }`,
    message: 'undefined reference to', expected: 'Hej!', line: 11,
    solution: head + cpp`
      void halsa();

      int main() {
          halsa();
          return 0;
      }

      void halsa() {
          cout << "Hej!" << endl;
      }`,
    causes: ['iostream saknas', 'Funktionen heter olika där den lovas och där den skrivs', 'void får inte anropas', 'main måste stå sist'], correct: 1,
    rubric: r([['Namnen skiljer sig', ['stav', 'olika', 'hallsa', 'två l', 'fel namn', 'inte samma']], ['Koden för halsa saknas', ['saknas', 'finns inte', 'hittar inte', 'ingen kod', 'inte definiera']]], 'Raden void halsa(); lovar att funktionen finns, men längre ned heter den hallsa. Länkaren hittar därför ingen kod för halsa.', 'Varför gav inte kompilatorn något radnummer?'),
    lesson: '"undefined reference" kommer från länkaren: namnet är känt men koden saknas.',
  },
  {
    id: 'db-pilar', kind: 'compile', topic: 'io', title: 'Fel väg in', task: 'Läs in en ålder och skriv ut den.',
    code: head + cpp`
      int main() {
          int alder;
          cin << alder;
          cout << "Ålder: " << alder << endl;
          return 0;
      }`,
    stdin: '30', message: "no match for 'operator<<'", expected: 'Ålder: 30', line: 6,
    solution: head + cpp`
      int main() {
          int alder;
          cin >> alder;
          cout << "Ålder: " << alder << endl;
          return 0;
      }`,
    causes: ['alder saknar startvärde', 'cin ska använda >>', 'int kan inte läsas in', 'Å är ett otillåtet tecken'], correct: 1,
    rubric: r([['Pilarna är åt fel håll', ['pil', '>>', '<<', 'fel håll', 'åt fel']], ['cin använder >>', ['cin', 'läsa? in', 'inmatning', '>>']]], 'cin ska ha >> eftersom värdet åker från tangentbordet in i variabeln. << hör till cout.', 'Varför blir just det här felmeddelandet så långt?'),
    lesson: 'Ett jättelångt meddelande med "no match for operator" är oftast fel pilar. Läs bara första raden.',
  },
  {
    id: 'db-else', kind: 'syntax', topic: 'ifelse', title: 'else utan if', task: 'Skriv om spelaren lever.',
    code: head + cpp`
      int main() {
          int hp = 0;
          if (hp > 0);
          {
              cout << "Lever" << endl;
          }
          else {
              cout << "Död" << endl;
          }
          return 0;
      }`,
    message: "'else' without a previous 'if'", expected: 'Död', line: 6,
    solution: head + cpp`
      int main() {
          int hp = 0;
          if (hp > 0)
          {
              cout << "Lever" << endl;
          }
          else {
              cout << "Död" << endl;
          }
          return 0;
      }`,
    causes: ['else behöver ett eget villkor', 'hp får inte vara 0', 'Semikolonet efter if avslutar if-satsen', 'Klamrarna ska bort'], correct: 2,
    rubric: r([['Semikolonet efter if', ['semikolon', ';']], ['if avslutas för tidigt', ['avslut', 'slut', 'inte (hör|tillhör)', 'inget if', 'bryter', 'tom']]], 'Semikolonet efter if (hp > 0) avslutar hela if-satsen. Blocket därunder är fristående, så else har inget if att höra till.', 'Vad hade hänt om else inte funnits?'),
    lesson: 'Efter if (...), while (...) och for (...) ska det inte stå något semikolon.',
  },
  {
    id: 'db-logik', kind: 'logic', topic: 'logik', title: 'Alla val är ogiltiga', task: "Skriv \"Ogiltigt\" om valet varken är a eller f, annars \"OK\".",
    code: head + cpp`
      int main() {
          char val;
          cin >> val;
          if (val != 'a' || val != 'f') {
              cout << "Ogiltigt" << endl;
          } else {
              cout << "OK" << endl;
          }
          return 0;
      }`,
    stdin: 'a', wrongOutput: 'Ogiltigt', expected: 'OK', line: 7,
    solution: head + cpp`
      int main() {
          char val;
          cin >> val;
          if (val != 'a' && val != 'f') {
              cout << "Ogiltigt" << endl;
          } else {
              cout << "OK" << endl;
          }
          return 0;
      }`,
    causes: ['char kan inte jämföras med !=', '|| gör villkoret alltid sant', 'cin läser fel', 'else saknas'], correct: 1,
    rubric: r([['|| räcker med en', ['\\|\\|', 'eller', 'räcker', 'en av']], ['Villkoret blir alltid sant', ['alltid', '&&', 'och', 'båda']]], "Ett tecken är alltid skilt från minst en av 'a' och 'f', så med || är villkoret alltid sant. Båda måste gälla samtidigt: använd &&.", "Prova villkoret för hand med val = 'f'. Vad blir varje del?"),
    lesson: 'Prova villkoret för hand med ett rätt och ett fel värde. "varken a eller f" skrivs med &&.',
  },
  {
    id: 'db-nullptr', kind: 'runtime', topic: 'pekare', advanced: true, title: 'Pekaren som inte pekar', task: 'Skriv ut fiendens hp om det finns en fiende, annars "Ingen fiende".',
    code: head + cpp`
      struct Enemy { int hp = 30; };

      int main() {
          Enemy* target = nullptr;
          cout << target->hp << endl;
          return 0;
      }`,
    message: 'SIGSEGV', expected: 'Ingen fiende', line: 8,
    solution: head + cpp`
      struct Enemy { int hp = 30; };

      int main() {
          Enemy* target = nullptr;
          if (target != nullptr) {
              cout << target->hp << endl;
          } else {
              cout << "Ingen fiende" << endl;
          }
          return 0;
      }`,
    causes: ['hp är privat', 'target pekar inte på någon fiende', '-> ska vara .', 'Enemy saknar konstruktor'], correct: 1,
    rubric: r([['Pekaren är nullptr', ['null', 'pekar (inte|på inget|på ingenting)', 'tom']], ['Kontrollera före användning', ['kontroll', 'kolla', 'if', 'före', 'innan', 'finns inte']]], 'target är nullptr och pekar alltså inte på någon fiende. Att läsa target->hp kraschar. Kontrollera pekaren med if först.', 'Var i Unreal-kod har du sett samma sorts kontroll?'),
    lesson: 'SIGSEGV = programmet rörde minne som inte är dess eget. I Unreal är detta den vanligaste kraschen.',
  },
  {
    id: 'db-frigjord', kind: 'logic', topic: 'pekare', advanced: true, title: 'Minnet som läcker', task: 'Skriv ut antalet levande fiender. Alla ska vara borttagna i slutet.',
    code: head + cpp`
      int levande = 0;
      struct Enemy {
          Enemy() { levande++; }
          ~Enemy() { levande--; }
      };

      int main() {
          for (int i = 0; i < 3; i++) {
              Enemy* e = new Enemy();
          }
          cout << "Kvar: " << levande << endl;
          return 0;
      }`,
    wrongOutput: 'Kvar: 3', expected: 'Kvar: 0', line: 12,
    solution: head + cpp`
      int levande = 0;
      struct Enemy {
          Enemy() { levande++; }
          ~Enemy() { levande--; }
      };

      int main() {
          for (int i = 0; i < 3; i++) {
              Enemy* e = new Enemy();
              delete e;
          }
          cout << "Kvar: " << levande << endl;
          return 0;
      }`,
    causes: ['Loopen går för många varv', 'Objekt som skapas med new tas aldrig bort', 'Destruktorn är felstavad', 'levande borde vara const'], correct: 1,
    rubric: r([['new utan delete', ['delete', 'tas? (aldrig|inte) bort', 'frigör', 'new']], ['Minnet ligger kvar', ['kvar', 'läck', 'minne', 'försvinner inte', 'lever']]], 'Pekaren e försvinner efter varje varv, men objektet den pekade på ligger kvar i minnet. Varje new behöver ett delete, eller så används unique_ptr.', 'Hur hade unique_ptr löst problemet?'),
    lesson: 'Minnesläckor ger inget felmeddelande. Vanliga variabler och unique_ptr städar upp själva.',
  },
];

export const findDebugCase = (id: string) => DEBUG_CASES.find((c) => c.id === id);
