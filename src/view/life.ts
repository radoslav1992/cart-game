import * as THREE from 'three';
import type { Rand } from '../sim/math';
import { clamp, ease, lerp } from '../sim/math';
import type { Track } from '../sim/track';
import { PHONE } from './device';
import { CLOTH, GLOSS, PAINT, SATIN, Toy, vinyl, WOOD } from './Toy';

export type Flyer = 'butterfly' | 'bee' | 'moth' | 'gull' | 'plane';
const mat = new THREE.Matrix4(), quat = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), vec = new THREE.Vector3(), one = new THREE.Vector3(), col = new THREE.Color();

/** A wooden peg doll with a hat, some with a paper flag. */
function doll(coat: number, trim: number, hat: number): Toy {
  const t = new Toy(), skin = [0xf0c79a, 0xd9a06c, 0x9a6540][hat % 3];
  t.turn([[0, 0], [0.62, 0], [0.66, 0.1], [0.5, 0.9], [0.46, 1.3], [0.2, 1.62], [0, 1.66]], coat, { f: PAINT }, 14).ring(0.6, 0.06, trim, { p: [0, 0.3, 0], r: [Math.PI / 2, 0, 0], f: SATIN }, 14).ball(0.42, skin, { p: [0, 1.92, 0], f: WOOD }, 12);
  for (const s of [-1, 1]) t.ball(0.06, 0x2a1c14, { p: [s * 0.15, 1.98, 0.38], f: GLOSS }, 6).cyl(0.09, 0.1, 0.9, coat, { p: [s * 0.62, 1.72, 0.06], r: [0.15, 0, s * -0.62], f: PAINT }, 6).ball(0.13, skin, { p: [s * 0.88, 2.1, 0.12], f: WOOD }, 6);
  t.ball(0.05, 0xd4553f, { p: [0, 1.82, 0.4], s: [1.6, 0.8, 0.6], f: SATIN }, 6);
  if (hat % 3 === 0) t.cone(0.44, 0.72, trim, { p: [0, 2.56, 0], f: CLOTH }, 12).ball(0.12, 0xfff3d8, { p: [0, 2.94, 0], f: CLOTH }, 6);
  else if (hat % 3 === 1) t.cyl(0.3, 0.32, 0.36, trim, { p: [0, 2.42, 0], f: SATIN }, 12).puck(0.52, 0.07, trim, { p: [0, 2.25, 0], f: SATIN }, 14);
  else t.dome(0.45, 0x4a2c1c, { p: [0, 1.98, -0.04], f: SATIN }, 12).ball(0.2, 0x4a2c1c, { p: [0, 2.46, -0.14], f: SATIN }, 8);
  if (hat % 2 === 0) t.cyl(0.035, 0.035, 1.5, 0xe8d4a4, { p: [0.92, 2.7, 0.12], f: WOOD }, 5).plate([[0, 0], [1, 0.3], [0, 0.6]], 0.03, trim, { p: [0.95, 2.82, 0.12], f: CLOTH }, 0.01);
  return t;
}

interface Fan { x: number; y: number; z: number; yaw: number; k: number; hop: number; fun: number; mesh: THREE.InstancedMesh; at: number }

/** A crowd of peg dolls beside the road. They follow the cars with their eyes and hop when one comes past. */
export class Crowd {
  private fans: Fan[] = []; readonly meshes: THREE.InstancedMesh[] = [];
  constructor(scene: THREE.Scene, track: Track, rand: Rand, free: (x: number, z: number, r: number) => boolean, take: (x: number, z: number, r: number) => void, dry: (x: number, z: number) => boolean) {
    const spots: { x: number; y: number; z: number; yaw: number }[] = [], stand = (s: number, side: number, back: number): void => {
      const i = track.index(s); if (track.kind[i]) return;
      const p = track.point(s, side * (track.w[i] + (side < 0 ? track.left[i] : track.right[i]) + back)); if (!dry(p.x, p.z) || !free(p.x, p.z, 0.8)) return;
      take(p.x, p.z, 0.75); spots.push({ x: p.x, y: track.landAt(p.x, p.z), z: p.z, yaw: p.yaw + (side > 0 ? Math.PI / 2 : -Math.PI / 2) });
    };
    const gap = PHONE ? 3.2 : 1.9;
    for (const side of [-1, 1]) for (let s = -30; s < 36; s += rand.in(gap * 0.8, gap * 1.3)) stand(s, side, 3.6 + (rand() < 0.4 ? 2 : 0) + rand.in(0, 0.6));
    // Small groups where something happens: at the ramps and the dangers.
    const busy = [...(track.def.ramps ?? []).map((r) => track.at(r.at[0])), ...(track.def.hazards ?? []).map((h) => track.at(Array.isArray(h.at) ? h.at[0] : h.at))];
    for (const s of busy) for (const side of [-1, 1]) for (let n = 0; n < (PHONE ? 2 : 4); n++) stand(s - 8 + n * 2.1 + rand.in(-0.4, 0.4), side, 3.6 + rand.in(0, 2));
    const looks = [doll(0xd2382f, 0xf6c945, 0), doll(0x2f7f9e, 0xfff3d8, 1), doll(0x5c9a3e, 0xd2382f, 2), doll(0xf0b429, 0x2f7f9e, 4), doll(0x8b5fbf, 0xf6c945, 3), doll(0xe57f9b, 0x4c8a3a, 5)], lists = looks.map(() => [] as typeof spots);
    spots.forEach((p) => lists[Math.floor(rand() * lists.length)].push(p));
    looks.forEach((t, n) => {
      if (!lists[n].length) return;
      const mesh = new THREE.InstancedMesh(t.geometry(0), vinyl, lists[n].length); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; this.meshes.push(mesh); scene.add(mesh);
      lists[n].forEach((p, at) => { const f = { ...p, k: rand.in(1.15, 1.5), hop: rand.in(0, 6), fun: 0, mesh, at }; this.fans.push(f); this.set(f, 0, 1); });
    });
  }
  private set(f: Fan, up: number, tall: number): void { f.mesh.setMatrixAt(f.at, mat.compose(vec.set(f.x, f.y + up, f.z), quat.setFromEuler(eul.set(0, f.yaw, Math.sin(f.hop * 0.5) * 0.12 * f.fun)), one.set(f.k * (2 - tall), f.k * tall, f.k * (2 - tall)))); }
  update(dt: number, cars: { x: number; z: number }[], focus: THREE.Vector3): void {
    const moved = new Set<THREE.InstancedMesh>();
    for (const f of this.fans) {
      if (Math.abs(f.x - focus.x) + Math.abs(f.z - focus.z) > 120) continue;
      let near = 1e9, to = f.yaw; for (const c of cars) { const d = Math.hypot(c.x - f.x, c.z - f.z); if (d < near) { near = d; to = Math.atan2(c.x - f.x, c.z - f.z); } }
      f.fun = lerp(f.fun, near < 26 ? 1 : 0.12, ease(near < 26 ? 5 : 0.8, dt)); f.hop += dt * (5 + f.fun * 5);
      if (near < 60) f.yaw += Math.atan2(Math.sin(to - f.yaw), Math.cos(to - f.yaw)) * ease(5, dt);
      const h = Math.abs(Math.sin(f.hop)); this.set(f, h * f.fun * 0.95, 1 + (h - 0.35) * 0.16 * f.fun); moved.add(f.mesh);
    }
    for (const m of moved) m.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { for (const m of this.meshes) { m.geometry.dispose(); m.dispose(); } }
}

/** Wings lie flat along x and are bent up and down by the shader, so one shape does for a whole swarm. */
function creature(kind: Flyer): THREE.BufferGeometry {
  const pos: number[] = [], color: number[] = [], own: number[] = [], tri = (a: number[], b: number[], c: number[], hue: number, mine = 0): void => { for (const p of [a, b, c]) { pos.push(...p); col.setHex(hue); color.push(col.r, col.g, col.b); own.push(mine); } };
  // `mine` says how far a corner takes the colour given to this one creature.
  const fan = (points: number[][], hue: number, mine = 0): void => { for (let i = 1; i + 1 < points.length; i++) tri(points[0], points[i], points[i + 1], hue, mine); };
  const both = (f: (s: number) => void): void => { f(-1); f(1); };
  const body = (r: number, len: number, hues: number[]): void => { const n = hues.length; for (let k = 0; k < n; k++) for (let q = 0; q < 6; q++) { const at = (u: number, v: number): number[] => { const w = r * Math.sin(Math.PI * clamp(u, 0.04, 0.96)) ** 0.6, a = v * Math.PI / 3; return [Math.cos(a) * w, Math.sin(a) * w, (0.5 - u) * len]; }, a = at(k / n, q), b = at(k / n, q + 1), c = at((k + 1) / n, q + 1), d = at((k + 1) / n, q); tri(a, c, b, hues[k]); tri(a, d, c, hues[k]); } };
  if (kind === 'butterfly' || kind === 'moth') {
    body(0.08, 0.9, [0x2a1c14, 0x3a281c, 0x2a1c14]);
    both((s) => { fan([[0.05 * s, 0, 0.1], [0.5 * s, 0, 0.72], [1.02 * s, 0, 0.74], [1.1 * s, 0, 0.42], [0.72 * s, 0, 0.02]], 0xffffff, 1); fan([[0.05 * s, 0, 0.05], [0.72 * s, 0, 0.0], [0.82 * s, 0, -0.34], [0.5 * s, 0, -0.66], [0.14 * s, 0, -0.42]], 0xe8e8e8, 1); fan([[0.8 * s, 0.012, 0.6], [1.03 * s, 0.012, 0.75], [1.12 * s, 0.012, 0.42], [0.95 * s, 0.012, 0.44]], 0x2a1c14); fan([[0.46 * s, 0.012, 0.44], [0.62 * s, 0.012, 0.5], [0.66 * s, 0.012, 0.34], [0.52 * s, 0.012, 0.28]], 0xfff3d8); });
  } else if (kind === 'bee') { body(0.26, 0.86, [0x2a1c14, 0xf2b92c, 0x2a1c14, 0xf2b92c, 0x2a1c14]); both((s) => fan([[0.12 * s, 0.2, 0.06], [0.6 * s, 0.2, 0.26], [0.86 * s, 0.2, 0.08], [0.6 * s, 0.2, -0.14]], 0xf4f8ff)); }
  else if (kind === 'gull') {
    body(0.36, 2.5, [0xf2a93a, 0xffffff, 0xffffff, 0xf6f6f4, 0xe6eaee]);
    both((s) => { fan([[0.2 * s, 0.1, 0.5], [1.5 * s, 0.1, 0.72], [1.6 * s, 0.1, -0.02], [0.2 * s, 0.1, -0.34]], 0xffffff); fan([[1.5 * s, 0.1, 0.72], [2.8 * s, 0.1, 0.2], [2.7 * s, 0.1, -0.06], [1.6 * s, 0.1, -0.02]], 0xc9d2da); fan([[2.6 * s, 0.1, 0.28], [3.4 * s, 0.1, -0.24], [2.6 * s, 0.1, -0.08]], 0x33393d); });
    fan([[0, 0.05, -0.9], [0.42, 0.05, -1.6], [-0.42, 0.05, -1.6]], 0xffffff);
  } else both((s) => { fan([[0, 0.12, 1.9], [1.15 * s, 0.3, -1.1], [0.12 * s, 0.12, -1.1]], 0xffffff, 1); fan([[0, 0.12, 1.9], [0.12 * s, 0.12, -1.1], [0, -0.55, -1.1]], 0xe2e6ea, 1); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(own, 1)); g.computeVertexNormals(); return g;
}
const WAYS: Record<Flyer, { many: number; size: number; flap: number; bend: number; speed: number; round: [number, number]; high: [number, number]; shy: number; hues: number[] }> = {
  butterfly: { many: 26, size: 1.75, flap: 13, bend: 1.05, speed: 0.5, round: [4, 9], high: [2.2, 4.4], shy: 1, hues: [0xf28a2e, 0xf6d13a, 0x6fb4f0, 0xf4f0e4, 0xe0628a] },
  moth: { many: 14, size: 1.5, flap: 17, bend: 0.9, speed: 0.7, round: [4, 8], high: [3, 9], shy: 1, hues: [0xd9c29a, 0xb99c78, 0xe8dcc4] },
  bee: { many: 14, size: 1.35, flap: 60, bend: 0.5, speed: 0.6, round: [4, 9], high: [2.2, 5], shy: 1, hues: [0xffffff] },
  gull: { many: 11, size: 1.8, flap: 4.4, bend: 0.42, speed: 0.2, round: [16, 34], high: [10, 17], shy: 0, hues: [0xffffff] },
  plane: { many: 6, size: 1.9, flap: 0, bend: 0, speed: 0.24, round: [18, 34], high: [9, 16], shy: 0, hues: [0xffffff, 0xf6d98a, 0xa9d4ec, 0xf2b0a4] },
};
interface Bird { x: number; y: number; z: number; r: number; a: number; w: number; fright: number }

/** Things that fly about the track. Small ones start up when a car comes close. */
export class Flock {
  private mesh: THREE.InstancedMesh; private birds: Bird[] = []; private m: THREE.MeshStandardMaterial; private way;
  constructor(scene: THREE.Scene, track: Track, kind: Flyer, rand: Rand, clock: { value: number }) {
    const way = this.way = WAYS[kind], n = PHONE ? Math.ceil(way.many * 0.6) : way.many;
    this.m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.75 });
    this.m.onBeforeCompile = (s) => {
      s.uniforms.time = clock;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float time; attribute float own;')
        // Only the wings take the colour of this one creature.
        .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = color.rgb * mix(vec3(1.), instanceColor.rgb, own);')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat beat = sin(time * ${way.flap.toFixed(1)} + float(gl_InstanceID) * 1.7) * ${way.bend.toFixed(2)} * smoothstep(.04, .3, abs(position.x));\ntransformed.y += abs(position.x) * sin(beat); transformed.x *= cos(beat);`);
      // Thin wings let the light through, so their undersides are not dark.
      s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .4;');
    };
    this.mesh = new THREE.InstancedMesh(creature(kind), this.m, n); this.mesh.frustumCulled = false; this.mesh.castShadow = kind === 'gull' || kind === 'plane'; scene.add(this.mesh);
    for (let i = 0; i < n; i++) { const s = ((i + rand.in(0.1, 0.9)) / n) * track.length, p = track.point(s, rand.in(way.shy ? 6 : 0, 14) * (rand() < 0.5 ? -1 : 1)); this.birds.push({ x: p.x, y: Math.max(0, p.y) + rand.in(...way.high), z: p.z, r: rand.in(...way.round), a: rand.in(0, 6.28), w: way.speed * rand.in(0.8, 1.2) * (rand() < 0.5 ? -1 : 1), fright: 0 }); this.mesh.setColorAt(i, col.setHex(rand.pick(way.hues))); }
  }
  private at(b: Bird, a: number, out: THREE.Vector3): THREE.Vector3 { const k = this.way.shy; return out.set(b.x + Math.sin(a) * b.r + Math.sin(a * 2.7) * k * 1.6, b.y + Math.sin(a * 1.9) * (k ? 1.1 : 2.4) + Math.sin(a * 7.1) * k * 0.4, b.z + Math.cos(a * (k ? 1.31 : 1)) * b.r); }
  update(dt: number, cars: { x: number; y: number; z: number }[]): void {
    const { size, shy } = this.way, to = new THREE.Vector3();
    this.birds.forEach((b, i) => {
      b.a += b.w * dt * (1 + b.fright * 1.6); this.at(b, b.a, vec); this.at(b, b.a + b.w * 0.12, to);
      if (shy) { const close = cars.some((c) => Math.abs(c.x - vec.x) + Math.abs(c.z - vec.z) < 9); b.fright = close ? Math.min(1, b.fright + dt * 4) : b.fright * Math.exp(-0.7 * dt); vec.y += b.fright * 4.5; }
      const dx = to.x - vec.x, dz = to.z - vec.z, yaw = Math.atan2(dx, dz);
      this.mesh.setMatrixAt(i, mat.compose(vec, quat.setFromEuler(eul.set(shy ? -0.25 : clamp((vec.y - to.y - b.fright * 4.5) * 0.2, -0.3, 0.3), yaw, shy ? Math.sin(b.a * 3) * 0.2 : b.w > 0 ? -0.42 : 0.42)), one.setScalar(size)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { this.mesh.geometry.dispose(); this.mesh.dispose(); this.m.dispose(); }
}
