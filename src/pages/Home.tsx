import { useMemo } from 'react';
import { TOPIC_LABEL } from '../content';
import { needsBackup, saveBackup } from '../lib/backup';
import { update, useAppState } from '../lib/store';
import { href } from '../lib/router';
import { addDays, formatMinutes, localDate, weekStart } from '../lib/dates';
import { LEVEL_NAMES, titleFor } from '../learning/progress';
import { currentLevel, weakTopics } from '../learning/session';
import { openMistakes } from '../learning/run';
import { missionsDone } from '../learning/missions';
import { ContinueCard, CourseMap } from '../components/CourseOverview';
import { COURSE, partIndex, partTopics } from '../content/course';
import { Tiles } from '../components/Tiles';
import { nextStep } from '../learning/course';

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
  const t = titleFor(s.xp);
  const mDone = missionsDone(s);
  // Fokus: bara ämnen du nått i kursen och faktiskt övat på.
  const nx = nextStep(s);
  const reached = partTopics(nx ? partIndex(nx.part.id) : COURSE.length - 1);
  const weak = weakTopics(s, 30).filter((tp) => reached.includes(tp) && s.topics[tp]).slice(0, 3);
  const solved = Object.values(s.exercises).filter((e) => e.solved).length;
  const isNew = s.attempts.length === 0 && Object.keys(s.lessonsDone).length === 0;
  const mistakes = useMemo(() => openMistakes(s).length, [s]);
  const weekGoalSec = goalDay * s.settings.daysPerWeek;

  return (
    <div>
      <div className="spread">
        <h1 style={{ marginBottom: 4 }}>Hej!</h1>
        <span className="muted small">
          {t.current.title} · {s.xp} XP
        </span>
      </div>
      <p className="muted small" style={{ marginTop: 0 }}>
        {formatMinutes(todaySec)} av {s.settings.dailyMinutes} min idag{t.next ? ` · ${t.next.xp - s.xp} XP till ${t.next.title}` : ''}
      </p>
      <div className="bar good" style={{ marginBottom: 12 }}>
        <span style={{ width: `${Math.min(100, (todaySec / goalDay) * 100)}%` }} />
      </div>

      {isNew && (
        <div className="card">
          <span className="lbl-head">Så funkar kursen</span>
          <ol className="small steps">
            <li>Du går steg för steg: lär dig något nytt i korta kort, svara på frågor och skriv egen kod.</li>
            <li>Kod kontrolleras med riktig kompilering. Blir det fel får du tips – det är inget prov.</li>
            <li>Repetitionen tar oftare upp det du tycker är svårt. Varje del slutar med ett delprov.</li>
          </ol>
        </div>
      )}

      <ContinueCard />

      {needsBackup(s) && (
        <div className="card">
          <strong>Spara en kopia av dina framsteg</strong>
          <p className="small" style={{ margin: '4px 0 10px' }}>
            De finns bara på den här enheten. Kopian blir en fil som du kan läsa in igen under Inställningar.
          </p>
          <div className="row">
            <button className="btn small primary" onClick={() => void saveBackup()}>
              Spara kopia
            </button>
            <button className="btn small" onClick={() => update((d) => void (d.backup = { ...d.backup, laterAt: new Date().toISOString() }))}>
              Senare
            </button>
          </div>
        </div>
      )}

      <Tiles
        items={[
          { to: '/skapa', icon: 'bygg', title: 'Bygg något', text: 'Beskriv det med egna ord' },
          { to: '/snabb', icon: 'snabb', title: 'Snabbpass', text: '8 korta uppgifter' },
          { to: '/repetition', icon: 'repetera', title: 'Repetera', text: '5 frågor' },
          mistakes > 0 ? { to: '/misstag', icon: 'misstag', title: 'Mina misstag', text: `${mistakes} att rätta till` } : { to: '/profil', icon: 'profil', title: 'Kunskapsprofil', text: 'Vad du kan' },
        ]}
      />
      {s.lastLocation && (
        <p className="small">
          Senast var du i <a href={href(s.lastLocation.path)}>{s.lastLocation.title}</a>.
        </p>
      )}

      <div className="spread">
        <h2>Din väg</h2>
        <a className="small" href={href('/kurs')}>
          Hela kursen
        </a>
      </div>
      <CourseMap />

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
        <div className="stat">
          <div className="v">{mDone}</div>
          <div className="l">kodsteg klara</div>
        </div>
        {s.settings.showStreak && (
          <div className="stat">
            <div className="v">{streak}</div>
            <div className="l">dagar i rad</div>
          </div>
        )}
      </div>

      {weak.length > 0 && (
      <div className="card">
        <h2>Fokus just nu</h2>
        <ul className="list">
          {weak.map((tp) => (
            <li key={tp}>
              <a className="list-link" href={href('/repetition')}>
                <span>{TOPIC_LABEL[tp]}</span>
                <span className="pill">{LEVEL_NAMES[currentLevel(tp, s)]}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="fine">Nivån bygger på dina försök, fel, tips och visade lösningar. Repetitionen tar oftare upp de här ämnena.</p>
      </div>
      )}
    </div>
  );
}
