// Kodgeneratorn: färdiga, granskade programmallar med parametrar ur beskrivningen. Varje mall finns i
// tre nivåer och har egna testfall. Allt kompileras och testas i projektets testsvit, och en gång till
// på riktigt i appen innan koden får märkas som testad.
import { cpp } from '../content/helpers';
import type { ProjectTest } from '../lib/store';
import { tokens } from './retrieve';

export type GenMode = 'A' | 'B' | 'C';
export const GEN_MODE: Record<GenMode, { label: string; text: string }> = {
  A: { label: 'På min nivå', text: 'Bara grunder: variabler, if och loopar i main.' },
  B: { label: 'Ett steg upp', text: 'Ett eller två nya begrepp, till exempel funktioner.' },
  C: { label: 'Professionell', text: 'Så som en van utvecklare skulle dela upp det.' },
};

export interface Param {
  key: string;
  label: string;
  value: number;
  min: number;
  max: number;
  /** Ord i beskrivningen som talet hör till: "fienden har 60 hp". */
  near: RegExp;
}

type P = Record<string, number>;

export interface Template {
  id: string;
  title: string;
  words: string;
  params: Param[];
  code: Record<GenMode, (p: P) => string>;
  tests: (p: P) => ProjectTest[];
  /** Vad varje nivå lär ut. */
  idea: string;
  pros: Record<GenMode, { bra: string; mindre: string }>;
  tweaks: string[];
  valid?: (p: P) => boolean;
}

const head = (...libs: string[]) => ['iostream', ...libs].map((l) => `#include <${l}>`).join('\n') + '\nusing namespace std;\n\n';
const N = (key: string, label: string, value: number, min: number, max: number, near: RegExp): Param => ({ key, label, value, min, max, near });
const seq = (a: number, b: number) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => (a > b ? a - i : a + i));

export const TEMPLATES: Template[] = [
  {
    id: 'nedrakning', title: 'Nedräkning', words: 'nedräkning räkna ned ner räknar countdown från till while loop raket start', idea: 'En loop som ändrar sin egen räknare.',
    params: [N('fran', 'Från', 10, 1, 60, /från|start|\d+\s*(till|→|->|-)/i), N('till', 'Till', 0, 0, 59, /till|→|->/i)], valid: (p) => p.fran > p.till,
    code: {
      A: (p) => head() + cpp`
        int main() {
            int n = ${p.fran};
            while (n >= ${p.till}) {
                cout << n << endl;
                n--;
            }
            cout << "Start!" << endl;
            return 0;
        }`,
      B: (p) => head() + cpp`
        void raknaNed(int fran, int till) {
            for (int n = fran; n >= till; n--) {
                cout << n << endl;
            }
        }

        int main() {
            raknaNed(${p.fran}, ${p.till});
            cout << "Start!" << endl;
            return 0;
        }`,
      C: (p) => '#include <iostream>\n#include <string>\n\n' + cpp`
        class Countdown {
        public:
            Countdown(int from, int to) : current(from), last(to) {}

            bool isDone() const { return current < last; }
            int next() { return current--; }

        private:
            int current;
            int last;
        };

        int main() {
            Countdown timer(${p.fran}, ${p.till});
            while (!timer.isDone()) {
                std::cout << timer.next() << "\n";
            }
            std::cout << "Start!\n";
            return 0;
        }`,
    },
    tests: (p) => [{ name: 'Hela nedräkningen', stdin: '', expected: [...seq(p.fran, p.till), 'Start!'].join('\n') }],
    pros: {
      A: { bra: 'Du ser start, villkor och steg på var sin rad.', mindre: 'Glömmer du n-- blir loopen oändlig.' },
      B: { bra: 'Funktionen kan användas igen med andra tal.', mindre: 'Man måste förstå parametrar.' },
      C: { bra: 'Räknaren går att pausa och fråga utifrån, som en timer i ett spel.', mindre: 'För mycket kod om du bara ska räkna ned en gång.' },
    },
    tweaks: ['Byt >= mot > och se vilken siffra som försvinner.', 'Räkna ned två steg i taget med n -= 2.', 'Flytta n-- ovanför cout. Vad blir första talet?'],
  },
  {
    id: 'strid', title: 'Turordningsstrid', words: 'strid stridssystem combat fight slåss attack attackera försvara försvar fly flee defend fiende hp runda boss', idea: 'En spelloop med val och ett slut.',
    params: [N('hp', 'Spelarens hp', 100, 20, 500, /spelare\w*[^.\d]*|player[^.\d]*|jag[^.\d]*/i), N('fiende', 'Fiendens hp', 60, 10, 500, /fiende\w*[^.\d]*|enemy[^.\d]*|boss\w*[^.\d]*/i), N('attack', 'Din skada', 20, 1, 200, /min skada|din skada|attack\w*[^.\d]*/i), N('slag', 'Fiendens skada', 10, 2, 100, /fiendens skada[^.\d]*|fienden (slår|gör)[^.\d]*/i)], valid: (p) => p.slag * Math.ceil(p.fiende / p.attack) < p.hp,
    code: {
      A: (p) => head() + cpp`
        int main() {
            int playerHp = ${p.hp};
            int enemyHp = ${p.fiende};
            char val;

            while (playerHp > 0 && enemyHp > 0) {
                cout << "Du: " << playerHp << "  Fienden: " << enemyHp << endl;
                cout << "a = attack, f = försvar, q = fly" << endl;
                if (!(cin >> val)) {
                    break;
                }

                if (val == 'q') {
                    cout << "Du flydde." << endl;
                    break;
                } else if (val == 'a') {
                    enemyHp -= ${p.attack};
                    if (enemyHp > 0) {
                        playerHp -= ${p.slag};
                    }
                } else if (val == 'f') {
                    playerHp -= ${p.slag} / 2;
                } else {
                    cout << "Ogiltigt val." << endl;
                }
            }

            if (enemyHp <= 0) {
                cout << "Du vann!" << endl;
            } else if (playerHp <= 0) {
                cout << "Du förlorade." << endl;
            }
            return 0;
        }`,
      B: (p) => head() + cpp`
        int taSkada(int hp, int skada) {
            hp -= skada;
            if (hp < 0) {
                hp = 0;
            }
            return hp;
        }

        void visaStatus(int playerHp, int enemyHp) {
            cout << "Du: " << playerHp << "  Fienden: " << enemyHp << endl;
            cout << "a = attack, f = försvar, q = fly" << endl;
        }

        int main() {
            const int ATTACK = ${p.attack};
            const int ENEMY_ATTACK = ${p.slag};
            int playerHp = ${p.hp};
            int enemyHp = ${p.fiende};
            char val;

            while (playerHp > 0 && enemyHp > 0) {
                visaStatus(playerHp, enemyHp);
                if (!(cin >> val)) {
                    break;
                }

                if (val == 'q') {
                    cout << "Du flydde." << endl;
                    break;
                } else if (val == 'a') {
                    enemyHp = taSkada(enemyHp, ATTACK);
                    if (enemyHp > 0) {
                        playerHp = taSkada(playerHp, ENEMY_ATTACK);
                    }
                } else if (val == 'f') {
                    playerHp = taSkada(playerHp, ENEMY_ATTACK / 2);
                } else {
                    cout << "Ogiltigt val." << endl;
                }
            }

            if (enemyHp == 0) {
                cout << "Du vann!" << endl;
            } else if (playerHp == 0) {
                cout << "Du förlorade." << endl;
            }
            return 0;
        }`,
      C: (p) => '#include <algorithm>\n#include <iostream>\n#include <string>\n\n' + cpp`
        class Fighter {
        public:
            Fighter(std::string name, int health, int attack)
                : name(std::move(name)), health(health), attack(attack) {}

            void takeDamage(int amount) { health = std::max(0, health - amount); }
            bool isAlive() const { return health > 0; }
            int getHealth() const { return health; }
            int getAttack() const { return attack; }
            const std::string& getName() const { return name; }

        private:
            std::string name;
            int health;
            int attack;
        };

        enum class Outcome { Won, Lost, Fled };

        Outcome fight(Fighter& player, Fighter& enemy) {
            char choice;
            while (player.isAlive() && enemy.isAlive()) {
                std::cout << player.getName() << ": " << player.getHealth() << "  " << enemy.getName() << ": " << enemy.getHealth() << "\n";
                std::cout << "a = attack, f = försvar, q = fly\n";
                if (!(std::cin >> choice)) {
                    return Outcome::Fled;
                }

                switch (choice) {
                    case 'a':
                        enemy.takeDamage(player.getAttack());
                        if (enemy.isAlive()) {
                            player.takeDamage(enemy.getAttack());
                        }
                        break;
                    case 'f':
                        player.takeDamage(enemy.getAttack() / 2);
                        break;
                    case 'q':
                        return Outcome::Fled;
                    default:
                        std::cout << "Ogiltigt val.\n";
                }
            }
            return player.isAlive() ? Outcome::Won : Outcome::Lost;
        }

        int main() {
            Fighter player("Du", ${p.hp}, ${p.attack});
            Fighter enemy("Fienden", ${p.fiende}, ${p.slag});

            switch (fight(player, enemy)) {
                case Outcome::Won: std::cout << "Du vann!\n"; break;
                case Outcome::Lost: std::cout << "Du förlorade.\n"; break;
                case Outcome::Fled: std::cout << "Du flydde.\n"; break;
            }
            return 0;
        }`,
    },
    tests: (p) => {
      const menu = 'a = attack, f = försvar, q = fly';
      const k = Math.ceil(p.fiende / p.attack);
      const rows = seq(0, k - 1).flatMap((i) => [`Du: ${p.hp - i * p.slag}  Fienden: ${p.fiende - i * p.attack}`, menu]);
      return [
        { name: 'Attackera tills du vinner', stdin: Array(k).fill('a').join('\n'), expected: [...rows, 'Du vann!'].join('\n') },
        { name: 'Fly direkt', stdin: 'q', expected: [`Du: ${p.hp}  Fienden: ${p.fiende}`, menu, 'Du flydde.'].join('\n') },
        { name: 'Ogiltigt val, försvar, fly', stdin: 'x\nf\nq', expected: [`Du: ${p.hp}  Fienden: ${p.fiende}`, menu, 'Ogiltigt val.', `Du: ${p.hp}  Fienden: ${p.fiende}`, menu, `Du: ${p.hp - Math.floor(p.slag / 2)}  Fienden: ${p.fiende}`, menu, 'Du flydde.'].join('\n') },
      ];
    },
    pros: {
      A: { bra: 'Allt syns på ett ställe, från start till slut.', mindre: 'Talen står utspridda, och en fiende till betyder mycket kopierad kod.' },
      B: { bra: 'taSkada ser till att hp aldrig blir negativt, på ett enda ställe.', mindre: 'main sköter fortfarande hela striden.' },
      C: { bra: 'Nya fiender blir en rad. Reglerna för hp ligger i klassen.', mindre: 'Svårare att läsa innan du kan klasser, enum och switch.' },
    },
    tweaks: ['Ge fienden mer hp än du hinner slå bort. Vad händer?', 'Lägg till h = läk 15 hp.', 'Byt && mot || i villkoret och förutsäg vad som går fel.'],
  },
  {
    id: 'butik', title: 'Butik', words: 'vapenbutik butik affär shop köp köpa sälja guld pris svärd vapen handla gold', idea: 'Ett meny-val som bara går igenom om pengarna räcker.',
    params: [N('guld', 'Guld från start', 100, 1, 9999, /guld|gold|pengar/i), N('pris1', 'Svärdets pris', 60, 1, 9999, /svärd\w*[^.\d]*/i), N('pris2', 'Drickans pris', 25, 1, 9999, /dryck\w*[^.\d]*|potion[^.\d]*/i)],
    code: {
      A: (p) => head() + cpp`
        int main() {
            int gold = ${p.guld};
            int val = 0;

            while (val != 3) {
                cout << "Guld: " << gold << endl;
                cout << "1. Svärd (${p.pris1})  2. Dryck (${p.pris2})  3. Gå" << endl;
                if (!(cin >> val)) {
                    break;
                }

                if (val == 1 && gold >= ${p.pris1}) {
                    gold -= ${p.pris1};
                    cout << "Du köpte ett svärd." << endl;
                } else if (val == 2 && gold >= ${p.pris2}) {
                    gold -= ${p.pris2};
                    cout << "Du köpte en dryck." << endl;
                } else if (val == 1 || val == 2) {
                    cout << "Du har inte råd." << endl;
                } else if (val != 3) {
                    cout << "Ogiltigt val." << endl;
                }
            }
            cout << "Kvar: " << gold << endl;
            return 0;
        }`,
      B: (p) => head('string') + cpp`
        bool kop(int& gold, int pris, string vara) {
            if (gold < pris) {
                cout << "Du har inte råd." << endl;
                return false;
            }
            gold -= pris;
            cout << "Du köpte " << vara << "." << endl;
            return true;
        }

        int main() {
            int gold = ${p.guld};
            int val = 0;

            while (val != 3) {
                cout << "Guld: " << gold << endl;
                cout << "1. Svärd (${p.pris1})  2. Dryck (${p.pris2})  3. Gå" << endl;
                if (!(cin >> val)) {
                    break;
                }

                if (val == 1) {
                    kop(gold, ${p.pris1}, "ett svärd");
                } else if (val == 2) {
                    kop(gold, ${p.pris2}, "en dryck");
                } else if (val != 3) {
                    cout << "Ogiltigt val." << endl;
                }
            }
            cout << "Kvar: " << gold << endl;
            return 0;
        }`,
      C: (p) => '#include <cstddef>\n#include <iostream>\n#include <string>\n#include <vector>\n\n' + cpp`
        struct Item {
            std::string label;
            std::string receipt;
            int price;
        };

        void printMenu(const std::vector<Item>& items, int gold) {
            std::cout << "Guld: " << gold << "\n";
            for (std::size_t i = 0; i < items.size(); i++) {
                std::cout << i + 1 << ". " << items[i].label << " (" << items[i].price << ")  ";
            }
            std::cout << items.size() + 1 << ". Gå\n";
        }

        int main() {
            const std::vector<Item> items = {
                {"Svärd", "ett svärd", ${p.pris1}},
                {"Dryck", "en dryck", ${p.pris2}},
            };
            const int leave = static_cast<int>(items.size()) + 1;
            int gold = ${p.guld};
            int choice = 0;

            while (choice != leave) {
                printMenu(items, gold);
                if (!(std::cin >> choice)) {
                    break;
                }
                if (choice == leave) {
                    continue;
                }
                if (choice < 1 || choice > leave) {
                    std::cout << "Ogiltigt val.\n";
                    continue;
                }
                const Item& item = items[choice - 1];
                if (gold < item.price) {
                    std::cout << "Du har inte råd.\n";
                    continue;
                }
                gold -= item.price;
                std::cout << "Du köpte " << item.receipt << ".\n";
            }
            std::cout << "Kvar: " << gold << "\n";
            return 0;
        }`,
    },
    tests: (p) => {
      const menu = `1. Svärd (${p.pris1})  2. Dryck (${p.pris2})  3. Gå`;
      const run = (vals: number[]) => {
        let g = p.guld;
        const o: string[] = [];
        for (const v of vals) {
          o.push(`Guld: ${g}`, menu);
          const pris = v === 1 ? p.pris1 : p.pris2;
          if (v === 1 || v === 2) {
            if (g >= pris) {
              g -= pris;
              o.push(v === 1 ? 'Du köpte ett svärd.' : 'Du köpte en dryck.');
            } else o.push('Du har inte råd.');
          } else if (v !== 3) o.push('Ogiltigt val.');
        }
        return [...o, `Kvar: ${g}`].join('\n');
      };
      return [[1, 1, 3], [2, 9, 3], [3]].map((v, i) => ({ name: ['Köp två svärd', 'Köp dryck, ogiltigt val', 'Gå direkt'][i], stdin: v.join('\n'), expected: run(v) }));
    },
    pros: {
      A: { bra: 'Lätt att följa. Villkoret val == 1 && gold >= pris säger precis vad som krävs.', mindre: 'Varje ny vara kräver två nya grenar.' },
      B: { bra: 'Köpregeln står på ett ställe. int& gold gör att funktionen ändrar originalet.', mindre: 'Varorna är fortfarande inskrivna i if-kedjan.' },
      C: { bra: 'En ny vara är en ny rad i listan. Menyn och reglerna anpassar sig.', mindre: 'Kräver vector, struct och index minus ett.' },
    },
    tweaks: ['Lägg till en sköld för 40 guld.', 'Vad händer om du byter >= mot > och har exakt rätt summa?', 'Låt spelaren sälja svärdet för halva priset.'],
  },
  {
    id: 'inventory', title: 'Ryggsäck', words: 'inventory ryggsäck föremål items lista vector lägg till ta bort sak väska', idea: 'En lista som växer medan programmet körs.',
    params: [N('max', 'Antal platser', 5, 1, 50, /max|plats|högst|rymmer/i)],
    code: {
      A: (p) => head('string', 'vector') + cpp`
        int main() {
            vector<string> items;
            string item;

            while (cin >> item && item != "klar") {
                if (items.size() < ${p.max}) {
                    items.push_back(item);
                    cout << "Lade till " << item << "." << endl;
                } else {
                    cout << "Ryggsäcken är full." << endl;
                }
            }

            cout << "Du har " << items.size() << " saker:" << endl;
            for (int i = 0; i < items.size(); i++) {
                cout << i + 1 << ". " << items[i] << endl;
            }
            return 0;
        }`,
      B: (p) => head('string', 'vector') + cpp`
        const int MAX_ITEMS = ${p.max};

        bool laggTill(vector<string>& items, const string& item) {
            if (items.size() >= MAX_ITEMS) {
                return false;
            }
            items.push_back(item);
            return true;
        }

        void visa(const vector<string>& items) {
            cout << "Du har " << items.size() << " saker:" << endl;
            int nr = 1;
            for (const string& item : items) {
                cout << nr << ". " << item << endl;
                nr++;
            }
        }

        int main() {
            vector<string> items;
            string item;

            while (cin >> item && item != "klar") {
                if (laggTill(items, item)) {
                    cout << "Lade till " << item << "." << endl;
                } else {
                    cout << "Ryggsäcken är full." << endl;
                }
            }
            visa(items);
            return 0;
        }`,
      C: (p) => '#include <cstddef>\n#include <iostream>\n#include <string>\n#include <utility>\n#include <vector>\n\n' + cpp`
        class Inventory {
        public:
            explicit Inventory(std::size_t capacity) : capacity(capacity) {}

            bool add(std::string item) {
                if (isFull()) {
                    return false;
                }
                items.push_back(std::move(item));
                return true;
            }

            bool isFull() const { return items.size() >= capacity; }

            void print() const {
                std::cout << "Du har " << items.size() << " saker:\n";
                for (std::size_t i = 0; i < items.size(); i++) {
                    std::cout << i + 1 << ". " << items[i] << "\n";
                }
            }

        private:
            std::size_t capacity;
            std::vector<std::string> items;
        };

        int main() {
            Inventory bag(${p.max});
            std::string item;

            while (std::cin >> item && item != "klar") {
                if (bag.add(item)) {
                    std::cout << "Lade till " << item << ".\n";
                } else {
                    std::cout << "Ryggsäcken är full.\n";
                }
            }
            bag.print();
            return 0;
        }`,
    },
    tests: (p) => {
      const run = (list: string[]) => {
        const kept = list.slice(0, p.max);
        return [...list.map((x, i) => (i < p.max ? `Lade till ${x}.` : 'Ryggsäcken är full.')), `Du har ${kept.length} saker:`, ...kept.map((x, i) => `${i + 1}. ${x}`)].join('\n');
      };
      const full = seq(1, p.max + 1).map((i) => `sak${i}`);
      return [{ name: 'Två saker', stdin: 'svard\nskold\nklar', expected: run(['svard', 'skold']) }, { name: 'Tom ryggsäck', stdin: 'klar', expected: run([]) }, { name: 'En för mycket', stdin: [...full, 'klar'].join('\n'), expected: run(full) }];
    },
    pros: {
      A: { bra: 'Visar hela flödet: läs, kontrollera, lägg till, skriv ut.', mindre: 'Kontrollen av hur många som får plats måste upprepas om du lägger till saker på fler ställen.' },
      B: { bra: 'laggTill svarar true eller false, så main avgör vad som ska hända.', mindre: 'Vem som helst kan fortfarande köra items.push_back direkt.' },
      C: { bra: 'Listan är private. Det går inte att stoppa i för många saker, hur koden än används.', mindre: 'Mer kod för samma resultat.' },
    },
    tweaks: ['Lägg till ordet tabort som tar bort den sista saken.', 'Hindra att samma sak läggs in två gånger.', 'Vad händer om loopen har <= items.size()?'],
  },
  {
    id: 'rustning', title: 'Skada efter rustning', words: 'skada rustning armor armour damage reducera beräkna försvar attack minus sköld', idea: 'En uträkning med ett lägsta värde.',
    params: [N('minst', 'Lägsta skada', 1, 0, 50, /minst|lägst/i)],
    code: {
      A: (p) => head() + cpp`
        int main() {
            int attack;
            int armor;
            cin >> attack >> armor;

            int damage = attack - armor;
            if (damage < ${p.minst}) {
                damage = ${p.minst};
            }
            cout << "Skada: " << damage << endl;
            return 0;
        }`,
      B: (p) => head() + cpp`
        int beraknaSkada(int attack, int armor) {
            int damage = attack - armor;
            if (damage < ${p.minst}) {
                return ${p.minst};
            }
            return damage;
        }

        int main() {
            int attack;
            int armor;
            cin >> attack >> armor;
            cout << "Skada: " << beraknaSkada(attack, armor) << endl;
            return 0;
        }`,
      C: (p) => '#include <algorithm>\n#include <iostream>\n\n' + cpp`
        constexpr int kMinDamage = ${p.minst};

        constexpr int damageAfterArmor(int attack, int armor) {
            return std::max(kMinDamage, attack - armor);
        }

        // Kontrolleras redan när koden kompileras.
        static_assert(damageAfterArmor(0, 10) == kMinDamage);

        int main() {
            int attack = 0;
            int armor = 0;
            if (!(std::cin >> attack >> armor)) {
                std::cerr << "Skriv två heltal.\n";
                return 1;
            }
            std::cout << "Skada: " << damageAfterArmor(attack, armor) << "\n";
            return 0;
        }`,
    },
    tests: (p) => [[50, 12], [10, 30], [20, 20]].map(([a, r], i) => ({ name: ['Vanlig träff', 'Rustningen är starkare', 'Lika starka'][i], stdin: `${a} ${r}`, expected: `Skada: ${Math.max(p.minst, a - r)}` })),
    pros: {
      A: { bra: 'Uträkningen läses rad för rad.', mindre: 'Går bara att använda på ett ställe.' },
      B: { bra: 'Funktionen kan testas och användas för både spelare och fiender.', mindre: 'Två return kan vara ovant.' },
      C: { bra: 'En rad med max, och reglerna kontrolleras redan vid kompileringen.', mindre: 'constexpr och static_assert är nya begrepp.' },
    },
    tweaks: ['Låt rustningen ta bort hälften av skadan i stället.', 'Lägg till en kritisk träff som dubblar attack.', 'Ta bort if-satsen. Vad händer när rustningen är starkare än attacken?'],
  },
  {
    id: 'meny', title: 'Meny som upprepas', words: 'meny huvudmeny val menysystem välj alternativ switch spela avsluta', idea: 'En loop som visar menyn tills spelaren väljer att avsluta.',
    params: [],
    code: {
      A: () => head() + cpp`
        int main() {
            char val = ' ';
            while (val != 'q') {
                cout << "s = spela, h = hjälp, q = avsluta" << endl;
                if (!(cin >> val)) {
                    break;
                }
                if (val == 's') {
                    cout << "Spelet startar." << endl;
                } else if (val == 'h') {
                    cout << "Skriv en bokstav och tryck Enter." << endl;
                } else if (val == 'q') {
                    cout << "Hej då!" << endl;
                } else {
                    cout << "Ogiltigt val." << endl;
                }
            }
            return 0;
        }`,
      B: () => head() + cpp`
        char lasVal() {
            char val = 'q';
            cout << "s = spela, h = hjälp, q = avsluta" << endl;
            cin >> val;
            return val;
        }

        int main() {
            char val;
            do {
                val = lasVal();
                switch (val) {
                    case 's':
                        cout << "Spelet startar." << endl;
                        break;
                    case 'h':
                        cout << "Skriv en bokstav och tryck Enter." << endl;
                        break;
                    case 'q':
                        cout << "Hej då!" << endl;
                        break;
                    default:
                        cout << "Ogiltigt val." << endl;
                }
            } while (val != 'q');
            return 0;
        }`,
      C: () => '#include <functional>\n#include <iostream>\n#include <map>\n#include <string>\n\n' + cpp`
        struct MenuItem {
            std::string label;
            std::function<void()> action;
        };

        int main() {
            bool running = true;
            const std::map<char, MenuItem> menu = {
                {'s', {"spela", [] { std::cout << "Spelet startar.\n"; }}},
                {'h', {"hjälp", [] { std::cout << "Skriv en bokstav och tryck Enter.\n"; }}},
                {'q', {"avsluta", [&running] { std::cout << "Hej då!\n"; running = false; }}},
            };

            while (running) {
                std::cout << "s = spela, h = hjälp, q = avsluta\n";
                char choice;
                if (!(std::cin >> choice)) {
                    break;
                }
                const auto found = menu.find(choice);
                if (found == menu.end()) {
                    std::cout << "Ogiltigt val.\n";
                } else {
                    found->second.action();
                }
            }
            return 0;
        }`,
    },
    tests: () => {
      const m = 's = spela, h = hjälp, q = avsluta';
      return [{ name: 'Alla val', stdin: 's\nh\nx\nq', expected: [m, 'Spelet startar.', m, 'Skriv en bokstav och tryck Enter.', m, 'Ogiltigt val.', m, 'Hej då!'].join('\n') }, { name: 'Avsluta direkt', stdin: 'q', expected: `${m}\nHej då!` }];
    },
    pros: {
      A: { bra: 'Bara while och if. Du kan bygga den helt själv.', mindre: 'Lång if-kedja när menyn växer.' },
      B: { bra: 'switch passar när alla val är enstaka tecken, och do-while visar menyn minst en gång.', mindre: 'Glömmer du break körs nästa fall också.' },
      C: { bra: 'Varje val är en rad i en tabell. Samma idé som när Unreal kopplar en knapp till en funktion.', mindre: 'map, lambda och function är mycket på en gång.' },
    },
    tweaks: ['Lägg till r = resultat.', 'Godta även stora bokstäver.', 'Byt != mot == i loopens villkor. Hur många gånger visas menyn?'],
  },
  {
    id: 'medel', title: 'Medelvärde', words: 'medelvärde medel snitt genomsnitt average summa poäng tal räkna ihop', idea: 'Summera i en loop och dela rätt.',
    params: [N('antal', 'Antal tal', 3, 1, 20, /antal|stycken|\d+\s*(tal|poäng|värden)/i)],
    code: {
      A: (p) => head() + cpp`
        int main() {
            double summa = 0;
            for (int i = 0; i < ${p.antal}; i++) {
                double tal;
                cin >> tal;
                summa += tal;
            }
            cout << "Medel: " << summa / ${p.antal} << endl;
            return 0;
        }`,
      B: (p) => head('vector') + cpp`
        double medel(const vector<double>& tal) {
            if (tal.empty()) {
                return 0;
            }
            double summa = 0;
            for (double t : tal) {
                summa += t;
            }
            return summa / tal.size();
        }

        int main() {
            vector<double> tal(${p.antal});
            for (double& t : tal) {
                cin >> t;
            }
            cout << "Medel: " << medel(tal) << endl;
            return 0;
        }`,
      C: (p) => '#include <iostream>\n#include <numeric>\n#include <optional>\n#include <vector>\n\n' + cpp`
        std::optional<double> average(const std::vector<double>& values) {
            if (values.empty()) {
                return std::nullopt;
            }
            return std::accumulate(values.begin(), values.end(), 0.0) / values.size();
        }

        int main() {
            std::vector<double> values(${p.antal});
            for (double& v : values) {
                std::cin >> v;
            }
            if (const auto result = average(values)) {
                std::cout << "Medel: " << *result << "\n";
            } else {
                std::cout << "Inga värden.\n";
            }
            return 0;
        }`,
    },
    tests: (p) => {
      const a = seq(1, p.antal);
      const b = a.map(() => 4);
      const f = (x: number[]) => `Medel: ${Number((x.reduce((s, v) => s + v, 0) / x.length).toPrecision(6))}`;
      return [{ name: 'Olika tal', stdin: a.join(' '), expected: f(a) }, { name: 'Alla lika', stdin: b.join(' '), expected: f(b) }];
    },
    pros: {
      A: { bra: 'Kort, och double gör att decimalerna är kvar.', mindre: 'Talen sparas inte, så du kan inte använda dem igen.' },
      B: { bra: 'Funktionen klarar listor av valfri längd, även tomma.', mindre: 'Två loopar i stället för en.' },
      C: { bra: 'optional gör det tydligt att det kanske inte finns något svar.', mindre: 'accumulate med 0 i stället för 0.0 ger heltal. En klassisk fälla.' },
    },
    tweaks: ['Byt double mot int och testa med 1 och 2.', 'Skriv också ut det största talet.', 'Låt användaren säga hur många tal det blir.'],
  },
  {
    id: 'gissa', title: 'Gissa talet', words: 'gissa gissning hemligt tal högre lägre number guess försök', idea: 'Jämför, ge en ledtråd och försök igen.',
    params: [N('hemligt', 'Hemligt tal', 42, 1, 999, /hemligt[^.\d]*|talet[^.\d]*/i), N('forsok', 'Antal försök', 5, 1, 20, /försök|gånger|chans/i)],
    code: {
      A: (p) => head() + cpp`
        int main() {
            int hemligt = ${p.hemligt};
            int gissning = 0;
            int forsok = 0;

            while (gissning != hemligt && forsok < ${p.forsok}) {
                cout << "Gissa: " << endl;
                if (!(cin >> gissning)) {
                    break;
                }
                forsok++;
                if (gissning < hemligt) {
                    cout << "Högre!" << endl;
                } else if (gissning > hemligt) {
                    cout << "Lägre!" << endl;
                }
            }

            if (gissning == hemligt) {
                cout << "Rätt på " << forsok << " försök!" << endl;
            } else {
                cout << "Slut på försök. Talet var " << hemligt << "." << endl;
            }
            return 0;
        }`,
      B: (p) => head() + cpp`
        bool kontrollera(int gissning, int hemligt) {
            if (gissning == hemligt) {
                return true;
            }
            cout << (gissning < hemligt ? "Högre!" : "Lägre!") << endl;
            return false;
        }

        int main() {
            const int HEMLIGT = ${p.hemligt};
            const int MAX = ${p.forsok};

            for (int forsok = 1; forsok <= MAX; forsok++) {
                int gissning;
                cout << "Gissa: " << endl;
                if (!(cin >> gissning)) {
                    break;
                }
                if (kontrollera(gissning, HEMLIGT)) {
                    cout << "Rätt på " << forsok << " försök!" << endl;
                    return 0;
                }
            }
            cout << "Slut på försök. Talet var " << HEMLIGT << "." << endl;
            return 0;
        }`,
      C: (p) => '#include <iostream>\n\n' + cpp`
        enum class Hint { Higher, Lower, Correct };

        class GuessGame {
        public:
            GuessGame(int secret, int maxTries) : secret(secret), maxTries(maxTries) {}

            Hint guess(int value) {
                tries++;
                if (value == secret) return Hint::Correct;
                return value < secret ? Hint::Higher : Hint::Lower;
            }

            bool hasTriesLeft() const { return tries < maxTries; }
            int getTries() const { return tries; }
            int reveal() const { return secret; }

        private:
            int secret;
            int maxTries;
            int tries = 0;
        };

        int main() {
            GuessGame game(${p.hemligt}, ${p.forsok});
            int value;

            while (game.hasTriesLeft()) {
                std::cout << "Gissa: \n";
                if (!(std::cin >> value)) break;

                switch (game.guess(value)) {
                    case Hint::Higher: std::cout << "Högre!\n"; break;
                    case Hint::Lower: std::cout << "Lägre!\n"; break;
                    case Hint::Correct:
                        std::cout << "Rätt på " << game.getTries() << " försök!\n";
                        return 0;
                }
            }
            std::cout << "Slut på försök. Talet var " << game.reveal() << ".\n";
            return 0;
        }`,
    },
    tests: (p) => [
      { name: 'Rätt direkt', stdin: String(p.hemligt), expected: 'Gissa:\nRätt på 1 försök!' },
      { name: 'Slut på försök', stdin: Array(p.forsok).fill(p.hemligt + 1).join('\n'), expected: [...Array(p.forsok).fill('Gissa:\nLägre!'), `Slut på försök. Talet var ${p.hemligt}.`].join('\n') },
      ...(p.forsok > 1 ? [{ name: 'För lågt, sedan rätt', stdin: `${p.hemligt - 1}\n${p.hemligt}`, expected: 'Gissa:\nHögre!\nGissa:\nRätt på 2 försök!' }] : []),
    ],
    pros: {
      A: { bra: 'Två villkor i loopen visar båda sätten den kan ta slut på.', mindre: 'Vinst avgörs två gånger: i loopen och efteråt.' },
      B: { bra: 'for passar, eftersom det högsta antalet försök är känt.', mindre: 'return mitt i main kan vara lätt att missa.' },
      C: { bra: 'Spelets regler vet inget om skärmen. De går att flytta till Unreal oförändrade.', mindre: 'Mycket kod för ett litet spel.' },
    },
    tweaks: ['Säg "Nära!" när gissningen är högst 3 ifrån.', 'Vad händer om du byter && mot || i while?', 'Räkna inte ogiltiga gissningar under 1 som försök.'],
  },
  {
    id: 'xp', title: 'XP och nivåer', words: 'xp level nivå levla erfarenhet erfarenhetspoäng level-up progression', idea: 'En while-loop som kan ge flera nivåer på en gång.',
    params: [N('grans', 'XP per nivå', 100, 10, 5000, /per nivå|gräns|kostar|kräver/i)],
    code: {
      A: (p) => head() + cpp`
        int main() {
            int level = 1;
            int xp;
            cin >> xp;

            while (xp >= ${p.grans}) {
                xp -= ${p.grans};
                level++;
                cout << "Ny nivå: " << level << endl;
            }
            cout << "Nivå " << level << ", " << xp << " xp" << endl;
            return 0;
        }`,
      B: (p) => head() + cpp`
        struct Player {
            int level = 1;
            int xp = 0;
        };

        void gainXp(Player& player, int amount) {
            player.xp += amount;
            while (player.xp >= ${p.grans}) {
                player.xp -= ${p.grans};
                player.level++;
                cout << "Ny nivå: " << player.level << endl;
            }
        }

        int main() {
            Player player;
            int amount;
            cin >> amount;
            gainXp(player, amount);
            cout << "Nivå " << player.level << ", " << player.xp << " xp" << endl;
            return 0;
        }`,
      C: (p) => '#include <functional>\n#include <iostream>\n#include <utility>\n\n' + cpp`
        class Progression {
        public:
            using LevelUpHandler = std::function<void(int)>;

            explicit Progression(LevelUpHandler onLevelUp) : onLevelUp(std::move(onLevelUp)) {}

            void gain(int amount) {
                if (amount <= 0) return;
                xp += amount;
                while (xp >= kXpPerLevel) {
                    xp -= kXpPerLevel;
                    onLevelUp(++level);
                }
            }

            int getLevel() const { return level; }
            int getXp() const { return xp; }

        private:
            static constexpr int kXpPerLevel = ${p.grans};
            LevelUpHandler onLevelUp;
            int level = 1;
            int xp = 0;
        };

        int main() {
            Progression progress([](int level) { std::cout << "Ny nivå: " << level << "\n"; });
            int amount = 0;
            std::cin >> amount;
            progress.gain(amount);
            std::cout << "Nivå " << progress.getLevel() << ", " << progress.getXp() << " xp\n";
            return 0;
        }`,
    },
    tests: (p) => [p.grans - 1, p.grans, p.grans * 2 + 5].map((x, i) => ({ name: ['Strax under gränsen', 'Exakt på gränsen', 'Två nivåer på en gång'][i], stdin: String(x), expected: [...seq(1, Math.max(1, Math.floor(x / p.grans))).filter(() => x >= p.grans).map((l) => `Ny nivå: ${l + 1}`), `Nivå ${1 + Math.floor(x / p.grans)}, ${x % p.grans} xp`].join('\n') })),
    pros: {
      A: { bra: 'while i stället för if gör att man kan gå upp flera nivåer.', mindre: 'Fungerar bara en gång, i main.' },
      B: { bra: 'Level och xp hör ihop i en struct, och Player& ändrar originalet.', mindre: 'Vem som helst kan ändra player.level direkt.' },
      C: { bra: 'Klassen meddelar när något händer. Så fungerar händelser (delegates) i Unreal.', mindre: 'function och lambda är nya begrepp.' },
    },
    tweaks: ['Byt while mot if och testa med mycket xp.', 'Låt varje nivå kosta mer än den förra.', 'Stoppa vid nivå 10.'],
  },
  {
    id: 'inloggning', title: 'Kod med begränsade försök', words: 'inloggning lösenord pinkod pin dörr kista lås försök hemlig kod password login', idea: 'Räkna försök och lämna loopen i tid.',
    params: [N('kod', 'Rätt kod', 1234, 0, 9999, /kod\w*[^.\d]*|pin\w*[^.\d]*|lösenord\w*[^.\d]*/i), N('forsok', 'Antal försök', 3, 1, 10, /försök|gånger|chans/i)],
    code: {
      A: (p) => head() + cpp`
        int main() {
            int kod;
            int kvar = ${p.forsok};
            bool oppen = false;

            while (kvar > 0 && !oppen) {
                cout << "Kod: " << endl;
                if (!(cin >> kod)) {
                    break;
                }
                if (kod == ${p.kod}) {
                    oppen = true;
                } else {
                    kvar--;
                    cout << "Fel. Försök kvar: " << kvar << endl;
                }
            }

            if (oppen) {
                cout << "Kistan öppnas." << endl;
            } else {
                cout << "Låset är spärrat." << endl;
            }
            return 0;
        }`,
      B: (p) => head() + cpp`
        bool provaLas(int rattKod, int forsok) {
            while (forsok > 0) {
                int kod;
                cout << "Kod: " << endl;
                if (!(cin >> kod)) {
                    return false;
                }
                if (kod == rattKod) {
                    return true;
                }
                forsok--;
                cout << "Fel. Försök kvar: " << forsok << endl;
            }
            return false;
        }

        int main() {
            if (provaLas(${p.kod}, ${p.forsok})) {
                cout << "Kistan öppnas." << endl;
            } else {
                cout << "Låset är spärrat." << endl;
            }
            return 0;
        }`,
      C: (p) => '#include <iostream>\n\n' + cpp`
        class Lock {
        public:
            Lock(int code, int maxAttempts) : code(code), attemptsLeft(maxAttempts) {}

            bool tryOpen(int attempt) {
                if (isBlocked()) return false;
                open = attempt == code;
                if (!open) attemptsLeft--;
                return open;
            }

            bool isOpen() const { return open; }
            bool isBlocked() const { return attemptsLeft <= 0; }
            int getAttemptsLeft() const { return attemptsLeft; }

        private:
            int code;
            int attemptsLeft;
            bool open = false;
        };

        int main() {
            Lock chest(${p.kod}, ${p.forsok});
            int attempt;

            while (!chest.isOpen() && !chest.isBlocked()) {
                std::cout << "Kod: \n";
                if (!(std::cin >> attempt)) break;
                if (!chest.tryOpen(attempt)) {
                    std::cout << "Fel. Försök kvar: " << chest.getAttemptsLeft() << "\n";
                }
            }
            std::cout << (chest.isOpen() ? "Kistan öppnas.\n" : "Låset är spärrat.\n");
            return 0;
        }`,
    },
    tests: (p) => {
      const bad = p.kod === 1 ? 2 : 1;
      return [
        { name: 'Rätt direkt', stdin: String(p.kod), expected: 'Kod:\nKistan öppnas.' },
        { name: 'Alla försök fel', stdin: Array(p.forsok).fill(bad).join('\n'), expected: [...seq(p.forsok - 1, 0).map((k) => `Kod:\nFel. Försök kvar: ${k}`), 'Låset är spärrat.'].join('\n') },
      ];
    },
    pros: {
      A: { bra: 'bool oppen berättar i klartext varför loopen slutade.', mindre: 'Två variabler styr loopen.' },
      B: { bra: 'return true lämnar både loopen och funktionen. Ingen extra bool behövs.', mindre: 'Utskrifter och regler är blandade.' },
      C: { bra: 'Låset kan inte öppnas efter spärr, även om någon glömmer kontrollen utanför.', mindre: 'Mer kod att läsa.' },
    },
    tweaks: ['Ge en ledtråd när det är ett försök kvar.', 'Vad händer om kvar-- står före if?', 'Låt kistan innehålla 50 guld.'],
  },
  {
    id: 'vagor', title: 'Fiendevågor', words: 'våg vågor wave waves fiender spawn runda rundor nästlad loop', idea: 'En loop i en loop: vågor och fiender.',
    params: [N('vagor', 'Antal vågor', 3, 1, 10, /våg\w*|wave\w*|rund\w*/i), N('okning', 'Fler fiender per våg', 2, 1, 5, /per våg|öka/i)],
    code: {
      A: (p) => head() + cpp`
        int main() {
            int total = 0;
            for (int wave = 1; wave <= ${p.vagor}; wave++) {
                cout << "Våg " << wave << ": ";
                for (int enemy = 1; enemy <= wave * ${p.okning}; enemy++) {
                    cout << "X";
                    total++;
                }
                cout << endl;
            }
            cout << "Totalt: " << total << " fiender" << endl;
            return 0;
        }`,
      B: (p) => head() + cpp`
        int fienderIVag(int wave) {
            return wave * ${p.okning};
        }

        void ritaVag(int wave) {
            cout << "Våg " << wave << ": ";
            for (int i = 0; i < fienderIVag(wave); i++) {
                cout << "X";
            }
            cout << endl;
        }

        int main() {
            int total = 0;
            for (int wave = 1; wave <= ${p.vagor}; wave++) {
                ritaVag(wave);
                total += fienderIVag(wave);
            }
            cout << "Totalt: " << total << " fiender" << endl;
            return 0;
        }`,
      C: (p) => '#include <iostream>\n#include <string>\n#include <vector>\n\n' + cpp`
        struct Wave {
            int number;
            int enemies;
        };

        std::vector<Wave> buildWaves(int count, int perWave) {
            std::vector<Wave> waves;
            waves.reserve(count);
            for (int n = 1; n <= count; n++) {
                waves.push_back({n, n * perWave});
            }
            return waves;
        }

        int main() {
            int total = 0;
            for (const Wave& wave : buildWaves(${p.vagor}, ${p.okning})) {
                std::cout << "Våg " << wave.number << ": " << std::string(wave.enemies, 'X') << "\n";
                total += wave.enemies;
            }
            std::cout << "Totalt: " << total << " fiender\n";
            return 0;
        }`,
    },
    tests: (p) => [{ name: 'Alla vågor', stdin: '', expected: [...seq(1, p.vagor).map((w) => `Våg ${w}: ${'X'.repeat(w * p.okning)}`), `Totalt: ${(p.okning * p.vagor * (p.vagor + 1)) / 2} fiender`].join('\n') }],
    pros: {
      A: { bra: 'Visar tydligt hur den inre loopen körs klart varje varv i den yttre.', mindre: 'Två räknare att hålla isär.' },
      B: { bra: 'Regeln för antal fiender står i en egen funktion och är lätt att ändra.', mindre: 'Funktionen anropas onödigt ofta i loopen.' },
      C: { bra: 'Vågorna är data. De skulle kunna komma från en fil eller en DataTable i Unreal.', mindre: 'Skapar en lista som bara används en gång.' },
    },
    tweaks: ['Låt var tredje våg ha en boss, B.', 'Flytta int total = 0 in i den yttre loopen. Vad blir summan?', 'Halvera antalet fiender med heltalsdivision.'],
  },
  {
    id: 'dryck', title: 'Läkedryck med tak', words: 'läkedryck potion läka heal hälsa max hp dryck cap tak', idea: 'Ändra ett värde utan att gå över gränsen.',
    params: [N('max', 'Högsta hp', 100, 10, 1000, /max|högst|tak/i), N('lak', 'Läker', 30, 1, 500, /läk\w*[^.\d]*|heal\w*[^.\d]*/i)],
    code: {
      A: (p) => head() + cpp`
        int main() {
            int hp;
            cin >> hp;

            hp += ${p.lak};
            if (hp > ${p.max}) {
                hp = ${p.max};
            }
            cout << "HP: " << hp << "/${p.max}" << endl;
            return 0;
        }`,
      B: (p) => head() + cpp`
        const int MAX_HP = ${p.max};

        void heal(int& hp, int amount) {
            hp += amount;
            if (hp > MAX_HP) {
                hp = MAX_HP;
            }
        }

        int main() {
            int hp;
            cin >> hp;
            heal(hp, ${p.lak});
            cout << "HP: " << hp << "/" << MAX_HP << endl;
            return 0;
        }`,
      C: (p) => '#include <algorithm>\n#include <iostream>\n\n' + cpp`
        class Health {
        public:
            Health(int current, int maximum) : maximum(maximum), current(std::clamp(current, 0, maximum)) {}

            void heal(int amount) { current = std::clamp(current + amount, 0, maximum); }
            int getCurrent() const { return current; }
            int getMaximum() const { return maximum; }

        private:
            int maximum;
            int current;
        };

        int main() {
            int start = 0;
            std::cin >> start;
            Health health(start, ${p.max});
            health.heal(${p.lak});
            std::cout << "HP: " << health.getCurrent() << "/" << health.getMaximum() << "\n";
            return 0;
        }`,
    },
    tests: (p) => [0, Math.max(0, p.max - p.lak), p.max - 1].map((h, i) => ({ name: ['Från noll', 'Precis till taket', 'Över taket'][i], stdin: String(h), expected: `HP: ${Math.min(p.max, h + p.lak)}/${p.max}` })),
    pros: {
      A: { bra: 'Två steg: öka, sedan begränsa.', mindre: `Högsta värdet står på flera ställen.` },
      B: { bra: 'int& gör att funktionen ändrar spelarens riktiga hp.', mindre: 'Skriver du int utan & händer ingenting.' },
      C: { bra: 'hp kan aldrig hamna utanför 0 till max. Så byggs en Health-komponent i Unreal.', mindre: 'clamp och konstruktorns lista är nya begrepp.' },
    },
    tweaks: ['Ta bort & i heal. Vad skrivs ut då?', 'Låt drycken läka procent i stället.', 'Skriv ut hur mycket som faktiskt läktes.'],
  },
];

export interface Match {
  template: Template;
  params: P;
  /** Ord i beskrivningen som avgjorde valet. */
  because: string[];
}

export const defaults = (t: Template): P => Object.fromEntries(t.params.map((x) => [x.key, x.value]));

export function clampParams(t: Template, p: P): P {
  const out = Object.fromEntries(t.params.map((x) => [x.key, Math.min(x.max, Math.max(x.min, Math.round(Number.isFinite(p[x.key]) ? p[x.key] : x.value)))]));
  return !t.valid || t.valid(out) ? out : defaults(t);
}

/** Plockar tal ur beskrivningen: "fienden har 60 hp" ger fiende = 60. */
export function readParams(t: Template, text: string): P {
  const p = defaults(t);
  const range = text.match(/(\d+)\s*(?:till|→|->|–|-)\s*(\d+)/);
  if (t.id === 'nedrakning' && range) return clampParams(t, { fran: Number(range[1]), till: Number(range[2]) });
  const used = new Set<number>();
  for (const x of t.params) {
    let best: { d: number; at: number; v: number } | null = null;
    for (const m of text.matchAll(/\d+/g)) {
      if (used.has(m.index)) continue;
      const near = text.slice(Math.max(0, m.index - 28), m.index + m[0].length + 14);
      const local = Math.min(28, m.index);
      for (const k of near.matchAll(new RegExp(x.near.source, 'gi'))) {
        const d = k.index < local ? local - (k.index + k[0].length) : k.index - local - m[0].length;
        if (!best || Math.abs(d) < best.d) best = { d: Math.abs(d), at: m.index, v: Number(m[0]) };
      }
    }
    if (best) {
      p[x.key] = best.v;
      used.add(best.at);
    }
  }
  return clampParams(t, p);
}

/** Väljer mall efter orden i beskrivningen. Tom lista när inget passar: då ska appen säga det. */
export function matchTemplates(text: string): Match[] {
  const w = [...new Set(tokens(text))];
  const generic = new Set(['loop', 'while', 'skapa', 'gör', 'program', 'visa', 'enkel', 'enkelt', 'spelare', 'start']);
  return TEMPLATES.map((template) => {
    const keys = tokens(`${template.words} ${template.title}`);
    const because = w.filter((x) => x.length > 2 && keys.some((k) => k === x || (x.length > 4 && k.length > 3 && (x.startsWith(k) || k.startsWith(x)))));
    const score = because.reduce((n, x) => n + (generic.has(x) ? 0.3 : 1), 0);
    return { template, params: readParams(template, text), because, score };
  })
    .filter((m) => m.score >= 1)
    .sort((a, b) => b.score - a.score)
    .map(({ score: _s, ...m }) => m);
}

export type CodeStatus = 'ej-testad' | 'kompilerad' | 'exempel' | 'godkand' | 'felaktig' | 'ej-verifierbar';
export const STATUS_LABEL: Record<CodeStatus, { label: string; tone: string }> = {
  'ej-testad': { label: 'Genererad, ej testad', tone: '' },
  kompilerad: { label: 'Kompilerad', tone: 'accent' },
  exempel: { label: 'Testad med exempelvärden', tone: 'accent' },
  godkand: { label: 'Godkänd i alla testfall', tone: 'good' },
  felaktig: { label: 'Felaktig', tone: 'bad' },
  'ej-verifierbar': { label: 'Går inte att verifiera i appen', tone: 'warn' },
};
