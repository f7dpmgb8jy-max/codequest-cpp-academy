import type { RunResult } from '../compiler';
import { classifyResult } from '../compiler/classify';
import { explainDiagnostic, explainRuntime } from '../compiler/explain';

const SHOWN = 20_000;

/** plain: visa bara kompilatorns egna ord. Förklaringen finns då i felsökningshjälpen bredvid. */
export function OutputView({ result, plain = false }: { result: RunResult; plain?: boolean }) {
  if (result.stopped) {
    return (
      <div className="output muted">
        <strong>Stoppad.</strong> {classifyResult(result).what}
      </div>
    );
  }
  if (result.phase === 'service') {
    return (
      <div className="output warn">
        <strong>{result.timedOut ? 'Tidsgränsen löpte ut.' : 'Kunde inte köra koden.'}</strong> {result.serviceMessage}
        <p className="fine">Inget resultat visas eftersom {result.timedOut ? 'tjänsten aldrig svarade' : 'koden inte kompilerades'}. Du kan använda knappen OnlineGDB under tiden.</p>
      </div>
    );
  }
  if (result.phase === 'compile') {
    const errors = result.diagnostics.filter((d) => d.severity === 'error');
    return (
      <div className="output error">
        <strong>{classifyResult(result).label}</strong> <span className="fine">– programmet kördes inte.</span>
        <ul className="diag-list">
          {errors.slice(0, 6).map((d, i) => {
            const ex = explainDiagnostic(d);
            return (
              <li key={i}>
                <div>
                  <span className="pill bad">
                    {d.file ? `${d.file} ` : ''}
                    {d.line > 0 ? `Rad ${d.line}` : 'Länkning'}
                  </span>{' '}
                  <code>{d.message}</code>
                </div>
                {ex && !plain && (
                  <div className="explain">
                    <strong>{ex.title}:</strong> {ex.text}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {errors.length === 0 && <pre className="raw">{result.compilerOutput}</pre>}
        <details>
          <summary>Kompilatorns fullständiga meddelande</summary>
          <pre className="raw">{result.compilerOutput}</pre>
        </details>
        <p className="fine">{plain ? 'Det första felet är oftast viktigast.' : 'Förklaringarna är fördefinierade tolkningar av vanliga felmeddelanden, inte AI. Det första felet är oftast viktigast.'}</p>
      </div>
    );
  }
  const runtime = explainRuntime(result);
  const warnings = result.diagnostics.filter((d) => d.severity === 'warning');
  return (
    <div className={`output${runtime ? ' warn' : ''}`}>
      <div className="output-head">
        <strong>Output</strong>
        <span className="fine">
          {result.backend} · {(result.durationMs / 1000).toFixed(1)} s{result.exitCode !== null ? ` · kod ${result.exitCode}` : ''}
        </span>
      </div>
      <pre className="stdout">{result.stdout.slice(0, SHOWN) || <span className="muted">(ingen output)</span>}</pre>
      {result.stdout.length > SHOWN && <p className="fine">Bara de första {SHOWN.toLocaleString('sv-SE')} tecknen visas.</p>}
      {result.stderr && (
        <>
          <div className="fine">Standard error:</div>
          <pre className="stderr">{result.stderr}</pre>
        </>
      )}
      {runtime && !plain && <p className="explain">{runtime}</p>}
      {warnings.length > 0 && (
        <details>
          <summary>{warnings.length} varning(ar) från kompilatorn</summary>
          <ul className="diag-list">
            {warnings.slice(0, 5).map((d, i) => {
              const ex = explainDiagnostic(d);
              return (
                <li key={i}>
                  <span className="pill">Rad {d.line}</span> <code>{d.message}</code>
                  {ex && <div className="explain">{ex.text}</div>}
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </div>
  );
}
