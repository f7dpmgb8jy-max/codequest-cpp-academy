// AI-utvecklarläget: granska kod som en AI "har skrivit", hitta felen, rätta i editorn mot
// riktiga testfall och jämför två lösningar. Felraderna räknas fram ur koden, så att de
// stämmer även om koden ändras. Lösningarna och felen verifieras med g++ i tests/cpp.
import { cpp } from './helpers';
import type { Exercise, McqExercise, ReviewExercise, ReviewTag } from './types';

export const REVIEW_TAG_LABEL: Record<ReviewTag, string> = {
  logik: 'Logikfel och oväntade resultat',
  oandlig: 'Oändliga loopar',
  jamforelse: 'Fel jämförelseoperator',
  scope: 'Scope-problem',
  halsa: 'Fel hälsohantering',
  lofte: 'Funktioner som inte gör vad de lovar',
  forbattra: 'Förbättringar',
  jamfor: 'Jämför två lösningar',
};

/** Radnummer (1-baserade) för de rader som innehåller respektive textbit. */
function linesWith(code: string, ...parts: string[]): number[] {
  const rows = code.split('\n');
  return parts.map((p) => {
    const i = rows.findIndex((r) => r.includes(p));
    if (i < 0) throw new Error(`Raden "${p}" finns inte i koden`);
    return i + 1;
  });
}

const PROMPT = 'Granska koden som en AI skrev. Markera raderna med fel eller onödig kod och välj påståendena som stämmer. Sedan kan du rätta koden i editorn och köra den mot testfallen.';

function review(r: Omit<ReviewExercise, 'kind' | 'prompt' | 'bugLines'> & { bugs: string[] }): ReviewExercise {
  const { bugs, ...rest } = r;
  return { ...rest, kind: 'review', prompt: PROMPT, bugLines: linesWith(r.code, ...bugs) };
}

const loot = review({
  id: 'rv-loot',
  reviewTags: ['logik'],
  topic: 'operatorer',
  also: ['debugging'],
  difficulty: 2,
  title: 'Granska: dela bytet',
  goal: 'Hitta logikfel i en beräkning och ett fall som kraschar.',
  claim: 'AI: "Programmet läser in guld och antal spelare och skriver hur mycket var och en får och hur mycket som blir över. Med 0 spelare skrivs Inga spelare."',
  code: cpp`
    #include <iostream>
    using namespace std;

    int main() {
        int gold;
        int players;
        cin >> gold >> players;
        int each = gold / players;
        int left = gold - players;
        cout << "Var och en: " << each << endl;
        cout << "Kvar: " << left << endl;
        return 0;
    }`,
  bugs: ['int each', 'int left'],
  statements: [
    { text: 'Rad 9 räknar resten fel – det ska vara `gold % players`.', correct: true, why: '% ger resten vid heltalsdivision.' },
    { text: 'Med 0 spelare kraschar programmet på rad 8.', correct: true, why: 'Division med 0 är inte tillåten. Kontrollen måste komma före divisionen.' },
    { text: '`gold / players` avrundar uppåt.', correct: false, why: 'Heltalsdivision tar bort decimalerna: 100 / 3 blir 33.' },
    { text: 'Koden är rätt eftersom den kompilerar.', correct: false, why: 'Kompilatorn hittar bara syntaxfel, inte logikfel.' },
  ],
  stdinHint: 'guld och antal spelare, t.ex. 100 3',
  tests: [
    { stdin: '100 3', expected: 'Var och en: 33\nKvar: 1' },
    { stdin: '50 5', expected: 'Var och en: 10\nKvar: 0' },
    { stdin: '7 0', expected: 'Inga spelare' },
  ],
  solution: cpp`
    #include <iostream>
    using namespace std;

    int main() {
        int gold;
        int players;
        cin >> gold >> players;
        if (players <= 0) {
            cout << "Inga spelare" << endl;
            return 0;
        }
        int each = gold / players;
        int left = gold % players;
        cout << "Var och en: " << each << endl;
        cout << "Kvar: " << left << endl;
        return 0;
    }`,
});

const percent = review({
  id: 'rv-percent',
  reviewTags: ['logik'],
  topic: 'operatorer',
  also: ['debugging'],
  difficulty: 2,
  title: 'Granska: hälsa i procent',
  goal: 'Känna igen oväntade resultat från heltalsdivision.',
  claim: 'AI: "Läser in hp och maxHp och skriver hur många procent av hälsan som är kvar, till exempel Kvar: 75%."',
  code: cpp`
    #include <iostream>
    using namespace std;

    int main() {
        int hp;
        int maxHp;
        cin >> hp >> maxHp;
        int percent = hp / maxHp * 100;
        cout << "Kvar: " << percent << "%" << endl;
        return 0;
    }`,
  bugs: ['int percent'],
  statements: [
    { text: '`hp / maxHp` blir 0 när hp är mindre än maxHp, eftersom båda är int.', correct: true, why: 'Heltalsdivision: 75 / 100 är 0, och 0 * 100 är 0.' },
    { text: 'Att räkna `hp * 100 / maxHp` ger rätt heltal.', correct: true, why: 'Multiplikationen görs först, så inget försvinner innan divisionen.' },
    { text: 'Resultatet blir alltid 100.', correct: false, why: 'Bara när hp är lika med maxHp.' },
    { text: 'Felet syns redan när koden kompileras.', correct: false, why: 'Koden är giltig C++ – den räknar bara fel.' },
  ],
  stdinHint: 'hp och maxHp, t.ex. 75 100',
  tests: [
    { stdin: '75 100', expected: 'Kvar: 75%' },
    { stdin: '30 120', expected: 'Kvar: 25%' },
    { stdin: '120 120', expected: 'Kvar: 100%' },
  ],
  solution: cpp`
    #include <iostream>
    using namespace std;

    int main() {
        int hp;
        int maxHp;
        cin >> hp >> maxHp;
        int percent = hp * 100 / maxHp;
        cout << "Kvar: " << percent << "%" << endl;
        return 0;
    }`,
});

const regen = review({
  id: 'rv-regen',
  reviewTags: ['oandlig'],
  topic: 'while',
  also: ['debugging'],
  difficulty: 3,
  title: 'Granska: läkning varje tur',
  goal: 'Hitta en loop som aldrig tar slut för vissa värden.',
  claim: 'AI: "Läser in hp (0–100) och läker 15 per tur tills hälsan är full (100), aldrig över 100. Skriver hp efter varje tur och sist antal turer."',
  code: cpp`
    #include <iostream>
    using namespace std;

    int main() {
        int hp;
        cin >> hp;
        int turns = 0;
        while (hp != 100) {
            hp += 15;
            turns++;
            cout << "HP: " << hp << endl;
        }
        cout << "Turer: " << turns << endl;
        return 0;
    }`,
  bugs: ['while (hp != 100)', 'hp += 15'],
  statements: [
    { text: 'Med hp 30 tar loopen aldrig slut, eftersom hp hoppar över 100.', correct: true, why: '30, 45, … 90, 105 – värdet blir aldrig exakt 100.' },
    { text: '`hp < 100` är ett säkrare villkor än `hp != 100`.', correct: true, why: 'Då stannar loopen även om hp går förbi 100.' },
    { text: 'hp kan aldrig bli större än 100 här.', correct: false, why: 'Det saknas en kontroll som sätter hp till 100.' },
    { text: 'Loopen körs en gång även om hp redan är 100.', correct: false, why: 'while kontrollerar villkoret före första varvet.' },
  ],
  stdinHint: 'hp, t.ex. 30',
  tests: [
    { stdin: '40', expected: 'HP: 55\nHP: 70\nHP: 85\nHP: 100\nTurer: 4' },
    { stdin: '30', expected: 'HP: 45\nHP: 60\nHP: 75\nHP: 90\nHP: 100\nTurer: 5' },
    { stdin: '100', expected: 'Turer: 0' },
    { stdin: '95', expected: 'HP: 100\nTurer: 1' },
  ],
  solution: cpp`
    #include <iostream>
    using namespace std;

    int main() {
        int hp;
        cin >> hp;
        int turns = 0;
        while (hp < 100) {
            hp += 15;
            if (hp > 100) {
                hp = 100;
            }
            turns++;
            cout << "HP: " << hp << endl;
        }
        cout << "Turer: " << turns << endl;
        return 0;
    }`,
});

const levelCheck = review({
  id: 'rv-level',
  reviewTags: ['jamforelse'],
  topic: 'ifelse',
  also: ['jamforelse', 'debugging'],
  difficulty: 2,
  title: 'Granska: klarade nivån?',
  goal: 'Hitta fel jämförelseoperatorer, både > mot >= och = mot ==.',
  claim: 'AI: "Spelaren klarar nivån med minst 50 poäng – exakt 50 räcker. Skriver Klarad eller Försök igen, och dessutom Perfekt! vid exakt 100."',
  code: cpp`
    #include <iostream>
    using namespace std;

    int main() {
        int score;
        cin >> score;
        if (score > 50) {
            cout << "Klarad" << endl;
        } else {
            cout << "Försök igen" << endl;
        }
        if (score = 100) {
            cout << "Perfekt!" << endl;
        }
        return 0;
    }`,
  bugs: ['score > 50', 'score = 100'],
  statements: [
    { text: 'Med 50 poäng skrivs Försök igen, fast det borde vara Klarad.', correct: true, why: '50 > 50 är falskt. Det ska vara >=.' },
    { text: 'Rad 12 jämför inte – den tilldelar 100, så Perfekt! skrivs alltid.', correct: true, why: '= sätter ett värde. Jämförelse skrivs ==.' },
    { text: '`score >= 50` följer beskrivningen.', correct: true, why: '>= betyder större än eller lika med.' },
    { text: '`=` och `==` betyder samma sak i ett villkor.', correct: false, why: '= är tilldelning, == är jämförelse.' },
  ],
  stdinHint: 'poäng, t.ex. 50',
  tests: [
    { stdin: '50', expected: 'Klarad' },
    { stdin: '49', expected: 'Försök igen' },
    { stdin: '100', expected: 'Klarad\nPerfekt!' },
    { stdin: '75', expected: 'Klarad' },
  ],
  solution: cpp`
    #include <iostream>
    using namespace std;

    int main() {
        int score;
        cin >> score;
        if (score >= 50) {
            cout << "Klarad" << endl;
        } else {
            cout << "Försök igen" << endl;
        }
        if (score == 100) {
            cout << "Perfekt!" << endl;
        }
        return 0;
    }`,
});

const strongEnemies = review({
  id: 'rv-scope',
  reviewTags: ['scope'],
  topic: 'scope',
  also: ['while', 'debugging'],
  difficulty: 3,
  title: 'Granska: räkna starka fiender',
  goal: 'Hitta en variabel som döljer en annan med samma namn.',
  claim: 'AI: "Läser in fiendernas hp tills 0 och skriver hur många som har mer än 50 hp."',
  code: cpp`
    #include <iostream>
    using namespace std;

    int main() {
        int strong = 0;
        int hp;
        while (cin >> hp && hp != 0) {
            int strong = 0;
            if (hp > 50) {
                strong++;
            }
        }
        cout << "Starka fiender: " << strong << endl;
        return 0;
    }`,
  bugs: ['        int strong = 0;'],
  statements: [
    { text: 'Rad 8 skapar en ny variabel strong som bara finns i loopen och döljer den yttre.', correct: true, why: 'En variabel som skapas i { } finns bara där, och en ny skapas varje varv.' },
    { text: 'Utskriften blir alltid 0.', correct: true, why: 'Den yttre strong ändras aldrig.' },
    { text: 'Det räcker att ta bort rad 8.', correct: true, why: 'Då ökar loopen den yttre variabeln.' },
    { text: 'Koden kompilerar inte.', correct: false, why: 'Det är tillåtet att skapa en variabel med samma namn i ett inre block – därför är felet lurigt.' },
  ],
  stdinHint: 'hp-värden som slutar med 0, t.ex. 60 20 80 0',
  tests: [
    { stdin: '60 20 80 0', expected: 'Starka fiender: 2' },
    { stdin: '10 0', expected: 'Starka fiender: 0' },
    { stdin: '51 50 100 0', expected: 'Starka fiender: 2' },
  ],
  solution: cpp`
    #include <iostream>
    using namespace std;

    int main() {
        int strong = 0;
        int hp;
        while (cin >> hp && hp != 0) {
            if (hp > 50) {
                strong++;
            }
        }
        cout << "Starka fiender: " << strong << endl;
        return 0;
    }`,
});

const health = review({
  id: 'rv-health',
  reviewTags: ['halsa'],
  topic: 'funktioner',
  also: ['char', 'debugging'],
  difficulty: 3,
  title: 'Granska: skada och läkning',
  goal: 'Hitta saknade gränser i hälsohantering.',
  claim: 'AI: "takeDamage drar av skada men hp går aldrig under 0. heal läker men aldrig över maxHp, och en besegrad spelare (0 hp) kan inte läkas. Händelser läses in som d (skada) eller h (läkning) följt av ett tal."',
  code: cpp`
    #include <iostream>
    using namespace std;

    int maxHp = 100;

    int takeDamage(int hp, int amount) {
        hp -= amount;
        return hp;
    }

    int heal(int hp, int amount) {
        if (hp + amount > maxHp) {
            return maxHp;
        }
        return hp + amount;
    }

    int main() {
        int hp = 100;
        char type;
        int amount;
        while (cin >> type >> amount) {
            if (type == 'd') {
                hp = takeDamage(hp, amount);
            } else if (type == 'h') {
                hp = heal(hp, amount);
            }
            cout << "HP: " << hp << endl;
        }
        return 0;
    }`,
  bugs: ['    return hp;', 'if (hp + amount > maxHp)'],
  statements: [
    { text: 'takeDamage kan ge negativt hp.', correct: true, why: 'Det saknas en kontroll som sätter hp till 0.' },
    { text: 'heal kan väcka liv i en besegrad spelare.', correct: true, why: 'heal kontrollerar inte om hp redan är 0.' },
    { text: 'heal kan ge mer än maxHp.', correct: false, why: 'Den kontrollen finns redan.' },
    { text: 'I ett spel samlas hp och de här funktionerna ofta i en egen klass eller komponent (t.ex. en Health Component i Unreal).', correct: true, why: 'Då finns reglerna på ett ställe och kan inte glömmas bort.' },
  ],
  stdinHint: 'händelser, t.ex. d 30 h 50',
  tests: [
    { stdin: 'd 30 h 50', expected: 'HP: 70\nHP: 100' },
    { stdin: 'd 120 h 10', expected: 'HP: 0\nHP: 0' },
    { stdin: 'd 40 d 40 h 30', expected: 'HP: 60\nHP: 20\nHP: 50' },
  ],
  solution: cpp`
    #include <iostream>
    using namespace std;

    int maxHp = 100;

    int takeDamage(int hp, int amount) {
        hp -= amount;
        if (hp < 0) {
            hp = 0;
        }
        return hp;
    }

    int heal(int hp, int amount) {
        if (hp <= 0) {
            return 0;
        }
        if (hp + amount > maxHp) {
            return maxHp;
        }
        return hp + amount;
    }

    int main() {
        int hp = 100;
        char type;
        int amount;
        while (cin >> type >> amount) {
            if (type == 'd') {
                hp = takeDamage(hp, amount);
            } else if (type == 'h') {
                hp = heal(hp, amount);
            }
            cout << "HP: " << hp << endl;
        }
        return 0;
    }`,
});

const alive = review({
  id: 'rv-alive',
  reviewTags: ['lofte'],
  topic: 'funktioner',
  also: ['vectors', 'debugging'],
  difficulty: 3,
  title: 'Granska: levande fiender',
  goal: 'Kontrollera att funktioner gör det som namnet och beskrivningen lovar.',
  claim: 'AI: "isAlive(hp) returnerar true om hp är större än 0. countAlive räknar hur många av fienderna som lever. Programmet läser in alla fienders hp."',
  code: cpp`
    #include <iostream>
    #include <vector>
    using namespace std;

    bool isAlive(int hp) {
        if (hp > 0) {
            return true;
        }
        return true;
    }

    int countAlive(vector<int> enemies) {
        int count = 0;
        for (int i = 1; i < enemies.size(); i++) {
            if (isAlive(enemies[i])) {
                count++;
            }
        }
        return count;
    }

    int main() {
        vector<int> enemies;
        int hp;
        while (cin >> hp) {
            enemies.push_back(hp);
        }
        cout << "Levande: " << countAlive(enemies) << endl;
        return 0;
    }`,
  bugs: ['for (int i = 1'],
  statements: [
    { text: 'isAlive returnerar true även när hp är 0 eller negativt.', correct: true, why: 'Båda return-satserna ger true. Den sista ska ge false.' },
    { text: 'Loopen hoppar över den första fienden.', correct: true, why: 'Index börjar på 0, men loopen börjar på 1.' },
    { text: 'countAlive borde ta `const vector<int>&` för att slippa kopiera listan.', correct: true, why: 'Funktionen läser bara, så en const-referens räcker.' },
    { text: 'Namnet isAlive garanterar att funktionen fungerar.', correct: false, why: 'Namnet är bara ett löfte – koden måste kontrolleras.' },
  ],
  stdinHint: 'fienders hp, t.ex. 10 0 -5 30',
  tests: [
    { stdin: '10 0 -5 30', expected: 'Levande: 2' },
    { stdin: '0 5', expected: 'Levande: 1' },
    { stdin: '7', expected: 'Levande: 1' },
  ],
  solution: cpp`
    #include <iostream>
    #include <vector>
    using namespace std;

    bool isAlive(int hp) {
        return hp > 0;
    }

    int countAlive(const vector<int>& enemies) {
        int count = 0;
        for (int hp : enemies) {
            if (isAlive(hp)) {
                count++;
            }
        }
        return count;
    }

    int main() {
        vector<int> enemies;
        int hp;
        while (cin >> hp) {
            enemies.push_back(hp);
        }
        cout << "Levande: " << countAlive(enemies) << endl;
        return 0;
    }`,
});

// Den andra "return true;" (den som ska vara false) är också en felrad.
alive.bugLines.unshift(alive.code.split('\n').lastIndexOf('    return true;') + 1);

const titles = review({
  id: 'rv-titles',
  reviewTags: ['forbattra'],
  topic: 'ifelse',
  also: ['logik'],
  difficulty: 2,
  title: 'Granska: titel efter nivå',
  goal: 'Se när kod som fungerar ändå kan göras tydligare.',
  claim: 'AI: "Skriver titeln för spelarens nivå: 1–3 Nybörjare, 4–6 Äventyrare, 7 och uppåt Hjälte."',
  code: cpp`
    #include <iostream>
    using namespace std;

    int main() {
        int level;
        cin >> level;
        bool isBeginner = false;
        if (level >= 1 && level <= 3) {
            isBeginner = true;
        }
        if (isBeginner == true) {
            cout << "Nybörjare" << endl;
        }
        if (level >= 4 && level <= 6) {
            cout << "Äventyrare" << endl;
        }
        if (level >= 7) {
            cout << "Hjälte" << endl;
        }
        return 0;
    }`,
  bugs: ['bool isBeginner', 'isBeginner = true', 'isBeginner == true'],
  statements: [
    { text: 'Koden ger rätt titel för nivå 1–10.', correct: true, why: 'Den fungerar – men den kan bli kortare och tydligare.' },
    { text: 'En if / else if / else-kedja vore tydligare och slutar kontrollera när en gren har körts.', correct: true, why: 'Bara en titel ska skrivas, och det visar en kedja direkt.' },
    { text: '`isBeginner == true` kan skrivas `isBeginner`.', correct: true, why: 'Ett bool-värde är redan sant eller falskt.' },
    { text: 'Nivå 0 ger ingen utskrift alls – något att fråga AI:n om, eftersom beskrivningen inte säger vad som ska hända.', correct: true, why: 'Ofullständiga krav är vanliga. Fråga hellre än att gissa.' },
  ],
});

// ---------- Jämför två lösningar ----------

function compare(c: Omit<McqExercise, 'kind' | 'reviewTags'>): McqExercise {
  return { ...c, kind: 'mcq', reviewTags: ['jamfor'] };
}

const cmpLoop = compare({
  id: 'rv-cmp-loop',
  topic: 'for',
  also: ['while'],
  difficulty: 2,
  title: 'Jämför: summera 1 till n',
  goal: 'Välja den tydligaste av två lösningar som båda fungerar.',
  prompt: `Båda lösningarna skriver summan av 1 till n.

**Lösning A**

\`\`\`cpp
int n = 5;
int sum = 0;
int i = 1;
while (i <= n) {
    sum += i;
    i++;
}
cout << sum << endl;
\`\`\`

**Lösning B**

\`\`\`cpp
int n = 5;
int sum = 0;
for (int i = 1; i <= n; i++) {
    sum += i;
}
cout << sum << endl;
\`\`\`

Vilket påstående stämmer bäst?`,
  options: [
    'B är tydligast: start, villkor och ökning står på samma rad, och i finns bara i loopen.',
    'A är bättre eftersom while alltid är snabbare än for.',
    'B ger ett annat resultat än A.',
    'A är fel eftersom i++ står inuti loopen.',
  ],
  correct: [0],
  explanation: 'Båda ger 15. När antalet varv är känt i förväg är for-loopen tydligast, och i försvinner när loopen är slut (mindre risk för misstag senare).',
});

const cmpChar = compare({
  id: 'rv-cmp-char',
  topic: 'logik',
  also: ['char'],
  difficulty: 2,
  title: 'Jämför: stor eller liten bokstav',
  goal: 'Se varför ett villkor som ser rimligt ut kan vara fel.',
  prompt: `Båda ska skriva Attack! när spelaren trycker a eller A.

**Lösning A**

\`\`\`cpp
char key = 'x';
if (key == 'a' || key == 'A') {
    cout << "Attack!" << endl;
}
\`\`\`

**Lösning B**

\`\`\`cpp
char key = 'x';
if (key == 'a' || 'A') {
    cout << "Attack!" << endl;
}
\`\`\`

Vad händer när key är 'x'?`,
  options: ['Båda skriver ingenting.', 'A skriver ingenting, men B skriver Attack!', 'Båda skriver Attack!', 'B kompilerar inte.'],
  correct: [1],
  explanation: "I B jämförs bara `key == 'a'`. Den andra delen, `'A'`, är ett tecken som inte är 0 och räknas därför alltid som sant. Varje del av ett || måste vara en hel jämförelse.",
});

const cmpRef = compare({
  id: 'rv-cmp-ref',
  topic: 'funktioner',
  also: ['vectors'],
  difficulty: 3,
  title: 'Jämför: ändra fiendernas hp',
  goal: 'Förstå skillnaden mellan kopia och referens som parameter.',
  prompt: `Båda funktionerna ska ge alla fiender 10 hp extra, och ändringen ska synas efter anropet.

**Lösning A**

\`\`\`cpp
void buff(vector<int> enemies) {
    for (int i = 0; i < (int) enemies.size(); i++) {
        enemies[i] += 10;
    }
}
\`\`\`

**Lösning B**

\`\`\`cpp
void buff(vector<int>& enemies) {
    for (int& hp : enemies) {
        hp += 10;
    }
}
\`\`\`

Vilken gör det som utlovas?`,
  options: ['Bara A', 'Bara B', 'Båda', 'Ingen av dem'],
  correct: [1],
  explanation: 'A får en kopia av listan och ändrar bara kopian. B tar en referens (&), så ändringen sker i originalet. `int& hp` i loopen gör att varje element ändras på riktigt.',
});

export const REVIEW_EXERCISES: Exercise[] = [loot, percent, regen, levelCheck, strongEnemies, health, alive, titles, cmpLoop, cmpChar, cmpRef];
