// Nivå 5, del 2: spelsystem i Unreal (Character, Enhanced Input, komponenter för liv,
// interaktion, inventory och uppdrag). Unreal-kod körs aldrig i appen: den förekommer bara i
// flerval, luckor och sortering utan output. Övningar som körs är vanlig C++ som efterliknar mönstret.
import type { Module } from '../types';
import { cpp, REQ } from '../helpers';
import m30a from '../lessons/m30-1.md?raw';
import m30b from '../lessons/m30-2.md?raw';

export const m30: Module = {
  id: 'm30',
  level: 5,
  number: 30,
  title: 'Spelsystem i Unreal',
  topic: 'unrealpraktik',
  summary: 'Character och Enhanced Input, Health Component med event, interaktion via interface, inventory och uppdrag.',
  lessons: [
    { id: 'm30-l1', title: 'Character och Enhanced Input', minutes: 18, body: m30a },
    { id: 'm30-l2', title: 'Spelsystem som komponenter', minutes: 20, body: m30b },
  ],
  exercises: [
    {
      id: 'm30-e01',
      kind: 'mcq',
      topic: 'unrealpraktik',
      difficulty: 1,
      title: 'Enhanced Input: vad är vad?',
      goal: 'Skilja på Input Action och Input Mapping Context.',
      prompt: 'Du vill att både W och vänster spak ska få karaktären att gå framåt. Var bestämmer du vilka knappar som hör till rörelsen?',
      options: ['I Input Mapping Context (en asset)', 'I Input Action-assetens namn', 'I funktionen Move i C++', 'I Tick'],
      correct: [0],
      explanation: 'Input Action beskriver vad spelaren vill göra (IA_Move). Mapping Context kopplar knappar till actions. C++ binder bara action till funktion.',
    },
    {
      id: 'm30-e02',
      kind: 'mcq',
      topic: 'unrealpraktik',
      difficulty: 2,
      title: 'Started eller Triggered?',
      goal: 'Välja rätt ETriggerEvent.',
      prompt: 'Vilka bindningar är rimliga?',
      options: [
        'Rörelse med `ETriggerEvent::Triggered`',
        'Hopp med `ETriggerEvent::Started`',
        'Hopp med `ETriggerEvent::Triggered` så att det känns snabbare',
        'Interaktion (E) med `ETriggerEvent::Started`',
      ],
      correct: [0, 1, 3],
      explanation: 'Triggered körs varje bildruta medan knappen hålls in – bra för rörelse, dåligt för engångshandlingar som hopp och interaktion.',
    },
    {
      id: 'm30-e03',
      kind: 'fill',
      topic: 'unrealpraktik',
      also: ['pekare'],
      difficulty: 2,
      title: 'Bind rörelsen',
      goal: 'Skriva bindningen i SetupPlayerInputComponent.',
      prompt: 'Fyll i luckorna så att MoveAction anropar Move varje bildruta medan knappen hålls in.',
      code: cpp`
        if (UEnhancedInputComponent* EIC = ___<UEnhancedInputComponent>(PlayerInputComponent))
        {
            EIC->___(MoveAction, ETriggerEvent::___, this, &AHeroCharacter::Move);
        }`,
      answers: [['Cast'], ['BindAction'], ['Triggered']],
    },
    {
      id: 'm30-e04',
      kind: 'order',
      topic: 'unrealpraktik',
      difficulty: 3,
      title: 'Lägg till Mapping Context',
      goal: 'Ordna koden som aktiverar spelarens knappar.',
      prompt: 'Sortera raderna i BeginPlay så att Mapping Context läggs till för spelaren, med kontroller av nullptr.',
      lines: [
        'Super::BeginPlay();',
        'if (APlayerController* PC = Cast<APlayerController>(Controller)) {',
        'if (UEnhancedInputLocalPlayerSubsystem* Sub = ULocalPlayer::GetSubsystem<UEnhancedInputLocalPlayerSubsystem>(PC->GetLocalPlayer())) {',
        'Sub->AddMappingContext(DefaultMappingContext, 0);',
        '}',
        '}',
      ],
      alternatives: [],
    },
    {
      id: 'm30-e05',
      kind: 'mcq',
      topic: 'unrealpraktik',
      also: ['arv'],
      difficulty: 2,
      title: 'Komponent eller arv?',
      goal: 'Förstå varför liv görs som komponent.',
      prompt: 'Spelaren, vargar och förstörbara lådor ska alla kunna ta skada. Vilket upplägg är vanligast i Unreal?',
      options: [
        'En `UHealthComponent : public UActorComponent` som sätts på varje Actor som ska ha liv',
        'Kopiera Health-variabler och funktioner till varje klass',
        'Låta alla ärva från spelarklassen',
        'En global variabel med allas liv',
      ],
      correct: [0],
    },
    {
      id: 'm30-e06',
      kind: 'predict',
      topic: 'unrealpraktik',
      also: ['klasser', 'modern'],
      difficulty: 3,
      title: 'Event vid död',
      goal: 'Följa en Health Component med lyssnare, i vanlig C++.',
      prompt: 'Vad skrivs ut? (`function` och lambdas spelar rollen av Unreals delegat.)',
      code: cpp`
        #include <iostream>
        #include <vector>
        #include <functional>
        #include <algorithm>
        using namespace std;

        class HealthComponent {
        public:
            int maxHealth = 50;
            int health = 50;
            vector<function<void()>> onDeath;

            void applyDamage(int amount) {
                if (amount <= 0 || health <= 0) {
                    return;
                }
                health = clamp(health - amount, 0, maxHealth);
                cout << "HP " << health << endl;
                if (health == 0) {
                    for (auto& f : onDeath) {
                        f();
                    }
                }
            }
        };

        int main() {
            HealthComponent wolf;
            int loot = 0;
            wolf.onDeath.push_back([&]() { loot += 20; });
            wolf.onDeath.push_back([]() { cout << "Vargen faller" << endl; });
            wolf.applyDamage(30);
            wolf.applyDamage(-5);
            wolf.applyDamage(30);
            wolf.applyDamage(30);
            cout << "Loot: " << loot << endl;
            return 0;
        }`,
      expected: 'HP 20\nHP 0\nVargen faller\nLoot: 20',
      explanation: 'Negativ skada ignoreras. Efter döden (health 0) returnerar applyDamage direkt, så eventet skickas bara en gång.',
    },
    {
      id: 'm30-e07',
      kind: 'write',
      topic: 'unrealpraktik',
      also: ['klasser', 'inkapsling', 'while'],
      difficulty: 3,
      title: 'Health Component i vanlig C++',
      goal: 'Skriva en återanvändbar livskomponent med skada, läkning och död.',
      prompt:
        'Skriv en klass `HealthComponent` med `int maxHealth` och `int health` (båda sätts i konstruktorn till samma värde) och funktionerna:\n\n- `void applyDamage(int amount)` – minskar livet, aldrig under 0. Gör ingenting om komponenten redan är död.\n- `void heal(int amount)` – ökar livet, aldrig över maxHealth. Gör ingenting om den är död.\n- `bool isDead()` – sant när livet är 0.\n\nI main: läs maxHealth. Läs sedan kommandon tills `q`: `d N` = skada, `h N` = läk. Skriv `HP: X/MAX` efter varje kommando. När komponenten dör: skriv `Död` och avsluta loopen.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        // Skriv klassen HealthComponent här

        int main() {

            return 0;
        }`,
      stdinHint: 't.ex. 100 d 30 h 50 d 120 q',
      tests: [
        { stdin: '100 d 30 h 50 d 120 q', expected: 'HP: 70/100\nHP: 100/100\nHP: 0/100\nDöd' },
        { stdin: '40 h 10 d 15 q', expected: 'HP: 40/40\nHP: 25/40' },
        { stdin: '10 d 10 h 5 q', expected: 'HP: 0/10\nDöd' },
      ],
      requires: [{ pattern: '\\bclass\\s+HealthComponent\\b', label: 'Definierar klassen HealthComponent' }, REQ.call('applyDamage'), REQ.call('heal'), REQ.call('isDead')],
      solution: cpp`
        #include <iostream>
        using namespace std;

        class HealthComponent {
        public:
            int maxHealth;
            int health;

            HealthComponent(int max) {
                maxHealth = max;
                health = max;
            }

            void applyDamage(int amount) {
                if (isDead()) {
                    return;
                }
                health -= amount;
                if (health < 0) {
                    health = 0;
                }
            }

            void heal(int amount) {
                if (isDead()) {
                    return;
                }
                health += amount;
                if (health > maxHealth) {
                    health = maxHealth;
                }
            }

            bool isDead() {
                return health == 0;
            }
        };

        int main() {
            int max;
            cin >> max;
            HealthComponent hp(max);
            char cmd;
            while (cin >> cmd && cmd != 'q') {
                int n;
                cin >> n;
                if (cmd == 'd') {
                    hp.applyDamage(n);
                } else if (cmd == 'h') {
                    hp.heal(n);
                }
                cout << "HP: " << hp.health << "/" << hp.maxHealth << endl;
                if (hp.isDead()) {
                    cout << "Död" << endl;
                    break;
                }
            }
            return 0;
        }`,
    },
    {
      id: 'm30-e08',
      kind: 'mcq',
      topic: 'unrealpraktik',
      also: ['arv', 'pekare'],
      difficulty: 2,
      title: 'Interagera med vad som helst',
      goal: 'Förstå varför interaktion görs med ett interface.',
      prompt:
        'Spelaren gör en line trace och träffar en Actor. Vilken rad är rätt sätt att anropa Interact på allt som går att interagera med – dörrar, kistor och NPC:er?',
      options: [
        '`if (IInteractable* T = Cast<IInteractable>(Hit.GetActor())) T->Interact(this);`',
        '`Cast<ADoor>(Hit.GetActor())->Interact(this);`',
        '`Hit.GetActor()->Interact(this);`',
        '`if (Hit.GetActor() == Door) Door->Interact(this);`',
      ],
      correct: [0],
      explanation: 'Cast till interfacet ger nullptr om Actorn inte har det. Alternativ 2 kraschar om träffen inte är en dörr, alternativ 3 kompilerar inte eftersom AActor saknar Interact.',
    },
    {
      id: 'm30-e09',
      kind: 'write',
      topic: 'unrealpraktik',
      also: ['vectors', 'structs', 'strings'],
      difficulty: 3,
      title: 'Inventory i vanlig C++',
      goal: 'Bygga ett inventory med en lista av structar, som TArray<FInventoryItem>.',
      prompt:
        'Skriv en `struct InventoryItem` med `string id` och `int count`, och en `vector<InventoryItem>` som inventory.\n\nLäs kommandon tills `q`:\n\n- `add ID N` – lägg till N av föremålet. Finns det redan ökar antalet, annars läggs det sist i listan. Skriv `+N ID`.\n- `use ID` – minska antalet med 1. Skriv `Använde ID`. Blir antalet 0 tas föremålet bort ur listan. Finns det inte: skriv `Har ingen ID`.\n- `list` – skriv varje föremål som `ID x N` i listans ordning, eller `Tomt` om listan är tom.',
      starter: cpp`
        #include <iostream>
        #include <string>
        #include <vector>
        using namespace std;

        int main() {

            return 0;
        }`,
      stdinHint: 't.ex. add potion 2 use potion list q',
      tests: [
        { stdin: 'add potion 2 add sword 1 add potion 1 list q', expected: '+2 potion\n+1 sword\n+1 potion\npotion x 3\nsword x 1' },
        { stdin: 'add key 1 use key use key list q', expected: '+1 key\nAnvände key\nHar ingen key\nTomt' },
        { stdin: 'add a 1 add b 2 use a list q', expected: '+1 a\n+2 b\nAnvände a\nb x 2' },
      ],
      requires: [REQ.struct, REQ.vector],
      solution: cpp`
        #include <iostream>
        #include <string>
        #include <vector>
        using namespace std;

        struct InventoryItem {
            string id;
            int count;
        };

        int main() {
            vector<InventoryItem> items;
            string cmd;
            while (cin >> cmd && cmd != "q") {
                if (cmd == "add") {
                    string id;
                    int n;
                    cin >> id >> n;
                    bool found = false;
                    for (auto& it : items) {
                        if (it.id == id) {
                            it.count += n;
                            found = true;
                        }
                    }
                    if (!found) {
                        items.push_back({id, n});
                    }
                    cout << "+" << n << " " << id << endl;
                } else if (cmd == "use") {
                    string id;
                    cin >> id;
                    int index = -1;
                    for (int i = 0; i < (int)items.size(); i++) {
                        if (items[i].id == id) {
                            index = i;
                        }
                    }
                    if (index == -1) {
                        cout << "Har ingen " << id << endl;
                    } else {
                        items[index].count--;
                        cout << "Använde " << id << endl;
                        if (items[index].count == 0) {
                            items.erase(items.begin() + index);
                        }
                    }
                } else if (cmd == "list") {
                    if (items.empty()) {
                        cout << "Tomt" << endl;
                    }
                    for (const auto& it : items) {
                        cout << it.id << " x " << it.count << endl;
                    }
                }
            }
            return 0;
        }`,
    },
    {
      id: 'm30-e10',
      kind: 'predict',
      topic: 'unrealpraktik',
      also: ['switch', 'klasser'],
      difficulty: 3,
      title: 'Uppdragets tillstånd',
      goal: 'Följa ett uppdrag med enum class, som EQuestState i Unreal.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        using namespace std;

        enum class QuestState { NotStarted, Active, Completed };

        class Quest {
        public:
            QuestState state = QuestState::NotStarted;
            int killed = 0;
            int needed = 3;

            void onEnemyKilled() {
                if (state != QuestState::Active) {
                    return;
                }
                killed++;
                if (killed >= needed) {
                    state = QuestState::Completed;
                    cout << "Uppdrag klart" << endl;
                }
            }
        };

        int main() {
            Quest q;
            q.onEnemyKilled();
            q.state = QuestState::Active;
            for (int i = 0; i < 5; i++) {
                q.onEnemyKilled();
            }
            switch (q.state) {
                case QuestState::NotStarted: cout << "Ej startat" << endl; break;
                case QuestState::Active: cout << "Pågår" << endl; break;
                case QuestState::Completed: cout << "Klart: " << q.killed << endl; break;
            }
            return 0;
        }`,
      expected: 'Uppdrag klart\nKlart: 3',
      explanation: 'Första anropet räknas inte (uppdraget är inte aktivt). Efter tre fiender blir det Completed, och sedan räknas inga fler.',
    },
    {
      id: 'm30-e11',
      kind: 'fix',
      variant: 'logic',
      topic: 'unrealpraktik',
      also: ['klasser'],
      difficulty: 3,
      title: 'AI-kod: läkning utan tak',
      goal: 'Granska en AI-skriven komponent och rätta logiken.',
      prompt:
        'Claude Code skrev den här komponenten. Testa den: läkning kan ge mer liv än max, och en död karaktär kan läkas tillbaka till livet. Rätta `heal` så att den gör ingenting när health är 0 och aldrig går över maxHealth.',
      code: cpp`
        #include <iostream>
        using namespace std;

        class HealthComponent {
        public:
            int maxHealth = 100;
            int health = 100;

            void applyDamage(int amount) {
                health -= amount;
                if (health < 0) {
                    health = 0;
                }
            }

            void heal(int amount) {
                health += amount;
            }
        };

        int main() {
            HealthComponent hp;
            int damage, healing;
            cin >> damage >> healing;
            hp.applyDamage(damage);
            hp.heal(healing);
            cout << "HP: " << hp.health << endl;
            return 0;
        }`,
      bugLines: [17],
      stdinHint: 't.ex. 30 50',
      tests: [
        { stdin: '30 50', expected: 'HP: 100' },
        { stdin: '30 10', expected: 'HP: 80' },
        { stdin: '150 40', expected: 'HP: 0' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        class HealthComponent {
        public:
            int maxHealth = 100;
            int health = 100;

            void applyDamage(int amount) {
                health -= amount;
                if (health < 0) {
                    health = 0;
                }
            }

            void heal(int amount) {
                if (health == 0) {
                    return;
                }
                health += amount;
                if (health > maxHealth) {
                    health = maxHealth;
                }
            }
        };

        int main() {
            HealthComponent hp;
            int damage, healing;
            cin >> damage >> healing;
            hp.applyDamage(damage);
            hp.heal(healing);
            cout << "HP: " << hp.health << endl;
            return 0;
        }`,
    },
  ],
};
