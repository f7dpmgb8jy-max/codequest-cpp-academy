import { describe, expect, test } from 'vitest';
import { clampParams, matchTemplates, readParams, TEMPLATES } from '../../src/intel/generator';
import { analyze } from '../../src/intel/analyze';

const tpl = (id: string) => TEMPLATES.find((t) => t.id === id)!;

describe('beskrivning till mall', () => {
  test.each([
    ['Skapa ett while-system som räknar ned från 10 till 0', 'nedrakning'],
    ['Gör en vapenbutik', 'butik'],
    ['Skapa ett stridssystem', 'strid'],
    ['ett spel där man kan attackera, försvara eller fly', 'strid'],
    ['Skapa ett inventory', 'inventory'],
    ['Beräkna skada efter rustning', 'rustning'],
    ['en meny där man väljer och kan avsluta', 'meny'],
    ['räkna ut medelvärdet av 5 tal', 'medel'],
    ['spelaren ska gissa ett hemligt tal', 'gissa'],
    ['level up när man får xp', 'xp'],
    ['fiender kommer i vågor', 'vagor'],
    ['healing potion som läker', 'dryck'],
    ['dörr med pinkod och tre försök', 'inloggning'],
  ])('%s → %s', (text, id) => expect(matchTemplates(text)[0]?.template.id).toBe(id));
  test('det som inte går ger ingen mall i stället för en gissning', () => {
    for (const t of ['', 'en webbserver med databas', 'rita en 3D-kub', 'hej']) expect(matchTemplates(t)).toEqual([]);
  });
});

describe('tal ur beskrivningen', () => {
  test('nedräkning med intervall', () => expect(readParams(tpl('nedrakning'), 'räkna ned från 25 till 5')).toEqual({ fran: 25, till: 5 }));
  test('hp till rätt person', () => expect(readParams(tpl('strid'), 'spelaren har 120 hp och fienden har 80 hp')).toMatchObject({ hp: 120, fiende: 80 }));
  test('priser', () => expect(readParams(tpl('butik'), 'butik där svärd kostar 75 och man har 200 guld')).toMatchObject({ pris1: 75, guld: 200 }));
  test('orimliga tal begränsas och omöjliga kombinationer faller tillbaka', () => {
    expect(readParams(tpl('medel'), '9999 tal').antal).toBe(20);
    expect(readParams(tpl('nedrakning'), 'från 0 till 10')).toEqual({ fran: 10, till: 0 });
    expect(clampParams(tpl('medel'), { antal: NaN })).toEqual({ antal: 3 });
  });
});

test('ingen genererad kod får fel eller risker av den egna granskningen', () => {
  const bad = TEMPLATES.flatMap((t) => (['A', 'B', 'C'] as const).flatMap((m) => analyze(t.code[m](readParams(t, ''))).findings.filter((f) => f.severity === 'fel').map((f) => `${t.id} ${m} rad ${f.line}: ${f.title}`)));
  expect(bad).toEqual([]);
});
