// Felsökning: riktiga trasiga program. Du kör, förklarar vad du tror är fel och rättar sedan koden.
import { useState } from 'react';
import { runCode, type RunResult } from '../compiler';
import { playGrade, playSound } from '../lib/sound';
import { GRADE_TEXT, gradeCode, type GradeResult } from '../compiler/grading';
import { HighlightedCode } from '../components/CodeBlock';
import { CodeWorkbench } from '../components/CodeWorkbench';
import { DiffView } from '../components/DiffView';
import { OutputView } from '../components/OutputView';
import { AnswerBox } from '../components/assist/AssessAnswer';
import { TOPIC_LABEL } from '../content';
import { DEBUG_CASES, DEBUG_KIND_LABEL, findDebugCase, type DebugCase, type DebugKind } from '../content/debugging';
import { debugStats, nextCase, openHelp } from '../learning/debugging';
import { href } from '../lib/router';
import { getState, update, useAppState, type DebugStat } from '../lib/store';

function change(id: string, f: (d: DebugStat) => void) {
  update((s) => {
    const d = (s.debug[id] ??= { tries: 0, solved: false, help: 0, explained: false, at: '' });
    f(d);
    d.at = new Date().toISOString();
  });
}

export function DebugPage({ id }: { id?: string }) {
  const s = useAppState();
  if (id) {
    const c = findDebugCase(id);
    return c ? <CaseView key={id} c={c} /> : <p>Uppgiften finns inte. <a href={href('/felsok')}>Till felsökningen</a></p>;
  }
  const stats = debugStats(s);
  const next = nextCase(s);
  return (
    <div>
      <h1>Felsökning</h1>
      <p className="muted">Trasiga program med riktiga kompilatormeddelanden. Kör, gissa vad som är fel och rätta. Ju fler du löser själv, desto senare öppnas hjälpen.</p>
      {next && (
        <a className="btn primary" href={href(`/felsok/${next.id}`)}>
          {Object.keys(s.debug).length ? 'Fortsätt' : 'Börja'}: {next.title}
        </a>
      )}
      {(Object.keys(DEBUG_KIND_LABEL) as DebugKind[]).map((k) => (
        <section key={k}>
          <div className="spread">
            <h2>{DEBUG_KIND_LABEL[k]}</h2>
            <span className="small muted">
              {stats[k].solved} av {stats[k].total} lösta, {stats[k].own} på egen hand
            </span>
          </div>
          <ul className="list card">
            {DEBUG_CASES.filter((c) => c.kind === k).map((c) => {
              const d = s.debug[c.id];
              return (
                <li key={c.id}>
                  <a className="list-link" href={href(`/felsok/${c.id}`)}>
                    <span>
                      {c.title}
                      <span className="muted small">
                        {' '}
                        · {TOPIC_LABEL[c.topic]}
                        {c.advanced ? ' · avancerad' : ''}
                      </span>
                    </span>
                    <span className={d?.solved ? 'pill good' : 'muted'}>{d?.solved ? (d.help <= 2 ? 'Själv' : 'Löst') : d?.tries ? `${d.tries} försök` : '›'}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function CaseView({ c }: { c: DebugCase }) {
  const s = useAppState();
  const [run, setRun] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [code, setCode] = useState(c.code);
  const [stdin, setStdin] = useState(c.stdin ?? '');
  const [g, setG] = useState<GradeResult | null>(null);
  const [tries, setTries] = useState(0);
  const [show, setShow] = useState(false);
  // Hjälpen styrs av hur det gick före den här uppgiften, annars skulle den stängas mitt i.
  const [own] = useState(() => debugStats(getState())[c.kind].own);
  const max = openHelp(own, tries);
  const next = nextCase(s, c.id);
  const solved = g?.status === 'passed';
  const useHelp = (n: number) => {
    if (n > 1 && !solved) change(c.id, (d) => void (d.help = Math.max(d.help, n)));
  };
  return (
    <div>
      <a className="back" href={href('/felsok')}>
        ‹ Felsökning
      </a>
      <h1>{c.title}</h1>
      <p>
        <strong>Programmet ska:</strong> {c.task}
      </p>
      {step < 2 && <HighlightedCode code={c.code} lineNumbers />}
      {step < 2 && c.stdin && <pre className="output-sample">Inmatning: {c.stdin}</pre>}
      {!c.message && step < 2 && <pre className="output-sample">Rätt output:{'\n'}{c.expected}</pre>}

      {step < 2 && (
        <div className="card">
          <h2>1. Kör och läs</h2>
          <button
            className="btn primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setRun(await runCode({ code: c.code, stdin: c.stdin ?? '' }));
              setBusy(false);
              setStep(Math.max(step, 1));
            }}
          >
            {busy ? 'Kör…' : run ? 'Kör igen' : 'Kör det trasiga programmet'}
          </button>
          {run && <OutputView result={run} plain />}
        </div>
      )}
      {step === 1 && (
        <div className="card">
          <h2>2. Vad tror du är fel?</h2>
          <AnswerBox rubric={c.rubric} label="Förklara med egna ord, och var i koden." onAssessed={(a) => change(c.id, (d) => void (d.explained = d.explained || a.verdict === 'ratt'))} />
          <h3>Vilken är orsaken?</h3>
          {c.causes.map((x, i) => (
            <button key={x} className={`option${pick === i ? (i === c.correct ? ' correct' : ' wrong') : ''}`} onClick={() => {
                playSound(i === c.correct ? 'ratt' : 'fel');
                setPick(i);
              }}>
              <span className="mark" />
              {x}
            </button>
          ))}
          {pick !== null && pick !== c.correct && <p className="small">Inte den. Jämför med meddelandet och raden ovanför det.</p>}
          <button className={`btn${pick === c.correct ? ' primary' : ''}`} onClick={() => setStep(2)}>
            {pick === c.correct ? 'Rätt. Nu ska koden lagas' : 'Hoppa till att laga koden'}
          </button>
        </div>
      )}
      {step === 2 && (
        <>
          <h2>3. Laga koden</h2>
          {max < 5 && !solved && <p className="fine">Du har löst flera av den här sorten själv, så mer hjälp öppnas först när du har försökt.</p>}
          <CodeWorkbench
            code={code}
            onChange={setCode}
            starter={c.code}
            stdin={stdin}
            onStdinChange={setStdin}
            countErrors={false}
            help={{ max, onUse: useHelp }}
            externalResult={null}
            actions={
              <button
                className="btn primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const r = await gradeCode(code, [{ name: 'Rätt output', stdin: c.stdin, expected: c.expected, mode: 'exact' }]);
                  setG(r);
                  setBusy(false);
                  playGrade(r.status);
                  if (r.status === 'service') return;
                  setTries(tries + 1);
                  change(c.id, (d) => {
                    if (!d.solved) d.tries++;
                    if (r.status === 'passed') d.solved = true;
                  });
                }}
              >
                {busy ? 'Rättar…' : 'Rätta'}
              </button>
            }
          />
          {g && (
            <div className={`feedback ${solved ? 'good' : 'bad'}`} role="status">
              <div className="title">{GRADE_TEXT[g.status]}</div>
              {solved ? (
                <>
                  <p>{c.rubric.model}</p>
                  <p>
                    <strong>Ta med dig:</strong> {c.lesson}
                  </p>
                  <div className="row">
                    {next && (
                      <a className="btn primary" href={href(`/felsok/${next.id}`)}>
                        Nästa: {next.title}
                      </a>
                    )}
                    <a className="btn" href={href(`/traning?topics=${c.topic}`)}>
                      Träna {TOPIC_LABEL[c.topic].toLowerCase()}
                    </a>
                  </div>
                </>
              ) : g.status === 'wrong' ? (
                <DiffView before={g.outcomes[0].actual.trimEnd()} after={c.expected} names={['ditt programs output', 'rätt output']} />
              ) : (
                g.firstRun && <OutputView result={g.firstRun} plain />
              )}
            </div>
          )}
          {!solved &&
            (show ? (
              <>
                <h3>Lösningen</h3>
                <p>{c.rubric.model}</p>
                <DiffView before={c.code} after={c.solution} />
              </>
            ) : (
              <button
                className="link small"
                disabled={max < 5}
                onClick={() => {
                  setShow(true);
                  useHelp(5);
                }}
              >
                Visa lösningen
              </button>
            ))}
        </>
      )}
    </div>
  );
}
