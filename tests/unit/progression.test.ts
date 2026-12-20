import { describe, test, expect } from 'vitest';
import { defaultState, migrate, type Attempt, type AppState } from '../../src/lib/store';
import { parseNotesFile, applyNotesImport } from '../../src/learning/notesImport';
import { allNotePages } from '../../src/content/notes';
import { weeklyReport, kingdomReadiness } from '../../src/learning/report';
import { COURSE } from '../../src/content/course';
import { partProgress, partCounts, stepPosition, isOptional } from '../../src/learning/course';
import type { Topic } from '../../src/content/types';
import { emptyTopic } from '../../src/learning/progress';
import { buildExam, resolveExercise } from '../../src/learning/session';

const page = (n: number, extra: Record<string, unknown> = {}) => ({ number: n, title: `Sida ${n}`, original: 'cout << "Hej";', topics: ['io'], relatedModules: ['m01'], ...extra });

describe('anteckningsimport', () => {
  test('trasig JSON ger ett felmeddelande', () => {
    const r = parseNotesFile('{ inte json');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/JSON/);
  });
  test('fel form ger felmeddelande som säger vad som saknas', () => {
    const r = parseNotesFile(JSON.stringify({ pages: [{ number: 1 }] }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Sida 1.*title/);
    expect(parseNotesFile('[]').ok).toBe(false);
  });
  test('giltig fil ger sidor sorterade per nummer, saknade listor blir tomma och okända ämnen tas bort', () => {
    const r = parseNotesFile(JSON.stringify({ app: 'codequest-notes', pages: [page(2), page(1, { topics: ['io', 'påhittat'] })] }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.pages.map((p) => p.number)).toEqual([1, 2]);
    expect(r.pages[0].topics).toEqual(['io']);
    expect(r.pages[0].errors).toEqual([]);
    expect(r.pages[0].corrected).toEqual([]);
    expect(r.pages[0].relatedModules).toEqual(['m01']);
  });
  test('en trasig fil lämnar befintliga anteckningar, XP och sparad kod orörda', () => {
    const s = defaultState();
    s.xp = 500;
    s.savedCode.a = 'kod';
    const ok = parseNotesFile(JSON.stringify([page(1)]));
    if (ok.ok) s.importedNotes = ok.pages;
    const before = JSON.stringify(s);
    const res = applyNotesImport(s, '{"pages": 5}');
    expect(res.ok).toBe(false);
    expect(JSON.stringify(s)).toBe(before);
  });
  test('en giltig fil ersätter bara de importerade anteckningarna', () => {
    const s = defaultState();
    s.xp = 500;
    const res = applyNotesImport(s, JSON.stringify([page(3)]));
    expect(res.ok).toBe(true);
    expect(s.importedNotes.map((p) => p.number)).toEqual([3]);
    expect(s.xp).toBe(500);
    expect(allNotePages(s).some((p) => p.number === 3)).toBe(true);
  });
  test('äldre sparfil utan importedNotes får en tom lista', () => {
    const raw = { ...defaultState(), version: 2 } as Partial<AppState>;
    delete raw.importedNotes;
    expect(migrate(raw).importedNotes).toEqual([]);
  });
});

describe('stegantal i kursen', () => {
  test('översiktens antal stämmer med de numrerade raderna i listan, valfria steg räknas separat', () => {
    for (const part of COURSE) {
      const { required, optional } = partCounts(part);
      expect(partProgress(defaultState(), part).total).toBe(required);
      const numbered = part.steps.map((_, i) => stepPosition(part, i)).filter((p) => !p.optional);
      expect(numbered.map((p) => p.n)).toEqual(Array.from({ length: required }, (_, i) => i + 1));
      expect(numbered.every((p) => p.of === required)).toBe(true);
      expect(part.steps.filter(isOptional).length).toBe(optional);
    }
  });
  test('del 18 har valfritt Unreal-steg som inte räknas i totalen', () => {
    const d18 = COURSE.find((p) => p.number === 18)!;
    const c = partCounts(d18);
    expect(c.optional).toBeGreaterThan(0);
    expect(c.required + c.optional).toBe(d18.steps.length);
  });
});

function attempt(at: string, topic: Topic, score: number, extra: Partial<Attempt> = {}): Attempt {
  return { at, exerciseId: `${topic}-${at}`, baseId: topic, topic, kind: 'write', difficulty: 2, score, hints: 0, solutionViewed: false, context: 'practice', ...extra };
}

describe('veckorapport', () => {
  test('räknar bara de senaste 7 dagarna', () => {
    const s = defaultState();
    s.studySeconds = { '2026-12-20': 600, '2026-12-14': 1200, '2026-12-13': 6000 };
    s.attempts = [
      attempt('2026-12-20T10:00:00Z', 'while', 1),
      attempt('2026-12-14T10:00:00Z', 'while', 1),
      attempt('2026-12-13T10:00:00Z', 'while', 1),
      attempt('2026-12-19T10:00:00Z', 'char', 0),
    ];
    const r = weeklyReport(s, '2026-12-20');
    expect(r.minutes).toBe(30);
    expect(r.solved).toBe(2);
  });
  test('svaga och förbättrade ämnen, och ett nästa mål', () => {
    const s = defaultState();
    s.attempts = [
      attempt('2026-12-01T10:00:00Z', 'for', 0),
      attempt('2026-12-02T10:00:00Z', 'for', 0),
      attempt('2026-12-18T10:00:00Z', 'for', 1),
      attempt('2026-12-19T10:00:00Z', 'for', 1),
      attempt('2026-12-18T10:00:00Z', 'char', 0),
      attempt('2026-12-19T10:00:00Z', 'char', 0.5),
    ];
    const r = weeklyReport(s, '2026-12-20');
    expect(r.improved).toContain('for');
    expect(r.weak).toContain('char');
    expect(r.weak).not.toContain('for');
    expect(r.nextGoal.length).toBeGreaterThan(5);
  });
  test('repetition: ämnen vars repetition förfallit', () => {
    const s = defaultState();
    s.topics.while = { ...emptyTopic(), srs: { interval: 3, due: '2026-12-19', ease: 2.5 } };
    s.topics.for = { ...emptyTopic(), srs: { interval: 3, due: '2026-12-25', ease: 2.5 } };
    expect(weeklyReport(s, '2026-12-20').review).toEqual(['while']);
  });
});

describe('redo för Medieval Kingdom', () => {
  test('ny användare är inte redo och alla förkunskaper saknas', () => {
    const r = kingdomReadiness(defaultState());
    expect(r.ready).toBe(false);
    expect(r.missing.map((m) => m.topic).sort()).toEqual(['break', 'char', 'ifelse', 'logik', 'while']);
  });
  test('nivå 3 i alla förkunskaper räcker', () => {
    const s = defaultState();
    const strong: Topic[] = ['ifelse', 'logik', 'char', 'while', 'break'];
    const kinds = ['mcq', 'predict', 'fix', 'write', 'write', 'write'];
    for (const t of strong) for (let i = 0; i < 8; i++) for (const k of kinds) s.attempts.push(attempt(`2026-12-1${i}T10:00:00Z`, t, 1, { kind: k, exerciseId: `${t}-${k}-${i}` }));
    const r = kingdomReadiness(s);
    expect(r.missing).toEqual([]);
    expect(r.ready).toBe(true);
  });
});

describe('prov: Redo för Medieval Kingdom?', () => {
  test.each(Array.from({ length: 25 }, (_, i) => i * 7919 + 1))('täcker alla förkunskaper och har minst två koduppgifter (frö %i)', (seed) => {
    const plan = buildExam('kingdom', 'p-kingdom', defaultState(), seed);
    const exs = plan.items.map((id) => resolveExercise(id)!);
    expect(exs.every(Boolean)).toBe(true);
    for (const t of ['ifelse', 'logik', 'char', 'while', 'break']) expect(exs.some((e) => e.topic === t || e.also?.includes(t as Topic))).toBe(true);
    expect(exs.filter((e) => e.kind === 'write' || e.kind === 'fix').length).toBeGreaterThanOrEqual(2);
    expect(plan.title).toBe('Redo för Medieval Kingdom?');
  });
});
