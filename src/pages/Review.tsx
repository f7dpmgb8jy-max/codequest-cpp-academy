// AI-utvecklarläget: öva på att läsa, granska och rätta kod som någon annan (t.ex. en AI) skrivit.
// Koden här är skriven för övningarna – appen anropar ingen AI.
import { ALL_EXERCISES, TOPIC_LABEL } from '../content';
import { REVIEW_EXERCISES, REVIEW_TAG_LABEL } from '../content/reviews';
import type { Exercise, ReviewTag } from '../content/types';
import { href } from '../lib/router';
import { useAppState } from '../lib/store';

function Row({ ex }: { ex: Exercise }) {
  const s = useAppState();
  const st = s.exercises[ex.id];
  return (
    <li>
      <a className="list-link" href={href(`/ovning/${ex.id}`)}>
        <span>
          {ex.title}
          <span className="muted small"> · {TOPIC_LABEL[ex.topic]}</span>
        </span>
        <span className={st?.solved && !st.solutionViewed ? 'pill good' : 'muted'}>{st?.solved && !st.solutionViewed ? 'Klar' : '›'}</span>
      </a>
    </li>
  );
}

export function ReviewPage() {
  const tags = Object.keys(REVIEW_TAG_LABEL) as ReviewTag[];
  const fromCourse = ALL_EXERCISES.filter((e) => (e.kind === 'review' || e.kind === 'fix') && !REVIEW_EXERCISES.includes(e));
  return (
    <div>
      <h1>Granska kod</h1>
      <p className="muted small">
        Som AI-assisterad spelutvecklare läser du mer kod än du skriver. Här övar du på att granska kod som om en AI hade skrivit den: hitta logikfel, oändliga loopar, fel
        jämförelser, scope-problem och funktioner som inte gör vad de lovar. Rätta sedan koden i editorn – den körs mot riktiga testfall. Koden är skriven för övningarna; appen
        anropar ingen AI.
      </p>
      <div className="card">
        <span className="lbl-head">Så granskar du</span>
        <ol className="small steps">
          <li>Läs vad koden påstås göra. Är beskrivningen tydlig, eller saknas något fall?</li>
          <li>Kör koden i huvudet med ett vanligt värde, ett gränsvärde (0, lika med) och ett ogiltigt värde.</li>
          <li>Leta efter: fel villkor, = mot ==, variabler som döljer andra, loopar som aldrig slutar, saknade gränser.</li>
          <li>Rätta, kör testfallen och jämför förväntad och faktisk utskrift.</li>
        </ol>
      </div>
      {tags.map((t) => {
        const list = REVIEW_EXERCISES.filter((e) => e.reviewTags?.includes(t));
        if (!list.length) return null;
        return (
          <section key={t}>
            <h2>{REVIEW_TAG_LABEL[t]}</h2>
            <ul className="list card">
              {list.map((e) => (
                <Row key={e.id} ex={e} />
              ))}
            </ul>
          </section>
        );
      })}
      <h2>Från kursen</h2>
      <p className="muted small">Granska- och rätta-uppgifter från kursens moduler.</p>
      <ul className="list card">
        {fromCourse.map((e) => (
          <Row key={e.id} ex={e} />
        ))}
      </ul>
    </div>
  );
}
