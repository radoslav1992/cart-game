import * as THREE from 'three';
import { CLOTH, GLOSS, METAL, PAINT, SATIN, Toy, WOOD, type Finish } from './Toy';

const SUGAR: Finish = [0.75, 0, 0.12, 6];
export const cork = (): Toy => new Toy().turn([[0, 0], [0.62, 0], [0.7, 0.1], [0.62, 1.1], [0.86, 1.3], [0.9, 1.7], [0.6, 1.9], [0, 1.95]], 0xd2a06a, { p: [0, 0.9, -1.9], r: [-Math.PI / 2, 0, 0], f: WOOD }, 20).cyl(0.64, 0.66, 0.24, 0xe2b04a, { p: [0, 0.9, -2.2], r: [-Math.PI / 2, 0, 0], f: METAL });
export function wasp(): Toy {
  const t = new Toy(); for (let i = 0; i < 4; i++) t.ball(0.46 - Math.abs(i - 1) * 0.07, i % 2 ? 0x2a211c : 0xf2b92a, { p: [0, 0, 0.3 - i * 0.34], s: [1, 1, 0.62], f: METAL }, 16);
  t.ball(0.34, 0x2a211c, { p: [0, 0.06, 0.72], f: METAL }, 14).cone(0.13, 0.5, 0xd5d9dc, { p: [0, 0, -1.12], r: [-Math.PI / 2, 0, 0], f: METAL }, 8).ring(0.2, 0.06, 0xd9a94e, { p: [0, 0.72, -0.1], r: [0, Math.PI / 2, 0], s: [1.4, 1, 1], f: METAL }, 14).cyl(0.05, 0.05, 0.3, 0xd9a94e, { p: [0, 0.46, -0.1], f: METAL }, 8);
  for (const s of [-1, 1]) t.ball(0.13, 0xd2382f, { p: [s * 0.2, 0.16, 0.94], f: GLOSS }, 10).ball(0.5, 0xeaf6ff, { p: [s * 0.62, 0.34, 0], s: [1.2, 0.05, 0.5], r: [0, 0, s * 0.3], f: GLOSS }, 12);
  return t;
}
export function jam(): Toy {
  const t = new Toy(), J = 0xb0142c; t.ball(1.35, J, { s: [1, 0.17, 1], f: GLOSS }, 26);
  for (let i = 0; i < 8; i++) { const a = i * 0.785; t.ball(0.5 + (i % 3) * 0.12, J, { p: [Math.sin(a) * 1.2, 0, Math.cos(a) * 1.2], s: [1, 0.24, 1], f: GLOSS }, 14); }
  for (let i = 0; i < 9; i++) t.ball(0.06, 0xf3c27a, { p: [Math.sin(i * 2.4) * i * 0.13, 0.22, Math.cos(i * 2.4) * i * 0.13], f: GLOSS }, 6);
  return t;
}
export function marble(): Toy {
  const t = new Toy(); t.ball(0.75, 0x7fd0e6, { f: [0.04, 0.15, 0.1, 0] }, 28);
  for (const [c, r] of [[0xfdf6e6, 0], [0xf08a3c, 1.05], [0xd2382f, 2.1]] as const) t.ring(0.72, 0.075, c, { r: [r, r * 0.6, 0.4], f: GLOSS }, 30);
  return t;
}
/** Shapes that are only ever seen as the picture of an item. */
export const sugar = (n: number): Toy => { const t = new Toy(); (n === 1 ? [[0, 0, 0, 0.5]] : [[-0.72, 0, 0.1, 0.3], [0.72, 0, -0.1, -0.4], [0.02, 1.3, 0, 0.7]]).forEach(([x, y, z, a]) => t.box(1.3, 1.3, 1.3, 0xfffdf6, { p: [x, y, z], r: [0, a, 0], f: SUGAR, g: 5 }, 0.12)); return t; };
export const jamJar = (): Toy => new Toy().turn([[0, 0], [0.8, 0], [0.92, 0.12], [0.92, 1.25], [0.74, 1.5], [0.74, 1.62], [0, 1.62]], 0xb0142c, { f: [0.08, 0, 0.12, 0] }, 28).cyl(0.95, 0.95, 0.6, 0xfff3d8, { p: [0, 0.68, 0], f: PAINT }, 28).ball(0.2, 0xc4203b, { p: [0, 0.7, 0.9], s: [1, 1.1, 0.5], f: SATIN }, 12).cone(1.02, 0.34, 0xe8b93e, { p: [0, 1.78, 0], f: CLOTH }, 24).cyl(0.86, 1.02, 0.24, 0xe8b93e, { p: [0, 1.6, 0], f: CLOTH }, 24);
export const pepper = (): Toy => new Toy().turn([[0, 0], [0.7, 0], [0.76, 0.1], [0.5, 0.8], [0.44, 1.2], [0.6, 1.5], [0.62, 1.7], [0.5, 1.78], [0, 1.78]], 0x8a5230, { f: WOOD }, 24).ball(0.46, 0x8a5230, { p: [0, 2.1, 0], f: WOOD }, 20).ball(0.15, 0xe2b04a, { p: [0, 2.6, 0], f: METAL }, 12).ring(0.55, 0.06, 0xe2b04a, { p: [0, 1.76, 0], r: [Math.PI / 2, 0, 0], f: METAL }, 24);
export const corkUp = (): Toy => new Toy().turn([[0, 0], [0.55, 0], [0.62, 0.1], [0.56, 1.1], [0.8, 1.3], [0.84, 1.75], [0.55, 1.95], [0, 2]], 0xd9a870, { f: WOOD }, 24).cyl(0.6, 0.6, 0.26, 0xe2b04a, { p: [0, 0.5, 0], f: METAL }, 24);
export const bubbleToy = (): THREE.Mesh => new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({ transparent: true,
  vertexShader: 'varying vec3 n, v; void main() { vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
  fragmentShader: 'varying vec3 n, v; void main() { float f = pow(1. - abs(dot(n, v)), 1.5); vec3 c = .62 + .38 * cos(6.28 * (vec3(0., .33, .67) + f * 1.1 + n.y * .5)); float s = pow(max(dot(n, normalize(vec3(-.4, .7, .5))), 0.), 40.); gl_FragColor = vec4(c + s, .22 + f * .75 + s); }' }));
