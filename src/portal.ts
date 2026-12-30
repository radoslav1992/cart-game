/** The game site this build is for: `gamepix` or `gamedistribution`. Every other build is our own, and has no adverts. */
export type Site = 'gamepix' | 'gamedistribution' | null;
const MODE: string = import.meta.env.MODE;
export const SITE: Site = MODE === 'gamepix' || MODE === 'gamedistribution' ? MODE : null;

/** The parts of GamePix's SDK that the game uses. https://partners.gamepix.com/sdk/doc/javascript */
interface GamePixSdk {
  lifecycle: { loading(percent: number): unknown; loaded(): Promise<unknown>; gameStart(): unknown };
  events: { on(name: 'pause' | 'resume', f: () => void): unknown };
  ads: { interstitial(): Promise<{ success: boolean }> };
}
/** The parts of GameDistribution's SDK that the game uses. https://github.com/GameDistribution/GD-HTML5/wiki/SDK-Implementation */
interface GdSdk { showAd(): Promise<unknown> }
declare global { interface Window { GamePix?: GamePixSdk; gdsdk?: GdSdk; /** Set by the page when GameDistribution's script cannot be loaded. */ GD_BLOCKED?: boolean } }

/** Longest waits, in milliseconds: for the site's script, for an advert to begin, for one to begin when the last one never did, and for one to end. Whatever the site does, the game goes on. */
export const PATIENCE = { script: 3000, begin: 7000, again: 2000, end: 120000 };
const wait = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
/** Nothing in the game depends on what a site answers. */
const quietly = (f: () => unknown): void => { try { f(); } catch { /* see above */ } };

/** The site around the game. If its script is missing or blocked everything still works, only without adverts. */
export class Portal {
  /** True while the site wants the game to stand still, for an advert or for something of its own. */
  held = false;
  onHold: (on: boolean) => void = () => {};
  private first = true; private driven = false; private begin = PATIENCE.begin; private waiting: { on: boolean; done: () => void }[] = [];
  constructor(readonly site: Site) {}

  start(): void {
    if (this.site === 'gamepix') quietly(() => { const { events } = window.GamePix!; events.on('pause', () => this.hold(true)); events.on('resume', () => this.hold(false)); });
    // The page passes these on, because GameDistribution wants its listener in place before its script arrives.
    if (this.site === 'gamedistribution') addEventListener('gd', (e) => { const name = (e as CustomEvent<string>).detail; if (name === 'SDK_GAME_PAUSE') this.hold(true); else if (name === 'SDK_GAME_START' || name === 'SDK_ERROR') this.hold(false); });
  }
  /** How much of the game is there, up to 100. */
  loading(percent: number): void { if (this.site === 'gamepix') quietly(() => window.GamePix!.lifecycle.loading(percent)); }
  /** The menu can be shown. */
  async loaded(): Promise<void> { if (this.site === 'gamepix') try { await Promise.race([window.GamePix!.lifecycle.loaded(), wait(PATIENCE.script)]); } catch { /* see above */ } }
  /** Driving begins. The site wants to hear of the first time. */
  drive(): void { if (this.driven) return; this.driven = true; if (this.site === 'gamepix') quietly(() => window.GamePix!.lifecycle.gameStart()); }

  /** The first press in the menu. GameDistribution wants an advert there, GamePix shows its own before the game opens. */
  welcome(): Promise<void> | null { return this.site === 'gamedistribution' && this.first ? this.advert() : null; }
  /** A pause between two races. The site decides whether there is an advert, and how often. Call this right in the press: phones do not start a video later on. */
  advert(): Promise<void> | null {
    this.first = false; if (!this.site || (this.site === 'gamepix' ? !window.GamePix : window.GD_BLOCKED)) return null;
    return this.show();
  }
  private async show(): Promise<void> {
    if (this.site === 'gamedistribution') for (let t = 0; !window.gdsdk && !window.GD_BLOCKED && t < PATIENCE.script; t += 100) await wait(100);
    const answer = (async () => { try { await (this.site === 'gamepix' ? window.GamePix!.ads.interstitial() : window.gdsdk?.showAd()); } catch { /* no advert this time */ } })();
    const late = await Promise.race([answer, this.until(true), wait(this.begin).then(() => true)]); this.begin = late === true ? PATIENCE.again : PATIENCE.begin;
    await Promise.race([this.until(false), wait(PATIENCE.end)]);
    this.hold(false);
  }
  /** Settles once the game is held, or once it is let go. */
  private until(on: boolean): Promise<void> { return new Promise((done) => { if (this.held === on) done(); else this.waiting.push({ on, done }); }); }
  private hold(on: boolean): void {
    if (on === this.held) return; this.held = on; this.onHold(on);
    const now = this.waiting.filter((w) => w.on === on); this.waiting = this.waiting.filter((w) => w.on !== on); now.forEach((w) => w.done());
  }
}
export const portal = new Portal(SITE);
