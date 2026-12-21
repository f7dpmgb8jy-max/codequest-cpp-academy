import { useMemo, useState } from 'react';
import type { RunResult } from '../../compiler';
import { applyEdits, type Finding } from '../../intel/analyze';
import { metrics, MODE_LABEL, review, type ReviewMode } from '../../intel/review';
import { lessonFor } from '../../intel/retrieve';
import { analyzeUnreal } from '../../intel/unrealCode';
import { masteryLevel, skillProfile } from '../../learning/profile';
import { href } from '../../lib/router';
import { useAppState } from '../../lib/store';
import { DiffView } from '../DiffView';
import { LineButton } from './ExplainPanel';

interface Props {
  code: string;
  /** Resultatet av att ha kört exakt den här koden, annars null. */
  result: RunResult | null;
  onGoTo?: (line: number) => void;
  onApply?: (code: string) => void;
  onTest?: (stdin: string) => void;
  onRun?: () => void;
  unreal?: boolean;
}

function FindingRow({ f, code, onGoTo, onApply, hintFirst }: { f: Finding; code: string; onGoTo?: (l: number) => void; onApply?: (c: string) => void; hintFirst: boolean }) {
  const [open, setOpen] = useState(!hintFirst);
  const [fix, setFix] = useState(false);
  return (
    <li>
      <LineButton n={f.line} onGoTo={onGoTo} /> <strong>{f.title}</strong>
      {open ? <div>{f.text}</div> : null}
      <div className="small">
        <em>Fråga dig:</em> {f.hint}
      </div>
      <div className="row small">
        {!open && (
          <button className="link" onClick={() => setOpen(true)}>
            Förklara
          </button>
        )}
        {open && f.fix && (
          <button className="link" onClick={() => setFix(!fix)}>
            {fix ? 'Dölj förslaget' : 'Visa förslag'}
          </button>
        )}
      </div>
      {fix && f.fix && (
        <>
          <DiffView before={code} after={applyEdits(code, f.fix)} />
          {onApply && (
            <button className="btn small" onClick={() => onApply(applyEdits(code, f.fix!))}>
              Godkänn ändringen
            </button>
          )}
        </>
      )}
    </li>
  );
}

export function ReviewPanel({ code, result, onGoTo, onApply, onTest, onRun, unreal }: Props) {
  const s = useAppState();
  const [mode, setMode] = useState<ReviewMode>('pedagogisk');
  const prof = useMemo(() => skillProfile(s), [s]);
  const r = useMemo(() => review(code, result, mode, (t) => masteryLevel(prof[t])), [code, result, mode, prof]);
  const u = useMemo(() => (unreal ? analyzeUnreal(code) : null), [code, unreal]);
  const next = r.next ? lessonFor(r.next) : null;
  if (u)
    return (
      <div>
        <p className="banner warn">Unreal-kod kan inte kompileras i appen. Kontrollen nedan letar bara efter vanliga misstag. Koden måste byggas och testas i Unreal Engine.</p>
        {u.findings.length ? (
          <ul className="notes-list">
            {u.findings.map((f, i) => (
              <li key={i}>
                <LineButton n={f.line} onGoTo={onGoTo} /> <span className={`pill ${f.severity === 'fel' ? 'bad' : 'warn'}`}>{f.severity === 'fel' ? 'Fel' : 'Risk'}</span> <strong>{f.title}</strong>
                <div>{f.text}</div>
              </li>
            ))}
          </ul>
        ) : (
          <p>Inga av de vanliga misstagen hittades. Det betyder inte att koden kompilerar.</p>
        )}
      </div>
    );
  const group = (title: string, list: Finding[], tone: string, empty?: string) =>
    list.length || empty ? (
      <>
        <h3>
          {title} {list.length > 0 && <span className={`pill ${tone}`}>{list.length}</span>}
        </h3>
        {list.length ? (
          <ul className="notes-list">
            {list.map((f) => (
              <FindingRow key={f.rule + f.line} f={f} code={code} onGoTo={onGoTo} onApply={onApply} hintFirst={mode === 'pedagogisk'} />
            ))}
          </ul>
        ) : (
          <p className="small muted">{empty}</p>
        )}
      </>
    ) : null;
  return (
    <div>
      <div className="steps-row" role="group" aria-label="Typ av granskning">
        {(Object.keys(MODE_LABEL) as ReviewMode[]).map((m) => (
          <button key={m} className={`btn small${mode === m ? ' active' : ''}`} aria-pressed={mode === m} onClick={() => setMode(m)}>
            {MODE_LABEL[m]}
          </button>
        ))}
      </div>
      <p>
        <span className={`pill ${r.compiled === 'ja' ? 'good' : r.compiled === 'nej' ? 'bad' : 'warn'}`}>{r.compiled === 'ja' ? 'Kompilerar' : r.compiled === 'nej' ? 'Kompilerar inte' : 'Inte kompilerad'}</span> {r.compileText}{' '}
        {r.compiled === null && onRun && (
          <button className="link" onClick={onRun}>
            Kör nu
          </button>
        )}
      </p>
      {group('Fel', r.errors, 'bad', 'Reglerna hittade inga säkra fel.')}
      {group('Risker', r.risks, 'warn')}
      {group('Kan förbättras (valfritt)', r.improvements, 'accent')}
      {r.areas.length > 0 && (
        <>
          <h3>Per område</h3>
          <ul className="notes-list compact">
            {r.areas.map((a) => (
              <li key={a.name}>
                <strong>{a.name}:</strong> {a.text}
              </li>
            ))}
          </ul>
        </>
      )}
      {r.tests.length > 0 && (
        <>
          <h3>Testfall värda att prova</h3>
          <ul className="notes-list compact">
            {r.tests.map((t) => (
              <li key={t.why}>
                {t.why}{' '}
                {t.stdin && onTest && (
                  <button className="link small" onClick={() => onTest(t.stdin!)}>
                    Använd som inmatning
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {mode === 'djup' && (
        <>
          <h3>Mått</h3>
          <ul className="notes-list compact">
            {metrics(code).map((m) => (
              <li key={m.name}>
                {m.name}: <strong>{m.value}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
      <h3>Begrepp i koden</h3>
      <div className="row">
        {r.concepts.map((c) => (
          <span key={c.id} className={`pill ${c.state === 'saker' ? 'good' : c.state === 'ovar' ? 'accent' : ''}`}>
            {c.label}
            {c.state === 'ny' ? ' (nytt)' : ''}
          </span>
        ))}
      </div>
      {next && (
        <p>
          Nästa steg: <a href={href(next.href)}>{next.label}</a>
        </p>
      )}
      <p className="fine">
        Kontrollen är regelbaserad och gick igenom alla {r.lines} rader. Den hittar vanliga fel men förstår inte vad programmet är tänkt att göra. Att inget hittas betyder inte att koden är felfri.
      </p>
    </div>
  );
}
