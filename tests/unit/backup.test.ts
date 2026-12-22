import { describe, expect, test } from 'vitest';
import { needsBackup } from '../../src/lib/backup';
import { defaultState, migrate } from '../../src/lib/store';

const day = (n: number) => new Date(Date.UTC(2026, 11, n, 12)).toISOString();
const NOW = new Date(day(22));
const state = (attempts: number, backup?: { savedAt?: string; laterAt?: string }) => ({ ...defaultState(), attempts: Array.from({ length: attempts }, () => ({})) as never, ...(backup ? { backup } : {}) });

describe('påminnelse om säkerhetskopia', () => {
  test('inte för den som nyss har börjat', () => expect(needsBackup(state(5), NOW)).toBe(false));
  test('ja när det finns framsteg och ingen kopia', () => expect(needsBackup(state(60), NOW)).toBe(true));
  test('tyst i två veckor efter en kopia eller Senare', () => {
    expect(needsBackup(state(60, { savedAt: day(15) }), NOW)).toBe(false);
    expect(needsBackup(state(60, { savedAt: day(1) }), NOW)).toBe(true);
    expect(needsBackup(state(60, { savedAt: day(1), laterAt: day(20) }), NOW)).toBe(false);
  });
  test('äldre sparfiler fungerar utan fältet, och knappljud är på', () => {
    const m = migrate({ ...defaultState(), settings: { sound: 'lag' } });
    expect(m.settings.tapSound).toBe(true);
    expect(m.settings.sound).toBe('lag');
    expect(needsBackup(m, NOW)).toBe(false);
  });
});
