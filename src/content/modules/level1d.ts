import type { Module } from '../types';
import { cpp, REQ } from '../helpers';
import { vizBreak, vizContinue, vizForSum, vizNested } from '../viz';
import m10a from '../lessons/m10-1.md?raw';
import m10b from '../lessons/m10-2.md?raw';
import m11a from '../lessons/m11-1.md?raw';
import m12a from '../lessons/m12-1.md?raw';

export const m10: Module = {
  id: 'm10',
  level: 1,
  number: 10,
  title: 'For-loopar',
  topic: 'for',
  focus: true,
  summary: 'Initialisering, villkor, uppdatering, nedräkning, for kontra while, nästlade loopar och off-by-one.',
  lessons: [
    { id: 'm10-l1', title: 'for-loopar', minutes: 14, body: m10a },
    { id: 'm10-l2', title: 'Nästlade for-loopar', minutes: 8, body: m10b },
  ],
  generators: ['gen-for-predict', 'gen-for-count'],
  exercises: [
    {
      id: 'm10-v01',
      kind: 'visualize',
      topic: 'for',
      difficulty: 1,
      title: 'Steg för steg: for-loopens ordning',
      goal: 'Se i vilken ordning initialisering, villkor, kropp och uppdatering körs.',
      prompt: 'Följ for-loopen och lägg märke till att i++ körs efter kroppen.',
      ...vizForSum(),
    },
    {
      id: 'm10-v02',
      kind: 'visualize',
      topic: 'for',
      difficulty: 3,
      title: 'Steg för steg: nästlade loopar',
      goal: 'Se hur den inre loopen körs klart för varje varv i den yttre.',
      prompt: 'Följ de två looparna.',
      ...vizNested(),
    },
    {
      id: 'm10-e01',
      kind: 'mcq',
      topic: 'for',
      difficulty: 1,
      title: 'Delarna i en for-loop',
      goal: 'Känna igen for-loopens tre delar.',
      prompt: 'I `for (int i = 0; i < 5; i++)` – vilken del körs bara en gång?',
      options: ['int i = 0', 'i < 5', 'i++', 'Alla körs varje varv'],
      correct: [0],
    },
    {
      id: 'm10-e02',
      kind: 'predict',
      topic: 'for',
      difficulty: 1,
      title: 'Fem fiender',
      goal: 'Förutse output från en for-loop.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        for (int i = 1; i <= 3; i++) {
            cout << "Goblin " << i << endl;
        }`,
      expected: 'Goblin 1\nGoblin 2\nGoblin 3',
    },
    {
      id: 'm10-e03',
      kind: 'predict',
      topic: 'for',
      difficulty: 2,
      title: 'Nedräkning med steg',
      goal: 'Förutse en loop som räknar ned med större steg.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        for (int i = 20; i > 0; i -= 6) {
            cout << i << " ";
        }
        cout << endl;`,
      expected: '20 14 8 2',
    },
    {
      id: 'm10-e04',
      kind: 'mcq',
      topic: 'for',
      difficulty: 2,
      title: 'Hur många varv?',
      goal: 'Räkna iterationer och undvika off-by-one.',
      prompt: 'Hur många gånger körs `for (int i = 0; i <= 10; i++)`?',
      options: ['9', '10', '11', '12'],
      correct: [2],
      explanation: '0, 1, …, 10 är 11 värden. <= gör att 10 också räknas.',
    },
    {
      id: 'm10-e05',
      kind: 'mcq',
      topic: 'for',
      difficulty: 2,
      title: 'for eller while?',
      goal: 'Välja looptyp efter situation.',
      prompt: 'Vilka situationer passar bäst för en for-loop? Välj alla som stämmer.',
      options: ['Skriv ut 10 inventarieplatser', 'Kör striden tills någon dör', 'Dela ut guld 5 gånger', 'Visa menyn tills spelaren väljer avsluta'],
      correct: [0, 2],
      explanation: 'for passar när antalet varv är känt. while passar när loopen ska pågå tills något händer.',
    },
    {
      id: 'm10-e06',
      kind: 'predict',
      topic: 'for',
      difficulty: 3,
      title: 'Nästlad loop',
      goal: 'Förutse output från nästlade loopar.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        for (int i = 1; i <= 3; i++) {
            for (int j = 1; j <= i; j++) {
                cout << j;
            }
            cout << endl;
        }`,
      expected: '1\n12\n123',
    },
    {
      id: 'm10-e07',
      kind: 'predict',
      topic: 'for',
      also: ['operatorer'],
      difficulty: 3,
      title: 'Guld varje runda',
      goal: 'Följa en summa i en for-loop.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int gold = 0;
        for (int round = 1; round <= 4; round++) {
            gold += round * 5;
        }
        cout << gold << endl;`,
      expected: '50',
    },
    {
      id: 'm10-e08',
      kind: 'fill',
      topic: 'for',
      difficulty: 1,
      title: 'Fyll i for-raden',
      goal: 'Skriva en for-loops tre delar.',
      prompt: 'Fyll i så att loopen skriver 1 2 3 4 5.',
      code: cpp`
        for (int i = ___; i ___ 5; i++) {
            cout << i << " ";
        }
        cout << endl;`,
      answers: [['1'], ['<=']],
      expectedOutput: '1 2 3 4 5',
    },
    {
      id: 'm10-e09',
      kind: 'order',
      topic: 'for',
      difficulty: 2,
      title: 'Sortera rutnätet',
      goal: 'Ordna nästlade loopar.',
      prompt: 'Sortera så att programmet skriver två rader med tre stjärnor.',
      lines: ['for (int r = 0; r < 2; r++) {', 'for (int c = 0; c < 3; c++) {', 'cout << "*";', '}', 'cout << endl;', '}'],
      expectedOutput: '***\n***',
    },
    {
      id: 'm10-e10',
      kind: 'fix',
      variant: 'logic',
      topic: 'for',
      difficulty: 2,
      title: 'Off-by-one',
      goal: 'Rätta en loop som körs en gång för mycket.',
      prompt: 'Programmet ska skapa exakt 5 fiender (`Fiende 1` till `Fiende 5`). Det skapar 6. Rätta det.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            for (int i = 0; i <= 5; i++) {
                cout << "Fiende " << i + 1 << endl;
            }
            return 0;
        }`,
      bugLines: [5],
      tests: [{ expected: 'Fiende 1\nFiende 2\nFiende 3\nFiende 4\nFiende 5' }],
      requires: [REQ.for],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            for (int i = 0; i < 5; i++) {
                cout << "Fiende " << i + 1 << endl;
            }
            return 0;
        }`,
      hints: ['Vilka värden får i? Räkna dem.', 'Från 0 till 5 med <= är 6 värden.', 'Använd < 5.'],
    },
    {
      id: 'm10-e11',
      kind: 'fix',
      variant: 'syntax',
      topic: 'for',
      difficulty: 2,
      title: 'Kommatecken i for',
      goal: 'Rätta syntaxfel i for-raden.',
      prompt: 'Rätta for-raden så att programmet skriver 0 1 2.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            for (int i = 0, i < 3, i++) {
                cout << i << " ";
            }
            cout << endl;
            return 0;
        }`,
      bugLines: [5],
      tests: [{ expected: '0 1 2' }],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            for (int i = 0; i < 3; i++) {
                cout << i << " ";
            }
            cout << endl;
            return 0;
        }`,
      hints: ['for-raden har tre delar som skiljs åt av semikolon.'],
    },
    {
      id: 'm10-e12',
      kind: 'write',
      topic: 'for',
      difficulty: 1,
      title: 'Inventarieplatser',
      goal: 'Skriva en for-loop från grunden.',
      prompt: 'Läs in antal platser n. Skriv ut `Plats 1: tom` till `Plats n: tom` med en for-loop.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int n;
            cin >> n;

            return 0;
        }`,
      stdinHint: 't.ex. 3',
      tests: [
        { stdin: '3', expected: 'Plats 1: tom\nPlats 2: tom\nPlats 3: tom' },
        { stdin: '1', expected: 'Plats 1: tom' },
        { stdin: '0', expected: '' },
      ],
      requires: [REQ.for],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int n;
            cin >> n;
            for (int i = 1; i <= n; i++) {
                cout << "Plats " << i << ": tom" << endl;
            }
            return 0;
        }`,
      hints: ['Börja i på 1 och fortsätt så länge i <= n.', 'for (int i = 1; i <= n; i++)'],
    },
    {
      id: 'm10-e13',
      kind: 'write',
      topic: 'for',
      also: ['ifelse', 'operatorer'],
      difficulty: 3,
      title: 'Tio stridsomgångar',
      goal: 'Kombinera for, modulo och if.',
      prompt:
        'Simulera n rundor (läs in n). Varje runda gör 4 skada, men var tredje runda (3, 6, 9 …) är en kritisk träff som gör 10. Skriv `Runda R: X` för varje runda och till sist `Totalt: T`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int n;
            cin >> n;

            return 0;
        }`,
      stdinHint: 't.ex. 4',
      tests: [
        { stdin: '4', expected: 'Runda 1: 4\nRunda 2: 4\nRunda 3: 10\nRunda 4: 4\nTotalt: 22' },
        { stdin: '6', expected: 'Runda 1: 4\nRunda 2: 4\nRunda 3: 10\nRunda 4: 4\nRunda 5: 4\nRunda 6: 10\nTotalt: 36' },
        { stdin: '2', expected: 'Runda 1: 4\nRunda 2: 4\nTotalt: 8' },
      ],
      requires: [REQ.for, REQ.modulo],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int n;
            cin >> n;
            int total = 0;
            for (int round = 1; round <= n; round++) {
                int damage = 4;
                if (round % 3 == 0) {
                    damage = 10;
                }
                total += damage;
                cout << "Runda " << round << ": " << damage << endl;
            }
            cout << "Totalt: " << total << endl;
            return 0;
        }`,
      hints: ['Var tredje runda: round % 3 == 0.', 'En variabel total utanför loopen.', 'I loopen: bestäm skadan, lägg till i total, skriv ut.'],
    },
    {
      id: 'm10-e14',
      kind: 'write',
      topic: 'for',
      difficulty: 3,
      title: 'Kartan',
      goal: 'Skriva nästlade loopar med ett villkor.',
      prompt:
        'Läs in bredd, höjd, samt spelarens x och y (0-baserade). Rita kartan med `.` och spelaren som `P`.\n\nExempel `5 3 2 1`:\n\n```output\n.....\n..P..\n.....\n```',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int width, height, px, py;
            cin >> width >> height >> px >> py;

            return 0;
        }`,
      stdinHint: 'bredd höjd x y',
      tests: [
        { stdin: '5 3 2 1', expected: '.....\n..P..\n.....' },
        { stdin: '3 2 0 0', expected: 'P..\n...' },
        { stdin: '4 1 3 0', expected: '...P' },
      ],
      requires: [REQ.for],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int width, height, px, py;
            cin >> width >> height >> px >> py;
            for (int y = 0; y < height; y++) {
                for (int x = 0; x < width; x++) {
                    if (x == px && y == py) {
                        cout << "P";
                    } else {
                        cout << ".";
                    }
                }
                cout << endl;
            }
            return 0;
        }`,
      hints: ['Yttre loop för raderna (y), inre för kolumnerna (x).', 'endl efter den inre loopen.', 'if (x == px && y == py)'],
    },
    {
      id: 'm10-e15',
      kind: 'review',
      topic: 'for',
      also: ['debugging'],
      difficulty: 3,
      title: 'Granska: guldutdelning',
      goal: 'Granska en for-loop med off-by-one och fel variabel.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Programmet delar ut 25 guld per dag i n dagar och skriver ut totalen."',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int days;
            cin >> days;
            int gold = 0;
            for (int i = 1; i < days; i++) {
                gold += 25;
            }
            cout << "Guld: " << gold << endl;
            return 0;
        }`,
      bugLines: [8],
      statements: [
        { text: 'Loopen körs en gång för lite.', correct: true, why: 'Från 1 med < days blir det days − 1 varv.' },
        { text: 'gold borde deklareras inuti loopen.', correct: false, why: 'Då skulle summan nollställas varje varv.' },
        { text: 'Att ändra till i <= days rättar felet.', correct: true, why: 'Då blir det exakt days varv.' },
        { text: 'Koden ger fel för 0 dagar.', correct: false, why: 'Med 0 dagar körs loopen inte och guldet blir 0, vilket är rätt.' },
      ],
      stdinHint: 'antal dagar',
      tests: [
        { stdin: '4', expected: 'Guld: 100' },
        { stdin: '1', expected: 'Guld: 25' },
        { stdin: '0', expected: 'Guld: 0' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int days;
            cin >> days;
            int gold = 0;
            for (int i = 1; i <= days; i++) {
                gold += 25;
            }
            cout << "Guld: " << gold << endl;
            return 0;
        }`,
    },
  ],
};

export const m11: Module = {
  id: 'm11',
  level: 1,
  number: 11,
  title: 'Break och continue',
  topic: 'break',
  focus: true,
  summary: 'Avsluta loopar, hoppa över iterationer, menyer, strider och nästlade loopar.',
  lessons: [{ id: 'm11-l1', title: 'break och continue', minutes: 12, body: m11a }],
  generators: ['gen-break-predict'],
  exercises: [
    {
      id: 'm11-v01',
      kind: 'visualize',
      topic: 'break',
      difficulty: 2,
      title: 'Steg för steg: break',
      goal: 'Se att break lämnar loopen direkt.',
      prompt: 'Följ loopen och se vad som händer vid break.',
      ...vizBreak(),
    },
    {
      id: 'm11-v02',
      kind: 'visualize',
      topic: 'break',
      difficulty: 2,
      title: 'Steg för steg: continue',
      goal: 'Se att continue hoppar till nästa varv.',
      prompt: 'Följ loopen och se vad som hoppas över.',
      ...vizContinue(),
    },
    {
      id: 'm11-e01',
      kind: 'mcq',
      topic: 'break',
      difficulty: 1,
      title: 'break eller continue?',
      goal: 'Skilja på break och continue.',
      prompt: 'Vilket påstående stämmer?',
      options: [
        'break hoppar över resten av varvet, continue avslutar loopen',
        'break avslutar loopen, continue hoppar till nästa varv',
        'Båda avslutar loopen',
        'break avslutar programmet',
      ],
      correct: [1],
    },
    {
      id: 'm11-e02',
      kind: 'predict',
      topic: 'break',
      difficulty: 1,
      title: 'Hitta nyckeln',
      goal: 'Förutse output med break.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        for (int room = 1; room <= 5; room++) {
            cout << "Rum " << room << endl;
            if (room == 3) {
                cout << "Nyckel hittad!" << endl;
                break;
            }
        }
        cout << "Klar" << endl;`,
      expected: 'Rum 1\nRum 2\nRum 3\nNyckel hittad!\nKlar',
    },
    {
      id: 'm11-e03',
      kind: 'predict',
      topic: 'break',
      difficulty: 2,
      title: 'Hoppa över fällor',
      goal: 'Förutse output med continue.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int gold = 0;
        for (int i = 1; i <= 5; i++) {
            if (i == 2 || i == 4) {
                continue;
            }
            gold += 10;
        }
        cout << gold << endl;`,
      expected: '30',
    },
    {
      id: 'm11-e04',
      kind: 'predict',
      topic: 'break',
      also: ['for'],
      difficulty: 3,
      title: 'break i nästlad loop',
      goal: 'Förstå att break bara lämnar den innersta loopen.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        for (int floor = 1; floor <= 3; floor++) {
            for (int room = 1; room <= 3; room++) {
                if (room == 2) {
                    break;
                }
                cout << floor << "-" << room << " ";
            }
        }
        cout << endl;`,
      expected: '1-1 2-1 3-1',
    },
    {
      id: 'm11-e05',
      kind: 'predict',
      topic: 'break',
      also: ['while'],
      difficulty: 3,
      title: 'Strid med break',
      goal: 'Följa en while(true)-strid som avslutas med break.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        int hero = 20;
        int enemy = 25;
        while (true) {
            enemy -= 10;
            if (enemy <= 0) {
                cout << "Seger" << endl;
                break;
            }
            hero -= 8;
            if (hero <= 0) {
                cout << "Förlust" << endl;
                break;
            }
        }
        cout << hero << " " << enemy << endl;`,
      expected: 'Seger\n4 -5',
    },
    {
      id: 'm11-e06',
      kind: 'mcq',
      topic: 'break',
      also: ['while'],
      difficulty: 3,
      title: 'continue i while',
      goal: 'Upptäcka en oändlig loop orsakad av continue.',
      prompt: 'Vad händer?',
      code: cpp`
        int i = 0;
        while (i < 5) {
            if (i == 2) {
                continue;
            }
            cout << i;
            i++;
        }`,
      options: ['Skriver 0134', 'Skriver 01 och fastnar sedan i en oändlig loop', 'Skriver 01234', 'Kompileringsfel'],
      correct: [1],
      explanation: 'När i är 2 hoppar continue över i++. i förblir 2 för alltid.',
    },
    {
      id: 'm11-e07',
      kind: 'fill',
      topic: 'break',
      difficulty: 2,
      title: 'Avsluta menyn',
      goal: 'Använda break för att lämna en meny.',
      prompt: "Fyll i så att menyn avslutas när användaren skriver q. Inmatning: `a a q`.",
      code: cpp`
        char c;
        int actions = 0;
        while (true) {
            cin >> c;
            if (c == 'q') {
                ___;
            }
            actions++;
        }
        cout << actions << endl;`,
      answers: [['break']],
      stdin: 'a a q',
      expectedOutput: '2',
    },
    {
      id: 'm11-e08',
      kind: 'fix',
      variant: 'logic',
      topic: 'break',
      difficulty: 3,
      title: 'Fienden slår efter döden',
      goal: 'Placera break på rätt ställe.',
      prompt: 'När fienden besegras ska striden sluta direkt, utan motanfall. Nu tar hjälten skada även i sista rundan. Rätta det.',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hero = 30;
            int enemy = 20;
            while (true) {
                enemy -= 10;
                hero -= 6;
                if (enemy <= 0) {
                    break;
                }
            }
            cout << "Hjälte: " << hero << endl;
            return 0;
        }`,
      bugLines: [9, 10, 11, 12],
      tests: [{ expected: 'Hjälte: 24' }],
      requires: [REQ.break],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hero = 30;
            int enemy = 20;
            while (true) {
                enemy -= 10;
                if (enemy <= 0) {
                    break;
                }
                hero -= 6;
            }
            cout << "Hjälte: " << hero << endl;
            return 0;
        }`,
      hints: ['I vilken ordning ska saker hända i varje runda?', 'Kontrollen om fienden dött måste ske innan den slår.', 'Flytta if-satsen med break till direkt efter enemy -= 10;'],
    },
    {
      id: 'm11-e09',
      kind: 'write',
      topic: 'break',
      also: ['for'],
      difficulty: 2,
      title: 'Leta efter skatten',
      goal: 'Avsluta en sökning med break.',
      prompt:
        'Läs in vilken kista (1–10) som innehåller skatten. Öppna kistor från 1 och uppåt med en for-loop. Skriv `Öppnar kista K` för varje, och `Skatt!` när rätt kista öppnas – avsluta då loopen med break.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int treasure;
            cin >> treasure;

            return 0;
        }`,
      stdinHint: 't.ex. 3',
      tests: [
        { stdin: '3', expected: 'Öppnar kista 1\nÖppnar kista 2\nÖppnar kista 3\nSkatt!' },
        { stdin: '1', expected: 'Öppnar kista 1\nSkatt!' },
      ],
      requires: [REQ.for, REQ.break],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int treasure;
            cin >> treasure;
            for (int chest = 1; chest <= 10; chest++) {
                cout << "Öppnar kista " << chest << endl;
                if (chest == treasure) {
                    cout << "Skatt!" << endl;
                    break;
                }
            }
            return 0;
        }`,
      hints: ['for (int chest = 1; chest <= 10; chest++)', 'Skriv ut först, kontrollera sedan.', 'if (chest == treasure) { ...; break; }'],
    },
    {
      id: 'm11-e10',
      kind: 'write',
      topic: 'break',
      also: ['for'],
      difficulty: 2,
      title: 'Hoppa över tomma platser',
      goal: 'Använda continue för att hoppa över iterationer.',
      prompt:
        'Inventariet har 6 platser. Läs in 6 tal (0 = tom plats, annars antal föremål). Använd continue för att hoppa över tomma platser. Skriv `Plats P: X` för de andra, och sist `Föremål: T`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {

            return 0;
        }`,
      stdinHint: '6 tal, t.ex. 3 0 0 2 0 5',
      tests: [
        { stdin: '3 0 0 2 0 5', expected: 'Plats 1: 3\nPlats 4: 2\nPlats 6: 5\nFöremål: 10' },
        { stdin: '0 0 0 0 0 0', expected: 'Föremål: 0' },
      ],
      requires: [REQ.continue],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int total = 0;
            for (int slot = 1; slot <= 6; slot++) {
                int count;
                cin >> count;
                if (count == 0) {
                    continue;
                }
                cout << "Plats " << slot << ": " << count << endl;
                total += count;
            }
            cout << "Föremål: " << total << endl;
            return 0;
        }`,
      hints: ['Läs in ett tal per varv inuti loopen.', 'if (count == 0) continue;', 'Utskriften och summeringen kommer efter continue-kontrollen.'],
    },
    {
      id: 'm11-e11',
      kind: 'write',
      topic: 'break',
      also: ['while', 'char'],
      difficulty: 3,
      title: 'Strid eller fly',
      goal: 'Använda break för flera sätt att lämna en loop.',
      prompt:
        'Hjälten har 20 HP, fienden 30. Läs in val i en `while (true)`: `a` = du slår 10 (fienden slår tillbaka 6 om den lever), `f` = fly. Skriv efter varje attack `Du: H Fiende: F`. Avsluta med break vid seger (`Seger!`), förlust (`Förlust!`) eller flykt (`Du flydde!`).',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hero = 20;
            int enemy = 30;
            char choice;

            return 0;
        }`,
      stdinHint: 't.ex. a a a',
      tests: [
        { stdin: 'a a a', expected: 'Du: 14 Fiende: 20\nDu: 8 Fiende: 10\nDu: 8 Fiende: 0\nSeger!' },
        { stdin: 'a f', expected: 'Du: 14 Fiende: 20\nDu flydde!' },
        { stdin: 'f', expected: 'Du flydde!' },
      ],
      requires: [REQ.break],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hero = 20;
            int enemy = 30;
            char choice;
            while (true) {
                cin >> choice;
                if (choice == 'f') {
                    cout << "Du flydde!" << endl;
                    break;
                }
                if (choice == 'a') {
                    enemy -= 10;
                    if (enemy > 0) {
                        hero -= 6;
                    }
                    cout << "Du: " << hero << " Fiende: " << enemy << endl;
                    if (enemy <= 0) {
                        cout << "Seger!" << endl;
                        break;
                    }
                    if (hero <= 0) {
                        cout << "Förlust!" << endl;
                        break;
                    }
                }
            }
            return 0;
        }`,
      hints: ['Tre break: flykt, seger, förlust.', 'Fienden slår bara tillbaka om den lever.', 'Skriv ut läget innan du kontrollerar seger och förlust.'],
    },
    {
      id: 'm11-e12',
      kind: 'review',
      topic: 'break',
      also: ['debugging'],
      difficulty: 4,
      title: 'Granska: break på fel ställe',
      goal: 'Hitta fel användning av break och continue.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Programmet läser 5 skador och summerar dem, men hoppar över negativa värden (ogiltiga)."',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int total = 0;
            for (int i = 0; i < 5; i++) {
                int dmg;
                cin >> dmg;
                if (dmg < 0) {
                    break;
                }
                total += dmg;
            }
            cout << "Total: " << total << endl;
            return 0;
        }`,
      bugLines: [10],
      statements: [
        { text: 'break avslutar hela loopen vid första negativa värdet, så resten läses aldrig.', correct: true, why: 'Det ska vara continue för att bara hoppa över värdet.' },
        { text: 'Att byta break mot continue rättar felet.', correct: true, why: 'continue hoppar över just det värdet och fortsätter med nästa.' },
        { text: 'total borde vara en double.', correct: false, why: 'Skadorna är heltal.' },
        { text: 'Loopen läser 6 värden.', correct: false, why: 'i går 0–4, alltså 5 värden.' },
      ],
      stdinHint: '5 tal, t.ex. 4 -1 6 2 3',
      tests: [
        { stdin: '4 -1 6 2 3', expected: 'Total: 15' },
        { stdin: '1 2 3 4 5', expected: 'Total: 15' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int total = 0;
            for (int i = 0; i < 5; i++) {
                int dmg;
                cin >> dmg;
                if (dmg < 0) {
                    continue;
                }
                total += dmg;
            }
            cout << "Total: " << total << endl;
            return 0;
        }`,
    },
  ],
};

export const m12: Module = {
  id: 'm12',
  level: 1,
  number: 12,
  title: 'Kombinera grundläggande programmering',
  topic: 'kombinera',
  focus: true,
  summary: 'Vapenbutik, stridsarena, hälsosystem, karaktärsskapare, levelsystem och huvudmenyer.',
  lessons: [{ id: 'm12-l1', title: 'Kombinera grundläggande programmering', minutes: 12, body: m12a }],
  generators: ['gen-shop-write'],
  exercises: [
    {
      id: 'm12-e01',
      kind: 'predict',
      topic: 'kombinera',
      also: ['while', 'ifelse'],
      difficulty: 3,
      title: 'Spel-loopen',
      goal: 'Förutse output från ett program som kombinerar loop, meny och villkor.',
      prompt: 'Inmatningen är `u u v q`. Vad skrivs ut?',
      code: cpp`
        int hp = 50;
        int gold = 0;
        char c = ' ';
        while (c != 'q') {
            cin >> c;
            if (c == 'u') {
                gold += 10;
                hp -= 15;
            } else if (c == 'v') {
                hp += 20;
                if (hp > 50) {
                    hp = 50;
                }
            }
        }
        cout << hp << " " << gold << endl;`,
      stdin: 'u u v q',
      expected: '40 20',
    },
    {
      id: 'm12-e02',
      kind: 'order',
      topic: 'kombinera',
      also: ['while'],
      difficulty: 3,
      title: 'Sortera spel-loopen',
      goal: 'Ordna delarna i en spel-loop.',
      prompt: 'Sortera raderna. Med inmatningen `l l q` ska utskriften bli `Level 3`.',
      lines: ['int level = 1;', "char c = ' ';", "while (c != 'q') {", 'cin >> c;', "if (c == 'l') {", 'level++;', '}', '}', 'cout << "Level " << level << endl;'],
      alternatives: [[1, 0, 2, 3, 4, 5, 6, 7, 8]],
      stdin: 'l l q',
      expectedOutput: 'Level 3',
    },
    {
      id: 'm12-e03',
      kind: 'write',
      topic: 'kombinera',
      also: ['ifelse', 'char', 'while'],
      difficulty: 3,
      title: 'Vapenbutik med flera föremål',
      goal: 'Bygga en butik med meny, loop och guldkontroll.',
      prompt:
        'Spelaren har 100 guld. Butiken säljer `s` Svärd (40), `b` Båge (30), `d` Dryck (10). `q` lämnar. Läs val i en loop:\n\n- Köp lyckas: `Köpte X. Guld: G`\n- För lite guld: `Inte råd med X`\n- Okänt val: `Finns inte`\n\nNär spelaren lämnar: `Tack för besöket! Guld kvar: G`',
      starter: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            int gold = 100;
            char choice = ' ';

            return 0;
        }`,
      stdinHint: 't.ex. s b d d x q',
      tests: [
        {
          name: 'Flera köp tills guldet tar slut',
          stdin: 's b b d q',
          expected: 'Köpte Svärd. Guld: 60\nKöpte Båge. Guld: 30\nKöpte Båge. Guld: 0\nInte råd med Dryck\nTack för besöket! Guld kvar: 0',
        },
        { name: 'Ogiltigt val', stdin: 'x d q', expected: 'Finns inte\nKöpte Dryck. Guld: 90\nTack för besöket! Guld kvar: 90' },
        { name: 'Lämnar direkt', stdin: 'q', expected: 'Tack för besöket! Guld kvar: 100' },
        { name: 'Exakt rätt summa', stdin: 's s s q', expected: 'Köpte Svärd. Guld: 60\nKöpte Svärd. Guld: 20\nInte råd med Svärd\nTack för besöket! Guld kvar: 20' },
      ],
      requires: [REQ.while],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            int gold = 100;
            char choice = ' ';
            while (choice != 'q') {
                cin >> choice;
                if (choice == 'q') {
                    break;
                }
                string item = "";
                int price = 0;
                if (choice == 's') {
                    item = "Svärd";
                    price = 40;
                } else if (choice == 'b') {
                    item = "Båge";
                    price = 30;
                } else if (choice == 'd') {
                    item = "Dryck";
                    price = 10;
                } else {
                    cout << "Finns inte" << endl;
                    continue;
                }
                if (gold >= price) {
                    gold -= price;
                    cout << "Köpte " << item << ". Guld: " << gold << endl;
                } else {
                    cout << "Inte råd med " << item << endl;
                }
            }
            cout << "Tack för besöket! Guld kvar: " << gold << endl;
            return 0;
        }`,
      hints: [
        'Skelett: while-loop, läs val, hantera q, sedan ett val per föremål.',
        'Ett knep: spara namn och pris i variabler (item, price) i varje gren, och gör själva köpet på ett ställe efteråt.',
        'Köpet: if (gold >= price) { gold -= price; ... } else { ... }',
        'För ogiltigt val: skriv "Finns inte" och använd continue så att köp-koden hoppas över.',
      ],
    },
    {
      id: 'm12-e04',
      kind: 'write',
      topic: 'kombinera',
      also: ['while', 'ifelse'],
      difficulty: 3,
      title: 'Levelsystem',
      goal: 'Kombinera loopar och beräkningar till ett levelsystem.',
      prompt:
        'Spelaren börjar på level 1 med 0 XP. Det krävs `level * 100` XP för att gå upp en level (XP:n förbrukas). Läs in ett antal XP-belöningar (sista talet är 0, som avslutar). Efter varje belöning: gå upp så många levels som XP:n räcker till och skriv `Level up! Nu level L` för varje. Sist: `Level L, XP X`.\n\nExempel `150 250 0`:\n\n```output\nLevel up! Nu level 2\nLevel up! Nu level 3\nLevel 3, XP 100\n```',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int level = 1;
            int xp = 0;

            return 0;
        }`,
      stdinHint: 'belöningar, avsluta med 0',
      tests: [
        { stdin: '150 250 0', expected: 'Level up! Nu level 2\nLevel up! Nu level 3\nLevel 3, XP 100' },
        { stdin: '50 0', expected: 'Level 1, XP 50' },
        { stdin: '700 0', expected: 'Level up! Nu level 2\nLevel up! Nu level 3\nLevel up! Nu level 4\nLevel 4, XP 100' },
      ],
      requires: [REQ.while],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int level = 1;
            int xp = 0;
            int reward;
            cin >> reward;
            while (reward != 0) {
                xp += reward;
                while (xp >= level * 100) {
                    xp -= level * 100;
                    level++;
                    cout << "Level up! Nu level " << level << endl;
                }
                cin >> reward;
            }
            cout << "Level " << level << ", XP " << xp << endl;
            return 0;
        }`,
      hints: [
        'Yttre loop: läs belöningar tills 0.',
        'Inre loop: så länge xp räcker till nästa level.',
        'I den inre loopen: dra av kostnaden FÖRE level++ (kostnaden beror på nuvarande level).',
        'while (xp >= level * 100) { xp -= level * 100; level++; ... }',
      ],
    },
    {
      id: 'm12-e05',
      kind: 'write',
      topic: 'kombinera',
      also: ['io', 'ifelse'],
      difficulty: 3,
      title: 'Karaktärsskapare',
      goal: 'Kombinera inmatning, validering och val.',
      prompt:
        'Läs in namn (ett ord) och klass: `k` Krigare (HP 120, skada 8), `m` Magiker (HP 70, skada 14), `t` Tjuv (HP 90, skada 10). Ogiltig klass ger Krigare. Skriv:\n\n```output\nNamn: Arin\nKlass: Magiker\nHP: 70\nSkada: 14\n```',
      starter: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {

            return 0;
        }`,
      stdinHint: 'namn klass, t.ex. Arin m',
      tests: [
        { stdin: 'Arin m', expected: 'Namn: Arin\nKlass: Magiker\nHP: 70\nSkada: 14' },
        { stdin: 'Bo k', expected: 'Namn: Bo\nKlass: Krigare\nHP: 120\nSkada: 8' },
        { stdin: 'Lo t', expected: 'Namn: Lo\nKlass: Tjuv\nHP: 90\nSkada: 10' },
        { stdin: 'Eda z', expected: 'Namn: Eda\nKlass: Krigare\nHP: 120\nSkada: 8' },
      ],
      solution: cpp`
        #include <iostream>
        #include <string>
        using namespace std;

        int main() {
            string name;
            char type;
            cin >> name >> type;
            string className = "Krigare";
            int hp = 120;
            int damage = 8;
            if (type == 'm') {
                className = "Magiker";
                hp = 70;
                damage = 14;
            } else if (type == 't') {
                className = "Tjuv";
                hp = 90;
                damage = 10;
            }
            cout << "Namn: " << name << endl;
            cout << "Klass: " << className << endl;
            cout << "HP: " << hp << endl;
            cout << "Skada: " << damage << endl;
            return 0;
        }`,
      hints: ['Ge variablerna krigarens värden som standard.', 'Ändra dem bara för m och t.', 'Då hamnar både k och ogiltiga val automatiskt på Krigare.'],
    },
    {
      id: 'm12-e06',
      kind: 'write',
      topic: 'kombinera',
      also: ['while', 'for', 'logik'],
      difficulty: 4,
      title: 'Arenan',
      goal: 'Kombinera en for-loop över fiender med en while-strid.',
      prompt:
        'Hjälten har 50 HP och slår 12. Läs in antal fiender n och sedan varje fiendes HP. Fiender slår 5. Slåss mot en fiende i taget (hjälten slår först, fienden slår tillbaka om den lever). Efter varje besegrad fiende: `Fiende F besegrad. HP: H`. Om hjälten dör: `Hjälten föll mot fiende F` och avsluta. Om alla besegras: `Arenan vunnen!`',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hero = 50;
            int n;
            cin >> n;

            return 0;
        }`,
      stdinHint: 'n följt av n HP-värden, t.ex. 2 20 30',
      tests: [
        { stdin: '2 20 30', expected: 'Fiende 1 besegrad. HP: 45\nFiende 2 besegrad. HP: 35\nArenan vunnen!' },
        { stdin: '3 60 60 60', expected: 'Fiende 1 besegrad. HP: 30\nFiende 2 besegrad. HP: 10\nHjälten föll mot fiende 3' },
        { stdin: '1 12', expected: 'Fiende 1 besegrad. HP: 50\nArenan vunnen!' },
      ],
      requires: [REQ.for, REQ.while],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hero = 50;
            int n;
            cin >> n;
            bool alive = true;
            for (int i = 1; i <= n; i++) {
                int enemy;
                cin >> enemy;
                while (hero > 0 && enemy > 0) {
                    enemy -= 12;
                    if (enemy > 0) {
                        hero -= 5;
                    }
                }
                if (hero <= 0) {
                    cout << "Hjälten föll mot fiende " << i << endl;
                    alive = false;
                    break;
                }
                cout << "Fiende " << i << " besegrad. HP: " << hero << endl;
            }
            if (alive) {
                cout << "Arenan vunnen!" << endl;
            }
            return 0;
        }`,
      hints: [
        'Yttre for-loop över fienderna, inre while-loop för en strid.',
        'Läs in fiendens HP i början av varje varv i for-loopen.',
        'Efter while: kontrollera om hjälten dog → skriv och break.',
        'En bool alive avgör om "Arenan vunnen!" ska skrivas efter for-loopen.',
      ],
    },
    {
      id: 'm12-e07',
      kind: 'explain',
      topic: 'kombinera',
      difficulty: 3,
      title: 'Planera innan du kodar',
      goal: 'Bryta ned en spelidé i variabler, loopar och villkor.',
      prompt:
        'Du ska be Claude skriva ett litet program: "En smed där spelaren kan förbättra sitt svärd. Varje förbättring kostar 20 guld mer än den förra (20, 40, 60...) och ökar skadan med 3. Spelaren väljer förbättra eller lämna." Skriv en plan: vilka variabler, vilken loop, vilka villkor och vad som händer efter loopen.',
      code: '// Ingen kod – skriv din plan i rutan.',
      modelAnswer:
        'Variabler: int gold (inläst), int damage (t.ex. 10), int cost = 20, char choice. Loop: while (choice != \'l\') eller while(true) med break – antalet förbättringar är okänt, så while passar. I varje varv: visa guld, skada och nästa kostnad, läs val. Om val = förbättra: if (gold >= cost) { gold -= cost; damage += 3; cost += 20; } else skriv "för lite guld". Om val = lämna: avsluta loopen. Okänt val: felmeddelande. Efter loopen: skriv ut slutlig skada och guld. Gränsfall att testa: exakt rätt guld, för lite guld direkt, flera förbättringar i rad.',
      checklist: ['Variabler med startvärden (gold, damage, cost)', 'while-loop eftersom antalet varv är okänt', 'Villkor för att ha råd (>=)', 'cost ökar efter varje köp', 'Vad som händer efter loopen', 'Gränsfall att testa'],
    },
    {
      id: 'm12-e08',
      kind: 'review',
      topic: 'kombinera',
      also: ['debugging', 'while'],
      difficulty: 4,
      title: 'Granska: hälsosystem',
      goal: 'Granska ett större AI-program med flera samverkande fel.',
      prompt: 'Granska koden. Markera felaktiga rader och välj påståendena som stämmer.',
      claim: 'Claude: "Spelaren har 100 HP (max 100). Kommandon: s = skada 30, l = läk 25 (aldrig över max), q = avsluta. Spelet slutar också om HP når 0."',
      code: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hp = 100;
            char c = ' ';
            while (c != 'q' || hp > 0) {
                cin >> c;
                if (c == 's') {
                    hp -= 30;
                } else if (c == 'l') {
                    hp += 25;
                }
                cout << "HP: " << hp << endl;
            }
            cout << "Slut" << endl;
            return 0;
        }`,
      bugLines: [7, 12],
      statements: [
        { text: 'Villkoret på rad 7 ska använda && – med || avslutas loopen inte med q så länge HP > 0.', correct: true, why: 'Loopen ska fortsätta bara om man inte valt q OCH lever.' },
        { text: 'Läkning kan ta HP över 100.', correct: true, why: 'Det saknas en kontroll som begränsar hp till 100.' },
        { text: 'Loopen kan aldrig avslutas.', correct: false, why: 'Med || avslutas den bara när q valts OCH HP är 0 eller lägre – fel krav, men inte omöjligt.' },
        { text: 'char c borde vara en string.', correct: false, why: 'Kommandona är enstaka bokstäver.' },
      ],
      stdinHint: 't.ex. s l l q',
      tests: [
        { stdin: 's l l q', expected: 'HP: 70\nHP: 95\nHP: 100\nHP: 100\nSlut' },
        { stdin: 's s s s', expected: 'HP: 70\nHP: 40\nHP: 10\nHP: -20\nSlut' },
      ],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int hp = 100;
            char c = ' ';
            while (c != 'q' && hp > 0) {
                cin >> c;
                if (c == 's') {
                    hp -= 30;
                } else if (c == 'l') {
                    hp += 25;
                    if (hp > 100) {
                        hp = 100;
                    }
                }
                cout << "HP: " << hp << endl;
            }
            cout << "Slut" << endl;
            return 0;
        }`,
    },
  ],
};
