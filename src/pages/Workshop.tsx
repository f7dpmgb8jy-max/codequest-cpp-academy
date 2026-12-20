import { useState } from 'react';
import { update, useAppState, type WorkshopFile } from '../lib/store';
import { href, navigate } from '../lib/router';
import { CodeWorkbench } from '../components/CodeWorkbench';
import { cpp } from '../content/helpers';

const TEMPLATE = cpp`
  #include <iostream>
  #include <string>
  using namespace std;

  int main() {
      cout << "Hej från Kodverkstaden!" << endl;
      return 0;
  }`;

export function createWorkshopFile(name: string, code = TEMPLATE, stdin = ''): string {
  const id = Math.random().toString(36).slice(2, 10);
  const now = new Date().toISOString();
  update((s) => {
    s.workshop.unshift({ id, name, code, stdin, updatedAt: now });
  });
  return id;
}

export function WorkshopPage({ id }: { id?: string }) {
  const s = useAppState();
  if (id) {
    const f = s.workshop.find((x) => x.id === id);
    if (!f) return <p>Filen finns inte.</p>;
    return <FileEditor key={id} file={f} />;
  }
  return (
    <div>
      <h1>Kodverkstad</h1>
      <p className="muted">Fri programmering. Allt sparas på enheten.</p>
      <button className="btn primary" onClick={() => navigate(`/kod/${createWorkshopFile(`Program ${s.workshop.length + 1}`)}`)}>
        Nytt program
      </button>
      <div className="card">
        {s.workshop.length === 0 ? (
          <p className="muted">Inga program än.</p>
        ) : (
          <ul className="list">
            {s.workshop.map((f) => (
              <li key={f.id}>
                <a className="list-link" href={href(`/kod/${f.id}`)}>
                  <span>{f.name}</span>
                  <span className="small muted">{new Date(f.updatedAt).toLocaleDateString('sv-SE')}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function FileEditor({ file }: { file: WorkshopFile }) {
  const [code, setCode] = useState(file.code);
  const [stdin, setStdin] = useState(file.stdin);
  const patch = (p: Partial<WorkshopFile>) =>
    update((s) => {
      const f = s.workshop.find((x) => x.id === file.id);
      if (f) Object.assign(f, p, { updatedAt: new Date().toISOString() });
    });
  return (
    <div>
      <a className="back" href={href('/kod')}>
        ‹ Kodverkstad
      </a>
      <div className="row">
        <input value={file.name} onChange={(e) => patch({ name: e.target.value })} aria-label="Filnamn" style={{ flex: 1, fontWeight: 600 }} />
        <button
          className="btn danger small"
          onClick={() => {
            if (!confirm(`Ta bort "${file.name}"?`)) return;
            update((s) => {
              s.workshop = s.workshop.filter((x) => x.id !== file.id);
            });
            navigate('/kod');
          }}
        >
          Ta bort
        </button>
      </div>
      <CodeWorkbench
        code={code}
        onChange={(v) => {
          setCode(v);
          patch({ code: v });
        }}
        starter={TEMPLATE}
        stdin={stdin}
        onStdinChange={(v) => {
          setStdin(v);
          patch({ stdin: v });
        }}
        minHeight={260}
      />
    </div>
  );
}
