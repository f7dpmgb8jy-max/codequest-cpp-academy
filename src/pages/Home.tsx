import { useState } from 'react';
import { TOPIC_LABEL, findLesson } from '../content';
import { getState, useAppState } from '../lib/store';
import { href, navigate } from '../lib/router';
import { addDays, formatMinutes, localDate, weekStart } from '../lib/dates';
import { LEVEL_NAMES, titleFor } from '../learning/progress';
import { currentLevel, dailySession, nextLesson, resolveExercise, weakTopics, type SessionItem } from '../learning/session';
import { ExerciseView } from '../components/exercises/ExerciseView';

export function useStudyStats() {
  const s = useAppState();
  const today = localDate();
  const ws = weekStart(today);
  const todaySec = s.studySeconds[today] ?? 0;
  const weekSec = Object.entries(s.studySeconds).filter(([d]) => d >= ws).reduce((a, [, v]) => a + v, 0);
  const totalSec = Object.values(s.studySeconds).reduce((a, b) => a + b, 0);
  const weekDays = Object.entries(s.studySeconds).filter(([d, v]) => d >= ws && v >= 300).length;
  const goalDay = s.settings.dailyMinutes * 60;
  let streak = 0;
  let d = (s.studySeconds[today] ?? 0) >= 300 ? today : addDays(today, -1);
  while ((s.studySeconds[d] ?? 0) >= 300 && streak < 366) {
    streak++;
    d = addDays(d, -1);
  }
  return { s, todaySec, weekSec, totalSec, weekDays, goalDay, streak };
}

export function HomePage() {
  const { s, todaySec, weekSec, totalSec, weekDays, goalDay, streak } = useStudyStats();
  const next = nextLesson(s);
  const t = titleFor(s.xp);
  const weak = weakTopics(s, 3);
  const solved = Object.values(s.exercises).filter((e) => e.solved).length;
  const isNew = s.attempts.length === 0 && Object.keys(s.lessonsDone).length === 0;
  const weekGoalSec = goalDay * s.settings.daysPerWeek;

  return (
    <div>
      <h1>Hej!</h1>
      <p className="muted">
        {t.current.title} · {s.xp} XP{t.next ? ` · ${t.next.xp - s.xp} XP till ${t.next.title}` : ''}
      </p>

      {isNew && (
        <div className="card">
          <h2>Kom igång</h2>
          <p>Gör gärna det diagnostiska provet först. Det tar ungefär 15 minuter och gör att träningen anpassas efter vad du faktiskt kan – din självskattning används bara som startpunkt.</p>
          <div className="row">
            <a className="btn primary" href={href('/prov?start=diagnostic')}>
              Diagnostiskt prov
            </a>
            <a className="btn" href={href('/lektion/m01-l1')}>
              Börja med första lektionen
            </a>
          </div>
        </div>
      )}

      <div className="card">
        <div className="spread">
          <h2 style={{ margin: 0 }}>Dagens pass</h2>
          <span className="muted small">
            {formatMinutes(todaySec)} av {s.settings.dailyMinutes} min
          </span>
        </div>
        <div className="bar good" style={{ margin: '10px 0' }}>
          <span style={{ width: `${Math.min(100, (todaySec / goalDay) * 100)}%` }} />
        </div>
        <p className="small muted">Repetition, ett svagt område, nytt innehåll, kod och ett kort quiz – valt efter dina resultat.</p>
        <div className="row">
          <a className="btn primary" href={href('/pass')}>
            Starta dagens pass
          </a>
          {next && (
            <a className="btn" href={href(`/lektion/${next.lesson.id}`)}>
              Nästa lektion: {next.lesson.title}
            </a>
          )}
          {s.lastLocation && (
            <a className="btn ghost" href={href(s.lastLocation.path)}>
              Fortsätt där du var ({s.lastLocation.title})
            </a>
          )}
        </div>
      </div>

      <div className="grid">
        <div className="stat">
          <div className="v">{formatMinutes(weekSec)}</div>
          <div className="l">denna vecka (mål {Math.round(weekGoalSec / 60)} min)</div>
        </div>
        <div className="stat">
          <div className="v">
            {weekDays} / {s.settings.daysPerWeek}
          </div>
          <div className="l">studiedagar i veckan</div>
        </div>
        <div className="stat">
          <div className="v">{(totalSec / 3600).toFixed(1)} h</div>
          <div className="l">total aktiv tid</div>
        </div>
        <div className="stat">
          <div className="v">{Object.keys(s.lessonsDone).length}</div>
          <div className="l">lektioner klara</div>
        </div>
        <div className="stat">
          <div className="v">{solved}</div>
          <div className="l">övningar lösta</div>
        </div>
        {s.settings.showStreak && (
          <div className="stat">
            <div className="v">{streak}</div>
            <div className="l">dagar i rad</div>
          </div>
        )}
      </div>

      <div className="card">
        <h2>Fokus just nu</h2>
        <ul className="list">
          {weak.map((tp) => (
            <li key={tp}>
              <a className="list-link" href={href(`/traning?topic=${tp}`)}>
                <span>{TOPIC_LABEL[tp]}</span>
                <span className="pill">{LEVEL_NAMES[currentLevel(tp, s)]}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="fine">Nivån bygger på dina försök, fel, tips och visade lösningar. XP påverkar inte nivån.</p>
      </div>
    </div>
  );
}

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
