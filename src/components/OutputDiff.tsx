// Förväntad och faktisk utskrift. Sida vid sida från 700 px, annars under varandra.
import { diffLines } from '../learning/missionTips';

export function OutputDiff({ expected, actual, contains }: { expected: string; actual: string; contains: boolean }) {
  const d = diffLines(expected, actual);
  return (
    <div className="diff-grid">
      <div className="term">
        <div className="term-bar">förväntat{contains ? ' (de här raderna)' : ''}</div>
        <pre>
          {d.map((l) =>
            l.expected === undefined ? null : (
              <div key={l.n} className={`diff-line${!contains && !l.same ? ' miss' : ''}`}>
                {l.expected || ' '}
              </div>
            ),
          )}
        </pre>
      </div>
      <div className="term">
        <div className="term-bar">ditt program</div>
        <pre>
          {actual.trim() === '' ? (
            <span className="muted">(ingen output)</span>
          ) : (
            d.map((l) =>
              l.actual === undefined ? null : (
                <div key={l.n} className={`diff-line${!contains && !l.same ? ' bad' : ''}`}>
                  {l.actual || ' '}
                </div>
              ),
            )
          )}
        </pre>
      </div>
    </div>
  );
}
