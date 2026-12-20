import { TOPIC_LABEL } from '../content';
import type { Topic } from '../content/types';
import { href } from '../lib/router';
import { useAppState } from '../lib/store';
import { DIMENSION_LABEL, DIMENSIONS, masteryLevel, recommendedPath, skillProfile } from '../learning/profile';
import { ExamRunner } from './Exams';

function cls(level: number): string {
  if (level >= 4) return 'pill good';
  if (level >= 2) return 'pill accent';
  if (level >= 1) return 'pill warn';
  return 'pill';
}

export function ProfilePage({ sub }: { sub?: string }) {
  const s = useAppState();
  if (sub === 'diagnos') return <ExamRunner type="diagnostic" refId="diag" backHref="/profil" />;

  const prof = skillProfile(s);
  const topics = (Object.keys(prof) as Topic[]).sort((a, b) => masteryLevel(prof[b]) - masteryLevel(prof[a]));
  const path = recommendedPath(s).slice(0, 5);
  const diagnosed = Object.values(s.topics).some((t) => t?.diagnosed);
  const lessons = Object.keys(s.lessonsDone).length;

  return (
    <div>
      <h1>Kunskapsprofil</h1>
      <p className="muted small">
        Profilen bygger bara på hur du har svarat och löst uppgifter – inte på XP eller lästa lektioner. Varje ämne mäts i fem förmågor från 0 till 5. Ett ämne räknas inte som
        behärskat (nivå 4–5) förrän du har löst praktiska uppgifter själv, utan ledtrådar och utan att visa lösningen.
      </p>

      <div className="card">
        <span className="lbl-head">Rekommenderad väg</span>
        {path.length === 0 ? (
          <p className="small">Alla prioriterade ämnen är på nivå 4 eller högre. Fortsätt med kursen.</p>
        ) : (
          <ol className="small steps">
            {path.map((p) => (
              <li key={p.topic}>
                <a href={href(`/traning?topics=${p.topic}`)}>{TOPIC_LABEL[p.topic]}</a> – {p.reason}
              </li>
            ))}
          </ol>
        )}
        <div className="row">
          <a className="btn" href={href('/profil/diagnos')}>
            {diagnosed ? 'Gör startprovet igen' : 'Gör diagnostiskt startprov'}
          </a>
        </div>
        <p className="fine">Startprovet tar cirka 10–15 minuter och blandar frågor, kodläsning och korta kodsteg. Det påverkar inte XP.</p>
      </div>

      <h2>Förmågor per ämne</h2>
      {topics.length === 0 ? (
        <p className="muted small">Inga resultat än. Gör startprovet eller börja i kursen.</p>
      ) : (
        <div className="table-wrap md">
          <table>
            <thead>
              <tr>
                <th>Ämne</th>
                {DIMENSIONS.map((d) => (
                  <th key={d}>{DIMENSION_LABEL[d]}</th>
                ))}
                <th>Samlat</th>
              </tr>
            </thead>
            <tbody>
              {topics.map((t) => {
                const p = prof[t]!;
                const m = masteryLevel(p);
                return (
                  <tr key={t}>
                    <td>{TOPIC_LABEL[t]}</td>
                    {DIMENSIONS.map((d) => (
                      <td key={d}>
                        <span className={cls(p[d])}>{p[d]}</span>
                      </td>
                    ))}
                    <td>
                      <span className={cls(m)}>{m}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <h2>Inte kunskap</h2>
      <div className="grid">
        <div className="stat">
          <div className="v">{s.xp}</div>
          <div className="l">XP (aktivitet, inte kunskap)</div>
        </div>
        <div className="stat">
          <div className="v">{lessons}</div>
          <div className="l">lästa lektioner</div>
        </div>
      </div>
      <p className="fine">XP och lektioner visar hur mycket du har gjort. Kunskapsprofilen ovan visar vad du faktiskt kan.</p>
    </div>
  );
}
