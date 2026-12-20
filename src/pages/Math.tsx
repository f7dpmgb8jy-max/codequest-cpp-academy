// Spelmatematik: ett frivilligt spår med 14 moduler, enkel matte först.
import { Markdown } from '../components/Markdown';
import { VectorPlayground } from '../components/VectorPlayground';
import { findMathModule, MATH_MODULES } from '../content/math';
import { KIND_LABEL } from '../content/types';
import { href } from '../lib/router';
import { update, useAppState } from '../lib/store';

export function MathPage({ id }: { id?: string }) {
  const s = useAppState();
  const solved = (ids: string[]) => ids.filter((x) => s.exercises[x]?.solved && !s.exercises[x]?.solutionViewed).length;
  const m = id ? findMathModule(id) : undefined;

  if (m) {
    const i = MATH_MODULES.indexOf(m);
    const next = MATH_MODULES[i + 1];
    return (
      <div>
        <a className="back" href={href('/matte')}>
          ‹ Spelmatematik
        </a>
        <h1>
          {m.number}. {m.title}
        </h1>
        <p className="muted small">{m.summary}</p>
        {m.lessons.map((l) => (
          <div className="card md" key={l.id}>
            <h2 style={{ marginTop: 0 }}>{l.title}</h2>
            <Markdown source={l.body} />
            {!s.lessonsDone[l.id] ? (
              <button className="btn" onClick={() => update((d) => void (d.lessonsDone[l.id] = new Date().toISOString()))}>
                Markera som läst
              </button>
            ) : (
              <span className="pill good">Läst</span>
            )}
          </div>
        ))}
        {m.playground && <VectorPlayground mode={m.playground} />}
        <h2>Uppgifter</h2>
        <ul className="list card">
          {m.exercises.map((e) => {
            const ok = s.exercises[e.id]?.solved && !s.exercises[e.id]?.solutionViewed;
            return (
              <li key={e.id}>
                <a className="list-link" href={href(`/ovning/${e.id}`)}>
                  <span>
                    {e.title}
                    <span className="muted small"> · {KIND_LABEL[e.kind]}</span>
                  </span>
                  <span className={ok ? 'pill good' : 'muted'}>{ok ? 'Klar' : '›'}</span>
                </a>
              </li>
            );
          })}
        </ul>
        {next && (
          <a className="btn" href={href(`/matte/${next.id}`)}>
            Nästa: {next.title} ›
          </a>
        )}
      </div>
    );
  }

  return (
    <div>
      <h1>Spelmatematik</h1>
      <p className="muted small">
        Ett frivilligt spår vid sidan av kursen: den matte som spel använder, från vanlig räkning till vektorer, vinklar och Unreals mattefunktioner. Börja uppifrån – varje modul
        bygger på de föregående. Varje modul har teori, förståelsefrågor, räkneuppgifter och oftast en C++-uppgift. Decimaler kan skrivas med punkt eller komma.
      </p>
      <ul className="list card">
        {MATH_MODULES.map((mod) => {
          const ids = mod.exercises.map((e) => e.id);
          const n = solved(ids);
          return (
            <li key={mod.id}>
              <a className="list-link" href={href(`/matte/${mod.id}`)}>
                <span>
                  {mod.number}. {mod.title}
                </span>
                <span className={n === ids.length ? 'pill good' : 'muted small'}>
                  {n} / {ids.length}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
