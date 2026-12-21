import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, warmPages } from './App';
import { startSoundUnlock } from './lib/sound';
import { startStudyTimer } from './lib/studyTime';
import './styles.css';

startStudyTimer();
startSoundUnlock();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Service worker: appen fungerar offline (utom kompilering, som kräver nätet).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(() => setTimeout(() => void warmPages(), 4000))
      .catch(() => {});
  });
}
