import { describe, test, expect, vi, afterEach, beforeEach } from 'vitest';
import { SOUND_NAMES, tones, volumeOf } from '../../src/lib/sound';
import { defaultState, migrate } from '../../src/lib/store';

class FakeParam {
  events: [string, number, number][] = [];
  setValueAtTime(v: number, t: number) { this.events.push(['set', v, t]); }
  linearRampToValueAtTime(v: number, t: number) { this.events.push(['lin', v, t]); }
  exponentialRampToValueAtTime(v: number, t: number) { this.events.push(['exp', v, t]); }
}
let contexts: FakeCtx[] = [];
class FakeCtx {
  state = 'suspended';
  currentTime = 1;
  destination = {};
  oscillators: { frequency: FakeParam; start: number }[] = [];
  constructor() { contexts.push(this); }
  resume() { this.state = 'running'; return Promise.resolve(); }
  createGain() { return { gain: new FakeParam(), connect: () => {}, disconnect: () => {} }; }
  createOscillator() {
    const o = { type: 'sine', frequency: new FakeParam(), start: 0, onended: null, connect: () => {}, disconnect: () => {} };
    this.oscillators.push(o as never);
    return { ...o, start: (t: number) => { o.start = t; }, stop: () => {} };
  }
}

describe('ljuddefinitioner', () => {
  test('alla ljud är korta och svaga nog att inte störa', () => {
    for (const n of SOUND_NAMES) {
      const list = tones(n);
      expect(list.length, n).toBeGreaterThan(0);
      for (const t of list) {
        expect(t.at + t.dur, n).toBeLessThanOrEqual(1.3);
        expect(t.gain, n).toBeLessThanOrEqual(0.3);
        expect(t.f, n).toBeGreaterThan(80);
        expect(t.f, n).toBeLessThan(3000);
      }
    }
  });
  test('rätt-ljudet går uppåt, fel-ljudet nedåt', () => {
    const up = tones('ratt');
    const down = tones('fel');
    expect(up[up.length - 1].f).toBeGreaterThan(up[0].f);
    expect(down[down.length - 1].f).toBeLessThan(down[0].f);
  });
  test('rätt-ljudet stiger med antal rätt i rad, men har ett tak', () => {
    expect(tones('ratt', 3)[0].f).toBeGreaterThan(tones('ratt', 0)[0].f);
    expect(tones('ratt', 500)[0].f).toBe(tones('ratt', 7)[0].f);
  });
  test('volym: av är helt tyst, låg är svagare än normal', () => {
    expect(volumeOf('av')).toBe(0);
    expect(volumeOf('lag')).toBeGreaterThan(0);
    expect(volumeOf('lag')).toBeLessThan(volumeOf('normal'));
  });
});

describe('inställning', () => {
  test('ljud är på från början och läggs till i äldre sparfiler utan att annat ändras', () => {
    expect(defaultState().settings.sound).toBe('normal');
    const old = { ...defaultState(), xp: 420 } as ReturnType<typeof defaultState>;
    const { sound: _s, ...rest } = old.settings;
    const m = migrate({ ...old, settings: { ...rest, fontSize: 19 } });
    expect(m.settings.sound).toBe('normal');
    expect(m.settings.fontSize).toBe(19);
    expect(m.xp).toBe(420);
  });
});

describe('uppspelning', () => {
  beforeEach(() => {
    contexts = [];
    vi.resetModules();
  });
  afterEach(() => vi.unstubAllGlobals());

  test('utan Web Audio händer ingenting (inget fel)', async () => {
    const { playSound } = await import('../../src/lib/sound');
    expect(() => playSound('ratt')).not.toThrow();
  });
  test('med ljud av skapas ingen ljudmotor alls', async () => {
    vi.stubGlobal('AudioContext', FakeCtx);
    const { playSound } = await import('../../src/lib/sound');
    const { update } = await import('../../src/lib/store');
    update((s) => void (s.settings.sound = 'av'));
    playSound('ratt');
    expect(contexts).toHaveLength(0);
  });
  test('en pausad ljudmotor väcks innan tonerna schemaläggs, och motorn återanvänds', async () => {
    vi.stubGlobal('AudioContext', FakeCtx);
    const { playSound } = await import('../../src/lib/sound');
    playSound('ratt');
    await Promise.resolve();
    await Promise.resolve();
    expect(contexts).toHaveLength(1);
    expect(contexts[0].state).toBe('running');
    expect(contexts[0].oscillators).toHaveLength(tones('ratt').length);
    playSound('fel');
    expect(contexts).toHaveLength(1);
    expect(contexts[0].oscillators).toHaveLength(tones('ratt').length + tones('fel').length);
  });
});

describe('knappljud', () => {
  // Tar emot händelser som ett fönster gör, utan webbläsare.
  type Handler = (e: unknown) => void;
  const setup = async () => {
    vi.stubGlobal('AudioContext', FakeCtx);
    vi.useFakeTimers();
    const sound = await import('../../src/lib/sound');
    const store = await import('../../src/lib/store');
    const on: Record<string, Handler> = {};
    sound.startTapSounds({ addEventListener: (n: string, h: Handler) => void (on[n] = h) } as never);
    /** Ett element som svarar på de väljare det passar in på. */
    const el = (...match: string[]) => {
      const e = { matches: (q: string) => q.split(', ').some((x) => match.includes(x)), closest: (q: string) => (e.matches(q) ? e : null) };
      return e;
    };
    const click = async (target: unknown, during?: () => void) => {
      on.click({ target });
      during?.();
      vi.runAllTimers();
      await Promise.resolve();
      await Promise.resolve();
      return contexts[0]?.oscillators.length ?? 0;
    };
    return { sound, store, el, click };
  };
  beforeEach(() => {
    contexts = [];
    vi.resetModules();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test('en knapp låter, text bredvid gör det inte', async () => {
    const { el, click } = await setup();
    expect(await click(el())).toBe(0);
    expect(await click(el('button'))).toBe(1);
  });
  test('rätt-ljudet spelas ensamt när samma tryck ger ett svar', async () => {
    const { sound, el, click } = await setup();
    expect(await click(el('button'), () => sound.playSound('ratt'))).toBe(tones('ratt').length);
  });
  test('går att stänga av utan att rätt och fel tystnar', async () => {
    const { sound, store, el, click } = await setup();
    store.update((s) => void (s.settings.tapSound = false));
    expect(await click(el('button'))).toBe(0);
    expect(await click(el('button'), () => sound.playSound('fel'))).toBe(tones('fel').length);
  });
  test('ljud av: helt tyst', async () => {
    const { store, el, click } = await setup();
    store.update((s) => void (s.settings.sound = 'av'));
    expect(await click(el('button'))).toBe(0);
  });
  test('knappljuden är kortare och svagare än rätt och fel', () => {
    for (const n of ['tryck', 'flik', 'val'] as const) {
      expect(Math.max(...tones(n).map((t) => t.at + t.dur))).toBeLessThanOrEqual(0.08);
      expect(Math.max(...tones(n).map((t) => t.gain))).toBeLessThan(tones('ratt')[0].gain / 1.5);
    }
  });
  test('tjänsten svarar inte: inget fel-ljud', async () => {
    const { sound } = await setup();
    sound.playGrade('service');
    expect(contexts).toHaveLength(0);
  });
});
