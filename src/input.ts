import type { Input } from './sim/car';
import { clamp, ease } from './sim/math';

const KEYS: Record<string, 'left' | 'right' | 'gas' | 'brake' | 'drift' | 'item' | 'back'> = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake',
  Space: 'drift', ShiftLeft: 'drift', ShiftRight: 'drift', KeyE: 'item', KeyX: 'item', Enter: 'item', KeyQ: 'back', KeyC: 'back',
};
export type Nav = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back';

/** Keyboard, touch and gamepad, all turned into the same few wishes. */
export class Controls {
  private down = new Set<string>(); private steer = 0; private tapped = false;
  /** Set by the buttons on the screen. */
  readonly touch = { on: false, steer: 0, drift: false, brake: false, back: false };
  private pad = { was: [] as boolean[], x: 0, y: 0 };
  onPause: () => void = () => {}; onNav: (n: Nav) => void = () => {}; onAny: () => void = () => {};
  /** While driving, the arrow keys belong to the car and not to the page. */
  driving = false;

  constructor() {
    addEventListener('keydown', (e) => {
      this.onAny();
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) this.onPause(); return; }
      if (!this.driving) { const n = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as Record<string, Nav>)[e.code]; if (n && !(e.target instanceof HTMLInputElement && (n === 'left' || n === 'right'))) { e.preventDefault(); this.onNav(n); } return; }
      const k = KEYS[e.code]; if (!k) return;
      e.preventDefault(); if (k === 'item' && !e.repeat) this.tapped = true; this.down.add(e.code);
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => { this.down.clear(); Object.assign(this.touch, { steer: 0, drift: false, brake: false, back: false }); });
    addEventListener('pointerdown', () => this.onAny());
  }
  private held(k: string): boolean { for (const c of this.down) if (KEYS[c] === k) return true; return false; }
  use(): void { this.tapped = true; }
  clear(): void { this.down.clear(); this.steer = 0; this.tapped = false; }

  read(into: Input, dt: number): void {
    const p = this.gamepad(), key = Number(this.held('right')) - Number(this.held('left'));
    // Keys are all or nothing, so the wheel is turned over a moment. A quick tap is a small correction.
    this.steer += (key - this.steer) * ease(key ? (key * this.steer < 0 ? 16 : 6.5) : 10, dt); if (Math.abs(this.steer) < 0.01) this.steer = 0;
    const t = this.touch, s = p && Math.abs(p.x) > 0.12 ? Math.sign(p.x) * ((Math.abs(p.x) - 0.12) / 0.88) ** 1.25 : 0;
    into.steer = clamp(this.steer + t.steer + s, -1, 1);
    into.brake = this.held('brake') || t.brake || !!p?.brake;
    into.gas = this.held('gas') || !!p?.gas || (t.on && !t.brake);
    into.drift = this.held('drift') || t.drift || !!p?.drift;
    into.back = this.held('back') || t.back || !!p?.back;
    into.item ||= this.tapped || !!p?.item; this.tapped = false;
  }
  private gamepad(): { x: number; gas: boolean; brake: boolean; drift: boolean; back: boolean; item: boolean } | null {
    const g = typeof navigator.getGamepads === 'function' ? [...navigator.getGamepads()].find((q) => q?.connected && q.mapping === 'standard') : null;
    if (!g) return null;
    const b = (i: number): boolean => !!g.buttons[i]?.pressed || (g.buttons[i]?.value ?? 0) > 0.3, new_ = (i: number): boolean => b(i) && !this.pad.was[i];
    const x = b(14) ? -1 : b(15) ? 1 : g.axes[0] ?? 0, y = b(12) ? -1 : b(13) ? 1 : g.axes[1] ?? 0, item = new_(2) || new_(3);
    if (new_(9)) this.onPause();
    if (!this.driving) {
      if (Math.abs(x) > 0.6 && Math.abs(this.pad.x) <= 0.6) this.onNav(x < 0 ? 'left' : 'right');
      if (Math.abs(y) > 0.6 && Math.abs(this.pad.y) <= 0.6) this.onNav(y < 0 ? 'up' : 'down');
      if (new_(0)) this.onNav('ok'); if (new_(1)) this.onNav('back');
    }
    this.pad = { was: g.buttons.map((_, i) => b(i)), x, y };
    return { x, gas: b(0) || b(7), brake: b(1) || b(6), drift: b(4) || b(5), back: b(10) || b(11), item };
  }
  /** Outside of a race nobody asks for the wheel, but the menus still want the gamepad. */
  idle(): void { this.gamepad(); }
}
