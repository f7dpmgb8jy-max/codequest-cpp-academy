// Kursöversikt (fortsätt-kort och rader per del). Lätt komponent utan editor, används på Hem och i Kursen.
import { COURSE, STEP_LABEL, type StepKind } from '../content/course';
import { useAppState } from '../lib/store';
import { href } from '../lib/router';
import { nextStep, partProgress, stepDone, stepPosition } from '../learning/course';

const pad = (n: number) => String(n).padStart(2, '0');

export const STEP_ICON: Record<StepKind, string> = { learn: '▤', exercise: '?', mission: '{}', repeat: '↻', exam: '✓', project: '⚑', unreal: '◆' };

export function ContinueCard() {
  const s = useAppState();
  const nx = nextStep(s);
  if (!nx) return <div className="banner good">Hela kursen är klar! Fortsätt öva med repetition och i Kodverkstaden.</div>;
  const started = Object.keys(s.lessonsDone).length > 0;
  const pos = stepPosition(nx.part, nx.index);
  return (
    <a className="big-cta" href={href(`/steg/${nx.step.id}`)}>
      <div className="card">
        <span className="lbl-head">
          {started ? 'Fortsätt' : 'Börja här'} · Del {nx.part.number}, steg {pos.n} av {pos.of}
        </span>
        <h2 style={{ margin: '0 0 4px' }}>
          <span className="muted">{STEP_ICON[nx.step.kind]}</span> {nx.step.title}
        </h2>
        <p className="muted small" style={{ margin: 0 }}>
          {STEP_LABEL[nx.step.kind]} · {nx.part.title}
        </p>
        <span className="btn primary" style={{ marginTop: 10 }}>
          {started ? 'Fortsätt ▶' : 'Starta ▶'}
        </span>
      </div>
    </a>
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
              <span className="part-no">DEL {pad(p.number)}</span>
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

