// Kursöversikt (fortsätt-kort och rader per del). Lätt komponent utan editor, används på Hem och i Kursen.
import { COURSE, STEP_LABEL, type StepKind } from '../content/course';
import { Icon, type IconName } from './Icon';
import { useAppState } from '../lib/store';
import { href } from '../lib/router';
import { nextStep, partProgress, stepDone, stepPosition } from '../learning/course';

const pad = (n: number) => String(n).padStart(2, '0');

export const STEP_ICON: Record<StepKind, IconName> = { learn: 'kurs', exercise: 'fraga', mission: 'studio', repeat: 'repetera', exam: 'prov', project: 'projekt', unreal: 'profil' };

export function ContinueCard() {
  const s = useAppState();
  const nx = nextStep(s);
  if (!nx) return <div className="banner good">Hela kursen är klar! Fortsätt öva med repetition och i Studion.</div>;
  const started = Object.keys(s.lessonsDone).length > 0;
  const pos = stepPosition(nx.part, nx.index);
  return (
    <a className="big-cta" href={href(`/steg/${nx.step.id}`)}>
      <div className="card continue">
        <span className="lbl-head">
          {started ? 'Fortsätt' : 'Börja här'} · Del {nx.part.number}, steg {pos.n} av {pos.of}
        </span>
        <h2 style={{ margin: '0 0 4px' }}>
          {nx.step.title}
        </h2>
        <p className="with-icon small" style={{ margin: 0 }}>
          <Icon name={STEP_ICON[nx.step.kind]} size={16} /> {STEP_LABEL[nx.step.kind]} · {nx.part.title}
        </p>
        <span className="segments" aria-hidden>
          {nx.part.steps.map((st) => (
            <i key={st.id} className={st.id === nx.step.id ? 'now' : stepDone(s, st) ? 'done' : ''} />
          ))}
        </span>
        <span className="btn primary">
          {started ? 'Fortsätt ▶' : 'Starta ▶'}
        </span>
      </div>
    </a>
  );
}

/** Alla delar som rutor. Fyllningen visar hur långt man har kommit i varje del. */
export function CourseMap() {
  const s = useAppState();
  const nx = nextStep(s);
  return (
    <ol className="course-map">
      {COURSE.map((p) => {
        const pr = partProgress(s, p);
        const done = pr.done === pr.total;
        const state = done ? 'klar' : nx?.part.id === p.id ? 'här är du' : `${pr.done} av ${pr.total} steg`;
        return (
          <li key={p.id}>
            <a href={href(`/kurs/${p.id}`)} title={p.title} aria-label={`Del ${p.number}: ${p.title}, ${state}`} className={done ? 'done' : nx?.part.id === p.id ? 'now' : ''}>
              <i style={{ height: `${(pr.done / pr.total) * 100}%` }} />
              <span>{p.number}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

export function PartRows({ compact = false }: { compact?: boolean }) {
  const s = useAppState();
  const nx = nextStep(s);
  return (
    <ul className={`part-rows${compact ? ' compact' : ''}`}>
      {COURSE.map((p) => {
        const pr = partProgress(s, p);
        const exam = [...p.steps].reverse().find((st) => st.kind === 'exam')!;
        const current = nx?.part.id === p.id;
        return (
          <li key={p.id}>
            <a className={`part-row${current ? ' current' : ''}${pr.done === pr.total ? ' done' : ''}`} href={href(`/kurs/${p.id}`)}>
              <span className="part-no" aria-label={`Del ${p.number}`}>
                {pr.done === pr.total ? <Icon name="prov" size={18} /> : pad(p.number)}
              </span>
              <span className="part-main">
                <strong>{p.title}</strong>
                {!compact && <span className="small muted">{p.summary}</span>}
                <span className="bar good">
                  <span style={{ width: `${(pr.done / pr.total) * 100}%` }} />
                </span>
              </span>
              <span className="part-meta small">
                {pr.done}/{pr.total}
                {stepDone(s, exam) && <span className="pill good">Delprov ✓</span>}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

