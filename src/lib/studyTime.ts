// Mäter aktiv studietid: tid räknas bara när appen är synlig OCH användaren har
// interagerat (tryck, tangent, scroll) inom de senaste 90 sekunderna.
import { update } from './store';
import { localDate } from './dates';

const IDLE_LIMIT_MS = 90_000;
const TICK_MS = 15_000;
let lastActivity = Date.now();
let started = false;

export function startStudyTimer() {
  if (started) return;
  started = true;
  const mark = () => {
    lastActivity = Date.now();
  };
  ['pointerdown', 'keydown', 'scroll', 'touchstart', 'input'].forEach((ev) =>
    window.addEventListener(ev, mark, { passive: true, capture: true }),
  );
  setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    if (Date.now() - lastActivity > IDLE_LIMIT_MS) return;
    const day = localDate();
    update((s) => {
      s.studySeconds[day] = (s.studySeconds[day] ?? 0) + TICK_MS / 1000;
    });
  }, TICK_MS);
}
