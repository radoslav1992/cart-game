import * as THREE from 'three';
import { BATH, bottle, leaf, type Model } from './props';
import { mottle, painted, speckle, wrapped } from './textures';
import { blobs, fill, glow, grad, planks, type Theme } from './theme';
import { CLOTH, CRUMB, GLOSS, LEATHER, MATTE, PAINT, SATIN, STONE, Toy, WOOD } from './Toy';

type V3 = [number, number, number];
const TAU = Math.PI * 2, FLAT: V3 = [Math.PI / 2, 0, 0], SAND = 0xe6c78c, STRAW = 0xd9b06a;

/** Sand turned out of a bucket: a little wider at the foot, with teeth round the top. */
const tower = (t: Toy, [x, y, z]: V3, r: number, h: number, flag = 0): void => {
  const g = new Toy(); g.turn([[0, 0], [r * 1.16, 0], [r * 1.12, h * 0.05], [r * 0.98, h * 0.9], [r * 1.06, h * 0.92], [r * 1.04, h], [0, h]], SAND, { f: CRUMB, g: 2 }, 30);
  const n = Math.max(6, Math.round(r * 1.9)); g.around(n, (a) => g.box(r * 0.36, r * 0.36, r * 0.3, 0xeccf98, { p: [Math.sin(a) * r * 0.88, h + r * 0.15, Math.cos(a) * r * 0.88], r: [0, a, 0], f: CRUMB }, 0.12, 1));
  g.around(4, (a) => g.ball(r * 0.17, 0x8a6636, { p: [Math.sin(a) * r * 1.03, h * 0.56, Math.cos(a) * r * 1.03], s: [1, 1.7, 0.4], r: [0, a, 0], f: MATTE }, 10), 0.4);
  if (flag) g.cyl(0.18, 0.18, r * 1.9, 0xf4ead2, { p: [0, h + r * 0.9, 0], f: WOOD }, 8).plate([[0, 0], [r * 0.95, r * 0.3], [0, r * 0.62]], 0.08, flag, { p: [0.1, h + r * 1.15, 0], r: [0, 0.4, 0], f: CLOTH }, 0.02);
  t.join(g, [x, y, z], [0, 0, 0]);
};
const scallop = (t: Toy, k: number, color: number, p: V3, r: V3): void => {
  const g = new Toy(), c = new THREE.Color(color);
  for (let i = -4; i <= 4; i++) { const a = i * 0.27, L = k * (1 - Math.abs(i) * 0.045); g.ball(L * 0.5, c.clone().multiplyScalar(i % 2 ? 1 : 0.88).getHex(), { p: [Math.sin(a) * L * 0.56, 0.1 * k, Math.cos(a) * L * 0.56], s: [0.3, 0.26, 1.02], r: [-0.1, a, 0], f: SATIN }, 7); }
  g.box(k * 0.56, k * 0.12, k * 0.26, color, { p: [0, k * 0.08, -k * 0.02], f: SATIN }, 0.05); t.join(g, p, r);
};
const conch = (t: Toy, k: number, color: number, p: V3, r: V3): void => { const g = new Toy(); for (let i = 0; i < 9; i++) { const u = i / 8, s = k * (1 - u * 0.86); g.ball(s * 0.62, i % 2 ? color : 0xfff1dc, { p: [Math.sin(i * 1.3) * s * 0.14, s * 0.1, i * k * 0.24 - k * 0.6], s: [1, 1, 0.62], f: GLOSS }, k > 3 ? 14 : 8); } g.ball(k * 0.42, 0xf0a08a, { p: [k * 0.26, 0, -k * 0.62], s: [0.7, 1.05, 0.9], f: GLOSS }, 14); t.join(g, p, r); };
const star = (k: number, dent: number): [number, number][] => Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * TAU, q = Math.cos(a * 5) * 0.5 + 0.5, d = k * (dent + (1 - dent) * q ** 1.7); return [Math.sin(a) * d, Math.cos(a) * d]; });
const SHELLS = [0xf6d9c4, 0xf0b49c, 0xfdf3e4, 0xd99a86, 0xe8c7dc];

export const BEACH = {
  castle: { r: 22, build: (t) => {
    for (const [x, z] of [[-13, -11], [13, -11], [13, 11], [-13, 11]] as const) tower(t, [x, 0, z], 4.6, 14, 0xd9483b);
    for (const [x, z, w, d] of [[0, -11, 20, 4], [0, 11, 20, 4], [-13, 0, 4, 16], [13, 0, 4, 16]] as const) { t.box(w, 9, d, SAND, { p: [x, 4.5, z], f: CRUMB, g: 2 }, 0.5); const along = w > d, n = 6; for (let i = 0; i < n; i++) t.box(1.5, 1.4, 1.5, 0xeccf98, { p: [x + (along ? (i - 2.5) * 3 : 0), 9.5, z + (along ? 0 : (i - 2.5) * 2.4)], f: CRUMB }, 0.15, 1); }
    tower(t, [0, 0, 0], 6.4, 21); tower(t, [0, 21, 0], 3.9, 9, 0x3f9fc6); t.ball(2.6, 0x7a5a30, { p: [0, 2.4, 12.6], s: [1, 1.5, 0.4], f: MATTE }, 16);
  } },
  tower: { r: 8.6, build: (t, r) => { tower(t, [0, 0, 0], 5.4, 12, r.pick([0xf0c23e, 0x3f9fc6, 0xd9483b])); tower(t, [6, 0, 3.6], 2.5, 5.6); } },
  bucket: { r: 9.4, build: (t) => {
    t.turn([[0, 0.4], [5.4, 0.4], [5.9, 0.8], [7.7, 13], [8.5, 13.2], [8.5, 14.2], [7.6, 14.3], [7.2, 13.4], [5.6, 2], [0, 2]], 0xe2382f, { f: GLOSS }, 44).puck(7.1, 0.6, SAND, { p: [0, 11.6, 0], f: CRUMB }, 36).ball(5, SAND, { p: [0, 11.4, 0], s: [1.2, 0.5, 1.2], f: CRUMB }, 24);
    t.add(new THREE.TorusGeometry(8.2, 0.5, 10, 40, Math.PI), 0xf7cd2e, { p: [0, 13.6, 0], r: [0.7, 0, 0], f: GLOSS }); for (const s of [-1, 1]) t.ball(1, 0xf7cd2e, { p: [s * 8.3, 13.4, 0], f: GLOSS }, 14);
    t.around(5, (a) => t.plate(star(2.1, 0.45), 0.2, 0xf7cd2e, { p: [Math.sin(a) * 6.95, 7.6, Math.cos(a) * 6.95], r: [-0.14 * Math.cos(a), a, 0.14 * Math.sin(a)], f: GLOSS }, 0.08));
  } },
  spade: { r: 14, build: (t) => { t.plate([[-3.6, 0], [3.6, 0], [3.9, 5], [2.9, 9.6], [0, 11.4], [-2.9, 9.6], [-3.9, 5]], 0.7, 0xf7cd2e, { p: [0, 1.3, 1], r: [Math.PI / 2 + 0.06, 0, 0], f: GLOSS }, 0.25).pill(0.85, 13, 0x3f9fc6, { p: [0, 1.6, -5.6], r: FLAT, f: GLOSS }).pill(0.85, 5, 0xe2382f, { p: [0, 1.7, -13], r: [0, 0, Math.PI / 2], f: GLOSS }); } },
  starfish: { r: 5.4, build: (t, r) => { const c = r.pick([0xf08a4a, 0xe8604a, 0xf0a83a]), g = new Toy(); g.plate(star(4.9, 0.32), 0.5, c, { r: FLAT, f: STONE }, 0.6); for (let a = 0; a < 5; a++) for (let i = 1; i < 6; i++) g.ball(0.24 - i * 0.02, 0xffe2b8, { p: [Math.sin((a / 5) * TAU) * i * 0.78, 0.86 - i * 0.03, Math.cos((a / 5) * TAU) * i * 0.78], f: MATTE }, 6); t.join(g, [0, 0.8, 0], [0.05, r.in(0, 3), 0]); } },
  shells: { r: 4.6, build: (t, r) => { for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); scallop(t, r.in(2, 3.4), r.pick(SHELLS), [Math.sin(a) * 2.6, 0.2, Math.cos(a) * 2.6], [r.in(-0.3, 0.1), r.in(0, 6), 0]); } conch(t, 1.7, r.pick(SHELLS), [0, 1, 0], [0, r.in(0, 6), 0.2]); } },
  conch: { r: 6.6, build: (t, r) => conch(t, 4.4, r.pick([0xf0b49c, 0xe8a06a]), [0, 2.4, 0], [0.12, 0, 0.3]) },
  pebbles: { r: 5, build: (t, r) => { for (let i = 0; i < 7; i++) { const k = r.in(0.8, 2.3); t.ball(k, r.pick([0x9a978e, 0xb8b0a2, 0x7f8387, 0xc9b9a0, 0xe6ddcf]), { p: [r.in(-3.4, 3.4), k * 0.35, r.in(-3.4, 3.4)], s: [1.25, 0.6, 1], r: [0, r.in(0, 3), 0], f: SATIN }, 16); } } },
  weed: { r: 4.6, build: (t, r) => { for (let i = 0; i < 9; i++) leaf(t, [r.in(-1.4, 1.4), 0.15, r.in(-1.4, 1.4)], r.in(3.6, 6.4), r.in(0.5, 0.9), r.pick([0x5d6b2c, 0x6f7a34, 0x47552a]), [r.in(-0.3, 0.02), i * 0.7, 0]); for (let i = 0; i < 6; i++) t.ball(0.34, 0x7d7f38, { p: [r.in(-3, 3), 0.4, r.in(-3, 3)], f: GLOSS }, 8); } },
  driftwood: { r: 11, build: (t, r) => { t.cyl(1.1, 1.7, 17, 0xb9a386, { p: [0, 1.5, 0], r: [Math.PI / 2, 0.1, 0], f: WOOD }, 14).cyl(0.5, 0.9, 7, 0xa8916f, { p: [2.7, 2.7, -2], r: [Math.PI / 2 - 0.5, 0.9, 0], f: WOOD }, 10).cyl(0.4, 0.7, 5, 0xc4b092, { p: [-2, 2.6, 3], r: [Math.PI / 2 - 0.7, -0.8, 0], f: WOOD }, 10); for (let i = 0; i < 6; i++) t.ball(r.in(0.3, 0.6), 0xf2ede2, { p: [r.in(-1, 1), 2.6, r.in(-6, 6)], s: [1, 0.6, 1], f: STONE }, 8); } },
  /** A paper parasol out of somebody's drink. */
  parasol: { r: 8, build: (t, r) => {
    const [a, b] = r.pick([[0xe2382f, 0xfff4dc], [0x2f8fae, 0xfff4dc], [0xf0c23e, 0xe8604a]] as [number, number][]), g = new Toy(), n = 12, R = 9.5;
    g.cyl(0.32, 0.32, 21, 0xe8c48c, { p: [0, 10, 0], f: WOOD }, 10).cone(0.5, 1.6, 0xe8c48c, { p: [0, 21.2, 0], f: WOOD }, 10);
    const gore = (i: number): THREE.BufferGeometry => { const x = (i / n) * TAU, y = ((i + 1) / n) * TAU, m = (x + y) / 2, q = (an: number, d: number, h: number): V3 => [Math.sin(an) * d, h, Math.cos(an) * d], p = [q(0, 0, 20), q(x, R, 15.6), q(m, R * 1.02, 15.1), q(0, 0, 20), q(m, R * 1.02, 15.1), q(y, R, 15.6)], o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute([...p, p[0], p[2], p[1], p[3], p[5], p[4]].flat(), 3)); o.computeVertexNormals(); return o; };
    for (let i = 0; i < n; i++) { g.add(gore(i), i % 2 ? a : b, { f: MATTE }); const m = (i / n) * TAU; g.cyl(0.09, 0.09, 10.4, 0xe8c48c, { p: [Math.sin(m) * 4.8, 17.5, Math.cos(m) * 4.8], r: [1.14 * Math.cos(m), 0, -1.14 * Math.sin(m)], f: WOOD }, 5); }
    t.join(g, [0, -1, 0], [r.in(-0.2, 0.2), r.in(0, 6), r.in(-0.24, 0.24)]);
  } },
  shades: { r: 14, build: (t) => { const c = 0xe2382f; for (const s of [-1, 1]) { t.add(new THREE.TorusGeometry(4.5, 0.75, 12, 36), c, { p: [s * 5.8, 4.9, 6], s: [1.06, 0.9, 1], f: GLOSS }).ball(4.5, 0x1c2a33, { p: [s * 5.8, 4.9, 6], s: [1.04, 0.88, 0.08], f: GLOSS }, 30).box(1, 1.1, 17, c, { p: [s * 10.6, 5.6, -2.2], r: [0.12, s * -0.06, 0], f: GLOSS }, 0.35).pill(0.6, 3.6, c, { p: [s * 10.1, 3.4, -11.6], r: [0.9, 0, 0], f: GLOSS }); } t.add(new THREE.TorusGeometry(1.5, 0.6, 10, 16, Math.PI), c, { p: [0, 5.4, 6], f: GLOSS }); } },
  ice: { r: 9, build: (t) => {
    const g = new Toy(); g.cone(4.2, 14, 0xd9983f, { p: [0, 7, 0], f: CRUMB, g: 2 }, 26); for (let i = 0; i < 9; i++) g.ring(4.1 * (1 - i / 9.6), 0.16, 0xb87626, { p: [0, 0.4 + i * 1.5, 0], r: [Math.PI / 2 + (i % 2 ? 0.12 : -0.12), 0, 0], f: CRUMB }, 24);
    t.join(g, [0, 4.4, 0], [0.5, 0, 0.3]); t.ball(5.2, 0xf6a8c0, { p: [0, 3, 0], s: [1.1, 0.78, 1.1], f: SATIN }, 28).ball(4.2, 0xfff1d6, { p: [4.4, 2, 2.6], s: [1.1, 0.7, 1.05], f: SATIN }, 26).ball(8, 0xf9c3d2, { p: [1, 0, 1], s: [1, 0.07, 0.9], f: GLOSS }, 30);
    for (let i = 0; i < 26; i++) t.pill(0.16, 0.8, [0xd9483b, 0x3f9fc6, 0xf0c23e, 0x67a83c][i % 4], { p: [Math.sin(i * 2.4) * (1 + (i % 7) * 0.62), 6.7 - ((i % 7) / 7) ** 2 * 2.6, Math.cos(i * 2.4) * (1 + (i % 7) * 0.62)], r: [1.4, i, 0], f: GLOSS });
  } },
  cream: bottle(0xf59a2c, 0xfdf6ee, 0xfdf3d8), pop: bottle(0x46b3a2, 0xe2382f, 0xfdf3d8),
  basket: { r: 23, build: (t) => {
    t.box(33, 15, 22, STRAW, { p: [0, 7.7, 0], f: CLOTH, g: 3 }, 1.2);
    // Willow, woven round and round.
    for (let y = 0; y < 7; y++) for (const s of [-1, 1]) { for (let i = 0; i < 12; i++) t.cyl(0.66, 0.66, 2.9, i % 2 === y % 2 ? 0xc79a52 : 0xe4bf7e, { p: [-15.2 + i * 2.76, 1.6 + y * 2.05, s * (11 + (i % 2 === y % 2 ? 0.3 : 0))], r: [0, 0, Math.PI / 2], f: WOOD }, 7); for (let i = 0; i < 8; i++) t.cyl(0.66, 0.66, 2.9, i % 2 === y % 2 ? 0xc79a52 : 0xe4bf7e, { p: [s * (16.5 + (i % 2 === y % 2 ? 0.3 : 0)), 1.6 + y * 2.05, -9.6 + i * 2.76], r: FLAT, f: WOOD }, 7); }
    t.box(34.5, 1.8, 23.5, 0xb98544, { p: [0, 15.8, 0], f: WOOD }, 0.7);
    // The cloth hangs out over one side.
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) t.box(2.62, 0.4, 2.62, (i + j) % 2 ? 0xd2382f : 0xfdf6e6, { p: [-9 + i * 2.6, j < 2 ? 17 : 17 - (j - 1.7) * 2.5, j < 2 ? 8 + j * 2.6 : 12.6], r: j < 2 ? [0, 0, 0] : FLAT, f: CLOTH }, 0.08);
    t.add(new THREE.TorusGeometry(13, 1, 12, 40, Math.PI), 0xb98544, { p: [0, 15, 0], f: WOOD, s: [1, 1.05, 1] });
    t.cyl(1.7, 2.6, 12, 0x3f7a4a, { p: [9, 22, -3], r: [0.1, 0, -0.35], f: GLOSS }, 24).cyl(1.75, 1.75, 2.4, 0xe0b04a, { p: [10.7, 27, -2.6], r: [0.1, 0, -0.35], f: GLOSS }, 20).pill(2.3, 15, 0xd99a4e, { p: [-4, 19.6, -3], r: [0.2, 0.3, 1.1], f: CRUMB });
  } },
  melon: { r: 10, build: (t) => { const arc = (r: number): [number, number][] => [...Array.from({ length: 21 }, (_, i): [number, number] => [Math.cos(Math.PI + (i / 20) * Math.PI) * r, Math.sin(Math.PI + (i / 20) * Math.PI) * r])], g = new Toy(); g.plate(arc(9.6), 3, 0x3f8038, { f: GLOSS }, 0.12).plate(arc(8.8), 3.14, 0xf2f3d8, { f: SATIN }, 0.1).plate(arc(8.2), 3.3, 0xe8433f, { f: SATIN }, 0.1); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) g.ball(0.36, 0x2b1a14, { p: [Math.cos(Math.PI + 0.35 + i * 0.3) * (i % 2 ? 5.6 : 4), Math.sin(Math.PI + 0.35 + i * 0.3) * (i % 2 ? 5.6 : 4), s * 1.72], s: [0.7, 1.2, 0.4], f: GLOSS }, 8); t.join(g, [0, 9.6, 0], [0.05, 0, 0.16]); } },
  towel: { r: 12, build: (t) => { for (let i = 0; i < 7; i++) t.cyl(4.4, 4.4, 3, [0x2f8fae, 0xfdf6e6][i % 2], { p: [-9 + i * 3, 4.3, 0], r: [0, 0, Math.PI / 2], f: CLOTH, g: 2 }, 30); for (const s of [-1, 1]) for (let k = 1; k < 4; k++) t.ring(k * 1.1, 0.24, 0x24708a, { p: [s * 10.6, 4.3, 0], r: [0, Math.PI / 2, 0], f: CLOTH }, 24); t.box(21, 0.7, 5, 0xfdf6e6, { p: [0, 0.4, 5], f: CLOTH }, 0.3); } },
  flops: { r: 14, build: (t) => { const sole: [number, number][] = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * TAU, y = Math.cos(a); return [Math.sin(a) * (3.9 + y * 0.8 - Math.cos(a * 2) * 0.55), y * 11]; }); for (const s of [-1, 1]) { const g = new Toy(); g.plate(sole, 1.3, 0x2f8fae, { p: [0, 0.8, 0], r: FLAT, f: LEATHER }, 0.3).plate(sole.map(([x, y]) => [x * 0.94, y * 0.96]), 0.5, 0xf4d06a, { p: [0, 1.9, 0], r: FLAT, f: LEATHER }, 0.1); for (const q of [-1, 1]) g.add(new THREE.TorusGeometry(4.8, 0.62, 10, 20, Math.PI * 0.62), 0xe8604a, { p: [q * 0.4, 1.8, 3.4], r: [0, q > 0 ? 2.3 : 0.84, 0], s: [1, 0.72, 1], f: GLOSS }); t.join(g, [s * 5.6, 0, s], [0, s * 0.16, 0]); } } },
  ring: { r: 17, build: (t) => { for (let i = 0; i < 12; i++) t.add(new THREE.TorusGeometry(11, 4.2, 18, 7, TAU / 12), i % 2 ? 0xfdf6ee : 0xe2382f, { p: [0, 3.9, 0], r: [Math.PI / 2, 0, (i / 12) * TAU], f: GLOSS }); t.cyl(0.8, 1, 1.4, 0xf7cd2e, { p: [11, 8.2, 0], f: GLOSS }, 14); } },
  disc: { r: 9, build: (t) => { t.turn([[0, 1.9], [5.6, 1.9], [7.4, 1.5], [8, 0.2], [8.4, 0.2], [7.9, 2.1], [5.8, 2.7], [0, 2.7]], 0x67a83c, { r: [0.06, 0, 0.04], f: GLOSS }, 44).ring(4.4, 0.14, 0xfdf6e6, { p: [0, 2.75, 0], r: [Math.PI / 2 + 0.06, 0.04, 0], f: GLOSS }, 40); } },
  buoy: { r: 7, build: (t) => { t.turn([[0, -2], [3.6, -2], [5.6, 0.6], [5.4, 3], [2.4, 9], [1.4, 12], [0, 12.2]], 0xe2382f, { f: PAINT }, 34).turn([[5.55, 1.2], [5.6, 1.2], [4.9, 4.2], [4.75, 4.2]], 0xfdf6e6, { s: [1.02, 1, 1.02], f: PAINT }, 34).cyl(0.3, 0.3, 4, 0xd5d9dc, { p: [0, 14, 0], f: PAINT }, 10).ball(1, 0xffe08a, { p: [0, 16.2, 0], f: [0.35, 0, 0.8, 0] }, 14); } },
  boat: BATH.boat,
  hut: { r: 15, build: (t, r) => { const c = r.pick([0xe2604a, 0x2f8fae, 0xf0c23e, 0x67a83c]); for (let i = 0; i < 8; i++) t.box(2.5, 20, 17, i % 2 ? 0xfdf6ee : c, { p: [-8.75 + i * 2.5, 10, 0], f: PAINT }, 0.15); for (const s of [-1, 1]) t.box(14.4, 1, 20, 0xfdf6ee, { p: [s * 5.3, 24, 0], r: [0, 0, -s * 0.72], f: PAINT }, 0.25); t.plate([[-10, 0], [10, 0], [0, 8.6]], 16, c, { p: [0, 19.8, 0], f: PAINT }, 0.1).box(7, 12.5, 0.8, 0xfdf6ee, { p: [0, 6.8, 8.8], f: PAINT }, 0.15).ball(0.5, 0xe0b04a, { p: [2.4, 6.8, 9.5], f: GLOSS }, 10); } },
} satisfies Record<string, Model>;

const crab = (t: Toy): void => {
  const c = 0xe2492f, g = new Toy();
  g.ball(2.1, c, { p: [0, 1.75, 0], s: [1.25, 0.62, 0.95], f: GLOSS }, 28).ball(1.7, 0xf6c79a, { p: [0, 1.4, 0], s: [1.25, 0.5, 0.95], f: SATIN }, 22);
  for (const s of [-1, 1]) {
    g.cyl(0.13, 0.17, 1.1, c, { p: [s * 0.75, 3.2, 1.2], f: GLOSS }, 8).ball(0.42, 0xfffaf0, { p: [s * 0.75, 3.9, 1.25], f: GLOSS }, 14).ball(0.2, 0x1b1512, { p: [s * 0.75, 3.95, 1.58], f: GLOSS }, 10);
    for (let i = 0; i < 3; i++) g.pill(0.24, 1.3, c, { p: [s * 2.85, 1.95, -1.1 + i * 0.75], r: [0, 0, s * -1.05], f: GLOSS }).pill(0.18, 1.8, 0xc43a24, { p: [s * 3.75, 1.15, -1.1 + i * 0.75], r: [0, 0, s * 0.32], f: GLOSS });
    g.pill(0.36, 1.2, c, { p: [s * 2.6, 2.3, 1.5], r: [0.8, 0, s * -0.8], f: GLOSS }).ball(1.0, c, { p: [s * 3.2, 3.0, 2.4], s: [0.75, 0.95, 0.6], f: GLOSS }, 18).cone(0.42, 1.5, c, { p: [s * 2.9, 4.1, 2.5], r: [0, 0, -s * 0.1], f: GLOSS }, 10).cone(0.3, 1.1, 0xc43a24, { p: [s * 3.6, 3.9, 2.5], r: [0, 0, s * 0.25], f: GLOSS }, 10);
  }
  g.add(new THREE.TorusGeometry(0.5, 0.09, 6, 14, Math.PI), 0x6a1c10, { p: [0, 1.95, 1.98], r: [0, 0, Math.PI], f: MATTE });
  t.join(g, [0, -2.4, 0], [0, 0, 0]);
};

export const BEACH_THEME: Theme = {
  room: (x, r, w, h) => {
    grad(x, h, [[0, '#1f7fd8'], [0.3, '#4fabee'], [0.43, '#9ad6f4'], [0.485, '#d6eef4'], [0.5, '#e4f1ee'], [0.505, '#e6d3a4'], [1, '#d9bd84']]);
    // The sea, all along one side, and a warm bank of dunes along the other.
    const sea = x.createLinearGradient(0, h * 0.49, 0, h); sea.addColorStop(0, '#9fd8dc'); sea.addColorStop(0.1, '#4fb3c4'); sea.addColorStop(1, '#1f7f98'); x.fillStyle = sea; x.fillRect(0, h * 0.495, w * 0.5, h);
    blobs(x, r, 34, [h * 0.14, h * 0.4], [5, 15], ['rgba(255,255,255,.55)', 'rgba(255,255,255,.32)']);
    for (let i = 0; i < 40; i++) { const u = 0.52 + r() * 0.46, s = 6 + r() * 12; x.fillStyle = ['#e6cf9a', '#d8bd82', '#b9b06a', '#8fa35a'][i % 4]; x.beginPath(); x.ellipse(u * w, h * 0.515, s, s * 0.42, 0, 0, 7); x.fill(); }
    for (let i = 0; i < 7; i++) { const u = w * (0.6 + i * 0.045), c = ['#e2604a', '#2f8fae', '#f0c23e', '#67a83c'][i % 4]; fill(x, c, u, h * 0.43, w * 0.024, h * 0.065); x.fillStyle = '#fdf6ee'; x.beginPath(); x.moveTo(u - 2, h * 0.432); x.lineTo(u + w * 0.012, h * 0.39); x.lineTo(u + w * 0.024 + 2, h * 0.432); x.fill(); }
    for (const u of [0.14, 0.33]) { x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(u * w, h * 0.44); x.lineTo(u * w, h * 0.49); x.lineTo(u * w + 5, h * 0.49); x.fill(); }
    glow(x, w * 0.107, h * 0.17, h * 0.17, '#ffffff', 'rgba(255,250,225,0)');
  },
  sun: { color: 0xfff0cc, power: 3.8, from: [-54, 82, -44] }, sky: [0xd2ecff, 0xd9b984, 1.05], env: 0.5, exposure: 0.96, fog: [0xd2eaf0, 190, 600],
  road: { map: () => painted(1024, 1024, (x, r, w, h) => {
    // Wet sand, patted flat, with two shallow ruts and a scatter of broken shell.
    fill(x, '#cfa66b'); mottle(x, w, h, 6, 0.14, r);
    for (const a of [0.31, 0.69]) { const g = x.createLinearGradient(w * (a - 0.13), 0, w * (a + 0.13), 0); g.addColorStop(0, 'rgba(120,80,38,0)'); g.addColorStop(0.5, 'rgba(120,80,38,.34)'); g.addColorStop(1, 'rgba(120,80,38,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    for (let i = 0; i < h; i += 16) fill(x, `rgba(110,72,34,${0.03 + r() * 0.06})`, 0, i, w, 4 + r() * 4);
    speckle(x, w, h, 0.12, r);
    for (let i = 0; i < 520; i++) { const px = r() * w, py = r() * h, s = 1.5 + r() ** 2 * 8, a = r() * 6; wrapped(x, w, h, px, py, s + 2, () => { x.fillStyle = 'rgba(80,48,20,.3)'; x.beginPath(); x.ellipse(1.5, 2, s, s * 0.6, a, 0, 7); x.fill(); x.fillStyle = ['#fff3de', '#f3c9b0', '#e6dccb', '#b7ab98'][i % 4]; x.beginPath(); x.ellipse(0, 0, s, s * 0.6, a, 0, 7); x.fill(); }); }
  }), rough: 0.82, bump: 0.8, tile: 15 },
  bridge: { map: () => painted(1024, 1024, planks(['#c4b295', '#b5a184', '#cfbfa4', '#a9967a'], 8, '#5e4c36', false), 15), rough: 0.84, bump: 0.7, tile: 15 },
  land: { map: () => painted(1024, 1024, (x, r, w, h) => {
    fill(x, '#ecd19b'); mottle(x, w, h, 5, 0.09, r);
    // Ripples the wind has left.
    for (let i = 0; i < 30; i++) { const y0 = (i / 30) * h; for (const [o, c] of [[0, 'rgba(176,130,70,.3)'], [7, 'rgba(255,246,214,.34)']] as const) { x.strokeStyle = c; x.lineWidth = 6; x.beginPath(); for (let k = 0; k <= 32; k++) x[k ? 'lineTo' : 'moveTo']((k / 32) * w, y0 + o + Math.sin((k / 32) * TAU * 2 + i * 0.5) * 9 + Math.sin((k / 32) * TAU * 5 + i) * 3); x.stroke(); } }
    speckle(x, w, h, 0.16, r);
  }), rough: 0.96, bump: 0.9, tile: 1, size: 34 },
  kerb: [0xdf5b45, 0xfdf6e6], kerbFinish: CLOTH, under: [0xa08a6a, WOOD],
  border: { gap: 2.7, lift: -0.1, build: [
    (t, r) => scallop(t, 2.2, r.pick(SHELLS), [0, 0.1, 0], [-1.25, 0, 0]),
    (t, r) => { t.ball(1.15, r.pick([0xb8b0a2, 0x9a978e, 0xd6cbb8]), { p: [0, 0.4, 0], s: [1.15, 0.66, 1], r: [0, r.in(0, 3), 0], f: SATIN }, 16).ball(0.6, 0x7f8387, { p: [1.1, 0.2, 0.5], s: [1.2, 0.7, 1], f: SATIN }, 12); },
    (t) => { t.turn([[0, 0], [1.25, 0], [1.05, 1.7], [1.12, 1.75], [1.1, 1.95], [0, 1.95]], SAND, { f: CRUMB }, 16).around(6, (a) => t.box(0.4, 0.36, 0.36, 0xeccf98, { p: [Math.sin(a) * 0.9, 2.1, Math.cos(a) * 0.9], r: [0, a, 0], f: CRUMB }, 0.06)); },
    (t, r) => scallop(t, 1.8, r.pick(SHELLS), [0, 0.1, 0], [-1.35, 0, 0.1]),
  ] },
  post: (t) => { t.cyl(0.24, 0.3, 2.3, 0xb39c7c, { p: [0, 0.9, 0], r: [0.03, 0, 0.04], f: WOOD }, 9).ring(0.3, 0.1, 0xf0e2c0, { p: [0, 1.5, 0], r: FLAT, f: CLOTH }, 10); }, rail: [0xf0e2c0, CLOTH, 1.5],
  pier: (t, h, wet) => {
    if (!wet) { const r = 4.6; t.turn([[0, 0], [r * 1.35, 0], [r * 1.16, h * 0.9], [r * 1.28, h * 0.94], [r * 1.28, h], [0, h]], SAND, { f: CRUMB, g: 2 }, 32); t.around(8, (a) => t.ball(0.6, 0x8a6636, { p: [Math.sin(a) * r * 1.25, h * 0.55, Math.cos(a) * r * 1.25], s: [1, 1.8, 0.5], r: [0, a, 0], f: MATTE }, 8)); return; }
    for (const s of [-1, 1]) t.cyl(0.62, 0.7, h, 0x8f7a5c, { p: [s * 4.4, h / 2, 0], f: WOOD }, 12).cyl(0.76, 0.76, 1.5, 0x5d6b2c, { p: [s * 4.4, Math.max(1, h - 4.4), 0], f: MATTE }, 12); t.box(10, 0.6, 0.6, 0x8f7a5c, { p: [0, h - 1.2, 0], f: WOOD }, 0.15);
  },
  ramp: [0xeccf98, 0xc79f63, CRUMB], slick: { color: 0x7a5a34, opacity: 0.5, rough: 0.06 },
  water: { y: -0.9, color: 0x35b9c4, deep: 0x0f6f8c, clear: 0.84, shape: 'sea' },
  beyond: (x, z, edge) => { const inland = Math.max(0, Math.hypot(x / 160, z / 132) - 1); return z < -92 ? edge - inland * 24 : edge + Math.min(1, (z + 92) / 60) * Math.min(26, inland * 30) * (0.75 + 0.35 * Math.sin(x * 0.03) * Math.cos(z * 0.036)); },
  place: [[BEACH.castle, 48, 44, 0.3], [BEACH.basket, -4, 50, 2.6], [BEACH.castle, -66, -22, 0.8], [BEACH.bucket, 88, 34, 0.4], [BEACH.spade, 66, 60, 1.2], [BEACH.cream, -26, 34, 0.6], [BEACH.shades, 26, -10, 2.7], [BEACH.ice, 100, -16, 0], [BEACH.melon, -92, 44, 0.8], [BEACH.towel, 14, 108, 0.1], [BEACH.flops, -96, -34, 0.4], [BEACH.ring, 30, -122, 0], [BEACH.boat, 98, -124, 1.1], [BEACH.buoy, -14, -112, 0], [BEACH.buoy, 62, -72, 0], [BEACH.boat, -78, -118, -0.8], [BEACH.hut, 74, 114, Math.PI], [BEACH.hut, 40, 116, Math.PI], [BEACH.hut, -74, 114, Math.PI], [BEACH.hut, -108, 112, Math.PI], [BEACH.pop, 144, 52, -1.2], [BEACH.disc, 60, -60, 0], [BEACH.bucket, -136, 40, 1], [BEACH.parasol, 108, 60, 0], [BEACH.parasol, -20, 66, 0]],
  scatter: [[BEACH.shells, 22], [BEACH.pebbles, 20], [BEACH.weed, 16], [BEACH.starfish, 12], [BEACH.parasol, 7], [BEACH.tower, 9], [BEACH.driftwood, 6], [BEACH.conch, 6]],
  obstacle: {
    beachball: (t) => { for (let i = 0; i < 6; i++) t.add(new THREE.SphereGeometry(3.2, 7, 24, (i / 6) * TAU, TAU / 6), [0xe2382f, 0xfdf6ee, 0xf7cd2e, 0xfdf6ee, 0x2f8fae, 0xfdf6ee][i], { r: FLAT, f: GLOSS }); for (const s of [-1, 1]) t.ball(0.8, 0xfdf6ee, { p: [0, 0, s * 3.1], s: [1, 1, 0.22], f: GLOSS }, 18); },
    crab, wave: (t) => BEACH.buoy.build(t),
  },
  grass: { many: 0.3, hue: 0.17 }, air: 'sand', flyer: 'gull', gate: [0x2f8fae, 0xfdf6e6],
};
