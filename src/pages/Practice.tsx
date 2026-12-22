import { useState } from 'react';
import { TOPIC_LABEL } from '../content';
import type { Topic } from '../content/types';
import { getState, useAppState } from '../lib/store';
import { href, useRoute } from '../lib/router';
import { LEVEL_NAMES, topicStats } from '../learning/progress';
import { COURSE_TOPICS, knownTopics } from '../learning/needs';
import { currentLevel, FOCUS_TOPICS, pickExercises, resolveExercise, weakTopics } from '../learning/session';
import { ExerciseView } from '../components/exercises/ExerciseView';

const TOPICS = Object.keys(TOPIC_LABEL) as Topic[];

export function PracticePage() {
  const s = useAppState();
  const { query } = useRoute();
  const [topic, setTopic] = useState<Topic>((query.get('topic') as Topic) || weakTopics(s, 1)[0]);
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState<number | ''>('');
  const [type, setType] = useState<'mix' | 'knowledge' | 'code'>('mix');
  const [set, setSet] = useState<string[] | null>(null);
  const [i, setI] = useState(0);
  const [scores, setScores] = useState<number[]>([]);

  if (set) {
    if (i >= set.length) {
      const avg = scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length);
      return (
        <div>
          <h1>Träningen är klar</h1>
          <div className="card">
            <p>
              {TOPIC_LABEL[topic]}: {Math.round(avg * 100)} % i genomsnitt på {scores.length} övningar. Din nivå nu: <strong>{LEVEL_NAMES[currentLevel(topic, s)]}</strong>.
            </p>
            <div className="row">
              <button className="btn primary" onClick={() => { setSet(null); setI(0); setScores([]); }}>
                Ny träning
              </button>
              <a className="btn" href={href('/')}>
                Hem
              </a>
            </div>
          </div>
        </div>
      );
    }
    const ex = resolveExercise(set[i]);
    return (
      <div>
        <div className="spread">
          <button className="link" onClick={() => setSet(null)}>
            ‹ Avbryt
          </button>
          <span className="muted">
            {i + 1} / {set.length}
          </span>
        </div>
        {ex && (
          <ExerciseView
            key={set[i]}
            ex={ex}
            context="practice"
            onDone={(sc) => {
              setScores([...scores, sc]);
              setI(i + 1);
            }}
          />
        )}
        <button className="btn ghost small" onClick={() => setI(i + 1)}>
          Hoppa över
        </button>
      </div>
    );
  }

  return (
    <div>
      <h1>Träning</h1>
      <div className="card">
        <label className="field">
          <span>Ämne</span>
          <select value={topic} onChange={(e) => setTopic(e.target.value as Topic)}>
            {TOPICS.map((t) => (
              <option key={t} value={t}>
                {TOPIC_LABEL[t]}
                {FOCUS_TOPICS.includes(t) ? ' (fokus)' : ''}
              </option>
            ))}
          </select>
        </label>
        <div className="grid">
          <label className="field">
            <span>Antal</span>
            <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {[3, 5, 8, 12].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Svårighet</span>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value ? Number(e.target.value) : '')}>
              <option value="">Anpassad ({s.topics[topic]?.difficulty ?? 2})</option>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Typ</span>
            <select value={type} onChange={(e) => setType(e.target.value as typeof type)}>
              <option value="mix">Blandat</option>
              <option value="knowledge">Förståelse</option>
              <option value="code">Kod</option>
            </select>
          </label>
        </div>
        <button
          className="btn primary"
          onClick={() => {
            setSet(pickExercises(getState(), topic, count, { known: [...knownTopics(getState()), ...COURSE_TOPICS.slice(0, COURSE_TOPICS.indexOf(topic) + 1)], difficulty: difficulty || undefined, practical: type === 'mix' ? undefined : type === 'code' }));
            setI(0);
            setScores([]);
          }}
        >
          Starta träning
        </button>
      </div>

      <div className="card">
        <h2>Dina ämnen</h2>
        <ul className="list">
          {TOPICS.map((t) => {
            const st = topicStats(t, s);
            const lvl = currentLevel(t, s);
            return (
              <li key={t}>
                <button className="list-link link" style={{ width: '100%', textDecoration: 'none', color: 'inherit' }} onClick={() => setTopic(t)}>
                  <span style={{ textAlign: 'left' }}>
                    {TOPIC_LABEL[t]} {FOCUS_TOPICS.includes(t) && <span className="pill warn">Fokus</span>}
                    <span className="small muted" style={{ display: 'block' }}>
                      {st.attempts ? `${st.correct} rätt av ${st.attempts} · ${st.hints} tips · ${st.solutions} visade lösningar` : 'Inte tränat än'}
                    </span>
                  </span>
                  <span className={`pill ${lvl >= 4 ? 'good' : lvl <= 1 ? 'bad' : ''}`}>
                    {lvl} · {LEVEL_NAMES[lvl]}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="fine">Nivå 4–5 kräver självständigt lösta koduppgifter. Flervalsfrågor kan som mest ge nivå 3.</p>
      </div>
    </div>
  );
}
