import * as THREE from 'three';
import type { RacerId } from '../sim/config';
import { CHINA, CHROME, CLOTH, CRUMB, FUR, GLOSS, LEATHER, MATTE, METAL, PAINT, SATIN, STONE, Toy, toyMesh, vinyl, WOOD } from './Toy';

type V3 = [number, number, number];
const X: V3 = [0, 0, Math.PI / 2];

interface Built { body: Toy; head: Toy; neck: V3; wheel: Toy; r: number;
  /** Half the width between wheels, and how far forward and back they sit. */
  track: [number, number]; axles: [number, number]; pipes: V3[] }

const mirror = (f: (side: 1 | -1) => void): void => { f(1); f(-1); };
/** Looks forward along z, set in the head at `p`. */
function eyes(t: Toy, [x, y, z]: V3, r: number, white = true, iris = 0x1b1512): void {
  mirror((s) => {
    if (white) t.ball(r, 0xfffdf4, { p: [x * s, y, z], f: GLOSS }, 14).ball(r * 0.62, iris, { p: [x * s * 0.94, y + r * 0.04, z + r * 0.52], f: GLOSS }, 12);
    else t.ball(r, iris, { p: [x * s, y, z], f: GLOSS }, 14);
    t.ball(r * 0.24, 0xffffff, { p: [x * s * 0.94 + r * 0.24, y + r * 0.42, z + r * (white ? 0.98 : 0.8)], f: GLOSS }, 8);
  });
}
const arms = (t: Toy, color: number, y: number, z: number, w = 0.34, f = FUR): void => mirror((s) => { t.pill(0.085, 0.36, color, { p: [w * s, y, z], r: [1.15, 0, 0.35 * s], f }); t.ball(0.1, color, { p: [w * s * 0.72, y + 0.09, z + 0.24], f }, 10); });
const wheelRing = (t: Toy, y: number, z: number, color = 0x2a211c): void => { t.ring(0.2, 0.035, color, { p: [0, y, z], r: [-0.55, 0, 0], f: SATIN }, 18).cyl(0.03, 0.03, 0.4, color, { p: [0, y - 0.13, z + 0.17], r: [0.95, 0, 0] }, 8); };

const button = (r: number, w: number, color: number, thread: number): Toy => {
  const t = new Toy();
  t.turn([[0, -w * 0.32], [r * 0.7, -w * 0.32], [r * 0.78, -w / 2], [r * 0.94, -w / 2], [r, -w * 0.25], [r, w * 0.25], [r * 0.94, w / 2], [r * 0.78, w / 2], [r * 0.7, w * 0.32], [0, w * 0.32]], color, { r: X, f: GLOSS }, 26);
  mirror((s) => { t.around(4, (a) => t.cyl(0.055, 0.055, 0.02, 0x1d1210, { p: [s * w * 0.33, Math.sin(a) * r * 0.27, Math.cos(a) * r * 0.27], r: X }, 8), Math.PI / 4); t.box(0.035, r * 0.6, 0.06, thread, { p: [s * w * 0.36, 0, 0], r: [Math.PI / 4, 0, 0], f: CLOTH }).box(0.035, r * 0.6, 0.06, thread, { p: [s * w * 0.36, 0, 0], r: [-Math.PI / 4, 0, 0], f: CLOTH }); });
  return t;
};
/** A bottle top: crimped tin with a coloured face. */
const cap = (r: number, w: number, color: number): Toy => {
  const t = new Toy(), n = 42;
  t.plate(Array.from({ length: n }, (_, i): [number, number] => { const a = (i / n) * Math.PI * 2, k = i % 2 ? r : r * 0.91; return [Math.cos(a) * k, Math.sin(a) * k]; }), w * 0.8, 0xc9ccd0, { r: [0, Math.PI / 2, 0], f: METAL }, 0.03);
  mirror((s) => t.puck(r * 0.76, 0.05, color, { p: [s * w * 0.46, 0, 0], r: X, f: GLOSS }).puck(r * 0.26, 0.06, 0xfff6df, { p: [s * w * 0.48, 0, 0], r: X, f: GLOSS }).box(0.03, r * 1.1, 0.07, 0xfff6df, { p: [s * w * 0.475, 0, 0], f: GLOSS }));
  return t;
};

const BUILD: Record<RacerId, () => Built> = {
  pim() {
    const body = new Toy(), head = new Toy(), card = 0xd8432f;
    // The drawer slides out in front, the sleeve is the cockpit's back.
    body.box(1.42, 0.12, 2.7, 0xe6cfa2, { p: [0, 0.42, 0.05], f: MATTE }, 0.02);
    mirror((s) => body.box(0.07, 0.42, 2.7, 0xe6cfa2, { p: [s * 0.68, 0.64, 0.05], f: MATTE }, 0.02).box(0.075, 0.44, 1.12, card, { p: [s * 0.755, 0.66, -0.72], f: SATIN }, 0.02).box(0.02, 0.24, 0.94, 0x3a2620, { p: [s * 0.8, 0.66, -0.72], f: STONE }, 0.01));
    body.box(1.42, 0.42, 0.07, 0xe6cfa2, { p: [0, 0.64, 1.38], f: MATTE }, 0.02).box(1.58, 0.07, 1.12, card, { p: [0, 0.9, -0.72], f: SATIN }, 0.02).box(1.58, 0.07, 1.12, card, { p: [0, 0.38, -0.72], f: SATIN }, 0.02);
    body.box(1.1, 0.02, 0.8, 0xffe9b0, { p: [0, 0.94, -0.72], f: MATTE }, 0.005).puck(0.27, 0.03, 0xd8432f, { p: [0, 0.955, -0.72], f: MATTE }).box(0.12, 0.02, 0.6, 0x2c4d78, { p: [0.42, 0.955, -0.72], f: MATTE }, 0.005).box(0.12, 0.02, 0.6, 0x2c4d78, { p: [-0.42, 0.955, -0.72], f: MATTE }, 0.005);
    // Matches: two as a bonnet stripe, four as exhausts.
    for (const x of [-0.42, -0.2, 0.24, 0.45]) body.box(0.1, 0.1, 1.1, 0xf0d9a8, { p: [x, 0.55, 0.92], r: [0, x * 0.12, 0], f: WOOD }, 0.02).ball(0.095, 0xa82a22, { p: [x * 1.08, 0.56, 1.46], s: [1, 1, 1.35], f: STONE }, 10);
    mirror((s) => { for (const k of [0, 1]) body.box(0.09, 0.09, 0.8, 0xf0d9a8, { p: [s * (0.3 + k * 0.2), 0.62 + k * 0.05, -1.48], r: [0.16, 0, 0], f: WOOD }, 0.02).ball(0.09, 0x3b2a26, { p: [s * (0.3 + k * 0.2), 0.68 + k * 0.05, -1.92], s: [1, 1, 1.3], f: STONE }, 10); });
    body.pill(0.3, 0.3, 0x9a8272, { p: [0, 0.98, 0.08], f: FUR }); arms(body, 0x9a8272, 1.02, 0.34); wheelRing(body, 1.0, 0.62);
    body.ring(0.25, 0.09, 0x2c6ea6, { p: [0, 1.26, 0.08], r: [Math.PI / 2, 0, 0], f: CLOTH }).box(0.16, 0.06, 0.62, 0x2c6ea6, { p: [0.18, 1.2, -0.44], r: [0.2, 0.25, 0], f: CLOTH }, 0.03);
    head.ball(0.4, 0xa48b7a, { p: [0, 0.3, 0], s: [1, 0.95, 1], f: FUR }, 20).ball(0.24, 0xb9a392, { p: [0, 0.2, 0.32], s: [0.9, 0.75, 1.2], f: FUR }, 14).ball(0.075, 0xe58a8a, { p: [0, 0.24, 0.62], f: GLOSS }, 10);
    mirror((s) => { head.ball(0.3, 0xa48b7a, { p: [s * 0.36, 0.68, -0.06], s: [1, 1.05, 0.32], r: [0, s * 0.25, 0], f: FUR }, 16).ball(0.22, 0xe9aaa2, { p: [s * 0.355, 0.67, 0.01], s: [1, 1.05, 0.3], r: [0, s * 0.25, 0], f: MATTE }, 14); for (const k of [-1, 0, 1]) head.cyl(0.008, 0.012, 0.36, 0xf4ece2, { p: [s * 0.3, 0.2 + k * 0.05, 0.46], r: [0, 0, s * (1.5 + k * 0.16)] }, 5); });
    eyes(head, [0.16, 0.38, 0.32], 0.1, false);
    return { body, head, neck: [0, 1.28, 0.1], wheel: button(0.44, 0.26, 0x35608f, 0xf3e2b8), r: 0.44, track: [0.92, 0.94], axles: [0.86, -0.86], pipes: [[-0.4, 0.68, -1.95], [0.4, 0.68, -1.95]] };
  },
  dot() {
    const body = new Toy(), head = new Toy(), blue = 0x3f9fc6;
    body.turn([[0, 0.28], [0.9, 0.28], [1.16, 0.4], [1.24, 0.5], [1.2, 0.53], [0.9, 0.42], [0, 0.42]], 0xf8f4ea, { s: [0.82, 1, 1.1], f: CHINA }, 36);
    body.turn([[0, 0.4], [0.46, 0.4], [0.5, 0.48], [0.76, 0.74], [0.9, 1.08], [0.94, 1.3], [0.9, 1.32], [0.84, 1.08], [0.7, 0.78], [0.4, 0.6], [0, 0.6]], 0xf8f4ea, { f: CHINA }, 36);
    body.turn([[0.825, 0.86], [0.905, 1.06], [0.918, 1.06], [0.84, 0.86]], blue, { f: CHINA }, 36).ring(0.92, 0.028, 0xe0b04a, { p: [0, 1.31, 0], r: [Math.PI / 2, 0, 0], f: METAL }, 40);
    body.around(9, (a) => body.ball(0.085, 0xe2554a, { p: [Math.sin(a) * 0.8, 0.79, Math.cos(a) * 0.8], s: [1, 1, 0.4], r: [0, a, 0], f: CHINA }, 10));
    body.add(new THREE.TorusGeometry(0.3, 0.075, 10, 20, Math.PI * 1.25), 0xf8f4ea, { p: [0, 0.94, -1.05], r: [0, Math.PI / 2, 0.4], f: CHINA });
    // A teaspoon under the saucer does for a front wing.
    body.ball(0.42, 0xd9dcdf, { p: [0, 0.4, 1.5], s: [1.25, 0.16, 0.75], f: METAL }, 20).box(0.14, 0.05, 0.9, 0xd9dcdf, { p: [0, 0.36, 0.95], f: METAL });
    mirror((s) => body.cyl(0.07, 0.09, 0.5, 0xd9dcdf, { p: [s * 0.5, 0.55, -1.2], r: [-1.2, 0, 0], f: METAL }, 12));
    body.ball(0.55, 0x2a1d1b, { p: [0, 1.12, 0], s: [1, 0.5, 1], f: MATTE }, 18); arms(body, 0x2a1d1b, 1.3, 0.38, 0.36, SATIN); wheelRing(body, 1.33, 0.62);
    head.ball(0.46, 0xd4352b, { p: [0, 0.28, -0.24], s: [1.1, 1, 0.95], f: GLOSS }, 24).ring(0.452, 0.016, 0x2a1d1b, { p: [0, 0.28, -0.24], r: [0, Math.PI / 2, 0], f: GLOSS }, 36);
    mirror((s) => { for (const [x, y, z, r] of [[0.28, 0.56, -0.3, 0.1], [0.4, 0.24, -0.42, 0.11], [0.2, 0.36, -0.66, 0.1]]) head.ball(r, 0x2a1d1b, { p: [s * x, y, z], f: GLOSS }, 10); head.cyl(0.02, 0.028, 0.36, 0x2a1d1b, { p: [s * 0.16, 0.74, 0.16], r: [0.3, 0, -s * 0.35] }, 6).ball(0.065, 0xf3d27a, { p: [s * 0.23, 0.92, 0.22], f: GLOSS }, 10); });
    head.ball(0.33, 0x2a1d1b, { p: [0, 0.32, 0.18], f: SATIN }, 18).ball(0.05, 0xd98a7f, { p: [0, 0.2, 0.5], f: GLOSS }, 8);
    eyes(head, [0.14, 0.38, 0.4], 0.115);
    return { body, head, neck: [0, 1.36, 0.02], wheel: (() => { const w = new Toy(); w.turn([[0.12, -0.13], [0.36, -0.13], [0.42, -0.06], [0.42, 0.06], [0.36, 0.13], [0.12, 0.13]], 0xd99a4e, { r: X, f: CRUMB }, 24).cyl(0.14, 0.14, 0.2, 0xf3dfb4, { r: X, f: CRUMB }); mirror((s) => w.around(8, (a) => w.ball(0.03, 0x9a5f28, { p: [s * 0.13, Math.sin(a) * 0.27, Math.cos(a) * 0.27] }, 6))); return w; })(), r: 0.42, track: [0.84, 0.9], axles: [0.9, -0.82], pipes: [[-0.5, 0.64, -1.45], [0.5, 0.64, -1.45]] };
  },
  olive() {
    const body = new Toy(), head = new Toy(), green = 0x67a83c;
    const oval = (k: number): [number, number][] => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.7 * 0.74 * k, Math.sign(s) * Math.abs(s) ** 0.8 * 1.36 * k]; });
    const dish = 0xf2f0e6;
    body.plate(oval(1), 0.16, dish, { p: [0, 0.4, 0], r: [Math.PI / 2, 0, 0], f: CHINA }, 0.05).plate(oval(1.09), 0.07, 0x9fd0c4, { p: [0, 0.54, 0], r: [Math.PI / 2, 0, 0], f: CHINA }, 0.05);
    for (const z of [-0.95, -0.72, 0.4, 0.62, 0.84, 1.06]) body.box(1.0, 0.09, 0.09, 0x9fd0c4, { p: [0, 0.62, z], f: CHINA }, 0.04);
    // A bar of soap for a bonnet, worn soft at the front, with froth sliding off it.
    body.box(0.98, 0.4, 0.96, 0xf6b9c4, { p: [0, 0.84, 0.72], f: GLOSS }, 0.19).box(0.52, 0.03, 0.42, 0xe89bab, { p: [0, 1.04, 0.72], f: GLOSS }, 0.01);
    for (const [x, y, z, r] of [[0.4, 0.98, 0.3, 0.13], [0.5, 0.84, 0.44, 0.1], [0.28, 1.05, 0.38, 0.09], [-0.44, 0.96, 1.06, 0.11], [-0.5, 0.82, 0.94, 0.09]]) body.ball(r, 0xffffff, { p: [x, y, z], f: GLOSS }, 10);
    // A nail brush as a rear wing.
    mirror((s) => body.cyl(0.05, 0.06, 0.52, 0xd9dcdf, { p: [s * 0.42, 0.84, -1.18], f: METAL }, 10));
    body.box(1.42, 0.13, 0.42, 0xc98d4c, { p: [0, 1.14, -1.2], r: [-0.12, 0, 0], f: WOOD }, 0.06);
    for (let i = 0; i < 9; i++) for (const z of [-1.32, -1.2, -1.08]) body.cyl(0.045, 0.045, 0.17, 0xf7efd8, { p: [-0.6 + i * 0.15, 1.0, z], f: MATTE }, 6);
    body.ball(0.42, green, { p: [0, 0.86, -0.32], s: [1, 1, 0.9], f: GLOSS }, 18).ball(0.33, 0xdfe6a4, { p: [0, 0.86, -0.12], s: [1, 1, 0.7], f: GLOSS }, 14); arms(body, green, 1.02, 0.02, 0.38, GLOSS); wheelRing(body, 1.06, 0.26);
    head.ball(0.46, green, { p: [0, 0.22, 0], s: [1.12, 0.78, 1], f: GLOSS }, 22).ball(0.42, 0xdfe6a4, { p: [0, 0.12, 0.06], s: [1.08, 0.6, 1.02], f: GLOSS }, 18).add(new THREE.TorusGeometry(0.34, 0.02, 6, 18, Math.PI * 0.8), 0x3d5c1c, { p: [0, 0.3, 0.32], r: [Math.PI / 2 + 1.1, 0, Math.PI * 1.1 - Math.PI] });
    mirror((s) => { head.ball(0.2, green, { p: [s * 0.27, 0.54, 0.12], f: GLOSS }, 14).ball(0.155, 0xfffbe6, { p: [s * 0.28, 0.57, 0.2], f: GLOSS }, 14).ball(0.09, 0x1b1512, { p: [s * 0.28, 0.58, 0.3], s: [1.2, 0.8, 0.7], f: GLOSS }, 12).ball(0.028, 0xffffff, { p: [s * 0.28 + 0.03, 0.62, 0.37], f: GLOSS }, 6).ball(0.09, 0xf0a07a, { p: [s * 0.38, 0.22, 0.28], s: [1, 0.7, 0.4], f: MATTE }, 10); });
    return { body, head, neck: [0, 1.16, -0.26], wheel: (() => { const w = new Toy(); w.turn([[0, -0.09], [0.24, -0.13], [0.38, -0.13], [0.42, -0.07], [0.42, 0.07], [0.38, 0.13], [0.24, 0.13], [0, 0.09]], 0x2f3133, { r: X, f: MATTE }, 24); mirror((s) => w.puck(0.19, 0.05, 0xd9dcdf, { p: [s * 0.13, 0, 0], r: X, f: METAL }).box(0.04, 0.3, 0.06, 0xd9dcdf, { p: [s * 0.15, 0, 0], f: METAL })); return w; })(), r: 0.42, track: [0.88, 0.92], axles: [0.88, -0.86], pipes: [[-0.36, 0.6, -1.45], [0.36, 0.6, -1.45]] };
  },
  bramble() {
    const body = new Toy(), head = new Toy(), tin = 0xc8cbc9, gold = 0xe2a51f;
    body.box(1.5, 0.56, 2.7, tin, { p: [0, 0.66, 0.05], f: METAL }, 0.27).box(1.56, 0.3, 2.3, gold, { p: [0, 0.66, 0.05], f: SATIN }, 0.14).ring(0.68, 0.04, tin, { p: [0, 0.94, 0.74], r: [Math.PI / 2, 0, 0], s: [1, 0.86, 1], f: CHROME }, 28);
    mirror((s) => { body.box(0.02, 0.16, 1.3, 0x1f4f7c, { p: [s * 0.785, 0.68, 0.25], f: SATIN }, 0.01); for (const k of [0, 1, 2]) body.ball(0.12, 0xfdf1cf, { p: [s * 0.79, 0.68, 0.72 - k * 0.42], s: [0.14, 0.5, 1.25], f: SATIN }, 10); });
    // The lid, wound back on its key, stands up behind like a wing.
    body.cyl(0.24, 0.24, 1.42, tin, { p: [0, 1.12, -1.16], r: X, f: METAL }, 20).cyl(0.17, 0.17, 1.46, 0x8d9290, { p: [0, 1.12, -1.16], r: X, f: METAL }, 16).box(1.34, 0.045, 0.6, tin, { p: [0, 1.0, -0.86], r: [-0.42, 0, 0], f: METAL }, 0.02).cyl(0.045, 0.045, 0.52, 0x8d9290, { p: [0.95, 1.12, -1.16], r: X, f: METAL }, 8).ring(0.17, 0.045, 0x8d9290, { p: [1.24, 1.12, -1.16], r: [0, 0, 0], f: METAL }, 16);
    body.box(1.1, 0.03, 1.0, 0x9a6a24, { p: [0, 0.945, 0.72], f: GLOSS }, 0.01);
    for (const x of [-0.3, 0.02, 0.33]) body.ball(0.16, 0x9fb2bd, { p: [x, 0.98, 0.72], s: [0.9, 0.5, 2.9], f: METAL }, 14).cone(0.12, 0.2, 0x7e95a3, { p: [x, 0.98, 0.22], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.4], f: METAL }, 6);
    body.ball(0.42, 0xc79a6a, { p: [0, 1.06, -0.32], f: FUR }, 16); arms(body, 0xc79a6a, 1.16, 0.02, 0.38); wheelRing(body, 1.18, 0.26);
    head.ball(0.42, 0xd2a878, { p: [0, 0.28, 0.06], s: [1, 0.92, 1], f: FUR }, 20).ball(0.22, 0xddb88c, { p: [0, 0.18, 0.4], s: [0.86, 0.76, 1.35], f: FUR }, 14).ball(0.085, 0x241815, { p: [0, 0.24, 0.72], f: GLOSS }, 10);
    let k = 0;
    for (let ring = 0; ring < 6; ring++) for (let j = 0; j < 9 + ring * 2; j++) {
      const up = 1.42 - ring * 0.32, a = Math.PI + ((j + (ring % 2) / 2) / (9 + ring * 2) - 0.5) * (Math.PI * (1.02 + ring * 0.05)), n = new THREE.Vector3(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up));
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(n.x, n.y * 0.8, n.z - 0.5).normalize()));
      head.cone(0.075, 0.42, k++ % 3 ? 0x5b3b28 : 0x81583a, { p: [n.x * 0.46, 0.3 + n.y * 0.42, n.z * 0.44 - 0.04], r: [e.x, e.y, e.z], f: SATIN }, 5);
    }
    mirror((s) => head.ball(0.12, 0xc79a6a, { p: [s * 0.35, 0.5, 0.16], s: [1, 1, 0.5], f: FUR }, 10));
    eyes(head, [0.16, 0.36, 0.39], 0.085, false);
    return { body, head, neck: [0, 1.32, -0.24], wheel: cap(0.46, 0.3, 0x2f6fb0), r: 0.46, track: [0.94, 0.98], axles: [0.92, -0.84], pipes: [[-0.42, 0.55, -1.4], [0.42, 0.55, -1.4]] };
  },
  juno() {
    const body = new Toy(), head = new Toy(), violet = 0x8b5fbf, wood = 0xe2b679;
    // A reel on its side: the thread is the body, the wooden ends are its nose and tail.
    body.cyl(0.46, 0.46, 2.0, violet, { p: [0, 0.78, 0.1], r: [Math.PI / 2, 0, 0], f: CLOTH }, 26);
    for (let i = 0; i < 17; i++) body.ring(0.46, 0.05, i % 2 ? 0x9a6fcd : violet, { p: [0, 0.78, -0.72 + i * 0.1], f: CLOTH }, 26);
    for (const [z, r] of [[1.12, 0.66], [-0.98, 0.7]]) body.turn([[0, -0.1], [r * 0.7, -0.1], [r, 0], [r, 0.09], [r * 0.95, 0.13], [0, 0.13]], wood, { p: [0, 0.78, z], r: [z > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 0], f: WOOD }, 30).puck(0.3, 0.04, 0xf5e4bd, { p: [0, 0.78, z + Math.sign(z) * 0.14], r: [Math.PI / 2, 0, 0], f: MATTE }).puck(0.1, 0.06, 0x3a2620, { p: [0, 0.78, z + Math.sign(z) * 0.14], r: [Math.PI / 2, 0, 0], f: MATTE });
    // A needle runs right through it, thread still in the eye.
    body.cyl(0.02, 0.055, 1.0, 0xe4e7ea, { p: [0, 0.78, 1.78], r: [Math.PI / 2, 0, 0], f: METAL }, 10).cyl(0.05, 0.05, 0.6, 0xe4e7ea, { p: [0, 0.78, -1.4], r: [Math.PI / 2, 0, 0], f: METAL }, 10).ring(0.1, 0.035, 0xe4e7ea, { p: [0, 0.78, -1.76], r: [0, Math.PI / 2, 0], s: [1.5, 0.8, 1], f: METAL }, 14);
    mirror((s) => { body.cyl(0.05, 0.05, 1.0, wood, { p: [s * 0.55, 0.52, 0.86], r: X, f: WOOD }, 10).cyl(0.05, 0.05, 1.0, wood, { p: [s * 0.55, 0.52, -0.78], r: X, f: WOOD }, 10); });
    body.box(0.8, 0.1, 0.9, 0x6c479a, { p: [0, 1.24, -0.12], f: CLOTH }, 0.05);
    body.ball(0.34, 0xf4c23c, { p: [0, 1.36, -0.14], s: [1, 1, 1.1], f: FUR }, 16).ring(0.32, 0.075, 0x3a2620, { p: [0, 1.36, -0.24], f: FUR }, 18); arms(body, 0x3a2620, 1.48, 0.12, 0.32); wheelRing(body, 1.46, 0.4);
    head.ball(0.38, 0xf4c23c, { p: [0, 0.26, 0], f: FUR }, 20).ball(0.3, 0xffe9a8, { p: [0, 0.22, 0.14], s: [1, 0.9, 0.9], f: FUR }, 16);
    mirror((s) => { head.ball(0.13, 0x1b1512, { p: [s * 0.2, 0.32, 0.31], s: [0.85, 1.2, 0.6], f: GLOSS }, 14).ball(0.035, 0xffffff, { p: [s * 0.2 + 0.03, 0.4, 0.38], f: GLOSS }, 6).cyl(0.018, 0.024, 0.34, 0x3a2620, { p: [s * 0.14, 0.72, 0.06], r: [0.25, 0, -s * 0.4] }, 6).ball(0.06, 0x3a2620, { p: [s * 0.21, 0.88, 0.1], f: FUR }, 8);
      head.ball(0.4, 0xeaf6ff, { p: [s * 0.44, 0.02, -0.5], s: [1.15, 0.06, 0.62], r: [0.35, s * 0.5, s * 0.5], f: GLOSS }, 16).ball(0.28, 0xeaf6ff, { p: [s * 0.36, -0.12, -0.62], s: [1.1, 0.06, 0.6], r: [0.3, s * 0.9, s * 0.3], f: GLOSS }, 14); });
    return { body, head, neck: [0, 1.62, -0.06], wheel: button(0.46, 0.22, 0xf2c14b, 0x8b5fbf), r: 0.46, track: [1.0, 1.02], axles: [0.86, -0.78], pipes: [[-0.3, 0.6, -1.15], [0.3, 0.6, -1.15]] };
  },
  tuck() {
    const body = new Toy(), head = new Toy();
    const block = (w: number, h: number, d: number, color: number, p: V3, r: V3 = [0, 0, 0]): void => { body.box(w, h, d, color, { p, r, f: PAINT }, 0.07); };
    block(1.36, 0.34, 2.6, 0xe3b26c, [0, 0.52, 0]);
    block(1.0, 0.5, 0.62, 0xd9483b, [0, 0.92, 0.94]); block(0.5, 0.32, 0.5, 0xf0c23e, [0, 1.32, 0.92]);
    block(0.42, 0.5, 0.92, 0x2b7f77, [0.5, 0.92, -0.72]); block(0.42, 0.5, 0.92, 0x2b7f77, [-0.5, 0.92, -0.72]); block(1.42, 0.16, 0.44, 0xf0c23e, [0, 1.44, -1.06], [-0.1, 0, 0]);
    mirror((s) => { block(0.14, 0.34, 0.2, 0xd9483b, [s * 0.5, 1.26, -1.04]); body.puck(0.15, 0.06, 0xfdf3d6, { p: [s * 0.3, 0.94, 1.27], r: [Math.PI / 2, 0, 0], f: PAINT }); });
    // Painted letters, as on nursery blocks.
    body.box(0.07, 0.3, 0.02, 0xfdf3d6, { p: [0.03, 1.32, 1.18], f: PAINT }, 0.01).box(0.26, 0.07, 0.02, 0xfdf3d6, { p: [0.0, 1.43, 1.18], f: PAINT }, 0.01);
    body.ball(0.42, 0x1f3f3c, { p: [0, 0.98, -0.2], f: SATIN }, 16); arms(body, 0x1f3f3c, 1.16, 0.14, 0.4, SATIN); wheelRing(body, 1.18, 0.38);
    head.ball(0.5, 0x1f8f82, { p: [0, 0.3, -0.26], s: [1.05, 0.9, 1], f: [0.22, 0.65, 0, 0] }, 24).ring(0.475, 0.016, 0x0f3330, { p: [0, 0.3, -0.26], r: [0, Math.PI / 2, 0], f: GLOSS }, 36).ball(0.36, 0x255853, { p: [0, 0.3, 0.16], f: [0.25, 0.5, 0, 0] }, 18);
    head.add(new THREE.TorusGeometry(0.3, 0.07, 8, 14, Math.PI * 0.62), 0x1c2b2a, { p: [0, 0.46, 0.32], r: [0, Math.PI / 2, 0.2], f: GLOSS }).cone(0.09, 0.22, 0x1c2b2a, { p: [0, 0.78, 0.68], r: [0.9, 0, 0], f: GLOSS }, 8);
    mirror((s) => head.cyl(0.018, 0.022, 0.3, 0x1c2b2a, { p: [s * 0.26, 0.6, 0.3], r: [0.6, 0, -s * 0.7] }, 6).ball(0.05, 0xf0c23e, { p: [s * 0.36, 0.72, 0.39], f: GLOSS }, 8));
    eyes(head, [0.16, 0.34, 0.42], 0.12);
    return { body, head, neck: [0, 1.28, -0.12], wheel: (() => { const w = new Toy(); w.puck(0.46, 0.32, 0xe3b26c, { r: X, f: WOOD }, 28).puck(0.36, 0.34, 0xd9483b, { r: X, f: PAINT }, 26).puck(0.12, 0.4, 0xf0c23e, { r: X, f: PAINT }, 14); mirror((s) => w.around(4, (a) => w.puck(0.06, 0.02, 0xfdf3d6, { p: [s * 0.175, Math.sin(a) * 0.23, Math.cos(a) * 0.23], r: X, f: PAINT }, 8))); return w; })(), r: 0.46, track: [0.9, 0.92], axles: [0.86, -0.82], pipes: [[-0.5, 0.86, -1.24], [0.5, 0.86, -1.24]] };
  },
  moss() {
    const body = new Toy(), head = new Toy(), nut = 0xb98350;
    // Half a walnut, wrinkled by bending a dome.
    const shell = new THREE.SphereGeometry(1, 44, 22, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), pos = shell.attributes.position, shade = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)], a = Math.atan2(x, z), k = Math.sin(a * 9 + Math.sin(y * 7 + a * 2) * 1.6) * Math.sin(y * 11 + a * 3) * 0.05 * (y < -0.04 ? 1 : 0) + (Math.abs(x) < 0.09 && y < -0.05 ? 0.05 : 0);
      pos.setXYZ(i, x * (1 + k), y * (1 + k), z * (1 + k)); shade[i] = 0.92 + k * 5;
    }
    shell.computeVertexNormals(); shell.setAttribute('shade', new THREE.BufferAttribute(shade, 1));
    body.add(shell, nut, { p: [0, 1.0, 0.04], s: [0.82, 0.76, 1.42], f: WOOD }).ring(0.99, 0.045, 0xe2bd8a, { p: [0, 1.0, 0.04], r: [Math.PI / 2, 0, 0], s: [0.81, 1.41, 1], f: WOOD }, 40).ball(0.9, 0x6d4526, { p: [0, 0.98, 0.04], s: [0.86, 0.1, 1.5], f: WOOD }, 24);
    body.cyl(0.07, 0.07, 1.6, 0x7a5230, { p: [0, 0.46, 0.84], r: X, f: WOOD }, 10).cyl(0.07, 0.07, 1.6, 0x7a5230, { p: [0, 0.46, -0.78], r: X, f: WOOD }, 10);
    // A leaf for a windscreen and a twig to hold a little flag.
    body.ball(0.5, 0x7fb04a, { p: [0, 1.2, 0.86], s: [0.95, 0.07, 0.8], r: [-0.95, 0, 0], f: SATIN }, 16).cyl(0.02, 0.03, 0.95, 0x7a5230, { p: [0.5, 1.44, -0.86], r: [-0.12, 0, 0], f: WOOD }, 6).plate([[0, 0], [0.5, 0.15], [0, 0.32]], 0.02, 0xd8432f, { p: [0.5, 1.56, -0.92], r: [0, Math.PI / 2 + 0.2, 0], f: CLOTH }, 0.01);
    body.ball(0.4, 0xd9b98a, { p: [0, 1.12, 0.24], s: [0.85, 0.8, 1.1], f: GLOSS }, 16);
    // The snail's own shell is a spiral of shrinking beads.
    for (let i = 0; i < 40; i++) { const k = i / 40, a = k * Math.PI * 4.6, r = 0.52 * (1 - k * 0.86); body.ball(0.05 + 0.25 * (1 - k), i % 8 < 4 ? 0xc46a3a : 0xdb8b52, { p: [(k - 0.2) * 0.26, 1.62 + Math.sin(a) * r * 0.8, -0.42 - Math.cos(a) * r * 0.8], s: [0.95, 1, 1], f: GLOSS }, 12); }
    wheelRing(body, 1.28, 0.6); arms(body, 0xd9b98a, 1.24, 0.38, 0.3, GLOSS);
    head.ball(0.31, 0xe3c79a, { p: [0, 0.18, 0.1], s: [1, 0.98, 1.1], f: GLOSS }, 18);
    mirror((s) => head.cyl(0.055, 0.075, 0.5, 0xe3c79a, { p: [s * 0.18, 0.54, 0.12], r: [0.12, 0, -s * 0.24], f: GLOSS }, 10).ball(0.145, 0xfffdf4, { p: [s * 0.245, 0.82, 0.16], f: GLOSS }, 14).ball(0.085, 0x1b1512, { p: [s * 0.24, 0.83, 0.26], f: GLOSS }, 10).ball(0.03, 0xffffff, { p: [s * 0.24 + 0.03, 0.87, 0.33], f: GLOSS }, 6).ball(0.05, 0xe3c79a, { p: [s * 0.14, 0.06, 0.42], f: GLOSS }, 8));
    head.add(new THREE.TorusGeometry(0.12, 0.018, 6, 12, Math.PI), 0x8a5a3a, { p: [0, 0.17, 0.42], r: [0.2, 0, Math.PI] });
    return { body, head, neck: [0, 1.34, 0.34], wheel: (() => { const w = new Toy(); w.turn([[0, -0.1], [0.38, -0.1], [0.42, -0.06], [0.42, 0.06], [0.38, 0.1], [0, 0.1]], 0xc07a3e, { r: X, f: METAL }, 28); mirror((s) => w.ring(0.33, 0.022, 0xd9935a, { p: [s * 0.1, 0, 0], r: [0, Math.PI / 2, 0], f: METAL }, 24).box(0.03, 0.34, 0.09, 0xd9935a, { p: [s * 0.1, 0, 0], f: METAL }, 0.01)); return w; })(), r: 0.42, track: [0.9, 0.92], axles: [0.84, -0.78], pipes: [[-0.26, 0.62, -1.36], [0.26, 0.62, -1.36]] };
  },
  fig() {
    const body = new Toy(), head = new Toy(), hide = 0x7a4a2c, dark = 0x4d2d1b;
    body.box(1.3, 0.2, 2.86, 0x2f2320, { p: [0, 0.42, 0.06], f: MATTE }, 0.09).box(1.34, 0.08, 2.9, 0xd9b27a, { p: [0, 0.54, 0.06], f: LEATHER }, 0.04).box(1.2, 0.26, 0.66, 0x2f2320, { p: [0, 0.36, -1.02], f: MATTE }, 0.05);
    // Toe, laced front and shaft.
    body.ball(0.72, hide, { p: [0, 0.66, 0.86], s: [0.86, 0.78, 0.92], f: LEATHER }, 26).ball(0.63, dark, { p: [0, 0.66, 1.02], s: [0.92, 0.74, 0.86], f: LEATHER }, 22).box(1.16, 0.66, 1.5, hide, { p: [0, 0.88, -0.32], f: LEATHER }, 0.26);
    body.turn([[0.5, 0], [0.56, 0.3], [0.6, 0.62], [0.66, 0.68], [0.6, 0.74], [0.52, 0.66], [0.46, 0.3], [0.4, 0]], hide, { p: [0, 0.96, -0.74], s: [1, 0.8, 1.08], f: LEATHER }, 26).ring(0.62, 0.05, 0xd9b27a, { p: [0, 1.5, -0.74], r: [Math.PI / 2, 0, 0], s: [1, 1.08, 1], f: LEATHER }, 26);
    body.box(0.5, 0.08, 0.86, 0x9a6440, { p: [0, 1.16, 0.32], r: [0.42, 0, 0], f: LEATHER }, 0.04);
    for (let i = 0; i < 4; i++) { const z = 0.0 + i * 0.2, y = 1.32 - i * 0.092; mirror((s) => body.box(0.62, 0.05, 0.06, 0xf2e3c0, { p: [0, y, z], r: [0.4, s * 0.3, 0], f: CLOTH }, 0.02).puck(0.05, 0.03, 0xd9a94e, { p: [s * 0.31, y - 0.02, z], r: [0.4, 0, 0], f: METAL }, 10)); }
    mirror((s) => body.add(new THREE.TorusGeometry(0.17, 0.035, 6, 14), 0xf2e3c0, { p: [s * 0.2, 1.42, -0.06], r: [0.9, s * 0.5, 0], s: [1.2, 0.8, 1], f: CLOTH }));
    body.box(0.16, 0.42, 0.05, 0xd9b27a, { p: [0, 1.66, -1.42], f: CLOTH }, 0.02);
    body.ball(0.4, 0x3d3b46, { p: [0, 1.36, -0.7], f: FUR }, 16); arms(body, 0x3d3b46, 1.56, -0.36, 0.38); wheelRing(body, 1.52, -0.08);
    head.ball(0.44, 0x474553, { p: [0, 0.26, 0], s: [1, 0.96, 1], f: FUR }, 20).ball(0.24, 0x55525f, { p: [0, 0.16, 0.36], s: [0.9, 0.75, 1.3], f: FUR }, 14).ball(0.11, 0xf09a9a, { p: [0, 0.2, 0.7], s: [1.15, 0.9, 0.9], f: GLOSS }, 12);
    mirror((s) => { head.ring(0.16, 0.03, 0xd9a94e, { p: [s * 0.18, 0.38, 0.42], f: METAL }, 18).ball(0.15, 0xcfe6ee, { p: [s * 0.18, 0.38, 0.4], s: [1, 1, 0.3], f: GLOSS }, 14).ball(0.055, 0x1b1512, { p: [s * 0.175, 0.37, 0.45], f: GLOSS }, 8); for (const k of [0, 1, 2]) head.cyl(0.03, 0.03, 0.14, 0xf0b4b0, { p: [s * (0.26 + k * 0.05), 0.0, 0.42], r: [1.2, 0, 0], f: MATTE }, 6); });
    head.box(0.1, 0.025, 0.03, 0xd9a94e, { p: [0, 0.38, 0.45], f: METAL }, 0.01);
    // A flat cap, slightly too big.
    head.ball(0.42, 0x6d7a4a, { p: [0, 0.54, -0.04], s: [1.04, 0.42, 1.04], f: CLOTH }, 18).box(0.62, 0.06, 0.34, 0x6d7a4a, { p: [0, 0.52, 0.4], r: [0.22, 0, 0], f: CLOTH }, 0.03).ball(0.05, 0x6d7a4a, { p: [0, 0.73, -0.04], f: CLOTH }, 8);
    return { body, head, neck: [0, 1.62, -0.62], wheel: (() => { const w = new Toy(); w.gear(0.47, 0.2, 0xcf9d45, { r: [0, Math.PI / 2, 0], f: METAL }, 12); mirror((s) => w.puck(0.24, 0.06, 0x8f6a2a, { p: [s * 0.12, 0, 0], r: X, f: METAL }, 18)); return w; })(), r: 0.47, track: [0.88, 0.86], axles: [0.88, -0.9], pipes: [[-0.36, 0.5, -1.5], [0.36, 0.5, -1.5]] };
  },
};

export interface CarModel { group: THREE.Group; tilt: THREE.Group; body: THREE.Mesh; head: THREE.Mesh; front: THREE.Group[]; wheels: THREE.Mesh[]; r: number; pipes: V3[]; neck: V3; rear: V3[] }
const made = new Map<RacerId, { body: THREE.BufferGeometry; head: THREE.BufferGeometry; wheel: THREE.BufferGeometry; built: Built }>();

/** The shapes are made once and shared; every car on the track gets its own set of meshes. */
export function carModel(id: RacerId): CarModel {
  let m = made.get(id);
  if (!m) { const built = BUILD[id](); made.set(id, m = { body: built.body.geometry(0.5), head: built.head.geometry(0.12), wheel: built.wheel.geometry(0), built }); }
  const { built } = m, group = new THREE.Group(), tilt = new THREE.Group(), body = toyMesh(m.body, vinyl), head = toyMesh(m.head, vinyl), front: THREE.Group[] = [], wheels: THREE.Mesh[] = [];
  head.position.set(...built.neck);
  body.add(head); tilt.add(body); group.add(tilt);
  for (const f of [0, 1]) for (const s of [1, -1]) {
    const w = toyMesh(m.wheel, vinyl), hub = new THREE.Group();
    hub.position.set(s * built.track[f], built.r, built.axles[f]); hub.add(w); tilt.add(hub);
    if (!f) front.push(hub); wheels.push(w);
  }
  return { group, tilt, body, head, front, wheels, r: built.r, pipes: built.pipes, neck: built.neck, rear: [[built.track[1], 0, built.axles[1]], [-built.track[1], 0, built.axles[1]]] };
}
