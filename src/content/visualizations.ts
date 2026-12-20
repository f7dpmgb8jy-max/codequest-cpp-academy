// Förinspelade steg-för-steg-visualiseringar, en per begrepp. Varje visualisering spelar in
// exakt det program som visas; slutlig utskrift verifieras mot g++ i tests/cpp. Det här är
// ingen allmän tolk – bara dessa program kan stegas igenom.
import { Tracer, cpp } from './helpers';
import type { Topic, VisualizeExercise } from './types';
import { vizBreak, vizContinue, vizCountUp, vizForSum, vizMenu, vizNested } from './viz';

type Viz = Pick<VisualizeExercise, 'code' | 'steps' | 'checkpoints' | 'stdin'>;

const lineIndex = (t: Tracer, line: number, nth = 0) => t.steps.map((s, i) => (s.line === line ? i : -1)).filter((i) => i >= 0)[nth];

function vizIfElse(): Viz {
  const code = cpp`
    int hp = 35;
    if (hp > 70) {
        cout << "Frisk" << endl;
    } else if (hp > 30) {
        cout << "Skadad" << endl;
    } else {
        cout << "Kritisk" << endl;
    }
    cout << "Klar" << endl;`;
  const t = new Tracer();
  t.set('hp', 35);
  t.step(1, 'hp får värdet 35.');
  t.step(2, 'Första villkoret kontrolleras. Det är falskt, så programmet hoppar till nästa else if.', { text: 'hp > 70  →  35 > 70', value: false });
  t.step(4, 'Nästa villkor kontrolleras. Det är sant, så den här grenen körs.', { text: 'hp > 30  →  35 > 30', value: true });
  t.print('Skadad\n');
  t.step(5, 'Skriver ut "Skadad".');
  t.print('Klar\n');
  t.step(9, 'Resten av kedjan (else) hoppas över – i en if/else if/else-kedja körs bara en gren.');
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: 2, question: 'Villkoret på rad 2 var falskt. Vilken rad kontrolleras nu?', options: ['Rad 3', 'Rad 4', 'Rad 7', 'Rad 9'], correct: 1 },
      { atStep: 4, question: 'Kontrolleras else-grenen på rad 6 också?', options: ['Ja', 'Nej'], correct: 1 },
    ],
  };
}

function vizLogic(): Viz {
  const code = cpp`
    int hp = 40;
    bool hasKey = true;
    bool isNight = false;
    if (hp > 50 && hasKey) {
        cout << "Öppnar dörren" << endl;
    }
    if (hp > 50 || hasKey) {
        cout << "Kan försöka" << endl;
    }
    if (!isNight) {
        cout << "Det är dag" << endl;
    }`;
  const t = new Tracer();
  t.set('hp', 40);
  t.step(1, 'hp = 40.');
  t.set('hasKey', true);
  t.step(2, 'hasKey = true.');
  t.set('isNight', false);
  t.step(3, 'isNight = false.');
  t.step(4, '&& (OCH) kräver att båda delarna är sanna. Första delen är falsk, så hela villkoret blir falskt – C++ behöver inte ens titta på hasKey.', { text: 'hp > 50 && hasKey  →  false && true', value: false });
  t.step(7, '|| (ELLER) räcker med att en del är sann. hasKey är sant, så villkoret blir sant.', { text: 'hp > 50 || hasKey  →  false || true', value: true });
  t.print('Kan försöka\n');
  t.step(8, 'Skriver ut "Kan försöka".');
  t.step(10, '! (INTE) vänder på värdet: !false blir true.', { text: '!isNight  →  !false', value: true });
  t.print('Det är dag\n');
  t.step(11, 'Skriver ut "Det är dag".');
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: 4, question: 'Blir `hp > 50 || hasKey` sant?', options: ['Ja', 'Nej'], correct: 0 },
      { atStep: 6, question: 'isNight är false. Vad är `!isNight`?', options: ['true', 'false'], correct: 0 },
    ],
  };
}

function vizNestedIf(): Viz {
  const code = cpp`
    bool hasSword = true;
    int level = 3;
    if (hasSword) {
        if (level >= 5) {
            cout << "Specialattack" << endl;
        } else {
            cout << "Vanlig attack" << endl;
        }
    } else {
        cout << "Slår med händerna" << endl;
    }`;
  const t = new Tracer();
  t.set('hasSword', true);
  t.step(1, 'hasSword = true.');
  t.set('level', 3);
  t.step(2, 'level = 3.');
  t.step(3, 'Det yttre villkoret är sant – programmet går in i det yttre blocket.', { text: 'hasSword  →  true', value: true });
  t.step(4, 'Det inre villkoret kontrolleras bara för att det yttre var sant.', { text: 'level >= 5  →  3 >= 5', value: false });
  t.print('Vanlig attack\n');
  t.step(7, 'else på rad 6 hör till det inre if-satsen (samma indrag), så "Vanlig attack" skrivs ut.');
  t.step(9, 'Den yttre else-grenen hoppas över eftersom hasSword var sant.');
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: 3, question: 'Det yttre villkoret var sant. Vad kontrolleras nu?', options: ['level >= 5', 'hasSword igen', 'Ingenting – rad 10 körs'], correct: 0 },
      { atStep: 4, question: 'level är 3. Vilken text skrivs ut?', options: ['Specialattack', 'Vanlig attack', 'Slår med händerna'], correct: 1 },
    ],
  };
}

function vizFunction(): Viz {
  const code = cpp`
    #include <iostream>
    using namespace std;

    int heal(int current, int amount) {
        int result = current + amount;
        if (result > 100) {
            result = 100;
        }
        return result;
    }

    int main() {
        int hp = 70;
        hp = heal(hp, 20);
        cout << "HP: " << hp << endl;
        hp = heal(hp, 20);
        cout << "HP: " << hp << endl;
        return 0;
    }`;
  const t = new Tracer();
  let hp = 70;
  t.set('hp', hp);
  t.step(13, 'Programmet börjar i main. hp = 70.');
  for (const call of [14, 16]) {
    t.step(call, `Anropet heal(hp, 20): programmet hoppar till funktionen. Värdena kopieras in i parametrarna.`);
    t.set('current', hp);
    t.set('amount', 20);
    t.step(4, `Parametrarna får kopior: current = ${hp}, amount = 20. De finns bara inuti heal.`);
    let result = hp + 20;
    t.set('result', result);
    t.step(5, `result = ${hp} + 20 = ${result}.`);
    const over = result > 100;
    t.step(6, over ? 'Mer än 100 – taket gäller.' : 'Inte över 100.', { text: `result > 100  →  ${result} > 100`, value: over });
    if (over) {
      result = 100;
      t.set('result', result);
      t.step(7, 'result sätts till 100.');
    }
    t.step(9, `return skickar tillbaka ${result} till raden som anropade.`);
    delete t.vars.current;
    delete t.vars.amount;
    delete t.vars.result;
    hp = result;
    t.set('hp', hp);
    t.step(call, `Tillbaka i main: returvärdet ${result} läggs i hp. Funktionens variabler finns inte längre.`);
    t.print(`HP: ${hp}\n`);
    t.step(call + 1, `Skriver ut "HP: ${hp}".`);
  }
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: 2, question: 'Vilket värde får parametern current vid första anropet?', options: ['0', '20', '70', '90'], correct: 2 },
      { atStep: lineIndex(t, 5, 1), question: 'Nu är current 90 och amount 20. Vad returnerar heal?', options: ['110', '100', '90', '20'], correct: 1 },
    ],
  };
}

function vizScope(): Viz {
  const code = cpp`
    int gold = 10;
    if (gold > 5) {
        int bonus = 3;
        gold += bonus;
        cout << "Inne: " << gold << " " << bonus << endl;
    }
    for (int i = 0; i < 2; i++) {
        int loot = i * 5;
        gold += loot;
    }
    cout << "Ute: " << gold << endl;`;
  const t = new Tracer();
  let gold = 10;
  t.set('gold', gold);
  t.step(1, 'gold skapas utanför alla block – den finns i resten av programmet.');
  t.step(2, 'Villkoret är sant.', { text: 'gold > 5  →  10 > 5', value: true });
  t.set('bonus', 3);
  t.step(3, 'bonus skapas inuti { } – den finns bara till och med } på rad 6.');
  gold += 3;
  t.set('gold', gold);
  t.step(4, `gold blir ${gold}.`);
  t.print(`Inne: ${gold} 3\n`);
  t.step(5, 'Inuti blocket går både gold och bonus att använda.');
  delete t.vars.bonus;
  t.step(6, 'Vid } försvinner bonus. Efter detta går den inte att använda.');
  for (let i = 0; ; i++) {
    t.set('i', i);
    const c = i < 2;
    t.step(7, i === 0 ? 'i skapas i for-raden och finns bara i loopen.' : `i++ gör i till ${i}, sedan kontrolleras villkoret.`, { text: `i < 2  →  ${i} < 2`, value: c });
    if (!c) break;
    t.iter++;
    const loot = i * 5;
    t.set('loot', loot);
    t.step(8, `loot = ${i} * 5 = ${loot}. En ny loot skapas varje varv.`);
    gold += loot;
    t.set('gold', gold);
    t.step(9, `gold blir ${gold}.`);
    delete t.vars.loot;
    t.step(10, 'Vid } försvinner loot.');
  }
  delete t.vars.i;
  t.iter = 0;
  t.print(`Ute: ${gold}\n`);
  t.step(11, 'Loopen är slut och i finns inte längre. Bara gold finns kvar.');
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: 6, question: 'Skulle `cout << bonus;` på rad 11 fungera?', options: ['Ja', 'Nej, bonus finns bara i if-blocket'], correct: 1 },
      { atStep: t.steps.length - 1, question: 'Vilka variabler finns kvar på rad 11?', options: ['gold', 'gold och bonus', 'gold, i och loot', 'Alla'], correct: 0 },
    ],
  };
}

function vizArray(): Viz {
  const code = cpp`
    int damage[4] = {5, 12, 8, 20};
    int total = 0;
    for (int i = 0; i < 4; i++) {
        total += damage[i];
    }
    cout << "Total: " << total << endl;
    cout << "Sista: " << damage[3] << endl;`;
  const damage = [5, 12, 8, 20];
  const t = new Tracer();
  t.set('damage', '{5, 12, 8, 20}');
  t.step(1, 'En array med 4 platser. Index går från 0 till 3.');
  let total = 0;
  t.set('total', total);
  t.step(2, 'total = 0.');
  for (let i = 0; ; i++) {
    t.set('i', i);
    const c = i < 4;
    t.step(3, c ? `i = ${i}: villkoret är sant.` : 'i = 4: villkoret är falskt – damage[4] finns inte, så loopen slutar i tid.', { text: `i < 4  →  ${i} < 4`, value: c });
    if (!c) break;
    t.iter++;
    total += damage[i];
    t.set('total', total);
    t.step(4, `damage[${i}] är ${damage[i]}. total blir ${total}.`);
  }
  delete t.vars.i;
  t.iter = 0;
  t.print(`Total: ${total}\n`);
  t.step(6, `Skriver ut summan ${total}.`);
  t.print('Sista: 20\n');
  t.step(7, 'damage[3] är det fjärde och sista elementet.');
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: lineIndex(t, 4), question: 'i är 0. Vilket värde har damage[i]?', options: ['5', '12', '0', '20'], correct: 0 },
      { atStep: lineIndex(t, 7), question: 'Vilket index har det sista elementet i en array med 4 element?', options: ['4', '3', '0', '5'], correct: 1 },
    ],
  };
}

function vizVector(): Viz {
  const code = cpp`
    vector<int> loot;
    loot.push_back(30);
    loot.push_back(15);
    loot.push_back(40);
    cout << "Antal: " << loot.size() << endl;
    int best = loot[0];
    for (int value : loot) {
        if (value > best) {
            best = value;
        }
    }
    cout << "Bäst: " << best << endl;`;
  const t = new Tracer();
  const loot: number[] = [];
  const show = () => t.set('loot', `{${loot.join(', ')}}  (size ${loot.length})`);
  show();
  t.step(1, 'En tom vector. Till skillnad från en array kan den växa.');
  [30, 15, 40].forEach((v, k) => {
    loot.push(v);
    show();
    t.step(2 + k, `push_back(${v}) lägger ${v} sist. Nu finns ${loot.length} element.`);
  });
  t.print('Antal: 3\n');
  t.step(5, 'size() ger antalet element: 3.');
  let best = loot[0];
  t.set('best', best);
  t.step(6, 'best startar som första elementet, loot[0] = 30.');
  for (const value of loot) {
    t.iter++;
    t.set('value', value);
    t.step(7, `Varv ${t.iter}: value är en kopia av nästa element, ${value}.`);
    const c = value > best;
    t.step(8, c ? 'Större än best.' : 'Inte större.', { text: `value > best  →  ${value} > ${best}`, value: c });
    if (c) {
      best = value;
      t.set('best', best);
      t.step(9, `best blir ${best}.`);
    }
  }
  delete t.vars.value;
  t.iter = 0;
  t.print(`Bäst: ${best}\n`);
  t.step(12, 'Loopen har gått igenom alla element.');
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: 4, question: 'Vad ger loot.size() nu?', options: ['2', '3', '4', '40'], correct: 1 },
      { atStep: lineIndex(t, 9), question: 'value är 40 och best är 30. Vad händer?', options: ['best blir 40', 'Ingenting', 'Loopen slutar'], correct: 0 },
    ],
  };
}

interface VizDef {
  slug: string;
  topic: Topic;
  title: string;
  goal: string;
  make: () => Viz;
}

const DEFS: VizDef[] = [
  { slug: 'ifelse', topic: 'ifelse', title: 'if, else if och else', goal: 'Se att bara en gren i en kedja körs.', make: vizIfElse },
  { slug: 'logik', topic: 'logik', title: 'OCH, ELLER och INTE', goal: 'Se hur &&, || och ! räknas ut.', make: vizLogic },
  { slug: 'char', topic: 'char', title: 'char i en meny', goal: 'Följ hur ett tecken läses in och jämförs.', make: vizMenu },
  { slug: 'while', topic: 'while', title: 'while-loop', goal: 'Se när villkoret kontrolleras och när loopen slutar.', make: vizCountUp },
  { slug: 'for', topic: 'for', title: 'for-loop', goal: 'Följ start, villkor och ökning i en for-loop.', make: vizForSum },
  { slug: 'break', topic: 'break', title: 'break', goal: 'Se hur break lämnar loopen direkt.', make: vizBreak },
  { slug: 'continue', topic: 'break', title: 'continue', goal: 'Se hur continue hoppar till nästa varv.', make: vizContinue },
  { slug: 'nastlade-villkor', topic: 'ifelse', title: 'Nästlade villkor', goal: 'Se vilket else som hör till vilket if.', make: vizNestedIf },
  { slug: 'nastlade-loopar', topic: 'for', title: 'Nästlade loopar', goal: 'Se att den inre loopen går klart varje varv i den yttre.', make: vizNested },
  { slug: 'funktioner', topic: 'funktioner', title: 'Funktioner', goal: 'Följ anrop, parametrar och returvärde.', make: vizFunction },
  { slug: 'scope', topic: 'scope', title: 'Scope (var variabler finns)', goal: 'Se när variabler skapas och försvinner.', make: vizScope },
  { slug: 'arrayer', topic: 'arrays', title: 'Arrayer', goal: 'Följ index från 0 när en loop går igenom en array.', make: vizArray },
  { slug: 'vector', topic: 'vectors', title: 'vector', goal: 'Se push_back, size och en loop över alla element.', make: vizVector },
];

export const VISUALIZATIONS: VisualizeExercise[] = DEFS.map((d) => ({
  id: `viz-${d.slug}`,
  kind: 'visualize',
  topic: d.topic,
  difficulty: 1,
  title: d.title,
  goal: d.goal,
  prompt: 'Stega igenom programmet med Nästa steg och Tillbaka. Den markerade raden är den som körs. Svara på frågorna på vägen.',
  ...d.make(),
}));

export function findVisualization(id: string): VisualizeExercise | undefined {
  return VISUALIZATIONS.find((v) => v.id === id);
}
