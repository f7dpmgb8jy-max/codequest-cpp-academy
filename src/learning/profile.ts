// Kunskapsprofil: fem förmågor per ämne, 0–5, beräknade ur försöksloggen och uppdragen.
// XP och lästa lektioner påverkar inte profilen. Ett ämne räknas inte som behärskat förrän
// praktiska uppgifter har lösts självständigt (utan ledtrådar och utan visad lösning).
import { COURSE_TOPICS, knownTopics } from './needs';
import { findModule } from '../content';
import { MISSIONS } from '../content/missions';
import type { Topic } from '../content/types';
import type { AppState } from '../lib/store';
import { effectiveScore } from './progress';
import { FOCUS_TOPICS } from './session';

export type Dimension = 'teori' | 'lasa' | 'fel' | 'praktisk' | 'sjalvstandig';
export const DIMENSIONS: Dimension[] = ['teori', 'lasa', 'fel', 'praktisk', 'sjalvstandig'];

export const DIMENSION_LABEL: Record<Dimension, string> = {
  teori: 'Teoretisk förståelse',
  lasa: 'Läsa kod',
  fel: 'Hitta fel',
  praktisk: 'Skriva kod',
  sjalvstandig: 'Utan ledtrådar',
};

export type SkillProfile = Record<Dimension, number>;

/** Vilken förmåga en övningstyp mäter. */
export function dimensionOf(kind: string): Dimension {
  if (kind === 'predict' || kind === 'trace' || kind === 'visualize') return 'lasa';
  if (kind === 'fix' || kind === 'review' || kind === 'tapline') return 'fel';
  if (kind === 'write' || kind === 'mission') return 'praktisk';
  return 'teori';
}

const RECENT = 8;

/** Nivå ur de senaste poängen: antal och medelvärde krävs för högre nivåer. */
function levelFrom(scores: number[]): number {
  const recent = scores.slice(-RECENT);
  const n = recent.length;
  if (!n) return 0;
  const avg = recent.reduce((a, b) => a + b, 0) / n;
  if (avg >= 0.9 && n >= 5) return 5;
  if (avg >= 0.8 && n >= 3) return 4;
  if (avg >= 0.7 && n >= 2) return 3;
  if (avg >= 0.45) return 2;
  return 1;
}

interface Row {
  at: string;
  dim: Dimension;
  eff: number;
  /** Praktisk uppgift helt rätt utan ledtrådar och utan visad lösning. */
  independent: boolean | null;
}

export function skillProfile(s: AppState): Partial<Record<Topic, SkillProfile>> {
  const rows = new Map<Topic, Row[]>();
  const add = (t: Topic, r: Row) => {
    if (!rows.has(t)) rows.set(t, []);
    rows.get(t)!.push(r);
  };
  for (const a of s.attempts) {
    const dim = dimensionOf(a.kind);
    // Att trycka på en rad visar att du ser felet, men inte att du kan rätta det själv.
    const practical = (dim === 'fel' || dim === 'praktisk') && a.kind !== 'tapline';
    add(a.topic, {
      at: a.at,
      dim,
      eff: effectiveScore(a),
      independent: practical ? a.score === 1 && a.hints === 0 && !a.solutionViewed : null,
    });
  }
  for (const m of MISSIONS) {
    const st = s.missions[m.id];
    const topic = findModule(m.module)?.topic;
    if (!st || !topic || (!st.done && st.tries === 0)) continue;
    const ok = Boolean(st.done) && !st.solutionViewed;
    add(topic, { at: st.done ?? '', dim: 'praktisk', eff: ok ? 1 : 0, independent: ok && Boolean(st.independent) && st.hints === 0 });
  }
  const out: Partial<Record<Topic, SkillProfile>> = {};
  for (const [topic, list] of rows) {
    list.sort((a, b) => a.at.localeCompare(b.at));
    const p = {} as SkillProfile;
    for (const d of DIMENSIONS) {
      if (d === 'sjalvstandig') continue;
      p[d] = levelFrom(list.filter((r) => r.dim === d).map((r) => r.eff));
    }
    const ind = list.filter((r) => r.independent !== null).map((r) => (r.independent ? 1 : 0));
    p.sjalvstandig = ind.some((x) => x === 1) ? levelFrom(ind) : 0;
    out[topic] = p;
  }
  return out;
}

/** Samlad nivå 0–5. Utan självständig praktisk förmåga blir det högst 3. */
export function masteryLevel(p: SkillProfile | undefined): number {
  if (!p) return 0;
  const avg = DIMENSIONS.reduce((a, d) => a + p[d], 0) / DIMENSIONS.length;
  const level = Math.round(avg);
  return p.praktisk < 4 || p.sjalvstandig < 3 ? Math.min(3, level) : level;
}

/** Rekommenderad väg bland det som är genomgånget: fokusämnena först, svagast först, sedan övriga under nivå 3. */
export function recommendedPath(s: AppState): { topic: Topic; level: number; reason: string }[] {
  const prof = skillProfile(s);
  const known = knownTopics(s);
  const focus = FOCUS_TOPICS.filter((t) => known.includes(t)).map((t, i) => ({ t, i, level: masteryLevel(prof[t]) }))
    .filter((x) => x.level < 4)
    .sort((a, b) => a.level - b.level || a.i - b.i)
    .map(({ t, level }) => ({
      topic: t,
      level,
      reason: level === 0 ? 'Inte testat än – ett av dina prioriterade områden.' : `Nivå ${level} av 5 – ett prioriterat område.`,
    }));
  const seen = [...new Set([...known, ...(Object.keys(prof) as Topic[]).filter((t) => !COURSE_TOPICS.includes(t))])];
  const others = seen
    .filter((t) => !FOCUS_TOPICS.includes(t) && masteryLevel(prof[t]) < 3)
    .map((t) => ({ topic: t, level: masteryLevel(prof[t]), reason: prof[t] ? `Nivå ${masteryLevel(prof[t])} av 5 – behöver mer självständig träning.` : 'Genomgånget men inte övat än.' }))
    .sort((a, b) => a.level - b.level);
  return [...focus, ...others];
}
