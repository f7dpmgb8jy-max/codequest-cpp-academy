// Ljudeffekter. Alla ljud är egna små melodier som räknas fram med Web Audio när de spelas,
// så det finns inga ljudfiler att ladda ned och allt fungerar offline.
import { getState } from './store';

export type SoundSetting = 'av' | 'lag' | 'normal';
export type SoundName = 'tryck' | 'par' | 'miss' | 'ratt' | 'delvis' | 'fel' | 'klart' | 'prov';
export const SOUND_NAMES: SoundName[] = ['tryck', 'par', 'miss', 'ratt', 'delvis', 'fel', 'klart', 'prov'];

export interface Tone {
  /** Frekvens i Hz. */
  f: number;
  /** Start i sekunder räknat från att ljudet spelas. */
  at: number;
  dur: number;
  type: OscillatorType;
  gain: number;
}

/** Ton n halvtoner över A4 (440 Hz). */
const note = (n: number) => 440 * 2 ** (n / 12);
/** Rätt i rad höjer rätt-ljudet ett steg i en femtonsskala, upp till detta antal. */
const COMBO_STEPS = [0, 2, 4, 7, 9, 12, 14, 16];

export function tones(name: SoundName, combo = 0): Tone[] {
  switch (name) {
    case 'tryck':
      return [{ f: note(3), at: 0, dur: 0.05, type: 'triangle', gain: 0.08 }];
    case 'par':
      return [
        { f: note(5), at: 0, dur: 0.07, type: 'triangle', gain: 0.16 },
        { f: note(9), at: 0.06, dur: 0.1, type: 'triangle', gain: 0.16 },
      ];
    case 'miss':
      return [{ f: note(-17), at: 0, dur: 0.12, type: 'triangle', gain: 0.22 }];
    case 'ratt': {
      const up = COMBO_STEPS[Math.max(0, Math.min(COMBO_STEPS.length - 1, combo))];
      return [0, 5, 9].map((n, i) => ({ f: note(n + up), at: i * 0.07, dur: i === 2 ? 0.28 : 0.1, type: 'triangle' as const, gain: 0.2 }));
    }
    case 'delvis':
      return [
        { f: note(0), at: 0, dur: 0.1, type: 'triangle', gain: 0.18 },
        { f: note(2), at: 0.1, dur: 0.18, type: 'triangle', gain: 0.18 },
      ];
    case 'fel':
      return [
        { f: note(-10), at: 0, dur: 0.13, type: 'triangle', gain: 0.26 },
        { f: note(-15), at: 0.12, dur: 0.24, type: 'triangle', gain: 0.26 },
      ];
    case 'klart':
      return [-2, 3, 7, 10].map((n, i) => ({ f: note(n), at: i * 0.1, dur: i === 3 ? 0.45 : 0.14, type: 'triangle' as const, gain: 0.2 }));
    case 'prov':
      return [
        ...[-2, 2, 5, 10].map((n, i) => ({ f: note(n), at: i * 0.11, dur: 0.14, type: 'triangle' as const, gain: 0.18 })),
        ...[5, 10, 14].map((n) => ({ f: note(n), at: 0.5, dur: 0.65, type: 'triangle' as const, gain: 0.12 })),
      ];
  }
}

export function volumeOf(v: SoundSetting): number {
  return v === 'av' ? 0 : v === 'lag' ? 0.35 : 1;
}

let ctx: AudioContext | null = null;

function context(): AudioContext | null {
  if (ctx) return ctx;
  const g = globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
  const Ctor = g.AudioContext ?? g.webkitAudioContext;
  if (!Ctor) return null;
  try {
    // Safari: blanda med musik som redan spelas i stället för att pausa den.
    const session = (globalThis.navigator as unknown as { audioSession?: { type: string } } | undefined)?.audioSession;
    if (session) session.type = 'ambient';
    ctx = new Ctor();
  } catch {
    ctx = null;
  }
  return ctx;
}

function schedule(c: AudioContext, list: Tone[], volume: number) {
  const t0 = c.currentTime + 0.01;
  for (const t of list) {
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = t.type;
    osc.frequency.setValueAtTime(t.f, t0 + t.at);
    amp.gain.setValueAtTime(0.0001, t0 + t.at);
    amp.gain.linearRampToValueAtTime(t.gain * volume, t0 + t.at + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + t.at + t.dur);
    osc.connect(amp);
    amp.connect(c.destination);
    osc.onended = () => {
      osc.disconnect();
      amp.disconnect();
    };
    osc.start(t0 + t.at);
    osc.stop(t0 + t.at + t.dur + 0.02);
  }
}

/** Spelar ett ljud om ljud är på. Kastar aldrig: ett ljud får inte kunna stoppa en övning. */
export function playSound(name: SoundName, combo = 0): void {
  const volume = volumeOf(getState().settings.sound);
  if (!volume) return;
  const c = context();
  if (!c) return;
  try {
    const list = tones(name, combo);
    if (c.state === 'running') schedule(c, list, volume);
    else void c.resume().then(() => schedule(c, list, volume), () => undefined);
  } catch {
    /* ljud är aldrig nödvändigt */
  }
}

/** Mobiler tillåter ljud först efter ett tryck, och pausar det när appen varit i bakgrunden. */
export function startSoundUnlock(): void {
  const wake = () => {
    if (!volumeOf(getState().settings.sound)) return;
    const c = context();
    if (c && c.state !== 'running') void c.resume().catch(() => undefined);
  };
  for (const ev of ['touchend', 'click', 'keydown']) window.addEventListener(ev, wake, { capture: true, passive: true });
}
