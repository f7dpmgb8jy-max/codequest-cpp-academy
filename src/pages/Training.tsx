// Träning: välj ämnen, svårighet, antal och typ – eller ett blandat dagligt pass.
// Efter ett fel kommer en liknande uppgift, och ämnen med fel tas upp oftare.
import { useMemo, useState } from 'react';
import { TOPIC_LABEL } from '../content';
import { KIND_LABEL, type Topic } from '../content/types';
import { RetryIntro, SessionBar } from '../components/SessionBar';
import { playSound } from '../lib/sound';
import { bestCombo, comboOf, openMistakes, runStats, startRetry, type Retry } from '../learning/run';
import { ExerciseView } from '../components/exercises/ExerciseView';
import { href, navigate } from '../lib/router';
import { newSeed } from '../lib/random';
import { getState, useAppState } from '../lib/store';
import { masteryLevel, skillProfile } from '../learning/profile';
import { resolveExercise } from '../learning/session';
import { COURSE_TOPICS, knownTopics } from '../learning/needs';
import { dailyPlan, dailyTopics, hasQuick, nextTrainingItem, TRAINING_TYPE_LABEL, type TrainingConfig, type TrainingHistoryItem, type TrainingType } from '../learning/training';

const ALL_TOPICS = Object.keys(TOPIC_LABEL) as Topic[];
const UNREAL: Topic[] = ['unreal', 'actors', 'unrealpraktik'];
/** Ämnen utan egen plats i kursen. */
const EXTRA = ALL_TOPICS.filter((t) => !COURSE_TOPICS.includes(t) && !UNREAL.includes(t));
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
  const mistakes = useMemo(() => openMistakes(s).length, [s]);
  const [topics, setTopics] = useState<Topic[]>(initial.length ? initial : dailyTopics(s).slice(0, 3));
  const known = knownTopics(s);
  const later = COURSE_TOPICS.filter((t) => !known.includes(t) && !UNREAL.includes(t));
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
          Blandat pass med bara det du har gått igenom. Just nu: {dailyTopics(s).map((t) => TOPIC_LABEL[t]).join(', ')}.
        </p>
        <div className="row">
          {MINUTES.map((m) => (
            <a key={m} className="btn" href={href(`/pass?min=${m}`)}>
              {m} min
            </a>
          ))}
        </div>
      </div>

      <div className="row">
        <a className="btn" href={href('/snabb')}>
          Snabbpass (8 korta uppgifter)
        </a>
        <a className="btn" href={href('/misstag')}>
          Mina misstag{mistakes ? ` (${mistakes})` : ''}
        </a>
      </div>

      <ul className="list card">
        {[
          ['/felsok', 'Felsökning', 'Laga trasiga program med riktiga felmeddelanden'],
          ['/forklara', 'Förklara med egna ord', 'Skriv svaret själv och få det bedömt'],
          ['/skapa', 'Skapa kod', 'Få ett program från en beskrivning och gör övningar av det'],
        ].map(([to, title, text]) => (
          <li key={to}>
            <a className="list-link" href={href(to)}>
              <span>
                {title}
                <span className="muted small"> · {text}</span>
              </span>
              <span className="muted">›</span>
            </a>
          </li>
        ))}
      </ul>

      <p className="small">
        <a href={href('/visualisera')}>Visualiseringar</a> – stega igenom if, loopar, funktioner, scope, arrayer och vector rad för rad. ·{' '}
        <a href={href('/granska')}>Granska kod</a> – AI-utvecklarläget. · <a href={href('/matte')}>Spelmatematik</a> · <a href={href('/profil')}>Kunskapsprofil</a>
      </p>

      <div className="card">
        <span className="lbl-head">Eget träningspass</span>
        <h3 style={{ marginBottom: 0 }}>Det du har gått igenom</h3>
        <div className="chips">
          {known.map((t) => (
            <Chip key={t} on={topics.includes(t)} onClick={() => toggle(t)}>
              {TOPIC_LABEL[t]} · {level(t)}
            </Chip>
          ))}
        </div>
        <details open={topics.some((t) => later.includes(t))}>
          <summary>Kommer senare i kursen ({later.length})</summary>
          <p className="fine">Du kan träna på dem redan nu, men de är inte genomgångna än.</p>
          <div className="chips">
            {[...later, ...EXTRA].map((t) => (
              <Chip key={t} on={topics.includes(t)} onClick={() => toggle(t)}>
                {TOPIC_LABEL[t]}
              </Chip>
            ))}
          </div>
        </details>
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

/** Det som ska göras om i slutet av ett pass. */
interface RetryState extends Retry {
  i: number;
  started: boolean;
}

/** Tillståndet i ett pass: historik, missar som kommer tillbaka och när passet är klart. */
function useRun() {
  const [history, setHistory] = useState<TrainingHistoryItem[]>([]);
  const [retry, setRetry] = useState<RetryState | null>(null);
  const [finished, setFinished] = useState(false);

  function end() {
    playSound('klart');
    setRetry(null);
    setFinished(true);
  }
  function retryOrEnd(h: TrainingHistoryItem[], rounds: number) {
    const next = startRetry(h, rounds);
    if (next) setRetry({ ...next, i: 0, started: false });
    else end();
  }
  return {
    history,
    retry,
    finished,
    /** Avsluta i förtid, utan omgång med missar. */
    quit: () => {
      setRetry(null);
      setFinished(true);
    },
    add: (item: TrainingHistoryItem) => {
      const h = [...history, item];
      setHistory(h);
      return h;
    },
    mainDone: (h: TrainingHistoryItem[]) => retryOrEnd(h, 0),
    startRound: () => retry && setRetry({ ...retry, started: true }),
    endRun: end,
    retryDone: (item: TrainingHistoryItem) => {
      const h = [...history, { ...item, retry: true }];
      setHistory(h);
      if (!retry) return;
      if (retry.i + 1 < retry.queue.length) setRetry({ ...retry, i: retry.i + 1 });
      else retryOrEnd(h, retry.round);
    },
  };
}

function RetryRound({ run, context }: { run: ReturnType<typeof useRun>; context: 'practice' | 'daily' }) {
  const { retry, history } = run;
  if (!retry) return null;
  if (!retry.started) return <RetryIntro count={retry.queue.length} round={retry.round} onStart={run.startRound} onSkip={run.endRun} />;
  const id = retry.queue[retry.i];
  const ex = resolveExercise(id)!;
  const combo = comboOf(history);
  return (
    <div>
      <SessionBar done={retry.i} total={retry.queue.length} label={`Missar igen · ${retry.i + 1} av ${retry.queue.length} · ${TOPIC_LABEL[ex.topic]}`} combo={combo} onQuit={run.quit} />
      <ExerciseView key={`${retry.round}-${id}`} ex={ex} context={context} combo={combo} onDone={(score) => run.retryDone({ id, topic: ex.topic, score })} />
    </div>
  );
}

function FreeRun({ cfg, title, onExit, onAgain }: { cfg: TrainingConfig; title?: string; onExit: () => void; onAgain: () => void }) {
  const run = useRun();
  const { history } = run;
  const [current, setCurrent] = useState(() => nextTrainingItem(getState(), cfg, [], newSeed()));
  const ex = resolveExercise(current);

  if (run.finished || !ex) return <Summary history={history} onAgain={onAgain} onExit={onExit} />;
  if (run.retry) return <RetryRound run={run} context="practice" />;

  const done = (score: number) => {
    const h = run.add({ id: current, topic: ex.topic, score });
    if (cfg.count !== null && h.length >= cfg.count) run.mainDone(h);
    else setCurrent(nextTrainingItem(getState(), cfg, h, newSeed()));
  };
  const after = history[history.length - 1];
  const combo = comboOf(history);
  return (
    <div>
      <SessionBar
        done={history.length}
        total={cfg.count}
        combo={combo}
        label={`${title ? `${title} · ` : ''}Uppgift ${history.length + 1}${cfg.count !== null ? ` av ${cfg.count}` : ' · obegränsat'} · ${TOPIC_LABEL[ex.topic]}`}
        onQuit={run.quit}
      />
      {after && after.score < 1 && after.topic === ex.topic && <p className="banner info small">En liknande uppgift, så att du kan pröva igen med nya värden.</p>}
      <ExerciseView key={current} ex={ex} context="practice" combo={combo} onDone={done} />
    </div>
  );
}

/** Ett pass med en färdig lista. Med `addSimilar` läggs en liknande uppgift in efter ett fel. */
function ListRun({ items, title, context, addSimilar = false, onAgain, againLabel, onExit }: { items: string[]; title: string; context: 'practice' | 'daily'; addSimilar?: boolean; onAgain: () => void; againLabel?: string; onExit: () => void }) {
  const run = useRun();
  const { history } = run;
  const [plan, setPlan] = useState(items);
  const [extra, setExtra] = useState(0);
  const current = plan[history.length];
  const ex = current ? resolveExercise(current) : undefined;

  if (run.finished) return <Summary history={history} onAgain={onAgain} onExit={onExit} againLabel={againLabel} />;
  if (run.retry) return <RetryRound run={run} context={context} />;
  if (!ex) return <Summary history={history} onAgain={onAgain} onExit={onExit} againLabel={againLabel} />;

  const done = (score: number) => {
    const h = run.add({ id: current, topic: ex.topic, score });
    let p = plan;
    if (addSimilar && score < 1 && extra < DAILY_EXTRA) {
      // Lägg in en liknande uppgift direkt efter.
      const similar = nextTrainingItem(getState(), { topics: [ex.topic], difficulty: null, count: null, type: 'mix' }, h, newSeed());
      p = [...plan.slice(0, h.length), similar, ...plan.slice(h.length)];
      setPlan(p);
      setExtra(extra + 1);
    }
    if (h.length >= p.length) run.mainDone(h);
  };
  const after = history[history.length - 1];
  const combo = comboOf(history);
  return (
    <div>
      <SessionBar done={history.length} total={plan.length} combo={combo} label={`${title} · uppgift ${history.length + 1} av ${plan.length} · ${TOPIC_LABEL[ex.topic]}`} onQuit={run.quit} />
      {addSimilar && after && after.score < 1 && extra > 0 && <p className="banner info small">En liknande uppgift lades till, så att du kan pröva igen med nya värden.</p>}
      <ExerciseView key={`${history.length}-${current}`} ex={ex} context={context} combo={combo} onDone={done} />
    </div>
  );
}

function DailyRun({ minutes }: { minutes: 15 | 30 | 45 | 60 }) {
  const [plan] = useState(() => dailyPlan(getState(), minutes, newSeed()));
  return <ListRun items={plan} title={`Dagligt pass ${minutes} min`} context="daily" addSimilar onAgain={() => navigate('/traning')} againLabel="Till Träning" onExit={() => navigate('/')} />;
}

/** Snabbpass: åtta korta uppgifter som mest görs med tryck, i det du behöver mest just nu. */
export function QuickPage() {
  const [run, setRun] = useState(0);
  const [cfg, setCfg] = useState<TrainingConfig>(() => quickConfig());
  return (
    <FreeRun
      key={run}
      cfg={cfg}
      title="Snabbpass"
      onExit={() => navigate('/')}
      onAgain={() => {
        setCfg(quickConfig());
        setRun(run + 1);
      }}
    />
  );
}

function quickConfig(): TrainingConfig {
  return { topics: dailyTopics(getState()).filter(hasQuick), difficulty: null, count: 8, type: 'snabb' };
}

/** Uppgifter där det senaste försöket blev fel. De försvinner härifrån när du svarat rätt. */
export function MistakesPage() {
  const s = useAppState();
  const open = useMemo(() => openMistakes(s), [s]);
  const [running, setRunning] = useState<string[] | null>(null);
  if (running) return <ListRun items={running} title="Mina misstag" context="practice" onAgain={() => setRunning(null)} againLabel="Till Mina misstag" onExit={() => navigate('/')} />;
  const shown = open.slice(0, 30);
  return (
    <div>
      <h1>Mina misstag</h1>
      {open.length === 0 ? (
        <div className="card">
          <p style={{ marginTop: 0 }}>Inget att rätta just nu. Uppgifter du svarar fel på samlas här tills du har löst dem.</p>
          <a className="btn primary" href={href('/snabb')}>
            Kör ett snabbpass
          </a>
        </div>
      ) : (
        <>
          <p className="muted small">
            {open.length === 1 ? 'En uppgift' : `${open.length} uppgifter`} där ditt senaste försök inte blev rätt, eller där du visade lösningen. Svara rätt så försvinner de härifrån.
          </p>
          <button className="btn primary" onClick={() => setRunning(open.slice(0, 10))}>
            Öva på {open.length === 1 ? 'den' : `de ${Math.min(10, open.length)} senaste`}
          </button>
          <ul className="list card">
            {shown.map((id) => {
              const ex = resolveExercise(id)!;
              return (
                <li key={id}>
                  <button className="list-link as-button" onClick={() => setRunning([id])}>
                    <span>
                      {ex.title}
                      <span className="small muted" style={{ display: 'block' }}>
                        {TOPIC_LABEL[ex.topic]} · {KIND_LABEL[ex.kind]}
                      </span>
                    </span>
                    <span className="muted">›</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {open.length > shown.length && <p className="fine">De {shown.length} senaste visas.</p>}
        </>
      )}
    </div>
  );
}

function Summary({ history, onAgain, onExit, againLabel = 'Träna igen' }: { history: TrainingHistoryItem[]; onAgain: () => void; onExit: () => void; againLabel?: string }) {
  const byTopic = new Map<Topic, TrainingHistoryItem[]>();
  history.forEach((h) => byTopic.set(h.topic, [...(byTopic.get(h.topic) ?? []), h]));
  const stats = runStats(history);
  const best = bestCombo(history);
  const weak = [...byTopic].filter(([, l]) => l.filter((h) => h.score === 1).length / l.length < 0.7).map(([t]) => t);
  return (
    <div>
      <h1>Sammanfattning</h1>
      {history.length === 0 ? (
        <p className="muted">Inga uppgifter besvarades.</p>
      ) : (
        <>
          <div className="grid">
            <div className="stat">
              <div className="v">
                {stats.right} / {stats.total}
              </div>
              <div className="l">rätt på första försöket</div>
            </div>
            <div className="stat">
              <div className="v">{best}</div>
              <div className="l">rätt i rad som mest</div>
            </div>
            {stats.missed > 0 && (
              <div className="stat">
                <div className="v">
                  {stats.repaired} / {stats.missed}
                </div>
                <div className="l">missar som du rättade</div>
              </div>
            )}
          </div>
          {stats.missed > stats.repaired && (
            <p className="small">
              Det som är kvar finns under <a href={href('/misstag')}>Mina misstag</a>.
            </p>
          )}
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
