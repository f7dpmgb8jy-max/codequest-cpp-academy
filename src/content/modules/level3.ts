import type { CodeRequirement, Module } from '../types';
import { cpp, REQ } from '../helpers';
import m22a from '../lessons/m22-1.md?raw';
import m22b from '../lessons/m22-2.md?raw';
import m23a from '../lessons/m23-1.md?raw';
import m24a from '../lessons/m24-1.md?raw';
import m24b from '../lessons/m24-2.md?raw';

/** Kodkrav för objektorienterade uppgifter. Används även av uppdragen. */
export const OOP: Record<string, CodeRequirement> = {
  class: { pattern: '\\bclass\\s+\\w+', label: 'Definierar en klass' },
  private: { pattern: '\\bprivate\\s*:', label: 'Har private-medlemmar' },
  ctor: { pattern: '\\b([A-Z]\\w*)\\s*\\([^;{)]*\\)\\s*(:[^{;]*)?\\{', label: 'Har en konstruktor' },
  initList: { pattern: '\\)\\s*:\\s*\\w+\\s*\\(', label: 'Använder en initieringslista' },
  inherit: { pattern: '\\bclass\\s+\\w+\\s*:\\s*public\\s+\\w+', label: 'Ärver från en basklass' },
  virtual: { pattern: '\\bvirtual\\b', label: 'Använder virtual' },
  override: { pattern: '\\boverride\\b', label: 'Använder override' },
  constMethod: { pattern: '\\)\\s*const\\s*(override\\s*)?\\{', label: 'Har en const-medlemsfunktion' },
};

export const m22: Module = {
  id: 'm22',
  level: 3,
  number: 22,
  title: 'Klasser och objekt',
  topic: 'klasser',
  summary: 'class, objekt, medlemsfunktioner, const-funktioner och objekt i listor.',
  lessons: [
    { id: 'm22-l1', title: 'Klasser och objekt', minutes: 15, body: m22a },
    { id: 'm22-l2', title: 'Objekt i funktioner och listor', minutes: 12, body: m22b },
  ],
  exercises: [
    {
      id: 'm22-e01',
      kind: 'mcq',
      topic: 'klasser',
      difficulty: 1,
      title: 'Ritning och sak',
      goal: 'Skilja på klass och objekt.',
      prompt: 'Koden har `class Enemy { ... };` och i main `Enemy orc;`. Vad stämmer?',
      options: ['Enemy är ett objekt och orc är en klass', 'Enemy är en klass (ritning) och orc är ett objekt byggt från den', 'Båda är klasser', 'orc är en funktion'],
      correct: [1],
      explanation: 'Klassen beskriver vad en fiende har och kan göra. Varje variabel av typen är ett eget objekt med egna värden.',
    },
    {
      id: 'm22-e02',
      kind: 'predict',
      topic: 'klasser',
      difficulty: 1,
      title: 'Två mynt',
      goal: 'Se att varje objekt har egna värden.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Coin {
        public:
            int value = 1;
            void doubleIt() {
                value *= 2;
            }
        };

        int main() {
            Coin a;
            Coin b;
            a.doubleIt();
            a.doubleIt();
            b.doubleIt();
            cout << a.value << " " << b.value << endl;
            return 0;
        }`,
      expected: '4 2',
    },
    {
      id: 'm22-e03',
      kind: 'fill',
      topic: 'klasser',
      difficulty: 1,
      title: 'Fyll i klassen',
      goal: 'Skriva en klass med publik medlem och anropa en medlemsfunktion.',
      prompt: 'Fyll i så att programmet skriver `Dörren är öppen`.',
      code: cpp`
        #include <iostream>
        using namespace std;

        ___ Door {
        ___:
            bool open = false;
            void openIt() {
                open = true;
            }
        };

        int main() {
            Door d;
            d.___();
            if (d.open) {
                cout << "Dörren är öppen" << endl;
            }
            return 0;
        }`,
      answers: [['class', 'struct'], ['public'], ['openIt']],
      expectedOutput: 'Dörren är öppen',
    },
    {
      id: 'm22-e04',
      kind: 'order',
      topic: 'klasser',
      difficulty: 2,
      title: 'Bygg en klass',
      goal: 'Känna igen ordningen i en klassdefinition.',
      prompt: 'Sortera raderna så att programmet skriver `Svärd: 12`.',
      lines: [
        '#include <iostream>',
        '#include <string>',
        'using namespace std;',
        'class Weapon {',
        'public:',
        'string name;',
        'int damage;',
        'void print() const {',
        'cout << name << ": " << damage << endl;',
        '}',
        '};',
        'int main() {',
        'Weapon w;',
        'w.name = "Svärd";',
        'w.damage = 12;',
        'w.print();',
        '}',
      ],
      alternatives: [
        [0, 1, 2, 3, 4, 6, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 13, 15, 16],
        [0, 1, 2, 3, 4, 6, 5, 7, 8, 9, 10, 11, 12, 14, 13, 15, 16],
      ],
      expectedOutput: 'Svärd: 12',
    },
    {
      id: 'm22-e05',
      kind: 'trace',
      topic: 'klasser',
      difficulty: 2,
      title: 'Följ hjälten',
      goal: 'Följa hur medlemsfunktioner ändrar ett objekt.',
      prompt: 'Vilket värde har `h.health` efter respektive rad?',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Hero {
        public:
            int health = 100;
            void hit(int dmg) {
                health -= dmg;
            }
            void heal() {
                health += 10;
            }
        };

        int main() {
            Hero h;
            h.hit(30);
            h.heal();
            h.hit(45);
            cout << h.health << endl;
            return 0;
        }`,
      rows: [
        { label: 'Efter rad 17', variable: 'h.health', answer: '70' },
        { label: 'Efter rad 18', variable: 'h.health', answer: '80' },
        { label: 'Efter rad 19', variable: 'h.health', answer: '35' },
      ],
    },
    {
      id: 'm22-e06',
      kind: 'mcq',
      topic: 'klasser',
      difficulty: 2,
      title: 'Vad betyder const?',
      goal: 'Förstå const efter en medlemsfunktion.',
      prompt: 'Vad betyder `const` i `int getGold() const { return gold; }`?',
      options: ['Att gold är en konstant som aldrig kan ändras', 'Att funktionen lovar att inte ändra objektet', 'Att funktionen bara kan anropas en gång', 'Att returvärdet inte får sparas i en variabel'],
      correct: [1],
      explanation: 'Funktionen får läsa medlemmarna men inte ändra dem. Andra funktioner i klassen kan fortfarande ändra gold.',
    },
    {
      id: 'm22-e07',
      kind: 'predict',
      topic: 'klasser',
      also: ['funktioner'],
      difficulty: 3,
      title: 'Kopia eller original?',
      goal: 'Se skillnaden mellan att skicka ett objekt som kopia och som referens.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Player {
        public:
            int gold = 10;
        };

        void rewardCopy(Player p) {
            p.gold += 50;
        }

        void rewardRef(Player& p) {
            p.gold += 5;
        }

        int main() {
            Player p;
            rewardCopy(p);
            rewardRef(p);
            cout << p.gold << endl;
            return 0;
        }`,
      expected: '15',
      explanation: 'rewardCopy ändrar en kopia som försvinner. Bara rewardRef ändrar originalet.',
    },
    {
      id: 'm22-e08',
      kind: 'fix',
      variant: 'syntax',
      topic: 'klasser',
      difficulty: 2,
      title: 'Klassen kompilerar inte',
      goal: 'Hitta de vanligaste syntaxfelen i en klass.',
      prompt: 'Koden kompilerar inte. Rätta den så att den skriver `Fackla: 3`.',
      code: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        class Item {
            string name;
            int count;
            void print() const {
                cout << name << ": " << count << endl;
            }
        }

        int main() {
            Item torch;
            torch.name = "Fackla";
            torch.count = 3;
            torch.print();
            return 0;
        }`,
      bugLines: [6, 11],
      tests: [{ expected: 'Fackla: 3' }],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        class Item {
        public:
            string name;
            int count;
            void print() const {
                cout << name << ": " << count << endl;
            }
        };

        int main() {
            Item torch;
            torch.name = "Fackla";
            torch.count = 3;
            torch.print();
            return 0;
        }`,
      hints: ['Två fel. Ett saknat tecken och ett saknat ord.', 'I en class är allt private från början.', 'Lägg till public: och ett semikolon efter klassens }.'],
    },
    {
      id: 'm22-e09',
      kind: 'write',
      topic: 'klasser',
      also: ['while'],
      difficulty: 3,
      title: 'Plånboken',
      goal: 'Skriva en klass med data och medlemsfunktioner och använda den.',
      prompt:
        'Skriv en klass `Wallet` med ett publikt `int gold = 0`, en funktion `void add(int amount)` och en funktion `bool spend(int amount)` som bara drar av om det finns tillräckligt och returnerar om det gick.\n\nLäs kommandon tills `x`: `+ N` lägger till, `- N` försöker betala. Skriv `Nekad` när ett köp inte går. Skriv till sist `Guld: G`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        // Skriv klassen Wallet här

        int main() {

            return 0;
        }`,
      stdinHint: 't.ex. + 20 - 5 - 30 x',
      tests: [
        { stdin: '+ 20 - 5 - 30 x', expected: 'Nekad\nGuld: 15' },
        { stdin: 'x', expected: 'Guld: 0' },
        { stdin: '+ 10 + 10 - 20 x', expected: 'Guld: 0' },
      ],
      requires: [OOP.class, REQ.call('spend'), REQ.call('add')],
      solution: cpp`
        #include <iostream>
        using namespace std;

        class Wallet {
        public:
            int gold = 0;
            void add(int amount) {
                gold += amount;
            }
            bool spend(int amount) {
                if (amount > gold) {
                    return false;
                }
                gold -= amount;
                return true;
            }
        };

        int main() {
            Wallet w;
            char cmd;
            cin >> cmd;
            while (cmd != 'x') {
                int n;
                cin >> n;
                if (cmd == '+') {
                    w.add(n);
                } else if (!w.spend(n)) {
                    cout << "Nekad" << endl;
                }
                cin >> cmd;
            }
            cout << "Guld: " << w.gold << endl;
            return 0;
        }`,
      hints: ['Börja med klassen: medlemmen gold och de två funktionerna.', 'spend: om amount > gold, returnera false. Annars dra av och returnera true.', 'I main: läs ett tecken, och sedan ett tal om tecknet inte är x.'],
    },
    {
      id: 'm22-e10',
      kind: 'review',
      topic: 'klasser',
      also: ['vectors', 'debugging'],
      difficulty: 4,
      title: 'Granska: giftet som inte biter',
      goal: 'Hitta en loop som ändrar kopior i stället för objekten i listan.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Giftet gör 4 skada på varje fiende. Sedan skrivs varje fiendes HP ut."',
      code: cpp`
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
            vector<Enemy> enemies = {{"Orc", 20}, {"Varg", 9}};
            for (Enemy e : enemies) {
                e.health -= 4;
            }
            for (const Enemy& e : enemies) {
                cout << e.name << " " << e.health << endl;
            }
            return 0;
        }`,
      bugLines: [14],
      statements: [
        { text: 'Den första loopen ändrar kopior, så HP i listan ändras aldrig.', correct: true, why: 'Utan & är e en kopia av varje element.' },
        { text: 'Rätt rättning är att skriva Enemy& e i den första loopen.', correct: true, why: 'Med en referens ändras objekten i vectorn.' },
        { text: 'Den andra loopen måste också ändras till Enemy& e för att utskriften ska bli rätt.', correct: false, why: 'Den andra loopen läser bara. const Enemy& är redan rätt där.' },
        { text: 'Felet ger ett kompileringsfel.', correct: false, why: 'Koden kompilerar. Den gör bara fel sak – en typisk tyst bugg.' },
      ],
      tests: [{ expected: 'Orc 16\nVarg 5' }],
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
            vector<Enemy> enemies = {{"Orc", 20}, {"Varg", 9}};
            for (Enemy& e : enemies) {
                e.health -= 4;
            }
            for (const Enemy& e : enemies) {
                cout << e.name << " " << e.health << endl;
            }
            return 0;
        }`,
    },
  ],
};

export const m23: Module = {
  id: 'm23',
  level: 3,
  number: 23,
  title: 'Konstruktorer och inkapsling',
  topic: 'inkapsling',
  summary: 'private och public, getters och setters, konstruktorer och initieringslistor.',
  lessons: [{ id: 'm23-l1', title: 'Konstruktorer och inkapsling', minutes: 18, body: m23a }],
  exercises: [
    {
      id: 'm23-e01',
      kind: 'mcq',
      topic: 'inkapsling',
      difficulty: 1,
      title: 'Varför private?',
      goal: 'Förstå syftet med inkapsling.',
      prompt: 'Varför gör man `health` private och ändrar den via `takeDamage()`?',
      options: [
        'Så att programmet blir snabbare',
        'Så att klassen själv kan se till att reglerna följs, t.ex. att HP aldrig blir negativt',
        'Så att health inte tar någon plats i minnet',
        'Det är ett krav – alla medlemmar måste vara private',
      ],
      correct: [1],
    },
    {
      id: 'm23-e02',
      kind: 'predict',
      topic: 'inkapsling',
      difficulty: 1,
      title: 'Setter med kontroll',
      goal: 'Följa en setter som kontrollerar värdet.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Speed {
        private:
            int value = 3;

        public:
            void set(int v) {
                if (v >= 1 && v <= 5) {
                    value = v;
                }
            }
            int get() const {
                return value;
            }
        };

        int main() {
            Speed s;
            s.set(9);
            cout << s.get() << " ";
            s.set(5);
            s.set(0);
            cout << s.get() << endl;
            return 0;
        }`,
      expected: '3 5',
    },
    {
      id: 'm23-e03',
      kind: 'fill',
      topic: 'inkapsling',
      difficulty: 2,
      title: 'Initieringslista',
      goal: 'Skriva en konstruktor med initieringslista.',
      prompt: 'Fyll i konstruktorn så att programmet skriver `Orc 40`.',
      code: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        class Enemy {
        private:
            string name;
            int health;

        public:
            ___(string n, int hp) ___ name(n), health(___) {}
            void print() const {
                cout << name << " " << health << endl;
            }
        };

        int main() {
            Enemy e("Orc", 40);
            e.print();
            return 0;
        }`,
      answers: [['Enemy'], [':'], ['hp']],
      expectedOutput: 'Orc 40',
    },
    {
      id: 'm23-e04',
      kind: 'mcq',
      topic: 'inkapsling',
      difficulty: 2,
      title: 'Saknad standardkonstruktor',
      goal: 'Förstå när en standardkonstruktor finns.',
      prompt: 'Varför kompilerar inte `Hero h;`?',
      code: cpp`
        class Hero {
        private:
            int health;
        public:
            Hero(int hp) : health(hp) {}
        };

        Hero h;`,
      options: [
        'health måste vara public',
        'När en egen konstruktor med parametrar finns skapas ingen standardkonstruktor automatiskt',
        'Initieringslistor är inte tillåtna i klasser',
        'Objekt måste skapas med new',
      ],
      correct: [1],
      explanation: 'Antingen skapar du objektet med ett värde, `Hero h(100);`, eller så lägger du till en konstruktor utan parametrar.',
    },
    {
      id: 'm23-e05',
      kind: 'predict',
      topic: 'inkapsling',
      difficulty: 2,
      title: 'När körs konstruktorn?',
      goal: 'Se att konstruktorn körs när objektet skapas.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        class Spawn {
        public:
            Spawn(string what) {
                cout << what << " skapas" << endl;
            }
        };

        int main() {
            cout << "Start" << endl;
            Spawn a("Orc");
            Spawn b("Troll");
            cout << "Slut" << endl;
            return 0;
        }`,
      expected: 'Start\nOrc skapas\nTroll skapas\nSlut',
    },
    {
      id: 'm23-e06',
      kind: 'order',
      topic: 'inkapsling',
      difficulty: 3,
      title: 'Inkapslad skattkista',
      goal: 'Ordna en klass med private, public och konstruktor.',
      prompt: 'Sortera raderna så att programmet skriver `25`.',
      lines: [
        '#include <iostream>',
        'using namespace std;',
        'class Chest {',
        'private:',
        'int gold;',
        'public:',
        'Chest(int g) : gold(g) {}',
        'int getGold() const {',
        'return gold;',
        '}',
        '};',
        'int main() {',
        'Chest c(25);',
        'cout << c.getGold() << endl;',
        '}',
      ],
      alternatives: [[0, 1, 2, 5, 6, 7, 8, 9, 3, 4, 10, 11, 12, 13, 14]],
      expectedOutput: '25',
    },
    {
      id: 'm23-e07',
      kind: 'trace',
      topic: 'inkapsling',
      difficulty: 3,
      title: 'Följ HP-gränserna',
      goal: 'Följa en klass som håller HP mellan 0 och max.',
      prompt: 'Vilket värde har `p.getHp()` efter respektive rad?',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Player {
        private:
            int hp;
            int maxHp;

        public:
            Player(int m) : hp(m), maxHp(m) {}
            void change(int amount) {
                hp += amount;
                if (hp > maxHp) {
                    hp = maxHp;
                }
                if (hp < 0) {
                    hp = 0;
                }
            }
            int getHp() const {
                return hp;
            }
        };

        int main() {
            Player p(50);
            p.change(-20);
            p.change(40);
            p.change(-70);
            cout << p.getHp() << endl;
            return 0;
        }`,
      rows: [
        { label: 'Efter rad 27', variable: 'p.getHp()', answer: '30' },
        { label: 'Efter rad 28', variable: 'p.getHp()', answer: '50' },
        { label: 'Efter rad 29', variable: 'p.getHp()', answer: '0' },
      ],
    },
    {
      id: 'm23-e08',
      kind: 'fix',
      variant: 'logic',
      topic: 'inkapsling',
      difficulty: 3,
      title: 'Namnet som försvann',
      goal: 'Känna igen när en parameter skuggar en medlem.',
      prompt: 'Programmet ska skriva `Goblin 12`, men skriver något annat. Rätta konstruktorn.',
      code: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        class Enemy {
        private:
            string name;
            int health = 0;

        public:
            Enemy(string name, int health) {
                name = name;
                health = health;
            }
            void print() const {
                cout << name << " " << health << endl;
            }
        };

        int main() {
            Enemy e("Goblin", 12);
            e.print();
            return 0;
        }`,
      bugLines: [12, 13],
      tests: [{ expected: 'Goblin 12' }],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        class Enemy {
        private:
            string name;
            int health = 0;

        public:
            Enemy(string n, int hp) : name(n), health(hp) {}
            void print() const {
                cout << name << " " << health << endl;
            }
        };

        int main() {
            Enemy e("Goblin", 12);
            e.print();
            return 0;
        }`,
      hints: ['Vilket name menas i name = name?', 'Parametern har samma namn som medlemmen och "skuggar" den. Båda sidor är parametern.', 'Byt namn på parametrarna och använd en initieringslista: Enemy(string n, int hp) : name(n), health(hp) {}'],
      explanation: 'Inne i konstruktorn betyder name parametern, så name = name tilldelar parametern sig själv. Medlemmen rörs aldrig. En initieringslista eller this->name = name löser det.',
    },
    {
      id: 'm23-e09',
      kind: 'write',
      topic: 'inkapsling',
      also: ['klasser', 'while'],
      difficulty: 4,
      title: 'Uthållighet',
      goal: 'Skriva en inkapslad klass med konstruktor och regler.',
      prompt:
        'Skriv en klass `Stamina` med en private `current` och `max`. Konstruktorn tar max och startar med full uthållighet. `bool use(int amount)` drar av bara om det räcker. `void rest()` ger tillbaka 10, men aldrig över max. `int get() const` returnerar current.\n\nLäs först max. Läs sedan kommandon tills `x`: `u N` (använd) och `r` (vila). Skriv `Trött` när use misslyckas. Skriv till sist `Kvar: K`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        // Skriv klassen Stamina här

        int main() {

            return 0;
        }`,
      stdinHint: 't.ex. 30 u 25 u 10 r u 10 x',
      tests: [
        { stdin: '30 u 25 u 10 r u 10 x', expected: 'Trött\nKvar: 5' },
        { stdin: '20 r x', expected: 'Kvar: 20' },
        { stdin: '50 u 50 r r u 15 x', expected: 'Kvar: 5' },
      ],
      requires: [OOP.class, OOP.private, OOP.ctor, OOP.constMethod],
      solution: cpp`
        #include <iostream>
        using namespace std;

        class Stamina {
        private:
            int current;
            int max;

        public:
            Stamina(int m) : current(m), max(m) {}
            bool use(int amount) {
                if (amount > current) {
                    return false;
                }
                current -= amount;
                return true;
            }
            void rest() {
                current += 10;
                if (current > max) {
                    current = max;
                }
            }
            int get() const {
                return current;
            }
        };

        int main() {
            int m;
            cin >> m;
            Stamina s(m);
            char cmd;
            cin >> cmd;
            while (cmd != 'x') {
                if (cmd == 'u') {
                    int n;
                    cin >> n;
                    if (!s.use(n)) {
                        cout << "Trött" << endl;
                    }
                } else if (cmd == 'r') {
                    s.rest();
                }
                cin >> cmd;
            }
            cout << "Kvar: " << s.get() << endl;
            return 0;
        }`,
      hints: ['Skriv klassen först: två private ints, konstruktor, use, rest och get.', 'Konstruktorn: Stamina(int m) : current(m), max(m) {}', 'rest: lägg till 10 och sätt tillbaka till max om det blev för mycket.'],
    },
    {
      id: 'm23-e10',
      kind: 'review',
      topic: 'inkapsling',
      also: ['debugging'],
      difficulty: 4,
      title: 'Granska: butiken',
      goal: 'Granska om en klass verkligen skyddar sina regler.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Klassen Shop ser till att spelaren aldrig kan få negativt guld. buy returnerar false om guldet inte räcker."',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Shop {
        public:
            int gold;
            Shop(int g) : gold(g) {}
            bool buy(int price) {
                gold -= price;
                if (gold < 0) {
                    return false;
                }
                return true;
            }
        };

        int main() {
            Shop s(10);
            cout << s.buy(4) << " " << s.buy(8) << " " << s.gold << endl;
            return 0;
        }`,
      bugLines: [6, 9],
      statements: [
        { text: 'buy drar av priset innan den kontrollerar, så guldet kan bli negativt.', correct: true, why: 'Efter det andra köpet är gold -2 trots att köpet nekades.' },
        { text: 'gold är public, så annan kod kan ändå sätta ett negativt värde.', correct: true, why: 'Inkapslingen fungerar bara om medlemmen är private.' },
        { text: 'Konstruktorns initieringslista är fel och ska tas bort.', correct: false, why: 'Initieringslistan är rätt.' },
        { text: 'Programmet skriver ut 1 0 6.', correct: false, why: 'Det andra köpet drar av 8 innan kontrollen, så gold blir -2.' },
      ],
      tests: [{ expected: '1 0 6' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        class Shop {
        private:
            int gold;

        public:
            Shop(int g) : gold(g) {}
            bool buy(int price) {
                if (price > gold) {
                    return false;
                }
                gold -= price;
                return true;
            }
            int getGold() const {
                return gold;
            }
        };

        int main() {
            Shop s(10);
            bool a = s.buy(4);
            bool b = s.buy(8);
            cout << a << " " << b << " " << s.getGold() << endl;
            return 0;
        }`,
    },
  ],
};

export const m24: Module = {
  id: 'm24',
  level: 3,
  number: 24,
  title: 'Arv och polymorfism',
  topic: 'arv',
  summary: 'Basklasser, protected, basklassens konstruktor, virtual, override och polymorfism.',
  lessons: [
    { id: 'm24-l1', title: 'Arv', minutes: 15, body: m24a },
    { id: 'm24-l2', title: 'Polymorfism', minutes: 18, body: m24b },
  ],
  exercises: [
    {
      id: 'm24-e01',
      kind: 'mcq',
      topic: 'arv',
      difficulty: 1,
      title: 'Är en',
      goal: 'Veta när arv passar.',
      prompt: 'Vilket par passar bäst för arv (`class B : public A`)?',
      options: ['A = Hero, B = Svärd', 'A = Character, B = Hero', 'A = Inventory, B = int', 'A = Level, B = Door'],
      correct: [1],
      explanation: 'Arv betyder "är en": en Hero är en Character. En hjälte har ett svärd, men är inte ett svärd.',
    },
    {
      id: 'm24-e02',
      kind: 'predict',
      topic: 'arv',
      difficulty: 1,
      title: 'Ärvda medlemmar',
      goal: 'Se att en härledd klass får basklassens medlemmar.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Character {
        public:
            int health = 50;
            void heal() {
                health += 20;
            }
        };

        class Mage : public Character {
        public:
            int mana = 30;
        };

        int main() {
            Mage m;
            m.heal();
            m.mana -= 10;
            cout << m.health << " " << m.mana << endl;
            return 0;
        }`,
      expected: '70 20',
    },
    {
      id: 'm24-e03',
      kind: 'fill',
      topic: 'arv',
      difficulty: 2,
      title: 'Ärv och ersätt',
      goal: 'Skriva arv och override.',
      prompt: 'Fyll i så att programmet skriver `Pil!`.',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Unit {
        public:
            ___ void attack() const {
                cout << "Slag!" << endl;
            }
        };

        class Archer : ___ Unit {
        public:
            void attack() const ___ {
                cout << "Pil!" << endl;
            }
        };

        int main() {
            Archer a;
            const Unit& u = a;
            u.attack();
            return 0;
        }`,
      answers: [['virtual'], ['public'], ['override']],
      expectedOutput: 'Pil!',
    },
    {
      id: 'm24-e04',
      kind: 'predict',
      topic: 'arv',
      difficulty: 2,
      title: 'Rätt attack väljs',
      goal: 'Förstå polymorfism via en referens till basklassen.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Monster {
        public:
            virtual int damage() const {
                return 5;
            }
        };

        class Wolf : public Monster {
        public:
            int damage() const override {
                return 8;
            }
        };

        class Slime : public Monster {
        };

        int total(const Monster& a, const Monster& b) {
            return a.damage() + b.damage();
        }

        int main() {
            Wolf w;
            Slime s;
            cout << total(w, s) << " " << total(w, w) << endl;
            return 0;
        }`,
      expected: '13 16',
      explanation: 'Slime ersätter inte damage, så basklassens 5 används. Wolf ger 8.',
    },
    {
      id: 'm24-e05',
      kind: 'mcq',
      topic: 'arv',
      difficulty: 2,
      title: 'Vad gör override?',
      goal: 'Förstå varför override är bra.',
      prompt: 'Vad händer om du skriver `void atack() const override` (felstavat) i en härledd klass?',
      options: [
        'Programmet kompilerar och använder basklassens attack',
        'Kompilatorn ger ett fel, eftersom det inte finns någon virtuell atack att ersätta',
        'Funktionen döps automatiskt om till attack',
        'Programmet kraschar när det körs',
      ],
      correct: [1],
      explanation: 'override är en kontroll. Utan den hade du fått en ny funktion som aldrig anropas via basklassen – en tyst bugg.',
    },
    {
      id: 'm24-e06',
      kind: 'predict',
      topic: 'arv',
      difficulty: 3,
      title: 'Ordningen när objekt byggs',
      goal: 'Veta att basklassen byggs före den härledda klassen.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Actor {
        public:
            Actor() {
                cout << "Actor ";
            }
        };

        class Pawn : public Actor {
        public:
            Pawn() {
                cout << "Pawn ";
            }
        };

        class Hero : public Pawn {
        public:
            Hero() {
                cout << "Hero" << endl;
            }
        };

        int main() {
            Hero h;
            return 0;
        }`,
      expected: 'Actor Pawn Hero',
    },
    {
      id: 'm24-e07',
      kind: 'order',
      topic: 'arv',
      difficulty: 3,
      title: 'Basklassens konstruktor',
      goal: 'Anropa basklassens konstruktor från en härledd klass.',
      prompt: 'Sortera raderna så att programmet skriver `Troll 80 12`.',
      lines: [
        '#include <iostream>',
        '#include <string>',
        'using namespace std;',
        'class Character {',
        'protected:',
        'string name;',
        'int health;',
        'public:',
        'Character(string n, int hp) : name(n), health(hp) {}',
        '};',
        'class Monster : public Character {',
        'int damage;',
        'public:',
        'Monster(string n, int hp, int d) : Character(n, hp), damage(d) {}',
        'void print() const {',
        'cout << name << " " << health << " " << damage << endl;',
        '}',
        '};',
        'int main() {',
        'Monster m("Troll", 80, 12);',
        'm.print();',
        '}',
      ],
      alternatives: [[0, 1, 2, 3, 4, 6, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]],
      expectedOutput: 'Troll 80 12',
    },
    {
      id: 'm24-e08',
      kind: 'fix',
      variant: 'logic',
      topic: 'arv',
      difficulty: 3,
      title: 'Draken sprutar ingen eld',
      goal: 'Se vad som händer utan virtual.',
      prompt: 'Programmet ska skriva `Eld!` men skriver `Slag!`. Rätta basklassen och markera ersättningen med override.',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Monster {
        public:
            void attack() const {
                cout << "Slag!" << endl;
            }
        };

        class Dragon : public Monster {
        public:
            void attack() const {
                cout << "Eld!" << endl;
            }
        };

        void fight(const Monster& m) {
            m.attack();
        }

        int main() {
            Dragon d;
            fight(d);
            return 0;
        }`,
      bugLines: [6, 13],
      tests: [{ expected: 'Eld!' }],
      requires: [OOP.virtual, OOP.override],
      solution: cpp`
        #include <iostream>
        using namespace std;

        class Monster {
        public:
            virtual void attack() const {
                cout << "Slag!" << endl;
            }
        };

        class Dragon : public Monster {
        public:
            void attack() const override {
                cout << "Eld!" << endl;
            }
        };

        void fight(const Monster& m) {
            m.attack();
        }

        int main() {
            Dragon d;
            fight(d);
            return 0;
        }`,
      hints: ['fight tar en Monster-referens. Vilken attack väljs då?', 'Utan virtual väljs funktionen efter referensens typ.', 'Skriv virtual före void i Monster och override efter const i Dragon.'],
    },
    {
      id: 'm24-e09',
      kind: 'write',
      topic: 'arv',
      also: ['klasser', 'funktioner'],
      difficulty: 4,
      title: 'Klasser för enheter',
      goal: 'Skriva en basklass med virtual och två härledda klasser.',
      prompt:
        'Skriv en basklass `Unit` med `virtual int damage() const` som returnerar 2 och `virtual string name() const` som returnerar `Enhet`. Skriv `Warrior` (skada 7, namn `Krigare`) och `Archer` (skada 4, namn `Bågskytt`) som ärver från Unit och använder override.\n\nSkriv en funktion `void report(const Unit& u)` som skriver `NAMN: SKADA`.\n\nLäs tecken tills `x`: `w` = krigare, `a` = bågskytt, annat = vanlig enhet. Anropa report för varje. Skriv till sist `Total: T`.',
      starter: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        // Skriv klasserna och report här

        int main() {

            return 0;
        }`,
      stdinHint: 't.ex. w a u x',
      tests: [
        { stdin: 'w a u x', expected: 'Krigare: 7\nBågskytt: 4\nEnhet: 2\nTotal: 13' },
        { stdin: 'x', expected: 'Total: 0' },
        { stdin: 'a a x', expected: 'Bågskytt: 4\nBågskytt: 4\nTotal: 8' },
      ],
      requires: [OOP.inherit, OOP.virtual, OOP.override, REQ.func('report')],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        class Unit {
        public:
            virtual ~Unit() = default;
            virtual int damage() const {
                return 2;
            }
            virtual string name() const {
                return "Enhet";
            }
        };

        class Warrior : public Unit {
        public:
            int damage() const override {
                return 7;
            }
            string name() const override {
                return "Krigare";
            }
        };

        class Archer : public Unit {
        public:
            int damage() const override {
                return 4;
            }
            string name() const override {
                return "Bågskytt";
            }
        };

        void report(const Unit& u) {
            cout << u.name() << ": " << u.damage() << endl;
        }

        int main() {
            int total = 0;
            char c;
            cin >> c;
            while (c != 'x') {
                if (c == 'w') {
                    Warrior w;
                    report(w);
                    total += w.damage();
                } else if (c == 'a') {
                    Archer a;
                    report(a);
                    total += a.damage();
                } else {
                    Unit u;
                    report(u);
                    total += u.damage();
                }
                cin >> c;
            }
            cout << "Total: " << total << endl;
            return 0;
        }`,
      hints: ['Skriv basklassen först, med två virtuella funktioner.', 'Warrior: class Warrior : public Unit { public: int damage() const override { return 7; } ... };', 'I main: skapa rätt objekt i varje gren och skicka det till report.'],
    },
    {
      id: 'm24-e10',
      kind: 'review',
      topic: 'arv',
      also: ['debugging'],
      difficulty: 4,
      title: 'Granska: bossen',
      goal: 'Hitta en funktion som ser ut att ersätta men inte gör det.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Bossen gör dubbel skada jämfört med ett vanligt monster. fight skriver ut skadan för båda: 10 och 20."',
      code: cpp`
        #include <iostream>
        using namespace std;

        class Monster {
        public:
            virtual int damage() const {
                return 10;
            }
        };

        class Boss : public Monster {
        public:
            int damage() {
                return 20;
            }
        };

        void fight(const Monster& m) {
            cout << m.damage() << endl;
        }

        int main() {
            Monster m;
            Boss b;
            fight(m);
            fight(b);
            return 0;
        }`,
      bugLines: [13],
      statements: [
        { text: 'Boss::damage saknar const, så den ersätter inte basklassens funktion.', correct: true, why: 'Signaturen måste vara exakt likadan, inklusive const.' },
        { text: 'Med override hade kompilatorn upptäckt felet.', correct: true, why: 'override kräver att det finns en virtuell funktion med samma signatur att ersätta.' },
        { text: 'Programmet skriver 10 och 20.', correct: false, why: 'Det skriver 10 och 10, eftersom basklassens version används för bossen.' },
        { text: 'virtual måste stå även i Boss för att det ska fungera.', correct: false, why: 'Det räcker i basklassen. I den härledda klassen skriver man override.' },
      ],
      tests: [{ expected: '10\n20' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        class Monster {
        public:
            virtual int damage() const {
                return 10;
            }
        };

        class Boss : public Monster {
        public:
            int damage() const override {
                return 20;
            }
        };

        void fight(const Monster& m) {
            cout << m.damage() << endl;
        }

        int main() {
            Monster m;
            Boss b;
            fight(m);
            fight(b);
            return 0;
        }`,
    },
  ],
};
