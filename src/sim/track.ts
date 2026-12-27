import { clamp, lerp, smooth, wrap } from './math';

/**
 * A place the road passes through. Places are numbered from 0, and everything else on a track is given in
 * those numbers: 4.5 is halfway between places 4 and 5.
 */
export interface Place { x: number; z: number; y?: number;
  /** Half the width of the road. */
  w?: number;
  /** How far one can drive beside the road, left and right, before the border. */
  left?: number; right?: number;
  /** Multiplies how much the road leans into its corners. */
  bank?: number }

/** From, to, and for some things the sideways range. Sideways is measured in units, right is positive. */
export type Stretch = [from: number, to: number];
export interface Ramp { at: Stretch; height: number; lat?: [number, number]; look: string }
export interface Slick { at: Stretch; lat: [number, number]; kind: 'milk' | 'soap' | 'honey' }
export type Hazard =
  | { kind: 'roll'; at: number; reach: number; r: number; every: number; look: string }
  | { kind: 'stomp'; at: number; lat: number; r: number; every: number; look: string }
  | { kind: 'spray'; at: Stretch; from: -1 | 1; every: number; look: string };

export interface TrackDef {
  id: string; name: string; places: Place[]; scale?: number;
  w: number; side: number; laps?: number;
  /** Road in the air, without ground under it. Open ones have no rails, so cars can fall off. */
  bridges?: { at: Stretch; open?: boolean }[];
  gaps?: Stretch[];
  ramps?: Ramp[]; slicks?: Slick[]; hazards?: Hazard[];
  /** Moving belts in the road. They carry along whatever stands on them, forwards or backwards. */
  belts?: { at: Stretch; lat: [number, number]; speed: number }[];
  /** Boost strips: place number and sideways offset. */
  pads?: [number, number][];
  boxes: number[];
  /** Rows of crumbs: from, to, and the sideways offset at both ends. */
  crumbs: [number, number, number, number][];
  land: { x: number; z: number; height: (x: number, z: number) => number };
  /** Falling this far under the road counts as lost. */
  drop?: number;
}

export interface Spot { i: number; s: number; lat: number }
export interface Ground { y: number; surface: 'road' | 'side' | 'none'; slick: Slick['kind'] | null; ramp: boolean }

const CELL = 2.5;

/** A closed road, measured out in even steps, with the land around it. No graphics in here. */
export class Track {
  readonly n: number;
  readonly length: number;
  readonly step: number;
  readonly x: Float32Array; readonly y: Float32Array; readonly z: Float32Array;
  /** The direction of the road, level with the ground. */
  readonly tx: Float32Array; readonly tz: Float32Array;
  readonly w: Float32Array; readonly bank: Float32Array; readonly left: Float32Array; readonly right: Float32Array;
  /** How sharply it turns, right is positive. One over the radius. */
  readonly turn: Float32Array;
  /** 0 on the land, 1 bridge with rails, 2 open bridge, 3 nothing there. */
  readonly kind: Uint8Array;
  /** Where a good driver would be, sideways. */
  readonly line: Float32Array;
  readonly nx: number; readonly nz: number;
  readonly land: Float32Array;
  private readonly marks: number[] = [];

  constructor(readonly def: TrackDef) {
    const k = def.scale ?? 1, P = def.places, m = P.length, SUB = 40;
    const at = (i: number): Place => P[((i % m) + m) % m];
    // A smooth curve through all places, finely divided first and then measured out evenly.
    const raw: number[][] = [];
    for (let i = 0; i < m; i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const knot = (p: Place, q: Place): number => Math.max(Math.sqrt(Math.hypot(q.x - p.x, q.z - p.z)), 1e-3);
      const t0 = 0, t1 = knot(a, b), t2 = t1 + knot(b, c), t3 = t2 + knot(c, d);
      for (let j = 0; j < SUB; j++) {
        const t = lerp(t1, t2, j / SUB), f = j / SUB, e = f * f * (3 - 2 * f);
        const mix = (g: (p: Place) => number): number => {
          const A1 = lerp(g(a), g(b), (t - t0) / (t1 - t0)), A2 = lerp(g(b), g(c), (t - t1) / (t2 - t1)), A3 = lerp(g(c), g(d), (t - t2) / (t3 - t2));
          return lerp(lerp(A1, A2, (t - t0) / (t2 - t0)), lerp(A2, A3, (t - t1) / (t3 - t1)), (t - t1) / (t2 - t1));
        };
        const flat = (g: (p: Place) => number): number => lerp(g(b), g(c), e);
        raw.push([mix((p) => p.x) * k, mix((p) => p.z) * k, flat((p) => p.y ?? 0), flat((p) => p.w ?? def.w), flat((p) => p.left ?? def.side), flat((p) => p.right ?? def.side), flat((p) => p.bank ?? 1)]);
      }
    }
    // Hand-placed corners come out pinched, so the whole loop is rounded off before it is measured.
    const measure = (pts: number[][]): number[] => { const d = [0]; for (let i = 1; i <= pts.length; i++) { const p = pts[i - 1], q = pts[i % pts.length]; d.push(d[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); } return d; };
    const evenly = (pts: number[][], far: number[], count: number): number[][] => {
      const out: number[][] = [], L = far[pts.length];
      for (let i = 0, j = 0; i < count; i++) {
        const s = (i / count) * L;
        while (far[j + 1] < s) j++;
        const f = (s - far[j]) / (far[j + 1] - far[j]), q = pts[(j + 1) % pts.length];
        out.push(pts[j].map((a, o) => lerp(a, q[o], f)));
      }
      return out;
    };
    const far0 = measure(raw), n0 = Math.round(far0[raw.length]), first = evenly(raw, far0, n0);
    const [bx, bz] = [0, 1].map((o) => Float32Array.from(first, (v) => v[o]));
    this.blur(bx, 90); this.blur(bz, 90);
    first.forEach((v, i) => { v[0] = bx[i]; v[1] = bz[i]; });
    const far1 = measure(first);
    this.length = far1[n0];
    const n = this.n = Math.round(this.length), rows = evenly(first, far1, n);
    this.step = this.length / n;
    const lane = (): Float32Array => new Float32Array(n);
    [this.x, this.y, this.z, this.tx, this.tz, this.w, this.bank, this.left, this.right, this.turn, this.line] = Array.from({ length: 11 }, lane) as Float32Array[];
    this.kind = new Uint8Array(n);
    const lean = lane();
    rows.forEach((v, i) => { [this.x[i], this.z[i], this.y[i], this.w[i], this.left[i], this.right[i], lean[i]] = v; });
    for (let i = 0; i <= m; i++) { const f = (far0[i * SUB] / far0[raw.length]) * n0, j = Math.min(n0 - 1, Math.floor(f)); this.marks.push(lerp(far1[j], far1[j + 1], f - j)); }
    this.blur(this.y, 6);
    for (let i = 0; i < n; i++) {
      const a = (i + n - 1) % n, b = (i + 1) % n, dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a], d = Math.hypot(dx, dz);
      this.tx[i] = dx / d; this.tz[i] = dz / d;
    }
    for (let i = 0; i < n; i++) {
      const a = (i + n - 2) % n, b = (i + 2) % n;
      this.turn[i] = -wrap(Math.atan2(this.tx[b], this.tz[b]) - Math.atan2(this.tx[a], this.tz[a])) / (4 * this.step);
    }
    this.blur(this.turn, 5);
    for (let i = 0; i < n; i++) this.bank[i] = clamp(-this.turn[i] * 3.2 * lean[i], -0.55, 0.55);
    this.blur(this.bank, 7);
    // Lean by lifting the outside, so the inside does not sink into the table.
    for (let i = 0; i < n; i++) this.y[i] += Math.abs(this.bank[i]) * this.w[i];
    for (const b of def.bridges ?? []) this.each(b.at, (i) => { this.kind[i] = b.open ? 2 : 1; });
    for (const g of def.gaps ?? []) this.each(g, (i) => { this.kind[i] = 3; });

    this.nx = Math.ceil(def.land.x / CELL) + 1; this.nz = Math.ceil(def.land.z / CELL) + 1;
    this.land = this.shape();
    this.drivingLine();
  }

  private blur(a: Float32Array, times: number): void {
    const n = a.length;
    for (let k = 0; k < times; k++) { const c = a.slice(); for (let i = 0; i < n; i++) a[i] = c[i] * 0.5 + (c[(i + 1) % n] + c[(i + n - 1) % n]) * 0.25; }
  }

  /** How far along the road a place number is, in units. */
  at(place: number): number {
    const m = this.marks.length - 1, p = ((place % m) + m) % m, i = Math.floor(p);
    return lerp(this.marks[i], this.marks[i + 1], p - i);
  }
  /** Which sample is `s` units along. */
  index(s: number): number { return ((Math.round(s / this.step) % this.n) + this.n) % this.n; }
  each([from, to]: Stretch, f: (i: number, t: number) => void): void {
    const a = this.at(from), b = this.at(to), d = (b - a + this.length) % this.length, k = Math.round(d / this.step);
    for (let j = 0; j <= k; j++) f((this.index(a) + j) % this.n, j / k);
  }
  /** Whether `s` is on a stretch, and how far through it. */
  within(s: number, [from, to]: Stretch): number {
    const a = this.at(from), d = (this.at(to) - a + this.length) % this.length, t = (s - a + this.length * 2) % this.length;
    return t <= d ? t / d : -1;
  }

  /** The land is a net of heights that comes up to meet the road wherever the road lies on it. */
  private shape(): Float32Array {
    const { nx, nz, n, def } = this, out = new Float32Array(nx * nz), R = 26, B = 13;
    const near = new Map<number, number[]>();
    const key = (a: number, b: number): number => (a + 500) * 1000 + b + 500;
    for (let i = 0; i < n; i++) if (this.kind[i] === 0) {
      const k = key(Math.floor(this.x[i] / B), Math.floor(this.z[i] / B)); (near.get(k) ?? near.set(k, []).get(k)!).push(i);
    }
    for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
      const x = a * CELL - def.land.x / 2, z = b * CELL - def.land.z / 2, base = def.land.height(x, z);
      let sum = 0, weight = 0, closest = 1e9;
      const ca = Math.floor(x / B), cb = Math.floor(z / B);
      for (let p = -2; p <= 2; p++) for (let q = -2; q <= 2; q++) for (const i of near.get(key(ca + p, cb + q)) ?? []) {
        const dx = x - this.x[i], dz = z - this.z[i], d = Math.hypot(dx, dz);
        if (d > R) continue;
        const lat = -dx * this.tz[i] + dz * this.tx[i], on = clamp(lat, -this.w[i], this.w[i]), v = 1 / (0.4 + d * d * d * 0.02) ** 2;
        sum += (this.y[i] + on * this.bank[i]) * v; weight += v; closest = Math.min(closest, d - this.w[i]);
      }
      out[b * nx + a] = weight ? lerp(sum / weight - 0.1 - 0.3 * smooth(-0.5, -2.5, closest), base, smooth(2.5, 15, closest)) : base;
    }
    return out;
  }
  landAt(x: number, z: number): number {
    const { nx, nz } = this, a = clamp((x + this.def.land.x / 2) / CELL, 0, nx - 1.001), b = clamp((z + this.def.land.z / 2) / CELL, 0, nz - 1.001);
    const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, L = this.land, k = j * nx + i;
    // The same two triangles that are drawn, so wheels neither sink nor float.
    return f + g <= 1 ? L[k] + (L[k + 1] - L[k]) * f + (L[k + nx] - L[k]) * g : L[k + nx + 1] + (L[k + nx] - L[k + nx + 1]) * (1 - f) + (L[k + 1] - L[k + nx + 1]) * (1 - g);
  }

  /** Bends the line to the inside of corners, as wide as the road allows. */
  private drivingLine(): void {
    const { n, line } = this, K = 5;
    for (let round = 0; round < 260; round++) for (let i = 0; i < n; i++) {
      const a = (i + n - K) % n, b = (i + K) % n;
      const mx = (this.x[a] - this.tz[a] * line[a] + this.x[b] - this.tz[b] * line[b]) / 2 - this.x[i], mz = (this.z[a] + this.tx[a] * line[a] + this.z[b] + this.tx[b] * line[b]) / 2 - this.z[i];
      const room = this.w[i] - 1.9;
      line[i] = clamp(line[i] + ((-mx * this.tz[i] + mz * this.tx[i]) - line[i]) * 0.6, -room, room) * 0.9985;
    }
    this.blur(line, 4);
  }

  /** Finds a point on the road, looking only near sample `i`, so that bridges and neighbouring roads are never mixed up. */
  find(x: number, z: number, i: number, reach = 14): Spot {
    const { n } = this;
    let best = i, least = 1e9;
    for (let k = -reach; k <= reach; k++) {
      const j = (i + k + n) % n, d = (x - this.x[j]) ** 2 + (z - this.z[j]) ** 2;
      if (d < least) { least = d; best = j; }
    }
    const dx = x - this.x[best], dz = z - this.z[best];
    return { i: best, s: (best * this.step + dx * this.tx[best] + dz * this.tz[best] + this.length) % this.length, lat: -dx * this.tz[best] + dz * this.tx[best] };
  }
  /** Finds the nearest bit of road without knowing where to look. */
  locate(x: number, z: number): Spot { return this.find(x, z, 0, Math.ceil(this.n / 2)); }

  /** The point `s` along and `lat` to the right, on the road's own surface. */
  point(s: number, lat = 0): { x: number; y: number; z: number; yaw: number; i: number } {
    const f = (((s / this.step) % this.n) + this.n) % this.n, i = Math.floor(f), j = (i + 1) % this.n, t = f - i;
    const tx = lerp(this.tx[i], this.tx[j], t), tz = lerp(this.tz[i], this.tz[j], t);
    return { x: lerp(this.x[i], this.x[j], t) - tz * lat, y: lerp(this.y[i], this.y[j], t) + lerp(this.bank[i], this.bank[j], t) * lat, z: lerp(this.z[i], this.z[j], t) + tx * lat, yaw: Math.atan2(tx, tz), i };
  }
  /** How high ramps lift the road here. */
  ramp(s: number, lat: number): number {
    for (const r of this.def.ramps ?? []) {
      if (r.lat && (lat < r.lat[0] || lat > r.lat[1])) continue;
      const t = this.within(s, r.at);
      if (t >= 0) return r.height * t * (0.35 + 0.65 * t);
    }
    return 0;
  }
  /** What is under a car, given where it is along the road. */
  ground(x: number, z: number, { i, s, lat }: Spot): Ground {
    const kind = this.kind[i], w = this.w[i], on = Math.abs(lat) <= w;
    if (kind === 3) return { y: -1e4, surface: 'none', slick: null, ramp: false };
    if (!on) return kind === 0 ? { y: this.landAt(x, z), surface: 'side', slick: null, ramp: false } : { y: -1e4, surface: 'none', slick: null, ramp: false };
    const p = this.point(s, lat), up = this.ramp(s, lat);
    let slick: Slick['kind'] | null = null;
    for (const k of this.def.slicks ?? []) if (lat >= k.lat[0] && lat <= k.lat[1] && this.within(s, k.at) >= 0) slick = k.kind;
    return { y: p.y + up, surface: 'road', slick, ramp: up > 0 };
  }
  /** How far to the left and right a car can go here. Open bridges have no end. */
  limits(i: number): [number, number] {
    const w = this.w[i], k = this.kind[i];
    return k === 0 ? [-w - this.left[i], w + this.right[i]] : k === 1 ? [-w + 0.75, w - 0.75] : [-1e3, 1e3];
  }
  /** Whether a round thing of radius `r` stands clear of every road and its sides. */
  clear(x: number, z: number, r: number): boolean {
    for (let i = 0; i < this.n; i += 2) {
      const dx = x - this.x[i], dz = z - this.z[i], w = this.w[i], lat = -dx * this.tz[i] + dz * this.tx[i];
      const room = w + (this.kind[i] === 0 ? (lat < 0 ? this.left[i] : this.right[i]) : 1) + 0.9 + r;
      if (dx * dx + dz * dz < room * room) return false;
    }
    return true;
  }
}
