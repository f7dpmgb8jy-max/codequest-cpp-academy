import { describe, test, expect } from 'vitest';
import { defaultState } from '../../src/lib/store';
import { draftKey, clearExamDrafts, initialDraft } from '../../src/editor/drafts';

describe('utkast', () => {
  test('prov har egen nyckel så att en tidigare lösning inte syns i provet', () => {
    expect(draftKey('m05-e03', false)).toBe('m05-e03');
    expect(draftKey('m05-e03', true)).toBe('prov:m05-e03');
  });
  test('sparat utkast återställs vid återbesök, annars startkoden', () => {
    const s = defaultState();
    expect(initialDraft(s, 'a', false, 'START')).toBe('START');
    s.savedCode.a = 'MITT UTKAST';
    expect(initialDraft(s, 'a', false, 'START')).toBe('MITT UTKAST');
    expect(initialDraft(s, 'a', true, 'START')).toBe('START');
  });
  test('provutkast rensas när provet är klart, vanliga utkast finns kvar', () => {
    const s = defaultState();
    s.savedCode.a = 'x';
    s.savedCode['prov:a'] = 'y';
    clearExamDrafts(s);
    expect(s.savedCode).toEqual({ a: 'x' });
  });
});
