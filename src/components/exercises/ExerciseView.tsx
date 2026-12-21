// Visar och rättar alla övningstyper. Rättningen är regelbaserad: facit, riktiga körningar via
// kompilatortjänsten och enkla textkontroller. Fria textsvar bedöms av användaren själv.
import { useEffect, useMemo, useRef, useState } from 'react';
import { fillSlotCorrect, orderCorrect, plainQuotes } from '../../learning/answers';
import type { Exercise, FillExercise, McqExercise, OrderExercise, PredictExercise, ReviewExercise, TraceExercise, VisualizeExercise, ExplainExercise, WriteExercise, FixExercise } from '../../content/types';
import { KIND_LABEL, QUICK_KINDS } from '../../content/types';
import { TOPIC_LABEL } from '../../content';
import { recordAttempt, type AttemptInput } from '../../learning/progress';
import { claudePrompt } from '../../learning/session';
import { outputTips } from '../../learning/missionTips';
import { normalizeOutput, gradeCode, GRADE_TEXT, type GradeResult } from '../../compiler/grading';
import { runCode, wrapProgram, type RunResult } from '../../compiler';
import { update, useAppState } from '../../lib/store';
import { newSeed, rng } from '../../lib/random';
import { href } from '../../lib/router';
import { VISUALIZATIONS } from '../../content/visualizations';
import { classifyAnswer, classifyGrade, conceptLink, FEEDBACK_TEXT, helpLabel, similarExercise } from '../../learning/feedback';
import { Markdown, Inline } from '../Markdown';
import { HighlightedCode } from '../CodeBlock';
import { CodeWorkbench, recordCompileErrors } from '../CodeWorkbench';
import { AssessmentView } from '../assist/AssessAnswer';
import { EXPLAIN_RUBRICS } from '../../content/freeText';
import { assessByRules, type Assessment } from '../../intel/rubric';
import { OutputView } from '../OutputView';
import { OutputDiff } from '../OutputDiff';
import { draftKey, initialDraft } from '../../editor/drafts';
import { assembleOrder } from './orderUtil';
import type { BodyProps, KindProps, Result } from './bodyTypes';
import { BlitzBody, MatchBody, RecallBody, TaplineBody, TilesBody } from './QuickBodies';
import { playSound } from '../../lib/sound';

interface Props {
  ex: Exercise;
  context: AttemptInput['context'];
  /** Provläge: inga tips, ingen lösning, en inlämning. */
  exam?: boolean;
  onDone?: (score: number) => void;
  /** Rätt i rad i passet före den här uppgiften. Gör rätt-ljudet ljusare. */
  combo?: number;
}

const GENERIC_HINTS: Record<Exercise['kind'], string[]> = {
  mcq: ['Läs koden rad för rad och skriv upp variablernas värden.', 'Uteslut alternativ som säkert är fel.', 'Tänk på gränsfallen: lika med, 0, tom inmatning.', 'Läs lektionen för ämnet igen.'],
  predict: ['Gå igenom programmet rad för rad, som datorn gör.', 'Skriv upp varje variabel och ändra värdet när en rad ändrar det.', 'Glöm inte endl (ny rad) och mellanslag i texten.', 'Vid loopar: skriv en rad per varv med variablernas värden.'],
  fill: ['Vad ska raden göra? Säg det med ord först.', 'Titta på resten av koden – vilka namn och typer används?', 'Kontrollera parenteser och semikolon.', 'Läs lektionen för ämnet igen.'],
  order: ['Vad måste finnas först? (include, main, variabler)', 'En variabel måste skapas innan den används.', 'Klammerparenteser: varje { behöver en } längre ned.', 'Placera loopens innehåll mellan dess { och }.'],
  write: ['Dela upp uppgiften: inmatning, beräkning, utskrift.', 'Skriv en liten del i taget och kör ofta.', 'Jämför din utskrift tecken för tecken med testfallen.', 'Testa gränsfallen (0, lika med, största värdet).'],
  fix: ['Kör koden och läs det första felmeddelandet.', 'Följ värdena rad för rad med ett testfall.', 'Lägg in en debug-utskrift: cout << "x=" << x << endl;', 'Titta särskilt på villkor, < och <=, och = mot ==.'],
  trace: ['En rad ändrar bara variabeln till vänster om =.', 'Använd värdena som gäller just på den raden.', 'Skriv upp alla variabler efter varje rad.', 'Var noga med heltalsdivision.'],
  visualize: ['Titta på villkoret före varje varv.', 'Vilka variabler ändras inuti loopen?', 'När blir villkoret falskt?', 'Följ utskriften steg för steg.'],
  explain: ['Beskriv vad koden gör, inte hur varje tecken ser ut.', 'Vilket problem löser koden?', 'Vilka gränsfall finns?', 'Jämför med lektionens förklaring.'],
  match: ['Börja med det par du är säkrast på.', 'Läs varje rad högt med egna ord innan du väljer.', 'Uteslut det som redan är upptaget.', 'Läs lektionen för ämnet igen.'],
  tiles: ['Säg med ord vad raden ska göra.', 'Alla brickor ska inte användas. Några är fel med flit.', 'Titta på raderna före och efter: vilka namn och typer används?', 'Börja med det första ordet på raden och slutet, och fyll i mitten.'],
  tapline: ['Läs vad programmet ska göra och jämför med varje rad.', 'Följ variablernas värden rad för rad.', 'Titta särskilt på startvärden, villkor och raden som ändrar något i loopen.', 'Pröva gränsvärdet: vad händer precis när villkoret blir falskt?'],
  blitz: ['Ta det lugnt. Det finns ingen klocka.', 'Räkna ut vänster sida och höger sida var för sig.', 'Titta efter ord som "alltid", "måste" och "exakt".', 'Tänk på gränsfallet: gäller det även när värdena är lika?'],
  recall: ['Säg vad varje rad gör innan du döljer koden.', 'Skriv strukturen först: villkor och klamrar. Fyll sedan i.', 'Kontrollera semikolon och klamrar.', 'Du får titta igen en gång utan att det räknas emot dig.'],
  review: ['Kör koden i huvudet med ett vanligt värde och ett gränsvärde.', 'Stämmer påståendet om koden med vad den faktiskt gör?', 'Leta efter: fel villkor, saknade kontroller, onödig kod.', 'Fundera på vad som händer när en lista är tom eller ett värde är 0.'],
};

export function ExerciseView({ ex, context, exam = false, onDone, combo = 0 }: Props) {
  const s = useAppState();
  const [hints, setHints] = useState(0);
  const [solutionViewed, setSolutionViewed] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [round, setRound] = useState(0);
  const [lastCode, setLastCode] = useState<string | undefined>();
  const [lastError, setLastError] = useState<string | undefined>();
  const [copied, setCopied] = useState(false);
  const [similar, setSimilar] = useState<string | null>(null);
  const status = s.exercises[ex.id];
  const concept = conceptLink(ex.topic);
  const vizFor = VISUALIZATIONS.find((v) => v.topic === ex.topic);
  const hintList = [...(ex.hints ?? []), ...GENERIC_HINTS[ex.kind]].slice(0, 4);

  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (result) feedback.current?.scrollIntoView({ block: 'nearest' });
  }, [result]);

  function finish(r: Result, extra?: { error?: string }) {
    setResult(r);
    playSound(r.score === 1 ? 'ratt' : r.score > 0 ? 'delvis' : 'fel', combo);
    setSimilar(r.score < 1 ? similarExercise(ex, newSeed()) : null);
    recordAttempt(ex, { score: r.score, hints, solutionViewed, context, error: extra?.error });
  }

  function retry() {
    setResult(null);
    setRound(round + 1);
  }

  async function copyClaude() {
    const tries = (status?.tries ?? 0) + (result ? 1 : 0);
    const text = claudePrompt(ex, lastCode, lastError, tries);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      window.prompt('Kopiera texten:', text);
    }
    setTimeout(() => setCopied(false), 2500);
  }

  const solved = result && result.score === 1;
  const common: BodyProps = {
    ex,
    exam,
    submitted: Boolean(result),
    solutionViewed,
    onResult: finish,
    onCode: (c, e) => {
      setLastCode(c);
      setLastError(e);
    },
  };

  return (
    <div className="card">
      <div className="ex-head">
        <span className="pill accent">{KIND_LABEL[ex.kind]}</span>
        <span className="pill">{TOPIC_LABEL[ex.topic]}</span>
        <span className="pill">Nivå {ex.difficulty}</span>
        {ex.generator && <span className="pill">Genererad</span>}
        {!exam && status?.solved && <span className="pill good">Löst tidigare</span>}
      </div>
      <h2 style={{ marginTop: 6 }}>{ex.title}</h2>
      <p className="muted small">Mål: {ex.goal}</p>
      <div className="md">
        <Markdown source={ex.prompt} runnable={false} />
      </div>

      {/* Snabbövningar börjar om från början vid nytt försök. Övriga behåller det du skrivit. */}
      <Body key={QUICK_KINDS.includes(ex.kind) ? round : 0} {...common} />

      {result && (
        <div ref={feedback} className={`feedback ${result.score === 1 ? 'good' : result.score > 0 ? 'partial' : 'bad'}`}>
          <div className="title">
            {result.title}
            {!exam && result.score === 1 && <span className={`pill ${hints || solutionViewed ? '' : 'good'}`} style={{ marginLeft: 8 }}>{helpLabel(hints, solutionViewed)}</span>}
          </div>
          {!exam && result.score < 1 && result.fb && result.fb !== 'ratt' && (
            <p className="small fb-kind">
              <strong>{FEEDBACK_TEXT[result.fb].title}.</strong> {FEEDBACK_TEXT[result.fb].why}
            </p>
          )}
          {result.detail}
          {!exam && ex.explanation && (result.score < 1 || ['mcq', 'predict', 'tapline', 'match', 'tiles'].includes(ex.kind)) && (
            <div className="md" style={{ marginTop: 6 }}>
              <Markdown source={ex.explanation} runnable={false} />
            </div>
          )}
          {!exam && result.score < 1 && (
            <div className="row small" style={{ marginTop: 8, alignItems: 'center' }}>
              {concept && (
                <span>
                  Begrepp att repetera: <a href={href(concept.href)}>{concept.label}</a>
                </span>
              )}
              {vizFor && ex.kind !== 'visualize' && (
                <a href={href(`/visualisera/${vizFor.id.slice(4)}`)}>Se det steg för steg</a>
              )}
              {similar && (
                <a className="btn small" href={href(`/ovning/${similar}`)}>
                  Liknande uppgift med nya värden
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {!exam && (
        <>
          <div className="hints">
            {hintList.slice(0, hints).map((h, i) => (
              <div className="hint" key={i}>
                <strong>Tips {i + 1}:</strong> <Inline text={h} />
              </div>
            ))}
          </div>
          <div className="row">
            {hints < hintList.length && (
              <button className="btn small" onClick={() => setHints(hints + 1)}>
                {hints === 0 ? 'Ge ett tips' : `Tips ${hints + 1} av 4`}
              </button>
            )}
            {hints >= 2 && !solutionViewed && (
              <button
                className="btn small ghost"
                onClick={() => {
                  if (confirm('Visa lösningen? Övningen räknas då inte som självständigt löst, men du kan fortfarande träna på den.')) setSolutionViewed(true);
                }}
              >
                Visa lösning
              </button>
            )}
            <button className="btn small ghost" onClick={copyClaude} title="Kopierar en färdig fråga som du kan klistra in hos Claude">
              {copied ? 'Kopierat!' : 'Be Claude om hjälp'}
            </button>
          </div>
          {hints < 2 && <p className="fine">Lösningen kan visas efter två tips. Be Claude om hjälp kopierar en fråga med uppgiften, din kod och felen – den ber om ledtrådar, inte färdig lösning.</p>}
          {solutionViewed && <Solution ex={ex} />}
        </>
      )}

      {onDone && result && (
        <div className={`next-bar ${result.score === 1 ? 'good' : result.score > 0 ? 'partial' : 'bad'}`}>
          <span className="next-title">{result.score === 1 ? 'Rätt' : result.score > 0 ? 'Delvis' : 'Inte rätt'}</span>
          {!solved && !exam && (
            <button className="btn" onClick={retry}>
              Försök igen
            </button>
          )}
          <button className="btn primary" onClick={() => onDone(result.score)}>
            Nästa →
          </button>
        </div>
      )}
      {!onDone && result && result.score < 1 && !exam && (
        <button className="btn" style={{ marginTop: 8 }} onClick={retry}>
          Försök igen
        </button>
      )}
    </div>
  );
}

function Body(p: BodyProps) {
  switch (p.ex.kind) {
    case 'mcq':
      return <McqBody {...p} ex={p.ex} />;
    case 'predict':
      return <PredictBody {...p} ex={p.ex} />;
    case 'fill':
      return <FillBody {...p} ex={p.ex} />;
    case 'order':
      return <OrderBody {...p} ex={p.ex} />;
    case 'write':
      return <CodeTask {...p} ex={p.ex} />;
    case 'fix':
      return <FixBody {...p} ex={p.ex} />;
    case 'trace':
      return <TraceBody {...p} ex={p.ex} />;
    case 'visualize':
      return <VizBody {...p} ex={p.ex} />;
    case 'explain':
      return <ExplainBody {...p} ex={p.ex} />;
    case 'review':
      return <ReviewBody {...p} ex={p.ex} />;
    case 'match':
      return <MatchBody {...p} ex={p.ex} />;
    case 'tiles':
      return <TilesBody {...p} ex={p.ex} />;
    case 'tapline':
      return <TaplineBody {...p} ex={p.ex} />;
    case 'blitz':
      return <BlitzBody {...p} ex={p.ex} />;
    case 'recall':
      return <RecallBody {...p} ex={p.ex} />;
  }
}

// ---------- Flerval ----------
function McqBody({ ex, submitted, onResult }: KindProps<McqExercise>) {
  const [sel, setSel] = useState<number[]>([]);
  const multi = ex.correct.length > 1;
  const toggle = (i: number) => {
    if (submitted) return;
    playSound('tryck');
    setSel(multi ? (sel.includes(i) ? sel.filter((x) => x !== i) : [...sel, i]) : [i]);
  };
  return (
    <div>
      {ex.code && <HighlightedCode code={ex.code} lineNumbers />}
      {multi && <p className="fine">Flera svar kan vara rätt.</p>}
      {ex.options.map((o, i) => {
        let cls = 'option' + (multi ? ' multi' : '');
        if (submitted) cls += ex.correct.includes(i) ? ' correct' : sel.includes(i) ? ' wrong' : '';
        else if (sel.includes(i)) cls += ' selected';
        return (
          <button key={i} className={cls} onClick={() => toggle(i)}>
            <span className="mark" />
            <span>
              <Inline text={o} />
            </span>
          </button>
        );
      })}
      {!submitted && (
        <button
          className="btn primary"
          disabled={!sel.length}
          onClick={() => {
            const ok = sel.length === ex.correct.length && sel.every((x) => ex.correct.includes(x));
            onResult({ score: ok ? 1 : 0, title: ok ? 'Rätt!' : 'Inte riktigt. De gröna alternativen är rätt.' });
          }}
        >
          Svara
        </button>
      )}
    </div>
  );
}

// ---------- Förutse output ----------
function PredictBody({ ex, submitted, onResult }: KindProps<PredictExercise>) {
  const [answer, setAnswer] = useState('');
  const [run, setRun] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const norm = (t: string) => normalizeOutput(plainQuotes(t)).split('\n').map((l) => l.trim().replace(/\s+/g, ' ')).join('\n');
  return (
    <div>
      <HighlightedCode code={ex.code} lineNumbers />
      {ex.stdin && (
        <p className="small">
          Inmatning: <code>{ex.stdin}</code>
        </p>
      )}
      <label className="field">
        <span>Din förutsägelse av utskriften (en rad per rad):</span>
        <textarea rows={Math.min(8, ex.expected.split('\n').length + 1)} value={answer} onChange={(e) => setAnswer(e.target.value)} disabled={submitted} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      </label>
      {!submitted ? (
        <button
          className="btn primary"
          disabled={!answer.trim()}
          onClick={() => {
            const ok = norm(answer) === norm(ex.expected);
            const exactWs = normalizeOutput(answer) === normalizeOutput(ex.expected);
            onResult({
              score: ok ? 1 : 0,
              fb: ok ? 'ratt' : classifyAnswer(ex.expected, answer),
              title: ok ? (exactWs ? 'Rätt!' : 'Rätt (bortsett från mellanslag).') : 'Inte riktigt.',
              detail: (
                <>
                  <p className="small">Rätt utskrift:</p>
                  <pre className="output-sample">{ex.expected}</pre>
                </>
              ),
            });
          }}
        >
          Svara
        </button>
      ) : (
        <div>
          <button
            className="btn small"
            disabled={running}
            onClick={async () => {
              setRunning(true);
              setRun(await runCode({ code: wrapProgram(ex.code), stdin: ex.stdin ?? '' }));
              setRunning(false);
            }}
          >
            {running ? 'Kör…' : 'Kör koden och se själv'}
          </button>
          {run && <OutputView result={run} />}
        </div>
      )}
    </div>
  );
}

// ---------- Fyll i ----------
function FillBody({ ex, submitted, onResult }: KindProps<FillExercise>) {
  const parts = ex.code.split('___');
  const [vals, setVals] = useState<string[]>(() => parts.slice(1).map(() => ''));
  const okAt = (i: number) => fillSlotCorrect(ex.answers[i], vals[i]);
  return (
    <div>
      <div className="fill-code">
        {parts.map((part, i) => (
          <span key={i}>
            {part}
            {i < parts.length - 1 && (
              <input
                value={vals[i]}
                size={Math.max(4, (ex.answers[i][0] ?? '').length + 1)}
                onChange={(e) => setVals(vals.map((v, j) => (j === i ? e.target.value : v)))}
                disabled={submitted}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                aria-label={`Lucka ${i + 1}`}
                style={submitted ? { borderColor: okAt(i) ? 'var(--good)' : 'var(--bad)' } : undefined}
              />
            )}
          </span>
        ))}
      </div>
      {!submitted && (
        <button
          className="btn primary"
          style={{ marginTop: 8 }}
          disabled={vals.some((v) => !v.trim())}
          onClick={() => {
            const right = vals.filter((_, i) => okAt(i)).length;
            onResult({
              score: right === vals.length ? 1 : right / vals.length / 2,
              title: right === vals.length ? 'Rätt!' : `${right} av ${vals.length} luckor rätt.`,
              detail: right < vals.length && <p className="small">Röd ram = fel lucka. Försök igen eller ta ett tips.</p>,
            });
          }}
        >
          Kontrollera
        </button>
      )}
    </div>
  );
}

// ---------- Sortera rader (tryck för att placera) ----------
function OrderBody({ ex, submitted, onResult }: KindProps<OrderExercise>) {
  const shuffled = useMemo(() => {
    const r = rng(ex.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
    let order = r.shuffle(ex.lines.map((_, i) => i));
    if (order.every((v, i) => v === i)) order = order.reverse();
    return order;
  }, [ex.id, ex.lines]);
  const [placed, setPlaced] = useState<number[]>([]);
  const remaining = shuffled.filter((i) => !placed.includes(i));
  const check = () => {
    const texts = placed.map((i) => ex.lines[i]);
    const ok = orderCorrect(ex, placed);
    const firstWrong = texts.findIndex((t, k) => t !== ex.lines[k]);
    onResult({ score: ok ? 1 : 0, title: ok ? 'Rätt ordning!' : `Inte riktigt. Första raden som avviker från en korrekt ordning är rad ${firstWrong + 1}.` });
  };
  return (
    <div>
      <p className="fine">Tryck på raderna i den ordning de ska stå. Tryck på en placerad rad för att ta tillbaka den.</p>
      <ol className="order-list">
        {placed.map((i, k) => (
          <li key={i}>
            <button className="order-item placed" disabled={submitted} onClick={() => setPlaced(placed.filter((x) => x !== i))}>
              <span className="n">{k + 1}</span>
              <span>{ex.lines[i]}</span>
            </button>
          </li>
        ))}
      </ol>
      {remaining.length > 0 && <p className="small muted">Kvar att placera:</p>}
      <ul className="order-list">
        {remaining.map((i) => (
          <li key={i}>
            <button className="order-item" disabled={submitted} onClick={() => { playSound('tryck'); setPlaced([...placed, i]); }}>
              <span className="n">+</span>
              <span>{ex.lines[i]}</span>
            </button>
          </li>
        ))}
      </ul>
      {placed.length > 0 && <HighlightedCode code={assembleOrder(placed.map((i) => ex.lines[i]))} />}
      {!submitted && (
        <div className="row">
          <button className="btn primary" disabled={remaining.length > 0} onClick={check}>
            Kontrollera
          </button>
          <button className="btn" onClick={() => setPlaced([])}>
            Börja om
          </button>
        </div>
      )}
    </div>
  );
}

// ---------- Kodrättning (skriv, rätta fel, förbättra) ----------
function GradeView({ g, code }: { g: GradeResult; code?: string }) {
  const failed = g.outcomes.find((o) => !o.passed);
  const tips = code && failed ? outputTips(failed.test.expected, failed.actual, code, failed.test.stdin).slice(0, 2) : [];
  return (
    <div>
      {tips.map((t, i) => (
        <div key={i} className="tip-box">
          <span className="lbl">{i === 0 ? 'Kolla det här' : 'Kolla också'}</span>
          {t}
        </div>
      ))}
      {(g.status === 'compile' || g.status === 'service') && g.firstRun && <OutputView result={g.firstRun} />}
      {g.outcomes.length > 0 && (
        <ul className="test-list">
          {g.outcomes.map((o, i) => (
            <li key={i}>
              <span className={`pill ${o.passed ? 'good' : 'bad'}`}>{o.passed ? 'Godkänt' : 'Fel'}</span> Testfall {i + 1}
              {o.test.name ? ` (${o.test.name})` : ''}
              {o.test.stdin ? (
                <span className="muted">
                  {' '}
                  – inmatning <code>{o.test.stdin.replace(/\n/g, ' ')}</code>
                </span>
              ) : null}
              {!o.passed && (
                <>
                  <div className="small">{o.detail}</div>
                  <details open={o === failed}>
                    <summary className="small">Förväntad och faktisk output</summary>
                    <OutputDiff expected={o.test.expected} actual={o.actual} contains={o.test.mode === 'contains'} />
                  </details>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {g.requirements.length > 0 && (
        <>
          <p className="small" style={{ marginBottom: 0 }}>
            Kodkrav (enkla textkontroller av koden, inte en fullständig analys):
          </p>
          <ul className="test-list">
            {g.requirements.map((r, i) => (
              <li key={i}>
                <span className={`pill ${r.ok ? 'good' : 'bad'}`}>{r.ok ? 'OK' : 'Saknas'}</span> {r.req.label}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function CodeTask({ ex, exam, onResult, onCode, startCode, label }: KindProps<WriteExercise | FixExercise> & { startCode?: string; label?: string }) {
  const s = useAppState();
  const initial = initialDraft(s, ex.id, exam, startCode ?? (ex.kind === 'write' ? ex.starter : ex.code));
  const [code, setCode] = useState(initial);
  const [stdin, setStdin] = useState(ex.tests[0]?.stdin ?? '');
  const [grading, setGrading] = useState(false);
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const save = (v: string) => {
    setCode(v);
    update((d) => {
      d.savedCode[draftKey(ex.id, exam)] = v;
    });
  };
  async function doGrade() {
    setGrading(true);
    const g = await gradeCode(code, ex.tests, ex.requires);
    if (g.firstRun) recordCompileErrors(g.firstRun);
    setGrade(g);
    setGrading(false);
    const err = g.status === 'compile' ? g.firstRun?.compilerOutput : g.outcomes.find((o) => !o.passed)?.detail;
    onCode(code, err);
    if (g.status === 'service') return; // tjänstefel räknas inte som försök
    onResult({ score: g.score, fb: classifyGrade(g), title: GRADE_TEXT[g.status] + (g.status === 'partial' ? ` (${Math.round(g.score * 100)} %)` : ''), detail: <GradeView g={g} code={exam ? undefined : code} /> }, { error: g.status === 'compile' ? 'compile' : undefined });
  }
  return (
    <div>
      {label && <p className="small">{label}</p>}
      <CodeWorkbench
        code={code}
        onChange={save}
        starter={ex.kind === 'write' ? ex.starter : ex.code}
        stdin={stdin}
        onStdinChange={setStdin}
        stdinHint={ex.stdinHint}
        externalResult={grade?.status === 'compile' ? grade.firstRun : null}
        autocomplete={!exam}
        actions={
          <button className="btn primary" onClick={doGrade} disabled={grading}>
            {grading ? 'Rättar…' : exam ? 'Lämna in' : 'Rätta'}
          </button>
        }
      />
      {!exam && ex.tests.length > 0 && (
        <details>
          <summary className="small">Testfall ({ex.tests.length})</summary>
          <ul className="test-list">
            {ex.tests.map((t, i) => (
              <li key={i}>
                {t.stdin ? (
                  <>
                    Inmatning <code>{t.stdin.replace(/\n/g, ' ')}</code> →{' '}
                  </>
                ) : null}
                <pre className="output-sample">{t.expected}</pre>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

// ---------- Hitta och rätta fel ----------
function LinePicker({ code, picked, setPicked, disabled }: { code: string; picked: number[]; setPicked: (v: number[]) => void; disabled?: boolean }) {
  return <HighlightedCode code={code} lineNumbers marked={picked} onLine={disabled ? undefined : (n) => setPicked(picked.includes(n) ? picked.filter((x) => x !== n) : [...picked, n])} />;
}

function FixBody(p: KindProps<FixExercise>) {
  const { ex, exam } = p;
  const [picked, setPicked] = useState<number[]>([]);
  const [lineCheck, setLineCheck] = useState<string | null>(null);
  const showPicker = !exam && ex.bugLines && ex.bugLines.length > 0;
  return (
    <div>
      {showPicker && (
        <div>
          <p className="small">
            <strong>Steg 1:</strong> Tryck på raderna där du tror att felen finns.
          </p>
          <LinePicker code={ex.code} picked={picked} setPicked={setPicked} disabled={Boolean(lineCheck)} />
          {!lineCheck ? (
            <button
              className="btn small"
              style={{ marginTop: 6 }}
              disabled={!picked.length}
              onClick={() => {
                const hit = picked.filter((n) => ex.bugLines!.includes(n)).length;
                const extra = picked.length - hit;
                setLineCheck(hit === ex.bugLines!.length && extra === 0 ? 'Rätt rader!' : `Du hittade ${hit} av ${ex.bugLines!.length} felrader${extra ? ` och markerade ${extra} rad(er) utan fel` : ''}. Felen finns på rad ${ex.bugLines!.join(', ')}.`);
              }}
            >
              Kontrollera raderna
            </button>
          ) : (
            <div className="banner info">{lineCheck}</div>
          )}
        </div>
      )}
      <CodeTask {...p} ex={ex} startCode={ex.code} label={showPicker ? 'Steg 2: Rätta koden och tryck Rätta.' : undefined} />
    </div>
  );
}

// ---------- Kodanalys ----------
function TraceBody({ ex, submitted, onResult }: KindProps<TraceExercise>) {
  const [vals, setVals] = useState<string[]>(ex.rows.map(() => ''));
  return (
    <div>
      <HighlightedCode code={ex.code} lineNumbers />
      <div className="stack" style={{ marginTop: 8 }}>
        {ex.rows.map((r, i) => {
          const ok = vals[i].trim() === r.answer;
          return (
            <label key={i} className="row">
              <span style={{ minWidth: 150 }}>
                {r.label}: <code>{r.variable}</code> =
              </span>
              <input style={{ maxWidth: 140, borderColor: submitted ? (ok ? 'var(--good)' : 'var(--bad)') : undefined }} value={vals[i]} disabled={submitted} inputMode="text" autoCapitalize="off" autoCorrect="off" spellCheck={false} onChange={(e) => setVals(vals.map((v, j) => (j === i ? e.target.value : v)))} />
              {submitted && !ok && <span className="small muted">rätt: {r.answer}</span>}
            </label>
          );
        })}
      </div>
      {!submitted && (
        <button
          className="btn primary"
          style={{ marginTop: 8 }}
          disabled={vals.some((v) => !v.trim())}
          onClick={() => {
            const right = ex.rows.filter((r, i) => vals[i].trim() === r.answer).length;
            onResult({ score: right / ex.rows.length, title: right === ex.rows.length ? 'Allt rätt!' : `${right} av ${ex.rows.length} rätt.` });
          }}
        >
          Kontrollera
        </button>
      )}
    </div>
  );
}

// ---------- Loopvisualisering ----------
function VizBody({ ex, submitted, onResult }: KindProps<VisualizeExercise>) {
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const cur = step >= 0 ? ex.steps[step] : null;
  const pending = ex.checkpoints.find((c) => c.atStep === step + 1 && answers[c.atStep] === undefined);
  const finished = step === ex.steps.length - 1;
  const right = ex.checkpoints.filter((c) => answers[c.atStep] === c.correct).length;
  return (
    <div>
      {ex.stdin && (
        <p className="small">
          Inmatning: <code>{ex.stdin}</code>
        </p>
      )}
      <div className="viz">
        <HighlightedCode code={ex.code} lineNumbers marked={cur ? [cur.line] : []} />
        <div className="viz-panel">
          {cur ? (
            <>
              <div className="spread">
                <strong>
                  Steg {step + 1} av {ex.steps.length}
                </strong>
                {cur.iteration !== undefined && <span className="pill">Varv {cur.iteration}</span>}
              </div>
              <p>
                Rad {cur.line}: {cur.note}
              </p>
              {cur.cond && (
                <p>
                  Villkor <code>{cur.cond.text}</code> är <span className={cur.cond.value ? 'cond-true' : 'cond-false'}>{cur.cond.value ? 'sant' : 'falskt'}</span>
                </p>
              )}
              <table>
                <tbody>
                  {Object.entries(cur.vars).map(([k, v]) => (
                    <tr key={k}>
                      <td>{k}</td>
                      <td>{String(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="small" style={{ marginBottom: 0 }}>
                Utskrift hittills:
              </p>
              <pre className="output-sample">{cur.output || ' '}</pre>
            </>
          ) : (
            <p>Tryck på Nästa steg för att köra programmet rad för rad.</p>
          )}
        </div>
      </div>
      {pending ? (
        <div className="card">
          <p>
            <strong>Fråga:</strong> <Inline text={pending.question} />
          </p>
          {pending.options.map((o, i) => (
            <button key={i} className="option" onClick={() => setAnswers({ ...answers, [pending.atStep]: i })}>
              <span className="mark" />
              <Inline text={o} />
            </button>
          ))}
        </div>
      ) : (
        <div className="row" style={{ marginTop: 8 }}>
          {!finished && (
            <button className="btn primary" onClick={() => setStep(step + 1)}>
              Nästa steg
            </button>
          )}
          {step > 0 && (
            <button className="btn" onClick={() => setStep(step - 1)}>
              Tillbaka
            </button>
          )}
          {finished && !submitted && (
            <button
              className="btn primary"
              onClick={() => onResult({ score: ex.checkpoints.length ? right / ex.checkpoints.length : 1, title: ex.checkpoints.length ? `${right} av ${ex.checkpoints.length} kontrollfrågor rätt.` : 'Genomgång klar.' })}
            >
              Klar
            </button>
          )}
        </div>
      )}
      {Object.keys(answers).length > 0 && (
        <ul className="test-list">
          {ex.checkpoints
            .filter((c) => answers[c.atStep] !== undefined)
            .map((c) => (
              <li key={c.atStep}>
                <span className={`pill ${answers[c.atStep] === c.correct ? 'good' : 'bad'}`}>{answers[c.atStep] === c.correct ? 'Rätt' : 'Fel'}</span> <Inline text={c.question} /> – rätt svar: <Inline text={c.options[c.correct]} />
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}

// ---------- Förklara (självbedömning) ----------
function ExplainBody({ ex, exam, submitted, onResult }: KindProps<ExplainExercise>) {
  const rubric = EXPLAIN_RUBRICS[ex.id];
  const [judged, setJudged] = useState<{ a: Assessment; n: number } | null>(null);
  const [text, setText] = useState('');
  const [shown, setShown] = useState(false);
  const [checks, setChecks] = useState<boolean[]>(ex.checklist.map(() => false));
  return (
    <div>
      {ex.code && !ex.code.startsWith('//') && <HighlightedCode code={ex.code} lineNumbers />}
      <label className="field">
        <span>Ditt svar:</span>
        <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} disabled={shown} style={{ fontFamily: 'var(--font)' }} />
      </label>
      {!shown ? (
        <>
          {rubric && !exam && (
            <button className="btn" disabled={text.trim().length < 10} onClick={() => setJudged({ a: assessByRules(rubric, text), n: (judged?.n ?? 0) + 1 })}>
              Bedöm mitt svar
            </button>
          )}{' '}
          <button className="btn primary" disabled={text.trim().length < 10} onClick={() => setShown(true)}>
            Visa modellsvar
          </button>
          {judged && rubric && <AssessmentView key={judged.n} a={judged.a} rubric={rubric} model={ex.modelAnswer} />}
        </>
      ) : (
        <div>
          <div className="banner info">
            <strong>Modellsvar:</strong> {ex.modelAnswer}
          </div>
          <p className="small">
            <strong>Bedöm själv.</strong> Det är din egen bedömning som sparas, appens regler kan missa bra formuleringar. Kryssa det som ditt svar täcker:
          </p>
          {ex.checklist.map((c, i) => (
            <label key={i} className="row small" style={{ margin: '6px 0' }}>
              <input type="checkbox" style={{ width: 'auto' }} checked={checks[i]} disabled={submitted} onChange={() => setChecks(checks.map((v, j) => (j === i ? !v : v)))} />
              {c}
            </label>
          ))}
          {!submitted && (
            <button
              className="btn primary"
              onClick={() => {
                const n = checks.filter(Boolean).length;
                onResult({ score: n === checks.length ? 1 : n / checks.length, title: `Självbedömning: ${n} av ${checks.length} punkter.` });
              }}
            >
              Spara bedömning
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- AI-kodgranskning ----------
function ReviewBody(p: KindProps<ReviewExercise>) {
  const { ex, submitted, onResult } = p;
  const [picked, setPicked] = useState<number[]>([]);
  const [sel, setSel] = useState<boolean[]>(ex.statements.map(() => false));
  const [fixMode, setFixMode] = useState(false);
  return (
    <div>
      <div className="banner info">{ex.claim}</div>
      <p className="small">
        <strong>1.</strong> Tryck på raderna som innehåller fel eller onödig kod.
      </p>
      <LinePicker code={ex.code} picked={picked} setPicked={setPicked} disabled={submitted} />
      <p className="small">
        <strong>2.</strong> Vilka påståenden stämmer?
      </p>
      {ex.statements.map((st, i) => {
        let cls = 'option multi';
        if (submitted) cls += st.correct ? ' correct' : sel[i] ? ' wrong' : '';
        else if (sel[i]) cls += ' selected';
        return (
          <button key={i} className={cls} onClick={() => !submitted && setSel(sel.map((v, j) => (j === i ? !v : v)))}>
            <span className="mark" />
            <span>
              <Inline text={st.text} />
              {submitted && (
                <span className="small muted" style={{ display: 'block' }}>
                  {st.why}
                </span>
              )}
            </span>
          </button>
        );
      })}
      {!submitted ? (
        <button
          className="btn primary"
          onClick={() => {
            const lineHit = picked.filter((n) => ex.bugLines.includes(n)).length;
            const lineScore = ex.bugLines.length ? Math.max(0, lineHit - (picked.length - lineHit) * 0.5) / ex.bugLines.length : 1;
            const stRight = ex.statements.filter((st, i) => st.correct === sel[i]).length / ex.statements.length;
            const score = Math.round(((lineScore + stRight) / 2) * 100) / 100;
            onResult({ score: score >= 0.99 ? 1 : score, title: `Granskning: ${Math.round(score * 100)} %`, detail: <p className="small">Felraderna är {ex.bugLines.join(', ')}.</p> });
          }}
        >
          Lämna granskning
        </button>
      ) : (
        ex.tests &&
        ex.solution &&
        !p.exam && (
          <div style={{ marginTop: 8 }}>
            {!fixMode ? (
              <button className="btn" onClick={() => setFixMode(true)}>
                Rätta koden själv (extra)
              </button>
            ) : (
              <ReviewFix ex={ex} />
            )}
          </div>
        )
      )}
    </div>
  );
}

function ReviewFix({ ex }: { ex: ReviewExercise }) {
  const [code, setCode] = useState(ex.code);
  const [stdin, setStdin] = useState(ex.tests?.[0]?.stdin ?? '');
  const [g, setG] = useState<GradeResult | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <CodeWorkbench
        code={code}
        onChange={setCode}
        starter={ex.code}
        stdin={stdin}
        onStdinChange={setStdin}
        stdinHint={ex.stdinHint}
        actions={
          <button
            className="btn primary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setG(await gradeCode(code, ex.tests ?? []));
              setBusy(false);
            }}
          >
            {busy ? 'Rättar…' : 'Rätta'}
          </button>
        }
      />
      {g && (
        <div className={`feedback ${g.status === 'passed' ? 'good' : 'bad'}`}>
          <div className="title">{GRADE_TEXT[g.status]}</div>
          <GradeView g={g} code={code} />
        </div>
      )}
    </div>
  );
}

// ---------- Lösning ----------
function Solution({ ex }: { ex: Exercise }) {
  let body: React.ReactNode = null;
  switch (ex.kind) {
    case 'write':
    case 'fix':
      body = <HighlightedCode code={ex.solution} lineNumbers />;
      break;
    case 'review':
      body = ex.solution ? <HighlightedCode code={ex.solution} lineNumbers /> : <p>Felraderna är {ex.bugLines.join(', ')}.</p>;
      break;
    case 'mcq':
      body = <p>Rätt: {ex.correct.map((i) => ex.options[i]).join(' · ')}</p>;
      break;
    case 'predict':
      body = <pre className="output-sample">{ex.expected}</pre>;
      break;
    case 'fill':
      body = <HighlightedCode code={(() => { let i = 0; return ex.code.replace(/___/g, () => ex.answers[i++][0]); })()} />;
      break;
    case 'order':
      body = <HighlightedCode code={assembleOrder(ex.lines)} />;
      break;
    case 'trace':
      body = (
        <ul>
          {ex.rows.map((r, i) => (
            <li key={i}>
              {r.label}: {r.variable} = {r.answer}
            </li>
          ))}
        </ul>
      );
      break;
    case 'visualize':
      body = <pre className="output-sample">{ex.steps[ex.steps.length - 1].output}</pre>;
      break;
    case 'explain':
      body = <p>{ex.modelAnswer}</p>;
      break;
    case 'match':
      body = (
        <ul>
          {ex.pairs.map((p) => (
            <li key={p.left}>
              <code>{p.left}</code> → {p.right}
            </li>
          ))}
        </ul>
      );
      break;
    case 'tiles':
      body = <HighlightedCode code={ex.answer.join(' ')} />;
      break;
    case 'tapline':
      body = (
        <>
          <p>Rad {ex.line} ska vara:</p>
          <HighlightedCode code={ex.fixed.trim()} />
        </>
      );
      break;
    case 'blitz':
      body = (
        <ul>
          {ex.statements.map((st) => (
            <li key={st.text}>
              <Inline text={st.text} />: <strong>{st.answer ? 'sant' : 'falskt'}</strong>. <Inline text={st.why} />
            </li>
          ))}
        </ul>
      );
      break;
    case 'recall':
      body = <HighlightedCode code={ex.code} lineNumbers />;
      break;
  }
  return (
    <div className="card" style={{ background: 'var(--surface-2)' }}>
      <strong>Lösning</strong> <span className="small muted">(räknas inte som självständigt löst)</span>
      {body}
      {ex.explanation && <Markdown source={ex.explanation} runnable={false} />}
    </div>
  );
}
