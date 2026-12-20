// Spelmatematik 8–14: 3D, avstånd, vektorer, rörelse, vinklar, interpolation och matte i Unreal.
// Unreal-kod visas bara som text (cpp-norun) – den kan inte köras i appen.
import { cpp, REQ } from '../helpers';
import type { PredictExercise, WriteExercise } from '../types';
import { calc, lesson, mcq, type MathModule } from './util';

const x08: MathModule = {
  id: 'x08',
  level: 0,
  number: 8,
  title: '3D-koordinater',
  topic: 'matte',
  summary: 'Tre axlar (x, y, z) och hur Unreal använder dem.',
  lessons: [
    {
      id: 'x08-l1',
      title: 'Ett tal till: z',
      minutes: 8,
      body: lesson`
        I 3D behövs tre tal: **(x, y, z)**. Det fungerar precis som i 2D, med en axel till.

        **I Unreal Engine:**

        - **X** pekar framåt
        - **Y** pekar åt höger
        - **Z** pekar uppåt
        - Enheten är **centimeter**: Z = 200 är två meter upp.

        Att flytta i 3D är att lägga ihop varje axel för sig: (1, 2, 3) + (4, 0, −1) = (5, 2, 2).

        I vanlig C++ kan du göra en egen typ med tre tal:

        \`\`\`cpp
        struct Vec3 {
            int x;
            int y;
            int z;
        };
        Vec3 pos = {100, 0, 50};
        pos.z += 200;
        cout << pos.x << " " << pos.y << " " << pos.z << endl;
        \`\`\`

        I Unreal finns typen färdig och heter \`FVector\` (koden körs bara i Unreal):

        \`\`\`cpp-norun
        FVector Location(100.f, 0.f, 50.f);
        Location.Z += 200.f;
        SetActorLocation(Location);
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x08-e01', 1, 'Uppåt i Unreal', 'Vilken axel pekar uppåt i Unreal Engine?', ['X', 'Y', 'Z'], 2, 'I Unreal är Z uppåt, X framåt och Y åt höger.'),
    mcq('x08-e02', 1, 'Antal tal', 'Hur många tal behövs för att beskriva en punkt i 3D?', ['2', '3', '4', '1'], 1, 'x, y och z.'),
    calc('x08-e03', 1, 'Lägg ihop', 'Lägg ihop axel för axel.', '(1, 2, 3) + (4, 0, -1) = (___, ___, ___)', [5, 2, 2], 'x: 1 + 4, y: 2 + 0, z: 3 − 1.'),
    calc('x08-e04', 1, 'Hopp', 'En Actor står på Z = 200 (cm) och hoppar 50 cm uppåt.', 'Z = ___', [250], '200 + 50 = 250 centimeter.'),
    {
      id: 'x08-e05',
      kind: 'predict',
      topic: 'matte',
      also: ['structs'],
      difficulty: 2,
      title: 'Egen 3D-typ',
      goal: 'Lägga ihop två 3D-punkter med en struct.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        struct Vec3 {
            int x;
            int y;
            int z;
        };
        Vec3 a = {1, 2, 3};
        Vec3 b = {4, 0, -1};
        Vec3 sum = {a.x + b.x, a.y + b.y, a.z + b.z};
        cout << sum.x << " " << sum.y << " " << sum.z << endl;`,
      expected: '5 2 2',
      explanation: 'Varje axel läggs ihop för sig.',
    } satisfies PredictExercise,
  ],
};

const x09: MathModule = {
  id: 'x09',
  level: 0,
  number: 9,
  title: 'Avstånd och Pythagoras',
  topic: 'matte',
  summary: 'Hur långt är det till fienden? Pythagoras sats och avstånd i kvadrat.',
  playground: 'points',
  lessons: [
    {
      id: 'x09-l1',
      title: 'Pythagoras i spel',
      minutes: 12,
      body: lesson`
        Avståndet mellan två punkter är hypotenusan i en rätvinklig triangel.

        1. **dx** = skillnaden i x, **dy** = skillnaden i y.
        2. **Pythagoras:** avstånd² = dx² + dy².
        3. **Avstånd** = roten ur (dx² + dy²).

        Från (1, 1) till (7, 9): dx = 6, dy = 8, avstånd = √(36 + 64) = √100 = 10.

        **Avstånd i kvadrat:** för att bara *jämföra* ("är fienden inom 10 meter?") behövs ingen rot. Jämför dx² + dy² med 10² = 100. Det är snabbare och undviker decimaler – spel gör så hela tiden.

        I 3D läggs dz² till: avstånd = √(dx² + dy² + dz²).

        \`\`\`cpp
        #include <iostream>
        #include <cmath>
        using namespace std;

        int main() {
            int dx = 7 - 1;
            int dy = 9 - 1;
            cout << "Avstånd: " << sqrt(dx * dx + dy * dy) << endl;
            int range = 10;
            if (dx * dx + dy * dy <= range * range) {
                cout << "Inom räckhåll" << endl;
            }
            return 0;
        }
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x09-e01', 1, '3-4-5', 'Hur långt är det från (0, 0) till (3, 4)?', ['7', '5', '12', '25'], 1, '√(9 + 16) = √25 = 5.'),
    mcq('x09-e02', 2, 'Varför i kvadrat?', 'Varför jämför spel ofta avståndet i kvadrat i stället för det riktiga avståndet?', ['Det blir mer exakt', 'Roten behövs inte för att jämföra, så det går snabbare', 'Det är det enda som fungerar i 3D', 'Kvadrater är alltid heltal'], 1, 'Om a² ≤ b² så är a ≤ b (för positiva tal). Roten kan hoppas över.'),
    calc('x09-e03', 2, 'Avstånd', 'Från (1, 1) till (7, 9).', 'dx = ___, dy = ___, avstånd = ___', [6, 8, 10], '√(36 + 64) = √100 = 10.'),
    calc('x09-e04', 2, 'Annan triangel', 'dx = 5 och dy = 12.', 'avstånd = ___', [Math.sqrt(5 * 5 + 12 * 12)], '√(25 + 144) = √169 = 13.'),
    {
      id: 'x09-e05',
      kind: 'predict',
      topic: 'matte',
      difficulty: 2,
      title: 'sqrt i C++',
      goal: 'Räkna ut ett avstånd med sqrt.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        #include <cmath>
        using namespace std;

        int main() {
            double dx = 6;
            double dy = 8;
            cout << dx * dx + dy * dy << endl;
            cout << sqrt(dx * dx + dy * dy) << endl;
            return 0;
        }`,
      expected: '100\n10',
      explanation: '36 + 64 = 100, och roten ur 100 är 10.',
    } satisfies PredictExercise,
    {
      id: 'x09-e06',
      kind: 'write',
      topic: 'matte',
      also: ['ifelse'],
      difficulty: 3,
      title: 'Inom räckhåll?',
      goal: 'Använda avstånd i kvadrat för att jämföra utan rot.',
      prompt: 'Läs in spelarens position (px py), fiendens position (ex ey) och räckvidden. Skriv `Inom räckhåll` om avståndet är högst räckvidden, annars `För långt bort`. Använd heltal och jämför avståndet i kvadrat.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int px, py, ex, ey, range;
            cin >> px >> py >> ex >> ey >> range;

            return 0;
        }`,
      stdinHint: 'px py ex ey räckvidd, t.ex. 0 0 3 4 5',
      tests: [
        { stdin: '0 0 3 4 5', expected: 'Inom räckhåll' },
        { stdin: '0 0 3 4 4', expected: 'För långt bort' },
        { stdin: '-2 1 4 9 10', expected: 'Inom räckhåll' },
        { stdin: '1 1 1 1 0', expected: 'Inom räckhåll' },
        { stdin: '0 0 10 0 9', expected: 'För långt bort' },
      ],
      requires: [REQ.if],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int main() {
            int px, py, ex, ey, range;
            cin >> px >> py >> ex >> ey >> range;
            int dx = ex - px;
            int dy = ey - py;
            if (dx * dx + dy * dy <= range * range) {
                cout << "Inom räckhåll" << endl;
            } else {
                cout << "För långt bort" << endl;
            }
            return 0;
        }`,
      hints: ['dx = ex - px och dy = ey - py.', 'Jämför dx * dx + dy * dy med range * range.', 'Exakt på gränsen räknas som inom räckhåll: använd <=.'],
    } satisfies WriteExercise,
  ],
};

const x10: MathModule = {
  id: 'x10',
  level: 0,
  number: 10,
  title: 'Vektorer och riktningar',
  topic: 'matte',
  summary: 'Riktning från A till B, normalisering och rörelse med fart.',
  playground: 'points',
  lessons: [
    {
      id: 'x10-l1',
      title: 'Pilen från A till B',
      minutes: 12,
      body: lesson`
        En **vektor** är en pil: den har en riktning och en längd. (3, 4) betyder "3 åt höger och 4 upp", och längden är 5.

        **Riktning från A till B** = B − A. Fienden på (1, 1) som vill gå mot spelaren på (4, 5) har riktningen (3, 4).

        **Normalisera:** dela med längden så att pilen blir exakt 1 lång. (3, 4) / 5 = (0.6, 0.8). Nu beskriver den bara *riktningen*.

        **Rörelse:** riktning (längd 1) · fart = förflyttning. Med fart 5: (0.6, 0.8) · 5 = (3, 4) per sekund.

        Varför normalisera? Utan det går fienden fortare ju längre bort spelaren är. Med normaliserad riktning går den alltid lika fort.

        \`\`\`cpp
        #include <iostream>
        #include <cmath>
        using namespace std;

        int main() {
            double dx = 4 - 1;
            double dy = 5 - 1;
            double len = sqrt(dx * dx + dy * dy);
            cout << "Riktning: " << dx / len << ", " << dy / len << endl;
            return 0;
        }
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x10-e01', 1, 'Från A till B', 'Vilken är riktningen från (1, 1) till (4, 5)?', ['(3, 4)', '(5, 6)', '(-3, -4)', '(4, 5)'], 0, 'B − A = (4 − 1, 5 − 1).'),
    mcq('x10-e02', 1, 'Normaliserad', 'Hur lång är en normaliserad vektor?', ['0', '1', 'Lika lång som innan', '100'], 1, 'Normalisering gör längden till 1 och behåller riktningen.'),
    calc('x10-e03', 2, 'Normalisera', '(3, 4) har längden 5.', '(3, 4) normaliserad = (___, ___)', [3 / 5, 4 / 5], 'Dela båda med längden 5.'),
    calc('x10-e04', 1, 'Fart', 'Riktningen (0, 1) är redan normaliserad. Farten är 5.', 'Förflyttning = (0, ___)', [5], '(0, 1) · 5 = (0, 5).'),
    {
      id: 'x10-e05',
      kind: 'predict',
      topic: 'matte',
      difficulty: 3,
      title: 'Normalisera i C++',
      goal: 'Räkna ut riktning och längd och normalisera.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        #include <iostream>
        #include <cmath>
        using namespace std;

        int main() {
            double dx = 4 - 1;
            double dy = 5 - 1;
            double len = sqrt(dx * dx + dy * dy);
            cout << dx << " " << dy << " " << len << endl;
            cout << dx / len << " " << dy / len << endl;
            return 0;
        }`,
      expected: '3 4 5\n0.6 0.8',
      explanation: 'Riktningen är (3, 4) med längden 5. Delat med 5 blir det (0,6, 0,8).',
    } satisfies PredictExercise,
  ],
};

const x11: MathModule = {
  id: 'x11',
  level: 0,
  number: 11,
  title: 'Hastighet, tid och acceleration',
  topic: 'matte',
  summary: 'Position, fart och DeltaTime – så rör sig saker lika fort på alla datorer.',
  lessons: [
    {
      id: 'x11-l1',
      title: 'Varje frame',
      minutes: 12,
      body: lesson`
        **Sträcka = fart · tid.** 300 cm/s i 0,5 sekunder är 150 cm.

        Ett spel ritar många **frames** per sekund. Tiden sedan förra framen heter **DeltaTime** (i Unreal ofta \`DeltaTime\` i \`Tick\`). Vid 60 frames per sekund är den ungefär 0,016 s.

        Varje frame:

        - \`position += speed * deltaTime\`
        - \`speed += acceleration * deltaTime\`

        **Varför DeltaTime?** Utan den rör sig saker fortare på en snabb dator (fler frames). Med DeltaTime blir det samma sträcka per sekund oavsett antal frames.

        \`\`\`cpp
        double x = 0;
        double speed = 100;
        double dt = 0.5;
        for (int frame = 1; frame <= 3; frame++) {
            x += speed * dt;
            cout << "Frame " << frame << ": x = " << x << endl;
        }
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x11-e01', 1, 'Sträcka', 'En karaktär går 300 cm/s i 0,5 sekunder. Hur långt?', ['600 cm', '150 cm', '300,5 cm', '60 cm'], 1, '300 · 0,5 = 150.'),
    mcq('x11-e02', 2, 'DeltaTime', 'Varför multipliceras farten med DeltaTime varje frame?', ['För att spelet ska gå snabbare', 'För att rörelsen ska bli lika snabb oavsett antal frames per sekund', 'För att DeltaTime alltid är 1', 'Det behövs bara i 2D'], 1, 'Fler frames betyder mindre DeltaTime, så sträckan per sekund blir densamma.'),
    calc('x11-e03', 2, 'En frame', 'Fart 600 cm/s, DeltaTime 0.016 s.', 'Förflyttning denna frame = ___ cm', [600 * 0.016], '600 · 0,016 = 9,6.'),
    calc('x11-e04', 2, 'Acceleration', 'Farten börjar på 0 och accelerationen är 10 per sekund i 3 sekunder.', 'Fart = ___', [0 + 10 * 3], '0 + 10 · 3 = 30.'),
    {
      id: 'x11-e05',
      kind: 'predict',
      topic: 'matte',
      also: ['for'],
      difficulty: 2,
      title: 'Rörelse per frame',
      goal: 'Följa position och fart över några frames.',
      prompt: 'Vad skrivs ut?',
      code: cpp`
        double x = 0;
        double speed = 100;
        double dt = 0.5;
        for (int frame = 1; frame <= 3; frame++) {
            x += speed * dt;
            cout << x << " ";
        }
        cout << endl;
        speed += 20 * dt;
        cout << speed << endl;`,
      expected: '50 100 150\n110',
      explanation: 'Varje frame läggs 100 · 0,5 = 50 till. Accelerationen 20 i 0,5 s ger +10 i fart.',
    } satisfies PredictExercise,
  ],
};

const x12: MathModule = {
  id: 'x12',
  level: 0,
  number: 12,
  title: 'Vinklar och trigonometri',
  topic: 'matte',
  summary: 'Grader och radianer, sin och cos för riktning och atan2 för att sikta.',
  playground: 'angle',
  lessons: [
    {
      id: 'x12-l1',
      title: 'Från vinkel till riktning',
      minutes: 14,
      body: lesson`
        Ett varv är 360°. Datorer räknar ofta i **radianer**: ett varv är 2π ≈ 6,28.

        - radianer = grader · π / 180
        - 90° = π/2 ≈ 1,57 och 180° = π ≈ 3,14

        **Riktning från en vinkel:** (cos θ, sin θ) är en pil med längden 1.

        | Vinkel | cos | sin | Riktning |
        |---|---|---|---|
        | 0° | 1 | 0 | höger |
        | 90° | 0 | 1 | upp |
        | 180° | −1 | 0 | vänster |

        **Sikta:** vinkeln mot ett mål får man med \`atan2(dy, dx)\`. Det är så ett torn vet hur det ska vrida sig.

        Bilden under lektionen visar vinkeln och riktningen till en punkt.

        \`\`\`cpp
        #include <iostream>
        #include <cmath>
        using namespace std;

        int main() {
            const double PI = 3.14159265;
            double angle = atan2(4.0, 3.0);
            cout << "Vinkel: " << angle * 180 / PI << " grader" << endl;
            return 0;
        }
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x12-e01', 1, 'Radianer', 'Hur mycket är 90° i radianer?', ['π/2 ≈ 1,57', 'π ≈ 3,14', '90', '2π ≈ 6,28'], 0, '90 · π / 180 = π/2.'),
    mcq('x12-e02', 1, 'Riktning', 'Vilken riktning ger (cos θ, sin θ) när θ = 0°?', ['(1, 0)', '(0, 1)', '(0, 0)', '(−1, 0)'], 0, 'cos 0° = 1 och sin 0° = 0: rakt åt höger.'),
    calc('x12-e03', 1, 'cos och sin', 'Använd tabellen i lektionen.', 'cos(0°) = ___   sin(90°) = ___', [1, 1], 'Båda är 1.'),
    calc('x12-e04', 2, 'Grader till radianer', 'Avrunda till två decimaler.', '180° = ___ radianer', ['3.14'], '180 · π / 180 = π ≈ 3,14.'),
    {
      id: 'x12-e05',
      kind: 'predict',
      topic: 'matte',
      difficulty: 3,
      title: 'sin och cos i C++',
      goal: 'Omvandla grader till radianer och räkna ut en riktning.',
      prompt: 'Vad skrivs ut? (`round` avrundar till närmaste heltal.)',
      code: cpp`
        #include <iostream>
        #include <cmath>
        using namespace std;

        int main() {
            const double PI = 3.14159265;
            double degrees = 90;
            double rad = degrees * PI / 180;
            cout << rad << endl;
            cout << round(sin(rad)) << " " << round(cos(rad)) << endl;
            return 0;
        }`,
      expected: '1.5708\n1 0',
      explanation: '90° är ungefär 1,5708 radianer (cout visar sex siffror). Riktningen för 90° är (0, 1): sin = 1 och cos = 0.',
    } satisfies PredictExercise,
  ],
};

const x13: MathModule = {
  id: 'x13',
  level: 0,
  number: 13,
  title: 'Interpolation',
  topic: 'matte',
  summary: 'Lerp: mjuka övergångar för rörelse, kamera och hälsomätare.',
  playground: 'lerp',
  lessons: [
    {
      id: 'x13-l1',
      title: 'Lerp – en bit av vägen',
      minutes: 10,
      body: lesson`
        **Lerp** (linjär interpolation) ger ett värde en viss andel av vägen mellan a och b:

        \`lerp(a, b, t) = a + (b − a) · t\`

        - t = 0 ger a
        - t = 1 ger b
        - t = 0,5 ger mitten

        Exempel: lerp(0, 100, 0,25) = 25. lerp(100, 0, 0,3) = 100 − 30 = 70.

        I spel används det för att en hälsomätare ska glida ned i stället för att hoppa, för en kamera som följer mjukt och för att flytta något mellan två punkter. I 2D gör man lerp på x och y var för sig. Bilden under lektionen har ett reglage för t.

        \`\`\`cpp
        #include <iostream>
        using namespace std;

        double lerp(double a, double b, double t) {
            return a + (b - a) * t;
        }

        int main() {
            for (double t = 0; t <= 1.0; t += 0.25) {
                cout << lerp(0, 100, t) << " ";
            }
            cout << endl;
            return 0;
        }
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x13-e01', 1, 'En fjärdedel', 'Vad är lerp(0, 100, 0.25)?', ['0.25', '25', '75', '100'], 1, '0 + 100 · 0,25 = 25.'),
    mcq('x13-e02', 1, 't = 1', 'Vad ger lerp(a, b, 1)?', ['a', 'b', 'mitten', '0'], 1, 'a + (b − a) · 1 = b.'),
    calc('x13-e03', 1, 'Mitten', 'Räkna ut.', 'lerp(10, 20, 0.5) = ___', [10 + (20 - 10) * 0.5], '10 + 10 · 0,5 = 15.'),
    calc('x13-e04', 2, 'Baklänges', 'Räkna ut.', 'lerp(100, 0, 0.3) = ___', [70], '100 + (−100) · 0,3 = 70.'),
    {
      id: 'x13-e05',
      kind: 'write',
      topic: 'matte',
      also: ['funktioner'],
      difficulty: 2,
      title: 'Skriv lerp',
      goal: 'Skriva lerp som en funktion med double.',
      prompt: 'Skriv `double lerp(double a, double b, double t)` som returnerar `a + (b - a) * t`. main läser in a, b och t och skriver `Värde: X`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        // Skriv lerp här

        int main() {
            double a, b, t;
            cin >> a >> b >> t;

            return 0;
        }`,
      stdinHint: 'a b t, t.ex. 0 100 0.25',
      tests: [
        { stdin: '0 100 0.25', expected: 'Värde: 25' },
        { stdin: '10 20 0.5', expected: 'Värde: 15' },
        { stdin: '100 0 0.3', expected: 'Värde: 70' },
        { stdin: '5 5 0.9', expected: 'Värde: 5' },
      ],
      requires: [REQ.func('lerp'), REQ.call('lerp')],
      solution: cpp`
        #include <iostream>
        using namespace std;

        double lerp(double a, double b, double t) {
            return a + (b - a) * t;
        }

        int main() {
            double a, b, t;
            cin >> a >> b >> t;
            cout << "Värde: " << lerp(a, b, t) << endl;
            return 0;
        }`,
      hints: ['Funktionen ska returnera double.', 'return a + (b - a) * t;', 'Anropa lerp(a, b, t) i cout-raden.'],
    } satisfies WriteExercise,
  ],
};

const x14: MathModule = {
  id: 'x14',
  level: 0,
  number: 14,
  title: 'Matte i Unreal',
  topic: 'matte',
  summary: 'FVector, Dist, GetSafeNormal, FRotator, FMath::Lerp och Clamp – samma matte med Unreals namn.',
  lessons: [
    {
      id: 'x14-l1',
      title: 'Unreals mattefunktioner',
      minutes: 14,
      body: lesson`
        Allt i spåret finns färdigt i Unreal. Koden nedan körs bara i Unreal – appen kan inte kompilera den.

        | Matte | Unreal |
        |---|---|
        | Punkt eller riktning i 3D | \`FVector\` |
        | Avstånd | \`FVector::Dist(A, B)\` |
        | Avstånd i kvadrat | \`FVector::DistSquared(A, B)\` |
        | Normalisera | \`Direction.GetSafeNormal()\` |
        | Rotation | \`FRotator(Pitch, Yaw, Roll)\` |
        | Lerp | \`FMath::Lerp(A, B, Alpha)\` |
        | Begränsa | \`FMath::Clamp(Value, Min, Max)\` |

        **FRotator:** Pitch lutar upp och ned, **Yaw** vrider åt sidan (runt Z), Roll lutar åt sidan.

        En fiende som går mot spelaren i \`Tick\`:

        \`\`\`cpp-norun
        void AChaser::Tick(float DeltaTime)
        {
            Super::Tick(DeltaTime);
            FVector ToPlayer = Player->GetActorLocation() - GetActorLocation();
            if (ToPlayer.SizeSquared() > 100.f * 100.f)
            {
                FVector Direction = ToPlayer.GetSafeNormal();
                AddActorWorldOffset(Direction * Speed * DeltaTime);
            }
        }
        \`\`\`

        Samma idéer i vanlig C++, som du kan köra här:

        \`\`\`cpp
        #include <iostream>
        using namespace std;

        int clampValue(int value, int low, int high) {
            if (value < low) {
                return low;
            }
            if (value > high) {
                return high;
            }
            return value;
        }

        int main() {
            cout << clampValue(150, 0, 100) << endl;
            return 0;
        }
        \`\`\`
      `,
    },
  ],
  exercises: [
    mcq('x14-e01', 1, 'Enhet', 'Vilken enhet använder Unreal för avstånd?', ['Meter', 'Centimeter', 'Pixlar', 'Tum'], 1, '1 Unreal-enhet är 1 cm.'),
    mcq('x14-e02', 2, 'Yaw', 'Vilken del av en FRotator vrider en karaktär åt vänster eller höger (runt Z-axeln)?', ['Pitch', 'Yaw', 'Roll'], 1, 'Yaw vrider runt den uppåtpekande Z-axeln.'),
    mcq('x14-e03', 2, 'Rätt funktion', 'Fienden ska gå mot spelaren lika fort oavsett avstånd. Vad behövs?', ['ToPlayer * Speed', 'ToPlayer.GetSafeNormal() * Speed * DeltaTime', 'FVector::Dist(A, B) * DeltaTime', 'FMath::Clamp(ToPlayer, 0, 1)'], 1, 'Normaliserad riktning gånger fart gånger DeltaTime.'),
    calc('x14-e04', 1, 'Clamp', 'FMath::Clamp begränsar ett värde till ett intervall.', 'FMath::Clamp(150, 0, 100) = ___', [100], '150 är över max, så resultatet blir 100.'),
    calc('x14-e05', 2, 'En frame', 'Actor rör sig 500 cm/s och DeltaTime är 0.02.', 'Förflyttning denna frame = ___ cm', [500 * 0.02], '500 · 0,02 = 10.'),
    {
      id: 'x14-e06',
      kind: 'write',
      topic: 'matte',
      also: ['funktioner'],
      difficulty: 2,
      title: 'Egen Clamp',
      goal: 'Skriva samma begränsning som FMath::Clamp i vanlig C++.',
      prompt: 'Skriv `int clampValue(int value, int low, int high)` som returnerar low om värdet är mindre än low, high om det är större än high, annars värdet. main läser in tre tal och skriver `Resultat: X`.',
      starter: cpp`
        #include <iostream>
        using namespace std;

        // Skriv clampValue här

        int main() {
            int value, low, high;
            cin >> value >> low >> high;

            return 0;
        }`,
      stdinHint: 'värde min max, t.ex. 150 0 100',
      tests: [
        { stdin: '150 0 100', expected: 'Resultat: 100' },
        { stdin: '-20 0 100', expected: 'Resultat: 0' },
        { stdin: '55 0 100', expected: 'Resultat: 55' },
        { stdin: '100 0 100', expected: 'Resultat: 100' },
      ],
      requires: [REQ.func('clampValue'), REQ.call('clampValue')],
      solution: cpp`
        #include <iostream>
        using namespace std;

        int clampValue(int value, int low, int high) {
            if (value < low) {
                return low;
            }
            if (value > high) {
                return high;
            }
            return value;
        }

        int main() {
            int value, low, high;
            cin >> value >> low >> high;
            cout << "Resultat: " << clampValue(value, low, high) << endl;
            return 0;
        }`,
      hints: ['Två if-satser räcker: en för low och en för high.', 'Varje gren returnerar direkt.', 'Sist: return value;'],
    } satisfies WriteExercise,
  ],
};

export const MATH_PART2 = [x08, x09, x10, x11, x12, x13, x14];
