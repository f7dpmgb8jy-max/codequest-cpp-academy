// Mätaren överst i ett pass: hur långt du kommit, rätt i rad och en knapp för att avsluta.
interface Props {
  done: number;
  /** Null = obegränsat pass, då visas ingen mätare. */
  total: number | null;
  label: string;
  combo?: number;
  onQuit?: () => void;
}

export function SessionBar({ done, total, label, combo = 0, onQuit }: Props) {
  return (
    <div className="session-bar">
      <div className="spread">
        <span className="muted small">{label}</span>
        <span className="session-side">
          {combo >= 2 && (
            <span key={combo} className="pill good combo">
              {combo} rätt i rad
            </span>
          )}
          {onQuit && (
            <button className="btn ghost small" onClick={onQuit}>
              Avsluta
            </button>
          )}
        </span>
      </div>
      {total !== null && (
        <div className="bar good" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Framsteg i passet">
          <span style={{ width: `${total ? Math.min(100, (done / total) * 100) : 0}%` }} />
        </div>
      )}
    </div>
  );
}

/** Kort mellanbild innan missarna kommer tillbaka. */
export function RetryIntro({ count, round, onStart, onSkip }: { count: number; round: number; onStart: () => void; onSkip: () => void }) {
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>{round === 1 ? 'Nu tar vi missarna igen' : 'En sista gång'}</h2>
      <p>
        {count === 1 ? 'En uppgift blev inte rätt.' : `${count} uppgifter blev inte rätt.`} Att försöka igen en stund senare är det som gör att det fastnar.
      </p>
      <div className="row">
        <button className="btn primary" onClick={onStart}>
          Försök igen
        </button>
        <button className="btn ghost" onClick={onSkip}>
          Hoppa över
        </button>
      </div>
    </div>
  );
}
