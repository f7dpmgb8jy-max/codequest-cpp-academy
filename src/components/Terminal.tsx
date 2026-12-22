import { useEffect, useRef, useState } from 'react';
import { runCode, type RunResult, type SourceFile } from '../compiler';
import { classifyResult } from '../compiler/classify';
import { choices, parseSession, RUNTIME, RUNTIME_NAME, sessionStdin, type SessionPart } from '../compiler/interactive';

interface Props {
  code: string;
  files?: SourceFile[];
  /** Programmet är klart, kraschade eller gick inte att kompilera. */
  onResult: (r: RunResult, answers: string[]) => void;
  /** Tillägget som gör programmet interaktivt krockar med koden. Kör på vanligt sätt i stället. */
  onUnsupported: () => void;
  /** Första gången programmet har kompilerats och startat. */
  onStart?: () => void;
  onClose?: () => void;
}

type Status = 'startar' | 'kör' | 'väntar' | 'klar' | 'nätfel';

/** Kör programmet som i ett riktigt fönster: det stannar vid varje fråga och väntar på svar. */
export function Terminal({ code, files = [], onResult, onUnsupported, onStart, onClose }: Props) {
  const [answers, setAnswers] = useState<string[]>([]);
  const [parts, setParts] = useState<SessionPart[]>([]);
  const [status, setStatus] = useState<Status>('startar');
  const [note, setNote] = useState('');
  const [draft, setDraft] = useState('');
  const time = useRef(Math.floor(Date.now() / 1000));
  const stop = useRef<AbortController | null>(null);
  const screen = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const started = useRef(false);
  const running = useRef(false);

  async function play(list: string[], ended = false) {
    stop.current?.abort();
    const ctrl = new AbortController();
    stop.current = ctrl;
    setAnswers(list);
    setNote('');
    setStatus((s) => (s === 'startar' ? s : 'kör'));
    const r = await runCode({ code, files: [...files, { name: RUNTIME_NAME, code: RUNTIME }], stdin: sessionStdin(time.current, ended, list) }, ctrl.signal);
    if (ctrl.signal.aborted) return;
    if (r.phase === 'service' && !r.timedOut) {
      setStatus('nätfel');
      setNote(r.serviceMessage ?? '');
      return;
    }
    const clean: RunResult = { ...r, diagnostics: r.diagnostics.filter((d) => d.file !== RUNTIME_NAME) };
    if (r.phase !== 'run') {
      if (r.phase === 'compile' && (!clean.diagnostics.some((d) => d.severity === 'error') || /multiple definition|conflicting declaration/.test(r.compilerOutput))) return onUnsupported();
      return onResult(clean, list);
    }
    if (!running.current) {
      running.current = true;
      onStart?.();
    }
    const s = parseSession(r.stdout, list);
    setParts(s.parts);
    if (s.waiting) {
      setStatus('väntar');
      // Finns det svarsknappar ska tangentbordet inte lägga sig över dem.
      const last = s.parts.at(-1);
      if (last?.kind !== 'ut' || !choices(last.text).length) requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
      return;
    }
    setStatus('klar');
    const done = { ...clean, stdout: s.parts.map((p) => (p.kind === 'in' ? p.text + '\n' : p.text)).join('') };
    const c = classifyResult(done);
    setNote(c.kind === 'ok' ? `Programmet är klart${r.exitCode ? ` (kod ${r.exitCode})` : ''}.` : `${c.label}: ${c.what}`);
    onResult(done, list);
  }

  useEffect(() => {
    // StrictMode kör effekter två gånger i utveckling. En omgång räcker.
    if (!started.current) {
      started.current = true;
      void play([]);
    }
    return () => {
      if (!import.meta.env.DEV) stop.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const el = screen.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [parts, status]);
  useEffect(() => {
    // På en telefon ligger svarsraden annars bakom flikarna längst ned.
    if (status === 'väntar' || status === 'klar') box.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [status]);

  const send = (v: string) => {
    if (status !== 'väntar') return;
    // Svaret syns direkt, fast programmet hinner svara först om en stund.
    setParts((p) => [...p, { kind: 'in', text: v }]);
    setDraft('');
    void play([...answers, v]);
  };
  const restart = () => {
    time.current = Math.floor(Date.now() / 1000);
    setParts([]);
    setStatus('startar');
    setDraft('');
    void play([]);
  };
  const lastOut = parts.at(-1)?.kind === 'ut' ? parts.at(-1)!.text : '';
  const options = status === 'väntar' ? choices(lastOut) : [];
  const busy = status === 'startar' || status === 'kör';

  return (
    <section ref={box} className="terminal" aria-label="Programmets fönster">
      <header>
        <span className={`dot ${status === 'väntar' ? 'wait' : busy ? 'busy' : status === 'klar' ? '' : 'bad'}`} aria-hidden />
        <span role="status">{{ startar: 'Kompilerar…', kör: 'Kör…', väntar: 'Väntar på ditt svar', klar: 'Klart', nätfel: 'Ingen kontakt' }[status]}</span>
        {onClose && (
          <button className="link" onClick={onClose}>
            Stäng
          </button>
        )}
      </header>
      <div className="screen" ref={screen} tabIndex={0} aria-live="polite">
        {parts.map((p, i) => (p.kind === 'in' ? <span key={i} className="typed">{p.text + '\n'}</span> : <span key={i}>{p.text}</span>))}
        {busy && <span className="cursor" aria-hidden />}
      </div>
      {note && <p className="note">{note}</p>}
      {options.length > 0 && (
        <div className="choices" role="group" aria-label="Svarsalternativ">
          {options.map((o) => (
            <button key={o.value} onClick={() => send(o.value)}>
              <kbd>{o.value}</kbd>
              {o.label && <span>{o.label}</span>}
            </button>
          ))}
        </div>
      )}
      {status !== 'klar' && status !== 'nätfel' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          <input ref={input} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Ditt svar" placeholder={status === 'väntar' ? 'Skriv ditt svar' : ''} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="send" />
          <button className="btn primary" disabled={status !== 'väntar'}>
            Svara
          </button>
        </form>
      )}
      <footer>
        {status === 'nätfel' ? (
          <button className="btn small primary" onClick={() => void play(answers)}>
            Försök igen
          </button>
        ) : (
          <button className={`btn small${status === 'klar' ? ' primary' : ''}`} onClick={restart} disabled={status === 'startar'}>
            Börja om
          </button>
        )}
        <button className="btn small" disabled={!answers.length || busy} onClick={() => void play(answers.slice(0, -1))}>
          Ångra svaret
        </button>
        {status === 'väntar' && (
          <button className="btn small" title="Samma som Ctrl+D: det finns inget mer att läsa" onClick={() => void play(answers, true)}>
            Inget mer att skriva
          </button>
        )}
      </footer>
    </section>
  );
}
