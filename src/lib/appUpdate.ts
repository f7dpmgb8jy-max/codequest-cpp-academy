// Ny version av appen. På iPhone kan appen ligga öppen i dagar utan att laddas om, så den letar efter
// en ny version när man kommer tillbaka och säger till när den är klar att visa.
import { useSyncExternalStore } from 'react';

let ready = false;
const listeners = new Set<() => void>();

export function useUpdateReady(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => ready,
  );
}

/** Startades appen nyss med nät körs redan den nya koden. Då finns inget att säga. */
async function announce() {
  // Bytet syns innan den gamla versionens filer är borttagna. Vänta, annars svarar den gamla.
  const sw = navigator.serviceWorker.controller;
  if (sw && sw.state !== 'activated')
    await new Promise<void>((done) => {
      sw.addEventListener('statechange', () => sw.state === 'activated' && done());
    });
  const running = document.querySelector<HTMLScriptElement>('script[type=module][src]')?.src.split('/').at(-1);
  const page = await fetch('./index.html').then((r) => r.text(), () => '');
  if (!running || !page || page.includes(running)) return;
  ready = true;
  listeners.forEach((l) => l());
}

export function watchForUpdates(reg: ServiceWorkerRegistration, hadVersion: boolean) {
  // Första installationen byter också kontrollant, men då är inget nytt.
  let known = hadVersion;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (known) void announce();
    known = true;
  });
  let last = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || Date.now() - last < 10 * 60_000) return;
    last = Date.now();
    void reg.update().catch(() => {});
  });
}
