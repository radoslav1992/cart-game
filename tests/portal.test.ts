import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PATIENCE, Portal, SITE } from '../src/portal';

/** A window with only what the connection to a game site touches. */
let page: EventTarget & Record<string, unknown>;
beforeEach(() => { vi.useFakeTimers(); page = new EventTarget() as typeof page; vi.stubGlobal('window', page); vi.stubGlobal('addEventListener', page.addEventListener.bind(page)); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const say = (name: string): void => { page.dispatchEvent(new CustomEvent('gd', { detail: name })); };
/** Whether a promise has settled by now. */
const watch = (p: Promise<unknown> | null): { done: boolean } => { const seen = { done: false }; void p?.then(() => { seen.done = true; }); return seen; };
const held = (p: Portal): boolean[] => { const all: boolean[] = []; p.onHold = (on) => all.push(on); return all; };

it('does nothing at all in our own build', () => {
  expect(SITE).toBe(null); const p = new Portal(null); p.start(); p.loading(50); p.drive();
  expect(p.welcome()).toBe(null); expect(p.advert()).toBe(null); expect(p.held).toBe(false);
});

it('GameDistribution: one advert before the game, silence until it is over', async () => {
  let shown = 0, end = (): void => {}; page.gdsdk = { showAd: () => { shown++; return new Promise<void>((r) => { end = r; }); } };
  const p = new Portal('gamedistribution'), holds = held(p); p.start();
  const first = watch(p.welcome()); await vi.advanceTimersByTimeAsync(500); say('SDK_GAME_PAUSE'); await vi.advanceTimersByTimeAsync(30000);
  expect(p.held).toBe(true); expect(first.done).toBe(false);
  end(); await vi.advanceTimersByTimeAsync(10); expect(first.done).toBe(false);
  say('SDK_GAME_START'); await vi.advanceTimersByTimeAsync(10); expect(first.done).toBe(true); expect(holds).toEqual([true, false]);
  expect(p.welcome()).toBe(null); expect(shown).toBe(1);
});

it('GameDistribution: a refused, unanswered or endless advert never stops the game', async () => {
  const p = new Portal('gamedistribution'); p.start();
  page.gdsdk = { showAd: () => Promise.reject(new Error('The advertisement was requested too soon.')) };
  const refused = watch(p.advert()); await vi.advanceTimersByTimeAsync(10); expect(refused.done).toBe(true);
  page.gdsdk = { showAd: () => new Promise(() => {}) };
  const silent = watch(p.advert()); await vi.advanceTimersByTimeAsync(PATIENCE.begin + 10); expect(silent.done).toBe(true);
  const next = watch(p.advert()); await vi.advanceTimersByTimeAsync(PATIENCE.again + 10); expect(next.done).toBe(true);
  const endless = watch(p.advert()); say('SDK_GAME_PAUSE'); await vi.advanceTimersByTimeAsync(PATIENCE.end + 10); expect(endless.done).toBe(true); expect(p.held).toBe(false);
  const failed = watch(p.advert()); say('SDK_GAME_PAUSE'); say('SDK_ERROR'); await vi.advanceTimersByTimeAsync(10); expect(failed.done).toBe(true); expect(p.held).toBe(false);
});

it('GameDistribution: waits a little for a slow script, and not at all for a blocked one', async () => {
  const p = new Portal('gamedistribution'); p.start(); let shown = 0;
  const slow = watch(p.welcome()); await vi.advanceTimersByTimeAsync(1000); page.gdsdk = { showAd: () => { shown++; return Promise.resolve(); } }; await vi.advanceTimersByTimeAsync(200); expect(shown).toBe(1); expect(slow.done).toBe(true);
  page.GD_BLOCKED = true; expect(p.advert()).toBe(null);
  delete page.gdsdk; delete page.GD_BLOCKED; const missing = watch(p.advert()); await vi.advanceTimersByTimeAsync(PATIENCE.script + 200); expect(missing.done).toBe(true);
});

it('GamePix: hears of loading and the first race, and stops and starts the game', async () => {
  const told: string[] = [], on: Record<string, () => void> = {};
  page.GamePix = { lifecycle: { loading: (n: number) => told.push(`loading ${n}`), loaded: () => { told.push('loaded'); return Promise.resolve(); }, gameStart: () => told.push('start') }, events: { on: (n: string, f: () => void) => { on[n] = f; } },
    ads: { interstitial: () => { on.pause(); told.push('advert'); return new Promise((r) => { setTimeout(() => { on.resume(); r({ success: true }); }, 15000); }); } } };
  const p = new Portal('gamepix'), holds = held(p); p.start(); p.loading(40); await p.loaded(); expect(p.welcome()).toBe(null); p.drive(); p.drive();
  const between = watch(p.advert()); await vi.advanceTimersByTimeAsync(14000); expect(between.done).toBe(false); expect(p.held).toBe(true);
  await vi.advanceTimersByTimeAsync(2000); expect(between.done).toBe(true); expect(holds).toEqual([true, false]); expect(told).toEqual(['loading 40', 'loaded', 'start', 'advert']);
  // The site may also stop the game for things of its own, and may say so twice.
  on.pause(); on.pause(); expect(p.held).toBe(true); on.resume(); on.resume(); expect(holds).toEqual([true, false, true, false]);
});

it('GamePix: the game opens even without their script, or when it never answers', async () => {
  const p = new Portal('gamepix'); p.start(); p.loading(10); await p.loaded(); p.drive(); expect(p.advert()).toBe(null);
  page.GamePix = { lifecycle: { loaded: () => new Promise(() => {}) } }; const seen = watch(p.loaded()); await vi.advanceTimersByTimeAsync(PATIENCE.script + 10); expect(seen.done).toBe(true);
});
