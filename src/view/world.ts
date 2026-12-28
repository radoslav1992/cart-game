import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, rng } from '../sim/math';
import type { Obstacle, Race } from '../sim/race';
import type { Track } from '../sim/track';
import type { TrackId } from '../sim/tracks';
import { PHONE } from './device';
import { Crowd, Flock } from './life';
import { patch, runs, sweep, type Runs } from './ribbon';
import { LAMP, machine } from './props';
import { fir, rails, TREE_AT } from './tree';
import type { Surface, Theme } from './theme';
import { THEMES } from './themes';
import { CLOTH, CRUMB, GLOSS, MATTE, METAL, PAINT, SATIN, surfaced, Toy, toyMesh, vinyl, WOOD, type Finish } from './Toy';
import { painted, waveTexture } from './textures';

const col = new THREE.Color(), mat4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), vec = new THREE.Vector3();

/** Fills in what a shape needs to be drawn with the shared toy material. */
function finish(g: THREE.BufferGeometry, color: (i: number) => number, f: Finish, grain = 0.4): THREE.BufferGeometry {
  const n = g.attributes.position.count, c = new Float32Array(n * 3), a = new Float32Array(n * 4), u = new Float32Array(n * 2), p = g.attributes.position;
  for (let i = 0; i < n; i++) { col.setHex(color(i)).toArray(c, i * 3); a.set(f, i * 4); u.set([p.getX(i) * grain, (p.getZ(i) + p.getY(i)) * grain], i * 2); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aFinish', new THREE.BufferAttribute(a, 4)); g.setAttribute('aGrain', new THREE.BufferAttribute(u, 2));
  return g;
}
function material(s: Surface): THREE.MeshStandardMaterial {
  const map = s.map();
  const m = new THREE.MeshStandardMaterial({ map, roughness: s.rough, bumpMap: PHONE ? null : map, bumpScale: s.bump });
  return s.sheen ? new THREE.MeshPhysicalMaterial({ map, roughness: s.rough, sheen: s.sheen, sheenRoughness: 0.35, sheenColor: new THREE.Color(0xffc0a0) }) : m;
}

export interface Moving { sweets: THREE.InstancedMesh | null; crumbs: THREE.InstancedMesh | null }

/** Everything on and around one track that is not a car. */
export class World {
  readonly scene = new THREE.Scene();
  readonly theme: Theme;
  readonly sun: THREE.DirectionalLight;
  private clock = { value: 0 };
  private sweets: THREE.InstancedMesh | null = null; private crumbs: THREE.InstancedMesh | null = null;
  /** One for each moving danger: puts it where the race says it is. */
  private obstacles: ((o: Obstacle, time: number) => void)[] = [];
  private garbage: (() => void)[] = [];
  private crowd!: Crowd; private flock: Flock | null = null; private last = 0;
  /** Phones leave out small things far away, a few pixels each. */
  private small: THREE.Mesh[] = []; private row: THREE.Object3D[] = []; private sight = 105;
  /** Where something hot stands and steams. */
  readonly steam: [number, number, number][] = [];
  /** How big each shadow map cell is, to move the light in whole cells and keep edges still. */
  private readonly reach = PHONE ? 34 : 46;

  constructor(readonly track: Track, id: TrackId, renderer: THREE.WebGLRenderer, fine: boolean) {
    const { scene } = this, theme = this.theme = THEMES[id], rand = rng(77);
    const room = painted(256, 128, theme.room, 3); room.mapping = THREE.EquirectangularReflectionMapping; room.wrapT = THREE.ClampToEdgeWrapping;
    const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(room); pm.dispose();
    scene.background = room; scene.backgroundBlurriness = 0.12; scene.environment = env.texture; scene.environmentIntensity = theme.env;
    const [fog, near, far] = theme.fog; scene.fog = new THREE.Fog(fog, near, far);
    this.garbage.push(() => { room.dispose(); env.dispose(); });

    const sun = this.sun = new THREE.DirectionalLight(theme.sun.color, theme.sun.power); sun.castShadow = true;
    const size = fine ? 2048 : 1024; sun.shadow.mapSize.set(size, size); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
    Object.assign(sun.shadow.camera, { left: -this.reach, right: this.reach, top: this.reach, bottom: -this.reach, near: 10, far: 220 });
    scene.add(sun, sun.target, new THREE.HemisphereLight(theme.sky[0], theme.sky[1], theme.sky[2]));

    this.land(); this.road(); this.edges(rand); this.bridges(); this.ramps(); this.extras(); this.scenery(rand, id);
    if (theme.flyer) this.flock = new Flock(scene, track, theme.flyer, rand, this.clock);
    if (theme.wall) this.wall(theme.wall, rand);
    if (theme.grass) this.grass(rand, theme.grass);
    if (theme.water) this.water(theme.water);
    this.gate();
  }

  private add(geo: THREE.BufferGeometry, m: THREE.Material, cast = false): THREE.Mesh {
    const mesh = new THREE.Mesh(geo, m); mesh.castShadow = cast; mesh.receiveShadow = true; this.scene.add(mesh);
    this.garbage.push(() => geo.dispose());
    if (m !== vinyl) this.garbage.push(() => { const s = m as THREE.MeshStandardMaterial; s.map?.dispose(); s.dispose(); });
    return mesh;
  }

  private land(): void {
    const { track, theme } = this, { nx, nz, land } = track, { x: LX, z: LZ } = track.def.land, pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), index: number[] = [];
    for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
      const k = b * nx + a, x = a * 2.5 - LX / 2, z = b * 2.5 - LZ / 2; pos.set([x, land[k], z], k * 3); uv.set([x / theme.land.size, -z / theme.land.size], k * 2);
      // Split the same way as Track.landAt, so that wheels touch what is seen.
      if (a + 1 < nx && b + 1 < nz) index.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
    const ground = material(theme.land); this.add(g, ground);
    if (theme.beyond) {
      // The ground goes on past the edge of the land, in rings that reach further and further out.
      const rim: [number, number, number][] = [], far = [0, 0.05, 0.14, 0.3, 0.6, 1.1, 2], p: number[] = [], t: number[] = [], q: number[] = [], at = (a: number, b: number): void => { rim.push([a * 2.5 - LX / 2, b * 2.5 - LZ / 2, land[b * nx + a]]); };
      for (let a = 0; a < nx - 1; a += 2) at(a, 0); for (let b = 0; b < nz - 1; b += 2) at(nx - 1, b); for (let a = nx - 1; a > 0; a -= 2) at(a, nz - 1); for (let b = nz - 1; b > 0; b -= 2) at(0, b);
      rim.forEach(([x, z, y], k) => far.forEach((f, j) => { const X = x * (1 + f), Z = z * (1 + f), o = k * far.length + j, n = ((k + 1) % rim.length) * far.length + j; p.push(X, f ? theme.beyond!(X, Z, y) : y, Z); t.push(X / theme.land.size, -Z / theme.land.size); if (j + 1 < far.length) q.push(o, o + 1, n, n, o + 1, n + 1); }));
      const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); e.setIndex(q); e.computeVertexNormals(); this.add(e, ground);
    }
    // The table goes on as a thick slab with a dark room under it.
    if (!theme.water) { let low = 0; for (const y of land) low = Math.min(low, y); const s = new Toy().box(LX + 5, 8, LZ + 5, theme.under[0], { p: [0, low - 4.3, 0], f: theme.under[1], g: 4 }, 2); this.add(s.geometry(0), vinyl); }
  }

  private road(): void {
    const { track, theme } = this, across = 8, row = (i: number): [number, number, number][] => Array.from({ length: across + 1 }, (_, k) => { const u = k / across; return [(u * 2 - 1) * track.w[i], 0.02, u]; });
    this.add(sweep(track, runs(track, (k) => k === 0), row, theme.road.tile), material(theme.road));
    const up = runs(track, (k) => k === 1 || k === 2); if (up.length) this.add(sweep(track, up, row, theme.bridge.tile), material(theme.bridge), true);
    // Raised piping along both edges, in two colours, so the bend ahead can be read at speed.
    const parts: THREE.BufferGeometry[] = [], all = runs(track, (k) => k !== 3), R = 0.3;
    for (const s of [-1, 1]) {
      const g = sweep(track, all, (i) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI * (k / 5); return [s * track.w[i] - Math.cos(a) * R * 1.3, Math.sin(a) * R, 0]; }), 10);
      const flat = g.toNonIndexed(), at = flat.attributes.along; flat.deleteAttribute('uv');
      const c = finish(flat, (i) => theme.kerb[Math.floor((at.getX(i - (i % 3)) + 0.01) / 3) % 2], theme.kerbFinish); c.deleteAttribute('along'); parts.push(c); g.dispose();
    }
    this.add(mergeGeometries(parts), vinyl, true);
    // Chequers at the line.
    const chequer = painted(256, 64, (x) => { for (let a = 0; a < 16; a++) for (let b = 0; b < 4; b++) { x.fillStyle = (a + b) % 2 ? '#1d1512' : '#fffaf0'; x.fillRect(a * 16, b * 16, 16, 16); } });
    const w = track.w[0] - 0.4; this.add(patch(track, -1.7, 1.7, -w, w, () => 0.04, 6), new THREE.MeshStandardMaterial({ map: chequer, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }));
  }

  private edges(rand: ReturnType<typeof rng>): void {
    const { track, theme } = this, { border } = theme, spots: [number, number, number, number][] = [];
    for (const side of [-1, 1]) for (const [a, b] of runs(track, (k) => k === 0)) {
      const count = Math.floor(((b - a) * track.step) / border.gap);
      for (let k = 0; k < count; k++) { const s = (a + ((k + 0.5) / count) * (b - a)) * track.step, i = track.index(s), lat = side * (track.w[i] + (side < 0 ? track.left[i] : track.right[i]) + 0.75), p = track.point(s, lat); spots.push([p.x, track.landAt(p.x, p.z) + (border.lift ?? 0), p.z, p.yaw + (side < 0 ? Math.PI / 2 : -Math.PI / 2)]); }
    }
    border.build.forEach((build, v) => {
      const t = new Toy(), m = border.twinkle ? this.twinkle(v / border.build.length) : vinyl; build(t, rand);
      const geo = t.geometry(0.4), tiles = new Map<string, THREE.Matrix4[]>();
      spots.filter((_, k) => k % border.build.length === v).forEach(([x, y, z, yaw]) => {
        const s = rand.in(0.9, 1.1), key = `${Math.floor(x / 64)},${Math.floor(z / 64)}`;
        (tiles.get(key) ?? tiles.set(key, []).get(key)!).push(new THREE.Matrix4().compose(vec.set(x, y, z), quat.setFromEuler(eul.set(rand.in(-0.06, 0.06), yaw + rand.in(-0.15, 0.15), rand.in(-0.06, 0.06))), one.clone().multiplyScalar(s)));
      });
      for (const list of tiles.values()) { const mesh = new THREE.InstancedMesh(geo, m, list.length); list.forEach((q, k) => mesh.setMatrixAt(k, q)); mesh.castShadow = !border.twinkle; mesh.receiveShadow = true; mesh.computeBoundingSphere(); this.scene.add(mesh); if (!border.twinkle) this.row.push(mesh); this.garbage.push(() => mesh.dispose()); }
      this.garbage.push(() => geo.dispose());
    });
  }

  /** The shared material, with glowing parts that come and go. `at` from 0 to 1 says when. */
  private twinkle(at: number): THREE.Material {
    const m = surfaced(new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1 })), plain = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => { plain.call(m, s, r); s.uniforms.time = this.clock; s.uniforms.turn = { value: at * 6.283 }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float time, turn;').replace('* vFinish.z;', '* vFinish.z * (.2 + 1.05 * smoothstep(-.3, .7, sin(time * 1.9 - turn)));'); };
    this.garbage.push(() => m.dispose()); return m;
  }

  private bridges(): void {
    const { track, theme } = this, up = runs(track, (k) => k === 1 || k === 2), t = new Toy();
    if (up.length) {
      const D = 0.75, slab = sweep(track, up, (i) => { const w = track.w[i] + 0.25; return [[w, 0, 0], [w, -D, 0], [w, -D, 0], [-w, -D, 0], [-w, -D, 0], [-w, 0, 0]]; }, 10, true).toNonIndexed();
      slab.deleteAttribute('uv'); slab.deleteAttribute('along'); slab.computeVertexNormals();
      this.add(finish(slab, () => theme.under[0], theme.under[1]), vinyl, true);
      const floor = theme.water ? theme.water.y - 5 : -0.4;
      for (const [a, b] of up) { const L = (b - a) * track.step, n = Math.max(1, Math.round(L / 19)); for (let k = 0; k < n; k++) {
        const s = (a + ((k + 0.5) / n) * (b - a)) * track.step, p = track.point(s), low = Math.max(floor, track.landAt(p.x, p.z) - 0.3), h = p.y - D - low;
        // Nothing may stand on the road below.
        let free = h > 0.8; for (let i = 0; i < track.n && free; i += 2) if (track.kind[i] === 0 && Math.hypot(track.x[i] - p.x, track.z[i] - p.z) < track.w[i] + 4.2 && track.y[i] < p.y - 3) free = false;
        if (free) { const g = new Toy(); theme.pier(g, h, !!theme.water && track.landAt(p.x, p.z) < theme.water.y); t.join(g, [p.x, low, p.z], [0, p.yaw, 0]); }
      } }
    }
    const railed = runs(track, (k) => k === 1), rails: THREE.BufferGeometry[] = [], [color, f, high] = theme.rail;
    for (const [a, b] of railed) for (const side of [-1, 1]) {
      const n = Math.max(1, Math.round(((b - a) * track.step) / 4.2));
      for (let k = 0; k <= n; k++) { const s = (a + (k / n) * (b - a)) * track.step, p = track.point(s, side * (track.w[track.index(s)] + 0.05)); const g = new Toy(); theme.post(g); t.join(g, [p.x, p.y, p.z], [0, p.yaw, 0]); }
      // The rail sags a little between posts.
      const per = (b - a) / n;
      const g = sweep(track, [[a, b]] as Runs, (i, k) => { const u = ((k - a) % per) / per, y = high - Math.sin(u * Math.PI) * 0.22, w = side * (track.w[i] + 0.05); return Array.from({ length: 7 }, (_, q) => { const an = (q / 6) * Math.PI * 2; return [w + Math.sin(an) * 0.13, y - Math.cos(an) * 0.13, 0] as [number, number, number]; }); }, 10).toNonIndexed();
      g.deleteAttribute('uv'); g.deleteAttribute('along'); rails.push(finish(g, () => color, f));
    }
    if (rails.length) this.add(mergeGeometries(rails), vinyl, true);
    try { this.add(t.geometry(0), vinyl, true); } catch { /* a track without bridges */ }
  }

  private ramps(): void {
    const { track, theme } = this, parts: THREE.BufferGeometry[] = [], [top, side, f] = theme.ramp;
    for (const r of track.def.ramps ?? []) {
      const a = track.at(r.at[0]), L = (track.at(r.at[1]) - a + track.length) % track.length, w = track.w[track.index(a)] - 0.35, [l0, l1] = r.lat ? [Math.max(-w, r.lat[0]), Math.min(w, r.lat[1])] : [-w, w];
      const h = (s: number): number => { const t = Math.min(1, Math.max(0, (s - a) / L)); return r.height * t * (0.35 + 0.65 * t); };
      const g = patch(track, a, a + L, l0, l1, (s) => h(s) + 0.04, 6).toNonIndexed(), uv = g.attributes.uv, n = uv.count;
      // Rounded crust along the edges, and two arrows painted on top.
      const c = finish(g, (i) => { const o = i - (i % 3), u = Math.floor(((uv.getX(o) + uv.getX(o + 1) + uv.getX(o + 2)) / 3) * 6) / 6, v = (uv.getY(o) + uv.getY(o + 1) + uv.getY(o + 2)) / 3; return u < 0.02 || u > 0.82 || v > 0.9 ? side : top; }, f); c.deleteAttribute('uv'); parts.push(c); void n;
      const wall = (list: [number, number, number][][]): void => { const pos: number[] = []; for (const q of list) for (const k of [0, 1, 2, 0, 2, 3]) pos.push(...q[k]); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); b.computeVertexNormals(); parts.push(finish(b, () => side, f)); };
      const pt = (s: number, lat: number, y: number): [number, number, number] => { const p = track.point(s, lat); return [p.x, p.y + y, p.z]; }, quads: [number, number, number][][] = [], N = Math.ceil(L);
      for (let k = 0; k < N; k++) { const s0 = a + (L * k) / N, s1 = a + (L * (k + 1)) / N; quads.push([pt(s0, l1, 0), pt(s1, l1, 0), pt(s1, l1, h(s1) + 0.04), pt(s0, l1, h(s0) + 0.04)], [pt(s1, l0, 0), pt(s0, l0, 0), pt(s0, l0, h(s0) + 0.04), pt(s1, l0, h(s1) + 0.04)]); }
      for (let k = 0; k < 4; k++) { const u = l0 + ((l1 - l0) * k) / 4, v = l0 + ((l1 - l0) * (k + 1)) / 4; quads.push([pt(a + L, v, 0), pt(a + L, u, 0), pt(a + L, u, r.height + 0.04), pt(a + L, v, r.height + 0.04)]); }
      wall(quads);
      const arrows = painted(128, 256, (x) => { x.strokeStyle = '#fffaf0'; x.lineWidth = 20; x.lineJoin = 'miter'; for (const y of [60, 130, 200]) { x.beginPath(); x.moveTo(24, y + 26); x.lineTo(64, y - 22); x.lineTo(104, y + 26); x.stroke(); } });
      arrows.wrapS = arrows.wrapT = THREE.ClampToEdgeWrapping;
      const m = (l0 + l1) / 2, ar = this.add(patch(track, a + L * 0.12, a + L * 0.86, m - 2, m + 2, (s) => h(s) + 0.08, 4), new THREE.MeshStandardMaterial({ map: arrows, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); ar.renderOrder = 1;
    }
    if (parts.length) this.add(mergeGeometries(parts), vinyl, true);
  }

  /** A wall behind the far edge. */
  private wall(wall: NonNullable<Theme['wall']>, rand: ReturnType<typeof rng>): void {
    const { track } = this, g = new THREE.PlaneGeometry(wall.wide, wall.high + 30), uv = g.attributes.uv, z = -track.def.land.z / 2 - 9, t = new Toy();
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * wall.wide) / wall.tile, (uv.getY(i) * (wall.high + 30)) / wall.tile);
    this.add(g, material(wall)).position.set(0, wall.high / 2 - 15, z); wall.hang(t, rand); this.add(t.geometry(0), vinyl).position.set(0, 0, z);
  }

  /** Belts that carry whatever stands on them, with arrows that show which way. */
  private belts(): void {
    const { track, clock } = this;
    for (const b of track.def.belts ?? []) {
      const a = track.at(b.at[0]), L = (track.at(b.at[1]) - a + track.length) % track.length, w = (b.lat[1] - b.lat[0]) / 2, t = new Toy();
      const m = new THREE.MeshStandardMaterial({ roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2 }), good = b.speed > 0;
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { time: clock, size: { value: new THREE.Vector2(w * 2, L) }, pace: { value: b.speed }, paint: { value: new THREE.Color(good ? 0xf7c52e : 0xe2503a) }, grit: { value: new THREE.Color(good ? 0x3f5a52 : 0x5a3428) } });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = uv;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vOn; uniform float time, pace; uniform vec2 size; uniform vec3 paint, grit;')
          .replace('#include <color_fragment>', `vec2 at = vOn * size; at.x -= size.x * .5; float run = at.y - time * pace, way = sign(pace);
            vec2 cell = floor(vec2(at.x, run) * 7.); float n = fract(sin(dot(mod(cell, 91.), vec2(12.98, 78.23))) * 43758.5);
            float d = fract((run + way * abs(at.x) * .9) / 5.5), on = smoothstep(.0, .03, d) * smoothstep(.27, .24, d) * step(abs(at.x), size.x * .33), seam = step(fract(run / 16.5), .02);
            diffuseColor.rgb = mix(grit * (.7 + .6 * n), paint, on * (.82 + .18 * n)); diffuseColor.rgb *= 1. - .45 * seam; diffuseColor.rgb *= .62 + .38 * smoothstep(.0, .5, size.x * .5 - abs(at.x));`);
      };
      this.add(patch(track, a, a + L, b.lat[0], b.lat[1], () => 0.09, 6), m);
      // A steel roller at each end.
      for (const s of [a, a + L]) { const p = track.point(s, (b.lat[0] + b.lat[1]) / 2), g = new Toy(); g.cyl(0.22, 0.22, w * 2 + 0.2, 0xc9ced2, { r: [0, 0, Math.PI / 2], f: METAL }, 14); for (const e of [-1, 1]) g.box(0.5, 0.42, 0.9, 0x33393d, { p: [e * (w + 0.1), 0, 0], f: PAINT }, 0.1); t.join(g, [p.x, p.y + 0.02, p.z], [0, p.yaw, 0]); }
      this.add(t.geometry(0), vinyl);
    }
  }

  /** Boost strips, spills and the moving dangers. */
  private extras(): void {
    const { track, theme, clock } = this;
    const strip = new THREE.ShaderMaterial({ uniforms: { time: clock }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
      vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 v; uniform float time; void main() {
        float d = fract(v.y * 3. - time * 2.4 - abs(v.x - .5) * 1.1), on = smoothstep(.42, .5, d) * smoothstep(1., .92, d);
        vec2 e = abs(v - .5); float edge = smoothstep(.5, .47, e.x) * smoothstep(.5, .48, e.y), rim = smoothstep(.44, .46, e.x);
        vec3 c = mix(vec3(.75, .07, .05), vec3(1.6, .95, .16), max(on, rim)); gl_FragColor = vec4(c, edge * .96);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    for (const [at, lat] of track.def.pads ?? []) { const s = track.at(at); this.add(patch(track, s - 2.8, s + 2.8, lat - 2, lat + 2, () => 0.06, 4), strip).receiveShadow = false; }

    if (track.def.slicks?.length) {
      const blot = painted(256, 512, (x, r, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { const px = w * (0.24 + r() * 0.52), py = h * (0.14 + r() * 0.72); x.beginPath(); x.ellipse(px, py, 18 + r() * 34, 26 + r() * 48, r() * 3, 0, 7); x.fill(); } for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(r() * w * 0.9 + w * 0.05, r() * h * 0.92 + h * 0.04, 3 + r() * 9, 0, 7); x.fill(); } }, 8);
      blot.wrapS = blot.wrapT = THREE.ClampToEdgeWrapping; blot.colorSpace = THREE.NoColorSpace;
      const goo = new THREE.MeshPhysicalMaterial({ color: theme.slick.color, roughness: theme.slick.rough, clearcoat: 1, clearcoatRoughness: 0.05, opacity: theme.slick.opacity, transparent: true, alphaMap: blot, bumpMap: PHONE ? null : blot, bumpScale: 3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 1.5 });
      for (const k of track.def.slicks) { const a = track.at(k.at[0]), L = (track.at(k.at[1]) - a + track.length) % track.length; this.add(patch(track, a - 1.5, a + L + 1.5, k.lat[0] - 0.8, k.lat[1] + 0.8, () => 0.05, 8), goo); }
      this.garbage.push(() => blot.dispose());
    }
    this.belts();
    for (const h of track.def.hazards ?? []) this.obstacles.push(this.hazard(h));
  }

  /** Builds one danger, and says how to move it. */
  private hazard(h: NonNullable<Track['def']['hazards']>[number]): (o: Obstacle, time: number) => void {
    const { track, theme } = this, body = new Toy(), base = theme.stand?.[h.look], g = new THREE.Group(); theme.obstacle[h.look](body);
    const m = toyMesh(body.geometry(0)); g.add(m); this.scene.add(g);
    const stand = (x: number, y: number, z: number, yaw: number): void => { if (!base) return; const t = new Toy(); base(t); const q = toyMesh(t.geometry(0)); q.position.set(x, y, z); q.rotation.y = yaw; this.scene.add(q); };
    if (h.kind === 'spray') {
      const a = track.at(h.at[0]), L = (track.at(h.at[1]) - a + track.length) % track.length, s = a + L / 2, i = track.index(s), out = track.w[i] + (h.from < 0 ? track.left[i] : track.right[i]) + (h.look === 'wave' ? 24 : base ? 7 : 4), p = track.point(s, h.from * out), y = track.landAt(p.x, p.z), yaw = p.yaw + (base ? (h.from * Math.PI) / 2 : 0);
      g.position.set(p.x, y, p.z); g.rotation.y = yaw; stand(p.x, y, p.z, yaw);
      if (h.look === 'wave') return this.wave(a, L, h.from, g);
      if (h.look !== 'fan') return () => undefined;
      m.position.y = 11; let last = 0;
      return (o, time) => { m.rotation.z += Math.min(0.1, Math.max(0, time - last)) * (3 + o.turn * 26); last = time; };
    }
    if (h.kind === 'stomp') {
      if (h.look !== 'hammer') return (o) => { g.position.set(o.x, o.y + o.turn, o.z); g.rotation.y = o.yaw; if (h.look === 'drop') { const q = o.turn < 0.4 ? 0.35 : 1; g.scale.set(2 - q, q, 2 - q); } };
      // The hammer swings on a post beside the road.
      const arm = 15, high = 5.7, side = Math.sign(h.lat) || 1, p = track.point(track.at(h.at), h.lat + side * arm), yaw = p.yaw + (side < 0 ? Math.PI : 0); m.position.set(arm, -high, 0);
      stand(p.x, p.y, p.z, yaw); g.position.set(p.x, p.y + high, p.z); g.rotation.order = 'YXZ';
      return (o) => { g.rotation.set(0, yaw, o.turn * 0.115); };
    }
    if (h.look === 'train') { const s = track.at(h.at), mid = track.point(s, 0), t = new Toy(); rails(t, h.reach * 2 + 13, (x) => { const p = track.point(s, x); return (Math.abs(x) > track.w[p.i] + 0.4 ? track.landAt(p.x, p.z) : p.y) - mid.y; }); const q = toyMesh(t.geometry(0)); q.position.set(mid.x, mid.y, mid.z); q.rotation.y = mid.yaw; this.scene.add(q); }
    return (o, time) => {
      g.position.set(o.x, o.y, o.z); g.rotation.set(0, o.yaw, 0);
      if (h.look === 'duck') m.rotation.set(0, Math.cos(time) > 0 ? -1.571 : 1.571, Math.sin(time * 5) * 0.08);
      else if (h.look === 'crab') { m.rotation.set(0, Math.PI, Math.sin(time * 15) * 0.09); m.position.y = Math.abs(Math.sin(time * 15)) * 0.22; }
      else if (h.look === 'train') m.position.y = Math.abs(Math.sin(o.turn * 3)) * 0.1; else if (h.look === 'spool' || h.look === 'tin') m.rotation.set(Math.PI / 2, 0, o.turn, 'ZXY'); else m.rotation.set(0, 0, o.turn);
    };
  }

  /** A thin sheet of sea that runs up over the road and drains away again. */
  private wave(from: number, long: number, side: number, bob: THREE.Object3D): (o: Obstacle, time: number) => void {
    const { track, theme, clock } = this, front = { value: 0 }, i = track.index(from + long / 2), w = track.w[i], out = w + 26, water = theme.water!;
    const m = new THREE.MeshPhysicalMaterial({ color: water.color, roughness: 0.08, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, envMapIntensity: 1.3 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { time: clock, front, waves: { value: waveTexture() }, size: { value: new THREE.Vector2(out + w + 2, long + 16) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vOn; uniform float time, front; uniform sampler2D waves; uniform vec2 size;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec2 at = vOn * size; vec4 a = texture2D(waves, at * .05 + vec2(time * .03, 0.)), b = texture2D(waves, at * .11 - vec2(time * .05, time * .02));
          float ends = smoothstep(0., .1, vOn.y) * smoothstep(1., .9, vOn.y), edge = front * size.x * 1.03 * (.35 + .65 * ends) + sin(at.y * .32 + time) * 1.1 + sin(at.y * .83 - time * 1.7) * .5 + (a.w - .5) * 2.4;
          float d = edge - at.x, wet = smoothstep(0., .25, d), lace = smoothstep(.16, .4, min(a.z, b.z) * 1.6 + .1) , foam = max(smoothstep(1.5, .1, d), smoothstep(7., 1., d) * lace);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), foam); diffuseColor.a = wet * mix(.5, .96, foam) * smoothstep(0., .04, front);`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4((a.x + b.x - 1.) * .5, 0., (a.y + b.y - 1.) * .5, 0.)).xyz);');
    };
    const mesh = this.add(patch(track, from - 8, from + long + 8, side * out, -side * (w + 2), (s, lat) => { const p = track.point(s, lat); return Math.abs(lat) > w + 1 ? Math.max(track.landAt(p.x, p.z), water.y) - p.y + 0.12 : 0.1; }, 16), m); mesh.renderOrder = 3;
    if (side > 0) (m as THREE.Material).side = THREE.BackSide;
    const y = Math.max(water.y, bob.position.y);
    return (o, time) => { front.value = o.turn; mesh.visible = o.turn > 0.01; bob.position.y = y + Math.sin(time * 1.6) * 0.3; bob.rotation.set(Math.sin(time * 1.3) * 0.12, 0.4, Math.sin(time * 1.1 + 1) * 0.12); };
  }

  /** Big things in their places, small ones scattered, and all of it merged into tiles that are skipped when out of view. */
  private scenery(rand: ReturnType<typeof rng>, id: TrackId): void {
    const { track, theme } = this, taken: [number, number, number][] = [], { x: LX, z: LZ } = track.def.land, tiles = new Map<string, Toy>();
    const put = (x: number, z: number, yaw: number, k: number, build: (t: Toy) => void, lift = 0, small = false): void => { const wide = small ? 48 : 80, key = `${small ? 'small ' : ''}${Math.floor(x / wide)},${Math.floor(z / wide)}`, g = new Toy(); build(g); g.size(k); (tiles.get(key) ?? tiles.set(key, new Toy()).get(key)!).join(g, [x, (theme.water && track.landAt(x, z) < theme.water.y ? theme.water.y - 0.7 : track.landAt(x, z)) + lift, z], [0, yaw, 0]); };
    const free = (x: number, z: number, r: number): boolean => Math.abs(x) + r < LX / 2 && Math.abs(z) + r < LZ / 2 && taken.every(([a, b, c]) => (a - x) ** 2 + (b - z) ** 2 > (c + r) ** 2) && track.clear(x, z, r * 0.92);
    if (id === 'tree') taken.push([...TREE_AT, 15]);
    for (const [model, x0, z0, yaw] of theme.place) {
      // The wanted spot, or the nearest one with room. A slightly smaller copy rather than none.
      search: for (const k of [1, 0.86, 0.72]) for (let d = 0; d < 26; d += 2) for (let q = 0; q < (d ? 12 : 1); q++) { const x = x0 + Math.sin(q * 0.524) * d, z = z0 + Math.cos(q * 0.524) * d; if (free(x, z, model.r * k)) { taken.push([x, z, model.r * k]); put(x, z, yaw, k, (t) => model.build(t, rand)); if (model.hot) this.steam.push([x, track.landAt(x, z) + model.hot * k, z]); break search; } }
    }
    const dry = (x: number, z: number): boolean => !theme.water || track.landAt(x, z) > theme.water.y + 0.5;
    this.crowd = new Crowd(this.scene, track, rand, free, (x, z, r) => taken.push([x, z, r]), dry);
    for (const [model, count] of theme.scatter) for (let n = 0, tries = 0; n < (PHONE ? Math.ceil(count * 0.6) : count) && tries < count * 40; tries++) {
      const s = rand() * track.length, side = rand() < 0.5 ? -1 : 1, i = track.index(s), k = rand.in(0.8, 1.15), p = track.point(s, side * (track.w[i] + 5 + model.r * k + rand() ** 2 * 30));
      if (theme.water?.shape === 'sea' && !dry(p.x, p.z)) continue;
      if (free(p.x, p.z, model.r * k)) { taken.push([p.x, p.z, model.r * k]); put(p.x, p.z, rand.in(0, 6.28), k, (t) => model.build(t, rand), 0, PHONE); n++; }
    }
    if (id === 'tree') { const t = new Toy(); fir(t, rand); this.add(t.geometry(0), vinyl).position.set(TREE_AT[0], 0, TREE_AT[1]); }
    if (id === 'sewing') { const p = track.point(track.at(12.55), -16); put(p.x, p.z, p.yaw + Math.PI, 1, machine); put(-60, 26, 1.0, 1, LAMP); }
    for (const [key, t] of tiles) { const m = this.add(t.geometry(0), vinyl, true); m.geometry.computeBoundingSphere(); if (key.startsWith('small')) this.small.push(m); }
    if (theme.lamp) { const l = new THREE.PointLight(theme.lamp.color, theme.lamp.power, 190, 1.7); l.position.set(...theme.lamp.at); this.scene.add(l); }
  }

  private grass(rand: ReturnType<typeof rng>, { many, hue }: NonNullable<Theme['grass']>): void {
    const { track, clock } = this, blades = 7, pos: number[] = [], tip: number[] = [], index: number[] = [];
    for (let b = 0; b < blades; b++) { const a = (b / blades) * 6.28 + 0.4, d = 0.12 + (b % 3) * 0.16, h = 0.9 + (b % 4) * 0.32, w = 0.085, lean = 0.36, cx = Math.sin(a) * d, cz = Math.cos(a) * d, o = pos.length / 3; for (const [k, ww] of [[0, 1], [0.5, 0.8], [1, 0]] as const) for (const s of ww ? [-1, 1] : [0]) { pos.push(cx + Math.cos(a) * w * ww * s + Math.sin(a) * lean * k * k, h * k, cz - Math.sin(a) * w * ww * s + Math.cos(a) * lean * k * k); tip.push(k); } index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1)); g.setIndex(index);
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.time = clock;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tip; varying float vTip; uniform float time;').replace('#include <begin_vertex>', `#include <begin_vertex>
        vTip = tip; vec3 at = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; transformed.xz += tip * tip * .16 * vec2(sin(time * 1.7 + at.x * .13 + at.z * .07), cos(time * 1.3 + at.z * .11));`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTip;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(.34, .42, .3), vec3(1.15, 1.2, .9), vTip);')
        // Blades are lit like the lawn they stand on, not as a hundred little mirrors.
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
    };
    const want = (PHONE ? 3200 : 11000) * many, tiles = new Map<string, THREE.Matrix4[]>();
    for (let k = 0, n = 0; n < want && k < want * 4; k++) {
      const s = rand() * track.length, i = track.index(s), side = rand() < 0.5 ? -1 : 1; if (track.kind[i]) continue;
      const edge = track.w[i] + (side < 0 ? track.left[i] : track.right[i]), out = rand() < 0.16 ? rand.in(track.w[i] + 0.6, edge) : edge + 1.4 + rand() ** 1.7 * 24, p = track.point(s, side * out);
      if (out > edge && !track.clear(p.x, p.z, 0.2)) continue;
      const y = track.landAt(p.x, p.z); if (this.theme.water && y < this.theme.water.y + (many < 1 ? 1.6 : 0.4)) continue;
      const big = out < edge ? rand.in(0.35, 0.6) : rand.in(0.75, 1.7), key = `${Math.floor(p.x / 48)},${Math.floor(p.z / 48)}`;
      (tiles.get(key) ?? tiles.set(key, []).get(key)!).push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, y - 0.05, p.z), new THREE.Quaternion().setFromEuler(eul.set(0, rand.in(0, 6.28), 0)), new THREE.Vector3(big, big * rand.in(0.8, 1.3), big))); n++;
    }
    for (const list of tiles.values()) { const mesh = new THREE.InstancedMesh(g, m, list.length); list.forEach((q, k) => { mesh.setMatrixAt(k, q); mesh.setColorAt(k, col.setHSL(hue + rand.in(-0.03, 0.03), rand.in(0.42, 0.6), rand.in(0.3, 0.42))); }); mesh.receiveShadow = true; mesh.computeBoundingSphere(); this.scene.add(mesh); this.garbage.push(() => mesh.dispose()); }
    this.garbage.push(() => { g.dispose(); m.dispose(); });
  }

  private water(w: NonNullable<Theme['water']>): void {
    const { clock, track } = this, { x, z } = track.def.land, sea = w.shape === 'sea';
    const m = new THREE.MeshPhysicalMaterial({ color: w.color, roughness: 0.06, transparent: true, opacity: w.clear, envMapIntensity: 1.4, depthWrite: false });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { time: clock, waves: { value: waveTexture() }, deep: { value: new THREE.Color(w.deep) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt;' + (sea ? ' attribute float depth; varying float vDeep; uniform float time;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position.xz;' + (sea ? ' vDeep = depth; transformed.y += min(1., max(0., depth) * .2) * (sin(position.x * .07 + time * 1.1) + sin(position.z * .11 - time * .9)) * .16;' : ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vAt; uniform float time; uniform sampler2D waves; uniform vec3 deep;' + (sea ? ' varying float vDeep;' : ''))
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec4 a = texture2D(waves, vAt * .028 + vec2(time * .014, time * .01)), b = texture2D(waves, vAt * .061 - vec2(time * .02, -time * .012));
          diffuseColor.rgb = mix(deep, diffuseColor.rgb, .45 + .55 * a.w) + vec3(.5, .75, .7) * min(a.z, b.z) * 1.1;${sea ? `
          // Clear in the shallows, with lines of foam that come in and fade.
          float in1 = fract(time * .11), line = vDeep + (a.w - .5) * .9, surf = smoothstep(.34, .0, abs(line - (1. - in1) * 3.2)) * in1 * smoothstep(1., .8, in1), lip = smoothstep(.42, .05, line + sin(time * .7) * .12);
          float foam = clamp(max(surf, lip) * smoothstep(.2, .5, a.w + b.w * .5), 0., 1.);
          diffuseColor.rgb = mix(mix(vec3(.45, .86, .8), diffuseColor.rgb, smoothstep(0., 5., vDeep)), vec3(1.), foam); diffuseColor.a = mix(mix(.42, diffuseColor.a, smoothstep(0., 3.5, vDeep)), .95, foam);` : ''}`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4((a.x + b.x - 1.) * .85, 0., (a.y + b.y - 1.) * .85, 0.)).xyz);');
    };
    const shape = (): THREE.BufferGeometry => {
      if (w.shape === 'tub') return new THREE.PlaneGeometry(x * 1.25, z * 1.25).rotateX(-Math.PI / 2);
      if (w.shape === 'pond') return new THREE.CircleGeometry(1, 40).scale(50, 31, 1).translate(-4, 62, 0).rotateX(-Math.PI / 2);
      // Close cells near the shore, long ones out to the horizon. Each corner knows how deep it is there.
      const xs: number[] = [-640, -420, -280, -200], zs: number[] = [-640, -430, -290, -200, -160]; for (let v = -x / 2; v <= x / 2; v += 5) xs.push(v); xs.push(200, 280, 420, 640); for (let v = -z / 2; v <= 0; v += 3) zs.push(v);
      const pos: number[] = [], depth: number[] = [], idx: number[] = [], n = xs.length;
      zs.forEach((b, r) => xs.forEach((a, c) => { const inside = Math.abs(a) <= x / 2 && b >= -z / 2; pos.push(a, 0, b); depth.push(inside ? w.y - track.landAt(a, b) : b < -96 ? 9 : w.y - (this.theme.beyond?.(a, b, 2) ?? 0)); if (r + 1 < zs.length && c + 1 < n) { const k = r * n + c; idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); } }));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('depth', new THREE.Float32BufferAttribute(depth, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
    };
    const mesh = this.add(shape(), m); mesh.position.y = w.y; mesh.renderOrder = 2;
    if (w.shape !== 'tub') return;
    // The side of the bath: a tall white wall with a rolled rim, all the way round.
    const N = 96, prof: [number, number][] = [[0, -9], [3, 0], [6, 11], [8, 17], [11, 19.4], [15, 19.4], [18, 17.4]], pos: number[] = [], idx: number[] = [];
    for (let k = 0; k <= N; k++) { const a = (k / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.55; for (const [o, y] of prof) pos.push(q(c) * (x / 2 + 6 + o), y, q(s) * (z / 2 + 6 + o)); if (k < N) for (let j = 0; j + 1 < prof.length; j++) { const u = k * prof.length + j, v = u + prof.length; idx.push(u, v, u + 1, u + 1, v, v + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    this.add(g, new THREE.MeshStandardMaterial({ color: 0xf1f5f3, roughness: 0.16, side: THREE.DoubleSide }));
  }

  private gate(): void {
    const { track, theme } = this, p = track.point(0), w = track.w[0] + 2.2, t = new Toy(), [a, b] = theme.gate;
    // Two giant pencils hold up a banner.
    for (const s of [-1, 1]) t.cyl(0.62, 0.62, 10.5, s < 0 ? 0xd9483b : 0x3f9fc6, { p: [s * w, 5.6, 0], f: PAINT }, 6).cone(0.62, 1.5, 0xe9c48a, { p: [s * w, 11.6, 0], f: WOOD }, 6).cone(0.2, 0.5, 0x2a211c, { p: [s * w, 12.14, 0], f: MATTE }, 6).cyl(0.66, 0.66, 0.9, 0xd9b04a, { p: [s * w, 0.9, 0], f: METAL }, 18).cyl(0.6, 0.6, 0.6, 0xf08fb4, { p: [s * w, 0.3, 0], f: SATIN }, 18);
    for (let k = 0; k < 15; k++) { const u = (k / 14) * 2 - 1, y = 6.7 + u * u * 1.0; t.plate([[-0.5, 0], [0.5, 0], [0, -1.15]], 0.06, k % 2 ? a : b, { p: [u * (w - 0.7), y, 0], f: CLOTH }, 0.02); }
    const g = this.add(t.geometry(0.2), vinyl, true); g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw;
    const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;
    const map = painted(1024, 160, (x) => { x.fillStyle = hex(a); x.fillRect(0, 0, 1024, 160); x.strokeStyle = hex(b); x.lineWidth = 5; x.setLineDash([18, 12]); x.strokeRect(14, 14, 996, 132); x.fillStyle = hex(b); x.font = "400 104px Shrikhand, 'Arial Black', serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Crumb Rally', 512, 86); });
    const banner = new THREE.PlaneGeometry(w * 2 - 1.2, 2.5, 24, 1), pos = banner.attributes.position; for (let i = 0; i < pos.count; i++) { const u = pos.getX(i) / (w - 0.6); pos.setY(i, pos.getY(i) + u * u * 1.0); }
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
    for (const s of [0, Math.PI]) { const mesh = this.add(banner, m, !s); mesh.position.set(p.x, p.y + 8.0, p.z); mesh.rotation.y = p.yaw + s; mesh.translateZ(0.06); }
  }

  /** The sweets and crumbs belong to a race, so they are made when one starts. */
  stock(race: Race): void {
    for (const m of [this.sweets, this.crumbs]) if (m) { this.scene.remove(m); m.dispose(); }
    this.sweets = this.crumbs = null;
    if (race.boxes.length) {
      const t = new Toy(); t.ball(0.78, 0xffffff, { f: GLOSS }, 20).ball(0.8, 0xe2324a, { s: [1.005, 0.3, 1.005], f: GLOSS }, 20);
      for (const s of [-1, 1]) t.cone(0.62, 0.85, 0xffd9e0, { p: [s * 1.14, 0, 0], r: [0, 0, s * Math.PI / 2], s: [1, 1, 0.5], f: GLOSS }, 9).cone(0.3, 0.4, 0xe2324a, { p: [s * 0.86, 0, 0], r: [0, 0, -s * Math.PI / 2], f: GLOSS }, 9);
      this.sweets = new THREE.InstancedMesh(t.geometry(0), vinyl, race.boxes.length);
      race.boxes.forEach((_, k) => this.sweets!.setColorAt(k, col.setHex([0xffffff, 0xffe28a, 0xa8e0ff, 0xc8f0a8, 0xf3b8ff][k % 5])));
    }
    const c = new Toy(); c.add(new THREE.DodecahedronGeometry(0.38, 0), 0xe8962e, { s: [1.2, 0.85, 1], f: [0.6, 0, 0.4, 4] }).add(new THREE.DodecahedronGeometry(0.2, 0), 0xffc65a, { p: [0.3, 0.17, 0.1], f: [0.6, 0, 0.4, 4] }).ball(0.08, 0x5a2e12, { p: [-0.16, 0.22, 0.26], f: CRUMB }, 6);
    this.crumbs = new THREE.InstancedMesh(c.geometry(0), vinyl, race.crumbs.length);
    for (const m of [this.sweets, this.crumbs]) if (m) { m.castShadow = true; m.frustumCulled = false; this.scene.add(m); }
  }

  /** For slow phones: the lowest picture quality also draws fewer shapes, not only fewer pixels. */
  thin(on: boolean): void { this.sight = on ? 55 : 105; for (const o of [...this.row, ...this.crowd.meshes]) o.castShadow = !on; }

  update(race: Race | null, time: number, focus: THREE.Vector3): void {
    this.clock.value = time;
    const { sun, theme } = this, cell = (this.reach * 2) / sun.shadow.mapSize.x * 8;
    vec.set(Math.round(focus.x / cell) * cell, Math.round(focus.y / cell) * cell, Math.round(focus.z / cell) * cell);
    sun.target.position.copy(vec); sun.position.set(...theme.sun.from).add(vec);
    const dt = clamp(time - this.last, 0, 0.1), cars = race?.cars ?? []; this.last = time; if (dt) { this.crowd.update(dt, cars, focus); this.flock?.update(dt, cars); }
    for (const m of this.small) { const { center: c, radius: r } = m.geometry.boundingSphere!; m.visible = Math.hypot(c.x - focus.x, c.z - focus.z) < this.sight + r; }
    if (!race) return;
    const spin = (list: Race['boxes'], mesh: THREE.InstancedMesh | null, lift: number, tilt: number, bob: number): void => {
      if (!mesh) return;
      list.forEach((p, k) => { const s = p.off > 0 ? Math.max(0, 1 - p.off * 4) : 1; mesh.setMatrixAt(k, mat4.compose(vec.set(p.x, p.y + lift + Math.sin(time * 2.4 + k) * bob, p.z), quat.setFromEuler(eul.set(tilt, time * 1.8 + k * 0.7, tilt)), one.set(s, s, s))); });
      one.set(1, 1, 1); mesh.instanceMatrix.needsUpdate = true;
    };
    spin(race.boxes, this.sweets, 1.35, 0.35, 0.16); spin(race.crumbs, this.crumbs, 0.75, 0.2, 0.08);
    race.obstacles.forEach((o, k) => this.obstacles[k]?.(o, time));
  }
  dispose(): void { for (const f of this.garbage) f(); this.crowd.dispose(); this.flock?.dispose(); this.sweets?.dispose(); this.crumbs?.dispose(); this.sun.dispose(); }
}
