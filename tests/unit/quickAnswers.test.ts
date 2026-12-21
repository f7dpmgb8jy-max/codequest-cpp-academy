import { describe, test, expect } from 'vitest';
import { codeTokens, sameCode, tilesCorrect, matchScore, fillSlotCorrect, blitzScore } from '../../src/learning/answers';

describe('jämföra kod', () => {
  test('mellanslag och radbrytningar spelar ingen roll', () => {
    expect(sameCode('hp>0&&hp<5', 'hp > 0 && hp < 5')).toBe(true);
    expect(sameCode('for(int i=0;i<3;i++){\ncout<<i;\n}', 'for (int i = 0; i < 3; i++) {\n    cout << i;\n}')).toBe(true);
  });
  test('mellanslag i text spelar roll', () => {
    expect(sameCode('cout << "HP:";', 'cout << "HP: ";')).toBe(false);
    expect(sameCode("c == ' '", "c == ''")).toBe(false);
  });
  test('en operator får inte delas och ord får inte klistras ihop', () => {
    expect(sameCode('hp > = 5', 'hp >= 5')).toBe(false);
    expect(sameCode('inthp', 'int hp')).toBe(false);
    expect(sameCode('a = = b', 'a == b')).toBe(false);
  });
  test('= och == skiljs åt, liksom stora och små bokstäver', () => {
    expect(sameCode('hp = 5', 'hp == 5')).toBe(false);
    expect(sameCode('Int x;', 'int x;')).toBe(false);
  });
  test('mobilens typografiska citattecken och streck tolkas som kod', () => {
    expect(sameCode('cout << “Hej” << endl;', 'cout << "Hej" << endl;')).toBe(true);
    expect(sameCode('val == ‘n’', "val == 'n'")).toBe(true);
    expect(sameCode('i—', 'i--')).toBe(true);
  });
  test('luckor följer samma regler', () => {
    expect(fillSlotCorrect(['hp > 0 && hp < 5'], 'hp>0&&hp<5')).toBe(true);
    expect(fillSlotCorrect(["'n'"], '‘n’')).toBe(true);
    expect(fillSlotCorrect(['<='], '< =')).toBe(false);
  });
  test('ett citattecken som saknar slut kraschar inte', () => {
    expect(codeTokens('cout << "Hej').length).toBeGreaterThan(0);
    expect(codeTokens('')).toEqual([]);
  });
});

describe('snabbövningarnas rättning', () => {
  test('bygg raden: rätt ordning eller godkänt alternativ', () => {
    const ex = { answer: ['a', '&&', 'b'], alternatives: [['b', '&&', 'a']] };
    expect(tilesCorrect(ex, ['a', '&&', 'b'])).toBe(true);
    expect(tilesCorrect(ex, ['b', '&&', 'a'])).toBe(true);
    expect(tilesCorrect(ex, ['a', 'b', '&&'])).toBe(false);
    expect(tilesCorrect(ex, ['a', '&&'])).toBe(false);
  });
  test('para ihop: bara noll fel ger full poäng, aldrig under noll', () => {
    expect(matchScore(4, 0)).toBe(1);
    expect(matchScore(4, 1)).toBeLessThan(1);
    expect(matchScore(4, 1)).toBeGreaterThan(matchScore(4, 3));
    expect(matchScore(4, 99)).toBe(0);
  });
  test('blixtrunda: andel rätt', () => {
    const st = [{ answer: true }, { answer: false }, { answer: true }, { answer: true }];
    expect(blitzScore(st, [true, false, true, true])).toBe(1);
    expect(blitzScore(st, [true, true, true, true])).toBe(0.75);
    expect(blitzScore(st, [])).toBe(0);
  });
});
