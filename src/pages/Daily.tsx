import { useState } from 'react';
import { findLesson } from '../content';
import { getState, useAppState } from '../lib/store';
import { href, navigate } from '../lib/router';
import { dailySession, resolveExercise, type SessionItem } from '../learning/session';
import { ExerciseView } from '../components/exercises/ExerciseView';

export function DailyPage() {
  const [items] = useState<SessionItem[]>(() => dailySession(getState()));
  const [i, setI] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const s = useAppState();
  if (i >= items.length) {
    const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
    return (
      <div>
        <h1>Passet är klart</h1>
        <div className="card">
          <p>
            Du gjorde {scores.length} övningar med i genomsnitt {Math.round(avg * 100)} % rätt.
          </p>
          <div className="row">
            <a className="btn primary" href={href('/')}>
              Till Hem
            </a>
            <a className="btn" href={href('/traning')}>
              Träna mer
            </a>
          </div>
        </div>
      </div>
    );
  }
  const item = items[i];
  const next = (score?: number) => {
    if (score !== undefined) setScores([...scores, score]);
    setI(i + 1);
  };
  return (
    <div>
      <a className="back" href={href('/')}>
        ‹ Hem
      </a>
      <div className="spread">
        <h1 style={{ margin: 0 }}>Dagens pass</h1>
        <span className="muted">
          {i + 1} / {items.length}
        </span>
      </div>
      <p className="small">
        <span className="pill accent">{item.label}</span> {item.reason}
      </p>
      {item.kind === 'lesson' ? (
        <div className="card">
          <h2>{findLesson(item.id)?.lesson.title}</h2>
          <p>Läs lektionen och kom tillbaka hit.</p>
          <div className="row">
            <button className="btn primary" onClick={() => navigate(`/lektion/${item.id}?pass=1`)}>
              Öppna lektionen
            </button>
            <button className="btn" onClick={() => next()}>
              {s.lessonsDone[item.id] ? 'Klar – nästa' : 'Hoppa över'}
            </button>
          </div>
        </div>
      ) : (
        (() => {
          const ex = resolveExercise(item.id);
          if (!ex) return <button onClick={() => next()}>Hoppa över</button>;
          return <ExerciseView key={item.id} ex={ex} context="daily" onDone={next} />;
        })()
      )}
      <button className="btn ghost small" onClick={() => next()}>
        Hoppa över
      </button>
    </div>
  );
}
