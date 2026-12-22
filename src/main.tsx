import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, warmPages } from './App';
import { watchForUpdates } from './lib/appUpdate';
import { startSoundUnlock, startTapSounds } from './lib/sound';
import { startStudyTimer } from './lib/studyTime';
import './styles.css';

startStudyTimer();
startSoundUnlock();
startTapSounds();
// Be webbläsaren att inte rensa framstegen när enheten har ont om plats.
void navigator.storage?.persist?.().catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Service worker: appen fungerar offline (utom kompilering, som kräver nätet).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const hadVersion = Boolean(navigator.serviceWorker.controller);
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        watchForUpdates(reg, hadVersion);
        return navigator.serviceWorker.ready;
      })
      .then(() => setTimeout(() => void warmPages(), 4000))
      .catch(() => {});
  });
}
