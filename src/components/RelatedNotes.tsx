// Länkar från en modul till sidor i användarens anteckningsbok (importerade, privata).
import { allNotePages } from '../content/notes';
import { href } from '../lib/router';
import { useAppState } from '../lib/store';

export function RelatedNotes({ moduleId }: { moduleId: string }) {
  const s = useAppState();
  const pages = allNotePages(s).filter((p) => p.relatedModules.includes(moduleId));
  if (!pages.length) return null;
  return (
    <p className="small muted">
      Från din anteckningsbok:{' '}
      {pages.map((p, i) => (
        <span key={p.number}>
          {i > 0 && ', '}
          <a href={href(`/anteckningar?sida=${p.number}`)}>
            sida {p.number} ({p.title})
          </a>
        </span>
      ))}
    </p>
  );
}
