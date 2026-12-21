import { useMemo } from 'react';
import { explainCode, STYLE_LABEL, type ExplainStyle } from '../../intel/explainCode';
import { lessonFor } from '../../intel/retrieve';
import { analyzeUnreal } from '../../intel/unrealCode';
import { update, useAppState } from '../../lib/store';
import { href } from '../../lib/router';
import { masteryLevel, skillProfile } from '../../learning/profile';

/** Vad begreppen motsvarar i Unreal, för den stilen. */
const IN_UNREAL: Record<string, string> = {
  cout: 'I Unreal: UE_LOG.', cin: 'I Unreal: Enhanced Input.', string: 'I Unreal: FString.', vector: 'I Unreal: TArray.', while: 'I Unreal: spelloopen finns redan, din kod körs i Tick.', class: 'I Unreal: AActor och UActorComponent.', arv: 'I Unreal: class AEnemy : public ACharacter.', virtual: 'I Unreal: BeginPlay och Tick är virtual.', pekare: 'I Unreal: nästan alla Actors nås med pekare.', struct: 'I Unreal: USTRUCT.', enum: 'I Unreal: UENUM.', map: 'I Unreal: TMap.', lambda: 'I Unreal: timers och delegates.', int: 'I Unreal: int32.', double: 'I Unreal: float eller double.', smart: 'I Unreal: TObjectPtr och TUniquePtr.',
};

export function StylePicker() {
  const style = useAppState().settings.explainStyle;
  return (
    <label className="row small">
      <span>Förklara</span>
      <select value={style} onChange={(e) => update((s) => void (s.settings.explainStyle = e.target.value as ExplainStyle))} style={{ width: 'auto' }}>
        {(Object.keys(STYLE_LABEL) as ExplainStyle[]).map((k) => (
          <option key={k} value={k}>
            {STYLE_LABEL[k].toLowerCase()}
          </option>
        ))}
      </select>
    </label>
  );
}

interface Props {
  code: string;
  /** Bara de här raderna (markerad kod). Resten används för att förstå sammanhanget. */
  range?: { from: number; to: number } | null;
  onGoTo?: (line: number) => void;
  unreal?: boolean;
}

export function ExplainPanel({ code, range, onGoTo, unreal }: Props) {
  const s = useAppState();
  const style = s.settings.explainStyle;
  const x = useMemo(() => explainCode(code, style), [code, style]);
  const terms = useMemo(() => (unreal ? analyzeUnreal(code).terms : []), [code, unreal]);
  const prof = useMemo(() => skillProfile(s), [s]);
  const inRange = (l: number) => !range || (l >= range.from && l <= range.to);
  const notes = x.notes.filter((n) => inRange(n.line));
  const src = code.split('\n');
  const concepts = x.concepts.filter((c) => inRange(c.line));
  const fresh = concepts.filter((c) => masteryLevel(prof[c.topic]) === 0);
  return (
    <div>
      <div className="spread">
        <StylePicker />
        <span className="pill">Byggd av koden, ingen AI</span>
      </div>
      <p className="fine">{range ? `Förklarar rad ${range.from}–${range.to} av ${src.length}.` : `Hela filen är analyserad: ${src.length} rader.`}</p>
      {!range && !unreal && <p>{x.summary}</p>}
      {unreal && terms.filter((t) => inRange(t.line)).length > 0 && (
        <>
          <h3>Unreal i den här koden</h3>
          <ul className="notes-list">
            {terms.filter((t) => inRange(t.line)).map((t) => (
              <li key={t.id}>
                <LineButton n={t.line} onGoTo={onGoTo} /> <code>{t.id}</code> {t.what} <span className="muted">Jämfört med vanlig C++: {t.plain}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <h3>Rad för rad</h3>
      {notes.length ? (
        <ul className="notes-list">
          {notes.map((n, i) => (
            <li key={i}>
              <LineButton n={n.line} onGoTo={onGoTo} /> <code className="ellipsis">{src[n.line - 1]?.trim()}</code>
              <div>{n.text}</div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted small">Här finns ingen instruktion som reglerna känner igen.</p>
      )}
      {concepts.length > 0 && (
        <>
          <h3>Begrepp</h3>
          <div className="chips">
            {concepts.map((c) => {
              const l = lessonFor(c.topic);
              return (
                <a key={c.id} className="chip" href={l ? href(l.href) : undefined} title={c.short}>
                  <strong>{c.label}</strong> <span>{style === 'unreal' && IN_UNREAL[c.id] ? IN_UNREAL[c.id] : c.short}</span>
                </a>
              );
            })}
          </div>
          {fresh.length > 0 && <p className="fine">Nytt för dig enligt kunskapsprofilen: {fresh.map((c) => c.label).join(', ')}.</p>}
        </>
      )}
      {!unreal && x.tweaks.filter((t) => inRange(t.line)).length > 0 && (
        <>
          <h3>Prova att ändra</h3>
          <ul className="notes-list">
            {x.tweaks.filter((t) => inRange(t.line)).map((t, i) => (
              <li key={i}>
                <LineButton n={t.line} onGoTo={onGoTo} /> {t.text}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function LineButton({ n, onGoTo }: { n: number; onGoTo?: (line: number) => void }) {
  return onGoTo ? (
    <button className="line-btn" onClick={() => onGoTo(n)}>
      rad {n}
    </button>
  ) : (
    <span className="line-btn">rad {n}</span>
  );
}
