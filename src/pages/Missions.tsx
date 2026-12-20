import { useEffect, useRef, useState } from 'react';
import { CHAPTERS, MISSIONS, findMission, type Mission } from '../content/missions';
import { DIAGNOSTIC, diagnosticChapter, firstMissionOfChapter } from '../content/diagnostic';
import { update, useAppState } from '../lib/store';
import { href, navigate } from '../lib/router';
import { gradeCode, type GradeResult } from '../compiler/grading';
import { classifyGrade, FEEDBACK_TEXT } from '../learning/feedback';
import { CodeWorkbench, recordCompileErrors } from '../components/CodeWorkbench';
import { OutputView } from '../components/OutputView';
import { Markdown } from '../components/Markdown';
import { CodeBlock } from '../components/CodeBlock';
import { diffLines, matchTips, outputTips } from '../learning/missionTips';
import { chapterProgress, completeMission, missionIndex, missionsDone, nextMission, noteMissionCheck, noteMissionHint, noteMissionSolution, missionPrompt } from '../learning/missions';

const pad = (n: number) => String(n).padStart(2, '0');

// ---------------- Karta ----------------

export function MissionsPage() {
  const s = useAppState();
  const next = nextMission(s);
  const done = missionsDone(s);

  return (
    <div>
      <h1>Uppdrag</h1>
      <p className="muted">Du får en uppgift, skriver koden och kör den. Stämmer inte outputen får du tips om vad du kan kolla. Det är inget prov – försök hur många gånger du vill.</p>

      {next ? (
        <a className="big-cta" href={href(`/uppdrag/${next.id}`)}>
          <div className="card">
            <span className="pill accent">{done === 0 ? 'Börja här' : 'Fortsätt'}</span>
            <h2 style={{ margin: '8px 0 4px' }}>
              #{pad(missionIndex(next.id) + 1)} {next.title}
            </h2>
            <p className="muted small" style={{ margin: 0 }}>
              Kapitel {next.chapter}: {CHAPTERS[next.chapter - 1].title}
            </p>
            <span className="btn primary" style={{ marginTop: 10 }}>
              Starta uppdraget ▶
            </span>
          </div>
        </a>
      ) : (
        <div className="banner good">Alla {MISSIONS.length} uppdrag är klara. Snyggt! Testa projekten under Mer → Projekt.</div>
      )}

      <DiagnosisCard />

      <div className="spread small" style={{ marginTop: 16 }}>
        <span>
          {done} av {MISSIONS.length} klara
        </span>
      </div>
      <div className="bar good" style={{ margin: '6px 0 8px' }}>
        <span style={{ width: `${(done / MISSIONS.length) * 100}%` }} />
      </div>

      {CHAPTERS.map((c) => {
        const p = chapterProgress(s, c.number);
        const recommended = s.diagnosis?.chapter === c.number;
        return (
          <section key={c.number} className="chapter">
            <div className="chapter-head">
              <span className="tag">KAP {pad(c.number)}</span>
              <h2 style={{ margin: 0, fontSize: '1.05rem' }}>{c.title}</h2>
              <span className="muted small" style={{ marginLeft: 'auto' }}>
                {p.done}/{p.total}
              </span>
            </div>
            <p className="muted small" style={{ margin: '2px 0 8px' }}>
              {c.summary}
              {recommended && <span className="pill accent" style={{ marginLeft: 6 }}>Rekommenderad start</span>}
            </p>
            <div className="mission-grid">
              {MISSIONS.filter((m) => m.chapter === c.number).map((m) => {
                const st = s.missions[m.id];
                const cls = st?.done ? 'done' : next?.id === m.id ? 'next' : '';
                return (
                  <a key={m.id} className={`mission-tile ${cls}`} href={href(`/uppdrag/${m.id}`)}>
                    <div className="no">
                      #{pad(missionIndex(m.id) + 1)} {st?.done ? '✓ klar' : next?.id === m.id ? '▶ nästa' : st?.tries ? '… påbörjad' : ''}
                    </div>
                    {m.title}
                  </a>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function DiagnosisCard() {
  const s = useAppState();
  if (!s.diagnosis) {
    return (
      <div className="card">
        <h3>Var ska jag börja?</h3>
        <p className="small">Ett kort test med 8 frågor (ungefär 3 minuter) – lite av allt, från cout till vector. Du får ett förslag på vilket uppdrag du ska börja med. Du kan alltid välja fritt ändå.</p>
        <a className="btn" href={href('/uppdrag/test')}>
          Gör starttestet
        </a>
      </div>
    );
  }
  const c = CHAPTERS[s.diagnosis.chapter - 1];
  return (
    <p className="small muted">
      Starttestet föreslog kapitel {c.number} ({c.title}).{' '}
      <a href={href('/uppdrag/test')}>Gör om testet</a>
    </p>
  );
}

// ---------------- Ett uppdrag ----------------

export function MissionPage({ id }: { id: string }) {
  const mission = findMission(id);
  if (!mission) return <p>Uppdraget finns inte. <a href={href('/uppdrag')}>Till uppdragen</a></p>;
  return <MissionView key={mission.id} mission={mission} />;
}

/** Uppdragsvyn. Med onNext visas den inbäddad i kursen (utan uppdragsnavigering). */
export function MissionView({ mission, onNext }: { mission: Mission; onNext?: () => void }) {
  const s = useAppState();
  const key = `uppdrag:${mission.id}`;
  const st = s.missions[mission.id];
  const [code, setCode] = useState(s.savedCode[key] ?? mission.starter);
  const [stdin, setStdin] = useState(mission.tests[0]?.stdin ?? '');
  const [checking, setChecking] = useState(false);
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [checkedCode, setCheckedCode] = useState('');
  const [hintsShown, setHintsShown] = useState(st?.hints ?? 0);
  const [showSolution, setShowSolution] = useState(false);
  const [justDone, setJustDone] = useState(false);
  const idx = missionIndex(mission.id);
  const nextM = MISSIONS[idx + 1];
  const prevM = MISSIONS[idx - 1];
  const first = mission.tests[0];
  const feedbackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (grade) feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [grade]);

  const save = (v: string) => {
    setCode(v);
    update((d) => void (d.savedCode[key] = v));
  };

  async function check() {
    setChecking(true);
    setGrade(null);
    const g = await gradeCode(code, mission.tests, mission.requires);
    if (g.firstRun) recordCompileErrors(g.firstRun);
    setCheckedCode(code);
    setGrade(g);
    setChecking(false);
    if (g.status === 'service') return;
    noteMissionCheck(mission.id);
    if (g.status === 'passed') setJustDone(completeMission(mission, s));
  }

  function showHint() {
    const n = Math.min(mission.hints.length, hintsShown + 1);
    setHintsShown(n);
    noteMissionHint(mission.id, n);
  }

  function revealSolution() {
    if (!confirm('Visa lösningen? Försök gärna med tipsen först – du lär dig mest av att skriva själv.')) return;
    setShowSolution(true);
    noteMissionSolution(mission.id);
  }

  const [promptCopied, setPromptCopied] = useState('');
  async function copyPrompt() {
    let actual: string | null = null;
    if (grade?.firstRun?.phase === 'compile') actual = grade.firstRun.compilerOutput;
    else if (grade) actual = (grade.outcomes.find((o) => !o.passed) ?? grade.outcomes[0])?.actual ?? null;
    const text = missionPrompt(mission, code, first.expected, actual, st?.tries ?? 0);
    try {
      await navigator.clipboard.writeText(text);
      setPromptCopied('Kopierat! Klistra in i en chatt med Claude.');
    } catch {
      setPromptCopied('Kunde inte kopiera automatiskt.');
    }
    setTimeout(() => setPromptCopied(''), 3000);
  }

  const tries = st?.tries ?? 0;
  const solutionAvailable = hintsShown >= mission.hints.length || tries >= 3 || Boolean(st?.done);

  return (
    <div>
      {!onNext && (
        <div className="spread small">
          <a href={href('/uppdrag')}>‹ Alla uppdrag</a>
          <span className="muted">
            Kapitel {mission.chapter} · #{pad(idx + 1)} av {MISSIONS.length}
          </span>
        </div>
      )}
      <h1 style={{ marginBottom: 4 }}>{mission.title}</h1>
      {st?.done && <span className="pill good">✓ Klarat</span>}

      <div className="card">
        <span className="lbl-head">Ditt uppdrag</span>
        <Markdown source={mission.brief} runnable={false} />
        {mission.requires && mission.requires.length > 0 && (
          <p className="small" style={{ marginBottom: 0 }}>
            Krav:{' '}
            {mission.requires.map((r, i) => (
              <span key={i} className="pill" style={{ marginRight: 4 }}>
                {r.label}
              </span>
            ))}
          </p>
        )}
        <p className="fine" style={{ marginBottom: 0 }}>
          Osäker på något? <a href={href(`/modul/${mission.module}`)}>Läs lektionen om det här</a>.
        </p>
      </div>

      <div className="term">
        <div className="term-bar">
          <span className="dots">●●●</span> så här ska det se ut{first.stdin ? ` · om man skriver in: ${first.stdin.trim().replace(/\n/g, ' ')}` : ''}
        </div>
        <pre>{first.expected}</pre>
      </div>
      {first.mode === 'contains' && <p className="fine">Raderna ska finnas i den här ordningen. Annan text får finnas emellan.</p>}
      {mission.tests.length > 1 && (
        <details className="small">
          <summary>Koden testas också med {mission.tests.length - 1} annan inmatning{mission.tests.length > 2 ? 'ar' : ''}</summary>
          {mission.tests.slice(1).map((t, i) => (
            <div key={i} className="term">
              <div className="term-bar">inmatning: {(t.stdin ?? '').trim().replace(/\n/g, ' ') || '(ingen)'}</div>
              <pre>{t.expected}</pre>
            </div>
          ))}
        </details>
      )}

      <CodeWorkbench
        code={code}
        onChange={save}
        starter={mission.starter}
        stdin={stdin}
        onStdinChange={setStdin}
        stdinHint={mission.stdinHint ?? (first.stdin ? 'testa med egna värden' : undefined)}
        actions={
          <button className="btn primary" onClick={check} disabled={checking}>
            {checking ? 'Kontrollerar…' : 'Kontrollera ✓'}
          </button>
        }
      />

      {checking && <div className="output muted">Kör din kod mot uppdragets testfall…</div>}
      <div ref={feedbackRef} style={{ scrollMarginTop: 12 }} />
      {grade && !checking && <MissionFeedback mission={mission} grade={grade} code={checkedCode} justDone={justDone} next={nextM} onNext={onNext} />}

      <div className="card">
        <h3>Behöver du hjälp?</h3>
        {mission.hints.slice(0, hintsShown).map((h, i) => (
          <div key={i} className="tip-box">
            <span className="lbl">Tips {i + 1}</span>
            <Markdown source={h} runnable={false} />
          </div>
        ))}
        <div className="row">
          {hintsShown < mission.hints.length && (
            <button className="btn" onClick={showHint}>
              {hintsShown === 0 ? 'Ge mig ett tips' : `Nästa tips (${hintsShown + 1} av ${mission.hints.length})`}
            </button>
          )}
          <button className="btn ghost" onClick={copyPrompt} title="Kopierar uppdraget, din kod och outputen så att du kan fråga Claude själv">
            Be Claude om hjälp
          </button>
          {solutionAvailable && !showSolution && (
            <button className="btn ghost" onClick={revealSolution}>
              Visa lösning
            </button>
          )}
        </div>
        {promptCopied && <p className="fine">{promptCopied}</p>}
        <p className="fine">
          {!solutionAvailable && 'Lösningen går att visa efter alla tips eller tre försök. '}"Be Claude om hjälp" kopierar bara en text – appen skickar inget till någon AI.
        </p>
        {showSolution && (
          <>
            <p className="small">Ett sätt att lösa det (det finns ofta flera):</p>
            <CodeBlock code={mission.solution} runnable={false} />
            <button
              className="btn small"
              onClick={() => {
                if (confirm('Ersätta din kod med lösningen?')) save(mission.solution);
              }}
            >
              Lägg in i editorn
            </button>
          </>
        )}
      </div>

      {!onNext && (
        <div className="spread">
          {prevM ? (
            <a className="btn ghost" href={href(`/uppdrag/${prevM.id}`)}>
              ‹ Föregående
            </a>
          ) : (
            <span />
          )}
          {nextM && (
            <a className="btn ghost" href={href(`/uppdrag/${nextM.id}`)}>
              Hoppa till nästa ›
            </a>
          )}
        </div>
      )}
    </div>
  );
}

function MissionFeedback({ mission, grade, code, justDone, next, onNext }: { mission: Mission; grade: GradeResult; code: string; justDone: boolean; next?: Mission; onNext?: () => void }) {
  if (grade.status === 'passed') {
    return (
      <div className="card" style={{ borderColor: 'var(--good)' }}>
        <h2 style={{ marginTop: 0, color: 'var(--good)' }}>✓ Uppdraget klart!</h2>
        <p className="small">
          Outputen stämmer{mission.tests.length > 1 ? ` för alla ${mission.tests.length} testfall` : ''}.
          {justDone ? ' Uppdraget är sparat som klart.' : ''}
        </p>
        {onNext ? (
          <button className="btn primary" onClick={onNext}>
            Nästa steg ›
          </button>
        ) : (
          <div className="row">
          {next ? (
            <button className="btn primary" onClick={() => navigate(`/uppdrag/${next.id}`)}>
              Nästa uppdrag: {next.title} ›
            </button>
          ) : (
            <a className="btn primary" href={href('/projekt')}>
              Alla uppdrag klara – till projekten
            </a>
          )}
          <a className="btn" href={href('/uppdrag')}>
            Kartan
          </a>
          </div>
        )}
      </div>
    );
  }

  const specific = matchTips(code, mission.tips);
  const missingReqs = grade.requirements.filter((r) => !r.ok);

  if (grade.status === 'service' || grade.status === 'compile') {
    return (
      <div>
        {grade.firstRun && <OutputView result={grade.firstRun} />}
        {grade.status === 'compile' && <TipList tips={specific} />}
      </div>
    );
  }

  const failed = grade.outcomes.find((o) => !o.passed);
  const tips: string[] = [];
  if (failed?.run.killed) tips.push('Programmet stoppades efter tidsgränsen. Troligen en loop som aldrig tar slut – ändras variabeln i villkoret inuti loopen?');
  tips.push(...specific);
  if (failed) tips.push(...outputTips(failed.test.expected, failed.actual, code, failed.test.stdin));
  for (const r of missingReqs) tips.push(r.req.forbid ? `Uppdraget vill att du låter bli: ${r.req.label.toLowerCase()}.` : `Outputen ska komma från koden – uppdraget kräver: ${r.req.label.toLowerCase()}.`);
  const passedCount = grade.outcomes.filter((o) => o.passed).length;

  return (
    <div className="card" style={{ borderColor: 'var(--amber)' }}>
      <h3 style={{ marginTop: 0 }}>Inte riktigt än – {FEEDBACK_TEXT[classifyGrade(grade)].title.toLowerCase()}</h3>
      <p className="small fb-kind">{FEEDBACK_TEXT[classifyGrade(grade)].why}</p>
      {failed ? (
        <>
          {mission.tests.length > 1 && (
            <p className="small">
              {passedCount} av {mission.tests.length} testfall stämmer.
              {failed.test.stdin && passedCount > 0 ? ` Det blir fel med inmatningen ${failed.test.stdin.trim().replace(/\n/g, ' ')}.` : ''}
            </p>
          )}
          <OutputDiff expected={failed.test.expected} actual={failed.actual} contains={failed.test.mode === 'contains'} />
        </>
      ) : (
        <p className="small">Outputen stämmer, men koden uppfyller inte alla krav.</p>
      )}
      <TipList tips={[...new Set(tips)]} />
    </div>
  );
}

function TipList({ tips }: { tips: string[] }) {
  if (!tips.length) return null;
  return (
    <>
      {tips.slice(0, 4).map((t, i) => (
        <div key={i} className="tip-box">
          <span className="lbl">{i === 0 ? 'Kolla det här' : 'Kolla också'}</span>
          {t}
        </div>
      ))}
    </>
  );
}

function OutputDiff({ expected, actual, contains }: { expected: string; actual: string; contains: boolean }) {
  const d = diffLines(expected, actual);
  return (
    <div className="diff-grid">
      <div className="term">
        <div className="term-bar">förväntat{contains ? ' (de här raderna)' : ''}</div>
        <pre>
          {d.map((l) =>
            l.expected === undefined ? null : (
              <div key={l.n} className={`diff-line${!contains && !l.same ? ' miss' : ''}`}>
                {l.expected || ' '}
              </div>
            ),
          )}
        </pre>
      </div>
      <div className="term">
        <div className="term-bar">ditt program</div>
        <pre>
          {actual.trim() === '' ? (
            <span className="muted">(ingen output)</span>
          ) : (
            d.map((l) =>
              l.actual === undefined ? null : (
                <div key={l.n} className={`diff-line${!contains && !l.same ? ' bad' : ''}`}>
                  {l.actual || ' '}
                </div>
              ),
            )
          )}
        </pre>
      </div>
    </div>
  );
}

// ---------------- Starttest ----------------

export function DiagnosticPage() {
  const s = useAppState();
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [started, setStarted] = useState(false);
  const i = answers.length;
  const finished = i >= DIAGNOSTIC.length;

  function answer(v: number | null) {
    const next = [...answers, v];
    setAnswers(next);
    if (next.length === DIAGNOSTIC.length) {
      const chapter = diagnosticChapter(next);
      update((d) => {
        d.diagnosis = { at: new Date().toISOString(), answers: next, chapter, startMission: firstMissionOfChapter(chapter) };
      });
    }
  }

  if (!started) {
    return (
      <div>
        <a className="small" href={href('/uppdrag')}>
          ‹ Uppdrag
        </a>
        <h1>Starttest</h1>
        <div className="card">
          <p>8 korta frågor, lite av allt: utskrift, variabler, räkning, if, char, loopar, funktioner och vector. Varje fråga visar lite kod – välj vad den skriver ut.</p>
          <p className="small muted">Det här är inget prov. Svara "vet inte" hellre än att gissa, så blir förslaget bättre. Du kan göra om testet när du vill.</p>
          {s.diagnosis && <p className="small">Du har gjort testet förut. Ett nytt resultat ersätter det gamla förslaget (klara uppdrag påverkas inte).</p>}
          <button className="btn primary" onClick={() => setStarted(true)}>
            Starta ▶
          </button>
        </div>
      </div>
    );
  }

  if (finished) {
    const chapter = diagnosticChapter(answers);
    const start = firstMissionOfChapter(chapter);
    const right = answers.filter((a, k) => a === DIAGNOSTIC[k].answer).length;
    const c = CHAPTERS[chapter - 1];
    return (
      <div>
        <h1>Klart!</h1>
        <div className="card" style={{ borderColor: 'var(--accent)' }}>
          <p>
            {right} av {DIAGNOSTIC.length} rätt.
          </p>
          <h2 style={{ marginTop: 0 }}>
            Förslag: börja i kapitel {c.number} – {c.title}
          </h2>
          <p className="small muted">{chapter === 1 ? 'Vi börjar från början, så får grunden sitta ordentligt.' : 'Uppdragen innan dit kan du göra när du vill, t.ex. som repetition.'}</p>
          <div className="row">
            <button className="btn primary" onClick={() => navigate(`/uppdrag/${start}`)}>
              Starta {findMission(start)?.title} ▶
            </button>
            <a className="btn" href={href('/uppdrag')}>
              Se alla uppdrag
            </a>
          </div>
        </div>
        <h2>Genomgång</h2>
        {DIAGNOSTIC.map((q, k) => {
          const ok = answers[k] === q.answer;
          return (
            <div key={k} className="card">
              <div className="spread">
                <strong>
                  {k + 1}. {q.area}
                </strong>
                <span className={`pill ${ok ? 'good' : answers[k] === null ? '' : 'bad'}`}>{ok ? 'Rätt' : answers[k] === null ? 'Vet inte' : 'Fel'}</span>
              </div>
              {!ok && (
                <p className="small">
                  Rätt svar: <code>{q.options[q.answer].replace(/\n/g, ' ⏎ ')}</code>. {q.explain}
                </p>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const q = DIAGNOSTIC[i];
  return (
    <div>
      <div className="spread small">
        <span className="muted">
          Fråga {i + 1} av {DIAGNOSTIC.length} · {q.area}
        </span>
        <button className="btn ghost small" onClick={() => setAnswers(answers.slice(0, -1))} disabled={i === 0}>
          ‹ Tillbaka
        </button>
      </div>
      <div className="bar" style={{ margin: '6px 0 12px' }}>
        <span style={{ width: `${(i / DIAGNOSTIC.length) * 100}%` }} />
      </div>
      <h2>{q.question}</h2>
      <CodeBlock code={q.code} runnable={false} />
      <div className="option-list">
        {q.options.map((o, k) => (
          <button key={k} className="option" onClick={() => answer(k)}>
            <pre>{o}</pre>
          </button>
        ))}
        <button className="btn ghost block" onClick={() => answer(null)}>
          Vet inte
        </button>
      </div>
    </div>
  );
}
