// Snabbövningarna: para ihop, bygg kodraden, hitta felraden, blixtrunda och skriv ur minnet.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BlitzExercise, MatchExercise, RecallExercise, TaplineExercise, TilesExercise } from '../../content/types';
import { blitzScore, firstDifference, matchScore, sameCode, tilesCorrect } from '../../learning/answers';
import { CodeEditor, type CodeEditorHandle } from '../../editor/CodeEditor';
import { KeyBar } from '../../editor/KeyBar';
import { playSound } from '../../lib/sound';
import { rng } from '../../lib/random';
import { HighlightedCode, highlightCpp } from '../CodeBlock';
import { Inline } from '../Markdown';
import type { KindProps } from './bodyTypes';

/** Samma blandning varje gång för samma övning. */
function shuffledFor(id: string, n: number): number[] {
  const seed = id.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 11);
  const idx = Array.from({ length: n }, (_, i) => i);
  const out = rng(seed).shuffle(idx);
  return n > 1 && out.every((v, i) => v === i) ? out.reverse() : out;
}

/** Text på en knapp: kod får färg och smalare indrag så att den ryms på mobilen. */
function Face({ text, code }: { text: string; code?: boolean | 'plain' }) {
  return code ? <code className="face-code">{code === 'plain' ? text : highlightCpp(text.replace(/ {4}/g, '  '))}</code> : <Inline text={text} />;
}

// ---------- Para ihop ----------
export function MatchBody({ ex, exam, submitted, onResult }: KindProps<MatchExercise>) {
  const rights = useMemo(() => shuffledFor(ex.id, ex.pairs.length), [ex.id, ex.pairs.length]);
  const [sel, setSel] = useState<{ side: 'l' | 'r'; i: number } | null>(null);
  /** Vänster index → höger index. I träning läggs bara rätta par in, i prov det du valt. */
  const [links, setLinks] = useState<Record<number, number>>({});
  const [miss, setMiss] = useState<{ l: number; r: number } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const count = Object.keys(links).length;
  const n = ex.pairs.length;
  const ownerOf = (r: number) => Object.keys(links).map(Number).find((l) => links[l] === r);

  useEffect(() => {
    if (!miss) return;
    const t = setTimeout(() => setMiss(null), 700);
    return () => clearTimeout(t);
  }, [miss]);

  function finish(score: number, wrong: number) {
    onResult({
      score,
      title: score === 1 ? 'Alla par rätt!' : exam ? `${n - wrong} av ${n} par rätt.` : `Klart, med ${wrong} felförsök.`,
      detail: exam && score < 1 && (
        <ul className="small">
          {ex.pairs.map((p) => (
            <li key={p.left}>
              <code>{p.left}</code> → {p.right}
            </li>
          ))}
        </ul>
      ),
    });
  }

  function tap(side: 'l' | 'r', i: number) {
    if (submitted) return;
    const taken = side === 'l' ? links[i] !== undefined : ownerOf(i) !== undefined;
    if (taken) {
      if (!exam) return;
      // I prov går det att ångra ett par genom att trycka på det.
      const l = side === 'l' ? i : ownerOf(i)!;
      const rest = { ...links };
      delete rest[l];
      setLinks(rest);
      setSel(null);
      playSound('tryck');
      return;
    }
    if (!sel || sel.side === side) {
      playSound('tryck');
      setMiss(null);
      setSel(sel && sel.i === i ? null : { side, i });
      return;
    }
    const l = side === 'l' ? i : sel.i;
    const r = side === 'r' ? i : sel.i;
    setSel(null);
    if (!exam && l !== r) {
      playSound('miss');
      setMiss({ l, r });
      setMistakes(mistakes + 1);
      return;
    }
    const next = { ...links, [l]: r };
    setLinks(next);
    if (!exam && Object.keys(next).length === n) finish(matchScore(n, mistakes), mistakes);
    else playSound(exam ? 'tryck' : 'par');
  }

  const button = (side: 'l' | 'r', i: number) => {
    const l = side === 'l' ? i : ownerOf(i);
    const linked = l !== undefined && links[l] !== undefined;
    let cls = 'match-item';
    if (submitted && linked) cls += links[l] === l ? ' correct' : ' wrong';
    else if (linked) cls += exam ? ' linked' : ' correct';
    else if (sel?.side === side && sel.i === i) cls += ' selected';
    else if (miss && miss[side] === i) cls += ' wrong shake';
    const no = linked ? Object.keys(links).map(Number).sort((a, b) => a - b).indexOf(l) + 1 : null;
    return (
      <button key={`${side}${i}`} type="button" className={cls} aria-pressed={sel?.side === side && sel.i === i} disabled={submitted || (!exam && linked)} onClick={() => tap(side, i)}>
        {no !== null && <span className="match-no">{no}</span>}
        <span className="match-text">
          <Face text={side === 'l' ? ex.pairs[i].left : ex.pairs[i].right} code={side === 'l' ? ex.leftCode : ex.rightCode} />
        </span>
      </button>
    );
  };

  return (
    <div>
      <p className="fine">Tryck på en ruta till vänster och den som hör ihop till höger. {exam ? 'Tryck på ett par för att ångra.' : ''}</p>
      <div className="match-grid">
        {ex.pairs.map((_, row) => (
          <div className="match-row" key={row}>
            {button('l', row)}
            {button('r', rights[row])}
          </div>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {miss ? 'Inte ett par' : `${count} av ${n} par klara`}
      </p>
      {exam && !submitted && (
        <button
          className="btn primary"
          disabled={count < n}
          onClick={() => {
            const wrong = Object.keys(links).filter((l) => links[Number(l)] !== Number(l)).length;
            finish((n - wrong) / n, wrong);
          }}
        >
          Svara
        </button>
      )}
    </div>
  );
}

// ---------- Bygg kodraden ----------
export function TilesBody({ ex, submitted, onResult }: KindProps<TilesExercise>) {
  const bank = useMemo(() => {
    const all = [...ex.answer, ...ex.distractors];
    return shuffledFor(ex.id, all.length).map((i) => all[i]);
  }, [ex]);
  const [placed, setPlaced] = useState<number[]>([]);
  const row = placed.map((i) => bank[i]);
  const ok = submitted && tilesCorrect(ex, row);
  const take = (i: number) => {
    playSound('tryck');
    setPlaced([...placed, i]);
  };
  const putBack = (i: number) => {
    playSound('tryck');
    setPlaced(placed.filter((x) => x !== i));
  };
  return (
    <div>
      <div className="tiles-frame">
        {ex.before && <HighlightedCode code={ex.before} />}
        <div className={`tiles-row${submitted ? (ok ? ' correct' : ' wrong') : ''}`} aria-label="Din rad">
          {placed.length === 0 && <span className="muted small">Tryck på brickorna i rätt ordning</span>}
          {placed.map((i) => (
            <button key={i} type="button" className="tile" disabled={submitted} onClick={() => putBack(i)}>
              {bank[i]}
            </button>
          ))}
        </div>
        {ex.after && <HighlightedCode code={ex.after} />}
      </div>
      {!submitted && (
        <>
          <div className="tiles-bank" aria-label="Brickor">
            {bank.map((t, i) => (
              <button key={i} type="button" className={`tile${placed.includes(i) ? ' used' : ''}`} disabled={placed.includes(i)} onClick={() => take(i)}>
                {t}
              </button>
            ))}
          </div>
          <div className="row">
            <button
              className="btn primary"
              disabled={!placed.length}
              onClick={() => {
                const right = tilesCorrect(ex, row);
                onResult({
                  score: right ? 1 : 0,
                  title: right ? 'Rätt rad!' : 'Inte riktigt.',
                  detail: !right && (
                    <>
                      <p className="small">Så här ska raden vara:</p>
                      <HighlightedCode code={ex.answer.join(' ')} />
                    </>
                  ),
                });
              }}
            >
              Kontrollera
            </button>
            <button className="btn" disabled={!placed.length} onClick={() => setPlaced([])}>
              Börja om
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ---------- Hitta felraden ----------
export function TaplineBody({ ex, submitted, onResult }: KindProps<TaplineExercise>) {
  const [pick, setPick] = useState<number | null>(null);
  const cls = (n: number) => {
    if (!submitted) return n === pick ? 'picked' : '';
    return n === ex.line ? 'line-good' : n === pick ? 'line-bad' : '';
  };
  return (
    <div className="tapline">
      <HighlightedCode
        code={ex.code}
        lineNumbers
        lineClass={cls}
        onLine={
          submitted
            ? undefined
            : (n) => {
                playSound('tryck');
                setPick(n);
              }
        }
      />
      {ex.stdin && (
        <p className="small">
          Inmatning: <code>{ex.stdin}</code>
        </p>
      )}
      {!submitted && (
        <button
          className="btn primary"
          style={{ marginTop: 8 }}
          disabled={pick === null}
          onClick={() => {
            const ok = pick === ex.line;
            onResult({
              score: ok ? 1 : 0,
              title: ok ? `Rätt! Felet finns på rad ${ex.line}.` : `Inte den raden. Felet finns på rad ${ex.line}.`,
              detail: (
                <>
                  <p className="small">Rad {ex.line} ska vara:</p>
                  <HighlightedCode code={ex.fixed.trim()} />
                </>
              ),
            });
          }}
        >
          {pick === null ? 'Tryck på raden med felet' : `Svara: rad ${pick}`}
        </button>
      )}
    </div>
  );
}

// ---------- Blixtrunda ----------
export function BlitzBody({ ex, exam, submitted, onResult }: KindProps<BlitzExercise>) {
  const [given, setGiven] = useState<boolean[]>([]);
  /** Visar rätt eller fel på det senaste svaret innan nästa påstående. */
  const [showing, setShowing] = useState(false);
  const n = ex.statements.length;
  const i = showing ? given.length - 1 : given.length;
  const st = ex.statements[Math.min(i, n - 1)];
  const lastOk = showing && given[i] === st.answer;

  function finish(all: boolean[]) {
    const wrong = ex.statements.filter((s, k) => all[k] !== s.answer);
    onResult({
      score: blitzScore(ex.statements, all),
      title: wrong.length ? `${n - wrong.length} av ${n} rätt.` : `Alla ${n} rätt!`,
      detail: wrong.length > 0 && (
        <ul className="small">
          {wrong.map((s) => (
            <li key={s.text}>
              <Inline text={s.text} />: <strong>{s.answer ? 'sant' : 'falskt'}</strong>. <Inline text={s.why} />
            </li>
          ))}
        </ul>
      ),
    });
  }

  function answer(v: boolean) {
    const all = [...given, v];
    setGiven(all);
    if (exam) {
      if (all.length === n) finish(all);
      else playSound('tryck');
      return;
    }
    playSound(v === st.answer ? 'par' : 'miss');
    setShowing(true);
  }

  function next() {
    setShowing(false);
    if (given.length === n) finish(given);
  }

  return (
    <div>
      {ex.code && <HighlightedCode code={ex.code} />}
      <div className="blitz-dots" aria-label={`${given.length} av ${n} besvarade`}>
        {ex.statements.map((s, k) => (
          <span key={k} className={k < given.length ? (exam && !submitted ? 'done' : given[k] === s.answer ? 'good' : 'bad') : k === i ? 'now' : ''} />
        ))}
      </div>
      {!submitted && (
        <div className={`blitz-card${showing ? (lastOk ? ' good' : ' bad') : ''}`}>
          <p className="blitz-text">
            <Inline text={st.text} />
          </p>
          {showing ? (
            <div aria-live="polite">
              <p className="small">
                <strong>{lastOk ? 'Rätt.' : `Fel, det är ${st.answer ? 'sant' : 'falskt'}.`}</strong> <Inline text={st.why} />
              </p>
              <button className="btn primary" autoFocus onClick={next}>
                {given.length === n ? 'Visa resultat' : 'Fortsätt'}
              </button>
            </div>
          ) : (
            <div className="blitz-buttons">
              <button className="btn" onClick={() => answer(true)}>
                Sant
              </button>
              <button className="btn" onClick={() => answer(false)}>
                Falskt
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Skriv ur minnet ----------
export function RecallBody({ ex, submitted, onResult, onCode }: KindProps<RecallExercise>) {
  const editor = useRef<CodeEditorHandle>(null);
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState('');
  const [peeks, setPeeks] = useState(0);
  if (!writing) {
    return (
      <div>
        <HighlightedCode code={ex.code} lineNumbers />
        <button className="btn primary" style={{ marginTop: 8 }} onClick={() => setWriting(true)}>
          Dölj koden och skriv
        </button>
      </div>
    );
  }
  function check() {
    onCode(text);
    const ok = sameCode(ex.code, text);
    const d = ok ? null : firstDifference(ex.code, text);
    const many = peeks > 1;
    onResult({
      score: ok ? (many ? 0.7 : 1) : 0,
      title: ok ? (many ? `Rätt, men du tittade ${peeks} gånger. Den kommer tillbaka.` : 'Rätt, ur minnet!') : 'Inte riktigt.',
      detail: d && (
        <>
          <p className="small">
            Första skillnaden, på rad {d.line} i originalet:{' '}
            {d.want === null ? (
              <>
                <code>{d.got}</code> ska inte vara med.
              </>
            ) : d.got === null ? (
              <>
                <code>{d.want}</code> saknas.
              </>
            ) : (
              <>
                du skrev <code>{d.got}</code>, det ska vara <code>{d.want}</code>.
              </>
            )}
          </p>
          <HighlightedCode code={ex.code} lineNumbers />
        </>
      ),
    });
  }
  return (
    <div>
      <CodeEditor ref={editor} value={text} onChange={setText} readOnly={submitted} minHeight={150} autocomplete={false} ariaLabel="Skriv koden ur minnet" />
      {!submitted && (
        <>
          <KeyBar editor={editor} />
          <div className="row">
            <button className="btn primary" disabled={!text.trim()} onClick={check}>
              Kontrollera
            </button>
            <button
              className="btn"
              onClick={() => {
                setPeeks(peeks + 1);
                setWriting(false);
              }}
            >
              Titta igen
            </button>
          </div>
          <p className="fine">Mellanslag och radbrytningar spelar ingen roll. {peeks > 0 && `Du har tittat ${peeks} ${peeks === 1 ? 'gång' : 'gånger'}.`}</p>
        </>
      )}
    </div>
  );
}
