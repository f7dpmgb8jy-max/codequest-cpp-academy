import { useRef, useState } from 'react';
import { href } from '../lib/router';
import { TOPIC_LABEL } from '../content';
import type { Topic } from '../content/types';
import { importJson, replaceState, update, useAppState, defaultState, type Settings } from '../lib/store';
import { download, saveBackup } from '../lib/backup';
import { playSound } from '../lib/sound';
import { BACKENDS } from '../compiler/backends';
import { studyReport } from '../learning/session';
import { localDate } from '../lib/dates';

export function SettingsPage() {
  const s = useAppState();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => update((d) => void (d.settings[k] = v));
  const custom = ![15, 30, 45, 60, 90].includes(s.settings.dailyMinutes);

  return (
    <div>
      <h1>Inställningar</h1>

      <div className="card">
        <h2>Mål</h2>
        <label className="field">
          <span>Minuter per studiedag</span>
          <div className="row">
            {[15, 30, 45, 60, 90].map((m) => (
              <button key={m} className={`btn small${s.settings.dailyMinutes === m ? ' primary' : ''}`} onClick={() => set('dailyMinutes', m)}>
                {m}
              </button>
            ))}
            <input type="number" min={5} max={300} style={{ width: 90 }} value={custom ? s.settings.dailyMinutes : ''} placeholder="Eget" onChange={(e) => e.target.value && set('dailyMinutes', Math.max(5, Math.min(300, Number(e.target.value))))} />
          </div>
        </label>
        <label className="field">
          <span>Dagar per vecka</span>
          <select value={s.settings.daysPerWeek} onChange={(e) => set('daysPerWeek', Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="row small">
          <input type="checkbox" style={{ width: 'auto' }} checked={s.settings.showStreak} onChange={(e) => set('showStreak', e.target.checked)} />
          Visa antal studiedagar i rad på Hem
        </label>
        <p className="fine">Bara aktiv tid räknas: appen ska vara öppen och du ska ha gjort något de senaste 90 sekunderna.</p>
      </div>

      <div className="card">
        <h2>Utseende och editor</h2>
        <label className="field">
          <span>Tema</span>
          <select value={s.settings.theme} onChange={(e) => set('theme', e.target.value as Settings['theme'])}>
            <option value="auto">Följ systemet</option>
            <option value="light">Ljust</option>
            <option value="dark">Mörkt</option>
          </select>
        </label>
        <label className="field">
          <span>Textstorlek i editorn: {s.settings.fontSize} px</span>
          <input type="range" min={12} max={22} value={s.settings.fontSize} onChange={(e) => set('fontSize', Number(e.target.value))} style={{ padding: 0 }} />
        </label>
      </div>

      <div className="card">
        <h2>Ljud</h2>
        <div className="row">
          {([['normal', 'På'], ['lag', 'Låg volym'], ['av', 'Av']] as const).map(([v, label]) => (
            <button
              key={v}
              className={`btn small${s.settings.sound === v ? ' primary' : ''}`}
              aria-pressed={s.settings.sound === v}
              onClick={() => {
                set('sound', v);
                playSound('ratt');
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="row small" style={{ marginTop: 10 }}>
          <input type="checkbox" style={{ width: 'auto' }} checked={s.settings.tapSound} disabled={s.settings.sound === 'av'} onChange={(e) => set('tapSound', e.target.checked)} />
          Litet ljud för varje knapp
        </label>
        <p className="fine">Rätt, fel och klart har egna ljud. Hör du inget på iPhone: kontrollera att ljudlöst läge är av.</p>
      </div>

      <div className="card">
        <h2>Kompilator</h2>
        <p className="small">Koden kompileras och körs på riktigt av en extern, gratis tjänst. Din kod skickas dit vid varje körning. Skicka inga personuppgifter eller hemligheter i koden. Om vald tjänst inte svarar provas den andra automatiskt.{' '}
          <a href="https://github.com/f7dpmgb8jy-max/codequest-cpp-academy/blob/main/docs/kompilatorer.md" target="_blank" rel="noopener noreferrer">
            Tjänsternas villkor, vad som sparas och rättningens gränser
          </a>
          .
        </p>
        {BACKENDS.map((b) => (
          <label key={b.id} className="option" style={{ cursor: 'pointer' }}>
            <input type="radio" name="compiler" style={{ width: 'auto', marginTop: 4 }} checked={s.settings.compiler === b.id} onChange={() => set('compiler', b.id as Settings['compiler'])} />
            <span>
              <strong>{b.name}</strong> ({b.host})
              <span className="small muted" style={{ display: 'block' }}>
                {b.description}
              </span>
            </span>
          </label>
        ))}
        <p className="fine">Reserv om båda är nere: knappen OnlineGDB kopierar koden och öppnar OnlineGDB.</p>
      </div>

      <div className="card">
        <h2>Självskattning (startpunkt)</h2>
        <p className="small muted">0–5. Används bara tills övningar och diagnostiskt prov visar din faktiska nivå – en självskattning räcker aldrig för "behärskar".</p>
        <div className="grid">
          {(Object.keys(s.settings.selfAssessment) as Topic[]).map((t) => (
            <label key={t} className="field">
              <span>{TOPIC_LABEL[t]}</span>
              <select value={s.settings.selfAssessment[t]} onChange={(e) => update((d) => void (d.settings.selfAssessment[t] = Number(e.target.value)))}>
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Säkerhetskopia och rapport</h2>
        <p className="small">Allt sparas bara i den här webbläsaren. Spara en kopia då och då. Med Importera flyttar du framstegen till en annan enhet.{s.backup?.savedAt && ` Senaste kopian: ${s.backup.savedAt.slice(0, 10)}.`}</p>
        <div className="row">
          <button className="btn" onClick={() => void saveBackup().then((ok) => ok && setMsg('Kopian är sparad.'))}>
            Spara en kopia
          </button>
          <button className="btn" onClick={() => file.current?.click()}>
            Importera…
          </button>
          <button className="btn" onClick={() => download(`studierapport-${localDate()}.md`, studyReport(s), 'text/markdown')}>
            Ladda ned studierapport
          </button>
          <button
            className="btn"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(studyReport(s));
                setMsg('Rapporten är kopierad – klistra in den hos Claude för feedback på din studieplan.');
              } catch {
                setMsg('Kunde inte kopiera.');
              }
            }}
          >
            Kopiera rapport
          </button>
        </div>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const next = importJson(await f.text());
              if (confirm('Ersätta alla nuvarande framsteg med filens innehåll?')) {
                replaceState(next);
                setMsg('Importen är klar.');
              }
            } catch (err) {
              setMsg((err as Error).message);
            }
            e.target.value = '';
          }}
        />
        {msg && <div className="banner info">{msg}</div>}
      </div>

      <div className="card">
        <h2>AI</h2>
        <p className="small">
          Appen har ingen inbyggd AI och gör inga betalda anrop. Hjälpen bygger på en riktig kompilator och fasta regler. <a href={href('/hjalpen')}>Läs vad som är vad</a>.
        </p>
      </div>

      <div className="card">
        <h2>Återställ</h2>
        <button
          className="btn danger"
          onClick={() => {
            if (confirm('Radera ALLA framsteg, anteckningar och kod på den här enheten? Det går inte att ångra.') && confirm('Är du helt säker?')) replaceState(defaultState());
          }}
        >
          Radera all data
        </button>
      </div>
    </div>
  );
}
