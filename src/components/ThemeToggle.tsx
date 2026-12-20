import { update } from '../lib/store';
import { useResolvedTheme } from '../lib/theme';

/** Snabbväxling mellan mörkt och ljust läge (sparas i inställningarna). */
export function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const t = useResolvedTheme();
  const next = t === 'dark' ? 'light' : 'dark';
  return (
    <button
      className={withLabel ? 'nav-theme' : 'btn ghost small theme-toggle'}
      onClick={() => update((s) => void (s.settings.theme = next))}
      aria-label={next === 'dark' ? 'Byt till mörkt läge' : 'Byt till ljust läge'}
      title={next === 'dark' ? 'Mörkt läge' : 'Ljust läge'}
    >
      {t === 'dark' ? '☀' : '☾'}
      {withLabel ? (t === 'dark' ? ' Ljust läge' : ' Mörkt läge') : ''}
    </button>
  );
}
