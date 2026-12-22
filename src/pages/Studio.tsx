// CodeQuest Studio: projekt med flera riktiga filer, flikar, sökning, analys, tester, versioner och
// utbyte med Claude Code. Allt ligger lokalt. Bara Kör och Testa skickar kod till kompilatorn.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { activeBackend, copyForOnlineGdb, runCode, type RunResult } from '../compiler';
import { compareOutput } from '../compiler/grading';
import { readsInput } from '../compiler/interactive';
import { recordCompileErrors } from '../components/CodeWorkbench';
import { Terminal } from '../components/Terminal';
import { AlternativesPanel } from '../components/assist/AlternativesPanel';
import { ErrorHelp } from '../components/assist/ErrorHelp';
import { ExplainPanel } from '../components/assist/ExplainPanel';
import { ReviewPanel } from '../components/assist/ReviewPanel';
import { DiffView } from '../components/DiffView';
import { OutputView } from '../components/OutputView';
import { CodeEditor, type CodeEditorHandle, type Selection } from '../editor/CodeEditor';
import { KeyBar } from '../editor/KeyBar';
import { parse } from '../intel/ast';
import { collectSymbols } from '../intel/symbols';
import { href, navigate } from '../lib/router';
import { flushSave, update, useAppState, type ProjectTest, type WorkshopFile } from '../lib/store';
import { claudeText, type TestReport } from '../studio/claudeText';
import { deleteVersions, listVersions, saveVersion, type Version } from '../studio/history';
import { addProject, downloadProject, fileNameError, mainName, MAX_FILE_CHARS, MAX_FILES, patchProject, projectFiles, runRequest, splitPasted } from '../studio/project';

type Panel = 'output' | 'forklara' | 'granska' | 'alternativ' | 'symboler' | 'tester' | 'versioner' | 'plan' | 'claude';
const PANELS: { id: Panel; label: string }[] = [
  { id: 'output', label: 'Resultat' },
  { id: 'forklara', label: 'Förklara' },
  { id: 'granska', label: 'Granska' },
  { id: 'alternativ', label: 'Annat sätt' },
  { id: 'symboler', label: 'Symboler' },
  { id: 'tester', label: 'Tester' },
  { id: 'versioner', label: 'Versioner' },
  { id: 'plan', label: 'Plan' },
  { id: 'claude', label: 'Claude Code' },
];

/** Samma innehåll som när koden kördes? Annars gäller inte resultatet längre. */
const fingerprint = (p: WorkshopFile) => JSON.stringify([p.code, p.files ?? [], p.stdin]);

export function StudioEditor({ file }: { file: WorkshopFile }) {
  const [p, setP] = useState(file);
  const [open, setOpen] = useState(mainName(file));
  const [panel, setPanel] = useState<Panel>('output');
  const [session, setSession] = useState<{ n: number; project: WorkshopFile } | null>(null);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ r: RunResult; of: string; n: number; stdin?: string } | null>(null);
  const [reports, setReports] = useState<{ list: TestReport[]; of: string } | null>(null);
  const [sel, setSel] = useState<Selection | null>(null);
  const [range, setRange] = useState<{ from: number; to: number } | null>(null);
  const [full, setFull] = useState(false);
  const [saved, setSaved] = useState(true);
  const [msg, setMsg] = useState('');
  const editor = useRef<CodeEditorHandle>(null);
  const memory = useRef(new Map<string, unknown>());
  const stop = useRef<AbortController | null>(null);
  const live = useRef(p);
  const panelRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fontSize = useAppState().settings.fontSize;
  const unreal = p.kind === 'unreal';
  live.current = p;

  const save = useCallback(() => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
    const { id, updatedAt: _u, ...rest } = live.current;
    patchProject(id, rest);
    setSaved(true);
  }, []);
  /** Ändringar sparas när man har slutat skriva en stund, så att stora filer inte gör tangentbordet segt. */
  const change = useCallback(
    (patch: Partial<WorkshopFile>) => {
      live.current = { ...live.current, ...patch };
      setP(live.current);
      setSaved(false);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(save, 600);
    },
    [save],
  );
  useEffect(() => {
    const now = () => {
      save();
      flushSave();
    };
    const hidden = () => {
      if (document.visibilityState === 'hidden') now();
    };
    window.addEventListener('pagehide', now);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('pagehide', now);
      document.removeEventListener('visibilitychange', hidden);
      now();
    };
  }, [save]);

  const files = projectFiles(p);
  const current = files.find((f) => f.name === open) ?? files[0];
  const others = p.files ?? [];
  const setCode = useCallback(
    (name: string, code: string) => {
      const c = live.current;
      change(name === mainName(c) ? { code } : { files: (c.files ?? []).map((f) => (f.name === name ? { ...f, code } : f)) });
    },
    [change],
  );
  const snapshot = useCallback((label: string) => saveVersion({ projectId: live.current.id, label, code: live.current.code, files: live.current.files ?? [] }).catch(() => false), []);
  /** Ändringar som appen gör åt dig sparar först en version, så att de alltid går att backa. */
  const applyCode = async (code: string, label: string, name = current.name) => {
    await snapshot(`Före: ${label}`);
    setCode(name, code);
    setMsg('Koden ändrades. Den gamla finns under Versioner.');
  };
  const goTo = (line: number, name?: string) => {
    if (name && name !== open) {
      setOpen(name);
      setTimeout(() => editor.current?.goTo(line), 60);
    } else editor.current?.goTo(line);
  };

  /** Program som läser inmatning körs i ett fönster där man svarar på varje fråga. */
  function start() {
    if (!readsInput(live.current.code, live.current.files)) return void run();
    save();
    setPanel('output');
    setMsg('');
    setResult(null);
    setSession((n) => ({ n: (n?.n ?? 0) + 1, project: live.current }));
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  }

  async function run(stdin = p.stdin) {
    setSession(null);
    save();
    if (stdin !== p.stdin) change({ stdin });
    setPanel('output');
    setRunning(true);
    setMsg('');
    stop.current = new AbortController();
    const target = { ...live.current, stdin };
    const r = await runCode(runRequest(target), stop.current.signal);
    recordCompileErrors(r);
    setResult((old) => ({ r, of: fingerprint(target), n: (old?.n ?? 0) + 1 }));
    setRunning(false);
    // På en telefon hamnar resultatet annars nedanför skärmen.
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
    if (r.phase === 'run') void snapshot('Kördes utan kompileringsfel');
  }

  async function runTests() {
    const tests = p.tests ?? [];
    setRunning(true);
    stop.current = new AbortController();
    const list: TestReport[] = [];
    for (const t of tests) {
      const r = await runCode({ ...runRequest(live.current), stdin: t.stdin }, stop.current.signal);
      if (r.phase !== 'run') {
        setResult((old) => ({ r, of: fingerprint(live.current), n: (old?.n ?? 0) + 1 }));
        if (r.phase === 'compile') recordCompileErrors(r);
        setPanel('output');
        setRunning(false);
        return;
      }
      list.push({ ...t, actual: r.stdout, passed: !r.killed && compareOutput({ ...t, mode: 'exact' }, r.stdout).passed });
      setReports({ list: [...list], of: fingerprint(live.current) });
    }
    setRunning(false);
  }

  const marks = result?.r.phase === 'compile' ? result.r.diagnostics.filter((d) => d.severity === 'error' && (d.file ?? mainName(p)) === current.name).map((d) => d.line) : [];
  const fresh = result?.of === fingerprint(p);
  const showSel = sel && sel.text.trim().length > 1;
  const backend = activeBackend();

  return (
    <div className={`studio${full ? ' full' : ''}`}>
      {!full && (
        <a className="back" href={href('/kod')}>
          ‹ Studio
        </a>
      )}
      <div className="row studio-head">
        <input value={p.name} onChange={(e) => change({ name: e.target.value })} aria-label="Projektets namn" />
        <span className="fine" role="status">
          {saved ? 'Sparat' : 'Sparar…'}
        </span>
      </div>
      <FileTabs p={p} open={current.name} onOpen={setOpen} onChange={change} onSnapshot={snapshot} />
      <div className="row studio-tools" role="toolbar" aria-label="Editorverktyg">
        <button className="btn small" onClick={() => editor.current?.openSearch()}>
          Sök
        </button>
        <button className="btn small" onClick={() => editor.current?.fold(true)}>
          Vik ihop
        </button>
        <button className="btn small" onClick={() => editor.current?.fold(false)}>
          Vik ut
        </button>
        <button className="btn small" aria-label="Mindre text" disabled={fontSize <= 11} onClick={() => update((s) => void (s.settings.fontSize = Math.max(11, fontSize - 1)))}>
          A−
        </button>
        <button className="btn small" aria-label="Större text" disabled={fontSize >= 26} onClick={() => update((s) => void (s.settings.fontSize = Math.min(26, fontSize + 1)))}>
          A+
        </button>
        <button className="btn small" onClick={() => setFull(!full)}>
          {full ? 'Stäng helskärm' : 'Helskärm'}
        </button>
      </div>
      <CodeEditor
        key={current.name}
        ref={editor}
        value={current.code}
        onChange={(v) => setCode(current.name, v)}
        errorLines={marks}
        minHeight={full ? 200 : 280}
        maxHeight={full ? '46vh' : '64vh'}
        tools
        onSelect={setSel}
        memory={{ key: current.name, store: memory.current }}
        ariaLabel={`Kod i ${current.name}`}
      />
      <KeyBar editor={editor} />
      {showSel && (
        <div className="selection-bar">
          <span className="small">
            Rad {sel.fromLine}
            {sel.toLine > sel.fromLine ? `–${sel.toLine}` : ''} markerad
          </span>
          <button
            className="btn small primary"
            onClick={() => {
              setRange({ from: sel.fromLine, to: sel.toLine });
              setPanel('forklara');
            }}
          >
            Förklara markerad kod
          </button>
        </div>
      )}
      {!unreal && (
        <details className="stdin-box" open={p.stdin.length > 0}>
          <summary>Skriv alla svar i förväg (stdin)</summary>
          <textarea value={p.stdin} onChange={(e) => change({ stdin: e.target.value })} rows={3} placeholder="Behövs bara om du vill köra om samma svar flera gånger. Annars frågar programmet dig." autoCapitalize="off" autoCorrect="off" spellCheck={false} />
          <button className="btn small" disabled={running || !p.stdin.trim()} onClick={() => void run()}>
            Kör med de här svaren
          </button>
        </details>
      )}
      <div className="toolbar">
        {unreal ? (
          <button className="btn primary" onClick={() => setPanel('granska')}>
            Kontrollera
          </button>
        ) : running ? (
          <button className="btn" onClick={() => stop.current?.abort()}>
            Stoppa
          </button>
        ) : (
          <button className="btn primary" onClick={start}>
            Kör ▶
          </button>
        )}
        <button className="btn" onClick={() => void snapshot('Sparad av dig').then((ok) => setMsg(ok ? 'Versionen är sparad.' : 'Inget har ändrats sedan den senaste versionen.'))}>
          Spara version
        </button>
        <ProjectMenu p={p} onChange={change} />
      </div>
      <p className="fine">
        {unreal ? 'Unreal-kod skickas ingenstans och kan inte kompileras här.' : `Körs via ${backend.name} (${backend.host}). Projektets .cpp- och .h-filer skickas dit när du trycker Kör.`} {msg}
      </p>

      <div className="tabs" role="tablist" aria-label="Verktyg">
        {PANELS.filter((x) => !unreal || !['output', 'alternativ', 'tester'].includes(x.id)).map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={panel === x.id}
            className={`btn small${panel === x.id ? ' active' : ''}`}
            onClick={() => {
              setPanel(x.id);
              if (x.id !== 'forklara') setRange(null);
            }}
          >
            {x.label}
          </button>
        ))}
      </div>
      <div className="studio-panel" ref={panelRef}>
        {panel === 'output' && !unreal && (
          <>
            {session && (
              <Terminal
                key={session.n}
                code={session.project.code}
                files={runRequest(session.project).files}
                onClose={() => setSession(null)}
                onUnsupported={() => void run()}
                onResult={(r, answers) => {
                  recordCompileErrors(r);
                  setResult((old) => ({ r, of: fingerprint(session.project), n: (old?.n ?? 0) + 1, stdin: answers.join('\n') }));
                  if (r.phase !== 'run') setSession(null);
                  else void snapshot('Kördes utan kompileringsfel');
                }}
              />
            )}
            {running && <div className="output muted">Kompilerar och kör…</div>}
            {!running && !session && !result && <p className="muted small">Tryck Kör för att se programmets output här.</p>}
            {!running && result && (
              <>
                {!fresh && <p className="fine">Koden har ändrats sedan den här körningen.</p>}
                {!session && <OutputView result={result.r} plain />}
                <ErrorHelp key={result.n} result={result.r} code={p.code} stdin={result.stdin ?? p.stdin} files={others} onApply={(c, f) => void applyCode(c, 'rättningsförslag', f ?? mainName(p))} onGoTo={(l, f) => goTo(l, f ?? mainName(p))} />
              </>
            )}
          </>
        )}
        {panel === 'forklara' && (
          <>
            {range && (
              <button className="link small" onClick={() => setRange(null)}>
                Förklara hela filen i stället
              </button>
            )}
            <ExplainPanel code={current.code} range={range} onGoTo={goTo} unreal={unreal} />
          </>
        )}
        {panel === 'granska' && (
          <ReviewPanel
            code={current.code}
            result={fresh ? result!.r : null}
            onGoTo={goTo}
            onApply={(c) => void applyCode(c, 'granskningsförslag')}
            onTest={(v) => void run(v)}
            onRun={() => void run()}
            unreal={unreal}
          />
        )}
        {panel === 'alternativ' && <AlternativesPanel code={current.code} stdin={p.stdin} onApply={(c) => void applyCode(c, 'annat sätt')} />}
        {panel === 'symboler' && <Outline code={current.code} onGoTo={goTo} />}
        {panel === 'tester' && <Tests p={p} running={running} reports={reports?.of === fingerprint(p) ? reports.list : null} onChange={change} onRun={() => void runTests()} />}
        {panel === 'versioner' && (
          <Versions
            p={p}
            onRestore={async (v) => {
              await snapshot('Före återställning');
              memory.current.clear();
              change({ code: v.code, files: v.files });
              if (!v.files.some((f) => f.name === open)) setOpen(mainName(p));
              setMsg('Versionen är återställd. Den du hade nyss finns kvar i listan.');
            }}
          />
        )}
        {panel === 'plan' && <Plan p={p} onChange={change} />}
        {panel === 'claude' && <ClaudePanel p={p} result={fresh ? result!.r : null} tests={reports?.of === fingerprint(p) ? reports.list : []} onImport={async (list) => {
          await snapshot('Före import från Claude');
          const main = mainName(live.current);
          const next = [...(live.current.files ?? [])];
          for (const f of list) {
            if (f.name === main) continue;
            const i = next.findIndex((x) => x.name === f.name);
            if (i >= 0) next[i] = f;
            else next.push(f);
          }
          change({ files: next, ...(list.find((f) => f.name === main) ? { code: list.find((f) => f.name === main)!.code } : {}) });
          setMsg('Filerna är införda. Granska och kör dem innan du litar på dem.');
          setPanel('granska');
        }} />}
      </div>
    </div>
  );
}

function FileTabs({ p, open, onOpen, onChange, onSnapshot }: { p: WorkshopFile; open: string; onOpen: (n: string) => void; onChange: (c: Partial<WorkshopFile>) => void; onSnapshot: (l: string) => Promise<boolean> }) {
  const [form, setForm] = useState<'' | 'ny' | 'namn'>('');
  const [name, setName] = useState('');
  const files = projectFiles(p);
  const main = mainName(p);
  const taken = files.map((f) => f.name).filter((n) => form !== 'namn' || n !== open);
  const error = name ? fileNameError(name, taken) : null;
  function submit() {
    if (!name || error) return;
    if (form === 'ny') {
      const h = /\.(h|hpp)$/.test(name);
      onChange({ files: [...(p.files ?? []), { name, code: h ? '#pragma once\n\n' : p.files?.some((f) => f.name === name.replace(/\.cpp$/, '.h')) ? `#include "${name.replace(/\.cpp$/, '.h')}"\n\n` : '' }] });
    } else if (open === main) onChange({ mainName: name });
    else onChange({ files: (p.files ?? []).map((f) => (f.name === open ? { ...f, name } : f)) });
    onOpen(name);
    setForm('');
    setName('');
  }
  return (
    <>
      <div className="file-tabs" role="tablist" aria-label="Filer">
        {files.map((f) => (
          <button key={f.name} role="tab" aria-selected={open === f.name} className={open === f.name ? 'active' : ''} onClick={() => onOpen(f.name)}>
            {f.name}
          </button>
        ))}
        {files.length < MAX_FILES && (
          <button
            aria-label="Ny fil"
            onClick={() => {
              setForm(form === 'ny' ? '' : 'ny');
              setName('');
            }}
          >
            + Fil
          </button>
        )}
      </div>
      {form === '' ? (
        <div className="row fine file-actions">
          <button
            className="link"
            onClick={() => {
              setForm('namn');
              setName(open);
            }}
          >
            Byt namn
          </button>
          {open !== main && (
            <button
              className="link"
              onClick={() => {
                if (!confirm(`Ta bort ${open} ur projektet? En version sparas först.`)) return;
                void onSnapshot(`Före: ta bort ${open}`).then(() => {
                  onChange({ files: (p.files ?? []).filter((f) => f.name !== open) });
                  onOpen(main);
                });
              }}
            >
              Ta bort filen
            </button>
          )}
        </div>
      ) : (
        <form
          className="row file-actions"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value.trim())} placeholder="Enemy.h" aria-label="Filnamn" autoCapitalize="off" autoCorrect="off" autoFocus style={{ flex: 1, minWidth: 140 }} />
          <button className="btn small primary" disabled={!name || Boolean(error)}>
            {form === 'ny' ? 'Skapa' : 'Byt namn'}
          </button>
          <button type="button" className="btn small" onClick={() => setForm('')}>
            Avbryt
          </button>
          {error && <p className="fine bad-text">{error}</p>}
          {form === 'namn' && <p className="fine">Kom ihåg att ändra #include-raderna som använder namnet.</p>}
        </form>
      )}
    </>
  );
}

function ProjectMenu({ p, onChange }: { p: WorkshopFile; onChange: (c: Partial<WorkshopFile>) => void }) {
  return (
    <details className="menu">
      <summary className="btn">Projekt</summary>
      <div className="menu-body card">
        <label className="field">
          <span>Mapp</span>
          <input value={p.folder ?? ''} onChange={(e) => onChange({ folder: e.target.value.slice(0, 40) })} placeholder="Till exempel Spel" />
        </label>
        <button className="btn block" onClick={() => downloadProject(p, 'zip')}>
          Exportera som zip
        </button>
        {!p.files?.length && (
          <button className="btn block" onClick={() => downloadProject(p, 'fil')}>
            Exportera {mainName(p)}
          </button>
        )}
        <button className="btn block" onClick={() => downloadProject(p, 'json')}>
          Exportera för CodeQuest
        </button>
        {p.kind !== 'unreal' && !p.files?.length && (
          <button
            className="btn block"
            onClick={async () => {
              await copyForOnlineGdb(p.code);
              window.open('https://www.onlinegdb.com/online_c++_compiler', '_blank', 'noopener');
            }}
          >
            Kopiera och öppna OnlineGDB
          </button>
        )}
        <button
          className="btn block"
          onClick={() => navigate(`/kod/${addProject({ ...p, name: `${p.name} (kopia)` })}`)}
        >
          Skapa en kopia
        </button>
        <button
          className="btn block danger"
          onClick={() => {
            if (!confirm(`Ta bort "${p.name}" och alla dess versioner? Det går inte att ångra.`)) return;
            navigate('/kod');
            // Efter att editorn har stängts, annars sparas projektet tillbaka.
            setTimeout(() => {
              update((s) => void (s.workshop = s.workshop.filter((x) => x.id !== p.id)));
              void deleteVersions(p.id).catch(() => {});
            }, 100);
          }}
        >
          Ta bort projektet
        </button>
      </div>
    </details>
  );
}

function Outline({ code, onGoTo }: { code: string; onGoTo: (l: number) => void }) {
  const symbols = useMemo(() => collectSymbols(parse(code)).filter((s) => ['funktion', 'struct', 'class', 'enum'].includes(s.kind) || (s.kind === 'variabel' && s.global) || s.kind === 'medlem'), [code]);
  if (!symbols.length) return <p className="muted small">Filen har inga funktioner eller egna typer än.</p>;
  return (
    <ul className="notes-list compact">
      {symbols.map((s, i) => (
        <li key={i} style={{ paddingLeft: s.owner ? 18 : 0 }}>
          <button className="line-btn" onClick={() => onGoTo(s.line)}>
            rad {s.line}
          </button>{' '}
          <code>
            {s.name}
            {s.kind === 'funktion' ? '()' : ''}
          </code>{' '}
          <span className="muted small">
            {s.kind}
            {s.kind === 'funktion' && s.endLine ? `, ${s.endLine - s.line + 1} rader` : s.type ? `, ${s.type}` : ''}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Tests({ p, running, reports, onChange, onRun }: { p: WorkshopFile; running: boolean; reports: TestReport[] | null; onChange: (c: Partial<WorkshopFile>) => void; onRun: () => void }) {
  const tests = p.tests ?? [];
  const set = (i: number, t: Partial<ProjectTest>) => onChange({ tests: tests.map((x, j) => (j === i ? { ...x, ...t } : x)) });
  const ok = reports?.filter((r) => r.passed).length ?? 0;
  return (
    <div>
      <p className="small">Skriv vad programmet får in och vad det ska skriva ut. Alla tester körs med den riktiga kompilatorn.</p>
      {reports && (
        <p>
          <span className={`pill ${ok === tests.length ? 'good' : 'bad'}`}>
            {ok} av {reports.length} godkända
          </span>
          {reports.length < tests.length && ` (${tests.length - reports.length} kvar)`}
        </p>
      )}
      {tests.map((t, i) => (
        <div className="card test-card" key={i}>
          <div className="row">
            <input value={t.name} onChange={(e) => set(i, { name: e.target.value })} aria-label="Testets namn" style={{ flex: 1 }} />
            {reports?.[i] && <span className={`pill ${reports[i].passed ? 'good' : 'bad'}`}>{reports[i].passed ? 'Godkänt' : 'Underkänt'}</span>}
            <button className="btn small danger" onClick={() => onChange({ tests: tests.filter((_, j) => j !== i) })}>
              Ta bort
            </button>
          </div>
          <div className="grid2">
            <label className="field">
              <span>Inmatning</span>
              <textarea rows={3} value={t.stdin} onChange={(e) => set(i, { stdin: e.target.value })} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
            </label>
            <label className="field">
              <span>Förväntad output</span>
              <textarea rows={3} value={t.expected} onChange={(e) => set(i, { expected: e.target.value })} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
            </label>
          </div>
          {reports?.[i] && !reports[i].passed && <DiffView before={t.expected} after={reports[i].actual.trimEnd()} names={['förväntat', 'programmets output']} />}
        </div>
      ))}
      <div className="row">
        <button className="btn" onClick={() => onChange({ tests: [...tests, { name: `Test ${tests.length + 1}`, stdin: p.stdin, expected: '' }] })} disabled={tests.length >= 20}>
          Nytt test
        </button>
        <button className="btn primary" onClick={onRun} disabled={!tests.length || running}>
          {running ? 'Testar…' : 'Kör alla tester'}
        </button>
      </div>
    </div>
  );
}

function Versions({ p, onRestore }: { p: WorkshopFile; onRestore: (v: Version) => Promise<void> }) {
  const [list, setList] = useState<Version[] | null>(null);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const load = useCallback(() => {
    listVersions(p.id).then(setList, () => setError(true));
  }, [p.id]);
  useEffect(load, [load]);
  if (error) return <p className="banner warn">Versionshistoriken går inte att läsa i den här webbläsaren (privat läge?). Koden sparas ändå som vanligt.</p>;
  if (!list) return <p className="muted">Laddar…</p>;
  return (
    <div>
      <p className="small">En version sparas när programmet har kört och innan appen ändrar något åt dig. De 40 senaste finns kvar, bara på den här enheten.</p>
      {!list.length && <p className="muted">Inga versioner än.</p>}
      <ul className="notes-list">
        {list.map((v) => {
          const files = [{ name: mainName(p), code: v.code }, ...v.files];
          const now = projectFiles(p);
          return (
            <li key={v.id}>
              <div className="spread">
                <span>
                  <strong>{new Date(v.at).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' })}</strong> <span className="muted small">{v.label}</span>
                </span>
                <span className="row">
                  <button className="btn small" aria-expanded={open === v.id} onClick={() => setOpen(open === v.id ? null : v.id)}>
                    Jämför
                  </button>
                  <button
                    className="btn small"
                    onClick={() => {
                      if (confirm('Återställ den här versionen? Det du har nu sparas först som en egen version.')) void onRestore(v).then(load);
                    }}
                  >
                    Återställ
                  </button>
                </span>
              </div>
              {open === v.id &&
                [...new Set([...files, ...now].map((f) => f.name))].map((n) => {
                  const a = files.find((f) => f.name === n)?.code ?? '';
                  const b = now.find((f) => f.name === n)?.code ?? '';
                  return a === b ? null : (
                    <div key={n}>
                      <p className="fine">{n}</p>
                      <DiffView before={a} after={b} names={['då', 'nu']} />
                    </div>
                  );
                })}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const PLAN_TEMPLATE = `Mål: 
Vad spelaren gör: 
Data (variabler, structs): 
Funktioner: 
Steg:
1. 
Gränsfall att testa: `;

function Plan({ p, onChange }: { p: WorkshopFile; onChange: (c: Partial<WorkshopFile>) => void }) {
  return (
    <div>
      <label className="field">
        <span>Plan och pseudokod. Följer inte med när du kör, bara i Claude-texten om du väljer det.</span>
        <textarea rows={9} value={p.plan ?? ''} onChange={(e) => onChange({ plan: e.target.value })} style={{ fontFamily: 'var(--font)' }} />
      </label>
      {!p.plan && (
        <button className="btn small" onClick={() => onChange({ plan: PLAN_TEMPLATE })}>
          Fyll i en mall
        </button>
      )}
      <label className="field">
        <span>Dokumentation. Blir LASMIG.md i zip-exporten.</span>
        <textarea rows={6} value={p.docs ?? ''} onChange={(e) => onChange({ docs: e.target.value })} style={{ fontFamily: 'var(--font)' }} />
      </label>
    </div>
  );
}

function ClaudePanel({ p, result, tests, onImport }: { p: WorkshopFile; result: RunResult | null; tests: TestReport[]; onImport: (f: { name: string; code: string }[]) => Promise<void> }) {
  const [want, setWant] = useState('');
  const [learn, setLearn] = useState(true);
  const [plan, setPlan] = useState(true);
  const [copied, setCopied] = useState('');
  const [paste, setPaste] = useState('');
  const text = useMemo(() => claudeText(p, { change: want, result, tests, includePlan: plan, learn }), [p, want, result, tests, plan, learn]);
  const incoming = useMemo(() => (paste.trim() ? splitPasted(paste.slice(0, MAX_FILE_CHARS)) : []), [paste]);
  const now = projectFiles(p);
  return (
    <div>
      <h3>Skicka till Claude Code</h3>
      <p className="small">Appen anropar inte Claude. Den bygger en text som du själv kopierar till Claude Code.</p>
      <label className="field">
        <span>Vad vill du ha gjort?</span>
        <textarea rows={3} value={want} onChange={(e) => setWant(e.target.value)} placeholder="Till exempel: spelaren ska kunna dricka en läkedryck under striden." style={{ fontFamily: 'var(--font)' }} />
      </label>
      <label className="row small">
        <input type="checkbox" checked={learn} onChange={(e) => setLearn(e.target.checked)} style={{ width: 'auto' }} /> Be om ledtrådar först, inte färdig kod
      </label>
      <label className="row small">
        <input type="checkbox" checked={plan} onChange={(e) => setPlan(e.target.checked)} style={{ width: 'auto' }} /> Ta med plan och dokumentation
      </label>
      {!result && p.kind !== 'unreal' && <p className="fine">Kör koden först, så följer det verkliga resultatet med.</p>}
      <button
        className="btn primary"
        onClick={async () => {
          setCopied((await copyForOnlineGdb(text)) ? 'Kopierat.' : 'Kunde inte kopiera. Markera texten nedan.');
          setTimeout(() => setCopied(''), 2500);
        }}
      >
        Kopiera uppdraget
      </button>{' '}
      <span className="small" role="status">
        {copied}
      </span>
      <details>
        <summary>Visa texten ({text.length} tecken)</summary>
        <pre className="raw">{text}</pre>
      </details>
      <h3>Ta in kod från Claude</h3>
      <p className="small">Klistra in svaret. Du ser vad som ändras innan något införs, och en version av din kod sparas först.</p>
      <textarea rows={5} value={paste} onChange={(e) => setPaste(e.target.value)} aria-label="Klistra in kod" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      {incoming.map((f) => (
        <div key={f.name}>
          <p className="small">
            <code>{f.name}</code> {now.some((x) => x.name === f.name) ? 'ändras' : 'är ny'}
          </p>
          <DiffView before={now.find((x) => x.name === f.name)?.code ?? ''} after={f.code} names={['din kod', 'inklistrad']} />
        </div>
      ))}
      {incoming.length > 0 && (
        <button className="btn primary" onClick={() => void onImport(incoming).then(() => setPaste(''))}>
          Godkänn och för in {incoming.length === 1 ? 'filen' : `${incoming.length} filer`}
        </button>
      )}
    </div>
  );
}
