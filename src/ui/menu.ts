import type { Game, Setup } from '../game';
import { trackOf } from '../game';
import type { Nav } from '../input';
import { portal, SITE } from '../portal';
import { cupKey, save, saved, type Aid, type Quality, type Wheel } from '../save';
import { ITEMS, PACES, POINTS, RACERS, RACER_IDS, type ItemId, type PaceId, type RacerId } from '../sim/config';
import { CHAMPIONS, SPOONS, spoonOf } from '../sim/champions';
import { CUPS, TRACKS, TRACK_IDS, type CupId, type TrackId } from '../sim/tracks';
import { clock, h, img, map, nth, svg } from './dom';
import { Hud } from './hud';

type Mode = 'race' | 'cup' | 'trial';
interface Cup { id: CupId; pace: PaceId; racer: RacerId; at: number; points: Record<RacerId, number>; grid?: RacerId[] }
const TIPS = ['Steer into a drift for bigger sparks and a longer boost.', 'Stay close behind another car and it pulls you along.', 'Jam behind you stops a marble.', 'Hold look back and use a marble to roll it behind you.', 'Tap drift as you leave a ramp for a trick.', 'Crumbs make you faster. A crash costs you three.', 'Let go of the gas in a tight bend. It costs less than the edge.', 'A bubble takes the next hit for you.'];
const FINE = !matchMedia('(pointer: coarse)').matches;

/** The menus: which screen is up, and what its buttons do. */
export class Menu {
  private mode: Mode = 'race'; private cup: Cup | null = null; private hud: Hud | null = null; private back: (() => void) | null = null; private screen: HTMLElement | null = null;
  private cloth = h('div', { class: 'cloth', 'aria-hidden': 'true' }, h('p', { class: 'where' }), h('p', { class: 'tip' })); private over: HTMLElement | null = null; private busy = false; private cheer = 0;

  constructor(private root: HTMLElement, private game: Game) {
    root.append(this.cloth);
    const c = game.controls; c.onNav = (n) => this.nav(n); c.onPause = () => { if (this.stuck) return; if (this.over) this.back?.(); else if (this.hud) this.pause(); else this.back?.(); };
    game.onFrame = (race, you, dt) => this.hud?.update(race, you, dt, game); game.onFinish = () => this.finish();
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.hud && !this.over && !game.race?.you?.done) this.pause(); });
  }

  /** While the tablecloth is drawn or the site shows an advert, nothing can be pressed. */
  private get stuck(): boolean { return this.busy || portal.held; }

  // ---- moving between screens
  private put(name: string, back: (() => void) | null, ...children: (Node | null)[]): HTMLElement {
    const old = this.screen; if (old) { old.classList.add('gone'); old.inert = true; setTimeout(() => old.remove(), 260); }
    const s = this.screen = h('main', { class: `screen ${name}` }, ...children); this.root.insertBefore(s, this.cloth); this.back = back; this.hud?.root.remove(); this.hud = null; clearInterval(this.cheer);
    if (FINE) s.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); return s;
  }
  private layer(name: string, back: () => void, ...children: Node[]): HTMLElement { this.over?.remove(); const o = this.over = h('div', { class: `layer ${name}`, role: 'dialog', 'aria-modal': 'true' }, ...children); this.root.insertBefore(o, this.cloth); if (this.screen) this.screen.inert = true; this.back = back; o.querySelector<HTMLElement>('[data-first]')?.focus({ preventScroll: true }); return o; }
  private lift(back: (() => void) | null): void { this.over?.remove(); this.over = null; if (this.screen) this.screen.inert = false; this.back = back; }
  /** Pulls the tablecloth over the picture while the next place is laid out, and while the site shows an advert. */
  private async covered(title: string, work: () => void, advert: Promise<void> | null = null): Promise<void> {
    if (this.busy) return; this.busy = true;
    this.cloth.children[0].textContent = title; this.cloth.children[1].textContent = TIPS[Math.floor(Math.random() * TIPS.length)]; this.cloth.classList.add('on');
    await wait(saved.calm ? 60 : 420); await advert; await frame(); work(); await frame(); this.game.warm(); await wait(300); this.cloth.classList.remove('on'); this.busy = false;
  }
  /** Goes on, after an advert if the site has one to show now. */
  private rest(title: string, work: () => void, advert = portal.advert()): void { if (advert) void this.covered(title, work, advert); else work(); }
  private click = (f: () => void) => (): void => { if (this.stuck) return; this.game.sound.unlock(); this.game.sound.play('click'); f(); };

  private nav(n: Nav): void {
    if (this.stuck) return;
    if (n === 'back') { this.back?.(); return; }
    const box = this.over ?? this.screen; if (!box || (this.hud && !this.over)) return;
    const list = [...box.querySelectorAll<HTMLElement>('button, input, a[href]')].filter((e) => e.offsetParent && !(e as HTMLButtonElement).disabled), on = document.activeElement as HTMLElement | null;
    if (!on || !list.includes(on)) { (box.querySelector<HTMLElement>('[data-first]') ?? list[0])?.focus(); return; }
    if (n === 'ok') { on.click(); return; }
    if (on instanceof HTMLInputElement && (n === 'left' || n === 'right')) { if (n === 'left') on.stepDown(); else on.stepUp(); on.dispatchEvent(new Event('input')); return; }
    const c = (e: HTMLElement): [number, number] => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [x, y] = c(on), [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[n]; let best: HTMLElement | null = null, d = 1e9;
    for (const e of list) { const [a, b] = c(e), along = (a - x) * dx + (b - y) * dy, off = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (along > 6 && along + off * 2.2 < d) { d = along + off * 2.2; best = e; } }
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); this.game.sound.play('move'); }
  }

  // ---- title
  title(): void {
    this.cup = null; this.game.demo();
    const box = (cls: string, name: string, says: string, f: () => void, first = false): HTMLElement => h('button', { class: `box ${cls}`, type: 'button', 'data-first': first, onclick: this.click(() => this.rest('Crumb Rally', f, portal.welcome())) }, h('span', { class: 'tray' }, h('span', {}, says)), h('span', { class: 'sleeve' }, h('b', {}, name)));
    this.put('title', null, h('h1', {}, h('span', {}, 'Crumb'), ' ', h('span', {}, 'Rally')), h('p', { class: 'line' }, 'Toy car racing, from breakfast to bedtime'),
      h('nav', { class: 'boxes' }, box('red', 'Race', 'One track, seven rivals', () => this.garage('race'), true), box('blue', 'Cup', 'Four or seven tracks, points for every place', () => this.garage('cup')), box('green', 'Time trial', 'Beat the champion for a teaspoon', () => this.garage('trial')),
        h('button', { class: 'plain', type: 'button', onclick: this.click(() => this.settings(() => this.lift(null))) }, 'Settings')), this.quiet());
  }

  // ---- choosing a car
  private garage(mode: Mode): void {
    this.mode = mode; const { game } = this, tall = innerHeight > innerWidth;
    const name = h('h2', { class: 'name' }), who = h('p', { class: 'who' }), stats = h('dl', { class: 'stats' });
    const pick = (id: RacerId): void => {
      saved.racer = id; const r = RACERS[id]; name.textContent = r.name; who.textContent = `${r.animal}, in the ${r.car}`;
      stats.replaceChildren(...([['Top speed', r.speed], ['Pick-up', r.pickup], ['Turning', r.turning], ['Weight', r.weight]] as const).flatMap(([k, n]) => [h('dt', {}, k), h('dd', { 'aria-label': `${n} of 5` }, ...Array.from({ length: 5 }, (_, i) => h('i', { class: i < n ? 'on' : '' })))]));
      caps.forEach((c, i) => { const on = RACER_IDS[i] === id; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); }); game.show(id, tall ? 11 : 9.5); game.frame = tall ? [0, -0.2] : [0.17, -0.02];
    };
    const caps = RACER_IDS.map((id) => h('button', { class: 'cap', type: 'button', style: `--c:${RACERS[id].color}`, 'aria-label': `${RACERS[id].name}, ${RACERS[id].animal}`, 'data-first': id === saved.racer, onclick: () => { if (id !== saved.racer) { game.sound.play('land', 0.7); pick(id); } }, onfocus: () => { if (id !== saved.racer) { game.sound.play('land', 0.7); pick(id); } } }, h('span', { class: 'disc' }, img(`face-${id}`))));
    const next = (): void => { save(); this.places(); }, home = (): void => { save(); this.title(); };
    this.put('garage', home, h('header', {}, this.leave(home), h('h2', {}, 'Pick a car')), h('div', { class: 'caps' }, ...caps), h('div', { class: 'plate' }, name, who, stats, h('button', { class: 'go', type: 'button', onclick: this.click(next) }, mode === 'cup' ? 'Choose a speed' : 'Choose a track')));
    pick(saved.racer);
  }
  private leave(f: () => void): HTMLElement { return h('button', { class: 'back', type: 'button', 'aria-label': 'Back', onclick: this.click(f) }, h('i', {})); }

  // ---- choosing a track and a speed
  private places(): void {
    const { mode } = this, best = h('p', { class: 'blurb' }), start = h('button', { class: 'go', type: 'button' }, mode === 'cup' ? 'Start the cup' : 'Start');
    const cards = TRACK_IDS.map((id, i) => h('button', { class: `card ${id}`, type: 'button', 'data-first': mode !== 'cup' && id === saved.track, style: `--r:${[-1.6, 1.1, -0.8, 1.3, -1.1, 1.7, -0.5][i]}deg`, onfocus: () => choose(id), onclick: () => choose(id) }, map(trackOf(id), 13), h('b', {}, TRACKS[id].name), mode === 'trial' && spoonOf(id, saved.records[id]?.time) < 3 && h('i', { class: `spoon small ${SPOONS[spoonOf(id, saved.records[id]?.time)]}`, 'aria-label': `${SPOONS[spoonOf(id, saved.records[id]?.time)]} teaspoon` })));
    const speeds = (Object.keys(PACES) as PaceId[]).map((id) => h('button', { class: 'speed', type: 'button', 'data-first': mode === 'cup' && id === saved.pace, onclick: () => pace(id), onfocus: () => pace(id) }, h('b', {}, PACES[id].name), h('span', {}, PACES[id].blurb)));
    const note = (): void => {
      if (mode === 'cup') { const n = saved.cups[cupKey(saved.cup, saved.pace)], at = `Your best in the ${CUPS[saved.cup].name} at ${PACES[saved.pace].name}`; best.textContent = n ? (n <= 3 ? `${at}: the ${SPOONS[n - 1]} teaspoon.` : `${at}: ${nth(n)}.`) : 'The first three win a teaspoon: golden, silver or copper.'; return; }
      const r = saved.records[saved.track], p = saved.places[`${saved.track}-${saved.pace}`]; if (mode === 'trial') { const { racer, drives } = CHAMPIONS[saved.track], next = spoonOf(saved.track, r?.time) - 1; best.replaceChildren(r ? h('strong', {}, `Your best is ${clock(r.time)}, with ${RACERS[r.racer].name}. `) : '', next < 0 ? 'The golden teaspoon is yours. Now beat yourself.' : `${RACERS[racer].name} holds the ${SPOONS[next]} teaspoon with ${clock(drives[next][2])}. Beat that and it is yours.`); return; }
      best.replaceChildren(TRACKS[saved.track].blurb, h('strong', {}, p ? ` Your best at ${PACES[saved.pace].name} is ${nth(p)}.` : ''));
    };
    const mark = (list: HTMLElement[], at: number): void => list.forEach((e, i) => { e.classList.toggle('on', i === at); e.setAttribute('aria-pressed', String(i === at)); });
    const choose = (id: TrackId): void => { if (saved.track !== id) this.game.sound.play('move'); saved.track = id; mark(cards, TRACK_IDS.indexOf(id)); note(); }, pace = (id: PaceId): void => { if (saved.pace !== id) this.game.sound.play('move'); saved.pace = id; mark(speeds, Object.keys(PACES).indexOf(id)); note(); };
    start.addEventListener('click', this.click(() => { save(); if (mode === 'cup') { this.cup = { id: saved.cup, pace: saved.pace, racer: saved.racer, at: 0, points: Object.fromEntries(RACER_IDS.map((r) => [r, 0])) as Record<RacerId, number> }; this.cupRace(); } else void this.race({ track: saved.track, racer: saved.racer, pace: mode === 'trial' ? 'dash' : saved.pace, trial: mode === 'trial' }); }));
    const back = (): void => { save(); this.garage(mode); };
    const cups = (Object.keys(CUPS) as CupId[]).map((id) => h('button', { class: 'speed', type: 'button', onclick: () => cup(id), onfocus: () => cup(id) }, h('b', {}, CUPS[id].name), h('span', {}, CUPS[id].blurb)));
    const cup = (id: CupId): void => { if (saved.cup !== id) this.game.sound.play('move'); saved.cup = id; mark(cups, Object.keys(CUPS).indexOf(id)); cards.forEach((c, i) => c.classList.toggle('out', !CUPS[id].tracks.includes(TRACK_IDS[i]))); note(); };
    this.put(`places ${mode}`, back, h('header', {}, this.leave(back), h('h2', {}, mode === 'cup' ? 'Pick a cup' : mode === 'trial' ? 'Time trial' : 'Pick a track')), mode === 'cup' ? h('div', { class: 'speeds cups', role: 'group', 'aria-label': 'Cup' }, ...cups) : null, h('div', { class: 'cards' }, ...cards), mode === 'trial' ? null : h('div', { class: 'speeds', role: 'group', 'aria-label': 'Speed' }, ...speeds), h('div', { class: 'foot' }, best, start));
    choose(saved.track); pace(saved.pace); if (mode === 'cup') cup(saved.cup); if (mode === 'cup') cards.forEach((c, i) => { c.classList.remove('on'); (c as HTMLButtonElement).disabled = true; c.removeAttribute('aria-pressed'); c.querySelector('b')!.textContent = `${i + 1}. ${TRACKS[TRACK_IDS[i]].name}`; });
  }

  // ---- racing
  private async race(s: Setup, advert: Promise<void> | null = null): Promise<void> {
    const { game } = this; portal.drive();
    // Phones only tell how they are held after a press, so this may not wait.
    if (!FINE && !game.controls.keys && saved.wheel === 'tilt') void game.controls.tilt.start(); else game.controls.tilt.stop();
    await this.covered(TRACKS[s.track].name, () => {
      this.lift(null); this.put('driving', null); this.screen!.hidden = true; game.begin(s); const race = game.race!, you = race.you!;
      this.hud = new Hud(race, you, !!s.trial, game.controls, (x) => game.sound.play(x, x === 'tick' ? 1 : 0.8), () => this.pause()); this.root.insertBefore(this.hud.root, this.cloth); (document.activeElement as HTMLElement | null)?.blur();
    }, advert);
  }
  private cupRace(advert: Promise<void> | null = null): void { const c = this.cup!; void this.race({ track: CUPS[c.id].tracks[c.at], racer: c.racer, pace: c.pace, grid: c.grid }, advert); }
  private again(): void { const s = this.game.setup!; void this.race(this.cup ? { ...s, grid: this.cup.grid } : s); }
  private home(): void { void this.covered('Crumb Rally', () => { this.lift(null); this.cup = null; this.title(); }, portal.advert()); }

  private pause(): void {
    const { game } = this; if (this.over || this.busy || !game.race || game.race.you?.done) return;
    game.paused = true; game.controls.driving = false; game.sound.drive(null, null, 0); const hud = this.hud!; hud.root.classList.add('still');
    const resume = (): void => { this.lift(null); hud.root.classList.remove('still'); game.paused = false; game.controls.clear(); game.controls.driving = true; (document.activeElement as HTMLElement | null)?.blur(); };
    const show = (): void => { this.layer('paused', resume, h('h2', {}, 'Paused'), h('button', { class: 'go', type: 'button', 'data-first': true, onclick: this.click(resume) }, 'Keep driving'), h('button', { class: 'plain', type: 'button', onclick: this.click(() => this.again()) }, 'Start this race again'), h('button', { class: 'plain', type: 'button', onclick: this.click(() => this.settings(show)) }, 'Settings'), h('button', { class: 'plain', type: 'button', onclick: this.click(() => this.home()) }, this.cup ? 'Leave the cup' : 'Leave the race'), ...(SITE ? [this.quiet()!] : [])); };
    show();
  }

  private finish(): void {
    const { game, cup } = this, race = game.race!, you = race.you!, s = game.setup!; save({ seen: true }); game.controls.driving = false;
    const go = (text: string, f: () => void, first = false): HTMLElement => h('button', { class: first ? 'go' : 'plain', type: 'button', 'data-first': first, onclick: this.click(f) }, text), again = (): void => { void this.race({ ...s }, portal.advert()); }, other = (): void => this.rest('Pick a track', () => { this.lift(null); this.game.show(saved.racer); this.places(); }), home = (): void => this.home();
    if (s.trial) {
      const { best, old } = game.keep(you), gap = old ? you.time - old : 0;
      this.put('results', home, h('div', { class: 'sheet' }, h('h2', {}, best ? (old ? 'New best!' : 'On the board!') : 'Not this time'), h('p', { class: 'huge' }, clock(you.time)), old ? h('p', {}, `${Math.abs(gap).toFixed(2)} seconds ${gap < 0 ? 'faster than before' : 'slower than your best'}`) : null,
        ...this.spoons(s.track, you.time, old),
        h('ol', { class: 'laps' }, ...you.laps.map((t, i) => h('li', { class: t === Math.min(...you.laps) ? 'top' : '' }, `Lap ${i + 1}`, h('span', {}, clock(t)))))), h('div', { class: 'after' }, go('Try again', again, true), go('Another track', other), go('Main menu', home)));
      return;
    }
    const order = race.results(), won = you.rank === 1;
    if (cup) order.forEach(({ car }, i) => { cup.points[car.racer] += POINTS[i]; });
    else { const k = `${s.track}-${s.pace}`; if (you.rank < (saved.places[k] ?? 9)) save({ places: { ...saved.places, [k]: you.rank } }); }
    const rows = order.map(({ car, time }, i) => h('li', { class: car === you ? 'you' : '' }, h('b', {}, String(i + 1)), img(`face-${car.racer}`), h('span', {}, RACERS[car.racer].name), h('time', {}, cup ? `+${POINTS[i]}` : i ? `+${(time - order[0].time).toFixed(2)}` : clock(time))));
    const head = won ? 'You won!' : you.rank <= 3 ? `${nth(you.rank)}, well driven` : `You came ${nth(you.rank)}`;
    const next = (): void => { if (cup) this.standings(order.map((o) => o.car.racer)); };
    this.put('results', cup ? next : home, h('div', { class: 'sheet' }, h('h2', {}, head), h('ol', { class: 'rows' }, ...rows)), h('div', { class: 'after' }, ...(cup ? [go('See the points', next, true)] : [go('Race again', again, true), go('Another track', other), go('Main menu', home)])));
  }

  /** The three teaspoons with their times, and what this drive did about them. */
  private spoons(id: TrackId, time: number, old: number | null): HTMLElement[] {
    const now = spoonOf(id, time), was = spoonOf(id, old ?? undefined), { racer, drives } = CHAMPIONS[id], next = Math.min(now, was) - 1;
    const says = now < was ? `The ${SPOONS[now]} teaspoon is yours!` : next >= 0 ? `${(time - drives[next][2]).toFixed(2)} seconds short of ${RACERS[racer].name} and the ${SPOONS[next]} teaspoon` : '';
    if (now < was) setTimeout(() => this.game.sound.play('win'), 500);
    return [h('ul', { class: 'spoons' }, ...SPOONS.map((s, i) => h('li', { class: i >= Math.min(now, was) ? (i === now && now < was ? 'won new' : 'won') : '' }, h('i', { class: `spoon small ${s}`, 'aria-hidden': 'true' }), h('span', {}, clock(drives[i][2]))))), ...(says ? [h('p', { class: 'says' }, says)] : [])];
  }

  private standings(last: RacerId[]): void {
    const c = this.cup!, rank = (r: RacerId): number => last.indexOf(r), order = [...RACER_IDS].sort((a, b) => c.points[b] - c.points[a] || rank(a) - rank(b)), { tracks } = CUPS[c.id], done = c.at === tracks.length - 1; c.grid = [...last].reverse();
    const rows = order.map((r, i) => h('li', { class: r === c.racer ? 'you' : '' }, h('b', {}, String(i + 1)), img(`face-${r}`), h('span', {}, RACERS[r].name), h('time', {}, String(c.points[r]))));
    const next = (): void => { const advert = portal.advert(); if (done) this.podium(order, advert); else { c.at++; this.cupRace(advert); } };
    this.put('results', next, h('div', { class: 'sheet' }, h('h2', {}, done ? 'Final points' : `After ${c.at + 1} of ${tracks.length}`), h('ol', { class: 'rows' }, ...rows)), h('div', { class: 'after' }, h('button', { class: 'go', type: 'button', 'data-first': true, onclick: this.click(next) }, done ? 'To the prizes' : `Next: ${TRACKS[tracks[c.at + 1]].name}`), done ? null : h('p', {}, 'Whoever came last starts in front.')));
  }
  private podium(order: RacerId[], advert: Promise<void> | null): void {
    const c = this.cup!, n = order.indexOf(c.racer) + 1, { game } = this, key = cupKey(c.id, c.pace), { name } = CUPS[c.id]; if (n < (saved.cups[key] ?? 9)) save({ cups: { ...saved.cups, [key]: n } });
    void this.covered(`The ${name}`, () => {
      const tall = innerHeight > innerWidth; game.show(n <= 3 ? c.racer : order[0], tall ? 12 : 10); game.frame = tall ? [0, -0.12] : [0.16, 0];
      this.put('podium', () => this.home(), h('div', { class: 'prize' }, h('h2', {}, n === 1 ? `You won the ${name}!` : n <= 3 ? `You came ${nth(n)}` : `${RACERS[order[0]].name} wins the ${name}`), n <= 3 ? h('i', { class: `spoon ${SPOONS[n - 1]}`, 'aria-hidden': 'true' }) : null,
        h('p', {}, n <= 3 ? `The ${SPOONS[n - 1]} teaspoon is yours, with ${c.points[c.racer]} points at ${PACES[c.pace].name}.` : `You came ${nth(n)} with ${c.points[c.racer]} points. The first three win a teaspoon.`), h('div', { class: 'after' }, h('button', { class: 'go', type: 'button', 'data-first': true, onclick: this.click(() => { this.cup = null; this.garage('cup'); }) }, 'Another cup'), h('button', { class: 'plain', type: 'button', onclick: this.click(() => this.home()) }, 'Main menu'))));
      game.sound.play(n <= 3 ? 'win' : 'lose'); if (!saved.calm) this.cheer = window.setInterval(() => game.cheer(), 90);
    }, advert);
  }

  /** Switches all sound off and on. Game sites like to have it in one press. */
  private quiet(): HTMLElement | null {
    if (!SITE) return null;
    const horn = svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }), wave = svg('path', { d: '' }), b = h('button', { class: 'quiet', type: 'button', 'aria-label': 'Sound', onclick: () => { if (this.stuck) return; save({ mute: !saved.mute }); this.game.sound.unlock(); this.game.loud(); show(); if (!saved.mute) this.game.sound.play('click'); } }, horn);
    const show = (): void => { b.setAttribute('aria-pressed', String(!saved.mute)); b.title = saved.mute ? 'Sound on' : 'Sound off'; wave.setAttribute('d', saved.mute ? 'M16 9.5l5 5m0-5l-5 5' : 'M15.6 9a4.2 4.2 0 0 1 0 6M18.2 6.4a8 8 0 0 1 0 11.2'); };
    horn.append(svg('path', { d: 'M3.5 9.2v5.6h3.6L12 19V5L7.1 9.2z', class: 'horn' }), wave); show(); return b;
  }

  // ---- settings
  private settings(back: () => void): void {
    const fine = FINE || this.game.controls.keys;
    const { game } = this, close = (): void => { save(); back(); };
    const range = (name: string, key: 'sounds' | 'music'): HTMLElement => h('label', { class: 'row' }, h('span', {}, name), h('input', { type: 'range', min: 0, max: 1, step: 0.1, value: saved[key], oninput: (e) => { saved[key] = Number((e.target as HTMLInputElement).value); saved.mute = false; game.loud(); if (key === 'sounds') game.sound.play('click'); } }));
    const flip = (name: string, says: string, get: () => boolean, set: (v: boolean) => void): HTMLElement => { const b = h('button', { class: 'row switch', type: 'button', role: 'switch', 'aria-checked': String(get()), onclick: () => { set(!get()); b.setAttribute('aria-checked', String(get())); game.sound.play('click'); } }, h('span', {}, name, h('small', {}, says)), h('i', {})); return b; };
    /** A row with a few words to choose from. What the choice means is written under its name. */
    const pick = <T extends string>(name: string, now: T, all: Record<T, [name: string, says?: string]>, set: (v: T) => void): HTMLElement => {
      const ids = Object.keys(all) as T[], says = h('small', {}, all[now][1] ?? '');
      const list = ids.map((id) => h('button', { type: 'button', class: id === now ? 'on' : '', 'aria-pressed': String(id === now), onclick: () => { set(id); says.textContent = all[id][1] ?? ''; list.forEach((b, i) => { b.classList.toggle('on', ids[i] === id); b.setAttribute('aria-pressed', String(ids[i] === id)); }); game.sound.play('click'); } }, all[id][0]));
      return h('div', { class: `row pick${all[now][1] ? ' long' : ''}` }, h('span', {}, name, all[now][1] ? says : null), h('div', { class: 'choice', role: 'group', 'aria-label': name }, ...list));
    };
    const aid = pick<Aid>('Steering help', saved.aid, { lots: ['Lots', 'Follows the bends. You move left and right across the road.'], some: ['Some', 'Only turns you away from the edge of the road.'], off: ['Off', 'You do all of the steering.'] }, (v) => { saved.aid = v; game.helpful(); });
    const wheel = fine ? null : pick<Wheel>('Steer with', saved.wheel, { arrows: ['Arrows', 'One under each thumb, with Drift between them.'], thumb: ['Thumb', 'Slide anywhere on the screen.'], tilt: ['Tilt', 'Turn the phone like a wheel. Your thumb still works too.'] }, (v) => {
      saved.wheel = v; this.hud?.wheel(); const { tilt } = game.controls; if (v !== 'tilt') { tilt.stop(); return; }
      void tilt.start().then((ok) => { if (!ok) wheel!.querySelector('small')!.textContent = 'This phone does not say how it is held. Your thumb still works.'; });
    });
    const picture = pick<Quality>('Picture', saved.quality, { auto: ['Auto'], high: ['Best'], medium: ['Good'], low: ['Fast'] }, (v) => { saved.quality = v; if (v === 'auto') saved.step = 0; game.quality(v); });
    const keys: [string, string][] = fine ? [['Drive and brake', '↑ ↓ or W S'], ['Steer', '← → or A D'], ['Hop and drift', 'Space or Shift'], ['Use a sweet', 'E or Enter'], ['Look back', 'Q'], ['Pause', 'Esc']] : [['Drive', 'By itself'], ['Hop and drift', 'Hold Drift'], ['Use a sweet', 'Tap it']];
    const pads: [string, string][] = fine ? [['Gamepad', 'A drive, B brake, bumpers drift, X sweet']] : [];
    this.layer('settings', close, h('div', { class: 'sheet' }, h('header', {}, h('h2', {}, 'Settings'), h('button', { class: 'go small', type: 'button', 'data-first': true, onclick: this.click(close) }, 'Done')),
      h('div', { class: 'cols' }, h('div', {}, wheel, wheel && aid, range('Sounds', 'sounds'), range('Music', 'music'), wheel ? null : aid, flip('Calm camera', 'No shaking, tilting or rushing', () => saved.calm, (v) => { saved.calm = v; }), fine ? null : flip('Buzz', 'A short shake for sparks and bumps', () => saved.buzz, (v) => { saved.buzz = v; }), picture),
        h('div', {}, h('dl', { class: 'keys' }, ...[...keys, ...pads].flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])), h('ul', { class: 'sweets' }, ...(Object.keys(ITEMS) as ItemId[]).filter((i) => i !== 'sugar3').map((i) => h('li', {}, img(`item-${i}`), h('span', {}, h('b', {}, ITEMS[i].name), ITEMS[i].does))))))));
  }
}
const wait = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
const frame = (): Promise<void> => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(() => r())); });
