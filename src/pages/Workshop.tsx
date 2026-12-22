import { useMemo, useState } from 'react';
import { cpp } from '../content/helpers';
import { href, navigate } from '../lib/router';
import { useAppState, type WorkshopFile } from '../lib/store';
import { addProject, looksUnreal, mainName, MAX_FILE_CHARS, parseProject } from '../studio/project';
import { StudioEditor } from './Studio';

const TEMPLATE = cpp`
  #include <iostream>
  #include <string>
  using namespace std;

  int main() {
      cout << "Hej från Studion!" << endl;
      return 0;
  }`;

const UNREAL_TEMPLATE = `// Klistra in Unreal-kod här. Den förklaras och kontrolleras mot vanliga misstag,
// men måste byggas och testas i Unreal Engine.
#include "Enemy.h"

AEnemy::AEnemy()
{
	PrimaryActorTick.bCanEverTick = true;
}

void AEnemy::BeginPlay()
{
	Super::BeginPlay();
}
`;

export function createWorkshopFile(name: string, code = TEMPLATE, stdin = ''): string {
  return addProject({ name, code, stdin });
}

/** Läser in .cpp/.h-filer eller ett exporterat CodeQuest-projekt. */
async function importFiles(list: FileList): Promise<string> {
  const files = [...list];
  const big = files.find((f) => f.size > 4_000_000);
  if (big) throw new Error(`${big.name} är för stor.`);
  const json = files.find((f) => f.name.endsWith('.json'));
  if (json) return addProject(parseProject(await json.text()));
  const code = files.filter((f) => /\.(cpp|cc|h|hpp|txt)$/i.test(f.name));
  if (!code.length) throw new Error('Välj .cpp- eller .h-filer, eller ett exporterat CodeQuest-projekt.');
  const read = await Promise.all(code.slice(0, 30).map(async (f) => ({ name: f.name.replace(/[^A-Za-z0-9_.-]/g, '_').replace(/\.txt$/i, '.cpp'), code: (await f.text()).slice(0, MAX_FILE_CHARS).replace(/\r\n/g, '\n') })));
  const main = read.find((f) => /\bint\s+main\s*\(/.test(f.code)) ?? read[0];
  const rest = read.filter((f) => f !== main);
  return addProject({ name: main.name.replace(/\.\w+$/, ''), code: main.code, mainName: main.name, files: rest, kind: looksUnreal(main.code) ? 'unreal' : 'cpp' });
}

export function WorkshopPage({ id }: { id?: string }) {
  const s = useAppState();
  const [error, setError] = useState('');
  const groups = useMemo(() => {
    const m = new Map<string, WorkshopFile[]>();
    for (const f of s.workshop) m.set(f.folder?.trim() ?? '', [...(m.get(f.folder?.trim() ?? '') ?? []), f]);
    return [...m].sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b, 'sv')));
  }, [s.workshop]);
  if (id) {
    const f = s.workshop.find((x) => x.id === id);
    if (!f)
      return (
        <p>
          Projektet finns inte längre. <a href={href('/kod')}>Till Studion</a>
        </p>
      );
    return <StudioEditor key={id} file={f} />;
  }
  return (
    <div>
      <h1>Studio</h1>
      <p className="muted">Skriv, kör, testa och granska egna program. Allt sparas på enheten.</p>
      <div className="row">
        <button className="btn primary" onClick={() => navigate(`/kod/${createWorkshopFile(`Program ${s.workshop.length + 1}`)}`)}>
          Nytt program
        </button>
        <a className="btn" href={href('/skapa')}>
          Bygg från en beskrivning
        </a>
        <button className="btn" onClick={() => navigate(`/kod/${addProject({ name: 'Unreal-kod', code: UNREAL_TEMPLATE, kind: 'unreal', mainName: 'Enemy.cpp' })}`)}>
          Unreal-kod
        </button>
        <label className="btn">
          Importera
          <input
            type="file"
            multiple
            accept=".cpp,.cc,.h,.hpp,.txt,.json"
            hidden
            onChange={async (e) => {
              const list = e.target.files;
              if (!list?.length) return;
              try {
                navigate(`/kod/${await importFiles(list)}`);
              } catch (x) {
                setError(x instanceof Error ? x.message : 'Filen gick inte att läsa.');
              }
              e.target.value = '';
            }}
          />
        </label>
      </div>
      {error && <p className="banner bad">{error}</p>}
      {s.workshop.length === 0 && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Inga program än</h2>
          <p style={{ marginBottom: 0 }}>Starta ett tomt program, eller beskriv vad du vill ha så byggs det åt dig. När programmet ställer en fråga stannar det och väntar på ditt svar.</p>
        </div>
      )}
      {groups.map(([folder, list]) => (
        <section key={folder}>
          {(folder || groups.length > 1) && <h2>{folder || 'Utan mapp'}</h2>}
          <ul className="list card">
            {list.map((f) => (
              <li key={f.id}>
                <a className="list-link" href={href(`/kod/${f.id}`)}>
                  <span>
                    {f.name}
                    <span className="muted small">
                      {' '}
                      · {f.kind === 'unreal' ? 'Unreal' : mainName(f)}
                      {f.files?.length ? ` och ${f.files.length} ${f.files.length === 1 ? 'fil' : 'filer'} till` : ''}
                    </span>
                  </span>
                  <span className="small muted">{new Date(f.updatedAt).toLocaleDateString('sv-SE')}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
