import * as THREE from 'three';
import { rng, type Rand } from '../sim/math';
import { PHONE } from './device';
import type { Model } from './props';
import { mottle, painted, speckle, wrapped } from './textures';
import { blobs, fill, glow, grad, planks, type Theme } from './theme';
import { CHINA, CLOTH, CRUMB, FUR, GLOSS, GLOW, METAL, PAINT, SATIN, Toy, WOOD, type Finish } from './Toy';

type V3 = [number, number, number];
const TAU = Math.PI * 2, FLAT: V3 = [Math.PI / 2, 0, 0], SIDE: V3 = [0, 0, Math.PI / 2];
const RED = 0xc4242f, GREEN = 0x1f6b45, GOLD = 0xe0ac3f, CREAM = 0xfdf4e0, BLUE = 0x2f6f9e, PINK = 0xe88aa6, SNOW = 0xfafcff;
const BULBS = [0xff4b3a, 0xffc23a, 0x4fc4ff, 0x59dd76, 0xff7fc0];
const SHEEN: Finish = [0.22, 0.35, 0, 0];

/** A bow of ribbon: two loops, two tails and a knot. */
const bow = (t: Toy, k: number, color: number, p: V3, turn: V3 = [0, 0, 0]): void => {
  const g = new Toy(); for (const s of [-1, 1]) g.ring(k * 0.62, k * 0.2, color, { p: [s * k * 0.72, k * 0.42, 0], r: [0, 0, s * 0.45], s: [1.15, 0.72, 1.5], f: SATIN }, 16).box(k * 0.42, k * 0.08, k * 1.5, color, { p: [s * k * 0.5, k * 0.1, k * 0.7], r: [0.1, s * 0.5, 0], f: SATIN }, 0.03);
  g.ball(k * 0.34, color, { p: [0, k * 0.36, 0], f: SATIN }, 10); t.join(g, p, turn);
};
/** A parcel, standing on the ground, in one of a few papers. */
const parcel = (t: Toy, r: Rand, w: number, h: number, d: number, p: V3 = [0, 0, 0], yaw = 0, tied = true): void => {
  const [paper, band, mark] = r.pick([[RED, CREAM, 0xe25560], [GREEN, GOLD, 0x3f8f63], [CREAM, RED, GOLD], [BLUE, CREAM, 0x6fa9cf], [GOLD, RED, 0xf4d489], [PINK, CREAM, 0xf7c0d0], [0x5b3f8a, GOLD, 0x8a6cc0]]), g = new Toy(), b = Math.min(w, d) * 0.15, spots = r() < 0.6;
  g.box(w, h, d, paper, { p: [0, h / 2, 0], f: SATIN }, 0.22).box(b, h + 0.16, d + 0.16, band, { p: [0, h / 2, 0], f: SATIN }, 0.1, 1).box(w + 0.16, h + 0.16, b, band, { p: [0, h / 2, 0], f: SATIN }, 0.1, 1);
  // Dots or stripes on all four sides, flat, because a bridge stands on dozens of these.
  [w, d, w, d].forEach((long, q) => { const turn = q * Math.PI / 2, out = (q % 2 ? w : d) * 0.5 + 0.03; for (let i = 0; i < 4; i++) for (let j = 0; j < (spots ? 2 : 1); j++) { const u = ((i + 0.5) / 4 - 0.5) * long * 0.94, y = spots ? h * (j ? 0.72 : 0.28) : h / 2; g.add(spots ? new THREE.CircleGeometry(Math.min(h, long) * 0.07, 10) : new THREE.PlaneGeometry(long * 0.05, h * 0.94), mark, { p: [Math.cos(turn) * u + Math.sin(turn) * out, y, Math.cos(turn) * out - Math.sin(turn) * u], r: [0, turn, 0], f: SATIN }); } });
  if (tied) bow(g, Math.min(w, d) * 0.24, band, [0, h, 0], [0, 0.5, 0]); t.join(g, p, [0, yaw, 0]);
};
/** A glass ball with a gold cap, its middle at `p`. */
const bauble = (t: Toy, k: number, color: number, p: V3, band = 0, turn: V3 = [0, 0, 0], seg = 22): void => {
  const g = new Toy(); g.ball(k, color, { f: SHEEN }, seg).cyl(k * 0.24, k * 0.26, k * 0.26, GOLD, { p: [0, k * 1.06, 0], f: METAL }, 12);
  if (seg > 12) g.ring(k * 0.16, k * 0.04, GOLD, { p: [0, k * 1.3, 0], f: METAL }, 12);
  if (band) { g.turn([[k * 0.985, -k * 0.2], [k * 1.012, -k * 0.18], [k * 1.02, 0], [k * 1.012, k * 0.18], [k * 0.985, k * 0.2]], band, { f: SATIN }, seg + 6); for (const s of [-1, 1]) g.ring(k * 0.93, k * 0.035, GOLD, { p: [0, s * k * 0.38, 0], r: FLAT, f: METAL }, seg + 6); }
  t.join(g, p, turn);
};
/** A striped sugar stick with a crook. */
const cane = (t: Toy, k: number, color: number, p: V3, turn: V3): void => {
  const g = new Toy(), n = 18, at = (i: number): [number, number, number] => { const u = i / n; if (u < 0.62) return [0, (u / 0.62) * 8 * k, 0]; const a = ((u - 0.62) / 0.38) * Math.PI * 1.08; return [(1 - Math.cos(a)) * 1.7 * k, 8 * k + Math.sin(a) * 1.7 * k, a]; };
  for (let i = 0; i < n; i++) { const [x0, y0, a0] = at(i), [x1, y1] = at(i + 1), L = Math.hypot(x1 - x0, y1 - y0); g.cyl(0.62 * k, 0.62 * k, L * 1.14, i % 2 ? color : CREAM, { p: [(x0 + x1) / 2, (y0 + y1) / 2, 0], r: [0, 0, -Math.atan2(x1 - x0, y1 - y0)], f: GLOSS }, 12); void a0; }
  t.join(g, p, turn);
};
const star = (k: number, inner = 0.45): [number, number][] => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU, q = i % 2 ? k * inner : k; return [Math.sin(a) * q, Math.cos(a) * q]; });
/** One fir twig, flat, pointing along +x with ragged edges. */
const twig = (L: number, w: number): [number, number][] => { const n = 7, up: [number, number][] = [], down: [number, number][] = []; for (let i = 0; i < n; i++) { const u = i / n, k = w * (0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.2))) * (1 - u * 0.55); up.push([u * L, k * 0.62], [(u + 0.11) * L, k]); down.push([u * L, -k * 0.62], [(u + 0.11) * L, -k]); } return [...down, [L, 0], ...up.reverse()]; };
const sprig = (L: number, w: number): THREE.BufferGeometry => new THREE.ExtrudeGeometry(new THREE.Shape(twig(L, w).map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.7, bevelEnabled: false });

/** Where the tree stands. The road goes once round it, under the lowest branches. */
export const TREE_AT: [number, number] = [-69, -51];
/** The big fir with everything that hangs on it. Its lowest twigs stay high above the road. */
export function fir(t: Toy, r: Rand): void {
  t.puck(13, 3, GREEN, { p: [0, 1.5, 0], f: PAINT }, 40).cyl(6, 10, 6, 0xb8322f, { p: [0, 6, 0], f: PAINT }, 30).ring(6.4, 0.5, GOLD, { p: [0, 8.8, 0], r: FLAT, f: METAL }, 30).cyl(3.4, 4.6, 34, 0x6b452a, { p: [0, 22, 0], f: WOOD }, 18).cyl(1, 3.4, 110, 0x5d3c25, { p: [0, 92, 0], f: WOOD }, 10);
  for (const a of [0.4, 2.5, 4.6]) t.box(10, 2, 3, GREEN, { p: [Math.sin(a) * 14, 1.2, Math.cos(a) * 14], r: [0, a + Math.PI / 2, 0], f: PAINT }, 0.6);
  const tiers = 9, greens = [0x2f7d47, 0x28703f, 0x3a8a50, 0x246339];
  for (let i = 0; i < tiers; i++) {
    const y = 33 + i * 14.5, R = 60 * (1 - i / (tiers + 0.35)) ** 0.92, n = Math.max(9, Math.round(27 - i * 2)), droop = 0.16 + i * 0.035;
    t.cone(R * 0.6, 23, 0x0f2f1c, { p: [0, y + 9.5, 0], f: FUR, g: 3 }, 20);
    for (let k = 0; k < n; k++) {
      const a = ((k + (i % 2) * 0.5) / n) * TAU + r.in(-0.05, 0.05), L = R * r.in(0.88, 1.06), w = (R / n) * 3.7 + 1.4, c = r.pick(greens), g = new Toy();
      g.add(sprig(L, w), c, { r: [-Math.PI / 2, 0, -droop], f: FUR, g: 2 }); if (!PHONE || i < 3) g.add(sprig(L * 0.72, w * 0.8), r.pick(greens), { p: [0, 3.4, 0], r: [-Math.PI / 2, 0, -droop + 0.09], f: FUR, g: 2 }); t.join(g, [0, y, 0], [0, a, 0]);
      const tip = (u: number, drop: number): V3 => [Math.cos(a) * L * u, y - Math.sin(droop) * L * u - drop, -Math.sin(a) * L * u];
      if (k % 2 === i % 2) { const b = r.in(1.5, 2.3) * (1 - i * 0.045), q = tip(0.93, b * 1.3 + 1); bauble(t, b, r.pick([RED, GOLD, BLUE, PINK, CREAM, 0x8a5fc0]), q, i < 3 && r() < 0.4 ? CREAM : 0, [0, 0, 0], i < 2 ? 22 : 12); }
      else if (i < 5 && k % 4 === 1) { const q = tip(0.9, 3.4); if (r() < 0.5) t.plate(star(2.1), 0.5, GOLD, { p: q, r: [0, a + Math.PI / 2, 0], f: METAL }, 0.12); else cane(t, 0.42, RED, [q[0], q[1] - 1.2, q[2]], [0, r.in(0, 6), 0]); }
      for (const u of PHONE ? [0.96] : [0.55, 0.8, 0.98]) t.ball(0.62, r.pick(BULBS), { p: tip(u, -0.9), f: GLOW }, 7);
    }
  }
  t.plate(star(11), 1.6, 0xffd666, { p: [0, 168, 0], f: GLOW }, 0.6).cyl(1.4, 2, 6, GOLD, { p: [0, 156, 0], f: METAL }, 12);
}

const wheel = (t: Toy, k: number, color: number, p: V3): void => { t.puck(k, 0.8, color, { p, r: FLAT, f: PAINT }, 20).puck(k * 0.4, 1, CREAM, { p, r: FLAT, f: PAINT }, 12); };
/** A wooden engine, its wheels on the ground, nose along +x. */
const engine = (t: Toy, y: number): void => {
  const g = new Toy(); g.box(10.6, 1, 4.4, 0x2d4f7c, { p: [0, 1.7, 0], f: PAINT }, 0.2).cyl(1.75, 1.75, 6, RED, { p: [1.6, 3.9, 0], r: SIDE, f: PAINT }, 24).cyl(1.86, 1.86, 0.6, GOLD, { p: [4.7, 3.9, 0], r: SIDE, f: METAL }, 24).cyl(1.86, 1.86, 0.5, GOLD, { p: [0.6, 3.9, 0], r: SIDE, f: METAL }, 24);
  g.box(4, 5, 4.2, GREEN, { p: [-3.2, 4.6, 0], f: PAINT }, 0.25).box(4.9, 0.6, 5, RED, { p: [-3.2, 7.3, 0], f: PAINT }, 0.25).box(2, 1.8, 4.3, 0xffd890, { p: [-3.2, 5.5, 0], f: GLOW }, 0.1).cyl(1, 0.62, 2, 0x2b2b30, { p: [3.2, 6.5, 0], f: SATIN }, 16).ball(0.8, GOLD, { p: [0.6, 5.9, 0], s: [1, 1.1, 1], f: METAL }, 14).ball(0.55, 0xffe9a8, { p: [5.2, 4.4, 0], f: GLOW }, 12).plate([[0, -1.6], [1.7, -1.6], [0, 0.6]], 3.8, RED, { p: [5.2, 1.7, 0], f: PAINT }, 0.1);
  for (const s of [-1, 1]) for (const [x, k] of [[3.4, 1.1], [0.8, 1.1], [-3.2, 1.6]]) wheel(g, k, GOLD, [x, k, s * 2.3]); t.join(g, [0, y, 0], [0, 0, 0]);
};
const wagon = (t: Toy, color: number, load: (g: Toy) => void, p: V3, yaw = 0): void => { const g = new Toy(); g.box(8, 0.8, 4.4, 0x6b452a, { p: [0, 1.7, 0], f: WOOD }, 0.2); for (const s of [-1, 1]) { g.box(8, 2.6, 0.5, color, { p: [0, 3.2, s * 2], f: PAINT }, 0.15).box(0.5, 2.6, 4, color, { p: [s * 3.8, 3.2, 0], f: PAINT }, 0.15).puck(0.4, 1.6, GOLD, { p: [s * 4.6, 1.8, 0], r: SIDE, f: METAL }, 10); for (const x of [-2.5, 2.5]) wheel(g, 1.1, GOLD, [x, 1.1, s * 2.3]); } load(g); t.join(g, p, [0, yaw, 0]); };
/** A wooden rail set, laid along x over `long`. */
export const rails = (t: Toy, long: number, at: (x: number) => number): void => {
  const n = Math.round(long / 1.9); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * long; t.box(0.8, 0.22, 5.8, 0x8a5a34, { p: [x, at(x) + 0.06, 0], f: WOOD }, 0.05); for (const s of [-1, 1]) t.box(long / n + 0.05, 0.3, 0.42, 0xb9c0c6, { p: [x, at(x) + 0.2, s * 2.3], f: METAL }, 0.05); }
  for (const s of [-1, 1]) t.box(1.6, 2.6, 6.4, RED, { p: [s * (long / 2 + 0.6), at(s * long * 0.5) + 1.3, 0], f: PAINT }, 0.3);
};
const gingerbread = (t: Toy, k: number, p: V3, turn: V3): void => {
  const g = new Toy(), c = 0xa8622c; g.ball(2.1, c, { p: [0, 8.4, 0], s: [1, 1, 0.3], f: CRUMB }, 20).pill(1.45, 4, c, { p: [0, 4.6, 0], s: [1.2, 1, 0.42], f: CRUMB });
  for (const s of [-1, 1]) g.pill(0.95, 2.6, c, { p: [s * 2.6, 6, 0], r: [0, 0, s * 1.05], s: [1, 1, 0.6], f: CRUMB }).pill(1.05, 2.8, c, { p: [s * 1.25, 1.8, 0], r: [0, 0, s * 0.24], s: [1, 1, 0.58], f: CRUMB }).ball(0.27, 0x3a2012, { p: [s * 0.72, 8.8, 0.62], f: GLOSS }, 8).box(1.5, 0.3, 0.2, CREAM, { p: [s * 3.4, 6.5, 0.56], r: [0, 0, s * 0.9], f: GLOSS }, 0.1).box(1.7, 0.3, 0.2, CREAM, { p: [s * 1.6, 0.9, 0.62], r: [0, 0, s * 0.24], f: GLOSS }, 0.1);
  for (let i = 0; i < 5; i++) g.ball(0.17, CREAM, { p: [(i - 2) * 0.42, 7.55 + Math.abs(i - 2) ** 1.6 * 0.12, 0.66], f: GLOSS }, 6); for (let i = 0; i < 3; i++) g.ball(0.36, [RED, GREEN, RED][i], { p: [0, 3.4 + i * 1.3, 0.66], f: GLOSS }, 10); g.size(k); t.join(g, p, turn);
};
const flame = (t: Toy, k: number, p: V3): void => { t.turn([[0, 0], [k * 0.7, k * 0.7], [k * 0.62, k * 1.3], [k * 0.2, k * 2.5], [0, k * 2.9]], 0xffb84a, { p, f: GLOW }, 12).ball(k * 0.4, 0xfff0b8, { p: [p[0], p[1] + k * 0.75, p[2]], s: [1, 1.5, 1], f: GLOW }, 8); };

export const TREE = {
  gifts: { r: 14, build: (t, r) => { parcel(t, r, 15, 9, 13, [-2, 0, -2], 0.2); parcel(t, r, 9, 7, 8, [-3, 9.6, -2.4], 0.8); parcel(t, r, 7, 11, 7, [8.6, 0, 4], -0.4); parcel(t, r, 6, 4, 5, [0, 0, 8.6], 0.6); } },
  tower: { r: 10, build: (t, r) => { parcel(t, r, 13, 8, 12, [0, 0, 0], 0.1, false); parcel(t, r, 10, 7, 9.4, [0.4, 8, 0], 0.7, false); parcel(t, r, 7, 5.4, 6.6, [-0.3, 15, 0.2], 0.2); } },
  gift: { r: 6, build: (t, r) => parcel(t, r, r.in(5, 8), r.in(3.6, 6.4), r.in(5, 8)) },
  baubles: { r: 5.6, build: (t, r) => { for (const [x, z, k] of [[-2.4, -1, 2.6], [2.6, 0.4, 2.1], [0, 3.4, 1.6]]) bauble(t, k, r.pick([RED, GOLD, BLUE, PINK, GREEN, 0x8a5fc0]), [x, k, z], r() < 0.5 ? CREAM : 0, [r.in(-1.3, 1.3), 0, r.in(-1.3, 1.3)]); } },
  bauble: { r: 7, build: (t, r) => bauble(t, 6.2, r.pick([RED, GOLD, BLUE]), [0, 6.1, 0], CREAM, [1.1, 0, 0.5], 34) },
  canes: { r: 4.6, build: (t, r) => { cane(t, 1, r() < 0.7 ? RED : GREEN, [-1, 0.6, 3.4], [-Math.PI / 2, 0, r.in(-0.3, 0.3)]); cane(t, 0.9, RED, [1.6, 1.4, 3], [-Math.PI / 2 + 0.12, 0, 0.7]); } },
  cone: { r: 3.6, build: (t, r) => { const g = new Toy(); g.turn([[0, 0], [1.7, 0.8], [2, 2.4], [1.3, 5], [0, 6.4]], 0x5d3a20, { f: WOOD }, 14); for (let i = 0; i < 44; i++) { const u = i / 44, k = Math.sin(Math.PI * (0.16 + u * 0.8)), a = i * 2.4; g.ball(0.72 * (0.5 + k * 0.6), i % 3 ? 0x8a5a34 : 0x9c6a3e, { p: [Math.sin(a) * 2.1 * k, 0.5 + u * 5.7, Math.cos(a) * 2.1 * k], r: [0.5 * Math.cos(a), 0, -0.5 * Math.sin(a)], s: [1, 0.42, 1], f: WOOD }, 7); if (i % 3 === 0) g.ball(0.22, SNOW, { p: [Math.sin(a) * 2.55 * k, 0.72 + u * 5.7, Math.cos(a) * 2.55 * k], f: SATIN }, 5); } t.join(g, [0, 2, -2.6], [Math.PI / 2 - 0.1, 0, r.in(-0.2, 0.2)]); } },
  orange: { r: 4, build: (t, r) => { for (const [x, z, y, a] of [[-0.8, 0, 0.3, 0.05], [1.2, 1, 1, 0.24]]) { const g = new Toy(); g.puck(2.8, 0.44, 0xe8862a, { f: SATIN }, 26).puck(2.45, 0.5, 0xfbe0a8, { f: SATIN }, 26); for (let i = 0; i < 9; i++) { const q = (i / 9) * TAU; g.ball(0.86, 0xf2a03c, { p: [Math.sin(q) * 1.5, 0.12, Math.cos(q) * 1.5], r: [0, q, 0], s: [0.62, 0.2, 1.05], f: GLOSS }, 9); } t.join(g, [x, y, z], [a, r.in(0, 3), a]); } } },
  sticks: { r: 5, build: (t, r) => { for (let i = 0; i < 5; i++) t.cyl(0.62, 0.62, 9, [0x9a5a2c, 0x8a4e26, 0xa86a36][i % 3], { p: [r.in(-0.3, 0.3), 0.7 + (i > 2 ? 1.1 : 0), (i % 3) * 1.25 - (i > 2 ? 0.6 : 1.2)], r: [0, r.in(-0.06, 0.06), Math.PI / 2], f: WOOD }, 12); t.ring(1.9, 0.2, RED, { p: [0, 1.1, 0], r: [0, Math.PI / 2, 0], s: [1, 0.75, 1], f: CLOTH }, 18); bow(t, 1.1, RED, [0, 2.4, 0]); } },
  holly: { r: 4.4, build: (t, r) => { const leaf: [number, number][] = [[0, 0], [1, 1.2], [1.4, 0.7], [2.2, 1.5], [2.7, 0.9], [3.6, 1.2], [4.8, 0], [3.6, -1.2], [2.7, -0.9], [2.2, -1.5], [1.4, -0.7], [1, -1.2]]; for (let i = 0; i < 3; i++) { const g = new Toy(); g.plate(leaf, 0.18, i % 2 ? 0x2c7a45 : 0x226637, { r: [-Math.PI / 2, 0, 0.14], f: GLOSS }, 0.05); t.join(g, [0, 0.3 + i * 0.12, 0], [0, i * 2.1 + r.in(-0.2, 0.2), 0]); } for (const [x, z] of [[0, 0.6], [0.7, -0.4], [-0.7, -0.4]]) t.ball(0.72, RED, { p: [x, 1, z], f: GLOSS }, 14); } },
  cracker: { r: 10, build: (t, r) => { const c = r.pick([RED, GREEN, 0x5b3f8a]); t.cyl(1.9, 1.9, 8, c, { p: [0, 1.9, 0], r: SIDE, f: SATIN }, 24); for (const s of [-1, 1]) t.cyl(1.96, 1.96, 0.8, GOLD, { p: [s * 3.2, 1.9, 0], r: SIDE, f: METAL }, 24).turn([[1.8, 0], [0.7, 1.4], [0.8, 1.9], [2.1, 5], [2, 5], [0, 1.9]], c, { p: [s * 4, 1.9, 0], r: [0, 0, -s * Math.PI / 2], f: SATIN }, 18).ring(0.8, 0.22, GOLD, { p: [s * 5.6, 1.9, 0], r: [0, Math.PI / 2, 0], f: METAL }, 14); t.plate(star(1.3), 0.3, GOLD, { p: [0, 3.86, 0], r: FLAT, f: METAL }, 0.05); } },
  soldier: { r: 6, build: (t) => {
    t.puck(4.6, 1.4, GREEN, { p: [0, 0.7, 0], f: PAINT }, 28); for (const s of [-1, 1]) t.cyl(1.05, 0.9, 6, CREAM, { p: [s * 1.25, 4.4, 0], f: PAINT }, 14).box(1.9, 1.5, 3, 0x26262c, { p: [s * 1.25, 2, 0.5], f: GLOSS }, 0.4).cyl(0.75, 0.85, 5.6, RED, { p: [s * 3.05, 10.4, 0], r: [0, 0, s * 0.1], f: PAINT }, 12).puck(1.1, 0.4, GOLD, { p: [s * 2.8, 13, 0], f: METAL }, 14).ball(0.85, 0xf0c79a, { p: [s * 3.35, 7.2, 0], f: PAINT }, 10).ball(0.3, 0x26262c, { p: [s * 0.7, 16.2, 1.85], f: GLOSS }, 8).ball(0.42, 0xe58a78, { p: [s * 1.25, 15.4, 1.6], s: [1, 1, 0.4], f: SATIN }, 8);
    t.cyl(2.2, 2.4, 6.2, RED, { p: [0, 10.4, 0], f: PAINT }, 22).cyl(2.46, 2.46, 0.8, CREAM, { p: [0, 8, 0], f: PAINT }, 22).ball(2.1, 0xf0c79a, { p: [0, 15.6, 0], f: PAINT }, 20).cyl(2.2, 2.1, 5.4, 0x26262c, { p: [0, 19.4, 0], f: SATIN }, 22).puck(2.7, 0.4, 0x26262c, { p: [0, 16.9, 0.3], f: GLOSS }, 22).ring(2.18, 0.2, GOLD, { p: [0, 17.7, 0], r: FLAT, f: METAL }, 22).ball(0.8, RED, { p: [0, 22.8, 0], f: FUR }, 10).box(2.3, 1.2, 0.5, CREAM, { p: [0, 14.3, 1.8], f: PAINT }, 0.15);
    for (let i = 0; i < 4; i++) t.ball(0.34, GOLD, { p: [0, 8.9 + i * 1.2, 2.3], f: METAL }, 8);
  } },
  bear: { r: 12, build: (t) => {
    const c = 0xb07a45, d = 0xe6c08a; t.ball(6.4, c, { p: [0, 6.6, 0], s: [1, 1.05, 0.9], f: FUR }, 28).ball(4.4, d, { p: [0, 6.4, 2.3], s: [1, 1.05, 0.86], f: FUR }, 22).ball(5, c, { p: [0, 16, 0.4], f: FUR }, 28).ball(2.1, d, { p: [0, 14.8, 4.4], s: [1.1, 0.85, 0.9], f: FUR }, 18).ball(0.72, 0x2a1a12, { p: [0, 15.5, 6.1], s: [1.3, 0.9, 0.8], f: GLOSS }, 12);
    for (const s of [-1, 1]) t.ball(1.8, c, { p: [s * 3.7, 20, 0], s: [1, 1, 0.5], f: FUR }, 16).ball(1.1, d, { p: [s * 3.7, 20, 0.6], s: [1, 1, 0.4], f: FUR }, 12).ball(0.5, 0x1c1210, { p: [s * 1.8, 16.9, 4.8], f: GLOSS }, 10).pill(1.9, 4.4, c, { p: [s * 6.4, 8.6, 1.8], r: [-0.7, 0, s * 0.7], f: FUR }).pill(2.4, 4.6, c, { p: [s * 4.4, 2.6, 6], r: [Math.PI / 2, 0, -s * 0.3], f: FUR }).ball(1.6, d, { p: [s * 5.2, 2.7, 10.4], s: [1, 1, 0.3], f: FUR }, 14);
    t.ring(3.7, 0.85, RED, { p: [0, 11.8, 0.4], r: FLAT, f: CLOTH }, 24).box(2.2, 6, 0.8, RED, { p: [2.2, 9.2, 5.4], r: [-0.35, 0, 0.16], f: CLOTH }, 0.3).cone(3.9, 6.6, RED, { p: [0.9, 22.6, -0.2], r: [0, 0, -0.2], f: CLOTH }, 24).ring(3.6, 0.9, SNOW, { p: [0.3, 19.7, -0.1], r: [Math.PI / 2, 0.2, 0], f: FUR }, 24).ball(1.3, SNOW, { p: [1.8, 26.1, -0.2], f: FUR }, 12);
  } },
  house: { r: 15, build: (t, r) => {
    const c = 0xa8622c; t.puck(14.4, 1, CREAM, { p: [0, 0.5, 0], f: CHINA }, 44).puck(13.4, 0.7, SNOW, { p: [0, 1.1, 0], f: SATIN }, 40).box(15, 10, 12, c, { p: [0, 6.3, 0], f: CRUMB }, 0.3).plate([[-7.5, 0], [7.5, 0], [0, 7.4]], 11.6, c, { p: [0, 11.2, 0], f: CRUMB }, 0.1);
    for (const s of [-1, 1]) { t.box(12.6, 1, 14.6, 0x8a4a22, { p: [s * 4.6, 15.2, 0], r: [0, 0, -s * 0.78], f: CRUMB }, 0.2).box(12, 0.5, 14.8, SNOW, { p: [s * 4.86, 15.7, 0], r: [0, 0, -s * 0.78], f: SATIN }, 0.24); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) t.ball(0.7, BULBS[(i + j * 2) % 5], { p: [s * (1.9 + j * 2.6), 19 - j * 2.6, i * 3.6 - 5.4], f: GLOSS }, 10); for (let i = 0; i < 7; i++) t.cone(0.4, r.in(1, 1.9), SNOW, { p: [s * 8.9, 10.6, i * 2.1 - 6.3], r: [Math.PI, 0, 0], f: SATIN }, 7); for (const z of [-6.2, 6.2]) t.cyl(0.55, 0.55, 9.4, RED, { p: [s * 7.4, 6.2, z], f: GLOSS }, 10); t.box(3, 3.2, 0.5, 0xffd27a, { p: [s * 4.4, 7.4, 6.1], f: GLOW }, 0.2).ring(1.9, 0.26, SNOW, { p: [s * 4.4, 7.4, 6.3], f: SATIN }, 4); }
    t.box(3.6, 6, 0.6, 0x6b2f1c, { p: [0, 4.4, 6.1], f: CRUMB }, 0.4).ball(0.36, GOLD, { p: [1.1, 4.3, 6.6], f: METAL }, 8).box(3, 6.4, 3, 0x8a4a22, { p: [4.2, 19, -2.6], f: CRUMB }, 0.2).box(3.5, 0.9, 3.5, SNOW, { p: [4.2, 22.4, -2.6], f: SATIN }, 0.4); cane(t, 0.62, RED, [-10, 1, 6], [0, 0.4, 0]); cane(t, 0.62, RED, [10, 1, 6], [0, Math.PI - 0.4, 0]);
  } },
  biscuits: { r: 13, build: (t, r) => { t.turn([[0, 0], [7, 0], [11.4, 1.6], [11.8, 1.6], [11.6, 2.1], [7.2, 0.7], [0, 0.7]], CREAM, { f: CHINA }, 44).ring(11.5, 0.2, RED, { p: [0, 1.95, 0], r: FLAT, f: CHINA }, 44); gingerbread(t, 0.95, [-3, 1.5, 4], [-Math.PI / 2 + 0.08, 0, 0.3]); gingerbread(t, 0.95, [3.4, 1.9, 4.4], [-Math.PI / 2 + 0.05, 0, -0.35]); for (let i = 0; i < 3; i++) t.plate(star(2.6, 0.6), 0.8, 0xe2b06a, { p: [r.in(-4, 4), 1.4 + i * 0.7, -5 + i], r: [-Math.PI / 2, 0, r.in(0, 2)], f: CRUMB }, 0.2); } },
  milk: { r: 7, build: (t) => { t.turn([[0, 0], [4.2, 0], [4.8, 0.6], [5.6, 14.4], [5.3, 14.6], [4.9, 12.2], [0, 12.2]], 0xdfeef2, { f: CHINA }, 36).turn([[4.86, 1.4], [5.5, 12.1], [5.52, 12.1], [5.0, 1.4]], SNOW, { f: GLOSS }, 36).puck(4.86, 0.3, SNOW, { p: [0, 12.3, 0], f: GLOSS }, 32).cyl(0.5, 0.5, 15, RED, { p: [1.6, 13.4, 0], r: [0, 0, -0.22], f: GLOSS }, 12); } },
  train: { r: 17, build: (t, r) => { const g = new Toy(); wagon(g, RED, (q) => { parcel(q, r, 3.6, 3.4, 3, [-1.6, 2.4, 0], 0.1); parcel(q, r, 2.6, 4.4, 2.6, [1.8, 2.4, 0], -0.2); }, [-6, 0, 0], 0.06); wagon(g, GREEN, (q) => { for (const [x, z] of [[-2, -0.6], [0.2, 0.7], [2.2, -0.5]]) bauble(q, 1.3, r.pick([RED, GOLD, BLUE]), [x, 4.1, z], 0, [0.4, 0, 0.3], 14); }, [6, 0, 0.5], -0.08); t.join(g, [0, 0, 0], [0, 0, 0]); } },
  candle: { r: 6.4, build: (t) => { t.turn([[0, 0], [5.6, 0], [6, 0.5], [5.4, 1.2], [0, 1.2]], GOLD, { f: METAL }, 34).cyl(2.4, 2.5, 13, RED, { p: [0, 7.6, 0], f: SATIN }, 24).puck(2.1, 0.3, 0xe25a55, { p: [0, 14.1, 0], f: GLOSS }, 20).cyl(0.14, 0.14, 1.2, 0x2a1c14, { p: [0, 14.7, 0] }, 6); flame(t, 1.05, [0, 15, 0]); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; t.plate([[0, 0], [1, 1], [2, 0.6], [3.4, 0], [2, -0.6], [1, -1]], 0.2, 0x226637, { p: [Math.sin(a) * 2.8, 1.5, Math.cos(a) * 2.8], r: [-Math.PI / 2, 0, a - Math.PI / 2], f: GLOSS }, 0.05).ball(0.5, RED, { p: [Math.sin(a + 0.4) * 3, 1.7, Math.cos(a + 0.4) * 3], f: GLOSS }, 9); } } },
  drum: { r: 9, build: (t) => { t.cyl(7, 7, 8, BLUE, { p: [0, 4.6, 0], f: PAINT }, 36); for (const y of [0.8, 8.4]) t.cyl(7.3, 7.3, 1.1, GOLD, { p: [0, y, 0], f: METAL }, 36); t.puck(6.8, 0.4, CREAM, { p: [0, 9, 0], f: SATIN }, 34); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; for (const s of [-1, 1]) t.cyl(0.16, 0.16, 7.2, CREAM, { p: [Math.sin(a) * 7.12, 4.6, Math.cos(a) * 7.12], r: [0, a, s * 0.3], f: CLOTH }, 6); } for (const s of [-1, 1]) t.cyl(0.34, 0.34, 11, 0xd9a66a, { p: [s * 1.4, 9.6, 0], r: [Math.PI / 2, 0, s * 0.5], f: WOOD }, 10).ball(0.8, 0xd9a66a, { p: [s * 1.4 + s * 2.6, 9.7, 5], f: WOOD }, 10); } },
  sock: { r: 9, build: (t) => { t.pill(3, 7, RED, { p: [-2, 3, -1], r: [Math.PI / 2, 0, 0], s: [1.1, 1, 0.8], f: CLOTH }).pill(2.9, 5, RED, { p: [1.4, 2.8, 5], r: [Math.PI / 2, 0, Math.PI / 2 + 0.2], s: [1, 1, 0.8], f: CLOTH }).cyl(3.7, 3.7, 3.4, SNOW, { p: [-2, 3, -6.6], r: FLAT, s: [1.1, 1, 0.82], f: FUR }, 24).ball(2.4, GREEN, { p: [4.4, 2.8, 5.6], s: [1, 0.9, 1], f: CLOTH }, 16); } },
} satisfies Record<string, Model>;

/** Red wool with white stars and zigzags. `pat` says which colour each stitch has: 0 red, 1 white, 2 green. */
const KNIT = 64, rose = (x: number, y: number): boolean => { const a = Math.max(Math.abs(x), Math.abs(y)), b = Math.min(Math.abs(x), Math.abs(y)); return b > 0 && b < a && a < 8 && b >= a - 4 && b <= 10 - a; };
const pat = (i: number, j: number): number => {
  const e = Math.min(i, KNIT - 1 - i), q = j % 32; if (e < 3) return 2; if (e === 3) return 1; if (e < 6) return j % 4 < 2 ? 1 : 0;
  if (q < 8) { const z = Math.abs(((i + 2) % 8) - 4); return z === q - 1 || z === q - 3 && q % 2 === 0 ? 1 : q === 0 || q === 7 ? i % 2 : 0; }
  const x = ((i - 6) % 26) - 12.5, y = q - 19.5; return rose(Math.trunc(x + Math.sign(x) * 0.5), Math.trunc(y + Math.sign(y) * 0.5)) ? 1 : Math.abs(x) > 11 && Math.abs(y) < 2 ? 2 : 0;
};
export const TREE_THEME: Theme = {
  room: (x, r, w, h) => {
    grad(x, h, [[0, '#2c1418'], [0.36, '#5c2622'], [0.52, '#7a3a26'], [0.58, '#3c1c14'], [1, '#1c0f0c']]);
    // A snowy window, a fire burning low, a lamp in the corner and lights all round.
    for (const a of [0.1, 0.62]) { fill(x, '#e8d8b8', w * a, h * 0.13, w * 0.13, h * 0.3); fill(x, '#20356e', w * (a + 0.008), h * 0.15, w * 0.114, h * 0.26); fill(x, '#dfe9ff', w * (a + 0.008), h * 0.37, w * 0.114, h * 0.04); for (let i = 0; i < 16; i++) fill(x, '#cfdcff', w * (a + 0.01 + r() * 0.11), h * (0.15 + r() * 0.22), 1, 1); fill(x, '#e8d8b8', w * (a + 0.062), h * 0.13, 2, h * 0.3); }
    glow(x, w * 0.4, h * 0.47, h * 0.26, 'rgba(255,150,60,.95)', 'rgba(255,90,30,0)'); glow(x, w * 0.86, h * 0.3, h * 0.24, 'rgba(255,214,140,.8)', 'rgba(255,190,110,0)');
    blobs(x, r, 46, [h * 0.2, h * 0.5], [0.8, 2.2], ['#ffce6a', '#ff6a4a', '#7fd68a', '#6fc4ff', '#ffd98a', '#ff9ac8']);
  },
  sun: { color: 0xffd2a0, power: 2.7, from: [44, 78, 38] }, sky: [0x9a86c8, 0x8a4a34, 1.15], env: 0.62, exposure: 1.12, fog: [0x4a221e, 130, 430],
  road: { map: () => painted(1024, 1024, (x, r, w) => {
    const s = w / KNIT, tone = [['#a81c2a', '#c22a37', '#8c1220'], ['#f3ead8', '#fffaf0', '#d6c8ae'], ['#1c5c3c', '#267049', '#134229']]; fill(x, '#6d0d18');
    for (let j = 0; j < KNIT; j++) for (let i = 0; i < KNIT; i++) { const c = tone[pat(i, j)]; for (const q of [0, 1]) { x.save(); x.translate((i + (q ? 0.74 : 0.26)) * s, (j + 0.5) * s); x.rotate(q ? 0.46 : -0.46); x.fillStyle = c[2]; x.beginPath(); x.ellipse(0, 1.4, s * 0.31, s * 0.64, 0, 0, 7); x.fill(); x.fillStyle = r() < 0.5 ? c[0] : c[1]; x.beginPath(); x.ellipse(0, 0, s * 0.25, s * 0.58, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-1.5, -s * 0.4); x.lineTo(-1.5, s * 0.36); x.stroke(); x.restore(); } }
  }), rough: 0.96, bump: 1.6, tile: 15 },
  bridge: { map: () => painted(1024, 1024, (x, r, w, h) => {
    fill(x, '#1d5e44'); x.save(); x.translate(w / 2, h / 2); for (let i = -9; i < 10; i++) for (let j = -9; j < 10; j++) { const a = (i * w) / 8 + (j % 2 ? w / 16 : 0), b = (j * h) / 8, big = (i + j) % 2 === 0; x.fillStyle = big ? '#e6bd5c' : '#f6ead0'; x.beginPath(); for (let k = 0; k < 10; k++) { const q = (k / 10) * TAU, d = (k % 2 ? 0.42 : 1) * w * (big ? 0.03 : 0.012); x.lineTo(a + Math.sin(q) * d, b - Math.cos(q) * d); } x.fill(); } x.restore();
    for (const a of [0, 0.93]) { fill(x, '#b81f2c', w * a, 0, w * 0.07, h); fill(x, '#e6bd5c', w * (a ? 0.922 : 0.07), 0, w * 0.008, h); } for (let i = 0; i < 34; i++) { const px = r() * w, py = r() * h, L = 40 + r() * 180, a = r() * 3; wrapped(x, w, h, px, py, L, () => { x.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.14)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * L, Math.sin(a) * L); x.stroke(); }); }
  }, 14), rough: 0.34, bump: 0.35, tile: 14 },
  land: { map: () => painted(1024, 1024, (x, r, w, h) => {
    planks(['#a4683a', '#96592f', '#ad7142', '#9d6236'], 6, '#4a2512')(x, r, w, h); mottle(x, w, h, 4, 0.1, r);
    // Needles off the tree, and a little glitter.
    for (let i = 0; i < 420; i++) { const a = r() * 3.2, L = 7 + r() * 9; wrapped(x, w, h, r() * w, r() * h, L, () => { x.strokeStyle = r() < 0.7 ? 'rgba(44,104,58,.8)' : 'rgba(120,96,44,.7)'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * L, Math.sin(a) * L); x.stroke(); }); }
    for (let i = 0; i < 260; i++) { x.fillStyle = ['#ffe08a', '#ffffff', '#ff9a8a', '#a8d8ff'][i % 4]; x.globalAlpha = 0.75; x.fillRect(r() * w, r() * h, 2.4, 2.4); } x.globalAlpha = 1;
  }, 27), rough: 0.42, bump: 0.35, tile: 1, size: 66 },
  kerb: [RED, CREAM], kerbFinish: GLOSS, under: [GREEN, SATIN],
  // A string of coloured bulbs that light up in turn.
  border: { gap: 2.5, twinkle: true, build: BULBS.map((c) => (t: Toy): void => { t.turn([[0.12, -1.3], [0.12, 1.3]], 0x17402a, { p: [0, 0.16, 0], r: SIDE, f: SATIN }, 8).turn([[0.32, 0.06], [0.27, 0.62]], 0x17402a, { f: SATIN }, 10).turn([[0.25, 0.6], [0.42, 0.8], [0.5, 1.1], [0.43, 1.45], [0.24, 1.75], [0, 1.9]], c, { f: GLOW }, PHONE ? 22 : 16); }) },
  post: (t) => { for (let i = 0; i < 5; i++) t.cyl(0.24, 0.24, 0.46, i % 2 ? RED : CREAM, { p: [0, 0.2 + i * 0.44, 0], f: GLOSS }, 10); t.ball(0.36, GOLD, { p: [0, 2.2, 0], f: METAL }, 12); }, rail: [GOLD, SATIN, 1.6],
  pier: (t, h) => { const r = rng(Math.round(h * 100)); let y = 0, i = 0; while (h - y > 0.5) { const k = h - y < 4 ? h - y : (h - y) / Math.ceil((h - y) / 4); parcel(t, r, 11 - y * 0.16, k, 6.4 - y * 0.1, [0, y, 0], i++ % 2 ? 0.06 : -0.05, false); y += k; } },
  ramp: [GOLD, 0xb07f22, SATIN], slick: { color: 0xffffff, opacity: 0.88, rough: 0.06 },
  wall: { map: () => painted(512, 512, (x, r, w, h) => { fill(x, '#2b5a48'); for (let i = 0; i < 4; i++) fill(x, 'rgba(255,240,200,.05)', (i * w) / 4, 0, w / 8, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = ((i + (j % 2) * 0.5 + 0.25) * w) / 4, b = ((j + 0.5) * h) / 4; x.strokeStyle = x.fillStyle = 'rgba(226,184,96,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(a, b + 30); x.lineTo(a, b - 26); x.stroke(); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { x.beginPath(); x.ellipse(a + s * (11 - k), b + 20 - k * 11, 10 - k, 4, s * -0.7, 0, 7); x.fill(); } } speckle(x, w, h, 0.05, r); }), rough: 0.9, bump: 0.2, tile: 46, wide: 460, high: 136, hang: (t, r) => {
    t.box(460, 9, 3, CREAM, { p: [0, 4.5, 1], f: PAINT }, 0.4).box(460, 5, 4, CREAM, { p: [0, 134, 1], f: PAINT }, 0.6);
    // The fireplace, with stockings and a green garland full of lights.
    const f = new Toy(); for (const s of [-1, 1]) f.box(20, 62, 14, 0xb9503f, { p: [s * 36, 31, 5], f: CRUMB }, 0.4).box(23, 5, 17, CREAM, { p: [s * 36, 2.5, 6], f: PAINT }, 0.5); f.box(92, 18, 14, 0xb9503f, { p: [0, 57, 5], f: CRUMB }, 0.4).box(52, 50, 2, 0x1c100c, { p: [0, 25, 0.4] }, 0.1).box(104, 5, 22, CREAM, { p: [0, 68.5, 8], f: PAINT }, 0.8).box(60, 60, 8, 0xa84638, { p: [0, 100, 2], f: CRUMB }, 0.4).box(34, 25, 1.6, GOLD, { p: [0, 98, 7], f: METAL }, 0.5).box(29, 20, 1.8, 0x9fc4d8, { p: [0, 98, 7.2], f: SATIN }, 0.2).ball(7, SNOW, { p: [-5, 90, 8], s: [1.6, 0.6, 0.06], f: SATIN }, 18).cone(4.5, 12, GREEN, { p: [6, 97, 8.2], s: [1, 1, 0.08], f: FUR }, 8);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 7; j++) for (const s of [-1, 1]) if ((i + j) % 2) f.box(6, 0.5, 0.4, 0xe0a890, { p: [s * 36 + (i - 3.5) * 2.2, 8 + j * 8, 12.1] }, 0.05);
    for (let i = 0; i < 3; i++) f.cyl(2.6, 2.6, 26, 0x5a3420, { p: [0, 4 + (i === 2 ? 4.6 : 0), 6 + (i - 0.5) * (i === 2 ? 0 : 5)], r: [0, 0.2 - i * 0.2, Math.PI / 2], f: WOOD }, 14); for (const [x, k, c] of [[-9, 7, 0xff8a2a], [-3, 10, 0xffa63a], [4, 8.4, 0xff8a2a], [10, 6, 0xffb84a], [0, 6, 0xfff0a8]]) f.turn([[0, 0], [k * 0.36, k * 0.4], [k * 0.3, k * 0.9], [0, k * 2]], c, { p: [x, 8, 6], s: [1, 1, 0.5], f: GLOW }, 10);
    for (let i = 0; i < 5; i++) { const c = [RED, GREEN, CREAM, BLUE, RED][i], x = (i - 2) * 17; f.cyl(3.4, 3.2, 13, c, { p: [x, 57, 15.4], s: [1, 1, 0.6], f: CLOTH }, 16).pill(3, 5, c, { p: [x + 3, 50, 15.4], r: [0, 0, Math.PI / 2 + 0.2], s: [1, 1, 0.62], f: CLOTH }).cyl(3.9, 3.9, 4, SNOW, { p: [x, 64.4, 15.4], s: [1, 1, 0.66], f: FUR }, 16); }
    for (let i = 0; i < 34; i++) { const u = (i / 33) * 2 - 1, y = 72.6 - Math.abs(Math.sin(u * Math.PI * 1.5)) * 3.4; f.ball(2.9, [0x2f7d47, 0x246339, 0x3a8a50][i % 3], { p: [u * 52, y, 17.6], s: [1, 0.86, 0.8], f: FUR }, 9); if (i % 2) f.ball(0.95, BULBS[i % 5], { p: [u * 52, y - 1.2, 20], f: GLOW }, 8); } for (const x of [-42, -34, 38]) { f.cyl(1.7, 1.7, 12, CREAM, { p: [x, 77, 6], f: SATIN }, 14); flame(f, 1, [x, 83.2, 6]); } t.join(f, [46, 0, 2], [0, 0, 0]);
    // A window on a snowy night.
    const w = new Toy(); w.box(66, 78, 2, 0x24407e, { p: [0, 74, 0], f: [0.3, 0, 0.45, 0] }, 0.2).ball(7, 0xfff4cf, { p: [16, 96, 0.8], s: [1, 1, 0.08], f: GLOW }, 24); for (let i = 0; i < 46; i++) w.ball(r.in(0.3, 0.8), 0xe8f0ff, { p: [r.in(-31, 31), r.in(40, 111), 1.2], f: GLOW }, 5); for (let i = 0; i < 5; i++) w.ball(18, 0xdfe8ff, { p: [-28 + i * 14, 34 + (i % 2) * 3, 0.9], s: [1, 0.5, 0.05], f: [0.5, 0, 0.5, 0] }, 16);
    for (const s of [-1, 1]) { w.box(5, 86, 6, CREAM, { p: [s * 34, 74, 1.6], f: PAINT }, 0.5).box(72, 5, 6, CREAM, { p: [0, 74 + s * 41, 1.6], f: PAINT }, 0.5).box(68, 2, 4, SNOW, { p: [0, s > 0 ? 75.8 : 35.4, 2.2], f: SATIN }, 0.8); for (let k = 0; k < 6; k++) w.cyl(2.5, 3, 96, k % 2 ? 0xa82430 : 0x8f1c28, { p: [s * (38 + k * 3.8), 74, 6 + (k % 2) * 1.2], f: CLOTH }, 10); } w.box(2.6, 80, 3.4, CREAM, { p: [0, 74, 1.6], f: PAINT }, 0.3).box(66, 2.6, 3.4, CREAM, { p: [0, 74, 1.6], f: PAINT }, 0.3).cyl(1.2, 1.2, 130, GOLD, { p: [0, 122, 8], r: SIDE, f: METAL }, 12).box(78, 3, 10, CREAM, { p: [0, 31, 4], f: PAINT }, 0.6); t.join(w, [148, 0, 0], [0, 0, 0]);
    for (const [x, y, a, b, c] of [[-176, 84, 30, 38, 0xd9a86a], [-138, 72, 22, 22, 0x8fb8a0], [-112, 92, 26, 20, 0xd98a7a], [-24, 86, 24, 30, 0x9fb0d8]]) t.box(a + 5, b + 5, 1.8, 0xc4923a, { p: [x, y, 0.6], f: METAL }, 0.5).box(a, b, 2, c, { p: [x, y, 0.8], f: SATIN }, 0.1).ball(a * 0.26, CREAM, { p: [x, y + 1, 1.9], s: [1, 1.3, 0.05], f: SATIN }, 16);
  } },
  place: [[TREE.gifts, -46, -34, 0.5], [TREE.tower, -92, -40, 0.2], [TREE.gifts, -84, -74, 2.4], [TREE.bear, -46, -66, 2.2], [TREE.drum, -78, -24, 0], [TREE.house, 34, 46, 0.3], [TREE.gifts, 74, 46, -0.4], [TREE.train, 104, 40, 1.3], [TREE.biscuits, 82, 72, 0.6], [TREE.milk, 104, 66, 0], [TREE.bear, -2, 64, 0.5], [TREE.soldier, 12, 26, 0.2], [TREE.soldier, -84, 60, 0.2], [TREE.tower, -106, 56, 0.4], [TREE.gifts, -58, 66, 0], [TREE.bauble, 54, 70, 0], [TREE.candle, 32, 74, 0], [TREE.tower, 60, -74, 0.6], [TREE.house, 84, -76, 0.2], [TREE.sock, 40, -72, 0.5], [TREE.gifts, 6, -112, 0.3], [TREE.gifts, -140, -100, 0.7], [TREE.soldier, 122, 14, -1.2], [TREE.soldier, 118, -42, -1.2], [TREE.gifts, 60, 24, 0.5], [TREE.train, 28, -24, 0.1], [TREE.tower, -146, 4, 0], [TREE.candle, -150, -40, 0], [TREE.bauble, 6, -36, 0], [TREE.tower, 150, 104, 0], [TREE.gifts, 148, -112, 0]],
  scatter: [[TREE.gift, 20], [TREE.baubles, 20], [TREE.canes, 14], [TREE.cone, 14], [TREE.orange, 10], [TREE.holly, 12], [TREE.sticks, 8], [TREE.cracker, 6], [TREE.candle, 5], [TREE.sock, 2]],
  obstacle: {
    train: (t) => engine(t, -3),
    bauble: (t) => { for (let i = 0; i < 8; i++) t.add(new THREE.SphereGeometry(2.8, 5, 20, (i / 8) * TAU, TAU / 8), i % 2 ? CREAM : RED, { r: FLAT, f: SHEEN }); t.cyl(0.8, 0.9, 0.7, GOLD, { p: [0, 0, 2.95], r: FLAT, f: METAL }, 16).ring(0.5, 0.14, GOLD, { p: [0, 0, 3.5], f: METAL }, 14).ball(0.7, GOLD, { p: [0, 0, -2.7], s: [1, 1, 0.3], f: METAL }, 14); },
    bell: (t) => { t.turn([[2.05, 0.3], [2.5, 0.1], [2.55, 0.5], [2, 1.4], [1.7, 3], [1.3, 4.1], [0.6, 4.7], [0, 4.8]], GOLD, { f: METAL }, 32).turn([[2.0, 0.3], [1.5, 2.6], [0, 4]], 0x8a5f1c, { f: METAL }, 28).ring(2.12, 0.13, RED, { p: [0, 1.3, 0], r: FLAT, f: SATIN }, 32).ball(0.7, 0x9a6a20, { p: [0, 0.5, 0], f: METAL }, 14).cyl(0.2, 0.2, 30, RED, { p: [0, 19.6, 0], f: SATIN }, 8); bow(t, 1.7, RED, [0, 4.7, 0], [0, 0.3, 0]); },
    snow: (t) => { t.cyl(0.7, 0.9, 1.4, SNOW, { p: [0, 3.4, 3.4], r: FLAT, f: GLOSS }, 14); },
  },
  stand: { snow: (t) => {
    t.cyl(3, 3, 13, BLUE, { p: [0, 3.4, -5.4], r: FLAT, f: SATIN }, 34).cyl(3.04, 3.04, 6, SNOW, { p: [0, 3.4, -5.6], r: FLAT, f: SATIN }, 34).cyl(2.1, 3, 1.4, 0xc9d2d8, { p: [0, 3.4, 1.8], r: FLAT, f: METAL }, 30).ring(3, 0.2, 0xc9d2d8, { p: [0, 3.4, -11.8], f: METAL }, 30).puck(2.9, 0.2, 0xc9d2d8, { p: [0, 3.4, -11.9], r: FLAT, f: METAL }, 26).box(5, 1.2, 3, 0xa8683a, { p: [0, 0.6, -9], f: WOOD }, 0.2).box(5, 1.2, 3, 0xa8683a, { p: [0, 0.6, -2], f: WOOD }, 0.2);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI; t.box(4, 0.1, 0.42, BLUE, { p: [0, 6.46, -5.6], r: [0, a, 0], f: SATIN }, 0.02); } t.ball(3, SNOW, { p: [2.4, 0, 3], s: [1.6, 0.35, 1], f: FUR }, 14).ball(2.2, SNOW, { p: [-2.8, 0, 2.6], s: [1.4, 0.4, 1], f: FUR }, 12);
  } },
  air: 'needles', lamp: { at: [-69, 15, -51], color: 0xffc47a, power: 1500 }, gate: [GREEN, 0xffe2a0],
};
