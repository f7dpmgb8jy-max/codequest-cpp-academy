// Stegdata för visualiserade loopar. Varje funktion spelar in exakt det program som
// visas (radnumren avser den visade koden). Slutlig output verifieras mot g++ i testerna.
import { Tracer, cpp } from './helpers';
import type { VisualizeExercise } from './types';

type Viz = Pick<VisualizeExercise, 'code' | 'steps' | 'checkpoints' | 'stdin'>;

const firstFalse = (t: Tracer) => t.steps.findIndex((s) => s.cond && !s.cond.value);

export function vizCountUp(): Viz {
  const code = cpp`
    int count = 1;
    while (count <= 3) {
        cout << "Runda " << count << endl;
        count++;
    }
    cout << "Klart!" << endl;`;
  const t = new Tracer();
  let count = 1;
  t.set('count', count);
  t.step(1, 'count skapas med värdet 1. Detta körs en gång, före loopen.');
  for (;;) {
    const c = count <= 3;
    t.step(2, c ? 'Villkoret är sant → kroppen körs.' : 'Villkoret är falskt → loopen avslutas och programmet hoppar förbi }.', { text: `count <= 3  →  ${count} <= 3`, value: c });
    if (!c) break;
    t.iter++;
    t.print(`Runda ${count}\n`);
    t.step(3, `Skriver ut "Runda ${count}".`);
    count++;
    t.set('count', count);
    t.step(4, `count ökar till ${count}. Tillbaka till villkoret.`);
  }
  t.print('Klart!\n');
  t.step(6, 'Raden efter loopen körs en gång.');
  const ff = firstFalse(t);
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: 4, question: 'Vad är count när villkoret kontrolleras andra gången?', options: ['1', '2', '3', '4'], correct: 1 },
      { atStep: ff, question: 'Hur många gånger har villkoret kontrollerats nu (inklusive denna)?', options: ['3', '4', '5', '2'], correct: 1 },
    ],
  };
}

export function vizCountdown(): Viz {
  const code = cpp`
    int timer = 3;
    while (timer > 0) {
        timer--;
        cout << timer << endl;
    }
    cout << "Start!" << endl;`;
  const t = new Tracer();
  let timer = 3;
  t.set('timer', timer);
  t.step(1, 'timer = 3.');
  for (;;) {
    const c = timer > 0;
    t.step(2, c ? 'Sant → in i loopen.' : 'Falskt → loopen är slut.', { text: `timer > 0  →  ${timer} > 0`, value: c });
    if (!c) break;
    t.iter++;
    timer--;
    t.set('timer', timer);
    t.step(3, `timer minskas FÖRST, till ${timer}.`);
    t.print(`${timer}\n`);
    t.step(4, `Sedan skrivs ${timer} ut.`);
  }
  t.print('Start!\n');
  t.step(6, 'Efter loopen.');
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: 2, question: 'Vilket tal kommer att skrivas ut först?', options: ['3', '2', '1', '0'], correct: 1 },
      { atStep: firstFalse(t), question: 'timer är 0. Körs loopen ett varv till?', options: ['Ja', 'Nej'], correct: 1 },
    ],
  };
}

export function vizNegativeHp(): Viz {
  const code = cpp`
    int hp = 10;
    while (hp > 0) {
        hp -= 4;
        cout << "HP: " << hp << endl;
    }`;
  const t = new Tracer();
  let hp = 10;
  t.set('hp', hp);
  t.step(1, 'hp = 10.');
  for (;;) {
    const c = hp > 0;
    t.step(2, c ? 'Sant → kroppen körs.' : 'Falskt → loopen avslutas.', { text: `hp > 0  →  ${hp} > 0`, value: c });
    if (!c) break;
    t.iter++;
    hp -= 4;
    t.set('hp', hp);
    t.step(3, hp <= 0 ? `hp blev ${hp}. Loopen avbryts INTE här – resten av kroppen körs först.` : `hp minskar till ${hp}.`);
    t.print(`HP: ${hp}\n`);
    t.step(4, `Skriver "HP: ${hp}".`);
  }
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: 9, question: 'hp är nu -2. Vad händer på nästa steg?', options: ['Loopen avbryts direkt', 'Raden cout körs först, sedan kontrolleras villkoret', 'hp sätts till 0', 'Programmet kraschar'], correct: 1 },
    ],
  };
}

export function vizBattle(): Viz {
  const code = cpp`
    int playerHp = 20;
    int enemyHp = 18;
    while (playerHp > 0 && enemyHp > 0) {
        enemyHp -= 7;
        if (enemyHp > 0) {
            playerHp -= 5;
        }
    }
    cout << playerHp << " " << enemyHp << endl;`;
  const t = new Tracer();
  let p = 20;
  let e = 18;
  t.set('playerHp', p);
  t.step(1, 'playerHp = 20.');
  t.set('enemyHp', e);
  t.step(2, 'enemyHp = 18.');
  for (;;) {
    const c = p > 0 && e > 0;
    t.step(3, c ? 'Båda lever → ny runda.' : 'Minst en har 0 HP eller lägre → striden är slut.', { text: `${p} > 0 && ${e} > 0`, value: c });
    if (!c) break;
    t.iter++;
    e -= 7;
    t.set('enemyHp', e);
    t.step(4, `Du slår: enemyHp blir ${e}.`);
    const alive = e > 0;
    t.step(5, alive ? 'Fienden lever → den slår tillbaka.' : 'Fienden är besegrad → inget motanfall.', { text: `enemyHp > 0  →  ${e} > 0`, value: alive });
    if (alive) {
      p -= 5;
      t.set('playerHp', p);
      t.step(6, `Fienden slår: playerHp blir ${p}.`);
    }
  }
  t.print(`${p} ${e}\n`);
  t.step(9, 'Efter loopen skrivs slutläget ut.');
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: 2, question: 'Hur många rundor tror du att striden varar?', options: ['1', '2', '3', '4'], correct: 2 },
      { atStep: firstFalse(t), question: 'Varför slutade loopen?', options: ['playerHp blev 0', 'enemyHp blev 0 eller lägre', 'Båda blev 0', 'Efter 3 rundor'], correct: 1 },
    ],
  };
}

export function vizForSum(): Viz {
  const code = cpp`
    int total = 0;
    for (int i = 1; i <= 4; i++) {
        total += i * 10;
    }
    cout << total << endl;`;
  const t = new Tracer();
  let total = 0;
  t.set('total', total);
  t.step(1, 'total = 0.');
  let i = 1;
  t.set('i', i);
  t.step(2, 'Initialisering: int i = 1 (körs en gång).');
  for (;;) {
    const c = i <= 4;
    t.step(2, c ? 'Villkoret är sant → kroppen körs.' : 'Villkoret är falskt → loopen är slut. i försvinner.', { text: `i <= 4  →  ${i} <= 4`, value: c });
    if (!c) break;
    t.iter++;
    total += i * 10;
    t.set('total', total);
    t.step(3, `total += ${i} * 10 → ${total}.`);
    i++;
    t.set('i', i);
    t.step(2, `Uppdatering: i++ → ${i}. Körs EFTER kroppen.`);
  }
  delete t.vars.i;
  t.print(`${total}\n`);
  t.step(5, 'Utskrift efter loopen.');
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: 4, question: 'Kroppen är klar. Vad gör programmet nu?', options: ['Kör i++', 'Kontrollerar villkoret', 'Sätter i = 1 igen', 'Skriver ut total'], correct: 0 },
      { atStep: firstFalse(t), question: 'Vad är total nu?', options: ['40', '100', '150', '60'], correct: 1 },
    ],
  };
}

export function vizNested(): Viz {
  const code = cpp`
    for (int row = 1; row <= 2; row++) {
        for (int col = 1; col <= 3; col++) {
            cout << "#";
        }
        cout << endl;
    }`;
  const t = new Tracer();
  let row = 1;
  t.set('row', row);
  for (;;) {
    const c = row <= 2;
    t.step(1, c ? 'Yttre villkoret sant → ny rad.' : 'Yttre loopen är slut.', { text: `row <= 2  →  ${row} <= 2`, value: c });
    if (!c) break;
    t.iter++;
    let col = 1;
    t.set('col', col);
    for (;;) {
      const ic = col <= 3;
      t.step(2, ic ? 'Inre villkoret sant.' : 'Inre loopen klar för den här raden.', { text: `col <= 3  →  ${col} <= 3`, value: ic });
      if (!ic) break;
      t.print('#');
      t.step(3, 'Skriver #.');
      col++;
      t.set('col', col);
    }
    delete t.vars.col;
    t.print('\n');
    t.step(5, 'Ny rad – står i den yttre loopen, efter den inre.');
    row++;
    t.set('row', row);
  }
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: 10, question: 'Vad händer med col när nästa rad börjar?', options: ['Fortsätter från 4', 'Börjar om på 1', 'Blir 0', 'Behåller värdet 3'], correct: 1 },
    ],
  };
}

export function vizBreak(): Viz {
  const code = cpp`
    int gold = 0;
    for (int day = 1; day <= 10; day++) {
        gold += 30;
        if (gold >= 100) {
            break;
        }
    }
    cout << gold << endl;`;
  const t = new Tracer();
  let gold = 0;
  t.set('gold', gold);
  t.step(1, 'gold = 0.');
  let day = 1;
  t.set('day', day);
  for (;;) {
    const c = day <= 10;
    t.step(2, c ? 'Ny dag.' : 'Alla dagar klara.', { text: `day <= 10  →  ${day} <= 10`, value: c });
    if (!c) break;
    t.iter++;
    gold += 30;
    t.set('gold', gold);
    t.step(3, `gold blir ${gold}.`);
    const b = gold >= 100;
    t.step(4, b ? 'Målet nått!' : 'Inte nog ännu.', { text: `gold >= 100  →  ${gold} >= 100`, value: b });
    if (b) {
      t.step(5, 'break: loopen lämnas DIREKT – varken i++ eller villkoret körs igen.');
      break;
    }
    day++;
    t.set('day', day);
  }
  delete t.vars.day;
  t.print(`${gold}\n`);
  t.step(8, 'Programmet fortsätter efter loopen.');
  return {
    code,
    steps: t.steps,
    checkpoints: [
      { atStep: t.steps.length - 1, question: 'Vilken rad körs efter break?', options: ['Rad 2 (villkoret)', 'Rad 3', 'Rad 8 (efter loopen)', 'Rad 6'], correct: 2 },
    ],
  };
}

export function vizContinue(): Viz {
  const code = cpp`
    for (int i = 1; i <= 5; i++) {
        if (i % 2 == 0) {
            continue;
        }
        cout << i << " ";
    }
    cout << endl;`;
  const t = new Tracer();
  let i = 1;
  t.set('i', i);
  for (;;) {
    const c = i <= 5;
    t.step(1, c ? 'Nästa varv.' : 'Loopen är slut.', { text: `i <= 5  →  ${i} <= 5`, value: c });
    if (!c) break;
    t.iter++;
    const even = i % 2 === 0;
    t.step(2, even ? `${i} är jämnt.` : `${i} är udda.`, { text: `i % 2 == 0  →  ${i % 2} == 0`, value: even });
    if (even) {
      t.step(3, 'continue: resten av kroppen hoppas över. i++ körs och sedan villkoret.');
    } else {
      t.print(`${i} `);
      t.step(5, `Skriver ${i}.`);
    }
    i++;
    t.set('i', i);
  }
  delete t.vars.i;
  t.print('\n');
  t.step(7, 'Efter loopen.');
  return {
    code,
    steps: t.steps,
    checkpoints: [{ atStep: 4, question: 'Skrivs 2 ut?', options: ['Ja', 'Nej, continue hoppar över utskriften'], correct: 1 }],
  };
}

export function vizMenu(): Viz {
  const code = cpp`
    char choice = ' ';
    int potions = 0;
    while (choice != 'q') {
        cin >> choice;
        if (choice == 'k') {
            potions++;
        }
    }
    cout << potions << endl;`;
  const input = ['k', 'x', 'k', 'q'];
  const t = new Tracer();
  let choice = ' ';
  let potions = 0;
  t.set('choice', "' '");
  t.step(1, "choice startar som ett mellanslag så att villkoret är sant första gången. (Inmatning: k x k q)");
  t.set('potions', potions);
  t.step(2, 'potions = 0.');
  let idx = 0;
  for (;;) {
    const c = choice !== 'q';
    t.step(3, c ? 'Inte q → menyn körs.' : 'choice är q → loopen avslutas.', { text: `choice != 'q'  →  '${choice}' != 'q'`, value: c });
    if (!c) break;
    t.iter++;
    choice = input[idx++];
    t.set('choice', `'${choice}'`);
    t.step(4, `cin läser nästa tecken: '${choice}'.`);
    const k = choice === 'k';
    t.step(5, k ? 'Köp!' : 'Inte k.', { text: `choice == 'k'  →  '${choice}' == 'k'`, value: k });
    if (k) {
      potions++;
      t.set('potions', potions);
      t.step(6, `potions blir ${potions}.`);
    }
  }
  t.print(`${potions}\n`);
  t.step(9, 'Efter loopen.');
  return {
    code,
    stdin: input.join(' '),
    steps: t.steps,
    checkpoints: [{ atStep: 8, question: "choice är 'x'. Vad händer med potions?", options: ['Ökar', 'Ingenting', 'Blir 0', 'Loopen slutar'], correct: 1 }],
  };
}
