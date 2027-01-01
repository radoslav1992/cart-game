import type { Game } from '../game';
import { clock, decimal, rank, t } from '../i18n';
import type { Controls } from '../input';
import { save, saved } from '../save';
import type { Car } from '../sim/car';
import { ITEMS, RACERS, type ItemId } from '../sim/config';
import type { Race } from '../sim/race';
import { buzz, pads, wheel } from './touch';
import { h, map, picture, svg } from './dom';

const ALL = Object.keys(ITEMS) as ItemId[];
const TOUCH = matchMedia('(pointer: coarse)').matches;

/** Everything drawn over a race: place, lap, sweets, the small map, big words and the touch buttons. */
export class Hud {
  readonly root: HTMLElement;
  /** Whether the buttons for fingers are on the screen. */
  private touch = TOUCH;
  private place = h('div', { class: 'place' }); private lap = h('div', { class: 'lap' }); private goal = h('div', { class: 'goal' }); private gapFor = 0; private pale: SVGElement[] = []; private clock = h('div', { class: 'clock' });
  private itemImg = h('img', { alt: '', width: 256, height: 256 }); private count = h('b', {}); private item = h('button', { class: 'item', type: 'button', tabindex: -1, 'aria-label': t('Use item') }, this.itemImg, this.count);
  private crumbs = h('div', { class: 'crumbs', 'aria-hidden': 'true' }); private big = h('div', { class: 'big', role: 'status' }); private hint = h('div', { class: 'hint', role: 'status' }); private warn = h('div', { class: 'warn' }, h('img', { src: picture('item-wasp'), alt: t('A wasp is chasing you'), width: 256, height: 256 }));
  private dots: SVGElement[] = []; private written = new Map<HTMLElement, string>(); private spin = 0; private bigFor = 0; private hintFor = 0; private hinted = ''; private rest = 0; private lastItem: string | null = null; private wrongTick = 0;

  constructor(race: Race, you: Car, private trial: boolean, private controls: Controls, private tick: (s: 'tick' | 'wrong' | 'buzz') => void, pause: () => void) {
    const m = map(race.track, 9);
    for (const c of [...race.cars].reverse()) { const d = svg('circle', { r: c === you ? 11 : 7.5, fill: RACERS[c.racer].color, class: c === you ? 'me' : '' }); this.dots[c.id] = d; m.append(d); }
    for (let i = 0; i < 10; i++) this.crumbs.append(h('i', {}));
    this.root = h('div', { class: `hud${TOUCH ? ' touch' : ''}${trial ? ' trial' : ''}` },
      h('div', { class: 'left' }, trial ? null : this.place, h('div', { class: 'facts' }, this.lap, this.clock, trial ? this.goal : null), this.crumbs), this.item,
      h('div', { class: 'right' }, h('button', { class: 'pause', type: 'button', tabindex: -1, 'aria-label': t('Pause'), onclick: pause }, h('i', {}), h('i', {})), m), this.big, this.hint, this.warn);
    this.item.addEventListener('pointerdown', (e) => { e.preventDefault(); controls.use(); });
    controls.touch.on = TOUCH; if (TOUCH) pads(this.root, controls); this.hands();
  }
  /** The buttons go when somebody drives with the keyboard, and come back when a finger touches the screen. */
  private hands(): void {
    const touch = TOUCH && !this.controls.keys; if (touch === this.touch) return;
    this.touch = touch; this.root.classList.toggle('touch', touch); Object.assign(this.controls.touch, { on: touch, steer: 0, key: 0, drift: false, brake: false, back: false });
  }
  /** The kind of steering was changed while the race stood still. */
  wheel(): void { if (TOUCH) wheel(this.root, this.controls); }
  private write(e: HTMLElement, html: string): boolean { if (this.written.get(e) === html) return false; this.written.set(e, html); e.innerHTML = html; return true; }
  say(text: string, seconds = 1.3, cls = ''): void { this.big.className = 'big'; void this.big.offsetWidth; this.big.className = `big on ${cls}`; this.written.delete(this.big); this.write(this.big, text); this.bigFor = seconds; }
  /** One short line, away from the road. It never talks over the big words, comes once and leaves early when `done(id)` says so. */
  private tell(id: string, text: string, seconds = 3): void {
    if (this.hinted || this.rest > 0 || this.bigFor > 0 && id !== 'start' || saved.told.includes(id)) return;
    save({ told: [...saved.told, id] }); this.hinted = id; this.hintFor = seconds; this.write(this.hint, text); this.hint.classList.add('on');
  }
  private done(id: string): void { if (this.hinted === id) this.hintFor = Math.min(this.hintFor, 0.3); }

  /** Time trials: the teaspoon to win, its time, and how far you are behind or ahead of the pale car. */
  private chase(game: Game, dt: number): void {
    game.ghosts.forEach((g, i) => {
      const d = this.pale[i] ??= svg('circle', { r: 8, class: 'pale', fill: `#${g.color.toString(16).padStart(6, '0')}` }); if (!d.parentNode) this.dots[0].before(d);
      d.setAttribute('visibility', g.at ? 'visible' : 'hidden'); if (g.at) d.setAttribute('transform', `translate(${g.at[0].toFixed(1)} ${g.at[2].toFixed(1)})`);
    });
    if ((this.gapFor -= dt) > 0) return; this.gapFor = 0.2;
    const c = game.chasing(); if (!c) return;
    const gap = c.gap === null ? '' : `<b class="${c.gap < 0 ? 'ahead' : 'behind'}">${c.gap < 0 ? '−' : '+'}${decimal(Math.abs(c.gap), 1)}</b>`;
    this.write(this.goal, c.spoon ? `<i class="spoon small ${c.spoon}"></i><span>${clock(c.time)}</span>${gap}` : c.best ? `<span>${t('best {0}', clock(c.best))}</span>${gap}` : '');
  }

  update(race: Race, you: Car, dt: number, game: Game): void {
    this.hands(); const touch = this.touch;
    if (this.trial) this.chase(game, dt);
    if (!this.trial && this.write(this.place, rank(you.rank, race.cars.length))) { this.place.classList.remove('jump'); void this.place.offsetWidth; this.place.classList.add('jump'); }
    this.write(this.lap, t('Lap {0} of {1}', Math.min(race.laps, Math.max(1, you.lap + 1)), race.laps)); this.write(this.clock, clock(Math.max(0, you.time)));
    [...this.crumbs.children].forEach((e, i) => e.classList.toggle('on', i < you.crumbs));
    race.cars.forEach((c) => { this.dots[c.id].setAttribute('transform', `translate(${c.x.toFixed(1)} ${c.z.toFixed(1)})`); });

    let show: string | null = you.item; if (you.roulette > 0) { this.spin += dt; if (this.spin > 0.09) { this.spin = 0; this.lastItem = null; this.tick('tick'); show = ALL[Math.floor(Math.random() * ALL.length)]; } else show = 'same'; }
    if (show !== 'same' && show !== this.lastItem) { this.lastItem = show; if (show) this.itemImg.src = picture(`item-${show}`); this.item.classList.toggle('full', !!show); if (show && !you.roulette) { this.item.classList.remove('jump'); void this.item.offsetWidth; this.item.classList.add('jump'); } }
    this.write(this.count, you.count > 1 ? String(you.count) : '');

    for (const e of race.events) {
      if (e.kind === 'count') this.say(String(e.n), 1, 'count'); else if (e.kind === 'go') this.say(t('Go!'), 0.9, 'count away');
      if (e.car !== you.id) continue;
      if (TOUCH) { if (e.kind === 'level') buzz(10 + e.n * 8); else if (e.kind === 'spin' || e.kind === 'squash') buzz(70); else if (e.kind === 'wall' && e.n > 9) buzz(24); }
      if (e.kind === 'lap') this.say(`${t('Lap {0}', you.lap + 1)}<small>${clock(e.n)}</small>`); else if (e.kind === 'last') this.say(`${t('Last lap!')}<small>${clock(e.n)}</small>`, 1.8);
      else if (e.kind === 'finish') this.say(this.trial ? clock(you.time) : rank(you.rank, race.cars.length), 2.6, 'count');
      else if (e.kind === 'boost' && race.time < 0.1) this.say(t('Flying start!'), 1.2); else if (e.kind === 'stall') this.say(t('Too early!'), 1.2);
      else if (e.kind === 'drift') this.done('drift'); else if (e.kind === 'use') this.done('item'); else if (e.kind === 'trick') this.done('ramp');
    }
    if (you.wrong > 0.9 && !you.done) { if ((this.wrongTick -= dt) < 0) { this.wrongTick = 1.6; this.say(t('Wrong way'), 1.4); this.tick('wrong'); } } else this.wrongTick = 0;
    const wasp = race.things.find((x) => x.kind === 'wasp' && x.target === you.id), near = wasp ? Math.hypot(wasp.x - you.x, wasp.z - you.z) : 1e9;
    if (this.warn.classList.toggle('on', near < 60) && Math.random() < dt * 3) this.tick('buzz');
    this.root.classList.toggle('over', you.done);

    if (!saved.seen && !you.done) {
      const now = race.time, key = (k: string): string => `<kbd>${k}</kbd>`;
      if (now > -3.2 && now < -0.6) this.tell('start', touch ? { thumb: t('Slide your thumb to steer'), arrows: t('Hold an arrow to steer'), tilt: t('Turn the phone to steer') }[saved.wheel === 'tilt' && !this.controls.tilt.on ? 'thumb' : saved.wheel] : t('Drive with {0} {1} {2} or {3} {4} {5}', key('↑'), key('←'), key('→'), key('W'), key('A'), key('D')));
      if (you.item && !you.roulette) this.tell('item', touch ? t('Tap the sweet to use it') : t('Press {0} to use the sweet', key('E')));
      if (now > 6) this.tell('drift', touch ? t('Hold Drift in a bend for a boost') : t('Hold {0} in a bend for a boost', key(t('Space'))));
      if (you.crumbs >= 3) this.tell('crumbs', t('Crumbs make you faster'));
      if (you.lap >= 1) this.tell('ramp', touch ? t('Tap Drift on a ramp for a trick') : t('Tap {0} on a ramp for a trick', key(t('Space'))));
    }
    if (this.bigFor > 0 && (this.bigFor -= dt) <= 0) this.big.classList.remove('on');
    if (this.rest > 0) this.rest -= dt;
    if (this.hinted && ((this.hintFor -= dt) <= 0 || this.bigFor > 0 && race.time > 0)) { this.hinted = ''; this.rest = 9; this.hint.classList.remove('on'); }
  }
}
