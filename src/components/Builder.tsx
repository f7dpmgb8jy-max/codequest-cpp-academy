// Bygg det du beskriver. Två vägar: Claude (en riktig AI, i användarens egen app) eller byggaren i
// CodeQuest (regler, ingen AI). All kod kompileras på riktigt innan den kallas kompilerad.
import { useMemo, useState } from 'react';
import type { RunResult } from '../compiler';
import { runCode } from '../compiler';
import { TOPIC_LABEL } from '../content';
import { answerText, BUILD_LEVEL, buildPrompt, fixPrompt, newInCode, type BuildLevel } from '../intel/buildPrompt';
import { compose, type Built } from '../intel/compose';
import { knownTopics } from '../learning/needs';
import { navigate } from '../lib/router';
import { useAppState } from '../lib/store';
import { addProject, splitPasted } from '../studio/project';
import { ClaudeButton } from './ClaudeButton';
import { CodeBlock } from './CodeBlock';
import { Markdown } from './Markdown';
import { OutputView } from './OutputView';
import { Terminal } from './Terminal';
import { ExplainPanel } from './assist/ExplainPanel';

const IDEAS = ['Ett textspel i rymden där man väljer A, B eller C', 'Ett quiz om djur med 5 frågor', 'En meny med spela, highscore och avsluta', 'En miniräknare', 'En strid där draken har 80 hp'];
const DRAFT = 'codequest:bygg';

interface Draft {
  text: string;
  level: BuildLevel;
  /** Texten är öppnad i Claude och ett svar väntas. */
  waiting: boolean;
}
/** Sparas, eftersom iPhone kan stänga appen medan man är inne i Claude. */
function loadDraft(): Draft {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT) ?? '') as Partial<Draft>;
    return { text: String(d.text ?? '').slice(0, 1500), level: d.level && d.level in BUILD_LEVEL ? d.level : 'niva', waiting: d.waiting === true };
  } catch {
    return { text: '', level: 'niva', waiting: false };
  }
}

interface Made {
  from: 'app' | 'claude';
  n: number;
  title: string;
  files: { name: string; code: string }[];
  got: string[];
  note?: string;
  about: string;
}

/** De första orden i beskrivningen, utan att klippa mitt i ett ord. */
function titleOf(text: string): string {
  const t = text.trim().split('\n')[0].replace(/^(?:bygg|gör|skapa|en|ett)\s+/i, '');
  const short = t.length > 36 ? t.slice(0, 36).replace(/\s+\S*$/, '').replace(/[^\p{L}\p{N})!?]+$/u, '') : t;
  return short ? short[0].toUpperCase() + short.slice(1) : 'Från Claude';
}

export function Builder() {
  const s = useAppState();
  const known = useMemo(() => knownTopics(s), [s]);
  const [d, setD] = useState(loadDraft);
  const [made, setMade] = useState<Made | null>(null);
  const [none, setNone] = useState(false);
  const [paste, setPaste] = useState('');
  const [msg, setMsg] = useState('');
  const change = (p: Partial<Draft>) => {
    const next = { ...d, ...p };
    setD(next);
    try {
      localStorage.setItem(DRAFT, JSON.stringify(next));
    } catch {
      /* fullt eller privat läge: utkastet finns kvar så länge sidan är öppen */
    }
  };
  const prompt = buildPrompt(d.text, d.level, known);
  const empty = !d.text.trim();

  function local() {
    const b: Built | null = compose(d.text, d.level, known);
    setNone(!b);
    setMade((o) => (b ? { from: 'app', n: (o?.n ?? 0) + 1, title: b.title, files: [{ name: 'main.cpp', code: b.code }], got: b.got, note: b.note, about: '' } : null));
  }
  function receive(answer: string) {
    if (!/\bmain\s*\(/.test(answer)) {
      setMsg(answer.trim() ? 'Det du klistrade in innehåller inget helt C++-program. Kopiera hela svaret eller kodrutan i Claude.' : 'Urklipp är tomt. Kopiera koden i Claude först.');
      return;
    }
    setMsg('');
    setPaste('');
    setNone(false);
    change({ waiting: false });
    const files = splitPasted(answer.slice(0, 200_000));
    const main = files.findIndex((f) => /\bmain\s*\(/.test(f.code));
    if (main > 0) files.unshift(...files.splice(main, 1));
    files[0] = { ...files[0], name: 'main.cpp' };
    setMade((o) => ({ from: 'claude', n: (o?.n ?? 0) + 1, title: titleOf(d.text), files, got: [], about: answerText(answer) }));
  }

  return (
    <>
      <section className="card builder">
        <label className="field">
          <span>Vad vill du bygga?</span>
          <textarea rows={3} maxLength={1500} value={d.text} onChange={(e) => change({ text: e.target.value })} placeholder="Skriv med egna ord. Till exempel: ett textspel där man vaknar på en öde ö och ska bygga en båt." />
        </label>
        {empty && (
          <div className="chips">
            {IDEAS.map((x) => (
              <button type="button" key={x} className="chip" onClick={() => change({ text: x })}>
                {x}
              </button>
            ))}
          </div>
        )}
        <fieldset className="level-pick">
          <legend>Vilken nivå?</legend>
          {(Object.keys(BUILD_LEVEL) as BuildLevel[]).map((k) => (
            <label key={k} className={d.level === k ? 'on' : ''}>
              <input type="radio" name="niva" checked={d.level === k} onChange={() => change({ level: k })} />
              <strong>{BUILD_LEVEL[k].label}</strong>
              <span>{BUILD_LEVEL[k].text}</span>
            </label>
          ))}
        </fieldset>
        <div className="row">
          <ClaudeButton className="btn primary" text={prompt} label="Bygg med Claude" disabled={empty} onOpen={() => change({ waiting: true })} />
          <button className="btn" disabled={empty} onClick={local}>
            Bygg direkt här
          </button>
        </div>
        <p className="fine">
          <strong>Claude</strong> är en riktig AI och bygger det mesta. Din egen Claude-app öppnas med texten ifylld, och inget skickas förrän du trycker där. <strong>Bygg direkt här</strong> är ingen AI. Den klarar textspel, quiz, menyer och ett tiotal andra program.
        </p>
        <details>
          <summary>Visa texten till Claude</summary>
          <pre className="raw">{prompt}</pre>
        </details>
      </section>

      {d.waiting && (
        <section className="card" aria-label="Hämta koden från Claude">
          <h2>Hämta koden</h2>
          <ol className="steps small">
            <li>Tryck på skicka i Claude. Är rutan tom så klistra in, texten är redan kopierad.</li>
            <li>Kopiera hela svaret, eller bara kodrutan.</li>
            <li>Kom tillbaka hit och tryck på knappen.</li>
          </ol>
          <button
            className="btn primary"
            onClick={async () => {
              try {
                receive(await navigator.clipboard.readText());
              } catch {
                setMsg('Appen fick inte läsa urklipp. Håll fingret i rutan nedanför och välj Klistra in.');
              }
            }}
          >
            Klistra in från Claude
          </button>
          <textarea rows={2} value={paste} aria-label="Klistra in svaret från Claude" placeholder="Eller klistra in här" autoCapitalize="off" autoCorrect="off" spellCheck={false} onChange={(e) => (/\bmain\s*\(/.test(e.target.value) ? receive(e.target.value) : setPaste(e.target.value))} />
          {msg && (
            <p className="small" role="status">
              {msg}
            </p>
          )}
          <button className="link small" onClick={() => change({ waiting: false })}>
            Avbryt
          </button>
        </section>
      )}

      {none && (
        <section className="card" role="status">
          <h2>Det klarar inte byggaren här</h2>
          <p>Den förstod inte vad det ska bli, och hittar inte på något. Tryck på Bygg med Claude, som kan bygga det mesta.</p>
        </section>
      )}
      {made && <MadeCard key={made.n} m={made} want={d.text} level={d.level} onFix={() => change({ waiting: true })} />}
    </>
  );
}

function MadeCard({ m, want, level, onFix }: { m: Made; want: string; level: BuildLevel; onFix: () => void }) {
  const s = useAppState();
  const [status, setStatus] = useState<'kollar' | 'ok' | 'fel' | 'okand'>('kollar');
  const [bad, setBad] = useState<RunResult | null>(null);
  const [plain, setPlain] = useState<RunResult | null>(null);
  const [explain, setExplain] = useState(false);
  const all = m.files.map((f) => f.code).join('\n');
  const fresh = useMemo(() => newInCode(all, knownTopics(s)), [all, s]);
  const extra = m.files.slice(1);
  const pill = { kollar: ['Kompileras…', ''], ok: ['Kompilerad', 'good'], fel: ['Kompilerar inte', 'bad'], okand: ['Inte kontrollerad', 'warn'] }[status];
  const settle = (r: RunResult) => {
    if (r.phase === 'run') return setStatus('ok');
    setStatus(r.phase === 'compile' ? 'fel' : 'okand');
    setBad(r);
  };
  return (
    <section className="card">
      <div className="spread">
        <h2 style={{ margin: 0 }}>{m.title}</h2>
        <span className={`pill ${pill[1]}`} role="status">
          {pill[0]}
        </span>
      </div>
      <p className="fine">
        {m.from === 'claude' ? 'Skriven av Claude. Appen har bara kompilerat och kört den.' : `Byggd av regler i appen: ${m.got.join(' · ')}.`} {BUILD_LEVEL[level].label}.
      </p>
      {m.note && <p className="small tip-box">{m.note}</p>}
      {fresh.length > 0 ? (
        <p className="small">
          <strong>Nytt för dig:</strong> {fresh.map((t) => TOPIC_LABEL[t]).join(', ')}.
        </p>
      ) : (
        <p className="small">Allt i koden har du gått igenom.</p>
      )}
      {bad ? (
        <>
          <OutputView result={bad} plain />
          {m.from === 'claude' && bad.phase === 'compile' && <ClaudeButton className="btn primary" text={fixPrompt(want, m.files, bad.compilerOutput)} label="Be Claude rätta felet" onOpen={onFix} />}
        </>
      ) : plain ? (
        <OutputView result={plain} plain />
      ) : (
        <Terminal
          code={m.files[0].code}
          files={extra}
          onStart={() => setStatus('ok')}
          onResult={settle}
          onUnsupported={() =>
            void runCode({ code: m.files[0].code, files: extra, stdin: '' }).then((r) => {
              settle(r);
              if (r.phase === 'run') setPlain(r);
            })
          }
        />
      )}
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn primary" onClick={() => navigate(`/kod/${addProject({ name: m.title, code: m.files[0].code, ...(extra.length ? { files: extra } : {}) })}`)}>
          Öppna i Studion
        </button>
        <button className="btn" aria-expanded={explain} onClick={() => setExplain(!explain)}>
          Förklara koden
        </button>
      </div>
      {explain && <ExplainPanel code={all} />}
      {m.files.map((f) => (
        <details key={f.name} open={m.files.length === 1}>
          <summary>{f.name}</summary>
          <CodeBlock code={f.code} runnable={false} />
        </details>
      ))}
      {m.about && (
        <details open>
          <summary>Claudes förklaring</summary>
          <Markdown source={m.about} runnable={false} />
        </details>
      )}
    </section>
  );
}
