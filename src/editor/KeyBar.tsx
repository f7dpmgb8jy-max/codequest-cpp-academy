// Mobil tangentrad med vanliga programmeringstecken. onPointerDown + preventDefault
// gör att editorn behåller fokus så att iPhones tangentbord inte stängs.
import type { CodeEditorHandle } from './CodeEditor';

interface Key {
  label: string;
  text?: string;
  offset?: number;
  action?: 'tab' | 'undo' | 'redo';
  aria?: string;
}

const KEYS: Key[] = [
  { label: '⇥', action: 'tab', aria: 'Tab' },
  { label: '{ }', text: '{}', offset: 1, aria: 'Klammerparenteser' },
  { label: '( )', text: '()', offset: 1, aria: 'Parenteser' },
  { label: ';', text: ';' },
  { label: '"', text: '""', offset: 1, aria: 'Citattecken' },
  { label: "'", text: "''", offset: 1, aria: 'Enkelt citattecken' },
  { label: '<<', text: ' << ' },
  { label: '>>', text: ' >> ' },
  { label: '=', text: '=' },
  { label: '==', text: ' == ' },
  { label: '!', text: '!' },
  { label: '<', text: '<' },
  { label: '>', text: '>' },
  { label: '&&', text: ' && ' },
  { label: '||', text: ' || ' },
  { label: ':', text: ':' },
  { label: '[ ]', text: '[]', offset: 1, aria: 'Hakparenteser' },
  { label: '+', text: '+' },
  { label: '-', text: '-' },
  { label: '*', text: '*' },
  { label: '/', text: '/' },
  { label: '%', text: '%' },
  { label: '#', text: '#' },
  { label: '_', text: '_' },
  { label: ',', text: ', ' },
  { label: '.', text: '.' },
  { label: '↶', action: 'undo', aria: 'Ångra' },
  { label: '↷', action: 'redo', aria: 'Gör om' },
];

export function KeyBar({ editor }: { editor: React.RefObject<CodeEditorHandle | null> }) {
  const press = (k: Key) => (e: React.PointerEvent) => {
    e.preventDefault();
    const ed = editor.current;
    if (!ed) return;
    if (k.action === 'tab') ed.tab();
    else if (k.action === 'undo') ed.undo();
    else if (k.action === 'redo') ed.redo();
    else if (k.text) ed.insert(k.text, k.offset);
  };
  return (
    <div className="keybar" role="toolbar" aria-label="Programmeringstecken">
      {KEYS.map((k) => (
        <button key={k.label} type="button" className="key" onPointerDown={press(k)} aria-label={k.aria ?? k.label} tabIndex={-1}>
          {k.label}
        </button>
      ))}
    </div>
  );
}
