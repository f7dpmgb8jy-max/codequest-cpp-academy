import { useEffect, useSyncExternalStore } from 'react';
import { useAppState } from './store';

const mq = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function subscribe(cb: () => void) {
  mq?.addEventListener('change', cb);
  return () => mq?.removeEventListener('change', cb);
}
const systemDark = () => Boolean(mq?.matches);

export function useResolvedTheme(): 'light' | 'dark' {
  const pref = useAppState().settings.theme;
  const sys = useSyncExternalStore(subscribe, systemDark, () => false);
  return pref === 'auto' ? (sys ? 'dark' : 'light') : pref;
}

export function useApplyTheme() {
  const t = useResolvedTheme();
  useEffect(() => {
    document.documentElement.dataset.theme = t;
    const meta = document.querySelectorAll('meta[name="theme-color"]');
    meta.forEach((m) => m.setAttribute('content', t === 'dark' ? '#0d1110' : '#f2efe6'));
  }, [t]);
}
