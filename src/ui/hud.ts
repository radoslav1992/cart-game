import type { Controls } from '../input';
import { saved } from '../save';
import type { Car } from '../sim/car';
import { ITEMS, RACERS, type ItemId } from '../sim/config';
import type { Race } from '../sim/race';
import { clock, ending, h, map, picture, svg } from './dom';

const ALL = Object.keys(ITEMS) as ItemId[];
const TOUCH = matchMedia('(pointer: coarse)').matches;

/** Everything drawn over a race: place, lap, sweets, the small map, big words and the touch buttons. */
export class Hud {
  readonly root: HTMLElement;
  private place = h('div', { class: 'place' }); private lap = h('div', { class: 'lap' }); private clock = h('div', { class: 'clock' });
  private itemImg = h('img', { alt: '', width: 256, height: 256 }); private count = h('b', {}); private item = h('button', { class: 'item', type: 'button', tabindex: -1, 'aria-label': 'Use item' }, this.itemImg, this.count);
  private crumbs = h('div', { class: 'crumbs', 'aria-hidden': 'true' }); private big = h('div', { class: 'big', role: 'status' }); private hint = h('div', { class: 'hint', role: 'status' }); private warn = h('div', { class: 'warn' }, h('img', { src: picture('item-wasp'), alt: 'A wasp is chasing you', width: 256, height: 256 }));
  private dots: SVGElement[] = []; private written = new Map<HTMLElement, string>(); private spin = 0; private bigFor = 0; private hintFor = 0; private lastItem: string | null = null; private told = new Set<string>(); private wrongTick = 0;

  constructor(race: Race, you: Car, private trial: boolean, controls: Controls, private tick: (s: 'tick' | 'wrong' | 'buzz') => void, pause: () => void) {
    const m = map(race.track, 9);
    for (const c of [...race.cars].reverse()) { const d = svg('circle', { r: c === you ? 11 : 7.5, fill: RACERS[c.racer].color, class: c === you ? 'me' : '' }); this.dots[c.id] = d; m.append(d); }
    for (let i = 0; i < 10; i++) this.crumbs.append(h('i', {}));
    this.root = h('div', { class: `hud${TOUCH ? ' touch' : ''}${trial ? ' trial' : ''}` },
      h('div', { class: 'left' }, trial ? null : this.place, h('div', { class: 'facts' }, this.lap, this.clock), this.crumbs), this.item,
      h('div', { class: 'right' }, h('button', { class: 'pause', type: 'button', tabindex: -1, 'aria-label': 'Pause', onclick: pause }, h('i', {}), h('i', {})), m), this.big, this.hint, this.warn);
    this.item.addEventListener('pointerdown', (e) => { e.preventDefault(); controls.use(); });
    controls.touch.on = TOUCH; if (TOUCH) this.buttons(controls);
  }
  private buttons(c: Controls): void {
    const ring = h('div', { class: 'ring' }, h('i', {})), zone = h('div', { class: 'zone' }, ring), knob = ring.firstChild as HTMLElement; let id = -1, x0 = 0;
    const set = (v: number): void => { const k = Math.min(1, Math.abs(v)); c.touch.steer = Math.sign(v) * k ** 1.3; knob.style.transform = `translateX(${Math.sign(v) * k * 2.6}rem)`; };
    zone.addEventListener('pointerdown', (e) => { if (id >= 0) return; id = e.pointerId; x0 = e.clientX; zone.setPointerCapture(id); ring.style.left = `${e.clientX}px`; ring.style.top = `${e.clientY}px`; ring.classList.add('on'); set(0); });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const reach = Math.min(70, innerWidth * 0.13), d = e.clientX - x0; if (Math.abs(d) > reach * 1.3) x0 = e.clientX - Math.sign(d) * reach * 1.3; set(d / reach); });
    const end = (e: PointerEvent): void => { if (e.pointerId === id) { id = -1; set(0); ring.classList.remove('on'); } }; zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    const hold = (cls: string, text: string, f: (on: boolean) => void): HTMLElement => { const b = h('button', { class: `press ${cls}`, type: 'button', tabindex: -1 }, text); b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); b.classList.add('on'); f(true); }); for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => { b.classList.remove('on'); f(false); }); return b; };
    this.root.prepend(zone); this.root.append(hold('drift', 'Drift', (on) => { c.touch.drift = on; }), hold('brake', 'Brake', (on) => { c.touch.brake = on; }));
  }
  private write(e: HTMLElement, html: string): boolean { if (this.written.get(e) === html) return false; this.written.set(e, html); e.innerHTML = html; return true; }
  say(text: string, seconds = 1.3, cls = ''): void { this.big.className = 'big'; void this.big.offsetWidth; this.big.className = `big on ${cls}`; this.written.delete(this.big); this.write(this.big, text); this.bigFor = seconds; }
  tell(id: string, text: string, seconds = 5): void { if (this.told.has(id)) return; this.told.add(id); this.write(this.hint, text); this.hint.classList.add('on'); this.hintFor = seconds; }

  update(race: Race, you: Car, dt: number, best: number | null): void {
    const L = race.track.length;
    if (!this.trial && this.write(this.place, `${you.rank}<sup>${ending(you.rank)}</sup>`)) { this.place.classList.remove('jump'); void this.place.offsetWidth; this.place.classList.add('jump'); }
    this.write(this.lap, `Lap ${Math.min(race.laps, Math.max(1, you.lap + 1))} of ${race.laps}`); this.write(this.clock, clock(Math.max(0, you.time)) + (best ? `<small>best ${clock(best)}</small>` : ''));
    [...this.crumbs.children].forEach((e, i) => e.classList.toggle('on', i < you.crumbs));
    race.cars.forEach((c) => { this.dots[c.id].setAttribute('transform', `translate(${c.x.toFixed(1)} ${c.z.toFixed(1)})`); });

    let show: string | null = you.item; if (you.roulette > 0) { this.spin += dt; if (this.spin > 0.09) { this.spin = 0; this.lastItem = null; this.tick('tick'); show = ALL[Math.floor(Math.random() * ALL.length)]; } else show = 'same'; }
    if (show !== 'same' && show !== this.lastItem) { this.lastItem = show; if (show) this.itemImg.src = picture(`item-${show}`); this.item.classList.toggle('full', !!show); if (show && !you.roulette) { this.item.classList.remove('jump'); void this.item.offsetWidth; this.item.classList.add('jump'); } }
    this.write(this.count, you.count > 1 ? String(you.count) : '');

    for (const e of race.events) {
      if (e.kind === 'count') this.say(String(e.n), 1, 'count'); else if (e.kind === 'go') this.say('Go!', 0.9, 'count go');
      if (e.car !== you.id) continue;
      if (e.kind === 'lap') this.say(`Lap ${you.lap + 1}<small>${clock(e.n)}</small>`); else if (e.kind === 'last') this.say(`Last lap!<small>${clock(e.n)}</small>`, 1.8);
      else if (e.kind === 'finish') this.say(this.trial ? clock(you.time) : `${you.rank}<sup>${ending(you.rank)}</sup>`, 2.6, 'count');
      else if (e.kind === 'boost' && race.time < 0.1) this.say('Flying start!', 1.2); else if (e.kind === 'stall') this.say('Too early!', 1.2);
      else if (e.kind === 'back' && !this.trial) this.tell('back', 'You lost three crumbs in the fall', 2.5);
    }
    if (you.wrong > 0.9 && !you.done) { if ((this.wrongTick -= dt) < 0) { this.wrongTick = 1.6; this.say('Wrong way', 1.4); this.tick('wrong'); } } else this.wrongTick = 0;
    const wasp = race.things.find((t) => t.kind === 'wasp' && t.target === you.id), near = wasp ? Math.hypot(wasp.x - you.x, wasp.z - you.z) : 1e9;
    if (this.warn.classList.toggle('on', near < 60) && Math.random() < dt * 3) this.tick('buzz');
    this.root.classList.toggle('over', you.done);

    if (!saved.seen && !you.done) {
      const t = race.time;
      if (t > -3.2 && t < -2) this.tell('start', TOUCH ? 'The car drives by itself. Slide your left thumb to steer.' : 'Hold <kbd>↑</kbd> or <kbd>W</kbd> to drive. Press it just after “1” for a flying start.', 3.2);
      if (t > 6 && !this.hintFor) this.tell('drift', TOUCH ? 'In a bend, hold Drift and keep steering. Let go when the sparks change colour.' : 'In a bend, hold <kbd>Space</kbd> and keep steering. Let go when the sparks change colour.', 7);
      if (you.item && !you.roulette) this.tell('item', `${TOUCH ? 'Tap the sweet to use it' : 'Press <kbd>E</kbd> to use it'}. ${ITEMS[you.item].name}: ${ITEMS[you.item].does.toLowerCase()}.`, 6);
      if (you.crumbs >= 3 && !this.hintFor) this.tell('crumbs', 'Every crumb you carry makes you a little faster. You can hold ten.', 5);
      if (you.lap >= 1 && !this.hintFor) this.tell('ramp', TOUCH ? 'Tap Drift as you leave a ramp for a trick and a boost.' : 'Tap <kbd>Space</kbd> as you leave a ramp for a trick and a boost.', 6);
    }
    if (this.bigFor > 0 && (this.bigFor -= dt) <= 0) this.big.classList.remove('on');
    if (this.hintFor > 0 && (this.hintFor -= dt) <= 0) { this.hintFor = 0; this.hint.classList.remove('on'); }
    void L;
  }
}
