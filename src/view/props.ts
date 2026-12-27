import * as THREE from 'three';
import type { Rand } from '../sim/math';
import { CHINA, CHROME, CLOTH, CRUMB, GLOSS, GLOW, LEATHER, MATTE, METAL, PAINT, SATIN, STONE, Toy, WOOD, type Finish } from './Toy';

type V3 = [number, number, number];
const X: V3 = [0, 0, Math.PI / 2], TAU = Math.PI * 2;
export type Prop = (t: Toy, r: Rand) => void;
/** A thing for the scenery: how to build it, and how much room it needs. */
export interface Model { r: number; build: Prop; /** Steam rises from this height. */ hot?: number }

const china = (t: Toy, outline: [number, number][], color: number, seg = 48): Toy => t.turn(outline, color, { f: CHINA }, seg);
const mug = (color: number, band: number, drink: number): Model => ({ r: 11, hot: 14, build: (t) => {
  china(t, [[0, 0], [7.4, 0], [8, 0.6], [8, 15.4], [7.6, 15.9], [7.1, 15.4], [7.1, 12.4], [0, 12.4]], color).turn([[8.02, 4], [8.08, 4], [8.08, 7.2], [8.02, 7.2]], band, { f: CHINA }, 48).turn([[8.02, 8], [8.08, 8], [8.08, 8.7], [8.02, 8.7]], band, { f: CHINA }, 48);
  t.add(new THREE.TorusGeometry(4, 1.05, 14, 28, Math.PI), color, { p: [7.6, 8, 0], r: [0, 0, -Math.PI / 2], s: [1.15, 0.95, 1], f: CHINA }).puck(7.05, 0.2, drink, { p: [0, 13.2, 0], f: GLOSS }, 40);
} });
const toastShape = (k: number): [number, number][] => [[-3.6, 0], [3.6, 0], [4, 0.5], [4, 4.6], [4.7, 5.6], [4.6, 7], [3.4, 7.9], [1.2, 8.1], [0, 7.8], [-1.2, 8.1], [-3.4, 7.9], [-4.6, 7], [-4.7, 5.6], [-4, 4.6], [-4, 0.5]].map(([x, y]) => [x * k, y * k]);
export const toast = (t: Toy, p: V3, r: V3, k = 1, jam = false): void => {
  t.plate(toastShape(k), 1 * k, 0xa9662c, { p, r, f: CRUMB }, 0.25);
  const g = new Toy(); g.plate(toastShape(k * 0.88), 1.36 * k, 0xe9be78, { p: [0, 0.45 * k, 0], f: CRUMB }, 0.12);
  if (jam) g.plate(toastShape(k * 0.7), 1.7 * k, 0xa3142a, { p: [0, 1.3 * k, 0], f: GLOSS }, 0.2);
  t.join(g, p, r);
};
const berry = (t: Toy, p: V3, k: number): void => { t.ball(k, 0x35467f, { p, f: SATIN }, 14).ring(k * 0.36, k * 0.12, 0x26335f, { p: [p[0] + k * 0.2, p[1] + k * 0.86, p[2]], r: [Math.PI / 2, 0.2, 0] }, 8); };
const strawberry = (t: Toy, [x, y, z]: V3, k: number, r: Rand): void => {
  const g = new Toy(); g.turn([[0, 0], [0.55 * k, 0.32 * k], [1 * k, 1.15 * k], [0.98 * k, 1.75 * k], [0.55 * k, 2.15 * k], [0, 2.2 * k]], 0xd2222f, { f: GLOSS }, 18);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, h = 0.35 + (i / 26) * 1.5, w = h < 1.15 ? 0.52 + (h - 0.32) * 0.55 : 1 - (h - 1.15) * 0.1; g.ball(0.055 * k, 0xf3d27a, { p: [Math.sin(a) * w * k, h * k, Math.cos(a) * w * k], s: [1, 1.6, 1] }, 5); }
  for (let i = 0; i < 6; i++) g.cone(0.26 * k, 0.95 * k, 0x4f8f35, { p: [Math.sin(i * 1.05) * 0.42 * k, 2.2 * k, Math.cos(i * 1.05) * 0.42 * k], r: [1.25 * Math.cos(i * 1.05), 0, -1.25 * Math.sin(i * 1.05)], s: [1, 1, 0.4] }, 5);
  t.join(g, [x, y + 0.72 * k, z], [1.7, r.in(0, TAU), 0.3], 'YXZ');
};
const hoop = (t: Toy, p: V3, k: number, color: number, r: V3 = [Math.PI / 2, 0, 0]): void => { t.ring(k, k * 0.46, color, { p, r, f: CRUMB }, 18); };
export const spoon = (t: Toy, L: number, color = 0xd5d9dc, f: Finish = METAL): void => { t.ball(3, color, { p: [0, 0.55, L * 0.42], s: [0.78, 0.17, 1.2], f }, 26).box(0.9, 0.42, L * 0.72, color, { p: [0, 0.6, -L * 0.08], f }, 0.18).box(1.6, 0.4, L * 0.2, color, { p: [0, 0.6, -L * 0.42], f }, 0.2); };
const fork = (t: Toy, L: number): void => { const c = 0xd5d9dc; t.box(3, 0.42, 3, c, { p: [0, 0.6, L * 0.3], f: METAL }, 0.2); for (const x of [-1.2, -0.4, 0.4, 1.2]) t.box(0.36, 0.36, 4.6, c, { p: [x, 0.62, L * 0.43], f: METAL }, 0.15); t.box(0.9, 0.42, L * 0.62, c, { p: [0, 0.6, -0.5], f: METAL }, 0.18).box(1.7, 0.42, L * 0.2, c, { p: [0, 0.6, -L * 0.4], f: METAL }, 0.2); };

export const BREAKFAST = {
  bowl: { r: 17.5, build: (t, r) => {
    china(t, [[0, 0], [7, 0], [7.4, 1], [12.4, 3.6], [15.8, 8.4], [16.6, 12], [16.2, 12.3], [15.6, 11.6], [14.6, 8.4], [0, 8.4]], 0xf4f1e8, 60).turn([[15.55, 7.8], [16.35, 10.6], [16.5, 10.6], [15.7, 7.8]], 0x2f6fb0, { f: CHINA }, 60).puck(15, 0.3, 0xfffdf6, { p: [0, 9.3, 0], f: GLOSS }, 48);
    for (let i = 0; i < 74; i++) { const a = i * 2.4, d = Math.sqrt(i / 74) * 13.4; hoop(t, [Math.sin(a) * d, 9.7 + r.in(0, 0.5), Math.cos(a) * d], r.in(1.05, 1.3), r.pick([0xe0a24c, 0xd48e3a, 0xe6b566]), [Math.PI / 2 + r.in(-0.5, 0.5), r.in(-0.5, 0.5), 0]); }
    for (let i = 0; i < 6; i++) berry(t, [r.in(-9, 9), 10.2, r.in(-9, 9)], 1.4);
    const s = new Toy(); spoon(s, 26); t.join(s, [9, 13.4, -7], [0.5, 2.3, 0], 'YXZ');
  } },
  mugRed: mug(0xf4f1e8, 0xc4303a, 0x5a3218), mugBlue: mug(0x7fb8c9, 0xf4f1e8, 0x8a5a34),
  jam: { r: 7.4, build: (t) => {
    t.turn([[0, 0.2], [5.6, 0.2], [6.2, 0.9], [6.2, 10.4], [5.4, 11.8], [0, 11.8]], 0xa3142a, { f: GLOSS }, 40).cyl(5.7, 5.7, 1.6, 0xd9b04a, { p: [0, 12.5, 0], f: METAL }, 40).turn([[6.22, 3.2], [6.3, 3.2], [6.3, 8.4], [6.22, 8.4]], 0xfdf3d8, { f: MATTE }, 40);
    // Gingham cap tied with string.
    t.turn([[7.2, 12.0], [6.4, 13.2], [5.7, 13.7], [0, 13.9]], 0xd9483b, { f: CLOTH }, 26).ring(5.9, 0.22, 0xf4ead2, { p: [0, 12.7, 0], r: [Math.PI / 2, 0, 0], f: CLOTH }, 36);
    for (const [a, k] of [[0.4, 1], [2.5, 1], [4.6, 1]] as const) { const s = new Toy(); s.ball(1.5 * k, 0xc4303a, { s: [1, 1.15, 0.12], f: MATTE }, 14).ball(0.5, 0x4f8f35, { p: [0, 1.7, 0], s: [1.6, 0.6, 0.3], f: MATTE }, 8); t.join(s, [Math.sin(a) * 6.3, 5.8, Math.cos(a) * 6.3], [0, a, 0]); }
  } },
  rack: { r: 13, build: (t) => {
    const c = 0xd5d9dc;
    t.box(9.6, 0.6, 0.6, c, { p: [0, 1.3, 9], f: METAL }, 0.25).box(9.6, 0.6, 0.6, c, { p: [0, 1.3, -9], f: METAL }, 0.25);
    for (const s of [-1, 1]) t.box(0.6, 0.6, 18.4, c, { p: [s * 4.6, 1.3, 0], f: METAL }, 0.25);
    for (const z of [-8.4, -4.2, 0, 4.2, 8.4]) t.add(new THREE.TorusGeometry(4.5, 0.32, 10, 24, Math.PI), c, { p: [0, 4.2, z], s: [1, 1.15, 1], f: METAL }).cyl(0.32, 0.32, 3, c, { p: [4.5, 2.8, z], f: METAL }).cyl(0.32, 0.32, 3, c, { p: [-4.5, 2.8, z], f: METAL });
    for (const z of [-6.3, -2.1, 2.1, 6.3]) toast(t, [0, 1.7, z], [0, 0, 0], 1.08);
    t.ring(1.6, 0.35, c, { p: [0, 11, 0], f: METAL }, 20);
  } },
  jug: { r: 9, build: (t) => { china(t, [[0, 0], [5, 0], [6.8, 2.4], [7.2, 6], [5.4, 11.4], [4.8, 14.4], [5.8, 17], [5.3, 17.1], [4.2, 14.4], [0, 14.4]], 0xf4f1e8).add(new THREE.TorusGeometry(4, 0.85, 12, 24, Math.PI), 0xf4f1e8, { p: [-5.6, 9.2, 0], r: [0, 0, Math.PI / 2], s: [1.15, 0.85, 1], f: CHINA }).puck(4.7, 0.2, 0xfffdf6, { p: [0, 15, 0], f: GLOSS }).turn([[7.0, 4], [7.24, 6], [6.9, 7.4], [6.98, 7.4], [7.34, 6], [7.08, 4]], 0x6aa9b8, { f: CHINA }, 48); } },
  egg: { r: 5, build: (t) => { china(t, [[0, 0], [3.2, 0], [3.4, 0.5], [1.4, 1.6], [1.4, 2.6], [3.4, 4.4], [3.9, 6.8], [3.6, 6.9], [0, 5]], 0xf0c23e, 32).turn([[0, 3.4], [2.6, 4.4], [3.4, 6.6], [3.1, 9.2], [1.9, 11.3], [0, 12.1]], 0xe8b88c, { f: SATIN }, 30); } },
  butter: { r: 11, build: (t, r) => { t.box(17, 1, 11, 0xf4f1e8, { p: [0, 0.6, 0], f: CHINA }, 0.45).box(10.4, 4.2, 6, 0xf7dc7c, { p: [-1.4, 3.2, 0], f: SATIN }, 0.4).box(1.3, 4, 5.8, 0xf7dc7c, { p: [5.4, 1.9, 0.3], r: [0, 0.2, 1.2], f: SATIN }, 0.3); for (let i = 0; i < 4; i++) t.box(0.1, 0.1, 6.05, 0xe6c55a, { p: [-5 + i * 2, 5.3, 0] }); void r; } },
  croissant: { r: 9, build: (t) => { for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.5, k = 1 - Math.abs(i - 4) / 5.4; t.ball(3.4 * (0.35 + k * 0.8), i % 2 ? 0xc67a2e : 0xd9943f, { p: [Math.sin(a) * 6.4, 2.6 * (0.35 + k * 0.8), Math.cos(a) * 5.4 - 3.4], s: [0.72, 0.86, 1], r: [0, a, 0], f: GLOSS }, 18); } } },
  berries: { r: 5, build: (t, r) => { strawberry(t, [0, 0, 0], 1.5, r); strawberry(t, [3.2, 0, 1.4], 1.3, r); berry(t, [-1.4, 1, 2.6], 1.1); berry(t, [1.6, 1, -2.6], 1.1); berry(t, [-2.8, 0.9, -0.6], 1); } },
  box: { r: 13, build: (t) => {
    t.box(20, 30, 7, 0xf0c23e, { p: [0, 15, 0], f: SATIN }, 0.2).box(20.1, 6, 7.1, 0xc4303a, { p: [0, 24, 0], f: SATIN }, 0.1).box(20.1, 2, 7.1, 0x2f6fb0, { p: [0, 3, 0], f: SATIN }, 0.1);
    for (const s of [1, -1]) { t.ball(5.4, 0xf4f1e8, { p: [0, 12, s * 3.4], s: [1.1, 0.8, 0.1], f: SATIN }, 26); for (let i = 0; i < 7; i++) hoop(t, [Math.sin(i * 0.9) * 3.4, 12.6 + Math.cos(i * 0.9) * 2.2, s * 3.9], 1.1, 0xd48e3a, [0, 0, 0]); for (let i = 0; i < 6; i++) t.box(1.6, 3, 0.2, 0xfff6df, { p: [-6 + i * 2.4, 24 + (i % 2) * 0.4, s * 3.6], f: SATIN }, 0.1); }
  } },
  spoon: { r: 12, build: (t) => spoon(t, 22) }, fork: { r: 12, build: (t) => fork(t, 22) },
  spill: { r: 6, build: (t, r) => { for (let i = 0; i < 12; i++) hoop(t, [r.in(-4.6, 4.6), 0.55, r.in(-4.6, 4.6)], r.in(1, 1.2), r.pick([0xe0a24c, 0xd48e3a, 0xe6b566]), i % 5 ? [Math.PI / 2, 0, 0] : [Math.PI / 2 - 0.5, 0, 0]); } },
  sugar: { r: 4, build: (t, r) => { for (const [x, y, z] of [[0, 0, 0], [2.4, 0, 0.6], [0.6, 0, 2.5], [1.1, 1.9, 1]]) t.box(1.9, 1.9, 1.9, 0xfffaf0, { p: [x - 1, y + 0.95, z - 1], r: [0, r.in(0, 1.5), 0], f: STONE }, 0.12); } },
} satisfies Record<string, Model>;

/** Petals and leaves let some light through, so they are never quite dark underneath. */
const THIN: Finish = [0.7, 0, 0.22, 0];
const petals = (t: Toy, [x, y, z]: V3, k: number, n: number, color: number, eye: number, tip: number, turn: number): void => {
  const g = new Toy(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.ball(k, color, { p: [Math.sin(a) * k * 1.05, 0.1, Math.cos(a) * k * 1.05], s: [0.36, 0.09, 0.92], r: [0.16, a, 0], f: THIN }, 7); }
  g.ball(k * 0.42, eye, { p: [0, 0.12 * k, 0], s: [1, 0.55, 1], f: CRUMB }, 14); t.join(g, [x, y, z], [tip, turn, 0], 'YXZ');
};
export const leaf = (t: Toy, p: V3, L: number, w: number, color: number, r: V3): void => { const o: [number, number][] = [[0, 0], [w * 0.7, L * 0.22], [w, L * 0.48], [w * 0.62, L * 0.78], [0, L], [-w * 0.62, L * 0.78], [-w, L * 0.48], [-w * 0.7, L * 0.22]]; const g = new Toy(); g.plate(o, 0.06, color, { r: [Math.PI / 2, 0, 0], f: THIN }, 0.05).box(0.12, 0.12, L * 0.94, 0xb9c96a, { p: [0, 0.07, L / 2] }); t.join(g, p, r, 'YXZ'); };
const daisy = (color: number, h: number, n = 14): Model => ({ r: 3, build: (t, r) => { for (let i = 0; i < 3; i++) { const x = r.in(-2.2, 2.2), z = r.in(-2.2, 2.2), y = h * r.in(0.6, 1), lean = r.in(-0.12, 0.12); t.cyl(0.13, 0.2, y, 0x5d9440, { p: [x + lean * y * 0.5, y / 2, z], r: [0, 0, -lean], f: SATIN }, 7); petals(t, [x + lean * y, y, z], r.in(1.5, 2.1), n, color, 0xf0b92e, r.in(0.15, 0.7), r.in(0, TAU)); leaf(t, [x, 0.4, z], 3.2, 0.7, 0x5d9440, [-0.9, r.in(0, TAU), 0]); } } });
const pot = (t: Toy, k: number): void => { t.turn([[0, 0], [5 * k, 0], [5.3 * k, 0.4 * k], [6.9 * k, 9 * k], [7.8 * k, 9 * k], [7.9 * k, 11.8 * k], [7.3 * k, 12 * k], [6.7 * k, 11.4 * k], [6.6 * k, 10.4 * k], [0, 10.4 * k]], 0xc9693f, { f: STONE, g: 3 }, 44).puck(6.6 * k, 0.4, 0x4a3122, { p: [0, 10.5 * k, 0], f: STONE }, 30); };
export const GARDEN = {
  potFlowers: { r: 9.4, build: (t, r) => { pot(t, 1); for (let i = 0; i < 9; i++) { const a = r.in(0, TAU), d = r.in(0, 4.8), h = r.in(5, 10); t.cyl(0.15, 0.2, h, 0x5d9440, { p: [Math.sin(a) * d, 10.5 + h / 2, Math.cos(a) * d], f: SATIN }, 6); petals(t, [Math.sin(a) * d, 10.5 + h, Math.cos(a) * d], r.in(1.7, 2.4), 6, r.pick([0xe2478a, 0xf08a3c, 0xf3d44a]), 0x6b3a1c, r.in(0.2, 0.8), r.in(0, TAU)); } for (let i = 0; i < 12; i++) leaf(t, [0, 10.6, 0], 6, 1.5, 0x4f8638, [r.in(-0.9, -0.3), i * 0.52, 0]); } },
  potTipped: { r: 13, build: (t, r) => { const g = new Toy(); pot(g, 0.95); t.join(g, [0, 7, -6], [Math.PI / 2 - 0.06, 0, 0]); for (let i = 0; i < 9; i++) t.ball(r.in(1.4, 3), 0x4a3122, { p: [r.in(-4, 4), 0.4, 8 + r.in(-2, 3)], s: [1.2, 0.5, 1], f: STONE }, 10); } },
  can: { r: 14, build: (t) => { const c = 0x3f8f86; t.cyl(7.2, 7.8, 13, c, { p: [0, 6.5, 0], f: PAINT }, 40).ring(7.7, 0.4, 0xc7d6cf, { p: [0, 0.6, 0], r: [Math.PI / 2, 0, 0], f: METAL }, 40).ring(7.2, 0.45, 0xc7d6cf, { p: [0, 13, 0], r: [Math.PI / 2, 0, 0], f: METAL }, 40).puck(7, 0.4, 0x2b625c, { p: [0, 12.4, 0], f: PAINT }, 36).cyl(0.95, 1.7, 13, c, { p: [0, 9.6, 10.8], r: [0.86, 0, 0], f: PAINT }, 18).turn([[1, 0], [3.4, 2], [3.4, 2.5], [0, 2.9]], 0xd9a94e, { p: [0, 13.6, 15.4], r: [0.86, 0, 0], f: METAL }, 26).add(new THREE.TorusGeometry(6, 0.6, 10, 26, Math.PI * 0.95), c, { p: [0, 10.4, -6.4], r: [0, Math.PI / 2, Math.PI * 0.42], f: PAINT }); } },
  gnome: { r: 8, build: (t) => { t.turn([[0, 0], [5.6, 0], [5.8, 1], [5, 8], [3.6, 11.4], [0, 11.6]], 0x2f6fb0, { f: PAINT }, 30).turn([[5.45, 4], [5.75, 4], [5.55, 5.6], [5.3, 5.6]], 0x4a2f1c, { f: LEATHER }, 30).box(2, 1.7, 0.5, 0xe0b04a, { p: [0, 4.8, 5.6], f: METAL }); t.ball(3.4, 0xe8b48e, { p: [0, 13.6, 0], f: PAINT }, 24).ball(1.05, 0xe09a7c, { p: [0, 13.4, 3.4], f: PAINT }, 14).turn([[4.3, 0], [4.4, 0.8], [3.4, 2.4], [1.6, 8], [0, 11]], 0xd2382f, { p: [0, 14.8, 0], r: [-0.08, 0, 0.06], f: PAINT }, 28); for (let i = 0; i < 9; i++) t.ball(2, 0xfaf7ef, { p: [Math.sin(i * 0.35 - 1.4) * 2.8, 11.4 - Math.cos((i - 4) * 0.4) * 1.6, 2 + Math.cos(i * 0.35 - 1.4) * 1.4], s: [1, 1.5, 0.8], f: PAINT }, 12); for (const s of [-1, 1]) t.ball(0.42, 0x1b1512, { p: [s * 1.2, 14.4, 3.15], f: GLOSS }, 10).ball(2, 0x3a2a20, { p: [s * 2.4, 0.8, 4.2], s: [1, 0.75, 1.5], f: PAINT }, 14).pill(1.3, 4.4, 0x2f6fb0, { p: [s * 5, 8.4, 1.2], r: [0.6, 0, s * 0.3], f: PAINT }); } },
  shroom: { r: 4.6, build: (t, r) => { for (const [x, z, k] of [[0, 0, 1], [3, 1.4, 0.6], [-2.2, 2.2, 0.45]] as const) { t.turn([[0, 0], [1.2 * k, 0], [0.9 * k, 2.4 * k], [0.8 * k, 5 * k], [0, 5 * k]], 0xf4ead2, { p: [x, 0, z], f: SATIN }, 16).turn([[0.8 * k, 4.6 * k], [3.4 * k, 4.4 * k], [3.6 * k, 4.9 * k], [3 * k, 6.4 * k], [1.6 * k, 7.5 * k], [0, 7.8 * k]], 0xd2382f, { p: [x, 0, z], f: GLOSS }, 28); for (let i = 0; i < 9; i++) { const a = i * 2.4, u = 0.35 + (i / 9) * 0.95; t.ball(0.42 * k, 0xfdf6e6, { p: [x + Math.sin(a) * Math.sin(u) * 3.3 * k, (4.6 + Math.cos(u) * 3.15) * k, z + Math.cos(a) * Math.sin(u) * 3.3 * k], s: [1, 0.5, 1], f: MATTE }, 8); } } void r; } },
  daisyWhite: daisy(0xfdfbf2, 11), daisyBlue: daisy(0x7f8fe0, 8, 9), daisyPink: daisy(0xf08fb4, 9, 11),
  stone: { r: 6, build: (t, r) => { for (const [x, z, k] of [[0, 0, 4.4], [4, 2.4, 2.4], [-3.4, 3, 2]] as const) t.add(new THREE.DodecahedronGeometry(k, 2), r.pick([0x9a978e, 0xaaa496, 0x86857f]), { p: [x, k * 0.42, z], s: [1.15, 0.66, 1], r: [0, r.in(0, 3), 0], f: STONE, g: 2.4 }); } },
  leaves: { r: 5.4, build: (t, r) => { for (let i = 0; i < 9; i++) leaf(t, [0, 0.2, 0], r.in(5, 8), r.in(1.4, 2.1), r.pick([0x4f8638, 0x5d9a41, 0x437a35]), [r.in(-0.85, -0.25), i * 0.7 + r.in(-0.2, 0.2), 0]); } },
  strawberryPlant: { r: 6, build: (t, r) => { for (let i = 0; i < 8; i++) leaf(t, [0, 0.2, 0], r.in(4, 6), 1.8, 0x3f8038, [r.in(-0.9, -0.5), i * 0.8, 0]); for (let i = 0; i < 4; i++) strawberry(t, [Math.sin(i * 1.6) * 4.2, 0, Math.cos(i * 1.6) * 4.2], 1.05, r); } },
  trowel: { r: 12, build: (t) => { t.ball(3.4, 0xaeb7ba, { p: [0, 0.9, 7], s: [0.9, 0.24, 1.7], f: METAL }, 24).cyl(0.45, 0.45, 5, 0xaeb7ba, { p: [0, 1.7, 0], r: [Math.PI / 2 - 0.2, 0, 0], f: METAL }, 12).pill(1.25, 7, 0xd2382f, { p: [0, 2.1, -6], r: [Math.PI / 2, 0, 0], f: PAINT }).ring(0.9, 0.22, 0x2a211c, { p: [0, 2.1, -11.2], r: [0, Math.PI / 2, 0] }, 14); } },
  ball: { r: 6.4, build: (t) => { t.ball(5.6, 0xd6e04a, { p: [0, 5.4, 0], f: CLOTH, g: 2 }, 36); t.add(new THREE.TorusGeometry(4.3, 0.16, 8, 48), 0xf7f6ea, { p: [3.6, 5.4, 0], r: [0, Math.PI / 2 - 0.1, 0], f: MATTE }).add(new THREE.TorusGeometry(4.3, 0.16, 8, 48), 0xf7f6ea, { p: [-3.6, 5.4, 0], r: [0, Math.PI / 2 + 0.1, 0], f: MATTE }); } },
} satisfies Record<string, Model>;

export const duck = (t: Toy, k: number, p: V3 = [0, 0, 0], color = 0xf7cd2e): void => {
  const g = new Toy(); g.ball(1, color, { p: [0, 0.72, 0], s: [0.95, 0.74, 1.2], f: GLOSS }, 28).ball(0.62, color, { p: [0, 1.75, 0.5], f: GLOSS }, 24).cone(0.4, 0.9, color, { p: [0, 1.1, -1.15], r: [-1.0, 0, 0], s: [1, 1, 0.6], f: GLOSS }, 16).ball(0.3, 0xef7a27, { p: [0, 1.66, 1.12], s: [1.1, 0.42, 1], f: GLOSS }, 14);
  for (const s of [-1, 1]) g.ball(0.5, color, { p: [s * 0.86, 0.85, -0.1], s: [0.3, 0.6, 1], r: [0.2, 0, 0], f: GLOSS }, 14).ball(0.12, 0x1b1512, { p: [s * 0.32, 1.95, 0.98], f: GLOSS }, 10).ball(0.04, 0xffffff, { p: [s * 0.32 + 0.03, 2.0, 1.08], f: GLOSS }, 6);
  g.size(k); t.join(g, p, [0, 0, 0]);
};
export const bottle = (color: number, lid: number, label: number): Model => ({ r: 7, build: (t) => { t.box(10, 20, 6.4, color, { p: [0, 10, 0], f: GLOSS }, 1.8).box(6.6, 9.4, 6.6, label, { p: [0, 9.4, 0], f: SATIN }, 0.3).cyl(2, 2, 2, lid, { p: [0, 20.8, 0], f: GLOSS }, 24).cyl(2.5, 2.5, 3.4, lid, { p: [0, 23, 0], f: GLOSS }, 28).ball(1.6, color, { p: [0, 11.4, 3.3], s: [1, 1, 0.16], f: GLOSS }, 16).box(4, 0.5, 6.7, color, { p: [0, 7.4, 0] }, 0.1); } });
export const BATH = {
  duck: { r: 8, build: (t) => duck(t, 5.6) }, duckBlue: { r: 6, build: (t) => duck(t, 4, [0, 0, 0], 0x62b8d8) },
  shampoo: bottle(0xe86f9c, 0xfdf6ee, 0xfdf6ee), gel: bottle(0x3fae9f, 0xf4d35e, 0xf6fbf4), oil: bottle(0x8d6fd0, 0xfdf6ee, 0xf4d35e),
  soap: { r: 7, build: (t, r) => { t.box(11, 3.8, 7, 0xf6b9c4, { p: [0, 1.9, 0], f: GLOSS }, 1.6).box(6, 0.14, 3.4, 0xe79aac, { p: [0, 3.82, 0], f: GLOSS }, 0.05); for (let i = 0; i < 14; i++) t.ball(r.in(0.5, 1.3), 0xffffff, { p: [r.in(-5.6, 5.6), r.in(0.3, 1), r.pick([-1, 1]) * r.in(3, 4.4)], f: GLOSS }, 12); } },
  sponge: { r: 8, build: (t, r) => { t.box(13, 5, 8.6, 0xf3c546, { p: [0, 2.6, 0], f: CRUMB, g: 1.6 }, 0.7).box(13, 1.5, 8.6, 0x4f9e5a, { p: [0, 5.8, 0], f: CLOTH }, 0.4); for (let i = 0; i < 44; i++) { const s = r.pick([-1, 1]), side = i % 3; t.ball(r.in(0.25, 0.6), 0xbf8f1f, { p: side ? [r.in(-5.8, 5.8), r.in(0.8, 4.4), s * 4.24] : [s * 6.44, r.in(0.8, 4.4), r.in(-3.6, 3.6)], s: side ? [1, 1, 0.2] : [0.2, 1, 1], f: MATTE }, 7); } } },
  boat: { r: 10, build: (t) => { const o: [number, number][] = [[0, 9], [2.6, 6], [3.8, 1], [3.6, -6], [2.6, -8], [-2.6, -8], [-3.6, -6], [-3.8, 1], [-2.6, 6]]; t.plate(o, 3, 0xd2382f, { p: [0, 1.2, 0], r: [Math.PI / 2, 0, 0], f: PAINT }, 0.4).plate(o.map(([x, y]) => [x * 0.94, y * 0.94]), 0.6, 0xe9c48a, { p: [0, 3.1, 0], r: [Math.PI / 2, 0, 0], f: WOOD }, 0.1).box(4.4, 3.4, 5, 0xfdf6ee, { p: [0, 5, -2.8], f: PAINT }, 0.3).box(5, 0.6, 5.6, 0x2f6fb0, { p: [0, 7, -2.8], f: PAINT }, 0.2).cyl(1.1, 1.1, 4, 0xf4d35e, { p: [0, 9.2, -2.8], f: PAINT }, 20).cyl(1.14, 1.14, 0.9, 0xd2382f, { p: [0, 10.6, -2.8], f: PAINT }, 20); for (const s of [-1, 1]) for (const z of [-4, -1.8]) t.puck(0.7, 0.2, 0x8fd3e0, { p: [s * 2.25, 5.2, z], r: X, f: GLOSS }, 16); } },
  foam: { r: 7, build: (t, r) => { for (let i = 0; i < 34; i++) { const a = r.in(0, TAU), d = Math.sqrt(r()) * 5.4, k = r.in(1.2, 2.9) * (1.1 - d / 9); t.ball(k, r() < 0.8 ? 0xffffff : 0xe3f5fb, { p: [Math.sin(a) * d, k * 0.5 + (5.4 - d) * 0.42 * r(), Math.cos(a) * d], f: GLOSS }, 12); } } },
  tap: { r: 18, build: (t) => { const c = 0xdfe4e6; t.cyl(7, 8, 4, c, { p: [0, 2, 0], f: CHROME }, 36).cyl(4.4, 4.8, 30, c, { p: [0, 18, 0], f: CHROME }, 32).ball(4.8, c, { p: [0, 34, 0], f: CHROME }, 28).cyl(3.6, 4, 26, c, { p: [0, 33, 12], r: [Math.PI / 2 + 0.18, 0, 0], f: CHROME }, 28).cyl(3.8, 3.8, 6, c, { p: [0, 28.4, 24.6], f: CHROME }, 28); for (const s of [-1, 1]) { t.cyl(3, 3.4, 9, c, { p: [s * 13, 4.5, 0], f: CHROME }, 24).puck(2, 0.8, s < 0 ? 0xd2382f : 0x2f6fb0, { p: [s * 13, 11.6, 0], f: GLOSS }); for (let i = 0; i < 4; i++) t.pill(1.1, 5, c, { p: [s * 13 + Math.sin(i * 1.571) * 3, 10, Math.cos(i * 1.571) * 3], r: [Math.cos(i * 1.571) * 1.571, 0, -Math.sin(i * 1.571) * 1.571], f: CHROME }); } } },
  brush: { r: 11, build: (t) => { t.box(3, 1.4, 19, 0x62b8d8, { p: [0, 1, -2], f: GLOSS }, 0.6); for (let i = 0; i < 7; i++) for (const x of [-0.95, -0.32, 0.32, 0.95]) t.cyl(0.26, 0.26, 2.6, i % 2 ? 0xffffff : 0xf08fb4, { p: [x, 2.9, 2 + i * 0.8], f: MATTE }, 6); } },
} satisfies Record<string, Model>;

const reel = (t: Toy, k: number, thread: number, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]): void => {
  const g = new Toy(), w = 0xe2b679; g.turn([[0, 0], [3.4, 0], [3.7, 0.3], [3.7, 0.9], [2.4, 1.7], [2.2, 1.9], [0, 1.9]], w, { f: WOOD }, 32).turn([[0, 7.1], [2.2, 7.1], [2.4, 7.3], [3.7, 8.1], [3.7, 8.7], [3.4, 9], [0, 9]], w, { f: WOOD }, 32).puck(0.8, 0.1, 0x4a2f1c, { p: [0, 9.02, 0] }, 16);
  const c = new THREE.Color(thread); for (let i = 0; i < 13; i++) g.ring(2.72, 0.26, c.clone().multiplyScalar(i % 2 ? 1 : 0.86).getHex(), { p: [0, 1.95 + i * 0.42, 0], r: [Math.PI / 2, 0, 0.0], f: CLOTH }, 28);
  g.cyl(2.7, 2.7, 5.2, thread, { p: [0, 4.5, 0], f: CLOTH }, 28); g.size(k); t.join(g, p, r);
};
const pin = (t: Toy, p: V3, h: number, color: number, lean: V3 = [0, 0, 0]): void => { const g = new Toy(); g.cyl(0.11, 0.06, h, 0xe4e7ea, { p: [0, h / 2, 0], f: METAL }, 8).ball(0.85, color, { p: [0, h, 0], f: GLOSS }, 18); t.join(g, p, lean); };
export const buttonProp = (t: Toy, k: number, color: number, p: V3, r: V3, holes = 4): void => { const g = new Toy(); g.turn([[0, 0], [k * 0.94, 0], [k, k * 0.08], [k, k * 0.2], [k * 0.9, k * 0.28], [k * 0.76, k * 0.2], [0, k * 0.18]], color, { f: GLOSS }, 20); for (let i = 0; i < holes; i++) { const a = (i / holes) * TAU + 0.78; g.puck(k * 0.12, 0.02, 0x1d1210, { p: [Math.sin(a) * k * 0.3, k * 0.19, Math.cos(a) * k * 0.3] }, 6); } t.join(g, p, r); };
const BRIGHT = [0xd9483b, 0xf0c23e, 0x3f9fc6, 0x67a83c, 0x8b5fbf, 0xf08fb4, 0xf4ead2, 0x2b7f77];
export const SEWING = {
  reels: { r: 9.4, build: (t, r) => { const c = [...BRIGHT].sort(() => r() - 0.5); reel(t, 1, c[0], [-3.9, 0, -2]); reel(t, 1, c[1], [4.1, 0, -1.6]); reel(t, 1, c[2], [0.2, 0, 4.8]); reel(t, 0.95, c[3], [0, 9, 0.2]); } },
  reelTall: { r: 6.6, build: (t, r) => reel(t, 1.7, r.pick(BRIGHT)) },
  reelDown: { r: 8, build: (t, r) => { const c = r.pick(BRIGHT); reel(t, 1.2, c, [-5.4, 4.4, 0], [0, 0, -Math.PI / 2]); for (let i = 0; i < 26; i++) t.ball(0.24, c, { p: [2 + i * 0.4 - 3, 0.24, 3.6 + Math.sin(i * 0.42) * 2.2], f: CLOTH }, 6); } },
  buttons: { r: 6, build: (t, r) => { for (let i = 0; i < 8; i++) buttonProp(t, r.in(1.6, 2.8), r.pick(BRIGHT), [r.in(-3.6, 3.6), i * 0.24, r.in(-3.6, 3.6)], [r.in(-0.16, 0.16), r.in(0, 3), r.in(-0.16, 0.16)], r.pick([2, 4])); } },
  cushion: { r: 10, build: (t, r) => { for (let i = 0; i < 8; i++) t.ball(5.2, 0xc4303a, { p: [Math.sin(i * 0.785) * 3.2, 5, Math.cos(i * 0.785) * 3.2], s: [0.86, 1, 1.05], r: [0, i * 0.785, 0], f: CLOTH }, 22); for (let i = 0; i < 6; i++) t.cone(1.1, 5, 0x3f8038, { p: [Math.sin(i * 1.05) * 2.4, 10.3, Math.cos(i * 1.05) * 2.4], r: [1.35 * Math.cos(i * 1.05), 0, -1.35 * Math.sin(i * 1.05)], s: [1, 1, 0.3], f: CLOTH }, 6); for (let i = 0; i < 15; i++) { const a = i * 2.4, u = r.in(0.35, 1.15); pin(t, [Math.sin(a) * Math.sin(u) * 6.6, 5 + Math.cos(u) * 5, Math.cos(a) * Math.sin(u) * 6.6], r.in(4, 6.5), r.pick(BRIGHT), [Math.cos(a) * u * 0.8, 0, -Math.sin(a) * u * 0.8]); } } },
  thimble: { r: 5, build: (t) => { t.turn([[4.3, 0], [4.5, 0.3], [4.4, 1.4], [4, 1.7], [3.3, 7.4], [2.4, 8.8], [0, 9.2]], 0xd5d9dc, { f: METAL }, 36); for (let y = 0; y < 5; y++) t.around(18, (a) => t.ball(0.2, 0x7f868b, { p: [Math.sin(a + y * 0.17) * (3.86 - y * 0.11), 3 + y, Math.cos(a + y * 0.17) * (3.86 - y * 0.11)] }, 6)); } },
  yarn: { r: 8.4, build: (t) => { yarnBall(t, 6.4, 0x3f9fc6, [0, 6, 0]); for (const s of [-1, 1]) t.cyl(0.42, 0.16, 26, 0xe2b679, { p: [s * 1.8, 11, 0], r: [0.5, 0, s * 0.62], f: WOOD }, 12).ball(1, 0xd9483b, { p: [s * 1.8 - s * Math.sin(0.62) * 11.4, 11 + Math.cos(0.62) * 11.4, 5.6], f: GLOSS }, 16); } },
  yarnRed: { r: 6, build: (t) => yarnBall(t, 5.2, 0xd9483b, [0, 5, 0]) },
  scissors: { r: 17, build: (t) => { const c = 0xd5d9dc; for (const s of [-1, 1]) { const g = new Toy(); g.plate([[-0.9, -1], [1, -1], [1.1, 4], [0, 17], [-0.5, 15]], 0.5, c, { r: [Math.PI / 2, 0, 0], f: METAL }, 0.12).ring(3.3, 0.85, 0xf08a3c, { p: [s * 1.6, 0, -8.2], r: [Math.PI / 2, 0, 0], s: [0.85, 1.25, 1], f: GLOSS }, 28).box(1.6, 0.8, 6, 0xf08a3c, { p: [0, 0, -3], f: GLOSS }, 0.3); t.join(g, [0, 1 + s * 0.3, 0], [0, s * 0.3, 0]); } t.puck(0.9, 1.8, 0x8f979c, { p: [0, 1.1, 0], f: METAL }, 20); } },
  pins: { r: 4, build: (t, r) => { for (let i = 0; i < 7; i++) pin(t, [r.in(-2.8, 2.8), 0, r.in(-2.8, 2.8)], r.in(6, 11), r.pick(BRIGHT), [r.in(-0.25, 0.25), 0, r.in(-0.25, 0.25)]); } },
  cloth: { r: 11, build: (t, r) => { let y = 0; for (let i = 0; i < 6; i++) { const h = r.in(1.2, 2.2); t.box(15 + r.in(-1, 1), h, 12 + r.in(-1, 1), r.pick([0x2b7f77, 0xe8a0a8, 0xf0c23e, 0x5068a8, 0xf4ead2, 0xc4303a]), { p: [r.in(-0.5, 0.5), y + h / 2, r.in(-0.5, 0.5)], r: [0, r.in(-0.08, 0.08), 0], f: CLOTH, g: 1.6 }, 0.6); y += h * 0.97; } } },
  jar: { r: 7.6, build: (t, r) => { for (let i = 0; i < 60; i++) buttonProp(t, r.in(1, 1.7), r.pick(BRIGHT), [r.in(-3.8, 3.8), 0.6 + (i / 60) * 11, r.in(-3.8, 3.8)], [r.in(-0.9, 0.9), 0, r.in(-0.9, 0.9)], 2); t.cyl(6, 6, 2, 0xd9a94e, { p: [0, 15.4, 0], f: METAL }, 36).ring(6.1, 0.3, 0xdff1f4, { p: [0, 0.4, 0], r: [Math.PI / 2, 0, 0], f: GLOSS }, 36).ring(6.1, 0.24, 0xdff1f4, { p: [0, 14, 0], r: [Math.PI / 2, 0, 0], f: GLOSS }, 36); } },
} satisfies Record<string, Model>;
export function yarnBall(t: Toy, k: number, color: number, p: V3): void {
  const c = new THREE.Color(color), g = new Toy(); g.ball(k * 0.93, c.clone().multiplyScalar(0.7).getHex(), { f: CLOTH }, 24);
  for (let i = 0; i < 26; i++) { const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.sin(i * 1.9), Math.cos(i * 2.7) * 0.9, Math.sin(i * 0.8 + 1)).normalize())), off = ((i * 7) % 11) / 11 - 0.5; const n = new THREE.Vector3(0, 0, off * k * 0.9).applyEuler(q); g.ring(k * Math.sqrt(1 - (off * 0.9) ** 2), k * 0.055, c.clone().multiplyScalar(0.82 + (i % 4) * 0.08).getHex(), { p: [n.x, n.y, n.z], r: [q.x, q.y, q.z], f: CLOTH }, 26); }
  t.join(g, p, [0, 0, 0]);
}
/** The sewing machine stands over the road, its needle working away. */
export function machine(t: Toy): void {
  const c = 0x24343a, gold = 0xd9a94e;
  t.box(17, 30, 13, c, { p: [-22, 15, 0], f: GLOSS }, 3).box(48, 11, 11, c, { p: [-3, 33, 0], f: GLOSS }, 3.6).box(12, 17, 11, c, { p: [16, 29, 0], f: GLOSS }, 3).cyl(6.6, 6.6, 3.4, 0xd5d9dc, { p: [-32, 30, 0], r: X, f: METAL }, 36).ring(5.4, 0.8, gold, { p: [-34, 30, 0], r: [0, Math.PI / 2, 0], f: METAL }, 30);
  for (const s of [-1, 1]) { t.box(30, 0.5, 0.2, gold, { p: [-4, 36, s * 5.55], f: METAL }, 0.05).box(30, 0.5, 0.2, gold, { p: [-4, 30.4, s * 5.55], f: METAL }, 0.05); for (let i = 0; i < 5; i++) t.ball(1.1, gold, { p: [-14 + i * 5, 33.2, s * 5.5], s: [1.1, 1.1, 0.12], f: METAL }, 14).ball(0.6, 0xc4303a, { p: [-14 + i * 5, 33.2, s * 5.6], s: [1, 1, 0.2], f: GLOSS }, 10); }
  t.cyl(0.5, 0.5, 7, 0xd5d9dc, { p: [2, 41, 0], f: METAL }, 12).cyl(2.8, 2.8, 0.5, 0xd5d9dc, { p: [2, 38.8, 0], f: METAL }, 20); reel(t, 0.62, 0xc4303a, [2, 39, 0]);
  t.puck(2.4, 1.2, 0xffe3a0, { p: [16, 20.4, 4.4], f: GLOW }, 20);
}
export const LAMP = (t: Toy): void => { t.puck(11, 1.8, 0x2b7f77, { p: [0, 0.9, 0], f: PAINT }, 48).cyl(0.9, 0.9, 40, 0xd9a94e, { p: [0, 21, 0], f: METAL }, 20).cyl(0.9, 0.9, 30, 0xd9a94e, { p: [0, 48, 12], r: [0.95, 0, 0], f: METAL }, 20).ball(1.6, 0xd9a94e, { p: [0, 40, 0], f: METAL }, 18).turn([[13, 0], [13.4, 0.5], [6, 12], [3, 15], [0, 15.4], [0, 14.6], [2.6, 14.2], [5.4, 11.4]], 0x2b7f77, { p: [0, 45, 25], r: [-0.25, 0, 0], f: PAINT }, 48).ball(3.6, 0xffe6a8, { p: [0, 50, 24], f: [0.4, 0, 1.6, 0] }, 20); };
export type { Finish };
