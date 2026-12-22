// Bygg från en beskrivning. Överst byggaren (Claude eller appens regler), under den de färdiga
// mallarna. All kod får sin status av den riktiga kompilatorn.
import { useMemo, useRef, useState } from 'react';
import { runCode, type RunResult } from '../compiler';
import { compareOutput, GRADE_TEXT, gradeCode, type GradeResult } from '../compiler/grading';
import { Builder } from '../components/Builder';
import { CodeBlock, HighlightedCode } from '../components/CodeBlock';
import { CodeWorkbench } from '../components/CodeWorkbench';
import { DiffView } from '../components/DiffView';
import { OutputView } from '../components/OutputView';
import { ExplainPanel } from '../components/assist/ExplainPanel';
import { parse } from '../intel/ast';
import { usedConcepts } from '../intel/concepts';
import { clampParams, GEN_MODE, matchTemplates, STATUS_LABEL, TEMPLATES, type CodeStatus, type GenMode, type Match } from '../intel/generator';
import { candidates, MADE_LABEL, verifyExercise, type Made, type MadeKind } from '../intel/makeExercises';
import { masteryLevel, skillProfile } from '../learning/profile';
import { playGrade, playSound } from '../lib/sound';
import { newSeed, rng } from '../lib/random';
import { navigate } from '../lib/router';
import { useAppState, type ProjectTest } from '../lib/store';
import { addProject } from '../studio/project';

const EXAMPLES = ['En nedräkning från 10 till 0', 'En strid där fienden har 60 hp', 'En butik med svärd och drycker', 'En ryggsäck med föremål', 'Räkna ut medelvärdet av poäng'];

interface Check {
  status: CodeStatus;
  passed: number;
  total: number;
  run: RunResult | null;
}

async function verify(code: string, tests: ProjectTest[], signal: AbortSignal): Promise<Check> {
  let passed = 0;
  let status: CodeStatus = 'ej-testad';
  let run: RunResult | null = null;
  for (const t of tests) {
    run = await runCode({ code, stdin: t.stdin }, signal);
    if (run.phase === 'service') return { status, passed, total: tests.length, run };
    if (run.phase === 'compile') return { status: 'felaktig', passed, total: tests.length, run };
    if (!compareOutput({ ...t, mode: 'exact' }, run.stdout).passed || run.killed) return { status: 'felaktig', passed, total: tests.length, run };
    passed++;
    status = passed === tests.length ? 'godkand' : 'exempel';
  }
  return { status, passed, total: tests.length, run };
}

export function CreatePage() {
  return (
    <div>
      <h1>Bygg något</h1>
      <Builder />
      <details className="more">
        <summary>Färdiga mallar: jämför nivåer och gör övningar</summary>
        <TemplatePage />
      </details>
    </div>
  );
}

function TemplatePage() {
  const s = useAppState();
  const [text, setText] = useState('');
  const [asked, setAsked] = useState<string | null>(null);
  const [match, setMatch] = useState<Match | null>(null);
  const [mode, setMode] = useState<GenMode | 'D'>('A');
  const matches = useMemo(() => (asked ? matchTemplates(asked) : []), [asked]);
  function create(q: string) {
    setText(q);
    setAsked(q);
    setMatch(matchTemplates(q)[0] ?? null);
  }
  const code = match && mode !== 'D' ? match.template.code[mode](match.params) : '';
  const prof = useMemo(() => skillProfile(s), [s]);
  return (
    <div>
      <p className="muted small">
        {TEMPLATES.length} granskade program med testfall. Appen väljer ett efter orden du skriver och fyller i dina tal.
      </p>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) create(text);
        }}
      >
        <label className="field">
          <span>Vad ska programmet göra?</span>
          <textarea rows={2} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder={EXAMPLES[1]} style={{ fontFamily: 'var(--font)' }} />
        </label>
        <button className="btn primary" disabled={!text.trim()}>
          Skapa
        </button>
        <div className="chips" style={{ marginTop: 10 }}>
          {EXAMPLES.map((x) => (
            <button type="button" key={x} className="chip" onClick={() => create(x)}>
              {x}
            </button>
          ))}
        </div>
      </form>
      {asked && !match && (
        <div className="card">
          <h2>Ingen mall passar</h2>
          <p>Appen har ingen mall för den beskrivningen och hittar inte på kod. Du kan välja något av det här, eller göra en färdig text till Claude Code i Studion.</p>
          <TemplateList onPick={(m) => setMatch(m)} />
          <button className="btn" onClick={() => navigate(`/kod/${addProject({ name: asked.slice(0, 40), code: '#include <iostream>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}\n', plan: `Mål: ${asked}\n` })}`)}>
            Börja själv i Studion
          </button>
        </div>
      )}
      {match && (
        <>
          <div className="card">
            <h2>{match.template.title}</h2>
            <p>{match.template.idea}</p>
            {match.because.length > 0 && <p className="fine">Vald på grund av: {match.because.join(', ')}.</p>}
            {matches.length > 1 && (
              <div className="row small">
                Eller:
                {matches.filter((m) => m.template !== match.template).slice(0, 3).map((m) => (
                  <button key={m.template.id} className="link" onClick={() => setMatch(m)}>
                    {m.template.title}
                  </button>
                ))}
              </div>
            )}
            {match.template.params.length > 0 && (
              <div className="grid">
                {match.template.params.map((p) => (
                  <ParamField key={match.template.id + p.key} label={`${p.label} (${p.min}–${p.max})`} value={match.params[p.key]} onCommit={(v) => setMatch({ ...match, params: clampParams(match.template, { ...match.params, [p.key]: v }) })} />
                ))}
              </div>
            )}
            <div className="steps-row" role="group" aria-label="Nivå">
              {(Object.keys(GEN_MODE) as GenMode[]).map((m) => (
                <button key={m} className={`btn small${mode === m ? ' active' : ''}`} aria-pressed={mode === m} onClick={() => setMode(m)}>
                  {GEN_MODE[m].label}
                </button>
              ))}
              <button className={`btn small${mode === 'D' ? ' active' : ''}`} aria-pressed={mode === 'D'} onClick={() => setMode('D')}>
                Jämför alla
              </button>
            </div>
          </div>
          {mode === 'D' ? <Compare m={match} /> : <Result key={code} m={match} mode={mode} code={code} level={(t) => masteryLevel(prof[t as keyof typeof prof])} />}
        </>
      )}
      {!asked && (
        <>
          <h2>Allt den kan skapa</h2>
          <TemplateList onPick={(m) => { setAsked(m.template.title); setMatch(m); }} />
        </>
      )}
    </div>
  );
}

/** Talet används först när man lämnar fältet, annars hoppar värdet medan man skriver. */
function ParamField({ label, value, onCommit }: { label: string; value: number; onCommit: (v: number) => void }) {
  const [v, setV] = useState<string | null>(null);
  const commit = () => {
    if (v !== null && v.trim()) onCommit(Number(v));
    setV(null);
  };
  return (
    <label className="field">
      <span>{label}</span>
      <input type="number" inputMode="numeric" value={v ?? value} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && commit()} />
    </label>
  );
}

function TemplateList({ onPick }: { onPick: (m: Match) => void }) {
  return (
    <div className="chips">
      {TEMPLATES.map((t) => (
        <button key={t.id} className="chip" onClick={() => onPick({ template: t, params: clampParams(t, {}), because: [] })}>
          {t.title}
        </button>
      ))}
    </div>
  );
}

function Result({ m, mode, code, level }: { m: Match; mode: GenMode; code: string; level: (topic: string) => number }) {
  const tests = useMemo(() => m.template.tests(m.params), [m]);
  const [check, setCheck] = useState<Check | null>(null);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<'' | 'forklara' | 'ovning'>('');
  const stop = useRef<AbortController | null>(null);
  const status = STATUS_LABEL[check?.status ?? 'ej-testad'];
  const fresh = [...new Map(usedConcepts(parse(code)).filter((c) => level(c.topic) === 0).map((c) => [c.id, c.label])).values()];
  const pro = m.template.pros[mode];
  return (
    <div className="card">
      <div className="spread">
        <strong>{GEN_MODE[mode].label}</strong>
        <span className={`pill ${status.tone}`}>{status.label}</span>
      </div>
      <p className="small">
        {GEN_MODE[mode].text} {fresh.length > 0 && `Nytt för dig här: ${fresh.join(', ')}.`}
      </p>
      <CodeBlock code={code} runnable={false} />
      <p className="small">
        <strong>Bra:</strong> {pro.bra} <strong>Mindre bra:</strong> {pro.mindre}
      </p>
      <div className="row">
        {busy ? (
          <button className="btn" onClick={() => stop.current?.abort()}>
            Stoppa
          </button>
        ) : (
          <button
            className="btn primary"
            onClick={async () => {
              setBusy(true);
              stop.current = new AbortController();
              setCheck(await verify(code, tests, stop.current.signal));
              setBusy(false);
            }}
          >
            Kompilera och testa
          </button>
        )}
        <button className="btn" onClick={() => navigate(`/kod/${addProject({ name: m.template.title, code, stdin: tests[0].stdin, tests })}`)}>
          Öppna i Studion
        </button>
      </div>
      {busy && <p className="small muted">Kör {tests.length} testfall med den riktiga kompilatorn…</p>}
      {check && !busy && (
        <div>
          <p className="small">
            {check.passed} av {check.total} testfall godkända.
          </p>
          {check.run && check.status !== 'godkand' && <OutputView result={check.run} />}
        </div>
      )}
      <div className="tabs" style={{ marginTop: 14 }}>
        <button className={`btn small${view === 'forklara' ? ' active' : ''}`} aria-expanded={view === 'forklara'} onClick={() => setView(view === 'forklara' ? '' : 'forklara')}>
          Förklara koden
        </button>
        <button className={`btn small${view === 'ovning' ? ' active' : ''}`} aria-expanded={view === 'ovning'} onClick={() => setView(view === 'ovning' ? '' : 'ovning')}>
          Gör en övning av den
        </button>
      </div>
      {view === 'forklara' && (
        <>
          <ExplainPanel code={code} />
          <h3>Förslag på ändringar</h3>
          <ul className="notes-list compact">
            {m.template.tweaks.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </>
      )}
      {view === 'ovning' && <MakeExercise code={code} tests={tests} />}
    </div>
  );
}

function Compare({ m }: { m: Match }) {
  const [diff, setDiff] = useState(false);
  const modes = Object.keys(GEN_MODE) as GenMode[];
  const code = Object.fromEntries(modes.map((k) => [k, m.template.code[k](m.params)])) as Record<GenMode, string>;
  return (
    <div>
      <div className="table-wrap md">
        <table>
          <thead>
            <tr>
              <th>Nivå</th>
              <th>Rader</th>
              <th>Bra</th>
              <th>Mindre bra</th>
            </tr>
          </thead>
          <tbody>
            {modes.map((k) => (
              <tr key={k}>
                <td>{GEN_MODE[k].label}</td>
                <td>{code[k].trim().split('\n').length}</td>
                <td>{m.template.pros[k].bra}</td>
                <td>{m.template.pros[k].mindre}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {modes.map((k) => (
        <div className="card" key={k}>
          <strong>{GEN_MODE[k].label}</strong>
          <CodeBlock code={code[k]} runnable={false} />
        </div>
      ))}
      <button className="btn" onClick={() => setDiff(!diff)} aria-expanded={diff}>
        Vad skiljer nivå 1 från nivå 2?
      </button>
      {diff && <DiffView before={code.A} after={code.B} names={[GEN_MODE.A.label, GEN_MODE.B.label]} />}
    </div>
  );
}

export function MakeExercise({ code, tests }: { code: string; tests: ProjectTest[] }) {
  const [state, setState] = useState<'' | 'letar' | 'inget' | 'tjanst'>('');
  const [made, setMade] = useState<{ m: Made; n: number } | null>(null);
  async function make(kind: MadeKind) {
    setState('letar');
    setMade(null);
    const v = await verifyExercise(candidates(code, kind, rng(newSeed())), tests, (c, stdin) => runCode({ code: c, stdin }));
    if (v.ok) setMade((o) => ({ m: v.made, n: (o?.n ?? 0) + 1 + Date.now() }));
    setState(v.ok ? '' : v.reason);
  }
  return (
    <div>
      <p className="small">Varje övning provkörs innan du får den, så att den går att lösa och felet verkligen märks. Resultatet påverkar inte din kunskapsnivå.</p>
      <div className="chips">
        {(Object.keys(MADE_LABEL) as MadeKind[]).map((k) => (
          <button key={k} className={`chip${made?.m.kind === k ? ' on' : ''}`} disabled={state === 'letar'} onClick={() => void make(k)}>
            {MADE_LABEL[k]}
          </button>
        ))}
      </div>
      {state === 'letar' && <p className="muted small">Gör en övning och provkör den…</p>}
      {state === 'inget' && <p className="small">Det gick inte att göra en säker övning av den sorten av just den här koden. Prova en annan.</p>}
      {state === 'tjanst' && <p className="small">Kompilatorn svarar inte just nu, så övningen kunde inte kontrolleras. Därför visas den inte.</p>}
      {made && <MadeExercise key={made.n} m={made.m} tests={tests} />}
    </div>
  );
}

function MadeExercise({ m, tests }: { m: Made; tests: ProjectTest[] }) {
  const [code, setCode] = useState(m.code);
  const [stdin, setStdin] = useState(tests[0].stdin);
  const [answer, setAnswer] = useState('');
  const [guess, setGuess] = useState<boolean | null>(null);
  const [g, setG] = useState<GradeResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  if (m.kind === 'output')
    return (
      <div>
        <p>{m.task}</p>
        <HighlightedCode code={m.code} lineNumbers />
        {tests[0].stdin && <pre className="output-sample">Inmatning: {tests[0].stdin}</pre>}
        <label className="field">
          <span>Programmets output</span>
          <textarea rows={5} value={answer} onChange={(e) => setAnswer(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
        </label>
        <button className="btn primary" disabled={!answer.trim()} onClick={() => {
          const right = compareOutput({ ...tests[0], mode: 'exact' }, answer).passed;
          playSound(right ? 'ratt' : 'fel');
          setGuess(right);
        }}>
          Kontrollera
        </button>
        {guess !== null && (
          <div className={`feedback ${guess ? 'good' : 'bad'}`}>
            <div className="title">{guess ? 'Exakt rätt' : 'Inte riktigt'}</div>
            {!guess && <DiffView before={answer} after={tests[0].expected} names={['ditt svar', 'programmets output']} />}
          </div>
        )}
      </div>
    );
  return (
    <div>
      <p>{m.task}</p>
      {m.kind === 'skriv-om' && (
        <pre className="output-sample">
          {tests.map((t) => `${t.name}\nInmatning: ${t.stdin || '(ingen)'}\nOutput:\n${t.expected}`).join('\n\n')}
        </pre>
      )}
      <CodeWorkbench
        code={code}
        onChange={setCode}
        starter={m.code}
        stdin={stdin}
        onStdinChange={setStdin}
        actions={
          <button
            className="btn primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const r = await gradeCode(code, tests.map((t) => ({ ...t, mode: 'exact' as const })));
              setG(r);
              playGrade(r.status);
              setBusy(false);
            }}
          >
            {busy ? 'Rättar…' : 'Rätta'}
          </button>
        }
      />
      {g && (
        <div className={`feedback ${g.status === 'passed' ? 'good' : g.status === 'partial' ? 'partial' : 'bad'}`} role="status">
          <div className="title">{GRADE_TEXT[g.status]}</div>
          {g.status === 'passed' && m.why && <p className="small">{m.why}</p>}
          {g.outcomes.filter((o) => !o.passed).slice(0, 2).map((o) => (
            <p key={o.test.name} className="small">
              {o.test.name}: {o.detail}
            </p>
          ))}
        </div>
      )}
      <button className="link small" onClick={() => setShow(!show)}>
        {show ? 'Dölj lösningen' : 'Visa lösningen'}
      </button>
      {show && (
        <>
          {m.why && <p className="small">{m.why}</p>}
          <DiffView before={m.code} after={m.solution} />
        </>
      )}
    </div>
  );
}
