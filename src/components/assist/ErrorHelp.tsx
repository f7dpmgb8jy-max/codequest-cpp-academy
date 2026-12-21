// Hjälp med ett fel i fem steg. Eleven väljer själv hur mycket som visas, och koden ändras aldrig
// utan att ändringen först har visats och godkänts.
import { useMemo, useState } from 'react';
import type { RunResult } from '../../compiler';
import { applyEdits } from '../../intel/analyze';
import { diagnose, type Diagnosis } from '../../intel/diagnose';
import { lessonFor } from '../../intel/retrieve';
import { href } from '../../lib/router';
import { DiffView } from '../DiffView';

export const HELP_STEPS = ['Försök själv', 'Ledtråd', 'Förklaring', 'Förslag', 'Rätta åt mig'];

interface Props {
  result: RunResult;
  code: string;
  stdin?: string;
  files?: { name: string; code: string }[];
  /** Saknas när koden inte får ändras härifrån. */
  onApply?: (code: string, file?: string) => void;
  onGoTo?: (line: number, file?: string) => void;
  onLevel?: (level: number) => void;
  /** Lägsta hjälpnivå som är låst, till exempel i Debugging Academy innan man har försökt. */
  maxLevel?: number;
}

export function ErrorHelp({ result, code, stdin = '', files = [], onApply, onGoTo, onLevel, maxLevel = 5 }: Props) {
  // Felet hör till koden som kördes. Skriver man vidare ska förklaringen inte ändras under tiden.
  const [ran] = useState(code);
  const [ranFiles] = useState(files);
  const d: Diagnosis | null = useMemo(() => diagnose(result, ran, stdin, ranFiles), [result, ran, stdin, ranFiles]);
  const [level, setLevel] = useState(1);
  const [applied, setApplied] = useState(false);
  if (!d) return null;
  const src = d.file ? ranFiles.find((f) => f.name === d.file)?.code ?? '' : ran;
  const lines = src.split('\n');
  const show = (n: number) => {
    setLevel(n);
    onLevel?.(n);
  };
  const lesson = lessonFor(d.topic);
  const around = [d.line - 1, d.line].filter((n) => n >= 1 && n <= lines.length);
  const canApply = Boolean(d.fix && onApply);
  const steps = HELP_STEPS.slice(0, d.fix ? (canApply ? 5 : 4) : 3);
  return (
    <section className="help-card" aria-label="Felsökningshjälp">
      <div className="spread">
        <strong>{result.phase === 'compile' ? 'Hjälp med felet' : d.classification.label}</strong>
        <span className="pill">Regelbaserad hjälp</span>
      </div>
      <p className="small">{d.classification.what}</p>
      {d.line > 0 && (
        <>
          <p className="fine">
            {d.file ? `${d.file}, ` : ''}rad {d.line}
            {d.column > 0 ? `, tecken ${d.column}` : ''}
            {d.total > 1 ? ` · ${d.total} fel totalt. Rätta det första och kör igen, de andra kan vara följdfel.` : ''}
          </p>
          <pre className="code small-code">
            {around.map((n) => (
              <span key={n} className={`ln${n === d.line ? ' marked' : ''}`}>
                <span className="ln-no">{n}</span>
                <span className="ln-code">{lines[n - 1] || ' '}</span>
              </span>
            ))}
          </pre>
          {onGoTo && (
            <button className="link small" onClick={() => onGoTo(d.line, d.file)}>
              Gå till raden
            </button>
          )}
        </>
      )}
      <div className="steps-row" role="group" aria-label="Hur mycket hjälp vill du ha?">
        {steps.map((s, i) => (
          <button key={s} className={`btn small${level === i + 1 ? ' active' : ''}`} aria-pressed={level === i + 1} disabled={i + 1 > maxLevel} onClick={() => show(i + 1)}>
            {i + 1}. {s}
          </button>
        ))}
      </div>
      {level === 1 && (
        <p className="small">
          {result.phase === 'compile' ? 'Läs meddelandet ord för ord. Vad tror du att kompilatorn väntade sig?' : 'Följ koden rad för rad och säg vilket värde varje variabel har. Var blir det inte som du tänkt?'} Säg det högt innan du går vidare.
        </p>
      )}
      {level >= 2 && (
        <p>
          <strong>Ledtråd:</strong> {d.hint}
        </p>
      )}
      {level >= 3 && (
        <>
          <p>
            <strong>{d.title}.</strong> {d.explanation}
          </p>
          <p>
            <strong>Varför just där?</strong> {d.why}
          </p>
          {d.suspect > 0 && d.suspect !== d.line && (
            <p>
              Troligen är det <strong>rad {d.suspect}</strong> som behöver ändras.
            </p>
          )}
          {lesson && (
            <p className="small">
              Läs mer: <a href={href(lesson.href)}>{lesson.label}</a>
            </p>
          )}
          {!d.fix && <p className="fine">Reglerna har inget säkert rättningsförslag för det här felet. Hellre det än en gissning.</p>}
        </>
      )}
      {level >= 4 && d.fix && (
        <>
          <p>
            <strong>Förslag:</strong> {d.fix.what}
          </p>
          <DiffView before={src} after={applyEdits(src, d.fix.edits)} />
        </>
      )}
      {level >= 5 && canApply && (
        <div>
          {applied ? (
            <p className="small">Ändringen är gjord. Kör koden igen, först då vet du om felet är borta. Ångra med ↶.</p>
          ) : (d.file ? files.find((f) => f.name === d.file)?.code : code) !== src ? (
            <p className="small">Koden har ändrats sedan körningen. Kör igen för ett nytt förslag.</p>
          ) : (
            <button
              className="btn primary"
              onClick={() => {
                onApply!(applyEdits(src, d.fix!.edits), d.file);
                setApplied(true);
              }}
            >
              Godkänn och ändra koden
            </button>
          )}
        </div>
      )}
    </section>
  );
}
