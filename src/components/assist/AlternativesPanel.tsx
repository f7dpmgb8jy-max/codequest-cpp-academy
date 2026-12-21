import { useMemo, useState } from 'react';
import { runCode } from '../../compiler';
import { alternatives, type Alternative } from '../../intel/alternatives';
import { DiffView } from '../DiffView';

function Row({ a, code, stdin, onApply }: { a: Alternative; code: string; stdin: string; onApply?: (c: string) => void }) {
  const [state, setState] = useState<'' | 'kor' | 'lika' | 'olika' | 'fel'>('');
  async function compare() {
    setState('kor');
    const [x, y] = await Promise.all([runCode({ code, stdin }), runCode({ code: a.code, stdin })]);
    setState(x.phase !== 'run' || y.phase !== 'run' ? 'fel' : x.stdout === y.stdout ? 'lika' : 'olika');
  }
  return (
    <div className="card">
      <strong>{a.title}</strong> <span className="muted small">rad {a.line}</span>
      <p>{a.why}</p>
      <p className="small muted">Att tänka på: {a.tradeoff}</p>
      <DiffView before={code} after={a.code} />
      <div className="row">
        <button className="btn small" onClick={() => void compare()} disabled={state === 'kor'}>
          {state === 'kor' ? 'Kör båda…' : 'Kör båda och jämför'}
        </button>
        {onApply && (
          <button className="btn small" onClick={() => onApply(a.code)}>
            Använd den här
          </button>
        )}
        <span className="small">
          {state === '' && <span className="pill">Inte testad än</span>}
          {state === 'lika' && <span className="pill good">Samma output på riktigt</span>}
          {state === 'olika' && <span className="pill bad">Olika output</span>}
          {state === 'fel' && <span className="pill warn">Gick inte att jämföra</span>}
        </span>
      </div>
    </div>
  );
}

export function AlternativesPanel({ code, stdin, onApply }: { code: string; stdin: string; onApply?: (c: string) => void }) {
  const list = useMemo(() => alternatives(code), [code]);
  return (
    <div>
      <p className="small">Samma program skrivet på ett annat sätt. Omskrivningen görs av fasta regler, och du kan köra båda för att se att de gör samma sak.</p>
      {list.length ? list.map((a) => <Row key={a.title + a.code.length} a={a} code={code} stdin={stdin} onApply={onApply} />) : <p className="muted">Reglerna har inget annat sätt att skriva just den här koden.</p>}
    </div>
  );
}
