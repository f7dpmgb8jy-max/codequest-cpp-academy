// Kursen: delar → steg. Varje steg visas med rätt vy (lektionskort, övning, uppdrag,
// repetition, delprov eller stort prov) och leder vidare till nästa steg.
import { RetryIntro, SessionBar } from '../components/SessionBar';
import { comboOf, runStats, startRetry, type Retry } from '../learning/run';
import type { TrainingHistoryItem } from '../learning/training';
import { playSound } from '../lib/sound';
import { useEffect, useState } from 'react';
import { COURSE, STEP_LABEL, findPart, findStep, lessonCards, partIndex, partTopics, type CoursePart, type CourseStep } from '../content/course';
import { TOPIC_LABEL, findLesson } from '../content';
import type { Topic } from '../content/types';
import { findMission } from '../content/missions';
import { PROJECTS } from '../content/projects';
import { getState, useAppState } from '../lib/store';
import { href, navigate } from '../lib/router';
import { newSeed } from '../lib/random';
import { completeLesson, LEVEL_NAMES } from '../learning/progress';
import { currentLevel, resolveExercise } from '../learning/session';
import { isOptional, markStepDone, partCounts, partProgress, repetitionItems, stepDone, stepPosition, toggleCheck } from '../learning/course';
import { knownTopics, topicsBefore } from '../learning/needs';
import { findUnrealTask } from '../content/unreal';
import { CodeBlock } from '../components/CodeBlock';
import { Markdown } from '../components/Markdown';
import { Icon } from '../components/Icon';
import { ContinueCard, PartRows, STEP_ICON } from '../components/CourseOverview';
import { ExerciseView } from '../components/exercises/ExerciseView';
import { MissionView } from './Missions';
import { ExamRunner } from './Exams';
import { RelatedNotes } from '../components/RelatedNotes';
import { ProjectDetail } from './Projects';

const pad = (n: number) => String(n).padStart(2, '0');

const ALL_STEPS = COURSE.flatMap((p) => p.steps);
function neighbour(stepId: string, dir: 1 | -1): CourseStep | undefined {
  return ALL_STEPS[ALL_STEPS.findIndex((s) => s.id === stepId) + dir];
}
function goNext(stepId: string) {
  const n = neighbour(stepId, 1);
  navigate(n ? `/steg/${n.id}` : '/kurs');
}

// ---------------- Översikt ----------------

export function CoursePage() {
  return (
    <div>
      <h1>Kursen</h1>
      <p className="muted">
        En väg från noll: du lär dig något nytt, provar direkt och skriver egen kod. Repetitionen väljer mer av det som är svårt för dig. Varje del avslutas med ett delprov.
      </p>
      <ContinueCard />
      <PartRows />
    </div>
  );
}

export function PartPage({ id }: { id: string }) {
  const s = useAppState();
  const part = findPart(id);
  if (!part) return <p>Delen finns inte.</p>;
  const pr = partProgress(s, part);
  const { optional } = partCounts(part);
  const firstOpen = part.steps.find((st) => !isOptional(st) && !stepDone(s, st));
  return (
    <div>
      <a className="back" href={href('/kurs')}>
        ‹ Kursen
      </a>
      <span className="lbl-head">Del {pad(part.number)}</span>
      <h1 style={{ marginTop: 0 }}>{part.title}</h1>
      <p className="muted">{part.summary}</p>
      <div className="spread small">
        <span>
          {pr.done} av {pr.total} steg klara
          {optional > 0 && <span className="muted"> + {optional} valfritt</span>}
        </span>
        {firstOpen && (
          <a className="btn primary small" href={href(`/steg/${firstOpen.id}`)}>
            {pr.done ? 'Fortsätt' : 'Starta'} ▶
          </a>
        )}
      </div>
      <div className="bar good" style={{ margin: '8px 0 12px' }}>
        <span style={{ width: `${(pr.done / pr.total) * 100}%` }} />
      </div>
      <ol className="step-list">
        {part.steps.map((st, i) => {
          const done = stepDone(s, st);
          const pos = stepPosition(part, i);
          return (
            <li key={st.id}>
              <a className={`step-row k-${st.kind}${done ? ' done' : ''}${firstOpen?.id === st.id ? ' next' : ''}`} href={href(`/steg/${st.id}`)}>
                <span className="step-ico"><Icon name={done ? 'prov' : STEP_ICON[st.kind]} size={16} /></span>
                <span className="step-main">
                  <span className="step-kind">
                    {pos.optional ? '' : `${pos.n}. `}{STEP_LABEL[st.kind]}
                  </span>
                  <span>{st.title}</span>
                </span>
                {firstOpen?.id === st.id && <span className="pill accent">nästa</span>}
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ---------------- Ett steg ----------------

export function StepPage({ id }: { id: string }) {
  const found = findStep(id);
  if (!found) return <p>Steget finns inte. <a href={href('/kurs')}>Till kursen</a></p>;
  const { part, step, index } = found;
  const pos = stepPosition(part, index);
  const prev = neighbour(step.id, -1);
  const next = () => goNext(step.id);
  return (
    <div key={step.id}>
      <div className="spread small">
        <a href={href(`/kurs/${part.id}`)}>
          ‹ Del {part.number}: {part.title}
        </a>
        <span className="muted">
          {pos.optional ? `Valfritt steg · ${pos.of} obligatoriska` : `Steg ${pos.n} av ${pos.of}`}
        </span>
      </div>
      <div className="bar" style={{ margin: '6px 0 10px', height: 4 }}>
        <span style={{ width: `${(pos.n / pos.of) * 100}%` }} />
      </div>
      <span className={`step-badge k-${step.kind}`}>
        <Icon name={STEP_ICON[step.kind]} size={14} /> {STEP_LABEL[step.kind]}
        {step.topic ? ` · ${TOPIC_LABEL[step.topic]}` : ''}
      </span>
      <StepBody key={step.id} part={part} step={step} onNext={next} />
      <div className="spread step-nav">
        {prev ? (
          <a className="btn ghost" href={href(`/steg/${prev.id}`)}>
            ‹ Föregående
          </a>
        ) : (
          <span />
        )}
        <button className="btn ghost" onClick={next}>
          Hoppa till nästa ›
        </button>
      </div>
    </div>
  );
}

function StepBody({ part, step, onNext }: { part: CoursePart; step: CourseStep; onNext: () => void }) {
  switch (step.kind) {
    case 'learn':
      return <LearnStep lessonId={step.ref} onNext={onNext} />;
    case 'exercise': {
      const ex = resolveExercise(step.ref);
      return ex ? <ExerciseView ex={ex} context="practice" onDone={onNext} /> : <p>Övningen saknas.</p>;
    }
    case 'mission': {
      const m = findMission(step.ref);
      return m ? <MissionView mission={m} onNext={onNext} /> : <p>Uppdraget saknas.</p>;
    }
    case 'repeat':
      return <RepeatStep topics={topicsBefore(step.id)} stepId={step.id} onNext={onNext} />;
    case 'exam':
      return <ExamStep part={part} step={step} onNext={onNext} />;
    case 'project':
      return <ProjectStep part={part} step={step} onNext={onNext} />;
    case 'unreal':
      return <UnrealStep step={step} onNext={onNext} />;
  }
}

function LearnStep({ lessonId, onNext }: { lessonId: string; onNext: () => void }) {
  const s = useAppState();
  const found = findLesson(lessonId);
  const [i, setI] = useState(0);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [i]);
  if (!found) return <p>Lektionen saknas.</p>;
  const cards = lessonCards(found.lesson.body);
  const card = cards[i];
  const last = i === cards.length - 1;
  return (
    <div>
      <h1 style={{ marginBottom: 4 }}>{found.lesson.title}</h1>
      <div className="card-dots" aria-label={`Kort ${i + 1} av ${cards.length}`}>
        {cards.map((_, k) => (
          <button key={k} className={k === i ? 'on' : k < i ? 'seen' : ''} onClick={() => setI(k)} aria-label={`Kort ${k + 1}`} />
        ))}
      </div>
      <div className="card lesson-card">
        <span className="lbl-head">
          Kort {i + 1} av {cards.length}
        </span>
        {card.title && card.title !== found.lesson.title && <h2 style={{ marginTop: 0 }}>{card.title}</h2>}
        <div className="md">
          <Markdown source={card.body} />
        </div>
      </div>
      <div className="row">
        {i > 0 && (
          <button className="btn" onClick={() => setI(i - 1)}>
            ‹ Bakåt
          </button>
        )}
        {!last ? (
          <button className="btn primary" onClick={() => setI(i + 1)}>
            Nästa kort ›
          </button>
        ) : (
          <button
            className="btn primary"
            onClick={() => {
              completeLesson(lessonId, found.lesson.title);
              onNext();
            }}
          >
            {s.lessonsDone[lessonId] ? 'Vidare ›' : 'Jag har läst – vidare ›'}
          </button>
        )}
      </div>
      {/```cpp\n/.test(card.body) && <p className="fine">Kodexemplen kan du öppna i Studion och ändra själv.</p>}
      {last && <RelatedNotes moduleId={found.module.id} />}
    </div>
  );
}

/** Repetition: 5 frågor viktade mot dina svaga ämnen. Används som kurssteg och fritt från Hem. */
export function RepeatStep({ topics, stepId, onNext }: { topics: Topic[]; stepId?: string; onNext?: () => void }) {
  const [items] = useState(() => repetitionItems(getState(), topics, newSeed()));
  const [history, setHistory] = useState<TrainingHistoryItem[]>([]);
  const [retry, setRetry] = useState<(Retry & { i: number; started: boolean }) | null>(null);
  const [finished, setFinished] = useState(items.length === 0);

  function retryOrEnd(h: TrainingHistoryItem[], rounds: number) {
    const r = startRetry(h, rounds);
    if (r) setRetry({ ...r, i: 0, started: false });
    else end();
  }
  function end() {
    playSound('klart');
    setFinished(true);
  }

  if (finished) {
    const st = runStats(history);
    return (
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Repetition klar</h2>
        <p>
          {st.right} av {st.total} rätt på första försöket.{st.repaired > 0 ? ` ${st.repaired} av ${st.missed} missar rättade du efteråt.` : ''}{' '}
          {st.missed > 0 ? 'Ämnen du får fel på kommer tillbaka oftare i nästa repetition.' : 'Snyggt!'}
        </p>
        {onNext && (
          <button className="btn primary" onClick={onNext}>
            Nästa steg ›
          </button>
        )}
      </div>
    );
  }
  if (retry && !retry.started) return <RetryIntro count={retry.queue.length} round={retry.round} onStart={() => setRetry({ ...retry, started: true })} onSkip={end} />;

  const main = history.length;
  const id = retry ? retry.queue[retry.i] : items[main];
  const ex = resolveExercise(id);
  const combo = comboOf(history);
  const advance = (score: number) => {
    const h = [...history, { id, topic: ex?.topic ?? 'struktur', score, retry: Boolean(retry) }];
    setHistory(h);
    if (retry) {
      if (retry.i + 1 < retry.queue.length) setRetry({ ...retry, i: retry.i + 1 });
      else retryOrEnd(h, retry.round);
      return;
    }
    if (h.length < items.length) return;
    // Steget räknas som klart när frågorna är besvarade, även om missarna hoppas över.
    if (stepId) markStepDone(stepId);
    retryOrEnd(h, 0);
  };
  return (
    <div>
      <h1 style={{ marginBottom: 4 }}>Repetition</h1>
      <SessionBar
        done={retry ? retry.i : main}
        total={retry ? retry.queue.length : items.length}
        combo={combo}
        label={`${retry ? `Missar igen · ${retry.i + 1} av ${retry.queue.length}` : `Fråga ${main + 1} av ${items.length}`}${ex ? ` · ${TOPIC_LABEL[ex.topic]}` : ''}`}
      />
      {main === 0 && <p className="small muted">Blandat från allt du gått igenom, mest av det som är svårt för dig.</p>}
      {ex ? <ExerciseView key={`${retry?.round ?? 0}-${id}`} ex={ex} context="practice" combo={combo} onDone={advance} /> : <button onClick={() => advance(0)}>Nästa</button>}
    </div>
  );
}

function ExamStep({ part, step, onNext }: { part: CoursePart; step: CourseStep; onNext: () => void }) {
  const s = useAppState();
  const [attempt, setAttempt] = useState(0);
  const passed = stepDone(s, step);
  // Ej klarat: direkt till provets egen startsida. Klarat: visa först att det är klart.
  const [running, setRunning] = useState(!passed);
  if (!running) {
    return (
      <div>
        <h1>{step.title}</h1>
        <div className="card">
          <p>Ungefär 10 frågor och kodövningar från del {part.number}, plus lite repetition från tidigare delar. Inga tips under provet. Godkänt: minst 70 %.</p>
          {passed && <div className="banner good">Du har redan klarat delprovet. Du kan göra om det som repetition.</div>}
          <div className="row">
            <button className="btn primary" onClick={() => setRunning(true)}>
              {passed ? 'Gör om provet' : 'Starta delprovet'}
            </button>
            {passed && (
              <button className="btn" onClick={onNext}>
                Vidare ›
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
  return (
    <ExamRunner
      key={attempt}
      type="part"
      refId={part.id}
      backHref={`/kurs/${part.id}`}
      onFinished={(r) => r.passed && markStepDone(step.id)}
      onRetry={() => setAttempt(attempt + 1)}
    />
  );
}

function ProjectStep({ part, step, onNext }: { part: CoursePart; step: CourseStep; onNext: () => void }) {
  const s = useAppState();
  const p = PROJECTS.find((x) => x.id === step.ref);
  const allDone = p ? p.milestones.every((m) => s.projects[p.id]?.milestonesDone[m.id]) : false;
  useEffect(() => {
    if (allDone && !s.course.done[step.id]) markStepDone(step.id);
  }, [allDone, step.id, s.course.done]);
  if (!p) return <p>Projektet saknas.</p>;
  const weak = partTopics(partIndex(part.id)).filter((t) => currentLevel(t, s) < 2);
  return (
    <div>
      <div className="card" style={{ borderColor: 'var(--accent)' }}>
        <span className="lbl-head">Stort prov</span>
        <p style={{ marginTop: 0 }}>Bygg programmet efter beskrivningen. Varje delmål rättas med riktig kompilering mot testfall. Använd det du lärt dig – på rätt ställen.</p>
        {weak.length > 0 ? (
          <div className="banner warn">
            Rekommendation: öva lite mer på {weak.map((t) => `${TOPIC_LABEL[t]} (${LEVEL_NAMES[currentLevel(t, s)]})`).join(', ')} först. Du kan ändå börja nu.
          </div>
        ) : (
          <div className="banner good">Du har koll på ämnena hittills – ett bra läge för det stora provet.</div>
        )}
        {allDone && (
          <button className="btn primary" onClick={onNext}>
            Alla delmål klara – vidare ›
          </button>
        )}
      </div>
      <ProjectDetail p={p} backHref={`/kurs/${part.id}`} hideReadiness />
    </div>
  );
}

/** Valfritt projekt i Unreal Engine. Appen kan inte kontrollera det, så användaren bockar av själv. */
function UnrealStep({ step, onNext }: { step: CourseStep; onNext: () => void }) {
  const s = useAppState();
  const [copied, setCopied] = useState('');
  const t = findUnrealTask(step.ref);
  if (!t) return <p>Uppgiften saknas.</p>;
  const checked = s.course.checks[step.id] ?? [];
  const all = t.checklist.every((_, i) => checked.includes(i));
  const done = stepDone(s, step);
  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(t!.claudePrompt);
      setCopied('Kopierat! Klistra in i Claude Code i ditt Unreal-projekt.');
    } catch {
      setCopied('Kunde inte kopiera automatiskt – markera texten ovan och kopiera.');
    }
    setTimeout(() => setCopied(''), 4000);
  }
  return (
    <div>
      <h1 style={{ marginBottom: 4 }}>{t.title}</h1>
      <div className="banner info">Görs på en dator med Unreal Engine – appen kan inte kontrollera det. Steget är valfritt: du kan hoppa vidare och komma tillbaka senare.</div>
      <div className="card">
        <span className="lbl-head">Mål</span>
        <p style={{ marginTop: 0 }}>{t.goal}</p>
        <div className="md">
          <Markdown source={t.intro} />
        </div>
      </div>
      {t.example && (
        <div className="card">
          <span className="lbl-head">Exempel (körs i Unreal, inte här)</span>
          <CodeBlock code={t.example} runnable={false} />
        </div>
      )}
      <div className="card">
        <span className="lbl-head">Checklista</span>
        {t.checklist.map((c, i) => (
          <label key={i} className="row small" style={{ margin: '8px 0', alignItems: 'flex-start', flexWrap: 'nowrap' }}>
            <input type="checkbox" style={{ width: 'auto', marginTop: 3 }} checked={checked.includes(i)} onChange={() => toggleCheck(step.id, i)} />
            <span>{c}</span>
          </label>
        ))}
        <p className="fine">
          {checked.length} av {t.checklist.length} avbockade.
        </p>
      </div>
      <div className="card">
        <span className="lbl-head">Fastnar du? Fråga Claude Code</span>
        <p className="small" style={{ marginTop: 0 }}>
          Kopiera texten och klistra in den i Claude Code i ditt Unreal-projekt. Läs sedan koden rad för rad – du ska förstå allt innan du kör det.
        </p>
        <pre className="small" style={{ whiteSpace: 'pre-wrap' }}>
          <code>{t.claudePrompt}</code>
        </pre>
        <button className="btn" onClick={copyPrompt}>
          Kopiera till Claude Code
        </button>
        {copied && <p className="fine">{copied}</p>}
      </div>
      <div className="row">
        {done ? (
          <>
            <div className="banner good">Klart!</div>
            <button className="btn primary" onClick={onNext}>
              Nästa steg ›
            </button>
          </>
        ) : (
          <>
            <button className="btn primary" disabled={!all} onClick={() => markStepDone(step.id)}>
              {all ? 'Klar' : 'Bocka av alla punkter först'}
            </button>
            <button className="btn" onClick={onNext}>
              Hoppa över ›
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/** Fri repetition från Hem: samma urval som kursens repetitionssteg, från allt du har gått igenom. */
export function FreeRepeatPage() {
  return (
    <div>
      <a className="back" href={href('/')}>
        ‹ Hem
      </a>
      <RepeatStep topics={knownTopics(getState())} onNext={() => navigate('/')} />
    </div>
  );
}
