// Säkerhetskopia av framstegen. Allt ligger bara på enheten, så appen påminner ibland.
import { localDate } from './dates';
import { exportJson, update, type AppState } from './store';

const TWO_WEEKS = 14 * 86_400_000;

export function needsBackup(s: AppState, now = new Date()): boolean {
  if (s.attempts.length < 30) return false;
  const last = [s.backup?.savedAt, s.backup?.laterAt].filter(Boolean).sort().at(-1);
  return !last || now.getTime() - new Date(last).getTime() > TWO_WEEKS;
}

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Sparar en fil med alla framsteg. På en telefon öppnas delningsmenyn (Spara i Filer), annars laddas
 * filen ned. Returnerar false om användaren stängde menyn.
 */
export async function saveBackup(): Promise<boolean> {
  const name = `codequest-${localDate()}.json`;
  const text = exportJson();
  const file = new File([text], name, { type: 'application/json' });
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
      download(name, text, 'application/json');
    }
  } else download(name, text, 'application/json');
  update((d) => void (d.backup = { ...d.backup, savedAt: new Date().toISOString() }));
  return true;
}
