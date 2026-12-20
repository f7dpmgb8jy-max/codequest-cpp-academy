import type { CodeRequirement, Module } from '../types';
import { cpp } from '../helpers';
import m25a from '../lessons/m25-1.md?raw';
import m25b from '../lessons/m25-2.md?raw';
import m26a from '../lessons/m26-1.md?raw';
import m26b from '../lessons/m26-2.md?raw';

/** Kodkrav för pekare och modern C++. Används även av uppdragen och projektet. */
export const MODERN: Record<string, CodeRequirement> = {
  pointer: { pattern: '\\w\\s*\\*\\s*\\w+\\s*=', label: 'Använder en pekare' },
  nullptr: { pattern: '\\bnullptr\\b', label: 'Använder nullptr' },
  arrow: { pattern: '->', label: 'Använder ->' },
  refParam: { pattern: '\\(\\s*[^)]*\\w\\s*&\\s*\\w+', label: 'Har en referensparameter' },
  uniquePtr: { pattern: '\\bunique_ptr\\s*<', label: 'Använder unique_ptr' },
  makeUnique: { pattern: '\\bmake_unique\\s*<', label: 'Använder make_unique' },
  lambda: { pattern: '\\[[^\\]]*\\]\\s*\\(', label: 'Använder en lambda' },
  sort: { pattern: '\\bsort\\s*\\(', label: 'Använder sort' },
  auto: { pattern: '\\bauto\\b', label: 'Använder auto' },
  ptrVector: { pattern: 'vector\\s*<\\s*(unique_ptr\\s*<\\s*\\w+\\s*>|\\w+\\s*\\*)\\s*>', label: 'Lagrar objekten som pekare i en vector' },
};

export const m25: Module = {
  id: 'm25',
  level: 4,
  number: 25,
  title: 'Referenser och pekare',
  topic: 'pekare',
  summary: 'Referenser, adresser, pekare, nullptr, -> och polymorfism via pekare.',
  lessons: [
    { id: 'm25-l1', title: 'Referenser och pekare', minutes: 18, body: m25a },
    { id: 'm25-l2', title: 'Pekare i praktiken', minutes: 15, body: m25b },
  ],
  exercises: [
    {
      id: 'm25-e01',
      kind: 'mcq',
      topic: 'pekare',
      difficulty: 1,
      title: 'Läs en pekare',
      goal: 'Förstå vad en pekare innehåller.',
      prompt: 'Vad betyder `int* p = &hp;`?',
      options: ['p är en kopia av hp', 'p sparar adressen till hp, alltså pekar på hp', 'p multipliceras med hp', 'p är en referens som inte kan ändras'],
      correct: [1],
    },
    {
      id: 'm25-e02',
      kind: 'predict',
      topic: 'pekare',
      difficulty: 1,
      title: 'Referensen',
      goal: 'Se att en referens är samma variabel.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int gold = 20;
        int& purse = gold;
        purse -= 5;
        gold *= 2;
        cout << gold << " " << purse << endl;`,
      expected: '30 30',
    },
    {
      id: 'm25-e03',
      kind: 'predict',
      topic: 'pekare',
      difficulty: 2,
      title: 'Ändra via pekaren',
      goal: 'Läsa och ändra ett värde via en pekare.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int a = 10;
        int b = 50;
        int* p = &a;
        *p += 5;
        p = &b;
        *p -= 20;
        cout << a << " " << b << " " << *p << endl;`,
      expected: '15 30 30',
    },
    {
      id: 'm25-e04',
      kind: 'fill',
      topic: 'pekare',
      difficulty: 2,
      title: 'Peka på fienden',
      goal: 'Skapa en pekare till ett objekt och använda ->.',
      prompt: 'Fyll i så att programmet skriver `Orc: 18`.',
      code: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        class Enemy {
        public:
            string name = "Orc";
            int health = 30;
        };

        int main() {
            Enemy orc;
            Enemy* target = ___orc;
            target___health -= 12;
            cout << target->name << ": " << orc.health << endl;
            return 0;
        }`,
      answers: [['&'], ['->']],
      expectedOutput: 'Orc: 18',
    },
    {
      id: 'm25-e05',
      kind: 'trace',
      topic: 'pekare',
      difficulty: 3,
      title: 'Följ pekaren',
      goal: 'Följa en pekare som byter mål.',
      prompt: 'Vilket värde har `*p` efter respektive rad?',
      code: cpp`
        int x = 4;
        int y = 9;
        int* p = &x;
        *p = *p * 3;
        p = &y;
        y++;
        *p = x + *p;
        cout << x << " " << y << endl;`,
      rows: [
        { label: 'Efter rad 4', variable: '*p', answer: '12' },
        { label: 'Efter rad 5', variable: '*p', answer: '9' },
        { label: 'Efter rad 6', variable: '*p', answer: '10' },
        { label: 'Efter rad 7', variable: '*p', answer: '22' },
      ],
    },
    {
      id: 'm25-e06',
      kind: 'mcq',
      topic: 'pekare',
      difficulty: 2,
      title: 'Tom pekare',
      goal: 'Veta varför man kontrollerar nullptr.',
      prompt: 'Vad händer troligen när koden körs?',
      code: cpp`
        Enemy* target = nullptr;
        target->health -= 10;`,
      options: ['health minskas med 10', 'Programmet kraschar, eftersom target inte pekar på något', 'Kompilatorn skapar ett nytt Enemy-objekt', 'Raden hoppas över automatiskt'],
      correct: [1],
      explanation: 'Att använda en nullptr är odefinierat beteende och kraschar oftast. Kontrollera alltid: if (target != nullptr).',
    },
    {
      id: 'm25-e07',
      kind: 'order',
      topic: 'pekare',
      also: ['vectors'],
      difficulty: 3,
      title: 'Hitta det svagaste målet',
      goal: 'Använda en pekare för att minnas det bästa elementet.',
      prompt: 'Sortera raderna så att programmet skriver den lägsta HP:n, `8`.',
      lines: [
        'vector<int> hp = {30, 8, 15};',
        'int* weakest = nullptr;',
        'for (int& h : hp) {',
        'if (weakest == nullptr || h < *weakest) {',
        'weakest = &h;',
        '}',
        '}',
        'cout << *weakest << endl;',
      ],
      alternatives: [[1, 0, 2, 3, 4, 5, 6, 7]],
      expectedOutput: '8',
    },
    {
      id: 'm25-e08',
      kind: 'fix',
      variant: 'logic',
      topic: 'pekare',
      difficulty: 3,
      title: 'Kraschen utan mål',
      goal: 'Lägga till en nullptr-kontroll.',
      prompt: 'Programmet kraschar på det andra anropet. Rätta `attack` så att den skriver `Inget mål` när target är nullptr.',
      code: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        class Enemy {
        public:
            string name;
            int health;
        };

        void attack(Enemy* target) {
            target->health -= 10;
            cout << target->name << ": " << target->health << endl;
        }

        int main() {
            Enemy wolf = {"Varg", 25};
            attack(&wolf);
            attack(nullptr);
            return 0;
        }`,
      bugLines: [12],
      tests: [{ expected: 'Varg: 15\nInget mål' }],
      requires: [MODERN.nullptr],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        class Enemy {
        public:
            string name;
            int health;
        };

        void attack(Enemy* target) {
            if (target == nullptr) {
                cout << "Inget mål" << endl;
                return;
            }
            target->health -= 10;
            cout << target->name << ": " << target->health << endl;
        }

        int main() {
            Enemy wolf = {"Varg", 25};
            attack(&wolf);
            attack(nullptr);
            return 0;
        }`,
      hints: ['Vad händer när target är nullptr och du skriver target->health?', 'Kontrollera först i funktionen: if (target == nullptr).', 'Skriv Inget mål och return; inne i if-satsen.'],
    },
    {
      id: 'm25-e09',
      kind: 'write',
      topic: 'pekare',
      also: ['klasser', 'vectors'],
      difficulty: 4,
      title: 'Sikta på den svagaste',
      goal: 'Använda en pekare som kan vara nullptr för att välja mål.',
      prompt:
        'Läs N fiender (namn och HP) till en `vector`. Läs sedan antalet attacker K. Varje attack gör 10 skada på den **levande** fiende (HP > 0) som har lägst HP – vid lika, den som kom först. Leta upp den med en pekare som börjar som `nullptr`.\n\nSkriv efter varje attack `NAMN: HP`. Finns inget levande mål: `Inga mål`.',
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

            return 0;
        }`,
      stdinHint: 't.ex. 2 Orc 30 Varg 12 3',
      tests: [
        { stdin: '2 Orc 30 Varg 12 3', expected: 'Varg: 2\nVarg: -8\nOrc: 20' },
        { stdin: '1 Slem 5 2', expected: 'Slem: -5\nInga mål' },
        { stdin: '2 A 10 B 10 1', expected: 'A: 0' },
      ],
      requires: [MODERN.pointer, MODERN.nullptr, MODERN.arrow],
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
            int k;
            cin >> k;
            for (int i = 0; i < k; i++) {
                Enemy* target = nullptr;
                for (Enemy& e : enemies) {
                    if (e.health > 0 && (target == nullptr || e.health < target->health)) {
                        target = &e;
                    }
                }
                if (target == nullptr) {
                    cout << "Inga mål" << endl;
                } else {
                    target->health -= 10;
                    cout << target->name << ": " << target->health << endl;
                }
            }
            return 0;
        }`,
      hints: ['Leta upp ett nytt mål inför varje attack.', 'Enemy* target = nullptr; och loopa med for (Enemy& e : enemies).', 'Byt mål om e lever och (target == nullptr || e.health < target->health).'],
    },
    {
      id: 'm25-e10',
      kind: 'review',
      topic: 'pekare',
      also: ['arv', 'debugging'],
      difficulty: 4,
      title: 'Granska: draken som blev slem',
      goal: 'Känna igen slicing när olika objekt läggs i samma vector.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Horden innehåller ett slem och en drake. Programmet summerar deras skada: 5 + 40 = 45."',
      code: cpp`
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

        class Dragon : public Monster {
        public:
            int damage() const override {
                return 40;
            }
        };

        int main() {
            Monster slime;
            Dragon dragon;
            vector<Monster> horde = {slime, dragon};
            int total = 0;
            for (const Monster& m : horde) {
                total += m.damage();
            }
            cout << total << endl;
            return 0;
        }`,
      bugLines: [23],
      statements: [
        { text: 'Draken kopieras in som en vanlig Monster, så dess damage försvinner.', correct: true, why: 'Det kallas slicing: bara Monster-delen kopieras in i vectorn.' },
        { text: 'Rätt lösning är en vector med pekare, t.ex. vector<Monster*> eller vector<unique_ptr<Monster>>.', correct: true, why: 'Via pekare behåller objekten sin riktiga typ.' },
        { text: 'Programmet skriver 45.', correct: false, why: 'Det skriver 10, eftersom båda elementen är vanliga Monster.' },
        { text: 'Felet är att override saknas i Dragon.', correct: false, why: 'override finns. Felet är hur objekten lagras.' },
      ],
      tests: [{ expected: '45' }],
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

        class Dragon : public Monster {
        public:
            int damage() const override {
                return 40;
            }
        };

        int main() {
            Monster slime;
            Dragon dragon;
            vector<Monster*> horde = {&slime, &dragon};
            int total = 0;
            for (Monster* m : horde) {
                total += m->damage();
            }
            cout << total << endl;
            return 0;
        }`,
    },
  ],
};

export const m26: Module = {
  id: 'm26',
  level: 4,
  number: 26,
  title: 'Modern C++',
  topic: 'modern',
  summary: 'auto, unique_ptr, make_unique, lambdas, sort, count_if, find_if och enum class.',
  lessons: [
    { id: 'm26-l1', title: 'auto och smarta pekare', minutes: 18, body: m26a },
    { id: 'm26-l2', title: 'Lambdas, algoritmer och enum class', minutes: 18, body: m26b },
  ],
  exercises: [
    {
      id: 'm26-e01',
      kind: 'mcq',
      topic: 'modern',
      difficulty: 1,
      title: 'Varför unique_ptr?',
      goal: 'Förstå vad en smart pekare gör.',
      prompt: 'Vad är den största fördelen med `unique_ptr` jämfört med `new` och `delete`?',
      options: ['Den är snabbare att skriva', 'Objektet tas bort automatiskt när pekaren försvinner, så du kan inte glömma delete', 'Den kan peka på flera objekt samtidigt', 'Den gör att objekt aldrig tas bort'],
      correct: [1],
    },
    {
      id: 'm26-e02',
      kind: 'predict',
      topic: 'modern',
      difficulty: 1,
      title: 'auto och referens',
      goal: 'Se skillnaden mellan auto och auto&.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        vector<int> loot = {1, 2, 3};
        for (auto x : loot) {
            x *= 10;
        }
        for (auto& x : loot) {
            x += 1;
        }
        for (const auto& x : loot) {
            cout << x << " ";
        }
        cout << endl;`,
      expected: '2 3 4',
    },
    {
      id: 'm26-e03',
      kind: 'predict',
      topic: 'modern',
      also: ['klasser'],
      difficulty: 2,
      title: 'När tas objektet bort?',
      goal: 'Förstå när en unique_ptr städar.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        #include <memory>
        #include <string>
        using namespace std;

        class Trap {
        public:
            string name;
            Trap(string n) : name(n) {
                cout << name << "+ ";
            }
            ~Trap() {
                cout << name << "- ";
            }
        };

        int main() {
            auto a = make_unique<Trap>("A");
            {
                auto b = make_unique<Trap>("B");
            }
            cout << "slut ";
            return 0;
        }`,
      expected: 'A+ B+ B- slut A-',
      explanation: 'b försvinner när dess block } tar slut. a försvinner sist, när main är klar.',
    },
    {
      id: 'm26-e04',
      kind: 'fill',
      topic: 'modern',
      difficulty: 2,
      title: 'Sortera högst först',
      goal: 'Sortera med en lambda.',
      prompt: 'Fyll i så att programmet skriver `90 50 20`.',
      code: cpp`
        #include <algorithm>
        #include <iostream>
        #include <vector>
        using namespace std;

        int main() {
            vector<int> scores = {50, 20, 90};
            ___(scores.begin(), scores.end(), ___(int a, int b) {
                return a ___ b;
            });
            for (int s : scores) {
                cout << s << " ";
            }
            cout << endl;
            return 0;
        }`,
      answers: [['sort'], ['[]'], ['>']],
      expectedOutput: '90 50 20',
    },
    {
      id: 'm26-e05',
      kind: 'predict',
      topic: 'modern',
      difficulty: 3,
      title: 'Kopia eller referens i lambdan',
      goal: 'Förstå [x] och [&x].',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int kills = 0;
        auto addCopy = [kills]() {
            return kills + 1;
        };
        auto addRef = [&kills]() {
            kills++;
        };
        addRef();
        addRef();
        cout << addCopy() << " " << kills << endl;`,
      expected: '1 2',
      explanation: 'addCopy fick en kopia av kills när den skapades (0). addRef ändrar originalet.',
    },
    {
      id: 'm26-e06',
      kind: 'mcq',
      topic: 'modern',
      difficulty: 2,
      title: 'Kopiera en unique_ptr',
      goal: 'Veta att unique_ptr inte kan kopieras.',
      prompt: 'Vad händer med `auto b = a;` när `a` är en `unique_ptr<Enemy>`?',
      options: ['b blir en kopia av fienden', 'Kompileringsfel – en unique_ptr kan inte kopieras. Använd move(a) för att flytta ägandet', 'Både a och b äger samma fiende', 'a tas bort automatiskt'],
      correct: [1],
    },
    {
      id: 'm26-e07',
      kind: 'order',
      topic: 'modern',
      also: ['arv'],
      difficulty: 3,
      title: 'En hord med smarta pekare',
      goal: 'Bygga en vector med unique_ptr till olika klasser.',
      prompt: 'Sortera raderna så att programmet skriver `5 40`. Klasserna `Monster` (skada 5) och `Dragon` (skada 40) är redan skrivna.',
      lines: [
        '#include <iostream>',
        '#include <memory>',
        '#include <vector>',
        'using namespace std;',
        'struct Monster { virtual ~Monster() = default; virtual int damage() const { return 5; } };',
        'struct Dragon : Monster { int damage() const override { return 40; } };',
        'int main() {',
        'vector<unique_ptr<Monster>> horde;',
        'horde.push_back(make_unique<Monster>());',
        'horde.push_back(make_unique<Dragon>());',
        'for (const auto& m : horde) {',
        'cout << m->damage() << " ";',
        '}',
        'cout << endl;',
        '}',
      ],
      alternatives: [],
      expectedOutput: '5 40',
    },
    {
      id: 'm26-e08',
      kind: 'trace',
      topic: 'modern',
      difficulty: 3,
      title: 'Räkna med count_if',
      goal: 'Följa algoritmer med lambdas.',
      prompt: 'Vilket värde har variabeln efter respektive rad?',
      code: cpp`
        #include <algorithm>
        #include <iostream>
        #include <vector>
        using namespace std;

        int main() {
            vector<int> hp = {30, 0, 12, 0, 50};
            int limit = 20;
            int dead = count_if(hp.begin(), hp.end(), [](int h) { return h <= 0; });
            int strong = count_if(hp.begin(), hp.end(), [limit](int h) { return h > limit; });
            limit = 10;
            strong = count_if(hp.begin(), hp.end(), [limit](int h) { return h > limit; });
            cout << dead << " " << strong << endl;
            return 0;
        }`,
      rows: [
        { label: 'Efter rad 9', variable: 'dead', answer: '2' },
        { label: 'Efter rad 10', variable: 'strong', answer: '2' },
        { label: 'Efter rad 12', variable: 'strong', answer: '3' },
      ],
    },
    {
      id: 'm26-e09',
      kind: 'fix',
      variant: 'logic',
      topic: 'modern',
      difficulty: 3,
      title: 'Topplistan står på huvudet',
      goal: 'Rätta en jämförelse i en sorteringslambda.',
      prompt: 'Topplistan ska visa högst poäng först: `Mira 95`, `Bo 60`, `Arin 40`. Rätta lambdan.',
      code: cpp`
        #include <algorithm>
        #include <iostream>
        #include <string>
        #include <vector>
        using namespace std;

        struct Player {
            string name;
            int score;
        };

        int main() {
            vector<Player> board = {{"Arin", 40}, {"Mira", 95}, {"Bo", 60}};
            sort(board.begin(), board.end(), [](const Player& a, const Player& b) {
                return a.score < b.score;
            });
            for (const auto& p : board) {
                cout << p.name << " " << p.score << endl;
            }
            return 0;
        }`,
      bugLines: [15],
      tests: [{ expected: 'Mira 95\nBo 60\nArin 40' }],
      requires: [MODERN.sort, MODERN.lambda],
      solution: cpp`
        #include <algorithm>
        #include <iostream>
        #include <string>
        #include <vector>
        using namespace std;

        struct Player {
            string name;
            int score;
        };

        int main() {
            vector<Player> board = {{"Arin", 40}, {"Mira", 95}, {"Bo", 60}};
            sort(board.begin(), board.end(), [](const Player& a, const Player& b) {
                return a.score > b.score;
            });
            for (const auto& p : board) {
                cout << p.name << " " << p.score << endl;
            }
            return 0;
        }`,
      hints: ['Lambdan svarar på: ska a komma före b?', 'Med < kommer lägst först.', 'Byt till a.score > b.score.'],
    },
    {
      id: 'm26-e10',
      kind: 'write',
      topic: 'modern',
      also: ['vectors', 'structs'],
      difficulty: 4,
      title: 'Topp tre',
      goal: 'Sortera objekt med en lambda och använda auto.',
      prompt:
        'Läs N spelare (namn och poäng). Sortera med `sort` och en lambda: högst poäng först, och vid lika poäng namnet i bokstavsordning. Skriv de tre första (eller färre) som `PLATS. NAMN POÄNG`.',
      starter: cpp`
        #include <algorithm>
        #include <iostream>
        #include <string>
        #include <vector>
        using namespace std;

        struct Player {
            string name;
            int score;
        };

        int main() {

            return 0;
        }`,
      stdinHint: 't.ex. 4 Arin 40 Mira 95 Bo 60 Cleo 60',
      tests: [
        { stdin: '4 Arin 40 Mira 95 Bo 60 Cleo 60', expected: '1. Mira 95\n2. Bo 60\n3. Cleo 60' },
        { stdin: '2 Zed 5 Amy 5', expected: '1. Amy 5\n2. Zed 5' },
      ],
      requires: [MODERN.sort, MODERN.lambda],
      solution: cpp`
        #include <algorithm>
        #include <iostream>
        #include <string>
        #include <vector>
        using namespace std;

        struct Player {
            string name;
            int score;
        };

        int main() {
            int n;
            cin >> n;
            vector<Player> board(n);
            for (auto& p : board) {
                cin >> p.name >> p.score;
            }
            sort(board.begin(), board.end(), [](const Player& a, const Player& b) {
                if (a.score != b.score) {
                    return a.score > b.score;
                }
                return a.name < b.name;
            });
            for (int i = 0; i < (int)board.size() && i < 3; i++) {
                cout << i + 1 << ". " << board[i].name << " " << board[i].score << endl;
            }
            return 0;
        }`,
      hints: ['Läs in i en vector<Player>.', 'Lambdan: om poängen skiljer sig, jämför poäng. Annars jämför namn.', 'Skriv ut med en for-loop som slutar vid 3 eller vid listans slut.'],
    },
    {
      id: 'm26-e11',
      kind: 'review',
      topic: 'modern',
      also: ['debugging'],
      difficulty: 4,
      title: 'Granska: räknaren som står still',
      goal: 'Hitta en lambda som fångar en kopia när den borde ändra originalet.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "onKill anropas för varje besegrad fiende och räknar upp kills. Med tre döda skrivs Kills: 3."',
      code: cpp`
        #include <iostream>
        #include <vector>
        using namespace std;

        int main() {
            vector<int> hp = {0, 12, 0, 0};
            int kills = 0;
            auto onKill = [kills]() mutable {
                kills++;
            };
            for (int h : hp) {
                if (h <= 0) {
                    onKill();
                }
            }
            cout << "Kills: " << kills << endl;
            return 0;
        }`,
      bugLines: [8],
      statements: [
        { text: 'Lambdan fångar en kopia av kills, så originalet ändras aldrig.', correct: true, why: '[kills] ger en kopia. mutable låter lambdan ändra sin egen kopia, inte originalet.' },
        { text: 'Rätt rättning är [&kills].', correct: true, why: 'Då fångas en referens till originalet.' },
        { text: 'Programmet skriver Kills: 3.', correct: false, why: 'Det skriver Kills: 0.' },
        { text: 'mutable gör att originalet ändras.', correct: false, why: 'mutable gäller bara lambdans egen kopia.' },
      ],
      tests: [{ expected: 'Kills: 3' }],
      solution: cpp`
        #include <iostream>
        #include <vector>
        using namespace std;

        int main() {
            vector<int> hp = {0, 12, 0, 0};
            int kills = 0;
            auto onKill = [&kills]() {
                kills++;
            };
            for (int h : hp) {
                if (h <= 0) {
                    onKill();
                }
            }
            cout << "Kills: " << kills << endl;
            return 0;
        }`,
    },
  ],
};

