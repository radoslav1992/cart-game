import type { Controls } from '../input';
import { saved } from '../save';
import { h } from './dom';

/** How far the thumb slides for all of the wheel, in pixels. Wide enough that a shaky thumb is still a steady hand. */
const reach = (): number => Math.min(88, Math.max(56, innerWidth * 0.15));

/** Everything a finger can do during a race. The steering lies under the buttons and takes every touch they leave. */
export function pads(root: HTMLElement, c: Controls): void {
  // Long presses select text and open menus, and sliding in from the edge goes back a page. None of that while driving.
  root.addEventListener('touchstart', (e) => { if (!(e.target as Element).closest('.pause')) e.preventDefault(); }, { passive: false });
  root.addEventListener('contextmenu', (e) => e.preventDefault());

  wheel(root, c);
  root.append(hold('drift', 'Drift', (on) => { c.touch.drift = on; }), hold('brake', 'Brake', (on) => { c.touch.brake = on; }));
}

/** Lays out the kind of steering that was chosen, in place of the one before. */
export function wheel(root: HTMLElement, c: Controls): void {
  const zone = h('div', { class: `zone ${saved.wheel}` });
  root.querySelector('.zone')?.remove(); c.touch.steer = c.touch.key = 0;
  if (saved.wheel === 'arrows') arrows(zone, c); else slider(zone, c);
  root.prepend(zone);
}

/** The thumb slides from wherever it first touched. Past the end the middle comes along, so turning back is quick. */
function slider(zone: HTMLElement, c: Controls): void {
  const knob = h('i', {}), ring = h('div', { class: 'ring' }, knob); zone.append(ring);
  // As long as the way the thumb can go, so the knob stays under it.
  ring.style.setProperty('--way', `${reach() * 2}px`);
  let id = -1, x0 = 0;
  const set = (v: number): void => {
    const k = Math.min(1, Math.abs(v)); c.touch.steer = k < 0.06 ? 0 : Math.sign(v) * ((k - 0.06) / 0.94) ** 1.2;
    knob.style.transform = `translateX(${Math.sign(v) * k * reach()}px)`;
  };
  const start = (e: PointerEvent): void => {
    // A second finger further left is the steering thumb after all, and the first one only missed a button.
    if (id >= 0 && e.clientX > x0 - 40) return;
    id = e.pointerId; x0 = e.clientX; zone.setPointerCapture(id);
    ring.style.left = `${e.clientX}px`; ring.style.top = `${e.clientY}px`; ring.classList.add('on'); set(0);
  };
  const move = (e: PointerEvent): void => {
    if (e.pointerId !== id) return;
    const r = reach(), d = e.clientX - x0; if (Math.abs(d) > r * 1.12) x0 = e.clientX - Math.sign(d) * r * 1.12;
    set(d / r);
  };
  const end = (e: PointerEvent): void => { if (e.pointerId !== id) return; id = -1; set(0); ring.classList.remove('on'); ring.style.left = ring.style.top = ''; };
  zone.addEventListener('pointerdown', start); zone.addEventListener('pointermove', move); zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
}

/** Two big arrows. The thumb may slide from one to the other, and a second finger takes over from the first. */
function arrows(zone: HTMLElement, c: Controls): void {
  const both = [-1, 1].map((s) => h('div', { class: `arrow ${s < 0 ? 'to-left' : 'to-right'}` }, h('i', {}))), pair = h('div', { class: 'pair' }, ...both); zone.append(pair);
  const down = new Map<number, number>();
  const set = (): void => { const v = [...down.values()].at(-1) ?? 0; c.touch.key = v; both.forEach((b, i) => b.classList.toggle('on', v === (i ? 1 : -1))); };
  const side = (e: PointerEvent): number => { const r = pair.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? -1 : 1; };
  // A press beside or above the arrows counts too: nobody looks at their thumb while driving.
  zone.addEventListener('pointerdown', (e) => { const r = pair.getBoundingClientRect(); if (e.clientX > r.right + 30 || e.clientY < Math.min(r.top - 60, innerHeight * 0.45)) return; zone.setPointerCapture(e.pointerId); down.set(e.pointerId, side(e)); set(); });
  zone.addEventListener('pointermove', (e) => { if (down.has(e.pointerId)) { down.set(e.pointerId, side(e)); set(); } });
  for (const k of ['pointerup', 'pointercancel'] as const) zone.addEventListener(k, (e) => { if (down.delete(e.pointerId)) set(); });
}

function hold(cls: string, text: string, f: (on: boolean) => void): HTMLElement {
  const b = h('button', { class: `press ${cls}`, type: 'button', tabindex: -1 }, h('span', {}, text));
  b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); b.classList.add('on'); f(true); });
  for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => { b.classList.remove('on'); f(false); });
  return b;
}

/** A short buzz in the hand, on phones that can. */
export const buzz = (ms: number): void => { if (saved.buzz && typeof navigator.vibrate === 'function') navigator.vibrate(ms); };
