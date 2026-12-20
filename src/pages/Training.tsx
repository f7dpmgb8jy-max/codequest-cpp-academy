// Träning: välj ämnen, svårighet, antal och typ – eller ett blandat dagligt pass.
// Efter ett fel kommer en liknande uppgift, och ämnen med fel tas upp oftare.
import { useState } from 'react';
import { TOPIC_LABEL } from '../content';
import type { Topic } from '../content/types';
import { ExerciseView } from '../components/exercises/ExerciseView';
import { href, navigate } from '../lib/router';
import { newSeed } from '../lib/random';
import { getState, useAppState } from '../lib/store';
import { masteryLevel, skillProfile } from '../learning/profile';
import { FOCUS_TOPICS, resolveExercise } from '../learning/session';
import { dailyPlan, dailyTopics, nextTrainingItem, TRAINING_TYPE_LABEL, type TrainingConfig, type TrainingHistoryItem, type TrainingType } from '../learning/training';

const ALL_TOPICS = Object.keys(TOPIC_LABEL) as Topic[];
const OTHER_TOPICS = ALL_TOPICS.filter((t) => !FOCUS_TOPICS.includes(t) && t !== 'unreal' && t !== 'actors' && t !== 'unrealpraktik');
const COUNTS: (number | null)[] = [5, 10, 20, null];
const MINUTES = [15, 30, 45, 60] as const;
/** Högst så här många extra liknande uppgifter läggs in i ett dagligt pass efter fel. */
const DAILY_EXTRA = 5;

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className={on ? 'chip on' : 'chip'} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

export function TrainingPage({ daily, query }: { daily: boolean; query: URLSearchParams }) {
  const minutes = Number(query.get('min'));
  if (daily && (MINUTES as readonly number[]).includes(minutes)) return <DailyRun key={minutes} minutes={minutes as 15 | 30 | 45 | 60} />;
  return <TrainingSetup key={query.get('topics') ?? ''} initial={(query.get('topics') ?? '').split(',').filter((t): t is Topic => t in TOPIC_LABEL)} />;
}

function TrainingSetup({ initial }: { initial: Topic[] }) {
  const s = useAppState();
  const prof = skillProfile(s);
  const [topics, setTopics] = useState<Topic[]>(initial.length ? initial : FOCUS_TOPICS.slice(0, 3));
  const [difficulty, setDifficulty] = useState<number | null>(null);
  const [count, setCount] = useState<number | null>(10);
  const [type, setType] = useState<TrainingType>('mix');
  const [running, setRunning] = useState<TrainingConfig | null>(null);
  const [runKey, setRunKey] = useState(0);

  if (running) return <FreeRun key={runKey} cfg={running} onExit={() => setRunning(null)} onAgain={() => setRunKey((k) => k + 1)} />;

  const toggle = (t: Topic) => setTopics((l) => (l.includes(t) ? l.filter((x) => x !== t) : [...l, t]));
  const level = (t: Topic) => masteryLevel(prof[t]);

  return (
    <div>
      <h1>Träning</h1>
      <p className="muted small">Välj vad du vill träna. Svarar du fel kommer en liknande uppgift med nya värden, och ämnen där du gör fel tas upp oftare.</p>

      <div className="card">
        <span className="lbl-head">Dagligt pass</span>
        <p className="small" style={{ marginTop: 4 }}>
          Blandat pass med repetition, svaga ämnen och nästa kursämne just nu: {dailyTopics(s).map((t) => TOPIC_LABEL[t]).join(', ')}.
        </p>
        <div className="row">
          {MINUTES.map((m) => (
            <a key={m} className="btn" href={href(`/pass?min=${m}`)}>
              {m} min
            </a>
          ))}
        </div>
      </div>

      <p className="small">
        <a href={href('/visualisera')}>Visualiseringar</a> – stega igenom if, loopar, funktioner, scope, arrayer och vector rad för rad. ·{' '}
        <a href={href('/granska')}>Granska kod</a> – AI-utvecklarläget. · <a href={href('/matte')}>Spelmatematik</a> · <a href={href('/profil')}>Kunskapsprofil</a>
      </p>

      <div className="card">
        <span className="lbl-head">Eget träningspass</span>
        <h3 style={{ marginBottom: 0 }}>Prioriterade ämnen</h3>
        <div className="chips">
          {FOCUS_TOPICS.map((t) => (
            <Chip key={t} on={topics.includes(t)} onClick={() => toggle(t)}>
              {TOPIC_LABEL[t]} · {level(t)}
            </Chip>
          ))}
        </div>
        <h3 style={{ marginBottom: 0 }}>Övriga ämnen</h3>
        <div className="chips">
          {OTHER_TOPICS.map((t) => (
            <Chip key={t} on={topics.includes(t)} onClick={() => toggle(t)}>
              {TOPIC_LABEL[t]}
            </Chip>
          ))}
        </div>
        <p className="fine">Siffran efter ett ämne är din samlade nivå (0–5) i kunskapsprofilen.</p>

        <h3 style={{ marginBottom: 0 }}>Svårighet</h3>
        <div className="chips">
          <Chip on={difficulty === null} onClick={() => setDifficulty(null)}>
            Valfri
          </Chip>
          {[1, 2, 3, 4, 5].map((d) => (
            <Chip key={d} on={difficulty === d} onClick={() => setDifficulty(d)}>
              {d}
            </Chip>
          ))}
        </div>

        <h3 style={{ marginBottom: 0 }}>Antal</h3>
        <div className="chips">
          {COUNTS.map((c) => (
            <Chip key={String(c)} on={count === c} onClick={() => setCount(c)}>
              {c ?? 'Obegränsat'}
            </Chip>
          ))}
        </div>

        <h3 style={{ marginBottom: 0 }}>Typ av uppgifter</h3>
        <div className="chips">
          {(Object.keys(TRAINING_TYPE_LABEL) as TrainingType[]).map((t) => (
            <Chip key={t} on={type === t} onClick={() => setType(t)}>
              {TRAINING_TYPE_LABEL[t]}
            </Chip>
          ))}
        </div>

        <button className="btn primary" disabled={!topics.length} onClick={() => setRunning({ topics, difficulty, count, type })}>
          Starta träning
        </button>
        {!topics.length && <p className="fine">Välj minst ett ämne.</p>}
      </div>
    </div>
  );
}

function FreeRun({ cfg, onExit, onAgain }: { cfg: TrainingConfig; onExit: () => void; onAgain: () => void }) {
  const [history, setHistory] = useState<TrainingHistoryItem[]>([]);
  const [current, setCurrent] = useState(() => nextTrainingItem(getState(), cfg, [], newSeed()));
  const [finished, setFinished] = useState(false);
  const ex = resolveExercise(current);

  function done(score: number) {
    const h = [...history, { id: current, topic: ex?.topic ?? cfg.topics[0], score }];
    setHistory(h);
    if (cfg.count !== null && h.length >= cfg.count) {
      setFinished(true);
      return;
    }
    setCurrent(nextTrainingItem(getState(), cfg, h, newSeed()));
  }

  if (finished || !ex) return <Summary history={history} onAgain={onAgain} onExit={onExit} />;
  const after = history[history.length - 1];
  return (
    <div>
      <div className="spread">
        <span className="muted small">
          Uppgift {history.length + 1}
          {cfg.count !== null ? ` av ${cfg.count}` : ' · obegränsat'} · {TOPIC_LABEL[ex.topic]}
        </span>
        <button className="btn ghost" onClick={() => setFinished(true)}>
          Avsluta
        </button>
      </div>
      {after && after.score < 1 && <p className="banner info small">En liknande uppgift, så att du kan pröva igen med nya värden.</p>}
      <ExerciseView key={current} ex={ex} context="practice" onDone={done} />
    </div>
  );
}

function DailyRun({ minutes }: { minutes: 15 | 30 | 45 | 60 }) {
  const [plan, setPlan] = useState(() => dailyPlan(getState(), minutes, newSeed()));
  const [history, setHistory] = useState<TrainingHistoryItem[]>([]);
  const [finished, setFinished] = useState(false);
  const [extra, setExtra] = useState(0);
  const current = plan[history.length];
  const ex = current ? resolveExercise(current) : undefined;

  function done(score: number) {
    const h = [...history, { id: current, topic: ex!.topic, score }];
    setHistory(h);
    let p = plan;
    if (score < 1 && extra < DAILY_EXTRA) {
      // Lägg in en liknande uppgift direkt efter.
      const similar = nextTrainingItem(getState(), { topics: [ex!.topic], difficulty: null, count: null, type: 'mix' }, h, newSeed());
      p = [...plan.slice(0, h.length), similar, ...plan.slice(h.length)];
      setPlan(p);
      setExtra(extra + 1);
    }
    if (h.length >= p.length) setFinished(true);
  }

  if (finished || !ex) return <Summary history={history} onAgain={() => navigate('/traning')} onExit={() => navigate('/')} againLabel="Till Träning" />;
  const after = history[history.length - 1];
  return (
    <div>
      <div className="spread">
        <span className="muted small">
          Dagligt pass {minutes} min · uppgift {history.length + 1} av {plan.length} · {TOPIC_LABEL[ex.topic]}
        </span>
        <button className="btn ghost" onClick={() => setFinished(true)}>
          Avsluta
        </button>
      </div>
      {after && after.score < 1 && extra > 0 && <p className="banner info small">En liknande uppgift lades till, så att du kan pröva igen med nya värden.</p>}
      <ExerciseView key={`${history.length}-${current}`} ex={ex} context="daily" onDone={done} />
    </div>
  );
}

function Summary({ history, onAgain, onExit, againLabel = 'Träna igen' }: { history: TrainingHistoryItem[]; onAgain: () => void; onExit: () => void; againLabel?: string }) {
  const byTopic = new Map<Topic, TrainingHistoryItem[]>();
  history.forEach((h) => byTopic.set(h.topic, [...(byTopic.get(h.topic) ?? []), h]));
  const right = history.filter((h) => h.score === 1).length;
  const weak = [...byTopic].filter(([, l]) => l.filter((h) => h.score === 1).length / l.length < 0.7).map(([t]) => t);
  return (
    <div>
      <h1>Sammanfattning</h1>
      {history.length === 0 ? (
        <p className="muted">Inga uppgifter besvarades.</p>
      ) : (
        <>
          <p>
            {right} av {history.length} helt rätt.
          </p>
          <div className="table-wrap md">
            <table>
              <thead>
                <tr>
                  <th>Ämne</th>
                  <th>Uppgifter</th>
                  <th>Helt rätt</th>
                </tr>
              </thead>
              <tbody>
                {[...byTopic].map(([t, l]) => (
                  <tr key={t}>
                    <td>{TOPIC_LABEL[t]}</td>
                    <td>{l.length}</td>
                    <td>{l.filter((h) => h.score === 1).length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {weak.length > 0 && (
            <p className="small">
              Träna mer på: {weak.map((t) => TOPIC_LABEL[t]).join(', ')}.{' '}
              <a href={href(`/traning?topics=${weak.join(',')}`)}>Starta ett pass med de ämnena</a>
            </p>
          )}
        </>
      )}
      <div className="row">
        <button className="btn primary" onClick={onAgain}>
          {againLabel}
        </button>
        <button className="btn ghost" onClick={onExit}>
          Klar
        </button>
      </div>
    </div>
  );
}
