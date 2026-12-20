// Minimal hash-router: #/sida/param. Fungerar på GitHub Pages utan serverkonfiguration.
import { useSyncExternalStore } from 'react';

function current(): string {
  const h = window.location.hash.replace(/^#/, '');
  return h || '/';
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

export function useRoute(): { path: string; parts: string[]; query: URLSearchParams } {
  const full = useSyncExternalStore(subscribe, current, () => '/');
  const [path, qs] = full.split('?');
  return { path, parts: path.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(qs ?? '') };
}

export function navigate(path: string) {
  window.location.hash = path;
}

export function href(path: string) {
  return `#${path}`;
}
