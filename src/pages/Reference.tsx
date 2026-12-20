import { useState } from 'react';
import { REFERENCE } from '../content/reference';
import { findModule } from '../content';
import { href } from '../lib/router';
import { CodeBlock } from '../components/CodeBlock';

export function ReferencePage() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const needle = q.trim().toLowerCase();
  const hits = REFERENCE.filter((e) => !needle || [e.term, ...(e.aliases ?? []), e.what, e.category].some((t) => t.toLowerCase().includes(needle)));
  // Exakta träffar på term eller alias först.
  hits.sort((a, b) => Number([b.term, ...(b.aliases ?? [])].some((t) => t.toLowerCase() === needle)) - Number([a.term, ...(a.aliases ?? [])].some((t) => t.toLowerCase() === needle)));
  return (
    <div>
      <h1>Referensbibliotek</h1>
      <input type="search" placeholder="Sök, t.ex. break, &&, getline, vector" value={q} onChange={(e) => setQ(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      <p className="fine">{hits.length} träffar</p>
      {hits.map((e) => {
        const isOpen = open === e.term || (needle.length > 0 && hits.length <= 2);
        const m = findModule(e.module);
        return (
          <div key={e.term} className="card">
            <button className="list-link link" style={{ width: '100%', textDecoration: 'none', color: 'inherit', padding: 0 }} onClick={() => setOpen(isOpen ? null : e.term)}>
              <span style={{ textAlign: 'left' }}>
                <code>{e.term}</code> <span className="pill">{e.category}</span>
                <span className="small muted" style={{ display: 'block' }}>
                  {e.what}
                </span>
              </span>
              <span className="muted">{isOpen ? '−' : '+'}</span>
            </button>
            {isOpen && (
              <div>
                <p>
                  <strong>När:</strong> {e.when}
                </p>
                <p>
                  <strong>Syntax:</strong>
                </p>
                <pre className="code">{e.syntax}</pre>
                <p>
                  <strong>Vanliga misstag:</strong>
                </p>
                <ul>
                  {e.mistakes.map((x, i) => (
                    <li key={i}>{x}</li>
                  ))}
                </ul>
                <p>
                  <strong>Exempel</strong>
                  {e.stdin ? ` (inmatning: ${e.stdin.replace(/\n/g, ' ')})` : ''}:
                </p>
                <CodeBlock code={e.example} />
                {e.output && <pre className="output-sample">{e.output}</pre>}
                {m && (
                  <a className="small" href={href(`/modul/${m.id}`)}>
                    Lektion: Modul {m.number} – {m.title}
                  </a>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
