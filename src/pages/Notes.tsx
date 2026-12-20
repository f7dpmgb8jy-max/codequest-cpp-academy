import { useState } from 'react';
import { allNotePages, type NotePage } from '../content/notes';
import { applyNotesImport } from '../learning/notesImport';
import { TOPIC_LABEL, findModule } from '../content';
import { update, useAppState } from '../lib/store';
import { href, useRoute } from '../lib/router';
import { Markdown } from '../components/Markdown';
import { CodeBlock } from '../components/CodeBlock';

export function NotesPage() {
  const s = useAppState();
  const [tab, setTab] = useState<'book' | 'own'>(allNotePages(s).length ? 'book' : 'own');
  return (
    <div>
      <h1>Mina anteckningar</h1>
      <div className="tabs">
        <button className={`btn small${tab === 'book' ? ' active' : ''}`} onClick={() => setTab('book')}>
          Anteckningsboken
        </button>
        <button className={`btn small${tab === 'own' ? ' active' : ''}`} onClick={() => setTab('own')}>
          Egna anteckningar
        </button>
      </div>
      {tab === 'book' ? <Book /> : <OwnNotes />}
    </div>
  );
}

function ImportNotes() {
  const s = useAppState();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // Öppen från start om inga sidor finns; stängs inte av sig själv efter en import.
  const [startOpen] = useState(() => !allNotePages(s).length);
  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    let result: ReturnType<typeof applyNotesImport> | null = null;
    update((d) => {
      result = applyNotesImport(d, text);
    });
    const r = result as ReturnType<typeof applyNotesImport> | null;
    if (r?.ok) setMsg({ ok: true, text: `${r.pages.length} sidor importerades.` });
    else setMsg({ ok: false, text: `${r?.error ?? 'Okänt fel.'} Inget har ändrats.` });
  };
  return (
    <details className="card" open={startOpen}>
      <summary>
        <strong>Importera anteckningsboken</strong>
      </summary>
      <p className="small">
        Välj JSON-filen med dina transkriberade sidor. Filen läses bara på den här enheten och sparas i webbläsarens lagring – den laddas inte upp någonstans och finns inte i
        det publicerade repot. En ny import ersätter tidigare importerade sidor; övriga framsteg påverkas inte.
      </p>
      <input type="file" accept="application/json,.json" onChange={(e) => void onFile(e.target.files?.[0])} />
      {msg && <p className={`banner ${msg.ok ? 'good' : 'bad'}`}>{msg.text}</p>}
      {s.importedNotes.length > 0 && (
        <button
          className="btn danger small"
          onClick={() => {
            if (!confirm('Ta bort de importerade anteckningssidorna från den här enheten?')) return;
            update((d) => void (d.importedNotes = []));
            setMsg(null);
          }}
        >
          Ta bort importerade sidor
        </button>
      )}
    </details>
  );
}

function Book() {
  const s = useAppState();
  const { query } = useRoute();
  const [open, setOpen] = useState<number | null>(() => (query.get('sida') ? Number(query.get('sida')) : null));
  const pages = allNotePages(s);
  if (!pages.length)
    return (
      <div>
        <ImportNotes />
        <div className="card">
          <p className="small">Transkriptionen av din anteckningsbok ingår inte i den publicerade versionen. Importera filen ovan för att se den här, privat på din enhet.</p>
        </div>
      </div>
    );
  return (
    <div>
      <ImportNotes />
      <p className="muted small">Varje sida visar separat: det du skrev, det som rättats och det som lagts till. [?] markerar handstil som var svår att läsa.</p>
      {pages.map((p) => (
        <div key={p.number} className="card">
          <button className="list-link link" style={{ width: '100%', textDecoration: 'none', color: 'inherit', padding: 0 }} onClick={() => setOpen(open === p.number ? null : p.number)}>
            <span>
              <strong>
                Sida {p.number}: {p.title}
              </strong>
              <span className="small muted" style={{ display: 'block' }}>
                {p.topics.map((t) => TOPIC_LABEL[t]).join(', ')} · {p.errors.length} fel i koden · {p.misunderstandings.length} missförstånd
              </span>
            </span>
            <span className="muted">{open === p.number ? '−' : '+'}</span>
          </button>
          {open === p.number && <PageDetail p={p} />}
        </div>
      ))}
    </div>
  );
}

function PageDetail({ p }: { p: NotePage }) {
  return (
    <div>
      <h3>Det du skrev</h3>
      <pre className="output-sample">{p.original}</pre>
      {p.uncertain.length > 0 && (
        <ul className="small muted">
          {p.uncertain.map((u, i) => (
            <li key={i}>Osäker läsning: {u}</li>
          ))}
        </ul>
      )}
      {p.good.length > 0 && (
        <>
          <h3>Det här stämmer</h3>
          <ul>
            {p.good.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </>
      )}
      {p.misunderstandings.length > 0 && (
        <>
          <h3>Missförstånd</h3>
          <ul>
            {p.misunderstandings.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </>
      )}
      {p.errors.length > 0 && (
        <>
          <h3>Fel i koden</h3>
          <ul>
            {p.errors.map((e, i) => (
              <li key={i}>
                <code>{e.what}</code> – {e.why}
              </li>
            ))}
          </ul>
        </>
      )}
      <h3>Rättad version</h3>
      {p.corrected.map((c, i) => (
        <div key={i}>
          <p className="small">
            <strong>{c.title}</strong>
            {c.stdin ? ` (inmatning: ${c.stdin})` : ''}
          </p>
          <CodeBlock code={c.code} />
          {c.output && (
            <>
              <p className="small muted">Utskrift:</p>
              <pre className="output-sample">{c.output}</pre>
            </>
          )}
        </div>
      ))}
      <h3>Tillagt</h3>
      <div className="md">
        <Markdown source={p.added} />
      </div>
      <h3>Vanliga misstag</h3>
      <ul>
        {p.commonMistakes.map((m, i) => (
          <li key={i}>{m}</li>
        ))}
      </ul>
      <div className="row">
        {p.relatedModules.map((m) => (
          <a key={m} className="btn small" href={href(`/modul/${m}`)}>
            Öva: {findModule(m)?.title}
          </a>
        ))}
      </div>
    </div>
  );
}

function OwnNotes() {
  const s = useAppState();
  const [editing, setEditing] = useState<string | null>(null);
  const note = s.notes.find((n) => n.id === editing);
  const patch = (id: string, p: { title?: string; body?: string }) =>
    update((d) => {
      const n = d.notes.find((x) => x.id === id);
      if (n) Object.assign(n, p, { updatedAt: new Date().toISOString() });
    });
  if (note) {
    return (
      <div className="card">
        <button className="link" onClick={() => setEditing(null)}>
          ‹ Alla anteckningar
        </button>
        <label className="field">
          <span>Rubrik</span>
          <input value={note.title} onChange={(e) => patch(note.id, { title: e.target.value })} />
        </label>
        <label className="field">
          <span>Text (Markdown och ```cpp-kodblock fungerar)</span>
          <textarea rows={14} value={note.body} onChange={(e) => patch(note.id, { body: e.target.value })} />
        </label>
        <details>
          <summary className="small">Förhandsvisning</summary>
          <div className="md">
            <Markdown source={note.body} />
          </div>
        </details>
        <button
          className="btn danger small"
          onClick={() => {
            if (!confirm('Ta bort anteckningen?')) return;
            update((d) => void (d.notes = d.notes.filter((n) => n.id !== note.id)));
            setEditing(null);
          }}
        >
          Ta bort
        </button>
      </div>
    );
  }
  return (
    <div>
      <button
        className="btn primary"
        onClick={() => {
          const id = Math.random().toString(36).slice(2, 10);
          const now = new Date().toISOString();
          update((d) => void d.notes.unshift({ id, title: 'Ny anteckning', body: '', createdAt: now, updatedAt: now }));
          setEditing(id);
        }}
      >
        Ny anteckning
      </button>
      <div className="card">
        {s.notes.length === 0 ? (
          <p className="muted">Inga egna anteckningar än.</p>
        ) : (
          <ul className="list">
            {s.notes.map((n) => (
              <li key={n.id}>
                <button className="list-link link" style={{ width: '100%', textDecoration: 'none', color: 'inherit' }} onClick={() => setEditing(n.id)}>
                  <span>{n.title || 'Utan rubrik'}</span>
                  <span className="small muted">{n.updatedAt.slice(0, 10)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
