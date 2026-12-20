// Steg-för-steg-visualiseringar per begrepp. Programmen är förinspelade och verifierade
// mot g++ – appen tolkar inte godtycklig C++-kod.
import { TOPIC_LABEL } from '../content';
import { findVisualization, VISUALIZATIONS } from '../content/visualizations';
import { ExerciseView } from '../components/exercises/ExerciseView';
import { href } from '../lib/router';
import { useAppState } from '../lib/store';

export function VisualizePage({ id }: { id?: string }) {
  const s = useAppState();
  const viz = id ? findVisualization(`viz-${id}`) : undefined;
  if (id && viz) {
    const i = VISUALIZATIONS.indexOf(viz);
    const next = VISUALIZATIONS[i + 1];
    return (
      <div>
        <a className="back" href={href('/visualisera')}>
          ‹ Alla visualiseringar
        </a>
        <ExerciseView key={viz.id} ex={viz} context="practice" />
        {next && (
          <a className="btn" href={href(`/visualisera/${next.id.slice(4)}`)}>
            Nästa: {next.title} ›
          </a>
        )}
      </div>
    );
  }
  return (
    <div>
      <h1>Visualiseringar</h1>
      <p className="muted small">
        Stega fram och tillbaka genom korta program och se vilken rad som körs, variablernas värden, om villkoren är sanna och vad som skrivs ut. Programmen är förinspelade och
        kontrollerade mot en riktig kompilator – det här är inte en tolk för egen kod. Egen kod kör du i Kodverkstaden.
      </p>
      <ul className="list card">
        {VISUALIZATIONS.map((v) => (
          <li key={v.id}>
            <a className="list-link" href={href(`/visualisera/${v.id.slice(4)}`)}>
              <span>
                {v.title}
                <span className="muted small"> · {TOPIC_LABEL[v.topic]}</span>
              </span>
              <span className={s.exercises[v.id]?.solved ? 'pill good' : 'muted'}>{s.exercises[v.id]?.solved ? 'Klar' : '›'}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
