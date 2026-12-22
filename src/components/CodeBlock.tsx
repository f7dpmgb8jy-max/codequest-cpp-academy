// Statiskt syntaxfärgat kodblock (lezer-parsern från lang-cpp, ingen editor-instans).
import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react';
import { cppLanguage } from '@codemirror/lang-cpp';
import { highlightCode, classHighlighter } from '@lezer/highlight';
import { navigate } from '../lib/router';
import { update } from '../lib/store';
import { wrapProgram } from '../compiler';

export function highlightCpp(code: string): ReactNode[] {
  const tree = cppLanguage.parser.parse(code);
  const out: ReactNode[] = [];
  let k = 0;
  highlightCode(
    code,
    tree,
    classHighlighter,
    (text, classes) => out.push(classes ? <span key={k++} className={classes}>{text}</span> : text),
    () => out.push('\n'),
  );
  return out;
}

export function HighlightedCode({ code, lineNumbers = false, marked = [], lineClass, onLine }: { code: string; lineNumbers?: boolean; marked?: number[]; lineClass?: (n: number) => string; onLine?: (n: number) => void }) {
  const lines = useMemo(() => code.split('\n').map((l) => highlightCpp(l)), [code]);
  if (!lineNumbers) {
    return (
      <pre className="code" tabIndex={0}>
        <code>{highlightCpp(code)}</code>
      </pre>
    );
  }
  return (
    <pre className="code numbered" tabIndex={0}>
      <code>
        {lines.map((l, i) => (
          <span
            key={i}
            className={`ln${marked.includes(i + 1) ? ' marked' : ''}${onLine ? ' clickable' : ''}${lineClass ? ` ${lineClass(i + 1)}` : ''}`}
            onClick={onLine ? () => onLine(i + 1) : undefined}
          >
            <span className="ln-no">{i + 1}</span>
            <span className="ln-code">{l.length ? l : ' '}</span>
            {'\n'}
          </span>
        ))}
      </code>
    </pre>
  );
}

// Laddas först när någon trycker på Förklara.
const ExplainPanel = lazy(() => import('./assist/ExplainPanel').then((m) => ({ default: m.ExplainPanel })));

export function CodeBlock({ code, runnable = true }: { code: string; runnable?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [explain, setExplain] = useState(false);
  const open = () => {
    const id = `ws-${Date.now().toString(36)}`;
    update((s) => {
      s.workshop.unshift({ id, name: 'Från lektion', code: wrapProgram(code), stdin: '', updatedAt: new Date().toISOString() });
    });
    navigate(`/kod/${id}`);
  };
  return (
    <div className="codeblock">
      <HighlightedCode code={code} />
      <div className="codeblock-actions">
        <button
          className="link"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              /* ignoreras */
            }
          }}
        >
          {copied ? 'Kopierat' : 'Kopiera'}
        </button>
        {runnable && (
          <>
            <button className="link" aria-expanded={explain} onClick={() => setExplain(!explain)}>
              {explain ? 'Dölj förklaringen' : 'Förklara'}
            </button>
            <button className="link" onClick={open}>
              Prova i Studion
            </button>
          </>
        )}
      </div>
      {explain && (
        <Suspense fallback={<p className="muted small">Laddar…</p>}>
          <ExplainPanel code={code} />
        </Suspense>
      )}
    </div>
  );
}
