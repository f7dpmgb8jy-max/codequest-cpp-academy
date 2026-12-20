// Referenslösningar till projekten. De ligger bara i testmappen, så de kommer aldrig med
// i appen: projekten ska byggas självständigt utan färdig lösning.
import { cpp } from '../../src/content/helpers';

export const PROJECT_SOLUTIONS: Record<string, string> = {
  'p-kingdom': cpp`
    #include <iostream>
    #include <string>
    using namespace std;

    int main() {
        string name;
        int hp = 100;
        const int MAX_HP = 100;
        int gold = 20;
        int attack = 8;
        int day = 1;
        int explorations = 0;
        bool gameOver = false;

        cin >> name;
        cout << "Välkommen till Kungariket, " << name << "!" << endl;
        cout << "HP: " << hp << "/" << MAX_HP << " | Guld: " << gold << " | Attack: " << attack << " | Dag: " << day << endl;

        char choice;
        while (!gameOver && cin >> choice) {
            if (choice == 's' || choice == 'S') {
                cout << "HP: " << hp << "/" << MAX_HP << " | Guld: " << gold << " | Attack: " << attack << " | Dag: " << day << endl;
            } else if (choice == 'v' || choice == 'V') {
                hp += 25;
                if (hp > MAX_HP) {
                    hp = MAX_HP;
                }
                day++;
                cout << "Du vilar. HP: " << hp << "/" << MAX_HP << endl;
            } else if (choice == 'b' || choice == 'B') {
                cout << "1. Läkedryck (10 guld)  2. Bättre svärd (25 guld)  0. Lämna" << endl;
                int item;
                cin >> item;
                if (item == 1) {
                    if (gold >= 10) {
                        gold -= 10;
                        hp += 30;
                        if (hp > MAX_HP) {
                            hp = MAX_HP;
                        }
                        cout << "Du köpte en läkedryck. HP: " << hp << "/" << MAX_HP << endl;
                    } else {
                        cout << "Du har inte råd." << endl;
                    }
                } else if (item == 2) {
                    if (gold >= 25) {
                        gold -= 25;
                        attack += 4;
                        cout << "Du köpte ett bättre svärd. Attack: " << attack << endl;
                    } else {
                        cout << "Du har inte råd." << endl;
                    }
                } else if (item == 0) {
                    cout << "Du lämnar butiken." << endl;
                } else {
                    cout << "Ogiltigt val" << endl;
                }
            } else if (choice == 'u' || choice == 'U') {
                explorations++;
                if (explorations % 2 == 0) {
                    gold += 15;
                    cout << "Du hittar en kista med 15 guld!" << endl;
                } else {
                    string enemy = "Goblin";
                    int enemyHp = 20;
                    int enemyDamage = 4;
                    int reward = 10;
                    if (explorations == 3) {
                        enemy = "Varg";
                        enemyHp = 30;
                        enemyDamage = 7;
                        reward = 20;
                    } else if (explorations >= 5) {
                        enemy = "Troll";
                        enemyHp = 60;
                        enemyDamage = 15;
                        reward = 50;
                    }
                    cout << "Fiende: " << enemy << " (HP: " << enemyHp << ")" << endl;
                    char action;
                    while (hp > 0 && enemyHp > 0 && cin >> action) {
                        if (action == 'a' || action == 'A') {
                            enemyHp -= attack;
                            if (enemyHp < 0) {
                                enemyHp = 0;
                            }
                            cout << "Du slår " << enemy << ". " << enemy << " HP: " << enemyHp << endl;
                            if (enemyHp > 0) {
                                hp -= enemyDamage;
                                if (hp < 0) {
                                    hp = 0;
                                }
                                cout << enemy << " slår dig. Din HP: " << hp << endl;
                            }
                        } else if (action == 'f' || action == 'F') {
                            cout << "Du flyr!" << endl;
                            break;
                        } else {
                            cout << "Ogiltigt val" << endl;
                        }
                    }
                    if (enemyHp == 0) {
                        gold += reward;
                        cout << "Du besegrade " << enemy << " och får " << reward << " guld!" << endl;
                        if (enemy == "Troll") {
                            cout << "Du har räddat Kungariket!" << endl;
                            gameOver = true;
                        }
                    }
                    if (hp == 0) {
                        cout << "Du har fallit. Spelet är slut." << endl;
                        gameOver = true;
                    }
                }
            } else if (choice == 'q' || choice == 'Q') {
                cout << "Farväl, " << name << "!" << endl;
                break;
            } else {
                cout << "Ogiltigt val" << endl;
            }
        }
        cout << "Dagar i kungariket: " << day << endl;
        return 0;
    }`,

  'p-inventory': cpp`
    #include <iostream>
    #include <string>
    #include <vector>
    using namespace std;

    const int MAX_WEIGHT = 20;

    struct Item {
        string name;
        int value;
        int weight;
    };

    int totalWeight(const vector<Item>& items) {
        int sum = 0;
        for (const Item& it : items) {
            sum += it.weight;
        }
        return sum;
    }

    int totalValue(const vector<Item>& items) {
        int sum = 0;
        for (const Item& it : items) {
            sum += it.value;
        }
        return sum;
    }

    void printInventory(const vector<Item>& items) {
        if (items.empty()) {
            cout << "Inventariet är tomt." << endl;
        }
        for (int i = 0; i < (int)items.size(); i++) {
            cout << i + 1 << ". " << items[i].name << " - " << items[i].value << " guld, " << items[i].weight << " kg" << endl;
        }
        cout << "Totalt: " << totalValue(items) << " guld, " << totalWeight(items) << "/" << MAX_WEIGHT << " kg" << endl;
    }

    int main() {
        vector<Item> items;
        char cmd;
        while (cin >> cmd && cmd != 'q') {
            if (cmd == 'l') {
                Item it;
                cin >> it.name >> it.value >> it.weight;
                if (totalWeight(items) + it.weight > MAX_WEIGHT) {
                    cout << "För tungt! (" << totalWeight(items) << "/" << MAX_WEIGHT << " kg)" << endl;
                } else {
                    items.push_back(it);
                    cout << it.name << " lades till." << endl;
                }
            } else if (cmd == 'v') {
                printInventory(items);
            } else if (cmd == 't') {
                int n;
                cin >> n;
                if (n >= 1 && n <= (int)items.size()) {
                    cout << items[n - 1].name << " togs bort." << endl;
                    items.erase(items.begin() + (n - 1));
                } else {
                    cout << "Finns inte." << endl;
                }
            } else if (cmd == 'd') {
                if (items.empty()) {
                    cout << "Inventariet är tomt." << endl;
                } else {
                    int best = 0;
                    for (int i = 1; i < (int)items.size(); i++) {
                        if (items[i].value > items[best].value) {
                            best = i;
                        }
                    }
                    cout << "Dyrast: " << items[best].name << " (" << items[best].value << " guld)" << endl;
                }
            } else {
                cout << "Okänt kommando" << endl;
            }
        }
        cout << "Hejdå!" << endl;
        return 0;
    }`,

  'p-combat': cpp`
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

    int calcDamage(const Fighter& attacker, const Fighter& defender) {
        int dmg = attacker.attack - defender.defense;
        if (dmg < 1) {
            dmg = 1;
        }
        return dmg;
    }

    void applyDamage(Fighter& target, int dmg) {
        target.hp -= dmg;
        if (target.hp < 0) {
            target.hp = 0;
        }
    }

    int main() {
        Fighter hero = {"Hjälte", 50, 50, 9, 2, 2};
        vector<Fighter> enemies = {
            {"Goblin", 25, 25, 6, 1, 0},
            {"Orc", 40, 40, 9, 3, 0},
            {"Drake", 50, 50, 12, 4, 0},
        };
        for (Fighter& enemy : enemies) {
            cout << "Fiende: " << enemy.name << " (" << enemy.hp << " HP)" << endl;
            char action;
            while (hero.hp > 0 && enemy.hp > 0 && cin >> action) {
                bool defending = false;
                if (action == 'a') {
                    int dmg = calcDamage(hero, enemy);
                    applyDamage(enemy, dmg);
                    cout << hero.name << " gör " << dmg << " skada. " << enemy.name << ": " << enemy.hp << "/" << enemy.maxHp << endl;
                } else if (action == 'd') {
                    if (hero.potions == 0) {
                        cout << "Inga drycker kvar." << endl;
                        continue;
                    }
                    hero.potions--;
                    hero.hp += 20;
                    if (hero.hp > hero.maxHp) {
                        hero.hp = hero.maxHp;
                    }
                    cout << hero.name << " dricker en dryck. HP: " << hero.hp << "/" << hero.maxHp << " (" << hero.potions << " kvar)" << endl;
                } else if (action == 'f') {
                    defending = true;
                    cout << hero.name << " försvarar sig." << endl;
                } else {
                    cout << "Ogiltigt val" << endl;
                    continue;
                }
                if (enemy.hp > 0) {
                    int dmg = calcDamage(enemy, hero);
                    if (defending) {
                        dmg = dmg / 2;
                        if (dmg < 1) {
                            dmg = 1;
                        }
                    }
                    applyDamage(hero, dmg);
                    cout << enemy.name << " gör " << dmg << " skada. " << hero.name << ": " << hero.hp << "/" << hero.maxHp << endl;
                }
            }
            if (hero.hp == 0) {
                cout << hero.name << " har fallit mot " << enemy.name << "." << endl;
                return 0;
            }
            if (enemy.hp > 0) {
                return 0;
            }
            cout << enemy.name << " är besegrad!" << endl;
            hero.attack += 2;
            hero.hp += 15;
            if (hero.hp > hero.maxHp) {
                hero.hp = hero.maxHp;
            }
            cout << hero.name << " blir starkare! Attack: " << hero.attack << ", HP: " << hero.hp << "/" << hero.maxHp << endl;
        }
        cout << "Alla fiender besegrade!" << endl;
        return 0;
    }`,

  'p-dungeon': cpp`
    #include <iostream>
    #include <string>
    #include <vector>
    using namespace std;

    struct Room {
        string name;
        int north;
        int south;
        int east;
        int west;
        int gold;
        int danger;
        bool visited;
    };

    struct Player {
        int room;
        int hp;
        int gold;
    };

    void printExits(const Room& r) {
        cout << "Utgångar:";
        if (r.north != -1) cout << " norr";
        if (r.south != -1) cout << " söder";
        if (r.east != -1) cout << " öster";
        if (r.west != -1) cout << " väster";
        cout << endl;
    }

    // Returnerar false om spelet är slut.
    bool enterRoom(vector<Room>& rooms, Player& p, int index) {
        p.room = index;
        Room& r = rooms[index];
        cout << "Du är i: " << r.name << endl;
        if (!r.visited) {
            r.visited = true;
            if (r.gold > 0) {
                p.gold += r.gold;
                cout << "Du hittar " << r.gold << " guld! (Totalt: " << p.gold << ")" << endl;
            }
            if (r.danger > 0) {
                p.hp -= r.danger;
                if (p.hp < 0) p.hp = 0;
                cout << "Ett monster anfaller! Du förlorar " << r.danger << " HP. (HP: " << p.hp << ")" << endl;
                if (p.hp == 0) {
                    cout << "Du har fallit i fängelsehålan." << endl;
                    return false;
                }
            }
        }
        if (index == 5) {
            cout << "Du har hittat utgången med " << p.gold << " guld!" << endl;
            return false;
        }
        return true;
    }

    int main() {
        vector<Room> rooms = {
            {"Porthallen", -1, 3, 1, -1, 0, 0, false},
            {"Vaktrummet", -1, -1, 2, 0, 10, 0, false},
            {"Skattkammaren", -1, 5, -1, 1, 40, 15, false},
            {"Brunnen", 0, -1, 4, -1, 5, 0, false},
            {"Fängelsehålan", -1, -1, 5, 3, 0, 10, false},
            {"Utgången", 2, -1, -1, 4, 0, 0, false},
        };
        Player p = {0, 20, 0};
        enterRoom(rooms, p, 0);
        char cmd;
        bool running = true;
        while (running && cin >> cmd && cmd != 'q') {
            const Room& r = rooms[p.room];
            int next = -2;
            if (cmd == 'n') next = r.north;
            else if (cmd == 's') next = r.south;
            else if (cmd == 'o') next = r.east;
            else if (cmd == 'v') next = r.west;
            else if (cmd == 't') {
                cout << "Du är i: " << r.name << endl;
                printExits(r);
                continue;
            } else {
                cout << "Okänt kommando" << endl;
                continue;
            }
            if (next == -1) {
                cout << "Du kan inte gå dit." << endl;
            } else {
                running = enterRoom(rooms, p, next);
            }
        }
        return 0;
    }`,
  'p-oop': cpp`
    #include <iostream>
    #include <memory>
    #include <string>
    #include <vector>
    using namespace std;

    class Unit {
    protected:
        string name;
        int hp;

    public:
        Unit(string n, int h) : name(n), hp(h) {}
        virtual ~Unit() = default;
        string getName() const {
            return name;
        }
        int getHp() const {
            return hp;
        }
        bool alive() const {
            return hp > 0;
        }
        void takeDamage(int d) {
            hp -= d;
            if (hp < 0) {
                hp = 0;
            }
        }
        virtual int attack(int round) const = 0;
    };

    class Hero : public Unit {
    public:
        Hero() : Unit("Hjälte", 80) {}
        int attack(int round) const override {
            return 10;
        }
    };

    class Monster : public Unit {
    public:
        Monster(string n, int h) : Unit(n, h) {}
        virtual string type() const = 0;
    };

    class Goblin : public Monster {
    public:
        Goblin(string n, int h) : Monster(n, h) {}
        string type() const override {
            return "Goblin";
        }
        int attack(int round) const override {
            return 4;
        }
    };

    class Orc : public Monster {
    public:
        Orc(string n, int h) : Monster(n, h) {}
        string type() const override {
            return "Orc";
        }
        int attack(int round) const override {
            return 7;
        }
    };

    class Dragon : public Monster {
    public:
        Dragon(string n, int h) : Monster(n, h) {}
        string type() const override {
            return "Drake";
        }
        int attack(int round) const override {
            if (round % 3 == 0) {
                return 15;
            }
            return 6;
        }
    };

    int main() {
        int n;
        cin >> n;
        vector<unique_ptr<Monster>> arena;
        for (int i = 0; i < n; i++) {
            char t;
            string name;
            int h;
            cin >> t >> name >> h;
            if (t == 'g') {
                arena.push_back(make_unique<Goblin>(name, h));
            } else if (t == 'o') {
                arena.push_back(make_unique<Orc>(name, h));
            } else {
                arena.push_back(make_unique<Dragon>(name, h));
            }
        }
        cout << "Arena: " << arena.size() << " monster" << endl;
        for (const auto& m : arena) {
            cout << m->type() << " " << m->getName() << " (" << m->getHp() << " HP)" << endl;
        }

        Hero hero;
        int round = 1;
        for (const auto& m : arena) {
            while (hero.alive() && m->alive()) {
                m->takeDamage(hero.attack(round));
                cout << "Runda " << round << ": Hjälte slår " << m->getName() << " (" << m->getHp() << " kvar)" << endl;
                if (m->alive()) {
                    int d = m->attack(round);
                    hero.takeDamage(d);
                    cout << m->getName() << " slår tillbaka: " << d << " skada (" << hero.getHp() << " kvar)" << endl;
                } else {
                    cout << m->getName() << " är besegrad!" << endl;
                }
                round++;
            }
            if (!hero.alive()) {
                cout << "Hjälte föll mot " << m->getName() << "." << endl;
                return 0;
            }
        }
        cout << "Seger! Hjälte har " << hero.getHp() << " HP kvar." << endl;
        return 0;
    }`,
};
