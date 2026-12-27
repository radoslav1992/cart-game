import { ITEMS, LAPS, ODDS, PACES, RACER_IDS, type ItemId, type PaceId, type RacerId } from './config';
import { bump, Car, idle, RADIUS, type EventKind, type Happening } from './car';
import { clamp, ease, lerp, rng, smooth, wrap, type Rand } from './math';
import type { Hazard, Spot, Track } from './track';
import { think } from './rival';

export interface Thing { id: number; kind: 'marble' | 'wasp' | 'jam'; by: number; x: number; y: number; z: number; vx: number; vz: number; vy: number; spot: Spot; age: number; bounces: number; target: number; r: number; gone: boolean }
export interface Pickup { x: number; y: number; z: number; s: number; lat: number; i: number; off: number }
export interface Obstacle { def: Hazard; x: number; y: number; z: number; r: number;
  /** For rolling things the angle rolled, for stomping ones the height above the road, for sprays how strong. */
  turn: number; lat: number; s: number; down: boolean; yaw: number }

export interface RaceOptions { track: Track; pace: PaceId; you: RacerId | null; rivals: number; laps?: number; seed?: number; items?: boolean; grid?: RacerId[]; alone?: boolean;
  /** How fast a car driving by itself goes, as a part of full speed. Without it, rivals keep an eye on the player. */
  pull?: number }
const GO = 3.4;

export class Race {
  readonly track: Track;
  readonly cars: Car[] = [];
  readonly boxes: Pickup[] = [];
  readonly crumbs: Pickup[] = [];
  readonly obstacles: Obstacle[] = [];
  things: Thing[] = [];
  /** What happened since this list was last emptied, for sounds and sparks. */
  events: Happening[] = [];
  /** Seconds since the start signal. Below zero the cars wait. */
  time = -GO;
  readonly laps: number;
  readonly rand: Rand;
  readonly top: number; readonly skill: number;
  over = false;
  private next = 1; private revs: number[] = [];
  readonly items: boolean;

  constructor(readonly options: RaceOptions) {
    const { track, pace, you, rivals } = options;
    this.track = track; this.laps = options.laps ?? track.def.laps ?? LAPS; this.items = options.items ?? true;
    this.rand = rng(options.seed ?? 1);
    this.top = PACES[pace].top; this.skill = PACES[pace].skill;
    const others = RACER_IDS.filter((r) => r !== you);
    for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
    const order: RacerId[] = options.grid ?? [...others.slice(0, rivals), ...(you ? [you] : [])];
    order.forEach((racer, place) => {
      const car = new Car(place, racer, racer === you, this.top);
      const s = -5 - Math.floor(place / 2) * 5.2 - (place % 2) * 2.4, p = track.point(s, (place % 2 ? 1 : -1) * Math.min(3, track.w[track.index(s)] * 0.42));
      Object.assign(car, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, run: s, rank: place + 1 });
      car.spot = track.find(p.x, p.z, p.i);
      this.cars.push(car); this.revs.push(0);
    });
    // Alone against the clock there are no sweets to pick up, but three sugar cubes to spend well.
    if (options.alone) for (const c of this.cars) { c.item = 'sugar3'; c.count = 3; }
    const put = (s: number, lat: number): Pickup => { const p = track.point(s, lat); return { x: p.x, y: p.y + track.ramp(s, lat), z: p.z, s: (s + track.length) % track.length, lat, i: p.i, off: 0 }; };
    if (this.items) for (const b of track.def.boxes) { const s = track.at(b), w = track.w[track.index(s)] * 0.72; for (let k = -2; k <= 2; k++) this.boxes.push(put(s, (k / 2) * w)); }
    for (const [from, to, a, b] of track.def.crumbs) {
      const s0 = track.at(from), len = (track.at(to) - s0 + track.length) % track.length, n = Math.max(1, Math.round(len / 4.4));
      for (let k = 0; k <= n; k++) this.crumbs.push(put(s0 + (len * k) / n, lerp(a, b, k / n)));
    }
    for (const def of track.def.hazards ?? []) {
      const s = track.at(def.kind === 'spray' ? (def.at[0] + def.at[1]) / 2 : def.at), p = track.point(s);
      this.obstacles.push({ def, x: p.x, y: p.y, z: p.z, r: def.kind === 'spray' ? 0 : def.r, turn: 0, lat: def.kind === 'stomp' ? def.lat : 0, s, down: false, yaw: p.yaw });
    }
    this.hazards(0);
  }

  get you(): Car | undefined { return this.cars.find((c) => c.human); }
  tell(car: Car | null, kind: EventKind, n = 0, at: { x: number; y: number; z: number } = car ?? { x: 0, y: 0, z: 0 }): void {
    this.events.push({ kind, car: car ? car.id : -1, x: at.x, y: at.y, z: at.z, n });
  }

  step(dt: number): void {
    const was = this.time;
    this.time += dt;
    if (was < 0) this.countdown(was, dt);
    this.hazards(dt);
    const racing = this.time >= 0;
    for (const car of this.cars) {
      if (!car.human || car.done) think(this, car, dt);
      if (racing) { this.usage(car, dt); this.carry(car, dt); }
      car.step(dt, this.track, racing, (k, n) => this.tell(car, k, n));
    }
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) {
      const a = this.cars[i], b = this.cars[j], hard = bump(a, b);
      if (hard > 3) this.tell(a, 'bump', hard, { x: (a.x + b.x) / 2, y: a.y + 0.8, z: (a.z + b.z) / 2 });
      if (hard) { if (a.cork && !b.cork) this.strike(b, 'spin'); else if (b.cork && !a.cork) this.strike(a, 'spin'); }
    }
    this.pickups(dt);
    this.fly(dt);
    if (racing) { this.rank(dt); this.drafting(dt); }
  }

  private countdown(was: number, dt: number): void {
    for (const n of [3, 2, 1]) if (was < -n && this.time >= -n) this.tell(null, 'count', n);
    this.cars.forEach((c, i) => {
      if (c.input.gas) this.revs[i] += dt; else this.revs[i] = 0;
      if (this.time >= 0) {
        // Press go just after "1" for a flying start. Holding it all along floods the engine.
        const held = c.human ? this.revs[i] : this.rand() < 0.35 * this.skill ? 0.6 : 0;
        if (held > 0.25 && held < 1.05) { c.give(1.1, 1); this.tell(c, 'boost', 2); } else if (held > 2.2) { c.stall = 0.9; this.tell(c, 'stall'); }
      }
    });
    if (this.time >= 0) this.tell(null, 'go');
  }

  strike(car: Car, kind: 'spin' | 'squash'): boolean { return car.hit(kind, (k) => this.tell(car, k)); }

  /** Sweets, crumbs and the strips that fire a car forward. */
  private pickups(dt: number): void {
    for (const p of this.boxes) if (p.off > 0) p.off -= dt;
    for (const p of this.crumbs) if (p.off > 0) p.off -= dt;
    for (const c of this.cars) {
      if (c.lost) continue;
      for (const p of this.boxes) if (p.off <= 0 && (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < 4.4 && Math.abs(p.y - c.y) < 3) {
        p.off = 2.4; this.tell(c, 'box', 0, p);
        if (!c.item && !c.roulette) c.roulette = 1.15;
      }
      for (const p of this.crumbs) if (p.off <= 0 && (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < 3.2 && Math.abs(p.y - c.y) < 2.4 && c.collect()) { p.off = 9; this.tell(c, 'crumb', c.crumbs, p); }
      if (c.grounded) for (const [at, lat] of this.track.def.pads ?? []) {
        const d = wrapTo(c.spot.s - this.track.at(at), this.track.length);
        if (Math.abs(d) < 2.6 && Math.abs(c.spot.lat - lat) < 2.2) { if (c.boost < 0.6) this.tell(c, 'pad'); c.give(0.95, 1.1); }
      }
    }
  }

  /** A belt moves whatever stands on it. */
  private carry(c: Car, dt: number): void {
    const { track } = this;
    if (!c.grounded || c.lost) return;
    for (const b of track.def.belts ?? []) if (c.spot.lat > b.lat[0] && c.spot.lat < b.lat[1] && track.within(c.spot.s, b.at) >= 0) { const i = c.spot.i; c.x += track.tx[i] * b.speed * dt; c.z += track.tz[i] * b.speed * dt; }
  }

  private usage(c: Car, dt: number): void {
    if (c.roulette > 0 && (c.roulette -= dt) <= 0) {
      c.roulette = 0;
      const list = Object.keys(ODDS) as ItemId[], n = this.cars.length, at = n > 1 ? Math.round(((c.rank - 1) / (n - 1)) * 7) : 3;
      let r = this.rand() * list.reduce((a, k) => a + ODDS[k][at], 0);
      c.item = list.find((k) => (r -= ODDS[k][at]) < 0) ?? 'sugar';
      c.count = c.item === 'sugar3' ? 3 : 1;
      this.tell(c, 'item');
    }
    if (c.input.item && c.item && !c.helpless) this.use(c);
    c.input.item = false;
  }

  use(c: Car): void {
    const item = c.item!, sin = Math.sin(c.yaw), cos = Math.cos(c.yaw), back = c.input.back;
    this.tell(c, 'use', (Object.keys(ITEMS) as ItemId[]).indexOf(item));
    if (--c.count <= 0) c.item = null;
    const thing = (kind: Thing['kind'], ahead: number, v: number, r: number): Thing => {
      const x = c.x + sin * ahead, z = c.z + cos * ahead;
      const t: Thing = { id: this.next++, kind, by: c.id, x, y: c.y + 0.7, z, vx: sin * v, vz: cos * v, vy: 0, spot: this.track.find(x, z, c.spot.i), age: 0, bounces: 0, target: -1, r, gone: false };
      this.things.push(t); return t;
    };
    if (item === 'sugar' || item === 'sugar3') { c.give(1.25, 1.05); this.tell(c, 'boost', 2); }
    else if (item === 'marble') thing('marble', back ? -3 : 3, back ? -this.top * 1.1 : Math.max(this.top * 1.65, c.speed + 14), 0.75);
    else if (item === 'jam') { const t = thing('jam', back ? 3 : -2.8, back ? c.speed + 16 : Math.max(0, c.speed * 0.15), 1.5); t.vy = back ? 11 : 4; }
    else if (item === 'bubble') c.bubble = 9;
    else if (item === 'cork') { c.cork = 4.2; c.drift = c.charge = c.level = 0; }
    else if (item === 'pepper') { for (const o of this.cars) if (o.rank < c.rank && !o.done && !o.safeNow) { if (o.bubble) { o.bubble = 0; this.tell(o, 'pop'); } else { o.sneeze = 2.6 - 0.12 * o.rank; o.boost = 0; this.tell(o, 'sneeze'); } } }
    else if (item === 'wasp') { const t = thing('wasp', 2.5, this.top * 1.5, 0.8); t.target = this.cars.find((o) => o.rank === c.rank - 1)?.id ?? -1; }
  }

  private fly(dt: number): void {
    const { track } = this;
    for (const t of this.things) {
      t.age += dt;
      if (t.kind === 'wasp') {
        const prey = this.cars[t.target], v = this.top * 1.62;
        // Along the road first, and straight for the car once it is close.
        const gap = prey ? Math.hypot(prey.x - t.x, prey.z - t.z) : 1e9;
        const aim = prey && gap < 16 && !prey.lost ? prey : track.point(t.spot.s + 9, track.line[t.spot.i]);
        const want = Math.atan2(aim.x - t.x, aim.z - t.z), a = Math.atan2(t.vx, t.vz), b = a + wrap(want - a) * ease(gap < 16 ? 9 : 7, dt);
        t.vx = Math.sin(b) * v; t.vz = Math.cos(b) * v;
        t.x += t.vx * dt; t.z += t.vz * dt; t.spot = track.find(t.x, t.z, t.spot.i);
        t.y += (track.point(t.spot.s, clamp(t.spot.lat, -8, 8)).y + 1.7 + Math.sin(t.age * 9) * 0.25 - t.y) * ease(8, dt);
        if (t.age > 9) t.gone = true;
      } else if (t.kind === 'marble' || t.age < 0.9 || t.vy) {
        t.x += t.vx * dt; t.z += t.vz * dt; t.spot = track.find(t.x, t.z, t.spot.i);
        const g = track.ground(t.x, t.z, t.spot), low = t.kind === 'jam' ? 0.06 : 0.75;
        t.vy -= 34 * dt; t.y += t.vy * dt;
        if (g.surface !== 'none' && t.y <= g.y + low && t.y > g.y - 2.5) { t.y = g.y + low; t.vy = 0; if (t.kind === 'jam') t.vx = t.vz = 0; }
        if (t.y < track.y[t.spot.i] - 8 || t.age > 11 && t.kind === 'marble') t.gone = true;
        const [lo, hi] = track.limits(t.spot.i), i = t.spot.i, rx = -track.tz[i], rz = track.tx[i];
        if (t.spot.lat < lo + 0.75 || t.spot.lat > hi - 0.75) {
          const out = t.spot.lat < 0 ? -1 : 1, into = (t.vx * rx + t.vz * rz) * out, over = t.spot.lat < 0 ? lo + 0.75 - t.spot.lat : t.spot.lat - hi + 0.75;
          t.x -= rx * out * over; t.z -= rz * out * over;
          if (into > 0) { t.vx -= 2 * into * rx * out; t.vz -= 2 * into * rz * out; if (t.kind === 'marble') { this.tell(null, 'shatter', 0, t); if (++t.bounces > 5) t.gone = true; } }
        }
      }
      if (t.kind === 'jam' && t.age > 45) t.gone = true;
      if (t.gone) continue;
      for (const c of this.cars) {
        if (c.id === t.by && t.age < (t.kind === 'jam' ? 1.2 : 0.5) || c.lost) continue;
        if ((c.x - t.x) ** 2 + (c.z - t.z) ** 2 < (t.r + RADIUS * 0.8) ** 2 && Math.abs(c.y + 0.7 - t.y) < 1.9) { this.strike(c, 'spin'); t.gone = true; this.tell(c, 'shatter', 1, t); break; }
      }
      // Two things that meet break each other, so jam behind you stops a marble.
      if (!t.gone) for (const o of this.things) if (o !== t && !o.gone && o.by !== t.by && t.kind !== 'jam' && (o.x - t.x) ** 2 + (o.z - t.z) ** 2 < (o.r + t.r) ** 2 && Math.abs(o.y - t.y) < 2) { o.gone = t.gone = true; this.tell(null, 'shatter', 1, t); break; }
    }
    if (this.things.some((t) => t.gone)) this.things = this.things.filter((t) => !t.gone);
  }

  private hazards(dt: number): void {
    const { track } = this, now = this.time + 20;
    for (const h of this.obstacles) {
      const { def } = h, f = (now / def.every) % 1;
      if (def.kind === 'roll') {
        const lat = Math.sin(f * Math.PI * 2) * def.reach, p = track.point(h.s, lat);
        h.turn += (lat - h.lat) / def.r; h.lat = lat; h.x = p.x; h.z = p.z; h.y = Math.max(p.y, Math.abs(lat) > track.w[p.i] ? track.landAt(p.x, p.z) : p.y) + def.r;
      } else if (def.kind === 'stomp') {
        const p = track.point(h.s, def.lat), was = h.down;
        // Up slowly, a short shiver as a warning, then down fast.
        h.turn = f < 0.5 ? 6 * smooth(0, 0.5, f) : f < 0.72 ? 6 + Math.sin(f * 260) * 0.1 : f < 0.77 ? 6 * (1 - ((f - 0.72) / 0.05) ** 2) : 0;
        h.x = p.x; h.y = p.y; h.z = p.z; h.lat = def.lat; h.down = h.turn < 1.6;
        if (h.down && !was && dt) this.tell(null, 'stomp', 0, h);
      } else h.turn = smooth(0.35, 0.45, f) * (1 - smooth(0.85, 0.95, f));
      if (!dt) continue;
      for (const c of this.cars) {
        if (c.lost) continue;
        if (def.kind === 'spray') {
          if (h.turn > 0.1 && track.within(c.spot.s, def.at) >= 0 && !c.cork) { const i = c.spot.i, a = 17 * h.turn * -def.from * dt; c.vx += -track.tz[i] * a; c.vz += track.tx[i] * a; }
          continue;
        }
        const dx = c.x - h.x, dz = c.z - h.z, d = Math.hypot(dx, dz), need = def.r + RADIUS * 0.8;
        if (d >= need || c.y > h.y + def.r * 0.9 + (def.kind === 'stomp' ? 6 : 0)) continue;
        if (def.kind === 'roll') { if (this.strike(c, 'spin')) { c.vx += (dx / d) * 12; c.vz += (dz / d) * 12; } c.x = h.x + (dx / d) * need; c.z = h.z + (dz / d) * need; }
        else if (h.down) {
          if (h.turn > 0.1 || !h.turn && f < 0.8) this.strike(c, 'squash');
          c.x = h.x + (dx / (d || 1)) * need; c.z = h.z + (dz / (d || 1)) * need;
          const into = (c.vx * dx + c.vz * dz) / (d || 1); if (into < 0) { c.vx -= (dx / d) * into * 1.3; c.vz -= (dz / d) * into * 1.3; }
        }
      }
    }
  }

  private rank(dt: number): void {
    const L = this.track.length;
    for (const c of this.cars) {
      if (c.done) continue;
      c.time += dt;
      const lap = Math.floor(c.run / L);
      if (lap > c.lap) {
        c.lap = lap; c.laps.push(c.time - c.laps.reduce((a, b) => a + b, 0));
        if (lap >= this.laps) { c.done = true; this.tell(c, 'finish', c.rank); }
        else this.tell(c, lap === this.laps - 1 ? 'last' : 'lap', c.laps.at(-1));
      }
    }
    const order = [...this.cars].sort((a, b) => a.done && b.done ? a.time - b.time : a.done ? -1 : b.done ? 1 : b.run - a.run);
    order.forEach((c, i) => { c.rank = i + 1; });
    this.over = this.cars.every((c) => c.done);
    const pace = PACES[this.options.pace], you = this.you, ref = you && !you.done ? you.run : order.find((c) => !c.done)?.run ?? 0;
    // Rivals ease off a little when far ahead of the player and hurry a little when far behind.
    for (const c of this.cars) c.pull = c.human ? 1 : this.options.pull ? this.options.pull : c.done ? 0.8 : pace.rivals * (1 - clamp((c.run - ref - (4 - c.id) * 9) / 110, -0.6, 1) * pace.elastic);
  }

  /** Staying right behind someone for a moment pulls you along. */
  private drafting(dt: number): void {
    for (const c of this.cars) {
      let near = false;
      const sin = Math.sin(c.yaw), cos = Math.cos(c.yaw);
      if (c.grounded && c.speed > this.top * 0.75 && !c.boost) for (const o of this.cars) {
        if (o === c || o.lost) continue;
        const dx = o.x - c.x, dz = o.z - c.z, ahead = dx * sin + dz * cos;
        if (ahead > 2.5 && ahead < 13 && Math.abs(dx * cos - dz * sin) < 1.6 && Math.abs(o.y - c.y) < 2) near = true;
      }
      c.draft = near ? c.draft + dt : Math.max(0, c.draft - dt * 2);
      if (c.draft > 1.25) { c.draft = 0; c.give(0.9, 0.75); this.tell(c, 'draft'); }
    }
  }

  /** The order everyone would finish in, with a time for those still driving. */
  results(): { car: Car; time: number }[] {
    const left = (c: Car): number => c.time + Math.max(0, this.laps * this.track.length - c.run) / (this.top * 0.88);
    return [...this.cars].sort((a, b) => a.rank - b.rank).map((car) => ({ car, time: car.done ? car.time : left(car) }));
  }
}
export const wrapTo = (d: number, L: number): number => d - L * Math.round(d / L);
export { idle };
