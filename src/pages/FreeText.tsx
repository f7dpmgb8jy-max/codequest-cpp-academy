import { AnswerBox } from '../components/assist/AssessAnswer';
import { TOPIC_LABEL } from '../content';
import { FREE_QUESTIONS, findFreeQuestion } from '../content/freeText';
import { lessonFor } from '../intel/retrieve';
import { href } from '../lib/router';

export function FreeTextPage({ id }: { id?: string }) {
  const q = id ? findFreeQuestion(id) : undefined;
  if (q) {
    const i = FREE_QUESTIONS.indexOf(q);
    const next = FREE_QUESTIONS[(i + 1) % FREE_QUESTIONS.length];
    const l = lessonFor(q.topic);
    return (
      <div>
        <a className="back" href={href('/forklara')}>
          ‹ Förklara med egna ord
        </a>
        <h1>{q.question}</h1>
        <AnswerBox key={q.id} rubric={q.rubric} label="Skriv som om du förklarar för en kompis." minRows={5} />
        <div className="row" style={{ marginTop: 16 }}>
          <a className="btn" href={href(`/forklara/${next.id}`)}>
            Nästa fråga
          </a>
          {l && <a href={href(l.href)}>Läs om det i lektionen</a>}
        </div>
      </div>
    );
  }
  return (
    <div>
      <h1>Förklara med egna ord</h1>
      <p className="muted">Kan du förklara det så har du förstått det. Fasta regler letar efter nyckelidéer och vanliga missförstånd i svaret.</p>
      <ul className="list card">
        {FREE_QUESTIONS.map((x) => (
          <li key={x.id}>
            <a className="list-link" href={href(`/forklara/${x.id}`)}>
              <span>
                {x.question}
                <span className="muted small"> · {TOPIC_LABEL[x.topic]}</span>
              </span>
              <span className="muted">›</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
