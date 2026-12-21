import { SessionBar } from '../components/SessionBar';
import { playSound } from '../lib/sound';
import { useState } from 'react';
import { LEVELS, MODULES, TOPIC_LABEL } from '../content';
import type { Topic } from '../content/types';
import { PRACTICAL_KINDS } from '../content/types';
import { getState, update, useAppState, type ExamResult } from '../lib/store';
import { href, navigate, useRoute } from '../lib/router';
import { localDate } from '../lib/dates';
import { addXp, emptyTopic } from '../learning/progress';
import { buildExam, resolveExercise, type ExamPlan } from '../learning/session';
import { ExerciseView } from '../components/exercises/ExerciseView';
import { clearExamDrafts } from '../editor/drafts';

const TYPE_LABEL: Record<ExamResult['type'], string> = { diagnostic: 'Diagnostiskt', module: 'Modulprov', weekly: 'Veckoprov', final: 'Slutprov', part: 'Delprov', kingdom: 'Redo för Medieval Kingdom' };

export function ExamsPage() {
  const s = useAppState();
  const { query } = useRoute();
  const start = query.get('start') as ExamPlan['type'] | null;
  if (start) return <ExamRunner key={`${start}-${query.get('ref')}`} type={start} refId={query.get('ref') ?? ''} />;
  return (
    <div>
      <h1>Prov</h1>
      <p className="muted">Under prov finns inga tips. Kunskap (förståelse) och praktisk kodning redovisas var för sig. Prov ger inte XP per fråga – bara ett godkänt modulprov (100 XP) första gången.</p>
      <div className="grid2">
        <div className="card">
          <h3>Diagnostiskt prov</h3>
          <p className="small">Ett kort prov över nivå 1:s ämnen. Ersätter självskattningen som startpunkt.</p>
          <a className="btn primary" href={href('/prov?start=diagnostic')}>
            Starta
          </a>
        </div>
        <div className="card">
          <h3>Veckoprov</h3>
          <p className="small">Blandade frågor från det du tränat de senaste sju dagarna.</p>
          <a className="btn" href={href('/prov?start=weekly')}>
            Starta
          </a>
        </div>
        {LEVELS.filter((l) => l.available).map((l) => (
          <div className="card" key={l.number}>
            <h3>Slutprov nivå {l.number}</h3>
            <p className="small">Hela nivån: {l.title}.</p>
            <a className="btn" href={href(`/prov?start=final&ref=${l.number}`)}>
              Starta
            </a>
          </div>
        ))}
      </div>
      <div className="card">
        <h3>Modulprov</h3>
        <select onChange={(e) => e.target.value && navigate(`/prov?start=module&ref=${e.target.value}`)} defaultValue="">
          <option value="">Välj modul…</option>
          {MODULES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.number}. {m.title}
            </option>
          ))}
        </select>
      </div>
      {s.exams.length > 0 && (
        <div className="card">
          <h3>Resultat</h3>
          <ul className="list">
            {[...s.exams].reverse().slice(0, 20).map((e) => (
              <li key={e.id} className="list-link">
                <span>
                  {TYPE_LABEL[e.type]} {e.type === 'module' ? MODULES.find((m) => m.id === e.refId)?.title : e.type === 'final' ? `nivå ${e.refId}` : ''}
                  <span className="small muted" style={{ display: 'block' }}>
                    {e.date} · kunskap {Math.round(e.knowledge * 100)} %{e.practical !== null ? ` · kod ${Math.round(e.practical * 100)} %` : ''}
                  </span>
                </span>
                <span className={`pill ${e.passed ? 'good' : ''}`}>{e.passed ? 'Godkänt' : `${Math.round(e.score * 100)} %`}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function ExamRunner({ type, refId, onFinished, onRetry, backHref = '/prov' }: { type: ExamPlan['type']; refId: string; onFinished?: (r: ExamResult) => void; onRetry?: () => void; backHref?: string }) {
  const [plan] = useState(() => buildExam(type, refId, getState()));
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [scores, setScores] = useState<{ id: string; score: number }[]>([]);
  const [result, setResult] = useState<ExamResult | null>(null);

  function finish(all: { id: string; score: number }[]) {
    const items = all.map((x) => ({ ...x, ex: resolveExercise(x.id)! })).filter((x) => x.ex);
    const k = items.filter((x) => !PRACTICAL_KINDS.includes(x.ex.kind));
    const p = items.filter((x) => PRACTICAL_KINDS.includes(x.ex.kind));
    const avg = (l: typeof items) => (l.length ? l.reduce((a, b) => a + b.score, 0) / l.length : 0);
    const perTopic: Partial<Record<Topic, number>> = {};
    const byTopic = new Map<Topic, number[]>();
    items.forEach((x) => byTopic.set(x.ex.topic, [...(byTopic.get(x.ex.topic) ?? []), x.score]));
    byTopic.forEach((v, t) => (perTopic[t] = v.reduce((a, b) => a + b, 0) / v.length));
    const knowledge = avg(k);
    const practical = p.length ? avg(p) : null;
    const score = avg(items);
    // Delprov: 70 % totalt. Övriga prov: 70 % på både kunskap och kod.
    const passed = type === 'part' ? score >= 0.7 : knowledge >= 0.7 && (practical === null || practical >= 0.7);
    const r: ExamResult = { id: Math.random().toString(36).slice(2), type, refId: plan.refId, date: localDate(), knowledge, practical, score, passed, perTopic };
    update((s) => {
      clearExamDrafts(s);
      const firstPass = passed && (type === 'module' || type === 'part') && !s.exams.some((e) => e.type === type && e.refId === plan.refId && e.passed);
      s.exams.push(r);
      if (firstPass) addXp(s, 100, plan.title);
      if (type === 'diagnostic') {
        byTopic.forEach((v, t) => {
          const avgT = v.reduce((a, b) => a + b, 0) / v.length;
          const tp = (s.topics[t] ??= emptyTopic());
          tp.diagnosed = avgT >= 0.99 ? 3 : avgT >= 0.5 ? 2 : 1;
        });
      }
    });
    setResult(r);
    playSound(passed ? 'prov' : 'klart');
    onFinished?.(r);
  }

  if (!started) {
    return (
      <div>
        <a className="back" href={href(backHref)}>
          ‹ Tillbaka
        </a>
        <h1>{plan.title}</h1>
        <div className="card">
          <p>{plan.description}</p>
          <p>{plan.items.length} uppgifter. Kodfrågor körs via kompilatortjänsten.</p>
          <button className="btn primary" onClick={() => setStarted(true)}>
            Börja
          </button>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div>
        <h1>{plan.title} – resultat</h1>
        <div className="card">
          <div className={`banner ${result.passed ? 'good' : 'warn'}`}>
            {result.passed ? 'Godkänt!' : type === 'part' ? `Inte godkänt än (${Math.round(result.score * 100)} %, minst 70 % krävs). Repetera ämnena nedan och försök igen.` : 'Inte godkänt än – minst 70 % krävs på varje del.'}
          </div>
          <div className="grid">
            <div className="stat">
              <div className="v">{Math.round(result.knowledge * 100)} %</div>
              <div className="l">Kunskap</div>
            </div>
            {result.practical !== null && (
              <div className="stat">
                <div className="v">{Math.round(result.practical * 100)} %</div>
                <div className="l">Praktisk kodning</div>
              </div>
            )}
          </div>
          <h3>Per ämne</h3>
          <ul>
            {Object.entries(result.perTopic).map(([t, v]) => (
              <li key={t}>
                {TOPIC_LABEL[t as Topic]}: {Math.round((v ?? 0) * 100)} %
              </li>
            ))}
          </ul>
          <div className="row">
            <a className="btn primary" href={href(backHref)}>
              Klar
            </a>
            {!result.passed && onRetry && (
              <button className="btn" onClick={onRetry}>
                Nytt försök
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const id = plan.items[i];
  const ex = resolveExercise(id);
  const advance = (score: number) => {
    const all = [...scores, { id, score }];
    setScores(all);
    if (i + 1 >= plan.items.length) finish(all);
    else setI(i + 1);
  };
  return (
    <div>
      <SessionBar done={i} total={plan.items.length} label={`${plan.title} · ${i + 1} av ${plan.items.length}`} />
      {ex ? <ExerciseView key={id} ex={ex} context="exam" exam onDone={advance} /> : <button onClick={() => advance(0)}>Nästa</button>}
      <button className="btn ghost small" onClick={() => advance(0)}>
        Hoppa över (0 poäng)
      </button>
    </div>
  );
}
