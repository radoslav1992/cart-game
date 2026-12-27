import * as THREE from 'three';
import type { Model } from './props';
import { mottle, painted, speckle, wrapped } from './textures';
import { blobs, fill, glow, grad, planks, type Theme } from './theme';
import { CHROME, CLOTH, CRUMB, FUR, GLOSS, GLOW, LEATHER, MATTE, METAL, PAINT, SATIN, Toy, WOOD } from './Toy';

type V3 = [number, number, number];
const TAU = Math.PI * 2, FLAT: V3 = [Math.PI / 2, 0, 0], SIDE: V3 = [0, 0, Math.PI / 2], STEEL = 0xc9ced2, CHROMED = 0xdfe4e6, DARK = 0x3b4247, PINE = 0xe3bd84;

const hex = (r: number): [number, number][] => Array.from({ length: 6 }, (_, i) => [Math.sin((i / 6) * TAU) * r, Math.cos((i / 6) * TAU) * r]);
const nut = (t: Toy, r: number, h: number, color: number, p: V3, turn: V3 = [0, 0, 0]): void => { const g = new Toy(); g.plate(hex(r), h, color, { r: FLAT, f: METAL }, r * 0.08).cyl(r * 0.5, r * 0.5, h * 1.25, DARK, { f: METAL }, 14); t.join(g, p, turn); };
const screw = (t: Toy, L: number, k: number, color: number, p: V3, turn: V3): void => {
  const g = new Toy(); g.turn([[0, 0], [k * 0.3, k * 0.9], [k * 0.42, k * 1.4], [k * 0.42, L], [k, L + k * 0.7], [k, L + k * 0.85], [0, L + k * 0.85]], color, { f: METAL }, 12);
  for (let i = 0; i < 7; i++) g.cone(k * 0.6, k * 0.34, color, { p: [0, k * 1.1 + (i / 7) * (L * 0.72), 0], r: [0.12, 0, 0], f: METAL }, 9);
  for (const a of [0, Math.PI / 2]) g.box(k * 1.2, 0.12, k * 0.24, DARK, { p: [0, L + k * 0.86, 0], r: [0, a, 0], f: MATTE }, 0.02);
  t.join(g, p, turn);
};
/** A thin ribbon of wood, wound up as it leaves the plane. */
const curl = (t: Toy, r: number, w: number, p: V3, turn: V3): void => {
  const pos: number[] = [], at = (i: number, z: number): V3 => { const a = i * 0.4, d = r * (1 - i * 0.026); return [Math.sin(a) * d, r - Math.cos(a) * d, z * w * 0.5]; };
  for (let i = 0; i < 21; i++) { const a = at(i, -1), b = at(i + 1, -1), c = at(i + 1, 1), d = at(i, 1); pos.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.computeVertexNormals(); t.join(new Toy().add(o, 0xf0d3a0, { f: WOOD }), p, turn);
};
const handle = (t: Toy, L: number, k: number, color: number, p: V3, turn: V3): void => { const g = new Toy(); g.turn([[0, 0], [k * 0.8, 0], [k, k * 0.4], [k, L * 0.3], [k * 0.78, L * 0.5], [k, L * 0.8], [k * 0.62, L], [0, L]], color, { f: GLOSS }, 18); t.join(g, p, turn); };
const tin = (t: Toy, r: number, h: number, paint: number, p: V3 = [0, 0, 0], turn: V3 = [0, 0, 0]): void => {
  const g = new Toy(); g.cyl(r, r, h, STEEL, { p: [0, h / 2, 0], f: METAL }, 40).cyl(r * 1.012, r * 1.012, h * 0.66, 0xfdf6e6, { p: [0, h * 0.47, 0], f: SATIN }, 40).cyl(r * 1.02, r * 1.02, h * 0.26, paint, { p: [0, h * 0.47, 0], f: SATIN }, 40);
  for (const y of [0.02, 0.98]) g.ring(r, r * 0.05, STEEL, { p: [0, h * y, 0], r: FLAT, f: METAL }, 40);
  g.puck(r * 0.86, h * 0.04, STEEL, { p: [0, h * 0.99, 0], f: METAL }, 36).ball(r * 0.34, paint, { p: [r * 1.0, h * 0.86, 0], s: [0.2, 1.7, 0.7], f: GLOSS }, 14).ball(r * 0.24, paint, { p: [r * 0.94, h * 0.84, r * 0.36], s: [0.2, 1.2, 0.7], f: GLOSS }, 12);
  t.join(g, p, turn);
};
const driver = (t: Toy, L: number, color: number, p: V3, turn: V3): void => { const g = new Toy(); g.cyl(0.55, 0.55, L * 0.6, STEEL, { p: [0, L * 0.3, 0], f: METAL }, 12).box(1.5, 1.6, 0.4, STEEL, { p: [0, 0.6, 0], f: METAL }, 0.1); handle(g, L * 0.44, 1.9, color, [0, L * 0.58, 0], [0, 0, 0]); t.join(g, p, turn); };
const spanner = (t: Toy, L: number, p: V3, turn: V3): void => { const g = new Toy(), k = L * 0.1; g.box(k * 0.9, L * 0.8, 0.7, STEEL, { f: METAL }, 0.2); for (const s of [-1, 1]) g.plate([[-k * 1.3, 0], [-k * 1.1, k * 1.7], [-k * 0.5, k * 2.1], [-k * 0.5, k * 0.9], [k * 0.5, k * 0.9], [k * 0.5, k * 2.1], [k * 1.1, k * 1.7], [k * 1.3, 0], [0, -k * 0.9]], 0.9, STEEL, { p: [0, s * L * 0.42, 0], r: [0, 0, s > 0 ? 0.26 : Math.PI + 0.26], f: METAL }, 0.12); t.join(g, p, turn); };
const saw = (t: Toy, L: number, p: V3, turn: V3): void => {
  const n = 22, blade: [number, number][] = [[0, 0], [0, L * 0.24], [L * 0.74, L * 0.13], [L * 0.76, 0]]; for (let i = n - 1; i > 0; i--) blade.push([(i / n) * L * 0.75, i % 2 ? -L * 0.014 : 0.0]);
  const g = new Toy(); g.plate(blade, 0.4, STEEL, { f: METAL }, 0.04).plate([[0, -L * 0.02], [L * 0.05, L * 0.28], [-L * 0.06, L * 0.27], [-L * 0.2, L * 0.2], [-L * 0.24, L * 0.02], [-L * 0.17, -L * 0.05]], 1.8, 0xa8622c, { p: [0.4, 0, 0], f: WOOD }, 0.4).plate([[-L * 0.05, L * 0.03], [-L * 0.03, L * 0.17], [-L * 0.13, L * 0.13], [-L * 0.15, L * 0.03]], 2.1, 0x2a1a10, { p: [0.4, 0, 0], f: MATTE }, 0.1);
  for (const y of [0.05, 0.2]) g.puck(L * 0.014, 2.6, 0xe0b04a, { p: [-L * 0.005, L * y, 0], r: FLAT, f: METAL }, 12); t.join(g, p, turn);
};
/** A claw hammer, its head at the origin and its handle along -x. */
const hammer = (t: Toy, L: number, k: number): void => {
  t.cyl(k * 0.94, k, k * 1.3, STEEL, { p: [0, -k * 0.86, 0], f: METAL }, 28).cyl(k * 0.7, k * 0.7, k * 1.6, STEEL, { p: [0, k * 0.4, 0], f: METAL }, 24).box(k * 1.6, k * 1.35, k * 1.35, STEEL, { p: [0, k * 1.0, 0], f: METAL }, k * 0.2);
  for (const s of [-1, 1]) t.box(k * 0.5, k * 1.7, k * 0.46, STEEL, { p: [k * 0.34, k * 2.2, s * k * 0.38], r: [s * -0.1, 0, -0.42], f: METAL }, k * 0.12);
  t.cyl(k * 0.36, k * 0.42, L * 0.55, 0xe2b679, { p: [-L * 0.28, k, 0], r: SIDE, f: WOOD }, 16).cyl(k * 0.46, k * 0.54, L * 0.45, 0xd2382f, { p: [-L * 0.76, k, 0], r: SIDE, f: GLOSS }, 18);
  for (let i = 0; i < 5; i++) t.ring(k * 0.5, k * 0.06, 0x7d1b16, { p: [-L * (0.64 + i * 0.06), k, 0], r: [0, Math.PI / 2, 0], f: MATTE }, 16);
};

const PAINTS = [0xd2382f, 0x2f8fae, 0xf0c23e, 0x4c8a3a, 0xf08a3c];
export const WORKSHOP = {
  tins: { r: 12, build: (t, r) => { const c = [...PAINTS].sort(() => r() - 0.5); tin(t, 6, 13, c[0], [-5, 0, -2]); tin(t, 6, 13, c[1], [-4.4, 13.4, -1.6]); tin(t, 4.6, 9, c[2], [6.4, 0, 1.6], [0, 1.4, 0]); } },
  open: { r: 9, build: (t, r) => {
    const c = r.pick(PAINTS); tin(t, 6.4, 12, c, [0, 0, 0], [0, r.in(0, 6), 0]); t.puck(5.6, 0.4, c, { p: [0, 12.2, 0], f: GLOSS }, 34).ball(8.4, c, { p: [1.6, 0.05, 1], s: [1.05, 0.045, 0.8], f: GLOSS }, 30);
    const g = new Toy(); g.box(4, 6, 1.3, 0xe2b679, { p: [0, 7, 0], f: WOOD }, 0.3).box(4.4, 2.2, 1.7, STEEL, { p: [0, 3.6, 0], f: METAL }, 0.2).box(4, 3.4, 1.4, 0x3a2a1e, { p: [0, 1.2, 0], f: CLOTH }, 0.3).box(1.6, 8, 1, 0xe2b679, { p: [0, 12.6, 0], f: WOOD }, 0.4); t.join(g, [0, 12, 0], [0.1, 0.4, 0.62]);
  } },
  screws: { r: 4.4, build: (t, r) => { for (let i = 0; i < 6; i++) { const L = r.in(3.4, 5), a = r.in(0, 6.3); screw(t, L, 0.95, r.pick([STEEL, 0xd9a94e]), [r.in(-2.4, 2.4), 0.8, r.in(-2.4, 2.4)], [Math.PI / 2 - 0.12, 0, a]); } screw(t, 4.4, 1.1, STEEL, [0.6, 5.3, 0.4], [Math.PI, 0, 0]); } },
  nuts: { r: 5, build: (t, r) => { for (let i = 0; i < 6; i++) nut(t, r.in(1.3, 2.4), r.in(0.9, 1.5), r.pick([STEEL, STEEL, 0xd9a94e]), [r.in(-3.2, 3.2), 0.8, r.in(-3.2, 3.2)], [0, r.in(0, 3), 0]); nut(t, 2.6, 1.5, STEEL, [0, 2.5, 0], [Math.PI / 2, r.in(0, 3), 0]); } },
  bolt: { r: 5, build: (t, r) => { nut(t, 3, 1.9, STEEL, [0, 1, 0]); t.cyl(1.5, 1.5, 9, STEEL, { p: [0, 6, 0], f: METAL }, 18); for (let i = 0; i < 9; i++) t.ring(1.52, 0.2, STEEL, { p: [0, 3 + i * 0.8, 0], r: [Math.PI / 2 + 0.08, 0, 0], f: METAL }, 18); nut(t, 2.7, 1.6, 0xd9a94e, [0, r.in(5, 8), 0], [0, 0.4, 0]); } },
  cogs: { r: 7, build: (t, r) => { t.gear(5, 1.6, 0xd9a94e, { p: [0, 0.8, 0], f: METAL }, 14).puck(1.4, 2.4, DARK, { p: [0, 1, 0], f: METAL }, 18).gear(3, 1.5, STEEL, { p: [2.6, 2.4, 2], r: [0.1, r.in(0, 2), 0.08], f: METAL }, 10); } },
  tape: { r: 16, build: (all) => {
    const t = new Toy(); t.box(15, 13, 7.4, 0xf7c52e, { p: [-3, 6.6, 0], f: GLOSS }, 2.4).cyl(5, 5, 7.8, DARK, { p: [-3, 6.8, 0], r: FLAT, f: LEATHER }, 34).cyl(3.4, 3.4, 8, 0xf7c52e, { p: [-3, 6.8, 0], r: FLAT, f: GLOSS }, 30).box(4, 1.6, 4, DARK, { p: [-1, 13.6, 0], f: LEATHER }, 0.5);
    t.box(20, 0.22, 4.4, 0xfbe26a, { p: [13, 1.2, 0], f: SATIN }, 0.05).box(0.5, 2, 4.8, STEEL, { p: [23.2, 0.9, 0], f: METAL }, 0.1); for (let i = 0; i < 19; i++) t.box(0.18, 0.1, i % 5 ? 1.4 : 3, i % 5 ? DARK : 0xc4303a, { p: [5 + i, 1.35, i % 5 ? 1.4 : 0.6], f: MATTE }, 0.01); all.join(t, [-7, 0, 0], [0, 0, 0]);
  } },
  vise: { r: 19, build: (t) => {
    const c = 0x2f6fa0; t.box(16, 2.4, 18, c, { p: [0, 1.2, -4], f: PAINT }, 0.7).box(11, 9, 11, c, { p: [0, 6.4, -5], f: PAINT }, 1.6).box(17, 8.6, 5, c, { p: [0, 14, 0], f: PAINT }, 1).box(17, 8.6, 4.4, c, { p: [0, 14, 9.4], f: PAINT }, 1).box(6.4, 4.4, 20, c, { p: [0, 9.4, 5], f: PAINT }, 0.8);
    for (const z of [2.8, 7]) t.box(16.4, 3.8, 0.8, STEEL, { p: [0, 16.4, z], f: METAL }, 0.15);
    t.box(7, 13, 2.9, PINE, { p: [1, 20.5, 4.9], r: [0, 0, 0.06], f: WOOD }, 0.2).cyl(1.2, 1.2, 9, STEEL, { p: [0, 9.4, 16], r: FLAT, f: METAL }, 18).cyl(0.62, 0.62, 15, STEEL, { p: [0, 9.4, 19.4], r: [0, 0, 0.9], f: METAL }, 14); for (const s of [-1, 1]) t.ball(1.2, STEEL, { p: [-s * Math.sin(0.9) * 7.5, 9.4 + s * Math.cos(0.9) * 7.5, 19.4], f: METAL }, 14);
  } },
  /** An old tin with brushes and pencils in it. */
  jar: { r: 7.6, build: (t, r) => {
    t.cyl(5.6, 5.6, 10.6, 0xb9c0c4, { p: [0, 5.3, 0], f: METAL }, 32).cyl(5.68, 5.68, 7, r.pick([0xd2382f, 0x2f7f9e, 0xf2c23a]), { p: [0, 5.3, 0], f: SATIN }, 32).ring(5.6, 0.26, 0xd5dadd, { p: [0, 10.6, 0], r: FLAT, f: METAL }, 32).ring(5.6, 0.26, 0xd5dadd, { p: [0, 0.3, 0], r: FLAT, f: METAL }, 32).puck(5.2, 0.2, 0x2a1c14, { p: [0, 10.62, 0], f: MATTE }, 28);
    for (let i = 0; i < 7; i++) {
      const g = new Toy(), a = i * 0.9 + r.in(-0.2, 0.2), L = r.in(9, 13), lean = r.in(0.12, 0.3);
      if (i % 3 === 2) g.cyl(0.62, 0.62, L, r.pick([0xf2c23a, 0x3f9f6a, 0xd2382f]), { p: [0, L / 2, 0], f: PAINT }, 6).cone(0.62, 1.7, 0xe8c48c, { p: [0, L + 0.85, 0], f: WOOD }, 6).cone(0.24, 0.66, 0x2a2a2e, { p: [0, L + 1.4, 0] }, 6);
      else { const w = r.in(1.1, 2.1); g.cyl(0.4, 0.62, L, r.pick([0xe0b070, 0xc9803f, 0x7fb0a4]), { p: [0, L / 2, 0], f: WOOD }, 8).box(w, 1.7, 0.9, 0xc8ccce, { p: [0, L + 0.7, 0], f: METAL }, 0.12, 1).box(w * 0.94, 2.4, 0.74, r.pick([0x4a3222, 0xd9c39a, 0x2f7f9e, 0xd2382f]), { p: [0, L + 2.5, 0], f: FUR }, 0.2, 1); }
      t.join(g, [Math.sin(a) * 2.6, 6, Math.cos(a) * 2.6], [Math.cos(a) * lean, r.in(0, 3), -Math.sin(a) * lean], 'YXZ');
    }
  } },
  blocks: { r: 11, build: (t, r) => { const c = [PINE, 0xc98f55, 0xa8683a, 0xd9a66a]; t.box(17, 5, 7, c[0], { p: [0, 2.5, -2], r: [0, 0.1, 0], f: WOOD }, 0.2).box(12, 5, 7, c[1], { p: [-1, 7.5, -2], r: [0, -0.24, 0], f: WOOD }, 0.2).box(7, 5, 7, c[2], { p: [1, 12.5, -2], r: [0, r.in(0, 1), 0], f: WOOD }, 0.2).box(6, 6, 5, c[3], { p: [5, 3, 6], r: [0, 0.7, 0], f: WOOD }, 0.2); } },
  planks: { r: 17, build: (t, r) => { for (let i = 0; i < 5; i++) t.box(r.in(27, 31), 1.9, 8, [PINE, 0xd9a66a, 0xc98f55][i % 3], { p: [r.in(-1, 1), 1 + i * 2, r.in(-0.6, 0.6)], r: [0, r.in(-0.05, 0.05), 0], f: WOOD }, 0.15); } },
  shavings: { r: 4.6, build: (t, r) => { for (let i = 0; i < 6; i++) curl(t, r.in(0.8, 1.5), r.in(1.2, 2.2), [r.in(-2.8, 2.8), 0.05, r.in(-2.8, 2.8)], [0, r.in(0, 6), 0]); for (let i = 0; i < 16; i++) t.box(r.in(0.3, 0.8), 0.1, r.in(0.3, 0.8), PINE, { p: [r.in(-3.6, 3.6), 0.08, r.in(-3.6, 3.6)], r: [0, r.in(0, 3), 0], f: WOOD }, 0.02); } },
  pencil: { r: 15, build: (t) => { t.cyl(1.3, 1.3, 23, 0xd2382f, { p: [0, 1.25, -1], r: FLAT, s: [1.4, 1, 0.8], f: PAINT }, 6).cone(1.3, 3.6, 0xe9c48a, { p: [0, 1.25, 12.2], r: FLAT, s: [1.4, 1, 0.8], f: WOOD }, 6).cone(0.46, 1.2, 0x2a211c, { p: [0, 1.25, 13.5], r: FLAT, s: [1.4, 1, 0.8], f: MATTE }, 6); } },
  paper: { r: 11, build: (t) => { t.box(17, 0.3, 13, 0xb06a40, { p: [0, 0.2, 0], r: [0, 0.12, 0], f: CRUMB }, 0.05).box(9, 4.2, 6, 0xd9b98a, { p: [1, 2.6, 0], r: [0, -0.3, 0], f: WOOD }, 0.4).box(9.2, 1.4, 6.2, 0x8a4a2c, { p: [1, 0.9, 0], r: [0, -0.3, 0], f: CRUMB }, 0.1); } },
  glue: { r: 7, build: (t) => { t.turn([[0, 0], [5, 0], [5.4, 0.5], [5.4, 11], [4.6, 13.4], [2.2, 15], [2, 16.4], [0, 16.4]], 0xfdf8ec, { f: GLOSS }, 34).cone(2, 5.4, 0xf08a3c, { p: [0, 19, 0], f: GLOSS }, 22).turn([[5.42, 3], [5.5, 3], [5.5, 9.6], [5.42, 9.6]], 0xf08a3c, { f: SATIN }, 34).ball(1, 0xfdf3cf, { p: [4.4, 13, 2.2], s: [0.5, 1.8, 0.5], f: GLOSS }, 12).ball(6, 0xfdf3cf, { p: [4.4, 0.04, 3], s: [0.8, 0.05, 0.7], f: GLOSS }, 26); } },
  drill: { r: 18, build: (t) => {
    const a = 0x2f8f8a, g = new Toy(); g.cyl(4.2, 4.2, 15, a, { p: [0, 19, 0], r: FLAT, f: GLOSS }, 30).ball(4.2, a, { p: [0, 19, -7.5], f: GLOSS }, 26).cyl(3.6, 4.1, 4, DARK, { p: [0, 19, 9.2], r: FLAT, f: LEATHER }, 28).cone(3, 5, DARK, { p: [0, 19, 13], r: FLAT, f: METAL }, 22).cyl(0.7, 0.7, 10, STEEL, { p: [0, 19, 18], r: FLAT, f: METAL }, 12);
    for (let i = 0; i < 7; i++) g.ring(0.78, 0.2, STEEL, { p: [0, 19, 15.4 + i * 1.1], r: [0.5, 0, 0], f: METAL }, 12);
    g.box(5, 13, 6, a, { p: [0, 10.4, -3], r: [0.16, 0, 0], f: GLOSS }, 1.6).box(5.3, 7, 4, DARK, { p: [0, 11, -4.4], r: [0.16, 0, 0], f: LEATHER }, 1.2).box(1.6, 3, 1.6, 0xf0c23e, { p: [0, 14, 1.6], r: [0.16, 0, 0], f: GLOSS }, 0.5).box(9, 5, 13, DARK, { p: [0, 2.6, -3], f: LEATHER }, 1).box(9.2, 1.2, 13.2, 0xf0c23e, { p: [0, 4.6, -3], f: GLOSS }, 0.4); t.join(g, [0, 0, 0], [0, 0, 0]);
  } },
  plane: { r: 16, build: (t) => { t.box(7, 4.6, 27, 0xc98f55, { p: [0, 2.4, 0], f: WOOD }, 0.5).box(5.6, 9, 0.6, STEEL, { p: [0, 7, 1], r: [-0.7, 0, 0], f: METAL }, 0.1).box(4.6, 4.4, 3, 0xa8622c, { p: [0, 6.2, 2.6], r: [-0.7, 0, 0], f: WOOD }, 0.4).ball(2, 0xa8622c, { p: [0, 6.8, 9.6], s: [1, 1.2, 1], f: GLOSS }, 20).box(2, 7, 4, 0xa8622c, { p: [0, 7.4, -7.4], r: [0.4, 0, 0], f: GLOSS }, 0.9); curl(t, 2.2, 5, [0, 6.6, 3.6], [0, 0.1, 0]); } },
  oil: { r: 8, build: (t) => { t.turn([[0, 0], [5.8, 0], [6.2, 0.6], [6, 5.4], [2.2, 9.6], [1.5, 11], [0, 11]], 0xc4303a, { f: PAINT }, 36).cyl(0.42, 0.95, 15, 0xd9a94e, { p: [2.6, 17, 0], r: [0, 0, -0.36], f: METAL }, 14).ring(6, 0.3, 0xd9a94e, { p: [0, 0.8, 0], r: FLAT, f: METAL }, 36).add(new THREE.TorusGeometry(3.4, 0.6, 10, 22, Math.PI), 0xd9a94e, { p: [-4.4, 6, 0], r: [0, 0, Math.PI / 2 + 0.5], f: METAL }); } },
  radio: { r: 15, build: (t) => { t.box(25, 15, 9, 0xa8622c, { p: [0, 8, 0], f: WOOD }, 2).box(22, 12, 0.6, 0xf4ead2, { p: [0, 8, 4.5], f: SATIN }, 0.2).cyl(4.8, 4.8, 0.7, 0x7a5a34, { p: [-5.4, 8, 4.8], r: FLAT, f: CLOTH }, 34).box(9, 3.4, 0.5, 0xffd890, { p: [5.4, 10.6, 4.8], f: GLOW }, 0.1); for (const x of [2.6, 8.2]) t.puck(1.5, 1.4, 0x5a3218, { p: [x, 5.4, 5.2], r: FLAT, f: GLOSS }, 22); for (let i = 0; i < 6; i++) t.box(9.2, 0.24, 0.3, 0x5a3218, { p: [-5.4, 4.6 + i * 1.35, 5.2], f: MATTE }, 0.05); t.cyl(0.2, 0.2, 24, STEEL, { p: [11, 25, -2], r: [0, 0, -0.3], f: METAL }, 8).ball(0.5, STEEL, { p: [14.6, 36.6, -2], f: METAL }, 10); } },
  pliers: { r: 15, build: (t) => { for (const s of [-1, 1]) { const g = new Toy(); g.plate([[0, -2], [2, -1], [1.8, 2], [0.5, 8], [0, 8]], 1.3, STEEL, { p: [0, 0.9, 0], r: FLAT, f: METAL }, 0.16).pill(1.05, 13, 0xd2382f, { p: [2.5, 1, -8.6], r: [Math.PI / 2, 0, 0.16], f: GLOSS }); t.join(g, [0, 0, 5], [0, 0, 0]); if (s < 0) { const m = new Toy(); m.plate([[0, -2], [-2, -1], [-1.8, 2], [-0.5, 8], [0, 8]], 1.3, STEEL, { p: [0, 0.9, 0], r: FLAT, f: METAL }, 0.16).pill(1.05, 13, 0xd2382f, { p: [-2.5, 1, -8.6], r: [Math.PI / 2, 0, -0.16], f: GLOSS }); t.join(m, [0, 0, 5], [0, 0, 0]); } } t.puck(1.1, 2, STEEL, { p: [0, 1, 4.6], f: METAL }, 18); } },
  driver: { r: 14, build: (t, r) => driver(t, 25, r.pick(PAINTS), [0, 1.9, 12], [-Math.PI / 2, 0, 0]) },
  hammer: { r: 17, build: (t) => { const g = new Toy(); hammer(g, 24, 2.6); t.join(g, [11, 2.4, 0], [Math.PI / 2, 0, 0]); } },
  square: { r: 13, build: (t) => { t.box(20, 0.5, 3.4, STEEL, { p: [2, 0.3, 0], f: METAL }, 0.05).box(4, 1.6, 13, 0xa8622c, { p: [-9.6, 0.8, 4.6], f: WOOD }, 0.2); for (let i = 0; i < 16; i++) t.box(0.12, 0.1, i % 4 ? 0.8 : 1.5, DARK, { p: [-6 + i * 1.1, 0.56, -1], f: MATTE }, 0.01); } },
} satisfies Record<string, Model>;

export const WORKSHOP_THEME: Theme = {
  room: (x, r, w, h) => {
    grad(x, h, [[0, '#d9c4a0'], [0.3, '#c7a678'], [0.5, '#8f6640'], [0.56, '#5f4028'], [1, '#33221a']]);
    // Boards on the walls, a bright window and shelves full of tins.
    for (let i = 0; i < 40; i++) fill(x, `rgba(70,40,18,${0.08 + r() * 0.1})`, (i / 40) * w, h * 0.14, 1.4, h * 0.4);
    fill(x, '#fff6da', w * 0.52, h * 0.15, w * 0.14, h * 0.27); fill(x, '#bfe0f0', w * 0.527, h * 0.17, w * 0.126, h * 0.15); fill(x, '#a8c888', w * 0.527, h * 0.32, w * 0.126, h * 0.08); fill(x, '#fff6da', w * 0.588, h * 0.15, 2, h * 0.27); fill(x, '#fff6da', w * 0.52, h * 0.27, w * 0.14, 2);
    for (const [a, b, y] of [[0.7, 0.2, 0.3], [0.7, 0.2, 0.42], [0.93, 0.07, 0.36], [0.36, 0.12, 0.34]]) { fill(x, '#6b4526', w * a, h * y, w * b, 2); for (let q = 0; q < 12; q++) { const hh = 4 + r() * 7; fill(x, ['#d2382f', '#2f8fae', '#f0c23e', '#4c8a3a', '#e8e0cc', '#8a8f94', '#f08a3c'][Math.floor(r() * 7)], w * a + 2 + (q * w * b) / 12.4, h * y - hh, 3 + r() * 2, hh); } }
    glow(x, w * 0.59, h * 0.24, h * 0.24, 'rgba(255,240,200,.8)', 'rgba(255,220,160,0)'); blobs(x, r, 22, [h * 0.49, h * 0.52], [1, 3], ['#8a5c36', '#a8703f', '#6f7f74', '#b5763f']);
  },
  sun: { color: 0xffe3b0, power: 3.5, from: [-58, 70, 30] }, sky: [0xfff0d8, 0x9a6a40, 0.95], env: 0.5, exposure: 1.02, fog: [0xc9a67a, 140, 460],
  road: { map: () => painted(1024, 1024, (x, r, w, h) => {
    // A cutting mat, laid out with lines and numbers.
    fill(x, '#2f6d62'); mottle(x, w, h, 5, 0.06, r);
    x.strokeStyle = 'rgba(214,240,200,.24)'; x.lineWidth = 2; for (let i = 0; i <= 16; i++) { x.beginPath(); x.moveTo((i / 16) * w, 0); x.lineTo((i / 16) * w, h); x.moveTo(0, (i / 16) * h); x.lineTo(w, (i / 16) * h); x.stroke(); }
    x.strokeStyle = 'rgba(232,246,206,.72)'; x.lineWidth = 6; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo((i / 4) * w, 0); x.lineTo((i / 4) * w, h); x.moveTo(0, (i / 4) * h); x.lineTo(w, (i / 4) * h); x.stroke(); }
    x.strokeStyle = 'rgba(232,246,206,.4)'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, h); x.lineTo(w, 0); x.moveTo(0, 0); x.lineTo(w, h); x.stroke();
    fill(x, '#f0c23e', 0, 0, w * 0.03, h); fill(x, '#f0c23e', w * 0.97, 0, w * 0.03, h);
    for (let i = 0; i < 32; i++) for (const a of [0.03, 0.97 - (i % 4 ? 0.02 : 0.034)]) fill(x, '#dff0c0', w * a, (i / 32) * h, w * (i % 4 ? 0.02 : 0.034), 4);
    // Cuts from years of use.
    for (let i = 0; i < 90; i++) { const px = r() * w, py = r() * h, a = r() * 6, L = 20 + r() * 130; x.strokeStyle = `rgba(${r() < 0.6 ? '16,46,40' : '190,220,200'},${0.16 + r() * 0.3})`; x.lineWidth = 1 + r() * 1.6; wrapped(x, w, h, px, py, L, () => { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * L, Math.sin(a) * L); x.stroke(); }); }
  }), rough: 0.66, bump: 0.5, tile: 14 },
  bridge: { map: () => painted(1024, 1024, (x, r, w, h) => {
    planks(['#e0b87e', '#d6ab70', '#e8c48c'], 3, '#8a5a30')(x, r, w, h);
    for (const a of [0.03, 0.94]) fill(x, '#f0c23e', w * a, 0, w * 0.03, h); for (let i = 0; i < 24; i++) for (const a of [0.03, 0.9]) fill(x, '#4a2c14', w * a, (i / 24) * h, w * (i % 4 ? 0.035 : 0.07), 4);
  }, 9), rough: 0.55, bump: 0.4, tile: 15 },
  land: { map: () => painted(1024, 1024, (x, r, w, h) => {
    planks(['#c08a54', '#b47e4a', '#c8935e', '#ba8450'], 5, '#5a3418', false)(x, r, w, h); mottle(x, w, h, 4, 0.1, r);
    // Rings from tins, splashes of paint and old saw marks.
    for (let i = 0; i < 9; i++) { const s = 26 + r() * 26; wrapped(x, w, h, r() * w, r() * h, s + 5, () => { x.strokeStyle = ['rgba(47,143,174,.5)', 'rgba(210,56,47,.45)', 'rgba(60,34,16,.4)', 'rgba(240,194,62,.5)'][i % 4]; x.lineWidth = 4 + r() * 4; x.beginPath(); x.arc(0, 0, s, r() * 6, 3 + r() * 6); x.stroke(); }); }
    for (let i = 0; i < 80; i++) { const s = 2 + r() ** 3 * 16, c = ['#2f8fae', '#d2382f', '#f4ead2', '#f0c23e', '#4c8a3a'][i % 5]; wrapped(x, w, h, r() * w, r() * h, s, () => { x.fillStyle = c; x.globalAlpha = 0.7; x.beginPath(); x.ellipse(0, 0, s, s * (0.7 + r() * 0.3), r() * 3, 0, 7); x.fill(); x.globalAlpha = 1; }); }
    for (let i = 0; i < 26; i++) { const px = r() * w, py = r() * h, L = 30 + r() * 80; wrapped(x, w, h, px, py, L, () => { x.strokeStyle = 'rgba(58,30,12,.5)'; x.lineWidth = 2 + r() * 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(L * 0.2, L); x.stroke(); }); }
  }, 27), rough: 0.6, bump: 0.45, tile: 1, size: 62 },
  kerb: [0xf0c23e, 0x33393d], kerbFinish: PAINT, under: [0xb47e4a, WOOD],
  border: { gap: 2.5, build: [
    (t, r) => nut(t, 1.25, 1.1, STEEL, [0, 0.55, 0], [0, r.in(0, 3), 0]),
    (t, r) => { t.box(2, 1.5, 1.7, r() < 0.5 ? PINE : 0xc98f55, { p: [0, 0.75, 0], r: [0, r.in(-0.3, 0.3), 0], f: WOOD }, 0.12); },
    (t, r) => nut(t, 1.15, 1, 0xd9a94e, [0, 0.5, 0], [0, r.in(0, 3), 0]),
    (t, r) => { t.cyl(0.62, 0.62, 2.1, 0xe8c48c, { p: [0, 1, 0], r: [r.in(-0.08, 0.08), 0, r.in(-0.08, 0.08)], f: WOOD }, 12); nut(t, 0.95, 0.5, STEEL, [0, 0.25, 0]); },
  ] },
  post: (t) => { t.cyl(0.2, 0.2, 2.1, STEEL, { p: [0, 0.95, 0], f: METAL }, 10); nut(t, 0.42, 0.34, 0xd9a94e, [0, 1.85, 0]); }, rail: [0xd2382f, GLOSS, 1.5],
  pier: (t, h) => { let y = h, i = 0; const c = [PINE, 0xa8683a, 0xd9a66a, 0xc98f55]; while (y > 0.3) { const k = Math.min(2.6, y); t.box(9.6 - (i % 2) * 1.6, k * 0.97, 4.6 + (i % 2) * 1.6, c[i % 4], { p: [0, y - k / 2, 0], r: [0, (i % 3) * 0.05 - 0.05, 0], f: WOOD }, 0.2); y -= k; i++; } },
  ramp: [PINE, 0xa8683a, WOOD], slick: { color: 0xfbe9a8, opacity: 0.9, rough: 0.05 },
  wall: { map: () => painted(512, 512, (x, r, w, h) => { fill(x, '#b98d5c'); mottle(x, w, h, 4, 0.07, r); speckle(x, w, h, 0.09, r); for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { const px = (a + 0.5) * w / 8, py = (b + 0.5) * h / 8; x.fillStyle = 'rgba(255,230,190,.5)'; x.beginPath(); x.arc(px + 1.5, py + 2, 8, 0, 7); x.fill(); x.fillStyle = '#3a2413'; x.beginPath(); x.arc(px, py, 7, 0, 7); x.fill(); } }), rough: 0.8, bump: 0.6, tile: 34, wide: 430, high: 116, hang: (t, r) => {
    // Tools on their pegs, each with a pale outline painted round its place.
    saw(t, 74, [-150, 58, 2], [0, 0, -0.08]); const h1 = new Toy(); hammer(h1, 44, 4.6); t.join(h1, [-52, 88, 4], [0, 0, Math.PI / 2]); const h2 = new Toy(); hammer(h2, 36, 3.6); t.join(h2, [-34, 82, 4], [0, 0, Math.PI / 2]);
    [40, 35, 30, 26, 22].forEach((L, i) => spanner(t, L, [-8 + i * 11, 84 - L / 2, 2.4], [0, 0, 0.03 * (i - 2)])); [34, 31, 28, 25, 22, 19].forEach((L, i) => driver(t, L, PAINTS[i % 5], [66 + i * 8, 52 + (34 - L), 3], [0, 0, 0]));
    saw(t, 56, [146, 60, 2], [0, 0, 0.1]); t.ring(13, 1.6, 0xf08a3c, { p: [128, 86, 3], f: LEATHER }, 40).ring(12, 1.6, 0xf08a3c, { p: [129, 85, 4.6], f: LEATHER }, 40).ring(10, 2.8, 0xf4ead2, { p: [-190, 78, 3], f: CLOTH }, 36);
    t.box(150, 3, 14, 0x9a6434, { p: [30, 36, 7], f: WOOD }, 0.5); for (let i = 0; i < 9; i++) tin(t, 5.4, r.in(10, 14), PAINTS[i % 5], [-34 + i * 16, 37.6, 7], [0, r.in(0, 6), 0]);
    for (const x of [-196, -98, 0, 98, 196]) t.box(6, 116, 3, 0x8a5a30, { p: [x + 9, 58, 0.6], f: WOOD }, 0.4); t.box(430, 6, 5, 0x8a5a30, { p: [0, 114, 1], f: WOOD }, 0.5);
  } },
  place: [[WORKSHOP.vise, -20, -16, 0.4], [WORKSHOP.drill, 92, 40, -2.2], [WORKSHOP.tape, 42, 38, 0.4], [WORKSHOP.radio, -92, 104, 2.9], [WORKSHOP.tins, 24, 70, 0.4], [WORKSHOP.open, -40, 70, 0], [WORKSHOP.plane, 36, -30, 0.5], [WORKSHOP.glue, 86, -44, 0], [WORKSHOP.hammer, -64, -76, 0.5], [WORKSHOP.square, 4, -76, 0.2], [WORKSHOP.jar, -140, 8, 0], [WORKSHOP.oil, 100, -64, 1], [WORKSHOP.planks, 150, 0, 1.4], [WORKSHOP.blocks, -56, 26, 0.4], [WORKSHOP.tins, 146, -90, 0], [WORKSHOP.radio, 56, -84, 0], [WORKSHOP.pliers, 62, 14, 0.8], [WORKSHOP.open, 108, 62, 0], [WORKSHOP.planks, -150, -100, 1.5], [WORKSHOP.driver, -108, -76, 0.9], [WORKSHOP.pencil, 10, 56, 1.2], [WORKSHOP.jar, -28, -70, 0], [WORKSHOP.blocks, 20, 112, 0.2], [WORKSHOP.tape, -148, 80, 2.4]],
  scatter: [[WORKSHOP.shavings, 26], [WORKSHOP.screws, 16], [WORKSHOP.nuts, 14], [WORKSHOP.bolt, 8], [WORKSHOP.cogs, 8], [WORKSHOP.blocks, 5], [WORKSHOP.pencil, 4], [WORKSHOP.paper, 4], [WORKSHOP.driver, 3]],
  obstacle: {
    hammer: (t) => { const g = new Toy(); hammer(g, 15, 2.4); t.join(g, [0, 3.3, 0], [0, 0, 0]); },
    tin: (t) => tin(t, 2.7, 5.4, 0x2f8fae, [0, -2.7, 0]),
    fan: (t) => { for (let i = 0; i < 4; i++) t.ball(4.4, 0xf0c23e, { p: [Math.sin((i / 4) * TAU) * 4.2, Math.cos((i / 4) * TAU) * 4.2, 0], s: [0.62, 1, 0.12], r: [0.0, 0.5, -(i / 4) * TAU], f: GLOSS }, 20); t.ball(1.7, 0xd2382f, { p: [0, 0, 0.7], s: [1, 1, 0.8], f: GLOSS }, 20); },
  },
  stand: {
    hammer: (t) => { t.box(4.6, 5.6, 5.4, 0xa8683a, { p: [0, 2.8, 0], f: WOOD }, 0.4).cyl(0.62, 0.62, 6.6, STEEL, { p: [0, 5.7, 0], r: FLAT, f: METAL }, 14).gear(2.6, 1, 0xd9a94e, { p: [0, 5.7, 3.4], r: FLAT, f: METAL }, 12); },
    fan: (t) => { t.puck(5.4, 1.4, 0x2f8f8a, { p: [0, 0.7, 0], f: PAINT }, 34).cyl(0.9, 1.2, 8, CHROMED, { p: [0, 5, -1.6], f: CHROME }, 16).cyl(2.4, 2.8, 5, 0x2f8f8a, { p: [0, 11, -3.4], r: FLAT, f: PAINT }, 26); for (const z of [-1, 1.4]) t.ring(9.4, 0.26, CHROMED, { p: [0, 11, z], f: CHROME }, 44); t.ring(4.8, 0.2, CHROMED, { p: [0, 11, 2], f: CHROME }, 32); t.around(16, (a) => t.cyl(0.13, 0.13, 9.4, CHROMED, { p: [Math.sin(a) * 4.7, 11 + Math.cos(a) * 4.7, 1.8], r: [0, 0, -a], f: CHROME }, 6)); },
  },
  air: 'shavings', flyer: 'plane', gate: [0xf0c23e, 0x33393d],
};
