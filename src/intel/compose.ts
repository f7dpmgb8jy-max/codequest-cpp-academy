// Byggaren i appen: sätter ihop program med frågor i ordning ur en beskrivning. Helt regelbaserad.
// Varje sort finns i flera steg, från bara cin och cout upp till struct och vector. Vilket steg som
// väljs beror på vad användaren har gått igenom.
import { codeNeeds, missing } from '../content/needs';
import { dedent } from '../content/helpers';
import type { Topic } from '../content/types';
import { COURSE_TOPICS } from '../learning/needs';
import type { BuildLevel } from './buildPrompt';
import { matchTemplates, type GenMode } from './generator';

export interface Built {
  title: string;
  code: string;
  /** Vad appen läste ut ur beskrivningen. */
  got: string[];
  /** Det användaren bad om men som byggaren inte klarar. */
  note?: string;
  /** Sådant i koden som inte är genomgånget. */
  fresh: Topic[];
}

interface Item {
  text: string;
  /** Tre svar: text, vad som händer och hur mycket poängen eller hp ändras. */
  answers: [string, string, number][];
}
interface Story {
  title: string;
  intro: string;
  items: Item[];
  /** Variabeln som svaren påverkar. */
  value: 'hp' | 'poang';
  start: number;
  good: string;
  bad: string;
  /** Minst så mycket ger det goda slutet. */
  goal: number;
  hero: string;
}

const THEMES: Record<string, { words: RegExp; place: string; intro: string; items: Item[]; good: string; bad: string }> = {
  rymd: {
    words: /rymd|rymden|planet|raket|alien|astronaut|space|måne|mars/i, place: 'i rymden', intro: 'Larmet väcker dig. Skeppet Vega driver mot en okänd måne.',
    items: [
      { text: 'Reaktorn är överhettad. Vad gör du?', answers: [['Stänger av den', 'Det blir mörkt men svalt.', 0], ['Häller på vatten', 'Ångan bränner dig.', -4], ['Väntar', 'Den lugnar sig, nästan.', -1]] },
      { text: 'Något knackar på luckan utifrån.', answers: [['Öppnar', 'En liten robot rullar in med en reservdel.', 3], ['Ropar', 'Ingen hör dig i vakuum.', 0], ['Gömmer dig', 'Du slår huvudet i ett rör.', -2]] },
      { text: 'Månen närmar sig. Hur landar du?', answers: [['För hand', 'Mjukt, nästan utan repor.', 0], ['Med autopiloten', 'Den siktar på en krater.', -3], ['Med blundande ögon', 'Det gick ungefär som väntat.', -6]] },
    ],
    good: 'Du kliver ut på månen. Du är först här.', bad: 'Skeppet skickar en nödsignal åt dig.',
  },
  skog: {
    words: /skog|djungel|träd|äventyr i naturen|varg|troll|camping/i, place: 'i skogen', intro: 'Stigen tar slut. Det skymmer mellan granarna.',
    items: [
      { text: 'Du hör vatten till vänster och ser ljus till höger.', answers: [['Går mot vattnet', 'Du hittar en bäck och dricker.', 2], ['Går mot ljuset', 'Det är lysmaskar. Vackert men vilse.', 0], ['Står kvar', 'Du börjar frysa.', -2]] },
      { text: 'En varg blockerar vägen.', answers: [['Springer', 'Den är snabbare än du.', -5], ['Står stilla', 'Den nosar och går sin väg.', 0], ['Kastar din matsäck', 'Den är nöjd. Du är hungrig.', -1]] },
      { text: 'En stuga utan lampor. Dörren står på glänt.', answers: [['Knackar', 'En gammal kvinna bjuder på soppa.', 3], ['Smyger in', 'Golvet ger vika.', -3], ['Går förbi', 'Natten blir lång.', -2]] },
    ],
    good: 'I gryningen ser du vägen hem.', bad: 'En letarpatrull hittar dig till slut.',
  },
  hus: {
    words: /spök|skräck|horror|zombie|läskig|hemsökt|monster|vampyr/i, place: 'i ett övergivet hus', intro: 'Ytterdörren slår igen bakom dig. Någon går på övervåningen.',
    items: [
      { text: 'Hallen har tre dörrar.', answers: [['Köket', 'Du hittar en ficklampa.', 1], ['Källaren', 'Trappan är rutten.', -4], ['Trappan upp', 'Stegen tystnar när du kommer.', -1]] },
      { text: 'En spegel visar dig, men inte rummet bakom dig.', answers: [['Tittar närmare', 'Spegelbilden blinkar före dig.', -2], ['Täcker över den', 'Huset suckar lättat.', 2], ['Slår sönder den', 'Skärvorna flyger.', -3]] },
      { text: 'En röst viskar ditt namn.', answers: [['Svarar', 'Den ville bara bli hörd. Dörren öppnas.', 2], ['Håller andan', 'Den väntar längre än du.', -2], ['Springer', 'Du springer rakt in i en vägg.', -4]] },
    ],
    good: 'Du går ut i morgonljuset. Fönstret på övervåningen vinkar.', bad: 'Huset behåller dig till i morgon.',
  },
  grotta: {
    words: /grott|drak|skatt|dungeon|riddare|borg|slott|magi|troll|fantasy|svärd/i, place: 'i en grotta', intro: 'Facklan fladdrar. Någonstans längre in glittrar det.',
    items: [
      { text: 'Gången delar sig.', answers: [['Vänster', 'En fallgrop. Du klarar nästan hoppet.', -3], ['Höger', 'Du hittar en läkeört.', 2], ['Rakt fram', 'Bara fladdermöss.', -1]] },
      { text: 'En drake sover framför skatten.', answers: [['Smyger', 'En kotte knäcks, men draken sover vidare.', 0], ['Attackerar', 'Draken vaknar på dåligt humör.', -6], ['Sjunger', 'Draken ler i sömnen.', 1]] },
      { text: 'Skattkistan har ett lås med tre knappar.', answers: [['Röd', 'En pil far förbi örat.', -2], ['Blå', 'Klick. Den öppnas.', 0], ['Grön', 'Grön gas. Du hostar.', -3]] },
    ],
    good: 'Du går ut med fickorna fulla av guld.', bad: 'Du kryper ut utan guld, men med en historia.',
  },
};

type Q = [question: string, right: string, wrong1: string, wrong2: string];
const QUIZ: { words: RegExp; about: string; items: Q[] }[] = [
  { words: /c\+\+|kod|programmer|cpp/i, about: 'C++', items: [['Vilket ord skriver ut text?', 'cout', 'cin', 'main'], ['Vilken datatyp passar för ett heltal?', 'int', 'string', 'bool'], ['Vad avslutar nästan varje rad i C++?', 'Semikolon', 'Punkt', 'Kolon'], ['Vad blir 7 / 2 med två int?', '3', '3.5', '4'], ['Vilket ord läser det spelaren skriver?', 'cin', 'return', 'endl']] },
  { words: /matte|matematik|räkne|multiplikation|gånger/i, about: 'matte', items: [['Vad är 7 * 8?', '56', '54', '63'], ['Vad är 15 % av 200?', '30', '15', '45'], ['Vad är 144 / 12?', '12', '14', '11'], ['Vad är 9 * 6?', '54', '56', '45'], ['Vad är 100 - 37?', '63', '73', '67']] },
  { words: /rymd|planet|måne|sol/i, about: 'rymden', items: [['Vilken planet är störst i solsystemet?', 'Jupiter', 'Jorden', 'Mars'], ['Vad är solen?', 'En stjärna', 'En planet', 'En måne'], ['Vilken planet är närmast solen?', 'Merkurius', 'Venus', 'Neptunus'], ['Hur många månar har jorden?', 'En', 'Två', 'Ingen'], ['Vem gick först på månen?', 'Neil Armstrong', 'Jurij Gagarin', 'Christer Fuglesang']] },
  { words: /djur|hund|katt|natur/i, about: 'djur', items: [['Vilket djur är störst?', 'Blåvalen', 'Elefanten', 'Giraffen'], ['Hur många ben har en spindel?', '8', '6', '10'], ['Vilket landdjur springer snabbast?', 'Geparden', 'Lejonet', 'Hästen'], ['Vad är en fladdermus?', 'Ett däggdjur', 'En fågel', 'En insekt'], ['Hur många hjärtan har en bläckfisk?', '3', '1', '8']] },
  { words: /sverige|geografi|länder|huvudstad|stad|värld/i, about: 'geografi', items: [['Vad heter Sveriges huvudstad?', 'Stockholm', 'Göteborg', 'Uppsala'], ['Vilken är Sveriges största sjö?', 'Vänern', 'Vättern', 'Mälaren'], ['Vad heter Norges huvudstad?', 'Oslo', 'Bergen', 'Trondheim'], ['I vilken världsdel ligger Egypten?', 'Afrika', 'Asien', 'Europa'], ['Vad heter Frankrikes huvudstad?', 'Paris', 'Lyon', 'Nice']] },
];

const LETTERS = ['A', 'B', 'C'];
const safe = (s: string) => s.replace(/[^\p{L}\p{N} +-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24).trim();
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const pad = (s: string, n: number) => s.split('\n').map((l) => (l ? ' '.repeat(n) + l : l)).join('\n');
const say = (s: string) => (s ? `cout << "${s}" << endl;` : 'cout << endl;');

const step = (n: number) => (n < 0 ? `-= ${-n}` : `+= ${n}`);
const wrap = (libs: string[], main: string, before = '') => `${libs.map((l) => `#include <${l}>`).join('\n')}\nusing namespace std;\n\n${before ? before + '\n\n' : ''}int main() {\n${pad(main, 4)}\n    return 0;\n}\n`;

function storyCode(s: Story): string[] {
  const hp = s.value === 'hp';
  const what = hp ? 'HP' : 'Poäng';
  const ask = (it: Item) => [say(''), say(it.text), ...it.answers.map((a, k) => say(`${LETTERS[k]}) ${a[0]}`)), 'cout << "Ditt val: ";'].join('\n');
  const name = s.hero ? `string namn = "${s.hero}";` : 'string namn;\ncout << "Vad heter du? ";\ncin >> namn;';
  const react = (it: Item, v: string) =>
    it.answers.map((a, k) => `${k ? 'else ' : ''}if (${v} == '${LETTERS[k]}') {\n    ${say(a[1])}${a[2] ? `\n    ${s.value} ${step(a[2])};` : ''}\n} `).join('') + `else {\n    ${say('Det var inget av valen.')}\n}`;
  const end = `cout << endl << namn << ", du slutade med ${what}: " << ${s.value} << endl;\nif (${s.value} >= ${s.goal}) {\n    ${say(s.good)}\n} else {\n    ${say(s.bad)}\n}`;
  const t0 = wrap(['iostream', 'string'], [name, '', '// Ett char rymmer ett enda tecken, till exempel A.', ...s.items.map((_, i) => `char val${i + 1};`), '', say(s.intro), ...s.items.map((it, i) => `\n${ask(it)}\ncin >> val${i + 1};`), '', 'cout << endl << namn << ", du valde ";', `cout << ${s.items.map((_, i) => `val${i + 1}`).join(' << ", " << ')} << "." << endl;`, ...(hp ? [] : [say('Rätt svar:'), ...s.items.map((it, i) => say(`Fråga ${i + 1}: ${LETTERS[it.answers.findIndex((a) => a[2] > 0)]}`))])].join('\n'));
  const t1 = wrap(['iostream', 'string'], [name, `int ${s.value} = ${s.start};`, 'char val;', '', say(s.intro), ...s.items.map((it) => `\n${ask(it)}\ncin >> val;\n${react(it, 'val')}`), '', end].join('\n'));
  const loop = `while (cin >> val && val != 'A' && val != 'B' && val != 'C') {\n    cout << "Skriv A, B eller C: ";\n}`;
  const t2 = wrap(['iostream', 'string'], [name, `int ${s.value} = ${s.start};`, 'char val;', '', say(s.intro), ...s.items.map((it) => `\n${ask(it)}\n${loop}\n${react(it, 'val')}`), '', end].join('\n'));
  const fn = dedent(`
    // Visar en fråga och frågar igen tills svaret är A, B eller C.
    char fraga(string text, string a, string b, string c) {
        char val = ' ';
        cout << endl << text << endl;
        cout << "A) " << a << endl << "B) " << b << endl << "C) " << c << endl;
        cout << "Ditt val: ";
        while (cin >> val && val != 'A' && val != 'B' && val != 'C') {
            cout << "Skriv A, B eller C: ";
        }
        return val;
    }`);
  const t3 = wrap(['iostream', 'string'], [name, `int ${s.value} = ${s.start};`, '', say(s.intro), ...s.items.map((it, i) => `\nchar val${i + 1} = fraga("${it.text}", ${it.answers.map((a) => `"${a[0]}"`).join(', ')});\n${react(it, `val${i + 1}`)}`), '', end].join('\n'), fn);
  const best = `#include <cctype>
#include <iostream>
#include <string>
#include <vector>

struct Answer {
    std::string text;
    std::string outcome;
    int change;
};

struct Question {
    std::string text;
    std::vector<Answer> answers;
};

// Returnerar svarets plats i listan, eller -1 när det inte finns mer att läsa.
int askQuestion(const Question& question) {
    std::cout << "\\n" << question.text << "\\n";
    for (std::size_t i = 0; i < question.answers.size(); ++i) {
        std::cout << static_cast<char>('A' + i) << ") " << question.answers[i].text << "\\n";
    }
    std::cout << "Ditt val: ";

    std::string input;
    while (std::cin >> input) {
        const int index = std::toupper(static_cast<unsigned char>(input[0])) - 'A';
        if (input.size() == 1 && index >= 0 && index < static_cast<int>(question.answers.size())) {
            return index;
        }
        std::cout << "Skriv bokstaven framför ditt val: ";
    }
    return -1;
}

std::vector<Question> createQuestions() {
    return {
${s.items.map((it) => `        {"${it.text}",\n         {${it.answers.map((a) => `{"${a[0]}", "${a[1]}", ${a[2]}}`).join(',\n          ')}}},`).join('\n')}
    };
}

int main() {
${s.hero ? `    const std::string name = "${s.hero}";` : '    std::string name;\n    std::cout << "Vad heter du? ";\n    std::cin >> name;'}

    int ${hp ? 'hp' : 'score'} = ${s.start};
    std::cout << "${s.intro}\\n";

    for (const Question& question : createQuestions()) {
        const int choice = askQuestion(question);
        if (choice < 0) {
            return 0;
        }
        const Answer& answer = question.answers[choice];
        std::cout << answer.outcome << "\\n";
        ${hp ? 'hp' : 'score'} += answer.change;
    }

    std::cout << "\\n" << name << ", du slutade med ${what}: " << ${hp ? 'hp' : 'score'} << "\\n";
    std::cout << (${hp ? 'hp' : 'score'} >= ${s.goal} ? "${s.good}" : "${s.bad}") << "\\n";
    return 0;
}
`;
  return [t0, t1, t2, t3, best];
}

function menuCode(items: string[]): string[] {
  const all = items.filter((x) => !/^(avsluta|sluta|exit|quit)$/i.test(x)).slice(0, 7);
  const end = all.length + 1;
  const show = [say('--- MENY ---'), ...[...all, 'Avsluta'].map((x, i) => say(`${i + 1}) ${x}`)), 'cout << "Ditt val: ";'].join('\n');
  const chain = all.map((x, i) => `${i ? 'else ' : ''}if (val == ${i + 1}) {\n    ${say(`Du valde: ${x}`)}\n} `).join('');
  const t0 = wrap(['iostream'], `int val;\n\n${show}\ncin >> val;\ncout << "Du valde nummer " << val << "." << endl;`);
  const t1 = wrap(['iostream'], `int val;\n\n${show}\ncin >> val;\n\n${chain}else if (val == ${end}) {\n    ${say('Hej då!')}\n} else {\n    ${say('Det valet finns inte.')}\n}`);
  const body = (head: string) => `int val = 0;\n\nwhile (val != ${end}) {\n${pad(head, 4)}\n    if (!(cin >> val)) {\n        val = ${end};\n    }\n\n${pad(`${chain}else if (val != ${end}) {\n    ${say('Det valet finns inte.')}\n}`, 4)}\n}\n${say('Hej då!')}`;
  const t2 = wrap(['iostream'], body(show));
  const t3 = wrap(['iostream'], body('visaMeny();'), `void visaMeny() {\n${pad(show, 4)}\n}`);
  const best = `#include <iostream>
#include <string>
#include <vector>

void showMenu(const std::vector<std::string>& items) {
    std::cout << "--- MENY ---\\n";
    for (std::size_t i = 0; i < items.size(); ++i) {
        std::cout << i + 1 << ") " << items[i] << "\\n";
    }
    std::cout << "Ditt val: ";
}

// Läser hela raden, så att bokstäver inte fastnar i cin. Returnerar 0 för ett ogiltigt val.
std::size_t parseChoice(const std::string& line, std::size_t count) {
    if (line.size() != 1 || line[0] < '1' || line[0] > '9') {
        return 0;
    }
    const std::size_t choice = line[0] - '0';
    return choice <= count ? choice : 0;
}

int main() {
    const std::vector<std::string> items = {${[...all, 'Avsluta'].map((x) => `"${x}"`).join(', ')}};

    std::string line;
    showMenu(items);
    while (std::getline(std::cin, line)) {
        const std::size_t choice = parseChoice(line, items.size());
        if (choice == items.size()) {
            break;
        }
        if (choice == 0) {
            std::cout << "Det valet finns inte.\\n";
        } else {
            std::cout << "Du valde: " << items[choice - 1] << "\\n";
        }
        showMenu(items);
    }
    std::cout << "Hej då!\\n";
    return 0;
}
`;
  return [t0, t1, t2, t3, best];
}

function calcCode(): string[] {
  const read = 'double a;\ndouble b;\ncout << "Första talet: ";\ncin >> a;\ncout << "Andra talet: ";\ncin >> b;';
  const ops = [say('+) Plus'), say('-) Minus'), say('*) Gånger'), say('/) Delat')].join('\n');
  const chain = `if (tecken == '+') {\n    cout << "Svar: " << a + b << endl;\n} else if (tecken == '-') {\n    cout << "Svar: " << a - b << endl;\n} else if (tecken == '*') {\n    cout << "Svar: " << a * b << endl;\n} else if (b == 0) {\n    ${say('Det går inte att dela med noll.')}\n} else {\n    cout << "Svar: " << a / b << endl;\n}`;
  const t0 = wrap(['iostream'], `${read}\n\ncout << "Plus: " << a + b << endl;\ncout << "Minus: " << a - b << endl;\ncout << "Gånger: " << a * b << endl;`);
  const t1 = wrap(['iostream'], `${read}\n\nchar tecken;\n${ops}\ncout << "Vilket räknesätt? ";\ncin >> tecken;\n\n${chain}`);
  const again = (inner: string) => `char igen = 'J';\n\nwhile (igen == 'J') {\n${pad(inner, 4)}\n\n    cout << endl;\n    ${say('J) Räkna igen')}\n    ${say('N) Sluta')}\n    cout << "Ditt val: ";\n    if (!(cin >> igen)) {\n        igen = 'N';\n    }\n}\n${say('Hej då!')}`;
  const t2 = wrap(['iostream'], again(`${read}\n\nchar tecken;\n${ops}\ncout << "Vilket räknesätt? ";\ncin >> tecken;\n\n${chain}`));
  const t3 = wrap(['iostream', 'string'], again(`double a = lasTal("Första talet: ");\ndouble b = lasTal("Andra talet: ");\n\nchar tecken;\n${ops}\ncout << "Vilket räknesätt? ";\ncin >> tecken;\n\n${chain}`), 'double lasTal(string text) {\n    double tal = 0;\n    cout << text;\n    cin >> tal;\n    return tal;\n}');
  const best = `#include <iostream>
#include <limits>
#include <optional>
#include <string>

std::optional<double> calculate(double a, char op, double b) {
    switch (op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/':
            if (b != 0) {
                return a / b;
            }
            break;
    }
    return std::nullopt;
}

// Frågar igen tills det kommer ett tal. false betyder att inmatningen är slut.
bool readNumber(const std::string& prompt, double& value) {
    std::cout << prompt;
    while (!(std::cin >> value)) {
        if (std::cin.eof()) {
            return false;
        }
        std::cin.clear();
        std::cin.ignore(std::numeric_limits<std::streamsize>::max(), '\\n');
        std::cout << "Skriv ett tal: ";
    }
    return true;
}

int main() {
    double a = 0;
    double b = 0;
    char op = ' ';
    char again = 'J';

    while (again == 'J' || again == 'j') {
        if (!readNumber("Första talet: ", a) || !readNumber("Andra talet: ", b)) {
            break;
        }
        std::cout << "+) Plus\\n-) Minus\\n*) Gånger\\n/) Delat\\nVilket räknesätt? ";
        std::cin >> op;

        if (const auto result = calculate(a, op, b)) {
            std::cout << "Svar: " << *result << "\\n";
        } else {
            std::cout << "Det går inte att räkna ut.\\n";
        }

        std::cout << "\\nJ) Räkna igen\\nN) Sluta\\nDitt val: ";
        if (!(std::cin >> again)) {
            break;
        }
    }
    std::cout << "Hej då!\\n";
    return 0;
}
`;
  return [t0, t1, t2, t3, best];
}

const EXPLAIN: Partial<Record<Topic, string>> = {
  io: 'cin väntar på att spelaren skriver något och sparar det i variabeln.',
  operatorer: 'här räknar programmet och sparar det nya värdet.',
  jamforelse: '== betyder "är lika med" och >= "minst". Svaret är sant eller falskt.',
  ifelse: 'koden i if körs bara när villkoret stämmer. Annars prövas nästa else.',
  logik: '&& betyder "och", || betyder "eller", ! betyder "inte".',
  while: 'while kör om sitt block så länge villkoret stämmer.',
  for: 'for räknar varven: start; villkor; steg.',
  break: 'break hoppar ut ur loopen direkt.',
  funktioner: 'en egen funktion. Koden i den körs när main anropar den.',
  switch: 'switch hoppar till det case som har rätt värde.',
  arrays: 'hakparenteser väljer en plats i en lista. Första platsen är 0.',
  vectors: 'vector är en lista som kan växa.',
  strings: 'getline läser en hel rad, även mellanslag.',
  structs: 'struct samlar flera värden som hör ihop under ett namn.',
  klasser: 'en klass samlar data och funktioner som hör ihop.',
};

/** Bryter en kommentar så att den syns utan att man rullar i sidled på en telefon. */
function comment(text: string, indent: string): string[] {
  const out = [`${indent}//`];
  for (const w of text.split(' ')) {
    if (out.at(-1)!.length + w.length > 40) out.push(`${indent}//`);
    out[out.length - 1] += ' ' + w;
  }
  return out;
}

/** Skriver en förklarande kommentar ovanför den första raden där något nytt används. */
export function markNew(code: string, fresh: readonly Topic[]): string {
  const lines = code.split('\n');
  const notes = new Map<number, string[]>();
  for (const t of fresh) {
    const at = EXPLAIN[t] ? lines.findIndex((l) => codeNeeds(l).includes(t)) : -1;
    if (at >= 0) notes.set(at, [...(notes.get(at) ?? []), ...comment(`NYTT: ${EXPLAIN[t]}`, lines[at].match(/^ */)![0])]);
  }
  return lines.flatMap((l, i) => [...(notes.get(i) ?? []), l]).join('\n');
}

const unknown = (code: string, known: readonly Topic[]) => missing(codeNeeds(code), known).filter((t) => COURSE_TOPICS.includes(t));

/** Väljer det steg som passar. Stegen går från enklast till bäst. */
function choose(steps: string[], level: BuildLevel, known: readonly Topic[]): { code: string; fresh: Topic[] } {
  let at = steps.length - 1;
  if (level !== 'bast') {
    at = 0;
    while (at + 1 < steps.length && !unknown(steps[at + 1], known).length) at++;
    if (level === 'nytt' && at + 1 < steps.length && !unknown(steps[at], known).length) at++;
  }
  const fresh = unknown(steps[at], known);
  return { code: level === 'bast' ? steps[at] : markNew(steps[at], fresh), fresh };
}

const NUM: Record<string, number> = { en: 1, ett: 1, två: 2, tre: 3, fyra: 4, fem: 5, sex: 6, sju: 7, åtta: 8, nio: 9, tio: 10 };
function count(text: string, max: number): { n: number; asked: number } {
  const m = text.match(/(\d+|en|ett|två|tre|fyra|fem|sex|sju|åtta|nio|tio)\s+(?:\p{L}+\s+)?(?:fråg|val\b|rum|scen)/iu);
  const asked = m ? (NUM[m[1].toLowerCase()] ?? Number(m[1])) : 0;
  return { n: Math.min(max, Math.max(1, asked || 3)), asked };
}

function menuItems(text: string): string[] {
  const m = text.match(/meny\p{L}*\s+(?:med|där man kan|för)\s+(?:alternativen|valen|valet)?:?\s*([^.\n]+)/iu);
  return (m?.[1] ?? '').split(/,|\boch\b|\beller\b/i).map((x) => cap(safe(x.replace(/^\s*(?:välja|att)\s+/i, '')))).filter((x) => x.length > 1);
}

export function compose(text: string, level: BuildLevel, known: readonly Topic[]): Built | null {
  const name = text.match(/\b(?:heter|kallas|som heter|vid namn)\s+(\p{Lu}[\p{L}\d]{1,15})/u)?.[1] ?? '';
  const quiz = /quiz|frågesport|frågelek|tipspromenad/i.test(text);
  const story = /äventyr|textspel|text-?baserat|berättelse|\bstory\b|utforska|rollspel|välj själv/i.test(text);
  const items = menuItems(text);
  if (quiz) {
    const bank = QUIZ.find((q) => q.words.test(text));
    const use = bank ?? QUIZ[0];
    const { n, asked } = count(text, use.items.length);
    const list: Item[] = use.items.slice(0, n).map(([q, r, a, b], i) => {
      const right = (i * 2 + 1) % 3;
      const opts = [a, b];
      opts.splice(right, 0, r);
      return { text: `Fråga ${i + 1}: ${q}`, answers: opts.map((o, k) => [o, k === right ? 'Rätt!' : `Fel. Rätt svar är ${LETTERS[right]}.`, k === right ? 1 : 0]) };
    });
    const topic = text.match(/\bom\s+([\p{L}\d+ ]{2,30})/u)?.[1]?.trim();
    const notes = [!bank && topic ? `Appen har inga frågor om ${safe(topic)}, så quizet handlar om C++. Byt texterna själv, eller bygg med Claude.` : '', asked > use.items.length ? `Appen har bara ${use.items.length} frågor i ämnet.` : ''].filter(Boolean).join(' ');
    const s: Story = { title: `Quiz om ${use.about}`, intro: `Quiz om ${use.about}. Svara A, B eller C.`, items: list, value: 'poang', start: 0, goal: Math.ceil(n * 0.6), good: 'Bra jobbat!', bad: 'Försök gärna igen.', hero: name };
    return { title: s.title, got: [s.title, `${n} frågor`, ...(name ? [`spelare: ${name}`] : [])], ...(notes ? { note: notes } : {}), ...choose(storyCode(s), level, known) };
  }
  if (/miniräknare|kalkylator|räknemaskin|calculator/i.test(text)) return { title: 'Miniräknare', got: ['Miniräknare med två tal'], ...choose(calcCode(), level, known) };
  if (items.length >= 2 && !story) return { title: 'Meny', got: [`Meny med ${items.join(', ')}`], ...(items.length > 7 ? { note: 'Bara de sju första valen kom med.' } : {}), ...choose(menuCode(items), level, known) };

  const theme = Object.values(THEMES).find((t) => t.words.test(text));
  const templates = story ? [] : matchTemplates(text);
  if (templates.length) {
    const { template: t, params } = templates[0];
    const mode: GenMode = level === 'niva' ? 'A' : level === 'nytt' ? 'B' : 'C';
    const code = t.code[mode](params).trimEnd() + '\n';
    const fresh = unknown(code, known);
    return { title: t.title, got: [t.title, ...t.params.map((p) => `${p.label.toLowerCase()}: ${params[p.key]}`)], code: mode === 'C' ? code : markNew(code, fresh), fresh, ...(level === 'niva' && fresh.length ? { note: `Det här går inte att bygga med bara det du har gått igenom. Det här är den enklaste versionen.` } : {}) };
  }
  if (!story && !theme && !/\bspel(?:et)?\b/i.test(text)) return null;
  const world = theme ?? THEMES.grotta;
  const { n, asked } = count(text, world.items.length);
  const s: Story = { title: `Textäventyr ${world.place}`, intro: world.intro, items: world.items.slice(0, n), value: 'hp', start: 10, goal: 7, good: world.good, bad: world.bad, hero: name };
  const notes = [!theme ? 'Beskrivningen sa inte var det utspelar sig, så appen valde en grotta.' : '', asked > world.items.length ? `Appen har bara ${world.items.length} händelser i den världen.` : ''].filter(Boolean).join(' ');
  return { title: s.title, got: [s.title, n === 1 ? '1 val' : `${n} val i ordning`, ...(name ? [`hjälte: ${name}`] : [])], ...(notes ? { note: notes } : {}), ...choose(storyCode(s), level, known) };
}
