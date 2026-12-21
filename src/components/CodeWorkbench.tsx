import { useRef, useState } from 'react';
import { CodeEditor, type CodeEditorHandle } from '../editor/CodeEditor';
import { KeyBar } from '../editor/KeyBar';
import { activeBackend, copyForOnlineGdb, runCode, type RunResult } from '../compiler';
import { OutputView } from './OutputView';
import { update } from '../lib/store';
import { explainDiagnostic } from '../compiler/explain';
import { ErrorHelp } from './assist/ErrorHelp';

interface Props {
  code: string;
  onChange: (v: string) => void;
  starter?: string;
  stdin: string;
  onStdinChange: (v: string) => void;
  stdinHint?: string;
  /** Extra knappar (t.ex. "Rätta") som visas bredvid Kör. */
  actions?: React.ReactNode;
  /** Resultat som ska visas i stället för senaste egna körningen (t.ex. från rättning). */
  externalResult?: RunResult | null;
  highlightLines?: number[];
  minHeight?: number;
  /** Kodförslag (av i prov). */
  autocomplete?: boolean;
  /** Högsta hjälpnivå just nu, och vad som ska hända när hjälp används. */
  help?: { max: number; onUse: (level: number) => void };
  /** Räkna kompileringsfel i statistiken. Av när koden är trasig med flit. */
  countErrors?: boolean;
}

export function recordCompileErrors(r: RunResult) {
  if (r.phase !== 'compile') return;
  const cats = new Set(r.diagnostics.filter((d) => d.severity === 'error').map((d) => explainDiagnostic(d)?.category ?? 'ovrigt'));
  update((s) => {
    cats.forEach((c) => (s.errorStats[c] = (s.errorStats[c] ?? 0) + 1));
  });
}

export function CodeWorkbench({ code, onChange, starter, stdin, onStdinChange, stdinHint, actions, externalResult, highlightLines, minHeight, autocomplete = true, help, countErrors = true }: Props) {
  const editor = useRef<CodeEditorHandle>(null);
  const [running, setRunning] = useState(false);
  const stop = useRef<AbortController | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [copied, setCopied] = useState('');
  const shown = externalResult ?? result;
  const errorLines = shown?.phase === 'compile' ? shown.diagnostics.filter((d) => d.severity === 'error').map((d) => d.line) : [];
  const backend = activeBackend();

  async function run() {
    setRunning(true);
    setResult(null);
    stop.current = new AbortController();
    const r = await runCode({ code, stdin }, stop.current.signal);
    if (countErrors) recordCompileErrors(r);
    setResult(r);
    setRunning(false);
  }

  async function copy() {
    const ok = await copyForOnlineGdb(code);
    setCopied(ok ? 'Koden är kopierad.' : 'Kunde inte kopiera automatiskt – markera och kopiera själv.');
    setTimeout(() => setCopied(''), 2500);
  }

  async function openGdb() {
    await copyForOnlineGdb(code);
    window.open('https://www.onlinegdb.com/online_c++_compiler', '_blank', 'noopener');
  }

  return (
    <div className="workbench">
      <CodeEditor ref={editor} value={code} onChange={onChange} errorLines={errorLines} highlightLines={highlightLines} minHeight={minHeight} autocomplete={autocomplete} />
      <KeyBar editor={editor} />
      <details className="stdin-box" open={Boolean(stdinHint) || stdin.length > 0}>
        <summary>Inmatning (stdin){stdinHint ? ' – ' + stdinHint : ''}</summary>
        <textarea
          value={stdin}
          onChange={(e) => onStdinChange(e.target.value)}
          rows={3}
          placeholder="Det som programmet läser med cin. Ett värde per rad eller separerade med mellanslag."
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </details>
      <div className="toolbar">
        <button className={actions ? 'btn' : 'btn primary'} onClick={run} disabled={running}>
          {running ? 'Kör…' : 'Kör ▶'}
        </button>
        {running && (
          <button className="btn" onClick={() => stop.current?.abort()}>
            Stoppa
          </button>
        )}
        {actions}
        <button className="btn" onClick={copy}>
          Kopiera
        </button>
        {starter !== undefined && (
          <button
            className="btn"
            onClick={() => {
              if (confirm('Återställ till startkoden? Din nuvarande kod ersätts.')) onChange(starter);
            }}
          >
            Återställ
          </button>
        )}
        <button className="btn ghost" onClick={openGdb} title="Kopierar koden och öppnar OnlineGDB">
          OnlineGDB ↗
        </button>
      </div>
      <p className="fine">
        Körs via {backend.name} ({backend.host}) – koden skickas dit för att kompileras och köras. {copied}
      </p>
      {running && <div className="output muted">Kompilerar och kör…</div>}
      {shown && !running && <OutputView result={shown} plain={autocomplete} />}
      {/* I prov finns ingen felsökningshjälp utöver kompilatorns eget besked. */}
      {shown && !running && autocomplete && <ErrorHelp key={`${shown.durationMs}-${shown.backend}-${shown.compilerOutput.length}`} result={shown} code={code} stdin={stdin} onApply={onChange} onGoTo={(l) => editor.current?.goTo(l)} maxLevel={help?.max} onLevel={help?.onUse} />}
    </div>
  );
}
