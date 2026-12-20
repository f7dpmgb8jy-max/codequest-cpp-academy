import { LEVELS, MODULES, TOPIC_LABEL, findLesson, findModule, moduleOfExercise } from '../content';
import { KIND_LABEL } from '../content/types';
import { PROJECTS } from '../content/projects';
import { findGenerator } from '../content/generators';
import { useAppState } from '../lib/store';
import { href, navigate, useRoute } from '../lib/router';
import { completeLesson, LEVEL_NAMES } from '../learning/progress';
import { currentLevel, moduleProgress, nextLesson, resolveExercise } from '../learning/session';
import { newSeed } from '../lib/random';
import { Markdown } from '../components/Markdown';
import { ExerciseView } from '../components/exercises/ExerciseView';
import { RelatedNotes } from '../components/RelatedNotes';
import { mathModuleOfExercise } from '../content/math';

export function LearnPage() {
  const s = useAppState();
  const next = nextLesson(s);
  return (
    <div>
      <h1>Utbildning</h1>
      <p className="muted">Följ modulerna i ordning. Fokusmodulerna innehåller extra övningar för de områden du själv angav som svagast.</p>
      {LEVELS.map((lv) => {
        const mods = MODULES.filter((m) => m.level === lv.number);
        const proj = PROJECTS.filter((p) => p.level === lv.number);
        return (
          <section key={lv.number} className={`level${lv.available ? '' : ' locked'}`}>
            <h2>
              {lv.subtitle}: {lv.title}
            </h2>
            <p className="small muted">{lv.description}</p>
            {lv.available ? (
              <div className="card" style={{ padding: '4px 12px' }}>
                {mods.map((m) => {
                  const p = moduleProgress(m, s);
                  const current = next?.module.id === m.id;
                  return (
                    <a key={m.id} href={href(`/modul/${m.id}`)} className={`module-row${p.done ? ' done' : ''}${current ? ' current' : ''}`}>
                      <span className="num">{p.done ? '✓' : m.number}</span>
                      <span className="grow">
                        <strong>{m.title}</strong> {m.focus && <span className="pill warn">Fokus</span>}
                        <span className="small muted" style={{ display: 'block' }}>
                          {p.lessons}/{m.lessons.length} lektioner · {p.solved}/{m.exercises.length} övningar{p.exam ? ` · prov ${Math.round(p.exam.score * 100)} %` : ''}
                        </span>
                        <span className="bar" style={{ marginTop: 4 }}>
                          <span style={{ width: `${Math.round(p.pct * 100)}%` }} />
                        </span>
                      </span>
                    </a>
                  );
                })}
                {proj.map((p) => {
                  const ps = s.projects[p.id];
                  const n = ps ? Object.keys(ps.milestonesDone).length : 0;
                  return (
                    <a key={p.id} href={href(`/projekt/${p.id}`)} className={`module-row${ps?.completedAt ? ' done' : ''}`}>
                      <span className="num">⚑</span>
                      <span className="grow">
                        <strong>{p.title}</strong> <span className="pill">Projekt</span>
                        <span className="small muted" style={{ display: 'block' }}>
                          {n}/{p.milestones.length} delmål · rekommenderas när {p.prerequisites.map((t) => TOPIC_LABEL[t]).join(', ')} sitter
                        </span>
                      </span>
                    </a>
                  );
                })}
              </div>
            ) : (
              <p className="small">
                <span className="pill">Kommer senare</span>
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}

export function ModulePage({ id }: { id: string }) {
  const s = useAppState();
  const m = findModule(id);
  if (!m) return <p>Modulen finns inte.</p>;
  const p = moduleProgress(m, s);
  return (
    <div>
      <a className="back" href={href('/utbildning')}>
        ‹ Utbildning
      </a>
      <h1>
        Modul {m.number}: {m.title}
      </h1>
      <p className="muted">{m.summary}</p>
      <RelatedNotes moduleId={m.id} />
      <p className="small">
        Din nivå i {TOPIC_LABEL[m.topic]}: <span className="pill">{LEVEL_NAMES[currentLevel(m.topic, s)]}</span>
      </p>

      <div className="card">
        <h2>Lektioner</h2>
        <ul className="list">
          {m.lessons.map((l) => (
            <li key={l.id}>
              <a className="list-link" href={href(`/lektion/${l.id}`)}>
                <span>{l.title}</span>
                <span className="row">
                  <span className="muted small">{l.minutes} min</span>
                  {s.lessonsDone[l.id] && <span className="pill good">Klar</span>}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <h2>Övningar</h2>
        <ul className="list">
          {m.exercises.map((e) => {
            const st = s.exercises[e.id];
            return (
              <li key={e.id}>
                <a className="list-link" href={href(`/ovning/${e.id}`)}>
                  <span>
                    {e.title}
                    <span className="small muted" style={{ display: 'block' }}>
                      {KIND_LABEL[e.kind]} · nivå {e.difficulty}
                    </span>
                  </span>
                  {st?.solved ? <span className={`pill ${st.solutionViewed ? 'warn' : 'good'}`}>{st.solutionViewed ? 'Löst med lösning' : 'Löst'}</span> : st ? <span className="pill">Påbörjad</span> : null}
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      {(m.generators?.length ?? 0) > 0 && (
        <div className="card">
          <h2>Extra träning</h2>
          <p className="small muted">Genererade övningar med nya värden varje gång.</p>
          <div className="row">
            {m.generators!.map((g) => (
              <button key={g} className="btn small" onClick={() => navigate(`/ovning/${g}~${newSeed()}`)}>
                {findGenerator(g)?.label ?? g}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <h2>Modulprov</h2>
        <p className="small">{p.exam ? `Senaste resultat: ${Math.round(p.exam.score * 100)} % ${p.exam.passed ? '(godkänt)' : '(inte godkänt än)'}` : 'Testa om du kan modulens innehåll utan tips.'}</p>
        <a className="btn" href={href(`/prov?start=module&ref=${m.id}`)}>
          Starta modulprov
        </a>
      </div>
    </div>
  );
}

export function LessonPage({ id }: { id: string }) {
  const s = useAppState();
  const { query } = useRoute();
  const found = findLesson(id);
  if (!found) return <p>Lektionen finns inte.</p>;
  const { module: m, lesson } = found;
  const idx = m.lessons.findIndex((l) => l.id === id);
  const nextL = m.lessons[idx + 1];
  const done = Boolean(s.lessonsDone[id]);
  return (
    <div>
      <a className="back" href={href(query.get('pass') ? '/pass' : `/modul/${m.id}`)}>
        ‹ {query.get('pass') ? 'Dagens pass' : `Modul ${m.number}`}
      </a>
      <h1>{lesson.title}</h1>
      <p className="muted small">
        Modul {m.number} · cirka {lesson.minutes} min
      </p>
      <RelatedNotes moduleId={m.id} />
      <div className="md">
        <Markdown source={lesson.body} />
      </div>
      <div className="card">
        {!done ? (
          <button className="btn primary" onClick={() => completeLesson(id, lesson.title)}>
            Markera som klar (+20 XP)
          </button>
        ) : (
          <span className="pill good">Lektionen är klar</span>
        )}
        <div className="row" style={{ marginTop: 10 }}>
          {query.get('pass') ? (
            <a className="btn" href={href('/pass')}>
              Tillbaka till passet
            </a>
          ) : nextL ? (
            <a className="btn" href={href(`/lektion/${nextL.id}`)}>
              Nästa lektion: {nextL.title}
            </a>
          ) : (
            <a className="btn" href={href(`/ovning/${m.exercises[0]?.id}`)}>
              Till övningarna
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export function ExercisePage({ id }: { id: string }) {
  const ex = resolveExercise(id);
  if (!ex) return <p>Övningen finns inte.</p>;
  const m = moduleOfExercise.get(id);
  const mm = m ? undefined : mathModuleOfExercise(id);
  let nextId: string | undefined;
  if (m) {
    const i = m.exercises.findIndex((e) => e.id === id);
    nextId = m.exercises[i + 1]?.id;
  } else if (mm) {
    const i = mm.exercises.findIndex((e) => e.id === id);
    nextId = mm.exercises[i + 1]?.id;
  } else if (ex.generator) {
    nextId = `${ex.generator}~${newSeed()}`;
  }
  return (
    <div>
      <a className="back" href={href(m ? `/modul/${m.id}` : mm ? `/matte/${mm.id}` : ex.reviewTags ? '/granska' : ex.kind === 'visualize' ? '/visualisera' : '/traning')}>
        ‹ {m ? `Modul ${m.number}: ${m.title}` : mm ? `Spelmatematik ${mm.number}: ${mm.title}` : ex.reviewTags ? 'Granska kod' : ex.kind === 'visualize' ? 'Visualiseringar' : 'Träning'}
      </a>
      <ExerciseView key={id} ex={ex} context={m ? 'lesson' : 'practice'} />
      {nextId && (
        <a className="btn" href={href(`/ovning/${nextId}`)}>
          {ex.generator ? 'Ny variant →' : 'Nästa övning →'}
        </a>
      )}
    </div>
  );
}
