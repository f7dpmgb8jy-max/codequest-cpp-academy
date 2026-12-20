import type { Module } from '../types';
import { cpp, REQ } from '../helpers';
import m17a from '../lessons/m17-1.md?raw';
import m18a from '../lessons/m18-1.md?raw';
import m19a from '../lessons/m19-1.md?raw';
import m20a from '../lessons/m20-1.md?raw';
import m21a from '../lessons/m21-1.md?raw';

export const m17: Module = {
  id: 'm17',
  level: 2,
  number: 17,
  title: 'Vectors',
  topic: 'vectors',
  summary: 'std::vector, push_back, size, empty, iterering, borttagning och inventarier.',
  lessons: [{ id: 'm17-l1', title: 'Vectors', minutes: 15, body: m17a }],
  exercises: [
    {
      id: 'm17-e01',
      kind: 'mcq',
      topic: 'vectors',
      difficulty: 1,
      title: 'Array eller vector?',
      goal: 'Veta när vector passar bättre än array.',
      prompt: 'Varför passar vector bättre än en array för ett inventarie där föremål läggs till och tas bort?',
      options: ['vector är alltid snabbare', 'vector kan ändra storlek medan programmet körs', 'vector kan bara innehålla strings', 'arrays kan inte användas i loopar'],
      correct: [1],
    },
    {
      id: 'm17-e02',
      kind: 'predict',
      topic: 'vectors',
      difficulty: 1,
      title: 'push_back och size',
      goal: 'Följa hur en vector växer.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        vector<string> bag;
        cout << bag.size() << " " << bag.empty() << endl;
        bag.push_back("Svärd");
        bag.push_back("Dryck");
        cout << bag.size() << " " << bag[1] << endl;`,
      expected: '0 1\n2 Dryck',
    },
    {
      id: 'm17-e03',
      kind: 'predict',
      topic: 'vectors',
      also: ['for'],
      difficulty: 2,
      title: 'Range-based for',
      goal: 'Gå igenom en vector med range-based for.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        vector<int> loot = {12, 5, 30};
        int total = 0;
        for (int g : loot) {
            total += g;
        }
        loot.push_back(total);
        cout << loot.size() << " " << loot[3] << endl;`,
      expected: '4 47',
    },
    {
      id: 'm17-e04',
      kind: 'predict',
      topic: 'vectors',
      difficulty: 3,
      title: 'Ta bort element',
      goal: 'Förstå hur erase flyttar elementen.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        vector<int> v = {10, 20, 30, 40};
        v.erase(v.begin() + 1);
        cout << v.size() << ": ";
        for (int x : v) {
            cout << x << " ";
        }
        cout << endl;`,
      expected: '3: 10 30 40',
    },
    {
      id: 'm17-e05',
      kind: 'fill',
      topic: 'vectors',
      difficulty: 1,
      title: 'Fyll inventariet',
      goal: 'Använda push_back och size.',
      prompt: 'Fyll i så att programmet skriver `2`.',
      code: cpp`
        vector<string> items;
        items.___("Karta");
        items.___("Fackla");
        cout << items.___() << endl;`,
      answers: [['push_back'], ['push_back'], ['size']],
      expectedOutput: '2',
    },
    {
      id: 'm17-e06',
      kind: 'write',
      topic: 'vectors',
      also: ['while'],
      difficulty: 2,
      title: 'Samla byte',
      goal: 'Läsa in ett okänt antal värden till en vector.',
      prompt: 'Läs in guldbelopp tills 0 kommer. Spara dem i en vector. Skriv `Antal: N`, `Summa: S` och `Största: M` (eller `Inget byte` om listan är tom).',
      starter: cpp`
        #include <iostream>
        #include <vector>
        using namespace std;

        int main() {
            vector<int> loot;

            return 0;
        }`,
      stdinHint: 't.ex. 5 20 7 0',
      tests: [
        { stdin: '5 20 7 0', expected: 'Antal: 3\nSumma: 32\nStörsta: 20' },
        { stdin: '0', expected: 'Inget byte' },
        { stdin: '9 0', expected: 'Antal: 1\nSumma: 9\nStörsta: 9' },
      ],
      requires: [REQ.vector, REQ.pushBack],
      solution: cpp`
        #include <iostream>
        #include <vector>
        using namespace std;

        int main() {
            vector<int> loot;
            int g;
            cin >> g;
            while (g != 0) {
                loot.push_back(g);
                cin >> g;
            }
            if (loot.empty()) {
                cout << "Inget byte" << endl;
                return 0;
            }
            int sum = 0;
            int best = loot[0];
            for (int x : loot) {
                sum += x;
                if (x > best) {
                    best = x;
                }
            }
            cout << "Antal: " << loot.size() << endl;
            cout << "Summa: " << sum << endl;
            cout << "Största: " << best << endl;
            return 0;
        }`,
      hints: ['while-loop som läser tills 0.', 'Kontrollera empty() innan du läser loot[0].', 'Starta best med första elementet.'],
    },
    {
      id: 'm17-e07',
      kind: 'write',
      topic: 'vectors',
      also: ['while', 'strings'],
      difficulty: 3,
      title: 'Inventariesystem',
      goal: 'Bygga ett inventarie med lägg till, visa och ta bort.',
      prompt:
        'Kommandon i en loop: `l namn` lägger till ett föremål (ett ord), `v` visar alla som `1. namn` osv. (eller `Tomt`), `t nummer` tar bort föremålet med det numret (1-baserat; ogiltigt nummer ger `Finns inte`), `q` avslutar.',
      starter: cpp`
        #include <iostream>
        #include <string>
        #include <vector>
        using namespace std;

        int main() {
            vector<string> inventory;
            char cmd;

            return 0;
        }`,
      stdinHint: 't.ex. l Svärd l Dryck v t 1 v q',
      tests: [
        { stdin: 'l Svärd l Dryck v t 1 v q', expected: '1. Svärd\n2. Dryck\n1. Dryck' },
        { stdin: 'v l Karta t 5 v q', expected: 'Tomt\nFinns inte\n1. Karta' },
      ],
      requires: [REQ.vector, REQ.pushBack, { pattern: '\\.erase\\s*\\(', label: 'Använder erase' }],
      solution: cpp`
        #include <iostream>
        #include <string>
        #include <vector>
        using namespace std;

        int main() {
            vector<string> inventory;
            char cmd;
            while (cin >> cmd && cmd != 'q') {
                if (cmd == 'l') {
                    string item;
                    cin >> item;
                    inventory.push_back(item);
                } else if (cmd == 'v') {
                    if (inventory.empty()) {
                        cout << "Tomt" << endl;
                    }
                    for (int i = 0; i < (int)inventory.size(); i++) {
                        cout << i + 1 << ". " << inventory[i] << endl;
                    }
                } else if (cmd == 't') {
                    int n;
                    cin >> n;
                    if (n >= 1 && n <= (int)inventory.size()) {
                        inventory.erase(inventory.begin() + (n - 1));
                    } else {
                        cout << "Finns inte" << endl;
                    }
                }
            }
            return 0;
        }`,
      hints: [
        'while (cin >> cmd && cmd != \'q\') läser kommandon tills q eller slut på inmatning.',
        'För l och t läser du ett extra värde efter kommandot.',
        'Numret är 1-baserat: index = n - 1.',
        'Kontrollera 1 <= n <= size innan erase.',
      ],
    },
    {
      id: 'm17-e08',
      kind: 'fix',
      variant: 'logic',
      topic: 'vectors',
      difficulty: 4,
      title: 'Borttagning hoppar över',
      goal: 'Ta bort flera element utan att hoppa över något.',
      prompt: 'Alla besegrade fiender (HP 0) ska tas bort. Med listan `0 0 5 0 7` blir det kvar fel. Rätta loopen. Utskriften ska vara `5 7`.',
      code: cpp`
        #include <iostream>
        #include <vector>
        using namespace std;

        int main() {
            vector<int> hp = {0, 0, 5, 0, 7};
            for (int i = 0; i < (int)hp.size(); i++) {
                if (hp[i] == 0) {
                    hp.erase(hp.begin() + i);
                }
            }
            for (int x : hp) {
                cout << x << " ";
            }
            cout << endl;
            return 0;
        }`,
      bugLines: [7],
      tests: [{ expected: '5 7' }],
      solution: cpp`
        #include <iostream>
        #include <vector>
        using namespace std;

        int main() {
            vector<int> hp = {0, 0, 5, 0, 7};
            for (int i = (int)hp.size() - 1; i >= 0; i--) {
                if (hp[i] == 0) {
                    hp.erase(hp.begin() + i);
                }
            }
            for (int x : hp) {
                cout << x << " ";
            }
            cout << endl;
            return 0;
        }`,
      hints: ['Vad händer med nästa element när ett tas bort?', 'Två lösningar: loopa baklänges, eller öka i bara när inget togs bort.', 'for (int i = (int)hp.size() - 1; i >= 0; i--)'],
    },
    {
      id: 'm17-e09',
      kind: 'review',
      topic: 'vectors',
      also: ['debugging'],
      difficulty: 4,
      title: 'Granska: tom lista',
      goal: 'Hitta fel som bara uppstår med tomma listor.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Funktionen skriver ut det sista föremålet i inventariet, eller Tomt om inventariet är tomt."',
      code: cpp`
        #include <iostream>
        #include <string>
        #include <vector>
        using namespace std;

        void printLast(vector<string> items) {
            cout << items[items.size() - 1] << endl;
            if (items.empty()) {
                cout << "Tomt" << endl;
            }
        }

        int main() {
            vector<string> a = {"Svärd", "Sköld"};
            vector<string> b;
            printLast(a);
            printLast(b);
            return 0;
        }`,
      bugLines: [7, 8],
      statements: [
        { text: 'För en tom vector läser rad 7 utanför listan innan kontrollen görs.', correct: true, why: 'Kontrollen måste komma före åtkomsten.' },
        { text: 'items.size() - 1 blir ett mycket stort tal när listan är tom.', correct: true, why: 'size() är osignerad, så 0 - 1 blir det största möjliga värdet.' },
        { text: 'Parametern kopierar hela vectorn; const vector<string>& vore bättre.', correct: true, why: 'Funktionen läser bara, så en const-referens undviker en onödig kopia.' },
        { text: 'items.back() fungerar även på en tom vector.', correct: false, why: 'back() på en tom vector är också odefinierat beteende.' },
      ],
      tests: [{ expected: 'Sköld\nTomt' }],
      solution: cpp`
        #include <iostream>
        #include <string>
        #include <vector>
        using namespace std;

        void printLast(const vector<string>& items) {
            if (items.empty()) {
                cout << "Tomt" << endl;
                return;
            }
            cout << items[items.size() - 1] << endl;
        }

        int main() {
            vector<string> a = {"Svärd", "Sköld"};
            vector<string> b;
            printLast(a);
            printLast(b);
            return 0;
        }`,
    },
  ],
};

export const m18: Module = {
  id: 'm18',
  level: 2,
  number: 18,
  title: 'Strings',
  topic: 'strings',
  summary: 'length, jämförelse, sammanslagning, getline, cin kontra getline och dialogsystem.',
  lessons: [{ id: 'm18-l1', title: 'Strings', minutes: 14, body: m18a }],
  exercises: [
    {
      id: 'm18-e01',
      kind: 'predict',
      topic: 'strings',
      difficulty: 1,
      title: 'Längd och tecken',
      goal: 'Använda length och index i en string.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        string name = "Draken";
        cout << name.length() << " " << name[0] << name[5] << endl;`,
      expected: '6 Dn',
    },
    {
      id: 'm18-e02',
      kind: 'predict',
      topic: 'strings',
      difficulty: 2,
      title: 'Sammanslagning',
      goal: 'Bygga strängar med + och +=.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        string title = "Sir";
        string name = "Arin";
        string full = title + " " + name;
        full += " av Norr";
        cout << full << " (" << full.size() << ")" << endl;`,
      expected: 'Sir Arin av Norr (16)',
    },
    {
      id: 'm18-e03',
      kind: 'mcq',
      topic: 'strings',
      difficulty: 2,
      title: 'cin eller getline',
      goal: 'Välja rätt inläsning för text med mellanslag.',
      prompt: 'Spelaren ska skriva sitt fullständiga namn, t.ex. "Mira Stål". Vad ska användas?',
      options: ['cin >> name;', 'getline(cin, name);', 'cin << name;', 'name = cin;'],
      correct: [1],
    },
    {
      id: 'm18-e04',
      kind: 'fix',
      variant: 'logic',
      topic: 'strings',
      difficulty: 3,
      title: 'Namnet blir tomt',
      goal: 'Hantera radbrytningen mellan cin och getline.',
      prompt: 'Inmatningen är två rader: `25` och `Mira Stål`. Programmet skriver ` är 25 år.` utan namn. Rätta det.',
      code: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            int age;
            string name;
            cin >> age;
            getline(cin, name);
            cout << name << " är " << age << " år." << endl;
            return 0;
        }`,
      bugLines: [9],
      stdinHint: 'två rader: ålder och namn',
      tests: [
        { stdin: '25\nMira Stål\n', expected: 'Mira Stål är 25 år.' },
        { stdin: '7\nBo\n', expected: 'Bo är 7 år.' },
      ],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            int age;
            string name;
            cin >> age;
            cin.ignore();
            getline(cin, name);
            cout << name << " är " << age << " år." << endl;
            return 0;
        }`,
      hints: ['cin >> age lämnar radbrytningen kvar.', 'getline läser då en tom rad.', 'Lägg cin.ignore(); före getline.'],
    },
    {
      id: 'm18-e05',
      kind: 'write',
      topic: 'strings',
      difficulty: 2,
      title: 'Lösenord till porten',
      goal: 'Jämföra strängar.',
      prompt: 'Läs in ett lösenord (ett ord). Om det är `drakblod` skriv `Porten öppnas`, annars `Fel lösenord (X tecken)` där X är längden på det inmatade.',
      starter: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {

            return 0;
        }`,
      stdinHint: 't.ex. drakblod',
      tests: [
        { stdin: 'drakblod', expected: 'Porten öppnas' },
        { stdin: 'Drakblod', expected: 'Fel lösenord (8 tecken)' },
        { stdin: 'abc', expected: 'Fel lösenord (3 tecken)' },
      ],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            string password;
            cin >> password;
            if (password == "drakblod") {
                cout << "Porten öppnas" << endl;
            } else {
                cout << "Fel lösenord (" << password.length() << " tecken)" << endl;
            }
            return 0;
        }`,
      hints: ['Strängar jämförs med ==.', 'Längden fås med .length().'],
    },
    {
      id: 'm18-e06',
      kind: 'write',
      topic: 'strings',
      also: ['for'],
      difficulty: 3,
      title: 'Runor',
      goal: 'Gå igenom tecknen i en string.',
      prompt: 'Läs in en hel rad med getline. Räkna hur många tecken som är `#` (runor) och skriv `Runor: X`. Skriv sedan raden baklänges.',
      starter: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            string line;

            return 0;
        }`,
      stdinHint: 't.ex. ab# c#d',
      tests: [
        { stdin: 'ab# c#d\n', expected: 'Runor: 2\nd#c #ba' },
        { stdin: 'hej\n', expected: 'Runor: 0\njeh' },
      ],
      requires: [REQ.getline],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            string line;
            getline(cin, line);
            int runes = 0;
            for (char c : line) {
                if (c == '#') {
                    runes++;
                }
            }
            cout << "Runor: " << runes << endl;
            for (int i = (int)line.length() - 1; i >= 0; i--) {
                cout << line[i];
            }
            cout << endl;
            return 0;
        }`,
      hints: ['for (char c : line) går igenom varje tecken.', "Jämför med '#' (enkla citattecken).", 'Baklänges: for (int i = length - 1; i >= 0; i--)'],
    },
    {
      id: 'm18-e07',
      kind: 'write',
      topic: 'strings',
      also: ['while'],
      difficulty: 3,
      title: 'Dialogsystem',
      goal: 'Bygga en enkel dialog med strängar.',
      prompt:
        'NPC:n frågar efter spelarens namn (läs hela raden). Sedan läses svar (ett ord per rad) tills `hejdå`. Svaret `uppdrag` ger `NAMN, besegra trollet!`, `butik` ger `Butiken ligger i norr.` och allt annat `Jag förstår inte.`. Sist: `Lycka till, NAMN!`.',
      starter: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            string name;

            return 0;
        }`,
      stdinHint: 'namn på första raden, sedan ord',
      tests: [
        { stdin: 'Mira Stål\nuppdrag\nbutik\nhmm\nhejdå\n', expected: 'Mira Stål, besegra trollet!\nButiken ligger i norr.\nJag förstår inte.\nLycka till, Mira Stål!' },
        { stdin: 'Bo\nhejdå\n', expected: 'Lycka till, Bo!' },
      ],
      requires: [REQ.getline],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            string name;
            getline(cin, name);
            string answer;
            while (cin >> answer && answer != "hejdå") {
                if (answer == "uppdrag") {
                    cout << name << ", besegra trollet!" << endl;
                } else if (answer == "butik") {
                    cout << "Butiken ligger i norr." << endl;
                } else {
                    cout << "Jag förstår inte." << endl;
                }
            }
            cout << "Lycka till, " << name << "!" << endl;
            return 0;
        }`,
      hints: ['Namnet kan ha mellanslag → getline.', 'Svaren är ett ord → cin >> answer.', 'while (cin >> answer && answer != "hejdå")'],
    },
    {
      id: 'm18-e08',
      kind: 'mcq',
      topic: 'strings',
      difficulty: 2,
      title: 'Strängfel',
      goal: 'Känna igen fel med strängliteraler.',
      prompt: 'Vilka rader ger kompileringsfel? Välj alla som stämmer.',
      options: ['string s = "Hej " + "där";', 'string a = "Hej "; string s = a + "där";', "string s = 'Hej';", 'string s = to_string(5) + " guld";'],
      correct: [0, 2],
      explanation: 'Två strängliteraler kan inte adderas, och enkla citattecken är för ett tecken.',
    },
  ],
};

export const m19: Module = {
  id: 'm19',
  level: 2,
  number: 19,
  title: 'Structs',
  topic: 'structs',
  summary: 'Player, Enemy och Weapon som structs, vectors med structs och funktioner som tar structs.',
  lessons: [{ id: 'm19-l1', title: 'Structs', minutes: 15, body: m19a }],
  exercises: [
    {
      id: 'm19-e01',
      kind: 'mcq',
      topic: 'structs',
      difficulty: 1,
      title: 'Vad är en struct?',
      goal: 'Förstå syftet med struct.',
      prompt: 'Vad är huvudsyftet med en struct?',
      options: ['Att göra programmet snabbare', 'Att samla relaterade variabler till en egen datatyp', 'Att ersätta funktioner', 'Att skapa loopar'],
      correct: [1],
    },
    {
      id: 'm19-e02',
      kind: 'predict',
      topic: 'structs',
      difficulty: 2,
      title: 'Medlemmar',
      goal: 'Läsa och ändra medlemmar med punkt.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        struct Enemy {
            string name;
            int hp;
            int damage;
        };

        int main() {
            Enemy e = {"Orc", 40, 7};
            Enemy f = e;
            f.name = "Orc-hövding";
            f.hp += 30;
            cout << e.name << " " << e.hp << endl;
            cout << f.name << " " << f.hp << endl;
            return 0;
        }`,
      expected: 'Orc 40\nOrc-hövding 70',
      explanation: 'Enemy f = e; gör en kopia. Ändringar i f påverkar inte e.',
    },
    {
      id: 'm19-e03',
      kind: 'fix',
      variant: 'syntax',
      topic: 'structs',
      difficulty: 1,
      title: 'Semikolon efter struct',
      goal: 'Komma ihåg semikolonet efter en struct-definition.',
      prompt: 'Rätta programmet så att det skriver `Svärd 8`.',
      code: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        struct Weapon {
            string name;
            int damage;
        }

        int main() {
            Weapon w;
            w.name = "Svärd";
            w.damage = 8;
            cout << w.name << " " << w.damage << endl;
            return 0;
        }`,
      bugLines: [8],
      tests: [{ expected: 'Svärd 8' }],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        struct Weapon {
            string name;
            int damage;
        };

        int main() {
            Weapon w;
            w.name = "Svärd";
            w.damage = 8;
            cout << w.name << " " << w.damage << endl;
            return 0;
        }`,
      hints: ['En struct-definition avslutas med }; '],
    },
    {
      id: 'm19-e04',
      kind: 'write',
      topic: 'structs',
      difficulty: 2,
      title: 'Player-struct',
      goal: 'Definiera och använda en struct.',
      prompt:
        'Definiera `struct Player` med `name` (string), `health` (int) och `gold` (int). Läs in namn, hälsa och guld till en Player och skriv `NAMN: H HP, G guld`.',
      starter: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        // definiera Player här

        int main() {

            return 0;
        }`,
      stdinHint: 'namn hälsa guld',
      tests: [
        { stdin: 'Arin 100 25', expected: 'Arin: 100 HP, 25 guld' },
        { stdin: 'Mira 45 0', expected: 'Mira: 45 HP, 0 guld' },
      ],
      requires: [REQ.struct, { pattern: '\\bPlayer\\s+\\w+', label: 'Skapar en variabel av typen Player' }],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        struct Player {
            string name;
            int health;
            int gold;
        };

        int main() {
            Player p;
            cin >> p.name >> p.health >> p.gold;
            cout << p.name << ": " << p.health << " HP, " << p.gold << " guld" << endl;
            return 0;
        }`,
      hints: ['struct Player { string name; int health; int gold; };', 'cin >> p.name >> p.health >> p.gold;'],
    },
    {
      id: 'm19-e05',
      kind: 'write',
      topic: 'structs',
      also: ['funktioner'],
      difficulty: 3,
      title: 'Funktioner med structs',
      goal: 'Skicka en struct som referens till funktioner.',
      prompt:
        'Givet `struct Player { string name; int health; int maxHealth; };` – skriv `void takeDamage(Player& p, int amount)` (hälsan går inte under 0) och `void heal(Player& p, int amount)` (inte över maxHealth). main läser in kommandon: `s X` skada, `l X` läk, `q` avsluta. Skriv `NAMN: H/MAX` efter varje kommando. Spelaren heter Arin och har 100/100.',
      starter: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        struct Player {
            string name;
            int health;
            int maxHealth;
        };

        int main() {
            Player hero = {"Arin", 100, 100};

            return 0;
        }`,
      stdinHint: 't.ex. s 30 l 50 s 200 q',
      tests: [{ stdin: 's 30 l 50 s 200 q', expected: 'Arin: 70/100\nArin: 100/100\nArin: 0/100' }],
      requires: [REQ.func('takeDamage'), REQ.func('heal'), { pattern: 'Player\\s*&', label: 'Tar Player som referens' }],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        struct Player {
            string name;
            int health;
            int maxHealth;
        };

        void takeDamage(Player& p, int amount) {
            p.health -= amount;
            if (p.health < 0) {
                p.health = 0;
            }
        }

        void heal(Player& p, int amount) {
            p.health += amount;
            if (p.health > p.maxHealth) {
                p.health = p.maxHealth;
            }
        }

        int main() {
            Player hero = {"Arin", 100, 100};
            char cmd;
            while (cin >> cmd && cmd != 'q') {
                int amount;
                cin >> amount;
                if (cmd == 's') {
                    takeDamage(hero, amount);
                } else if (cmd == 'l') {
                    heal(hero, amount);
                }
                cout << hero.name << ": " << hero.health << "/" << hero.maxHealth << endl;
            }
            return 0;
        }`,
      hints: ['Player& p betyder att funktionen ändrar originalet.', 'Klampa efter ändringen med if.', 'I main: läs kommando och belopp, anropa rätt funktion, skriv ut.'],
    },
    {
      id: 'm19-e06',
      kind: 'write',
      topic: 'structs',
      also: ['vectors', 'for'],
      difficulty: 3,
      title: 'Vapenbutik med structs',
      goal: 'Använda en vector med structs.',
      prompt:
        'Skapa `struct Weapon { string name; int damage; int price; };` och en vector med Dolk (4, 10), Svärd (8, 30), Yxa (11, 45). Läs in spelarens guld. Skriv ut varje vapen som `NAMN (skada D): P guld` följt av ` - råd` eller ` - för dyr`. Sist: `Bästa köp: NAMN` (högst skada som spelaren har råd med) eller `Inget köp möjligt`.',
      starter: cpp`
        #include <iostream>
        #include <string>
        #include <vector>
        using namespace std;

        int main() {

            return 0;
        }`,
      stdinHint: 'guld, t.ex. 35',
      tests: [
        { stdin: '35', expected: 'Dolk (skada 4): 10 guld - råd\nSvärd (skada 8): 30 guld - råd\nYxa (skada 11): 45 guld - för dyr\nBästa köp: Svärd' },
        { stdin: '5', expected: 'Dolk (skada 4): 10 guld - för dyr\nSvärd (skada 8): 30 guld - för dyr\nYxa (skada 11): 45 guld - för dyr\nInget köp möjligt' },
        { stdin: '45', expected: 'Dolk (skada 4): 10 guld - råd\nSvärd (skada 8): 30 guld - råd\nYxa (skada 11): 45 guld - råd\nBästa köp: Yxa' },
      ],
      requires: [REQ.struct, REQ.vector],
      solution: cpp`
        #include <iostream>
        #include <string>
        #include <vector>
        using namespace std;

        struct Weapon {
            string name;
            int damage;
            int price;
        };

        int main() {
            vector<Weapon> shop = {{"Dolk", 4, 10}, {"Svärd", 8, 30}, {"Yxa", 11, 45}};
            int gold;
            cin >> gold;
            int best = -1;
            for (int i = 0; i < (int)shop.size(); i++) {
                const Weapon& w = shop[i];
                cout << w.name << " (skada " << w.damage << "): " << w.price << " guld";
                if (gold >= w.price) {
                    cout << " - råd" << endl;
                    if (best == -1 || w.damage > shop[best].damage) {
                        best = i;
                    }
                } else {
                    cout << " - för dyr" << endl;
                }
            }
            if (best == -1) {
                cout << "Inget köp möjligt" << endl;
            } else {
                cout << "Bästa köp: " << shop[best].name << endl;
            }
            return 0;
        }`,
      hints: ['vector<Weapon> shop = {{"Dolk", 4, 10}, ...};', 'Spara index för bästa vapnet, börja med -1 (inget).', 'Uppdatera bara bästa när spelaren har råd.'],
    },
    {
      id: 'm19-e07',
      kind: 'fix',
      variant: 'logic',
      topic: 'structs',
      also: ['funktioner'],
      difficulty: 3,
      title: 'Fienden tar ingen skada',
      goal: 'Upptäcka att en struct skickats som kopia.',
      prompt: 'Fienden ska ta 15 skada två gånger och skriva `Troll: 50`. Det skriver `Troll: 80`. Rätta det.',
      code: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        struct Enemy {
            string name;
            int hp;
        };

        void hit(Enemy e, int dmg) {
            e.hp -= dmg;
        }

        int main() {
            Enemy troll = {"Troll", 80};
            hit(troll, 15);
            hit(troll, 15);
            cout << troll.name << ": " << troll.hp << endl;
            return 0;
        }`,
      bugLines: [10],
      tests: [{ expected: 'Troll: 50' }],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        struct Enemy {
            string name;
            int hp;
        };

        void hit(Enemy& e, int dmg) {
            e.hp -= dmg;
        }

        int main() {
            Enemy troll = {"Troll", 80};
            hit(troll, 15);
            hit(troll, 15);
            cout << troll.name << ": " << troll.hp << endl;
            return 0;
        }`,
      hints: ['Funktionen får en kopia av troll.', 'Lägg till & efter Enemy.'],
    },
    {
      id: 'm19-e08',
      kind: 'explain',
      topic: 'structs',
      difficulty: 3,
      title: 'const-referens',
      goal: 'Förstå varför const Player& används.',
      prompt: 'Förklara skillnaden mellan de tre parametrarna och när du skulle använda respektive.',
      code: cpp`
        void a(Player p);
        void b(Player& p);
        void c(const Player& p);`,
      modelAnswer:
        'a tar en kopia: funktionen kan ändra p men originalet påverkas inte, och hela structen kopieras (kostar mer för stora structs). b tar en referens: funktionen arbetar direkt med originalet och ändringar syns hos anroparen – används när funktionen ska ändra, t.ex. takeDamage. c tar en const-referens: ingen kopia görs, men funktionen får inte ändra – används för funktioner som bara läser, t.ex. printStatus. I Unreal-kod ser man ofta const FString& och liknande av samma anledning.',
      checklist: ['a = kopia, ändrar inte originalet', 'b = referens, ändrar originalet', 'c = ingen kopia och ingen ändring', 'Exempel på när respektive används'],
    },
  ],
};

export const m20: Module = {
  id: 'm20',
  level: 2,
  number: 20,
  title: 'Debugging och kodgranskning',
  topic: 'debugging',
  focus: true,
  summary: 'Syntax-, runtime- och logiska fel, felmeddelanden, spårning, gränsfall och granskning av AI-kod.',
  lessons: [{ id: 'm20-l1', title: 'Debugging och kodgranskning', minutes: 16, body: m20a }],
  exercises: [
    {
      id: 'm20-e01',
      kind: 'mcq',
      topic: 'debugging',
      difficulty: 1,
      title: 'Vilken sorts fel?',
      goal: 'Klassificera fel.',
      prompt: 'Programmet kompilerar och körs, men spelaren kan köpa saker trots för lite guld. Vilken sorts fel är det?',
      options: ['Syntaxfel', 'Kompileringsfel', 'Logiskt fel', 'Runtime error'],
      correct: [2],
    },
    {
      id: 'm20-e02',
      kind: 'mcq',
      topic: 'debugging',
      difficulty: 2,
      title: 'Läsa felmeddelandet',
      goal: 'Tolka ett GCC-felmeddelande.',
      prompt: "Kompilatorn säger: `main.cpp:12:5: error: 'enemyHp' was not declared in this scope`. Vilka är troliga orsaker? Välj alla som stämmer.",
      options: ['Stavfel, t.ex. enemyHP', 'Variabeln deklareras inuti ett annat { }-block', 'Ett saknat semikolon på rad 30', 'Variabeln deklareras först längre ned'],
      correct: [0, 1, 3],
    },
    {
      id: 'm20-e03',
      kind: 'fix',
      variant: 'syntax',
      topic: 'debugging',
      difficulty: 2,
      title: 'Fyra syntaxfel',
      goal: 'Rätta flera syntaxfel med hjälp av kompilatorns meddelanden.',
      prompt: 'Programmet ska skriva `Guld: 60`. Det innehåller fyra syntaxfel. Kör, läs felmeddelandena och rätta ett i taget.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int gold = 50
            int bonus = 10;
            if (gold > 20 {
                gold += bonus;
            }
            cout << "Guld: " << Gold << endl;
            return 0;
        `,
      bugLines: [5, 7, 10, 11],
      tests: [{ expected: 'Guld: 60' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int gold = 50;
            int bonus = 10;
            if (gold > 20) {
                gold += bonus;
            }
            cout << "Guld: " << gold << endl;
            return 0;
        }`,
      hints: ['Börja med det första felmeddelandet.', 'Rad 5 och rad 7 saknar var sitt tecken.', 'C++ skiljer på Gold och gold.', 'Räkna klammerparenteserna i slutet.'],
    },
    {
      id: 'm20-e04',
      kind: 'fix',
      variant: 'logic',
      topic: 'debugging',
      also: ['while'],
      difficulty: 3,
      title: 'Spåra felet',
      goal: 'Hitta ett logiskt fel genom att spåra variabelvärden.',
      prompt: 'Programmet ska räkna ut medelskadan av inmatade träffar (avslutas med 0). För `10 20 30 0` ska det bli `Medel: 20`. Det blir `Medel: 15`. Lägg gärna in debug-utskrifter för att hitta felet.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hit;
            int total = 0;
            int count = 0;
            cin >> hit;
            while (hit != 0) {
                total += hit;
                count++;
                cin >> hit;
            }
            count++;
            cout << "Medel: " << total / count << endl;
            return 0;
        }`,
      bugLines: [14],
      stdinHint: 't.ex. 10 20 30 0',
      tests: [
        { stdin: '10 20 30 0', expected: 'Medel: 20' },
        { stdin: '7 0', expected: 'Medel: 7' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hit;
            int total = 0;
            int count = 0;
            cin >> hit;
            while (hit != 0) {
                total += hit;
                count++;
                cin >> hit;
            }
            cout << "Medel: " << total / count << endl;
            return 0;
        }`,
      hints: ['Skriv ut total och count precis före beräkningen.', 'count blir ett för stort.', 'Ta bort count++ efter loopen.'],
    },
    {
      id: 'm20-e05',
      kind: 'fix',
      variant: 'improve',
      topic: 'debugging',
      also: ['funktioner'],
      difficulty: 3,
      title: 'Förbättra koden',
      goal: 'Göra fungerande kod tydligare utan att ändra beteendet.',
      prompt:
        'Koden fungerar men är svårläst: upprepad kod och magiska tal. Gör om den med en funktion `int applyDamage(int hp, int damage)` som returnerar ny hälsa (minst 0) och en konstant `const int ARMOR = 3;` som dras av skadan. Outputen ska vara densamma.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int a = 50;
            int b = 30;
            int x = 20 - 3;
            a = a - x;
            if (a < 0) a = 0;
            int y = 40 - 3;
            b = b - y;
            if (b < 0) b = 0;
            cout << a << " " << b << endl;
            return 0;
        }`,
      bugLines: [],
      tests: [{ expected: '33 0' }],
      requires: [REQ.func('applyDamage'), REQ.const],
      solution: cpp`
        #include <iostream>
        using namespace std;

        const int ARMOR = 3;

        int applyDamage(int hp, int damage) {
            hp -= damage - ARMOR;
            if (hp < 0) {
                hp = 0;
            }
            return hp;
        }

        int main() {
            int orcHp = 50;
            int goblinHp = 30;
            orcHp = applyDamage(orcHp, 20);
            goblinHp = applyDamage(goblinHp, 40);
            cout << orcHp << " " << goblinHp << endl;
            return 0;
        }`,
      hints: ['Vad är det som upprepas? Det blir funktionens kropp.', '3 är rustningen – ge det ett namn.', 'Byt även a, b, x, y mot beskrivande namn.'],
    },
    {
      id: 'm20-e06',
      kind: 'review',
      topic: 'debugging',
      also: ['while', 'logik'],
      difficulty: 4,
      title: 'Granska: turbaserad strid',
      goal: 'Granska ett större AI-program och hitta flera fel.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim:
        'Claude: "Turbaserad strid. Spelaren (40 HP, 10 skada) och fienden (35 HP, 8 skada) turas om, spelaren först. Fienden slår bara om den lever. När striden är slut skrivs Seger eller Förlust och antal rundor."',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int player = 40;
            int enemy = 35;
            int rounds = 0;
            while (player > 0 || enemy > 0) {
                enemy -= 10;
                player -= 8;
                rounds++;
            }
            if (player >= 0) {
                cout << "Seger efter " << rounds << " rundor" << endl;
            } else {
                cout << "Förlust" << endl;
            }
            return 0;
        }`,
      bugLines: [8, 10, 13],
      statements: [
        { text: 'Villkoret på rad 8 ska vara && så att striden slutar när någon dör.', correct: true, why: 'Med || fortsätter striden tills båda är döda.' },
        { text: 'Fienden slår även när den precis besegrats.', correct: true, why: 'Rad 10 körs utan att kontrollera enemy > 0.' },
        { text: 'Rad 13 borde vara player > 0, eftersom 0 HP betyder besegrad.', correct: true, why: 'Med >= räknas 0 HP som seger.' },
        { text: 'rounds räknas fel eftersom den ökar efter attackerna.', correct: false, why: 'Ordningen inuti varvet påverkar inte antalet varv.' },
      ],
      tests: [{ expected: 'Seger efter 4 rundor' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int player = 40;
            int enemy = 35;
            int rounds = 0;
            while (player > 0 && enemy > 0) {
                enemy -= 10;
                if (enemy > 0) {
                    player -= 8;
                }
                rounds++;
            }
            if (player > 0) {
                cout << "Seger efter " << rounds << " rundor" << endl;
            } else {
                cout << "Förlust" << endl;
            }
            return 0;
        }`,
    },
    {
      id: 'm20-e07',
      kind: 'review',
      topic: 'debugging',
      also: ['for', 'arrays'],
      difficulty: 4,
      title: 'Granska: lagerhantering',
      goal: 'Hitta onödiga variabler och gränsfel.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Programmet räknar hur många av 5 lagerplatser som är tomma (värde 0) och skriver ut det."',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int slots[5] = {3, 0, 0, 7, 0};
            int empty = 0;
            int full = 0;
            int temp = 0;
            for (int i = 1; i < 5; i++) {
                if (slots[i] == 0) {
                    empty++;
                }
            }
            cout << "Tomma: " << empty << endl;
            return 0;
        }`,
      bugLines: [7, 8, 9],
      statements: [
        { text: 'Loopen hoppar över första platsen (index 0).', correct: true, why: 'i börjar på 1.' },
        { text: 'full och temp används aldrig och kan tas bort.', correct: true, why: 'Onödiga variabler gör koden svårare att läsa.' },
        { text: 'Koden ger rätt svar för just den här arrayen ändå.', correct: true, why: 'slots[0] är 3, inte 0, så svaret blir 3 – men felet syns med andra värden.' },
        { text: 'slots[5] läses i sista varvet.', correct: false, why: 'Villkoret är i < 5, så sista index är 4.' },
      ],
      tests: [{ expected: 'Tomma: 3' }],
    },
    {
      id: 'm20-e08',
      kind: 'explain',
      topic: 'debugging',
      difficulty: 3,
      title: 'Skriv en precis instruktion till Claude',
      goal: 'Formulera tekniskt precisa instruktioner för AI.',
      prompt:
        'I ditt spel kan spelaren köpa föremål trots att inventariet är fullt (max 10). Funktionen heter `buyItem(Player& p, const Item& item)` och kontrollerar bara guld. Skriv instruktionen du skulle ge Claude.',
      code: cpp`
        bool buyItem(Player& p, const Item& item) {
            if (p.gold >= item.price) {
                p.gold -= item.price;
                p.inventory.push_back(item);
                return true;
            }
            return false;
        }`,
      modelAnswer:
        'I buyItem(Player& p, const Item& item) kontrolleras bara guldet. Lägg till en kontroll att p.inventory.size() är mindre än en konstant MAX_INVENTORY = 10 innan köpet genomförs. Båda villkoren ska vara uppfyllda (&&). Om inventariet är fullt ska guldet inte dras av och funktionen returnera false. Ändra inget annat i funktionen. Visa den ändrade funktionen och förklara villkoret. Föreslå också två testfall: fullt inventarie med tillräckligt guld, och 9 föremål med exakt rätt guld.',
      checklist: ['Namnger funktionen och vad som är fel', 'Beskriver exakt villkoret (size < MAX, &&)', 'Säger vad som ska hända när det är fullt', 'Begränsar ändringen ("ändra inget annat")', 'Ber om förklaring eller testfall'],
    },
  ],
};

export const m21: Module = {
  id: 'm21',
  level: 2,
  number: 21,
  title: 'Större självständiga projekt',
  topic: 'kombinera',
  summary: 'Planera struktur, dela upp i funktioner och structs, bygg delmål för delmål.',
  lessons: [{ id: 'm21-l1', title: 'Större självständiga projekt', minutes: 10, body: m21a }],
  exercises: [
    {
      id: 'm21-e01',
      kind: 'order',
      topic: 'kombinera',
      also: ['structs', 'funktioner'],
      difficulty: 3,
      title: 'Programmets struktur',
      goal: 'Känna till ordningen i ett organiserat C++-program.',
      prompt: 'Sortera blocken i den ordning de normalt står i en .cpp-fil.',
      lines: ['#include <iostream>', 'using namespace std;', 'struct Enemy { int hp; };', 'void hit(Enemy& e) { e.hp -= 5; }', 'int main() {', 'Enemy e = {20};', 'hit(e);', 'cout << e.hp << endl;', '}'],
      alternatives: [],
      expectedOutput: '15',
    },
    {
      id: 'm21-e02',
      kind: 'explain',
      topic: 'kombinera',
      also: ['structs', 'funktioner', 'vectors'],
      difficulty: 4,
      title: 'Planera ett quest-system',
      goal: 'Planera structs och funktioner innan kodning.',
      prompt:
        'Planera ett quest-system: spelaren kan ha flera uppdrag samtidigt. Varje uppdrag har ett namn, ett mål (t.ex. besegra 5 vargar), framsteg och belöning i guld. Spelaren kan rapportera framsteg och hämta belöningar för klara uppdrag. Skriv vilka structs, vilka funktioner (med parametrar och returtyp) och hur main ska se ut.',
      code: '// Skriv din plan i rutan.',
      modelAnswer:
        'struct Quest { string name; int goal; int progress; int reward; bool claimed; }; struct Player { string name; int gold; vector<Quest> quests; }; Funktioner: void addQuest(Player& p, string name, int goal, int reward); void reportProgress(Quest& q, int amount) – ökar progress men inte över goal; bool isComplete(const Quest& q) – progress >= goal; int claimRewards(Player& p) – går igenom quests, ger guld för klara och ej hämtade, markerar claimed, returnerar summan; void printQuests(const Player& p). main: skapa Player, en meny i while-loop med val för att lägga till, rapportera (välj uppdrag med nummer), hämta belöningar, visa och avsluta.',
      checklist: ['struct Quest med rimliga fält', 'Lista med uppdrag (vector)', 'Funktioner med tydliga namn och parametrar', 'Referens (&) där data ändras, const & där den bara läses', 'Plan för main och menyn', 'Gränsfall: framsteg över målet, hämta två gånger'],
    },
  ],
};
