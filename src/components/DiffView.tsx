import { useMemo } from 'react';
import { compactDiff, diffCode } from '../intel/diff';

/** Visar vad som ändras mellan två versioner. Rader med − försvinner, rader med + är nya. */
export function DiffView({ before, after, names }: { before: string; after: string; names?: [string, string] }) {
  const rows = useMemo(() => compactDiff(diffCode(before, after)), [before, after]);
  if (!rows.length) return <p className="small muted">Ingen skillnad.</p>;
  return (
    <div>
      {names && (
        <p className="fine">
          <span className="diff-key del">−</span> {names[0]} <span className="diff-key add">+</span> {names[1]}
        </p>
      )}
      <pre className="diff" role="table" aria-label="Ändringar">
        {rows.map((r, i) =>
          r === null ? (
            <span key={i} className="diff-row gap">
              ···{'\n'}
            </span>
          ) : (
            <span key={i} className={`diff-row ${r.type}`}>
              <span className="diff-no">{r.b ?? r.a}</span>
              <span className="diff-sign">{r.type === 'add' ? '+' : r.type === 'del' ? '−' : ' '}</span>
              {r.text || ' '}
              {'\n'}
            </span>
          ),
        )}
      </pre>
    </div>
  );
}
