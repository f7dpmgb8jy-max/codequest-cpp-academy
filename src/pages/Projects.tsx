import { useState } from 'react';
import { TOPIC_LABEL } from '../content';
import { PROJECTS } from '../content/projects';
import type { Project, ProjectMilestone } from '../content/types';
import { update, useAppState, type ProjectState } from '../lib/store';
import { href } from '../lib/router';
import { addXp, LEVEL_NAMES } from '../learning/progress';
import { currentLevel } from '../learning/session';
import { playGrade } from '../lib/sound';
import { gradeCode, GRADE_TEXT, type GradeResult } from '../compiler/grading';
import { Markdown, Inline } from '../components/Markdown';
import { CodeWorkbench } from '../components/CodeWorkbench';
import { OutputView } from '../components/OutputView';

export function ProjectsPage({ id }: { id?: string }) {
  const s = useAppState();
  const p = id ? PROJECTS.find((x) => x.id === id) : undefined;
  if (p) return <ProjectDetail key={p.id} p={p} />;
  return (
    <div>
      <h1>Projekt</h1>
      <p className="muted">Större program som byggs i delmål. Varje delmål kontrolleras med testfall. Ingen färdig lösning finns – använd tips, referensen och Be Claude om hjälp.</p>
      {PROJECTS.map((pr) => {
        const st = s.projects[pr.id];
        const n = st ? Object.keys(st.milestonesDone).length : 0;
        return (
          <a key={pr.id} className="card" href={href(`/projekt/${pr.id}`)} style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}>
            <div className="spread">
              <strong>{pr.title}</strong>
              <span className={`pill ${st?.completedAt ? 'good' : ''}`}>
                {n}/{pr.milestones.length} delmål
              </span>
            </div>
            <p className="small muted">
              Nivå {pr.level} · {pr.summary}
            </p>
          </a>
        );
      })}
    </div>
  );
}

function emptyProject(p: Project): ProjectState {
  return { code: p.starter, milestonesDone: {}, plan: {} };
}

/** Projektvyn. I kursen skickas backHref och hideReadiness (kursen visar egen rekommendation). */
export function ProjectDetail({ p, backHref = '/projekt', hideReadiness = false }: { p: Project; backHref?: string; hideReadiness?: boolean }) {
  const s = useAppState();
  const st = s.projects[p.id] ?? emptyProject(p);
  const [code, setCode] = useState(st.code);
  const [stdin, setStdin] = useState(p.milestones[0]?.tests[0]?.stdin ?? '');
  const notReady = p.prerequisites.filter((t) => currentLevel(t, s) < 3);
  const patch = (fn: (ps: ProjectState) => void) =>
    update((d) => {
      const ps = (d.projects[p.id] ??= emptyProject(p));
      fn(ps);
    });

  return (
    <div>
      <a className="back" href={href(backHref)}>
        ‹ Tillbaka
      </a>
      <h1>{p.title}</h1>
      <p className="muted">{p.summary}</p>
      {!hideReadiness && notReady.length > 0 && (
        <div className="banner warn">
          Rekommenderas när du nått nivå 3 i: {notReady.map((t) => `${TOPIC_LABEL[t]} (nu ${LEVEL_NAMES[currentLevel(t, s)]})`).join(', ')}. Du kan ändå börja.
        </div>
      )}
      <details className="card" open={Object.keys(st.milestonesDone).length === 0}>
        <summary>
          <strong>Kravspecifikation</strong>
        </summary>
        <div className="md">
          <Markdown source={p.spec} runnable={false} />
        </div>
      </details>

      {p.planning && (
        <div className="card">
          <h2>Planering först</h2>
          <p className="small muted">Skriv din plan innan du kodar. Den sparas här och ingår i studierapporten.</p>
          {p.planning.map((q, i) => (
            <label key={i} className="field">
              <span>
                {i + 1}. {q}
              </span>
              <textarea rows={3} style={{ fontFamily: 'var(--font)' }} value={st.plan[i] ?? ''} onChange={(e) => patch((ps) => void (ps.plan[i] = e.target.value))} />
            </label>
          ))}
        </div>
      )}

      <div className="card">
        <h2>Delmål</h2>
        {p.milestones.map((ms, i) => (
          <Milestone key={ms.id} p={p} ms={ms} index={i} code={code} done={st.milestonesDone[ms.id]} />
        ))}
      </div>

      <h2>Din kod</h2>
      <CodeWorkbench
        code={code}
        onChange={(v) => {
          setCode(v);
          patch((ps) => void (ps.code = v));
        }}
        starter={p.starter}
        stdin={stdin}
        onStdinChange={setStdin}
        minHeight={320}
      />
    </div>
  );
}

function Milestone({ p, ms, index, code, done }: { p: Project; ms: ProjectMilestone; index: number; code: string; done?: string }) {
  const [g, setG] = useState<GradeResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [hints, setHints] = useState(0);
  async function check() {
    setBusy(true);
    const r = await gradeCode(code, ms.tests, ms.requires);
    setG(r);
    setBusy(false);
    playGrade(r.status);
    if (r.status === 'passed') {
      update((d) => {
        const ps = d.projects[p.id] ?? (d.projects[p.id] = { code, milestonesDone: {}, plan: {} });
        ps.milestonesDone[ms.id] ??= new Date().toISOString();
        if (!ps.completedAt && p.milestones.every((m) => ps.milestonesDone[m.id])) {
          ps.completedAt = new Date().toISOString();
          addXp(d, 250, `Projekt: ${p.title}`);
        }
      });
    }
  }
  return (
    <div style={{ borderTop: index ? '1px solid var(--line)' : undefined, padding: '10px 0' }}>
      <div className="spread">
        <strong>
          {index + 1}. {ms.title}
        </strong>
        {done && <span className="pill good">Klart</span>}
      </div>
      <p className="small">
        <Inline text={ms.spec} />
      </p>
      <div className="row">
        <button className="btn small primary" onClick={check} disabled={busy}>
          {busy ? 'Kontrollerar…' : 'Kontrollera delmålet'}
        </button>
        {hints < ms.hints.length && (
          <button className="btn small" onClick={() => setHints(hints + 1)}>
            Tips
          </button>
        )}
      </div>
      {ms.hints.slice(0, hints).map((h, i) => (
        <div className="hint" key={i}>
          <Inline text={h} />
        </div>
      ))}
      {g && (
        <div className={`feedback ${g.status === 'passed' ? 'good' : g.status === 'partial' ? 'partial' : 'bad'}`}>
          <div className="title">{GRADE_TEXT[g.status]}</div>
          {(g.status === 'compile' || g.status === 'service') && g.firstRun && <OutputView result={g.firstRun} />}
          {g.outcomes.filter((o) => !o.passed).map((o, i) => (
            <div key={i} className="small">
              {o.test.name}: {o.detail}
              <details>
                <summary>Inmatning och utskrift</summary>
                <pre className="output-sample">Inmatning: {o.test.stdin}</pre>
                <pre className="output-sample">{o.actual || '(ingen utskrift)'}</pre>
              </details>
            </div>
          ))}
          {g.requirements.filter((r) => !r.ok).map((r, i) => (
            <div key={i} className="small">
              Kodkrav saknas (enkel textkontroll): {r.req.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
