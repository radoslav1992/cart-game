import { DRIFT_AT, DRIFT_BOOST, MAX_CRUMBS, RACERS, type ItemId, type RacerId } from './config';
import { clamp, ease, lerp, wrap } from './math';
import type { Ground, Spot, Track } from './track';

export interface Input { steer: number; gas: boolean; brake: boolean; drift: boolean; item: boolean; back: boolean }
export const idle = (): Input => ({ steer: 0, gas: false, brake: false, drift: false, item: false, back: false });

export type EventKind = 'hop' | 'drift' | 'level' | 'boost' | 'pad' | 'wall' | 'bump' | 'land' | 'trick' | 'spin' | 'squash' | 'sneeze' | 'pop' | 'lost' | 'back' | 'splash'
  | 'box' | 'crumb' | 'item' | 'use' | 'count' | 'go' | 'lap' | 'last' | 'finish' | 'stall' | 'shatter' | 'stomp' | 'draft';
export interface Happening { kind: EventKind; car: number; x: number; y: number; z: number; n: number }

const GRAVITY = 40;
export const RADIUS = 1.35;

export class Car {
  x = 0; y = 0; z = 0; yaw = 0;
  vx = 0; vy = 0; vz = 0;
  /** How the ground under the car leans, for the picture and nothing else. */
  pitch = 0; roll = 0;
  steer = 0;
  /** From 0 to 1: how much the car itself turns away from the edge of the road. */
  help = 0;
  /**
   * From 0 to 1: how much the car follows the road by itself. The wheel then says where across the road to go
   * and no longer how hard to turn, which is what a thumb on glass can do well.
   */
  lane = 0;
  input: Input = idle();
  spot: Spot = { i: 0, s: 0, lat: 0 };
  ground: Ground = { y: 0, surface: 'road', slick: null, ramp: false };
  grounded = true; air = 0;
  /** -1 drifting left, 1 right, 0 not. */
  drift = 0; charge = 0; level = 0;
  boost = 0; power = 0;
  spin = 0; squash = 0; sneeze = 0; bubble = 0; cork = 0; safe = 0; stall = 0;
  trick = 0; draft = 0;
  /** Counts down while the car is off the track. */
  lost = 0;
  crumbs = 0;
  item: ItemId | null = null; count = 0; roulette = 0;
  /** Distance driven from the start line, in units. Going backwards takes it off again. */
  run = 0; lap = 0; rank = 1; time = 0; done = false; laps: number[] = [];
  wrong = 0;
  /** Multiplies the top speed of rivals, so that a race stays a race. */
  pull = 1;
  private hopHeld = false; private spent = false; private rampAgo = 9; private wall = 0;
  readonly top: number; readonly push: number; readonly turning: number; readonly mass: number;

  constructor(readonly id: number, readonly racer: RacerId, readonly human: boolean, top: number) {
    const r = RACERS[racer];
    this.top = top * (1 + (r.speed - 3) * 0.013);
    this.push = 0.92 + (r.pickup - 3) * 0.13;
    this.turning = 1.62 * (1 + (r.turning - 3) * 0.05);
    this.mass = 1 + (r.weight - 3) * 0.16;
  }
  get speed(): number { return this.vx * Math.sin(this.yaw) + this.vz * Math.cos(this.yaw); }
  get helpless(): boolean { return this.spin > 0 || this.squash > 0 || this.lost > 0; }
  get safeNow(): boolean { return this.safe > 0 || this.cork > 0 || this.lost > 0; }

  give(seconds: number, power = 1): void { this.boost = Math.max(this.boost, seconds); this.power = Math.max(this.boost > 0 ? this.power : 0, power); }

  /** Something hit the car. Returns whether it did anything. */
  hit(kind: 'spin' | 'squash', tell: (k: EventKind) => void): boolean {
    if (this.safeNow || this.helpless) return false;
    if (this.bubble > 0) { this.bubble = 0; this.safe = 0.8; tell('pop'); return false; }
    this.drift = this.charge = this.level = this.boost = 0;
    if (kind === 'spin') this.spin = 1.15; else this.squash = 1.5;
    this.crumbs = Math.max(0, this.crumbs - 3);
    this.vx *= 0.35; this.vz *= 0.35;
    if (kind === 'spin' && this.grounded) { this.vy = 7; this.grounded = false; }
    tell(kind);
    return true;
  }

  step(dt: number, track: Track, racing: boolean, tell: (k: EventKind, n?: number) => void): void {
    for (const k of ['boost', 'squash', 'sneeze', 'bubble', 'cork', 'safe', 'stall', 'wall'] as const) this[k] = Math.max(0, this[k] - dt);
    if (this.spin > 0 && (this.spin -= dt) <= 0) { this.spin = 0; this.safe = 1.2; }
    this.rampAgo += dt;
    if (this.lost > 0) { this.fall(dt, track, tell); return; }

    const inp = racing ? this.input : idle(), free = !this.helpless;
    const wish = clamp(inp.steer, -1, 1), steer = free ? this.guided(track, wish) : 0;
    this.steer += (steer - this.steer) * ease(this.drift ? 11 : 15, dt);
    const speed = this.speed, abs = Math.abs(speed), slick = this.grounded && this.ground.slick, side = this.grounded && this.ground.surface === 'side';

    // Hopping starts a drift; letting go of a long one pays out.
    const pressed = inp.drift && !this.hopHeld;
    this.hopHeld = inp.drift;
    if (pressed && free) {
      // Up from the road as it slopes, so that a hop is as short downhill as on the flat.
      if (this.grounded && speed > 4) { this.vy += 5.2; this.grounded = false; tell('hop'); }
      if (this.rampAgo < 0.28 && !this.trick) { this.trick = 0.001; tell('trick'); }
    }
    if (inp.drift && !this.drift && this.grounded && free && speed > 11) {
      const way = this.lane && !this.spent ? this.leaning(track, wish) : this.lane ? 0 : Math.abs(steer) > 0.3 ? Math.sign(steer) : 0;
      if (way) { this.drift = way; this.charge = this.level = 0; tell('drift'); }
    }
    if (!inp.drift) this.spent = false;
    if (this.drift) {
      const into = this.steer * this.drift;
      if (this.grounded && !side) this.charge += dt * (0.8 + 0.45 * clamp(into, -0.4, 1));
      while (this.level < 3 && this.charge >= DRIFT_AT[this.level]) tell('level', ++this.level);
      // Following the road, a drift ends by itself where the bend does.
      const over = this.lane > 0 && this.grounded && track.turn[track.index(this.spot.s + speed * 0.2)] * this.drift < 0.006 && track.turn[track.index(this.spot.s + speed * 0.5)] * this.drift < 0.006; if (over) this.spent = true;
      if (!inp.drift || over || speed < 8 || !free) {
        if (free && this.level && speed >= 8) { this.give(DRIFT_BOOST[this.level - 1], 1); tell('boost', this.level); }
        this.drift = this.charge = this.level = 0;
      }
    }

    const cork = this.cork > 0, boosting = this.boost > 0 || cork, feet = this.careful(track, inp);
    const bite = abs / (abs + 7) * (this.grounded ? 1 : 0.45);
    let rate = this.drift ? this.drift * this.turning * 1.42 * (0.74 + 0.6 * clamp(this.steer * this.drift, -1, 1)) : this.steer * this.turning * (slick ? 0.8 : 1);
    rate *= bite * (speed < -0.5 ? -1 : 1) * (boosting ? 0.94 : 1);
    this.yaw = wrap(this.yaw - rate * dt);

    // The car keeps rolling the way it went and is drawn back to where its nose points.
    if (this.grounded) {
      const total = Math.hypot(this.vx, this.vz), dir = speed < 0 ? Math.PI : 0;
      let v = total * (speed < 0 ? -1 : 1);
      if (total > 0.05) {
        let slip = wrap(Math.atan2(this.vx, this.vz) + dir - this.yaw);
        const grip = this.spin > 0 ? 0.6 : slick ? (slick === 'honey' ? 7 : 1.7) : this.drift ? 3.4 + 2.2 * this.lane : side ? 6 : 10;
        v *= 1 - Math.min(0.5, Math.abs(slip) * (this.drift ? 0.05 : 0.32) * dt);
        slip *= Math.exp(-grip * dt);
        const top = this.top * this.pull * (1 + this.crumbs * 0.006) * (side && !boosting ? 0.62 : 1) * (slick === 'honey' && !boosting ? 0.55 : 1) * (this.sneeze > 0 ? 0.66 : 1) * (this.squash > 0 ? 0.35 : 1) * (cork ? 1.6 : this.boost > 0 ? 1 + 0.34 * this.power : 1);
        v = this.drive(v, top, feet, dt, boosting, slick);
        const a = this.yaw + slip;
        this.vx = Math.sin(a) * v; this.vz = Math.cos(a) * v;
      } else {
        v = this.drive(0, this.top, inp, dt, boosting, slick);
        this.vx = Math.sin(this.yaw) * v; this.vz = Math.cos(this.yaw) * v;
      }
    } else if (inp.gas) { this.vx += Math.sin(this.yaw) * 5 * dt; this.vz += Math.cos(this.yaw) * 5 * dt; }

    this.x += this.vx * dt; this.z += this.vz * dt;
    this.follow(track);
    this.border(track, tell);
    this.height(dt, track, tell);

    const facing = Math.sin(this.yaw) * track.tx[this.spot.i] + Math.cos(this.yaw) * track.tz[this.spot.i];
    this.wrong = racing && facing < -0.35 ? this.wrong + dt : 0;
  }

  private guided(track: Track, steer: number): number {
    const own = this.kept(track, steer);
    return this.lane && this.speed > 4 ? lerp(own, this.along(track, steer), this.lane) : own;
  }

  /** Turns the wheel so that the car runs along the road, at an angle across it that `wish` asks for. */
  private along(track: Track, wish: number): number {
    const v = this.speed, { i, s, lat } = this.spot, j = track.index(s + v * 0.24), room = Math.min(track.w[i], track.w[j]) - 1.9, T = 0.7;
    // Never so far across that the edge is reached a moment from now.
    const reach = (to: number): number => Math.asin(clamp((to - lat) / (v * T), -0.6, 0.6)), across = clamp(wish * 0.5, reach(-room), reach(room));
    const off = wrap(Math.atan2(track.tx[j], track.tz[j]) - across - this.yaw), rate = track.turn[j] * v - off * 5.5, full = this.turning * v / (v + 7);
    // A drifting car always turns; the wheel only makes that tighter or wider.
    return this.drift ? clamp((rate * this.drift / (full * 1.42) - 0.74) / 0.6, -1, 1) * this.drift : clamp(rate / full, -1, 1);
  }
  /** Which way a drift goes when the car follows the road: with the bend, whatever the thumb is doing just then. */
  private leaning(track: Track, wish: number): number {
    const v = this.speed; let bend = 0; for (const t of [0.15, 0.4, 0.65]) { const b = track.turn[track.index(this.spot.s + v * t)]; if (Math.abs(b) > Math.abs(bend)) bend = b; }
    return Math.abs(bend) > 0.018 ? Math.sign(bend) : Math.abs(wish) > 0.6 ? Math.sign(wish) : 0;
  }
  /** With the car following the road, it also lifts off before bends that are too tight for its speed. */
  private careful(track: Track, inp: Input): Input {
    if (!this.lane || this.drift || !this.grounded || !inp.gas || this.boost > 0 || this.cork > 0) return inp;
    const v = this.speed; let sharp = 0;
    for (let d = v * 0.15; d < v * 0.75; d += 2) sharp = Math.max(sharp, Math.abs(track.turn[track.index(this.spot.s + d)]));
    const limit = (this.turning * 1.02) / Math.max(0.012, sharp);
    return v > limit + 1.5 ? { ...inp, gas: false, brake: v > limit + 5 } : inp;
  }

  /** Looks half a second ahead and turns the wheel back when that is beyond the edge. */
  private kept(track: Track, steer: number): number {
    const { i, lat } = this.spot;
    if (!this.help || this.speed < 5 || !this.grounded && track.kind[i] === 0) return steer;
    const along = Math.atan2(track.tx[i], track.tz[i]), ahead = track.index(this.spot.s + this.speed * 0.45), bend = wrap(Math.atan2(track.tx[ahead], track.tz[ahead]) - along);
    // Sideways drift against where the road is going, not only where it is now.
    const off = wrap(Math.atan2(this.vx, this.vz) - along - bend * 0.5), soon = lat - Math.sin(off) * this.speed * 0.45, room = Math.min(track.w[i], track.w[ahead]) - 1.9;
    const need = clamp((Math.abs(soon) - room) / 2.6, 0, 1) * this.help;
    return Math.abs(off) > 1.5 ? steer : lerp(steer, -Math.sign(soon), need);
  }

  private drive(v: number, top: number, inp: Input, dt: number, boosting: boolean, slick: Ground['slick'] | false): number {
    if (this.helpless || this.stall > 0) return v * Math.exp(-1.9 * dt);
    const lazy = slick && slick !== 'honey' ? 0.75 : 1;
    if (boosting) return v < top ? Math.min(top, v + 62 * dt) : v + (top - v) * ease(1.6, dt);
    if (inp.brake && !inp.gas || inp.brake && this.drift === 0) return v > 0.3 ? Math.max(0, v - 46 * lazy * dt) : Math.max(-11, v - 20 * dt);
    if (inp.gas) return v > top ? v + (top - v) * ease(1.7, dt) : Math.min(top, v + Math.max(1.5, 27 * this.push * lazy * (1 - (Math.max(0, v) / top) ** 1.6)) * dt);
    return Math.abs(v) < 0.2 ? 0 : v * Math.exp(-0.75 * dt);
  }

  /** Keeps track of where on the road the car is, and how far it has gone. */
  follow(track: Track): void {
    const was = this.spot.s;
    this.spot = track.find(this.x, this.z, this.spot.i);
    this.run += ((this.spot.s - was + track.length * 1.5) % track.length) - track.length / 2;
  }

  private border(track: Track, tell: (k: EventKind, n?: number) => void): void {
    const { i, lat } = this.spot, [lo, hi] = track.limits(i), r = RADIUS * 0.75;
    const over = lat < lo + r ? lat - lo - r : lat > hi - r ? lat - hi + r : 0;
    if (!over || this.y < track.y[i] - 2) return;
    const rx = -track.tz[i], rz = track.tx[i];
    this.x -= rx * over; this.z -= rz * over;
    this.spot.lat -= over;
    const into = this.vx * rx + this.vz * rz;
    if (into * over <= 0) return;
    const hard = Math.abs(into);
    this.vx -= rx * into * 1.35; this.vz -= rz * into * 1.35;
    // Glancing along the edge costs little; driving straight at it costs a lot.
    const loss = clamp(hard / 26, 0, 0.55);
    this.vx *= 1 - loss; this.vz *= 1 - loss;
    // A nudge back towards the road, so nobody has to reverse out.
    const along = Math.atan2(track.tx[i], track.tz[i]), off = wrap(along - this.yaw);
    if (Math.abs(off) < 1.5) this.yaw = wrap(this.yaw + off * clamp(hard * 0.02, 0.02, 0.3));
    if (hard > 5 && !this.wall) { this.wall = 0.3; tell('wall', hard); if (hard > 12 && this.drift) this.drift = this.charge = this.level = 0; }
  }

  private height(dt: number, track: Track, tell: (k: EventKind, n?: number) => void): void {
    const was = this.ground, g = track.ground(this.x, this.z, this.spot);
    this.ground = g;
    if (this.grounded) {
      const drop = this.y - g.y;
      // Small dips are followed. Ramps, edges and sharp crests throw the car.
      if (drop > (was.ramp && !g.ramp ? 0.05 : 0.32)) {
        this.grounded = false; this.air = 0;
        if (was.ramp) { this.rampAgo = 0; this.vy = Math.max(this.vy, 9.5); if (this.input.drift && !this.drift && !this.trick && !this.helpless) { this.trick = 0.001; tell('trick'); } }
      } else {
        this.vy = clamp((g.y - this.y) / dt, -22, 16);
        this.y = g.y;
      }
    }
    if (!this.grounded) {
      this.air += dt;
      if (this.trick) this.trick += dt;
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= g.y && g.surface !== 'none' && this.y > g.y - 3) {
        this.y = g.y; this.grounded = true;
        if (this.air > 0.35) tell('land', -this.vy);
        if (this.trick && !this.helpless) { this.give(0.75, 0.85); tell('boost', 1); }
        this.trick = 0; this.air = 0;
        this.vy = 0;
      } else if (this.y < track.y[this.spot.i] - (track.def.drop ?? 7)) {
        this.lost = 1.9; this.drift = this.charge = this.level = this.boost = this.trick = this.cork = 0;
        this.crumbs = Math.max(0, this.crumbs - 3);
        tell('lost');
      }
    }
    const { i } = this.spot, a = (i + 2) % track.n, b = (i + track.n - 2) % track.n;
    if (this.grounded && g.surface !== 'none') {
      const e = 1.1, sx = Math.sin(this.yaw) * e, sz = Math.cos(this.yaw) * e;
      const h = (x: number, z: number): number => { const q = track.ground(x, z, track.find(x, z, i, 4)); return q.surface === 'none' || Math.abs(q.y - this.y) > 1.6 ? this.y : q.y; };
      const p = Math.atan2(h(this.x + sx, this.z + sz) - h(this.x - sx, this.z - sz), 2 * e), r = Math.atan2(h(this.x - sz, this.z + sx) - h(this.x + sz, this.z - sx), 2 * e);
      this.pitch = lerp(this.pitch, p, ease(16, dt)); this.roll = lerp(this.roll, r, ease(16, dt));
    } else {
      const level = (track.y[a] - track.y[b]) / (4 * track.step);
      this.pitch = lerp(this.pitch, clamp(this.vy * 0.025, -0.35, 0.35) + level * 0.3, ease(4, dt)); this.roll = lerp(this.roll, 0, ease(5, dt));
    }
  }

  /** Off the edge: sink out of sight, then come back in a bubble over the middle of the road. */
  private fall(dt: number, track: Track, tell: (k: EventKind, n?: number) => void): void {
    const was = this.lost;
    this.lost -= dt;
    if (was > 1.15 && this.lost <= 1.15) {
      // Past a gap if there is one, since nobody can jump it from a standstill. Otherwise a little way back.
      let s = this.spot.s - 4, gap = -1;
      for (let k = -14; k < 34; k++) if (track.kind[track.index(this.spot.s + k)] === 3) gap = k;
      if (gap > -14) s = this.spot.s + gap + 5;
      else while (track.ramp(s, 0) || track.ramp(s + 4, 0)) s -= 3;
      const p = track.point(s);
      this.run += ((s - this.spot.s + track.length * 1.5) % track.length) - track.length / 2;
      this.x = p.x; this.y = p.y + 5; this.z = p.z; this.yaw = p.yaw;
      this.spot = track.find(p.x, p.z, p.i);
      this.vx = this.vy = this.vz = this.pitch = this.roll = this.steer = 0;
      this.spin = this.squash = 0;
      tell('back');
    }
    if (this.lost > 1.15) {
      this.vy -= GRAVITY * 0.5 * dt; this.vx *= Math.exp(-2 * dt); this.vz *= Math.exp(-2 * dt);
      this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    } else if (this.lost > 0) {
      this.y = lerp(this.y, track.y[this.spot.i] + 1.2, ease(3.5, dt));
    } else {
      this.lost = 0; this.safe = 1.5; this.grounded = false; this.air = 0; this.vy = 0;
      tell('pop');
    }
  }

  collect(): boolean { if (this.crumbs >= MAX_CRUMBS) return false; this.crumbs++; return true; }
}

/** Two cars touching push each other away, the heavier one less. */
export function bump(a: Car, b: Car): number {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), need = RADIUS * 1.72;
  if (d >= need || Math.abs(a.y - b.y) > 1.8 || a.lost || b.lost) return 0;
  const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0, ma = a.mass * (a.cork ? 6 : a.boost ? 1.4 : 1), mb = b.mass * (b.cork ? 6 : b.boost ? 1.4 : 1), sum = ma + mb;
  const over = need - d;
  a.x -= nx * over * (mb / sum); a.z -= nz * over * (mb / sum); b.x += nx * over * (ma / sum); b.z += nz * over * (ma / sum);
  const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
  if (closing <= 0) return 0;
  const j = Math.min(closing * 1.25 + 1.2, 20) / (1 / ma + 1 / mb);
  a.vx -= nx * j / ma; a.vz -= nz * j / ma; b.vx += nx * j / mb; b.vz += nz * j / mb;
  return closing;
}
