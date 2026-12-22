import { useState } from 'react';
import { playSound } from '../../lib/sound';
import { assessByRules, VERDICT_LABEL, type Assessment, type Rubric } from '../../intel/rubric';

const TONE = { ratt: 'good', delvis: 'partial', fel: 'bad', osaker: 'partial' } as const;

/** Visar bedömningen av ett svar med egna ord. Den räknas aldrig in i kunskapsnivån. */
export function AssessmentView({ a, rubric, model }: { a: Assessment; rubric: Rubric; model?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`feedback ${TONE[a.verdict]}`} role="status">
      <div className="title">{VERDICT_LABEL[a.verdict]}</div>
      {a.verdict === 'osaker' && <p className="small">Reglerna kände inte igen svaret. Det kan ändå vara rätt. Jämför med modellsvaret själv, eller skriv om det med fler av orden från lektionen.</p>}
      {a.misconceptions.map((m) => (
        <p key={m.label} className="small">
          <strong>{m.label}.</strong> {m.why}
        </p>
      ))}
      {a.understood.length > 0 && <p className="small">Finns med: {a.understood.join(', ')}.</p>}
      {a.missing.length > 0 && a.verdict !== 'osaker' && <p className="small">Hittades inte: {a.missing.join(', ')}.</p>}
      {open ? (
        <>
          <p className="small">
            <strong>Så kan man säga:</strong> {model ?? rubric.model}
          </p>
          <p className="small">
            <strong>Fundera vidare:</strong> {rubric.followUp}
          </p>
        </>
      ) : (
        <button className="link small" onClick={() => setOpen(true)}>
          Visa modellsvar
        </button>
      )}
      <p className="fine">
        Regelbaserad bedömning, ingen AI. Den letar efter idéerna i svaret, inte stavning. {a.confidence >= 0.7 ? 'Ganska säker.' : 'Osäker, lita mer på din egen jämförelse.'} Påverkar inte din kunskapsnivå.
      </p>
    </div>
  );
}

export function AnswerBox({ rubric, label, model, minRows = 3, onAssessed }: { rubric: Rubric; label: string; model?: string; minRows?: number; onAssessed?: (a: Assessment, text: string) => void }) {
  const [text, setText] = useState('');
  const [a, setA] = useState<{ a: Assessment; n: number } | null>(null);
  return (
    <div>
      <label className="field">
        <span>{label}</span>
        <textarea rows={minRows} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)} style={{ fontFamily: 'var(--font)' }} />
      </label>
      <button
        className="btn"
        disabled={text.trim().length < 3}
        onClick={() => {
          const r = assessByRules(rubric, text);
          setA((o) => ({ a: r, n: (o?.n ?? 0) + 1 }));
          playSound(r.verdict === 'ratt' ? 'ratt' : r.verdict === 'fel' ? 'fel' : 'delvis');
          onAssessed?.(r, text);
        }}
      >
        Bedöm mitt svar
      </button>
      {a && <AssessmentView key={a.n} a={a.a} rubric={rubric} model={model} />}
    </div>
  );
}
