import type { Module } from '../types';
import { cpp, REQ } from '../helpers';
import m13a from '../lessons/m13-1.md?raw';
import m14a from '../lessons/m14-1.md?raw';
import m15a from '../lessons/m15-1.md?raw';
import m16a from '../lessons/m16-1.md?raw';

export const m13: Module = {
  id: 'm13',
  level: 2,
  number: 13,
  title: 'Funktioner',
  topic: 'funktioner',
  summary: 'void, parametrar, argument, returvärden, referenser och funktionsdeklarationer.',
  lessons: [{ id: 'm13-l1', title: 'Funktioner', minutes: 18, body: m13a }],
  generators: ['gen-func-predict'],
  exercises: [
    {
      id: 'm13-e01',
      kind: 'mcq',
      topic: 'funktioner',
      difficulty: 1,
      title: 'Parameter eller argument',
      goal: 'Skilja på parameter och argument.',
      prompt: 'I `int heal(int amount)` och anropet `heal(25)` – vad är `25`?',
      options: ['En parameter', 'Ett argument', 'Ett returvärde', 'En returtyp'],
      correct: [1],
    },
    {
      id: 'm13-e02',
      kind: 'mcq',
      topic: 'funktioner',
      difficulty: 1,
      title: 'void',
      goal: 'Förstå vad void betyder.',
      prompt: 'Vad betyder `void` i `void showMenu()`?',
      options: ['Funktionen tar inga parametrar', 'Funktionen returnerar inget värde', 'Funktionen är tom', 'Funktionen kan inte anropas'],
      correct: [1],
    },
    {
      id: 'm13-e03',
      kind: 'predict',
      topic: 'funktioner',
      difficulty: 2,
      title: 'Anropsordning',
      goal: 'Följa programflödet in i och ut ur funktioner.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        void intro() {
            cout << "B" << endl;
        }

        int main() {
            cout << "A" << endl;
            intro();
            cout << "C" << endl;
            intro();
            return 0;
        }`,
      expected: 'A\nB\nC\nB',
    },
    {
      id: 'm13-e04',
      kind: 'predict',
      topic: 'funktioner',
      difficulty: 2,
      title: 'Returvärden',
      goal: 'Använda returvärden i uttryck.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        int calculateDamage(int attack, int armor) {
            int dmg = attack - armor;
            if (dmg < 1) {
                return 1;
            }
            return dmg;
        }

        int main() {
            cout << calculateDamage(10, 3) << endl;
            cout << calculateDamage(5, 9) << endl;
            cout << calculateDamage(8, 2) * 2 << endl;
            return 0;
        }`,
      expected: '7\n1\n12',
    },
    {
      id: 'm13-e05',
      kind: 'predict',
      topic: 'funktioner',
      also: ['scope'],
      difficulty: 3,
      title: 'Kopia eller referens',
      goal: 'Förstå skillnaden mellan värde- och referensparametrar.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        void healCopy(int hp) {
            hp += 20;
        }

        void healRef(int& hp) {
            hp += 20;
        }

        int main() {
            int health = 50;
            healCopy(health);
            cout << health << endl;
            healRef(health);
            cout << health << endl;
            return 0;
        }`,
      expected: '50\n70',
    },
    {
      id: 'm13-e06',
      kind: 'fix',
      variant: 'syntax',
      topic: 'funktioner',
      difficulty: 2,
      title: 'Funktionen används före den finns',
      goal: 'Rätta ett anrop till en okänd funktion med en deklaration eller omflyttning.',
      prompt: 'Programmet kompilerar inte: kompilatorn säger att `doubleGold` inte är deklarerad. Rätta det utan att ändra vad funktionen gör.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            cout << doubleGold(21) << endl;
            return 0;
        }

        int doubleGold(int gold) {
            return gold * 2;
        }`,
      bugLines: [5],
      tests: [{ expected: '42' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int doubleGold(int gold);

        int main() {
            cout << doubleGold(21) << endl;
            return 0;
        }

        int doubleGold(int gold) {
            return gold * 2;
        }`,
      hints: ['En funktion måste vara känd innan den anropas.', 'Lägg en deklaration (prototyp) ovanför main: int doubleGold(int gold);'],
    },
    {
      id: 'm13-e07',
      kind: 'fix',
      variant: 'logic',
      topic: 'funktioner',
      difficulty: 3,
      title: 'Läkningen försvinner',
      goal: 'Använda referens eller returvärde så att ändringen syns.',
      prompt: 'Spelaren ska läka 30 men max till 100. Programmet skriver alltid `HP: 60`. Rätta det.',
      code: cpp`
        #include <iostream>
        using namespace std;

        void heal(int hp, int amount) {
            hp += amount;
            if (hp > 100) {
                hp = 100;
            }
        }

        int main() {
            int health = 60;
            heal(health, 30);
            cout << "HP: " << health << endl;
            heal(health, 30);
            cout << "HP: " << health << endl;
            return 0;
        }`,
      bugLines: [4],
      tests: [{ expected: 'HP: 90\nHP: 100' }],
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
            int health = 60;
            heal(health, 30);
            cout << "HP: " << health << endl;
            heal(health, 30);
            cout << "HP: " << health << endl;
            return 0;
        }`,
      hints: ['Parametern hp är en kopia.', 'Lägg till & efter int i parametern.'],
    },
    {
      id: 'm13-e08',
      kind: 'write',
      topic: 'funktioner',
      difficulty: 2,
      title: 'calculateDamage',
      goal: 'Skriva en funktion med parametrar och returvärde.',
      prompt:
        'Skriv funktionen `int calculateDamage(int attack, int armor, bool critical)`. Skadan är attack − armor (minst 1). Vid kritisk träff dubblas skadan (efter minimigränsen). main läser in attack, armor och critical (1/0) och skriver ut `Skada: X`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        // skriv calculateDamage här

        int main() {
            int attack, armor;
            bool critical;
            cin >> attack >> armor >> critical;
            cout << "Skada: " << calculateDamage(attack, armor, critical) << endl;
            return 0;
        }`,
      stdinHint: 'attack armor kritisk, t.ex. 12 4 1',
      tests: [
        { stdin: '12 4 0', expected: 'Skada: 8' },
        { stdin: '12 4 1', expected: 'Skada: 16' },
        { stdin: '3 10 0', expected: 'Skada: 1' },
        { stdin: '3 10 1', expected: 'Skada: 2' },
      ],
      requires: [REQ.func('calculateDamage'), { pattern: '\\breturn\\b', label: 'Använder return' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int calculateDamage(int attack, int armor, bool critical) {
            int damage = attack - armor;
            if (damage < 1) {
                damage = 1;
            }
            if (critical) {
                damage *= 2;
            }
            return damage;
        }

        int main() {
            int attack, armor;
            bool critical;
            cin >> attack >> armor >> critical;
            cout << "Skada: " << calculateDamage(attack, armor, critical) << endl;
            return 0;
        }`,
      hints: ['Funktionen ska stå ovanför main.', 'Räkna ut, begränsa till minst 1, dubbla vid kritisk.', 'Avsluta med return damage;'],
    },
    {
      id: 'm13-e09',
      kind: 'write',
      topic: 'funktioner',
      also: ['while', 'char'],
      difficulty: 3,
      title: 'Dela upp i funktioner',
      goal: 'Organisera ett program med flera funktioner.',
      prompt:
        'Skriv `void showMenu()` som skriver de två raderna `a - attack` och `q - avsluta`, och `void attack(int& enemyHp)` som minskar enemyHp med 15 och skriver `Fiende: X`. main: fienden har 40 HP. I en loop: visa menyn, läs val, `a` anropar attack, `q` avslutar. Om fienden når 0 eller lägre skrivs `Besegrad!` och loopen avslutas.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int enemyHp = 40;
            char choice;

            return 0;
        }`,
      stdinHint: 't.ex. a a a',
      tests: [
        { stdin: 'a q', expected: 'a - attack\nq - avsluta\nFiende: 25\na - attack\nq - avsluta' },
        {
          stdin: 'a a a',
          expected: 'a - attack\nq - avsluta\nFiende: 25\na - attack\nq - avsluta\nFiende: 10\na - attack\nq - avsluta\nFiende: -5\nBesegrad!',
        },
      ],
      requires: [REQ.func('showMenu'), REQ.func('attack'), { pattern: '\\bint\\s*&', label: 'Använder en referensparameter' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        void showMenu() {
            cout << "a - attack" << endl;
            cout << "q - avsluta" << endl;
        }

        void attack(int& enemyHp) {
            enemyHp -= 15;
            cout << "Fiende: " << enemyHp << endl;
        }

        int main() {
            int enemyHp = 40;
            char choice;
            while (true) {
                showMenu();
                cin >> choice;
                if (choice == 'q') {
                    break;
                }
                if (choice == 'a') {
                    attack(enemyHp);
                    if (enemyHp <= 0) {
                        cout << "Besegrad!" << endl;
                        break;
                    }
                }
            }
            return 0;
        }`,
      hints: ['Definiera båda funktionerna ovanför main.', 'attack behöver int& för att ändra main:s variabel.', 'I main: while (true) { showMenu(); cin >> choice; ... }'],
    },
    {
      id: 'm13-e10',
      kind: 'review',
      topic: 'funktioner',
      also: ['debugging'],
      difficulty: 4,
      title: 'Granska: funktionen gör inte vad den lovar',
      goal: 'Granska funktioner mot vad deras namn lovar.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "canAfford returnerar true om spelaren har råd. buy drar av priset från spelarens guld om hon har råd och returnerar om köpet lyckades."',
      code: cpp`
        #include <iostream>
        using namespace std;

        bool canAfford(int gold, int price) {
            return gold > price;
        }

        bool buy(int gold, int price) {
            if (canAfford(gold, price)) {
                gold -= price;
                return true;
            }
            return false;
        }

        int main() {
            int gold = 50;
            bool ok = buy(gold, 50);
            cout << ok << " " << gold << endl;
            return 0;
        }`,
      bugLines: [5, 8],
      statements: [
        { text: 'canAfford ger false när guldet är exakt lika med priset.', correct: true, why: '> ska vara >=.' },
        { text: 'buy ändrar bara en kopia av gold, så spelarens guld minskar aldrig.', correct: true, why: 'Parametern ska vara int& gold.' },
        { text: 'buy borde vara void.', correct: false, why: 'Att returnera om köpet lyckades är användbart.' },
        { text: 'canAfford anropas med argumenten i fel ordning.', correct: false, why: 'Ordningen gold, price stämmer.' },
      ],
      tests: [{ expected: '1 0' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        bool canAfford(int gold, int price) {
            return gold >= price;
        }

        bool buy(int& gold, int price) {
            if (canAfford(gold, price)) {
                gold -= price;
                return true;
            }
            return false;
        }

        int main() {
            int gold = 50;
            bool ok = buy(gold, 50);
            cout << ok << " " << gold << endl;
            return 0;
        }`,
    },
  ],
};

export const m14: Module = {
  id: 'm14',
  level: 2,
  number: 14,
  title: 'Scope och variablers livslängd',
  topic: 'scope',
  summary: 'Lokala och globala variabler, scope i funktioner, if-block och loopar, skuggning.',
  lessons: [{ id: 'm14-l1', title: 'Scope och livslängd', minutes: 12, body: m14a }],
  exercises: [
    {
      id: 'm14-e01',
      kind: 'mcq',
      topic: 'scope',
      difficulty: 1,
      title: 'Var finns variabeln?',
      goal: 'Förstå att en variabel bara finns i sitt block.',
      prompt: 'En variabel deklareras inuti ett if-block. Var kan den användas?',
      options: ['Överallt i programmet', 'Överallt i main', 'Bara inuti if-blocket, efter deklarationen', 'Bara på raden där den deklareras'],
      correct: [2],
    },
    {
      id: 'm14-e02',
      kind: 'predict',
      topic: 'scope',
      also: ['while'],
      difficulty: 2,
      title: 'Variabeln återställs',
      goal: 'Förstå att en variabel i en loop skapas om varje varv.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        for (int i = 0; i < 3; i++) {
            int score = 0;
            score += 10;
            cout << score << " ";
        }
        cout << endl;`,
      expected: '10 10 10',
    },
    {
      id: 'm14-e03',
      kind: 'predict',
      topic: 'scope',
      difficulty: 3,
      title: 'Skuggning',
      goal: 'Känna igen när en inre variabel döljer en yttre.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int gold = 100;
        if (gold > 50) {
            int gold = 10;
            gold += 5;
            cout << gold << " ";
        }
        cout << gold << endl;`,
      expected: '15 100',
    },
    {
      id: 'm14-e04',
      kind: 'fix',
      variant: 'syntax',
      topic: 'scope',
      difficulty: 2,
      title: 'Utanför sitt scope',
      goal: 'Flytta en deklaration så att variabeln syns där den används.',
      prompt: 'Programmet ska skriva `Bonus: 30` men kompilerar inte. Rätta det.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int level = 6;
            if (level > 5) {
                int bonus = 30;
            }
            cout << "Bonus: " << bonus << endl;
            return 0;
        }`,
      bugLines: [7, 9],
      tests: [{ expected: 'Bonus: 30' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int level = 6;
            int bonus = 0;
            if (level > 5) {
                bonus = 30;
            }
            cout << "Bonus: " << bonus << endl;
            return 0;
        }`,
      hints: ['bonus finns bara inuti if-blocket.', 'Deklarera bonus före if med ett startvärde.', 'I if-blocket: tilldela, deklarera inte igen.'],
    },
    {
      id: 'm14-e05',
      kind: 'fix',
      variant: 'logic',
      topic: 'scope',
      difficulty: 3,
      title: 'Räknaren börjar om',
      goal: 'Flytta en räknare ut ur loopen.',
      prompt: 'Programmet ska räkna hur många av 5 inmatade fiender som har mer än 50 HP. Det skriver alltid 0 eller 1. Rätta det.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int strong = 0;
            for (int i = 0; i < 5; i++) {
                int strong = 0;
                int hp;
                cin >> hp;
                if (hp > 50) {
                    strong++;
                }
            }
            cout << "Starka: " << strong << endl;
            return 0;
        }`,
      bugLines: [7],
      stdinHint: '5 tal',
      tests: [
        { stdin: '60 20 80 51 50', expected: 'Starka: 3' },
        { stdin: '1 2 3 4 5', expected: 'Starka: 0' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int strong = 0;
            for (int i = 0; i < 5; i++) {
                int hp;
                cin >> hp;
                if (hp > 50) {
                    strong++;
                }
            }
            cout << "Starka: " << strong << endl;
            return 0;
        }`,
      hints: ['Det finns två variabler som heter strong.', 'Ta bort deklarationen inuti loopen.'],
    },
    {
      id: 'm14-e06',
      kind: 'predict',
      topic: 'scope',
      also: ['funktioner'],
      difficulty: 3,
      title: 'Global variabel',
      goal: 'Följa hur en global variabel ändras av funktioner.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        int gold = 10;

        void loot() {
            gold += 25;
        }

        void spend(int gold) {
            gold -= 100;
        }

        int main() {
            loot();
            spend(gold);
            loot();
            cout << gold << endl;
            return 0;
        }`,
      expected: '60',
      explanation: 'spend har en parameter som också heter gold. Den skuggar den globala, så den globala ändras inte där.',
    },
    {
      id: 'm14-e07',
      kind: 'explain',
      topic: 'scope',
      difficulty: 3,
      title: 'Varför undvika globala variabler?',
      goal: 'Kunna motivera varför globala variabler gör större program svåra.',
      prompt: 'Claude föreslår att göra `playerHealth`, `playerGold` och `enemyHealth` globala "för att det blir enklare". Förklara för- och nackdelar och vad du hellre skulle föreslå.',
      code: cpp`
        int playerHealth = 100;
        int playerGold = 0;
        int enemyHealth = 50;

        void attack() { enemyHealth -= 10; }`,
      modelAnswer:
        'Fördel: alla funktioner kommer åt värdena utan parametrar. Nackdel: vilken funktion som helst kan ändra dem, så det blir svårt att veta var ett felaktigt värde kom ifrån. Funktionerna blir beroende av dolda variabler och går inte att återanvända för en annan fiende eller spelare. Bättre: samla spelarens data i en struct, skapa variablerna i main och skicka dem som referensparametrar (void attack(Enemy& e)). Globala konstanter (const) är däremot okej.',
      checklist: ['Fördel: enkel åtkomst', 'Nackdel: svårt att spåra ändringar', 'Nackdel: funktioner kan inte återanvändas', 'Förslag: parametrar/referenser eller struct', 'const globala är okej'],
    },
  ],
};

export const m15: Module = {
  id: 'm15',
  level: 2,
  number: 15,
  title: 'Switch och enums',
  topic: 'switch',
  summary: 'switch, case, default, break i switch, fall-through, enum class och speltillstånd.',
  lessons: [{ id: 'm15-l1', title: 'switch och enum', minutes: 14, body: m15a }],
  exercises: [
    {
      id: 'm15-e01',
      kind: 'predict',
      topic: 'switch',
      difficulty: 1,
      title: 'Enkel switch',
      goal: 'Förutse vilket case som körs.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int choice = 2;
        switch (choice) {
            case 1:
                cout << "Attack" << endl;
                break;
            case 2:
                cout << "Försvar" << endl;
                break;
            default:
                cout << "Okänt" << endl;
                break;
        }`,
      expected: 'Försvar',
    },
    {
      id: 'm15-e02',
      kind: 'predict',
      topic: 'switch',
      difficulty: 2,
      title: 'Fall-through',
      goal: 'Förstå vad som händer utan break.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int level = 1;
        switch (level) {
            case 1:
                cout << "A";
            case 2:
                cout << "B";
                break;
            case 3:
                cout << "C";
        }
        cout << endl;`,
      expected: 'AB',
    },
    {
      id: 'm15-e03',
      kind: 'mcq',
      topic: 'switch',
      difficulty: 2,
      title: 'När fungerar switch?',
      goal: 'Veta vilka typer switch fungerar med.',
      prompt: 'Vilka kan användas som värde i en switch? Välj alla som stämmer.',
      options: ['int', 'char', 'string', 'enum class', 'Ett villkor som hp > 50'],
      correct: [0, 1, 3],
    },
    {
      id: 'm15-e04',
      kind: 'fix',
      variant: 'logic',
      topic: 'switch',
      difficulty: 2,
      title: 'Saknade break',
      goal: 'Rätta fall-through-fel.',
      prompt: 'Val 1 ska ge `Svärd`, 2 `Båge`, annat `Inget`. Nu ger 1 alla tre raderna. Rätta det.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int c;
            cin >> c;
            switch (c) {
                case 1:
                    cout << "Svärd" << endl;
                case 2:
                    cout << "Båge" << endl;
                default:
                    cout << "Inget" << endl;
            }
            return 0;
        }`,
      bugLines: [9, 11],
      stdinHint: '1, 2 eller annat',
      tests: [
        { stdin: '1', expected: 'Svärd' },
        { stdin: '2', expected: 'Båge' },
        { stdin: '7', expected: 'Inget' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int c;
            cin >> c;
            switch (c) {
                case 1:
                    cout << "Svärd" << endl;
                    break;
                case 2:
                    cout << "Båge" << endl;
                    break;
                default:
                    cout << "Inget" << endl;
                    break;
            }
            return 0;
        }`,
      hints: ['Vad händer i slutet av case 1?', 'Lägg till break; efter varje case.'],
    },
    {
      id: 'm15-e05',
      kind: 'write',
      topic: 'switch',
      also: ['char'],
      difficulty: 2,
      title: 'Meny med switch',
      goal: 'Skriva om en meny med switch.',
      prompt: "Läs in ett tecken. Använd switch: `a`/`A` → `Attack`, `h`/`H` → `Heal`, `f`/`F` → `Flee`, annat → `Ogiltigt`.",
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char c;
            cin >> c;

            return 0;
        }`,
      stdinHint: 't.ex. H',
      tests: [
        { stdin: 'a', expected: 'Attack' },
        { stdin: 'H', expected: 'Heal' },
        { stdin: 'f', expected: 'Flee' },
        { stdin: 'z', expected: 'Ogiltigt' },
      ],
      requires: [REQ.switch],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            char c;
            cin >> c;
            switch (c) {
                case 'a':
                case 'A':
                    cout << "Attack" << endl;
                    break;
                case 'h':
                case 'H':
                    cout << "Heal" << endl;
                    break;
                case 'f':
                case 'F':
                    cout << "Flee" << endl;
                    break;
                default:
                    cout << "Ogiltigt" << endl;
                    break;
            }
            return 0;
        }`,
      hints: ["Två case i rad delar samma kod: case 'a': case 'A':", 'default fångar resten.'],
    },
    {
      id: 'm15-e06',
      kind: 'predict',
      topic: 'switch',
      difficulty: 3,
      title: 'Tillståndsmaskin',
      goal: 'Följa en tillståndsmaskin med enum class.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        enum class State { Menu, Playing, GameOver };
        State s = State::Menu;
        int turns = 0;
        while (s != State::GameOver) {
            switch (s) {
                case State::Menu:
                    cout << "M";
                    s = State::Playing;
                    break;
                case State::Playing:
                    turns++;
                    cout << "P";
                    if (turns == 2) {
                        s = State::GameOver;
                    }
                    break;
                case State::GameOver:
                    break;
            }
        }
        cout << endl;`,
      expected: 'MPP',
    },
    {
      id: 'm15-e07',
      kind: 'write',
      topic: 'switch',
      difficulty: 3,
      title: 'Vapentyper med enum',
      goal: 'Använda enum class med switch.',
      prompt:
        'Använd `enum class Weapon { Sword, Bow, Staff };`. Läs in ett tal 0–2 och omvandla till Weapon (0 Sword, 1 Bow, 2 Staff) med en if-kedja eller switch. Använd sedan en switch på Weapon för att skriva `Svärd: 10 skada`, `Båge: 7 skada` eller `Stav: 12 skada`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        enum class Weapon { Sword, Bow, Staff };

        int main() {
            int n;
            cin >> n;

            return 0;
        }`,
      stdinHint: '0, 1 eller 2',
      tests: [
        { stdin: '0', expected: 'Svärd: 10 skada' },
        { stdin: '1', expected: 'Båge: 7 skada' },
        { stdin: '2', expected: 'Stav: 12 skada' },
      ],
      requires: [REQ.switch, { pattern: 'Weapon::', label: 'Använder Weapon::-värden' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        enum class Weapon { Sword, Bow, Staff };

        int main() {
            int n;
            cin >> n;
            Weapon w = Weapon::Sword;
            if (n == 1) {
                w = Weapon::Bow;
            } else if (n == 2) {
                w = Weapon::Staff;
            }
            switch (w) {
                case Weapon::Sword:
                    cout << "Svärd: 10 skada" << endl;
                    break;
                case Weapon::Bow:
                    cout << "Båge: 7 skada" << endl;
                    break;
                case Weapon::Staff:
                    cout << "Stav: 12 skada" << endl;
                    break;
            }
            return 0;
        }`,
      hints: ['Skapa Weapon w = Weapon::Sword; och ändra den beroende på n.', 'switch (w) { case Weapon::Sword: ... }'],
    },
    {
      id: 'm15-e08',
      kind: 'mcq',
      topic: 'switch',
      difficulty: 2,
      title: 'enum class',
      goal: 'Förstå fördelen med enum class.',
      prompt: 'Varför skriver man `GameState::Playing` i stället för bara `Playing` med enum class?',
      options: [
        'Det är bara en stilfråga',
        'Namnen ligger i enumens eget scope, så de krockar inte med andra namn',
        'Det gör programmet snabbare',
        'Det krävs för att kunna använda switch',
      ],
      correct: [1],
    },
  ],
};

export const m16: Module = {
  id: 'm16',
  level: 2,
  number: 16,
  title: 'Arrays',
  topic: 'arrays',
  summary: 'Index från 0, storlek, läsa och ändra värden, arrays med loopar och indexfel.',
  lessons: [{ id: 'm16-l1', title: 'Arrays', minutes: 14, body: m16a }],
  generators: ['gen-array-index'],
  exercises: [
    {
      id: 'm16-e01',
      kind: 'mcq',
      topic: 'arrays',
      difficulty: 1,
      title: 'Giltiga index',
      goal: 'Veta vilka index en array har.',
      prompt: '`int hp[4];` – vilka index är giltiga?',
      options: ['1, 2, 3, 4', '0, 1, 2, 3', '0, 1, 2, 3, 4', 'Alla positiva tal'],
      correct: [1],
    },
    {
      id: 'm16-e02',
      kind: 'predict',
      topic: 'arrays',
      difficulty: 1,
      title: 'Läsa och ändra',
      goal: 'Läsa och ändra element i en array.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int gold[4] = {5, 10, 15, 20};
        gold[1] = gold[0] + gold[3];
        gold[2] *= 2;
        cout << gold[1] << " " << gold[2] << endl;`,
      expected: '25 30',
    },
    {
      id: 'm16-e03',
      kind: 'predict',
      topic: 'arrays',
      also: ['for'],
      difficulty: 2,
      title: 'Summa med loop',
      goal: 'Gå igenom en array med en for-loop.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int dmg[5] = {4, 8, 15, 16, 23};
        int total = 0;
        for (int i = 0; i < 5; i += 2) {
            total += dmg[i];
        }
        cout << total << endl;`,
      expected: '42',
    },
    {
      id: 'm16-e04',
      kind: 'fix',
      variant: 'logic',
      topic: 'arrays',
      difficulty: 2,
      title: 'Utanför arrayen',
      goal: 'Rätta en loop som läser utanför arrayen.',
      prompt: 'Programmet ska summera fyra fienders HP (ska bli `Totalt: 100`). Det läser ett index för mycket, vilket kan ge ett slumpmässigt resultat. Rätta det.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            const int COUNT = 4;
            int hp[COUNT] = {10, 20, 30, 40};
            int total = 0;
            for (int i = 0; i <= COUNT; i++) {
                total += hp[i];
            }
            cout << "Totalt: " << total << endl;
            return 0;
        }`,
      bugLines: [8],
      tests: [{ expected: 'Totalt: 100' }],
      requires: [{ pattern: 'i\\s*<\\s*COUNT', label: 'Loopar med i < COUNT' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            const int COUNT = 4;
            int hp[COUNT] = {10, 20, 30, 40};
            int total = 0;
            for (int i = 0; i < COUNT; i++) {
                total += hp[i];
            }
            cout << "Totalt: " << total << endl;
            return 0;
        }`,
      hints: ['Vilket är det sista giltiga indexet?', 'Med <= blir sista varvet i == 4.'],
    },
    {
      id: 'm16-e05',
      kind: 'write',
      topic: 'arrays',
      also: ['for'],
      difficulty: 2,
      title: 'Starkaste fienden',
      goal: 'Hitta största värdet och dess index i en array.',
      prompt: 'Läs in 5 fienders HP till en array. Skriv `Starkast: fiende I med H HP` (index räknat från 0). Vid lika värden: välj den första.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hp[5];

            return 0;
        }`,
      stdinHint: '5 tal',
      tests: [
        { stdin: '30 45 20 60 10', expected: 'Starkast: fiende 3 med 60 HP' },
        { stdin: '99 1 2 3 4', expected: 'Starkast: fiende 0 med 99 HP' },
        { stdin: '5 7 7 1 2', expected: 'Starkast: fiende 1 med 7 HP' },
      ],
      requires: [REQ.for, { pattern: '\\w+\\s*\\[\\s*\\w+\\s*\\]', label: 'Använder index i arrayen' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hp[5];
            for (int i = 0; i < 5; i++) {
                cin >> hp[i];
            }
            int best = 0;
            for (int i = 1; i < 5; i++) {
                if (hp[i] > hp[best]) {
                    best = i;
                }
            }
            cout << "Starkast: fiende " << best << " med " << hp[best] << " HP" << endl;
            return 0;
        }`,
      hints: ['Läs in med en for-loop: cin >> hp[i];', 'Spara INDEX för den starkaste hittills, börja med 0.', 'Jämför med > (inte >=) så att den första vinner vid lika.'],
    },
    {
      id: 'm16-e06',
      kind: 'write',
      topic: 'arrays',
      also: ['for', 'ifelse'],
      difficulty: 3,
      title: 'Skada på alla',
      goal: 'Ändra alla element i en array och räkna resultat.',
      prompt: 'Läs in 4 fienders HP. En eldboll gör 25 skada på alla. Sätt HP till 0 om det blir negativt. Skriv ut alla HP på en rad separerade med mellanslag och sedan `Besegrade: X`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            const int N = 4;
            int hp[N];

            return 0;
        }`,
      stdinHint: '4 tal, t.ex. 30 20 60 25',
      tests: [
        { stdin: '30 20 60 25', expected: '5 0 35 0\nBesegrade: 2' },
        { stdin: '100 100 100 100', expected: '75 75 75 75\nBesegrade: 0' },
      ],
      requires: [REQ.for],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            const int N = 4;
            int hp[N];
            for (int i = 0; i < N; i++) {
                cin >> hp[i];
            }
            int defeated = 0;
            for (int i = 0; i < N; i++) {
                hp[i] -= 25;
                if (hp[i] <= 0) {
                    hp[i] = 0;
                    defeated++;
                }
            }
            for (int i = 0; i < N; i++) {
                cout << hp[i];
                if (i < N - 1) {
                    cout << " ";
                }
            }
            cout << endl;
            cout << "Besegrade: " << defeated << endl;
            return 0;
        }`,
      hints: ['Tre loopar: läs in, ändra, skriv ut.', 'Klampa till 0 och räkna besegrade i samma if.', 'Mellanslag mellan talen men inte efter det sista: if (i < N - 1).'],
    },
    {
      id: 'm16-e07',
      kind: 'trace',
      topic: 'arrays',
      difficulty: 3,
      title: 'Spåra en array',
      goal: 'Följa ändringar i en array.',
      prompt: 'Ange värdena efter koden.',
      code: cpp`
        int a[4] = {1, 2, 3, 4};
        for (int i = 1; i < 4; i++) {
            a[i] = a[i] + a[i - 1];
        }
        int last = a[3];`,
      rows: [
        { label: 'Efter rad 5', variable: 'a[1]', answer: '3' },
        { label: 'Efter rad 5', variable: 'a[2]', answer: '6' },
        { label: 'Efter rad 5', variable: 'last', answer: '10' },
      ],
    },
  ],
};
