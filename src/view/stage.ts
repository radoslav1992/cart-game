import * as THREE from 'three';
import type { Car } from '../sim/car';
import type { RacerId } from '../sim/config';
import { clamp, ease, lerp, wrap } from '../sim/math';
import type { Race, Thing } from '../sim/race';
import { carModel, type CarModel } from './cars';
import { BUBBLE, CRUMB, DROP, GLOW, PUFF, RING, Skids, SPARK, Specks, STAR } from './effects';
import { cork, jam, marble, wasp } from './things';
import { toyMesh, vinyl } from './Toy';
import type { World } from './world';

/** Where everything was one step ago, so that pictures between two steps are smooth. */
interface Pose { x: number; y: number; z: number; yaw: number }
interface Rig { model: CarModel; was: Pose; flames: THREE.Mesh; bubble: THREE.Mesh; cork: THREE.Mesh; roll: number; pitch: number; squash: number; dip: number; slide: number; look: number; spin: number; flip: number;
  /** Which way the driver looks at someone, and for how long still. */
  glance: number; at: number; watch: number; lean: number }
/** Colours of the three drift boosts. */
export const LEVELS = [0xffe9a8, 0x18a4ff, 0xff8410, 0xff2c9c];
const at = (c: Car, side: number, up: number, ahead: number): [number, number, number] => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); return [c.x + k * side + s * ahead, c.y + up, c.z - s * side + k * ahead]; };

/** The cars and whatever flies between them. */
export class Stage {
  readonly specks = new Specks(); readonly skids = new Skids();
  readonly sprites = new THREE.Group();
  private group = new THREE.Group(); private rigs: Rig[] = []; private flying = new Map<number, THREE.Mesh>(); private race: Race | null = null;
  private ghosts: CarModel[] = []; private shown: CarModel | null = null; private shownAge = 0; private airTick = 0; private time = 0;
  private flameGeo: THREE.BufferGeometry; private flameMat: THREE.ShaderMaterial; private bubbleMat: THREE.ShaderMaterial; private bubbleGeo = new THREE.SphereGeometry(2.1, 32, 20); private corkGeo: THREE.BufferGeometry;
  private shapes: Record<Thing['kind'], THREE.BufferGeometry>; private clock = { value: 0 };

  constructor(private world: World) {
    this.sprites.add(this.specks.mesh); world.scene.add(this.group, this.skids.mesh);
    this.flameGeo = new THREE.ConeGeometry(0.24, 1.7, 12, 6, true).rotateX(-Math.PI / 2).translate(0, 0, -0.8);
    this.flameMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { time: this.clock },
      vertexShader: 'varying float d; uniform float time; void main() { vec3 p = position; d = clamp(-p.z / 1.6, 0., 1.); p.xy *= 1. + sin(p.z * 9. + time * 44.) * .18 * d; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
      fragmentShader: 'varying float d; void main() { vec3 c = mix(vec3(1.5, 1.3, .8), vec3(1.4, .35, .1), d); gl_FragColor = vec4(c, (1. - d) * .85);\n#include <colorspace_fragment>\n}' });
    this.bubbleMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: this.clock },
      vertexShader: 'varying vec3 n, v; uniform float time; void main() { vec3 p = position * (1. + sin(position.y * 3. + time * 5.) * .018); vec4 m = modelViewMatrix * vec4(p, 1.); n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
      fragmentShader: 'varying vec3 n, v; uniform float time; void main() { float f = pow(1. - abs(dot(n, v)), 2.2); vec3 c = .6 + .4 * cos(6.28 * (vec3(0., .33, .67) + f * 1.3 + n.y * .4 + time * .06)); float s = pow(max(dot(n, normalize(vec3(-.4, .7, .5))), 0.), 60.); gl_FragColor = vec4(c + s, f * .75 + s + .05);\n#include <colorspace_fragment>\n}' });
    this.corkGeo = cork().geometry(0);
    this.shapes = { marble: marble().geometry(0), wasp: wasp().geometry(0), jam: jam().geometry(0) };
  }

  enter(race: Race, ghosts: { racer: RacerId; color: number; spoon: number | null }[]): void {
    this.leave(); this.race = race; this.world.stock(race);
    for (const c of race.cars) {
      const model = carModel(c.racer), flames = new THREE.Mesh(this.flameGeo, this.flameMat), bubble = new THREE.Mesh(this.bubbleGeo, this.bubbleMat), stopper = toyMesh(this.corkGeo);
      const both = new THREE.Group(); for (const p of model.pipes) { const f = flames.clone(); f.position.set(...p); both.add(f); } flames.geometry = new THREE.BufferGeometry(); flames.add(both); flames.renderOrder = 4;
      bubble.position.y = 1; bubble.renderOrder = 4; model.body.add(flames, stopper); model.group.add(bubble); this.group.add(model.group);
      this.rigs.push({ model, was: { x: c.x, y: c.y, z: c.z, yaw: c.yaw }, flames, bubble, cork: stopper, roll: 0, pitch: 0, squash: 0, dip: 0, slide: 0, look: 0, spin: 0, flip: 0, glance: 0, at: -1, watch: Math.random() * 2, lean: 0 });
    }
    this.ghosts = ghosts.map(({ racer, color, spoon }) => {
      const g = carModel(racer), m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: spoon === null ? 0.24 : 0.4, depthWrite: false });
      g.group.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) { q.material = m; q.castShadow = false; q.renderOrder = 3; } }); this.group.add(g.group); g.group.visible = false; return g;
    });
  }
  leave(): void { this.group.clear(); this.rigs = []; this.flying.clear(); this.ghosts = []; this.shown = null; this.specks.clear(); this.skids.clear(); this.race = null; }

  /** One car alone on the road, to be looked at. */
  show(racer: RacerId, p: { x: number; y: number; z: number; yaw: number }): void {
    if (this.race) this.leave();
    this.group.clear(); this.shown = carModel(racer); this.shown.group.position.set(p.x, p.y, p.z); this.shown.group.rotation.y = p.yaw; this.group.add(this.shown.group); this.shownAge = 0;
  }
  confetti(p: { x: number; y: number; z: number }): void { for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, d = Math.random() * 7; this.specks.add({ x: p.x + Math.cos(a) * d, y: p.y + 8 + Math.random() * 2, z: p.z + Math.sin(a) * d, vx: (Math.random() - 0.5) * 2, vy: -1, vz: (Math.random() - 0.5) * 2, size: 0.2 + Math.random() * 0.14, life: 3.2, color: [0xd9483b, 0xf0c23e, 0x3f9fc6, 0x67a83c, 0xffffff][i % 5], kind: CRUMB, fall: 1.4, drag: 0.3, spin: 7 }); } }

  /** Call before each step of the race. */
  remember(): void { this.race?.cars.forEach((c, i) => { const w = this.rigs[i].was; w.x = c.x; w.y = c.y; w.z = c.z; w.yaw = c.yaw; }); }
  /** Where a car is drawn, `mix` of the way from the last step to this one. */
  pose(i: number, mix: number): Pose { const c = this.race!.cars[i], w = this.rigs[i].was; return Math.abs(c.x - w.x) + Math.abs(c.z - w.z) > 6 ? { x: c.x, y: c.y, z: c.z, yaw: c.yaw } : { x: lerp(w.x, c.x, mix), y: lerp(w.y, c.y, mix), z: lerp(w.z, c.z, mix), yaw: w.yaw + wrap(c.yaw - w.yaw) * mix }; }
  setGhost(n: number, p: [number, number, number, number] | null): void { const g = this.ghosts[n]?.group; if (!g) return; g.visible = !!p; if (p) { g.position.set(p[0], p[1], p[2]); g.rotation.y = p[3]; } }

  update(dt: number, mix: number, camera: THREE.Camera): void {
    const race = this.race; this.time += dt; this.clock.value = this.time;
    if (race) {
      race.cars.forEach((c, i) => this.car(c, this.rigs[i], this.pose(i, mix), dt));
      const seen = new Set<number>();
      for (const t of race.things) {
        let m = this.flying.get(t.id); seen.add(t.id);
        if (!m) { m = toyMesh(this.shapes[t.kind], vinyl); this.flying.set(t.id, m); this.group.add(m); }
        m.position.set(t.x, t.y, t.z);
        if (t.kind === 'marble') { m.rotation.x += Math.hypot(t.vx, t.vz) * dt * 1.2; m.rotation.y = Math.atan2(t.vx, t.vz); m.rotation.order = 'YXZ'; }
        else if (t.kind === 'wasp') { m.rotation.set(0.12, Math.atan2(t.vx, t.vz), Math.sin(this.time * 14) * 0.12, 'YXZ'); if (Math.random() < 0.5) this.specks.add({ x: t.x, y: t.y, z: t.z, size: 0.4, life: 0.35, color: 0xffd070, kind: GLOW, bright: 0.9 }); }
        else m.scale.setScalar(Math.min(1, 0.3 + t.age * 3));
      }
      for (const [id, m] of this.flying) if (!seen.has(id)) { this.group.remove(m); this.flying.delete(id); }
      this.happenings(race); this.hazards(race);
    }
    if (this.shown) { // Dropped onto the road, it bounces once and settles.
      const t = (this.shownAge += dt), h = t < 0.22 ? 1 - (t / 0.22) ** 2 : 0, w = Math.exp(-(t - 0.22) * 7) * Math.sin((t - 0.22) * 22) * (t > 0.22 ? 0.16 : 0);
      this.shown.tilt.position.y = h * 2.6; this.shown.tilt.scale.set(1 + w * 0.6, 1 - w, 1 + w * 0.6); this.shown.head.rotation.y = Math.sin(this.time * 0.9) * 0.35; this.shown.head.rotation.z = Math.sin(this.time * 1.3) * 0.05;
      for (const f of this.shown.front) f.rotation.y = Math.sin(this.time * 0.9) * 0.3;
    }
    this.air(dt, camera);
    this.specks.update(dt, camera); this.skids.update(this.time);
  }

  private car(c: Car, r: Rig, p: Pose, dt: number): void {
    const { model: m } = r, speed = c.speed, { specks } = this;
    const gone = c.lost > 1.15 && c.lost < 1.5; m.group.visible = !gone;
    m.group.position.set(p.x, p.y, p.z);
    r.slide = lerp(r.slide, c.drift * 0.3, ease(9, dt));
    r.spin = c.spin > 0 ? (1.15 - c.spin) / 1.15 * Math.PI * 4 : 0;
    r.flip = c.trick > 0 ? Math.min(1, c.trick * 1.9) * Math.PI * 2 : 0;
    m.group.rotation.y = p.yaw - r.slide + r.spin;
    m.tilt.rotation.set(-c.pitch, 0, -c.roll, 'YXZ');
    r.roll = lerp(r.roll, c.steer * clamp(Math.abs(speed) / 26) * (c.drift ? 0.17 : 0.085), ease(10, dt));
    r.pitch = lerp(r.pitch, c.boost > 0 ? -0.1 : c.input.brake ? 0.06 : 0, ease(7, dt));
    r.squash *= Math.exp(-9 * dt); r.dip += dt;
    const flat = c.squash > 0 ? Math.min(1, (1.5 - c.squash) * 12, c.squash * 4) : 0, bob = Math.sin(this.time * 34 + c.id) * 0.012 * (0.4 + Math.min(1, Math.abs(speed) / 20)), s = 1 - r.squash * 0.28 - flat * 0.72;
    m.body.position.y = bob; m.body.rotation.set(r.pitch - r.flip * 0, r.flip, r.roll);
    m.tilt.scale.set(1 + (1 - s) * 0.45, s, 1 + (1 - s) * 0.45);
    m.wheels.forEach((w) => { w.rotation.x += (speed / m.r) * dt; });
    for (const f of m.front) f.rotation.y = -c.steer * 0.42 - (c.drift ? c.drift * -0.3 : 0);
    // Now and then a driver looks at whoever is beside them.
    if ((r.watch -= dt) < 0) {
      if (r.at >= 0) { r.at = -1; r.watch = 0.7 + Math.random() * 2; }
      else { let best = 11; for (const o of this.race!.cars) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (o !== c && !o.lost && d < best) { best = d; r.at = o.id; } } r.watch = r.at < 0 ? 0.3 : 0.6 + Math.random() * 0.8; }
    }
    const other = r.at >= 0 && !c.drift && !c.helpless ? this.race!.cars[r.at] : null, side = other ? clamp(wrap(Math.atan2(other.x - c.x, other.z - c.z) - p.yaw), -1.5, 1.5) : 0;
    r.glance = lerp(r.glance, side, ease(9, dt)); r.look = lerp(r.look, -c.steer * 0.42 - c.drift * 0.22, ease(8, dt)); r.lean = lerp(r.lean, c.boost > 0 ? -0.34 : c.input.brake ? 0.22 : 0, ease(8, dt));
    // Dizzy after a spin, and up and down with joy after a good finish.
    const dizzy = c.spin > 0 || c.squash > 0 ? 1 : 0, joy = c.done && c.rank <= 3 ? Math.abs(Math.sin(this.time * 7 + c.id)) : 0;
    m.head.rotation.set(c.sneeze > 0 ? Math.max(0, Math.sin(c.sneeze * 9)) * 0.55 : Math.sin(this.time * 2 + c.id) * 0.03 + r.lean + dizzy * Math.sin(this.time * 15) * 0.25, r.look * (1 - Math.min(1, Math.abs(r.glance))) + r.glance, -c.steer * 0.1 + dizzy * Math.cos(this.time * 15) * 0.3);
    m.head.position.set(...m.neck); m.head.position.y += bob * 2 - r.squash * 0.05 + joy * 0.22;
    const hot = c.boost > 0 || c.cork > 0; r.flames.visible = hot; r.flames.scale.setScalar(1); if (hot) r.flames.children[0].children.forEach((f) => f.scale.set(1, 1, 0.8 + Math.random() * 0.5));
    r.cork.visible = c.cork > 0;
    r.bubble.visible = c.bubble > 0 || (c.lost > 0 && c.lost <= 1.15); if (r.bubble.visible && c.bubble > 0 && c.bubble < 1.5) r.bubble.visible = Math.sin(this.time * 24) > -0.3;
    // A car that cannot be hit for a moment flickers.
    if (c.safe > 0 && !c.cork) m.tilt.visible = Math.sin(this.time * 38) > -0.4; else m.tilt.visible = true;

    const wet = c.ground.slick, moving = c.grounded && Math.abs(speed) > 5;
    for (const k of [0, 1]) {
      const key = c.id * 2 + k, [sx, , sz] = m.rear[k], w = at(c, sx, 0.06, sz);
      if (moving && (c.drift || c.spin > 0) && c.ground.surface === 'road') this.skids.draw(key, w[0], w[1] - 0.02, w[2], p.yaw - r.slide, this.time); else this.skids.lift(key);
      if (c.drift && moving) {
        if (c.level) {
          for (let q = 0; q < 3; q++) { const back = -speed * 0.22; specks.add({ x: w[0], y: w[1] + 0.12, z: w[2], vx: Math.sin(p.yaw) * back + (Math.random() - 0.5) * 8, vy: 2.5 + Math.random() * 6, vz: Math.cos(p.yaw) * back + (Math.random() - 0.5) * 8, size: 0.34 + c.level * 0.07, life: 0.2 + Math.random() * 0.26, color: LEVELS[c.level], kind: SPARK, fall: 26, bright: 0.25 }); }
          specks.add({ x: w[0], y: w[1] + 0.25, z: w[2], size: 1.3 + c.level * 0.35 + Math.random() * 0.5, life: 0.09, color: LEVELS[c.level], kind: GLOW, bright: 0.45 });
        }
        if (Math.random() < 0.6) specks.add({ x: w[0], y: w[1] + 0.2, z: w[2], vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random(), vz: (Math.random() - 0.5) * 2, size: 0.6, grow: 2.2, life: 0.5, color: c.level ? LEVELS[c.level] : 0xffffff, alpha: 0.3, kind: PUFF, drag: 1 });
      }
      if (moving && c.ground.surface === 'side' && Math.random() < 0.5) this.dirt(w, speed, p.yaw);
      if (moving && wet && Math.random() < 0.6) specks.add({ x: w[0], y: w[1] + 0.1, z: w[2], vx: (Math.random() - 0.5) * 5, vy: 3 + Math.random() * 3, vz: (Math.random() - 0.5) * 5, size: 0.24, life: 0.5, color: this.world.theme.slick.color, kind: wet === 'soap' ? BUBBLE : DROP, fall: wet === 'soap' ? -1 : 16 });
    }
    if (c.cork > 0) for (let q = 0; q < 2; q++) { const w = at(c, (Math.random() - 0.5) * 0.8, 0.9, -2.8); specks.add({ x: w[0], y: w[1], z: w[2], vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.2) * 5, vz: (Math.random() - 0.5) * 6, size: 0.3 + Math.random() * 0.4, life: 0.6, color: 0xfff1c8, kind: BUBBLE, fall: -2 }); }
    else if (c.boost > 0 && Math.random() < 0.7) { const w = at(c, (Math.random() - 0.5) * 1.2, 0.5, -1.9); specks.add({ x: w[0], y: w[1], z: w[2], vy: 0.6, size: 0.5, grow: -0.6, life: 0.4, color: 0xffb648, kind: GLOW, bright: 0.9, alpha: 0.8 }); }
    if (c.sneeze > 0 && Math.random() < 0.2) { const w = at(c, 0, 1.7, 1.1); specks.add({ x: w[0], y: w[1], z: w[2], vx: Math.sin(p.yaw) * (speed + 7), vz: Math.cos(p.yaw) * (speed + 7), vy: 1, size: 0.5, grow: 2, life: 0.4, color: 0x8a7a66, alpha: 0.6, kind: PUFF, drag: 2 }); }
    if (c.stall > 0 && Math.random() < 0.5) { const w = at(c, 0, 0.9, -1.8); specks.add({ x: w[0], y: w[1], z: w[2], vy: 2.4, size: 0.9, grow: 1.8, life: 0.8, color: 0x4a4340, alpha: 0.6, kind: PUFF }); }
  }
  private dirt(w: [number, number, number], speed: number, yaw: number): void {
    const [color, kind] = { dust: [0xd9a566, CRUMB], pollen: [0x7fb04a, CRUMB], bubble: [0xffffff, BUBBLE], glow: [0xb9a8e0, PUFF], sand: [0xe6c78c, CRUMB], shavings: [0xe8c48c, CRUMB], needles: [0x3a8a50, CRUMB] }[this.world.theme.air];
    this.specks.add({ x: w[0], y: w[1] + 0.15, z: w[2], vx: -Math.sin(yaw) * speed * 0.15 + (Math.random() - 0.5) * 4, vy: 3 + Math.random() * 3, vz: -Math.cos(yaw) * speed * 0.15 + (Math.random() - 0.5) * 4, size: kind === CRUMB ? 0.14 + Math.random() * 0.14 : 0.4, life: 0.5, color, kind, fall: kind === CRUMB ? 20 : 1, spin: 8 });
  }

  /** Bursts for things that just took place. The sounds read the same list. */
  private happenings(race: Race): void {
    const { specks } = this;
    const burst = (e: { x: number; y: number; z: number }, n: number, speed: number, s: Partial<{ size: number; life: number; color: number | number[]; kind: number; fall: number; bright: number; up: number; grow: number; alpha: number }>): void => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = speed * (0.4 + Math.random() * 0.6), c = s.color ?? 0xffffff; specks.add({ x: e.x, y: e.y + 0.6, z: e.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (s.up ?? speed * 0.7) * (0.4 + Math.random() * 0.8), size: (s.size ?? 0.3) * (0.7 + Math.random() * 0.6), life: (s.life ?? 0.6) * (0.7 + Math.random() * 0.6), color: Array.isArray(c) ? c[i % c.length] : c, kind: s.kind ?? CRUMB, fall: s.fall ?? 18, bright: s.bright ?? 0, spin: 9, grow: s.grow ?? 0, alpha: s.alpha ?? 1 }); } };
    for (const e of race.events) {
      const r = e.car >= 0 ? this.rigs[e.car] : null;
      if (e.kind === 'land' && r) { r.squash = clamp(e.n / 20, 0.2, 1); burst({ ...e, y: e.y - 0.4 }, 9, 5, { kind: PUFF, size: 0.8, grow: 2, color: 0xffffff, alpha: 0.4, fall: 0, up: 1.2, life: 0.5 }); }
      else if (e.kind === 'boost') burst(e, 12, 7, { kind: SPARK, size: 0.3, color: LEVELS[Math.min(3, e.n)] ?? 0xffd070, bright: 0.9, life: 0.35 });
      else if (e.kind === 'level') specks.add({ x: e.x, y: e.y + 0.3, z: e.z, size: 1.2, grow: 9, life: 0.3, color: LEVELS[e.n], kind: RING, bright: 0.8, alpha: 0.7 });
      else if (e.kind === 'wall') burst(e, Math.min(12, e.n), 6, { kind: SPARK, color: 0xfff0c0, bright: 0.7, size: 0.24, life: 0.35 });
      else if (e.kind === 'bump') burst(e, 5, 5, { kind: STAR, color: [0xffe28a, 0xffffff], size: 0.45, life: 0.45, fall: 6 });
      else if (e.kind === 'spin' || e.kind === 'squash') { burst(e, 14, 8, { kind: STAR, color: [0xffe28a, 0xffffff, 0xff8a5a], size: 0.6, life: 0.8 }); if (r) r.squash = 0.8; }
      else if (e.kind === 'pop') { burst(e, 16, 7, { kind: BUBBLE, color: 0xe8fbff, size: 0.35, fall: 2, life: 0.6 }); specks.add({ x: e.x, y: e.y + 1, z: e.z, size: 3.6, grow: 8, life: 0.25, color: 0xe8fbff, kind: RING, alpha: 0.7 }); }
      else if (e.kind === 'box') burst({ ...e, y: e.y + 0.8 }, 14, 7, { color: [0xe2324a, 0xffffff, 0xffe28a, 0xa8e0ff], size: 0.3, life: 0.7 });
      else if (e.kind === 'crumb') burst({ ...e, y: e.y + 0.3 }, 5, 3.4, { kind: GLOW, color: 0xffc65a, bright: 0.9, size: 0.4, life: 0.35, fall: 3 });
      else if (e.kind === 'shatter') burst(e, e.n ? 14 : 4, e.n ? 8 : 4, { color: [0xb0142c, 0xffd9a0, 0x9fdcec], size: 0.28, life: 0.6 });
      else if (e.kind === 'stomp') burst({ ...e, y: e.y - 0.4 }, 14, 9, this.world.theme.air === 'bubble' ? { kind: DROP, color: 0x9fe4f2, size: 0.4, life: 0.7, up: 8 } : { kind: PUFF, color: 0xffffff, size: 1, grow: 2, alpha: 0.45, fall: 0, up: 1, life: 0.6 });
      else if (e.kind === 'lost' && this.world.theme.water) { const y = this.world.theme.water.y; burst({ ...e, y }, 26, 7, { kind: DROP, color: 0xd9f6fa, size: 0.5, life: 0.9, up: 12 }); }
      else if (e.kind === 'finish') burst({ ...e, y: e.y + 3 }, 60, 12, { color: [0xd9483b, 0xf0c23e, 0x3f9fc6, 0x67a83c, 0xffffff], size: 0.34, life: 2.2, fall: 5, up: 10 });
    }
  }
  private hazards(race: Race): void {
    for (const h of race.obstacles) if (h.def.kind === 'spray' && h.turn > 0.05) {
      if (h.def.look === 'fan') { this.blow(race.track, h.def, h.turn); continue; }
      if (h.def.look === 'snow') { this.flurry(race.track, h.def, h.turn); continue; }
      if (h.def.look === 'wave') { if (Math.random() < 0.8) { const { track } = race, a = track.at(h.def.at[0]), p = track.point(a + Math.random() * (track.at(h.def.at[1]) - a), h.def.from * (track.w[track.index(a)] + 1) * (1 - 2 * Math.min(1, h.turn))); this.specks.add({ x: p.x, y: p.y + 0.3, z: p.z, vx: (Math.random() - 0.5) * 3, vz: 3, vy: 2 + Math.random() * 3, fall: 14, size: 0.24, life: 0.5, color: 0xffffff, kind: DROP, alpha: 0.8 }); } continue; }
      const { track } = race, a = track.at(h.def.at[0]), L = track.at(h.def.at[1]) - a, side = h.def.from, i = track.index(a + L / 2), p = track.point(a + L / 2, side * (track.w[i] + 7));
      for (let k = 0; k < 7; k++) { const q = track.point(a + Math.random() * L, -side * track.w[i] * (Math.random() * 1.6 - 0.6)), T = 0.75, y = track.landAt(p.x, p.z) + 3.2; this.specks.add({ x: p.x, y, z: p.z, vx: (q.x - p.x) / T, vz: (q.z - p.z) / T, vy: (q.y - y) / T + 11 * T, fall: 22, size: 0.42 * h.turn, life: T, color: 0xdaf3fa, kind: DROP, alpha: 0.75 }); }
    }
  }
  /** Snow out of a can, spreading as it crosses the road. */
  private flurry(track: Race['track'], def: { at: [number, number]; from: number }, power: number): void {
    const a = track.at(def.at[0]), L = track.at(def.at[1]) - a, i = track.index(a + L / 2), p = track.point(a + L / 2, def.from * (track.w[i] + (def.from < 0 ? track.left[i] : track.right[i]) + 3.4)), y = track.landAt(p.x, p.z) + 3.4;
    for (let k = 0; k < 4; k++) { const q = track.point(a + Math.random() * L, -def.from * track.w[i] * (0.2 + Math.random())), T = 0.7, soft = Math.random() < 0.6; this.specks.add({ x: p.x, y, z: p.z, vx: (q.x - p.x) / T, vz: (q.z - p.z) / T, vy: (q.y + Math.random() * 3 - y) / T, size: (soft ? 0.7 : 0.26) * power, grow: soft ? 2.6 : 0, life: T, color: 0xffffff, kind: PUFF, alpha: soft ? 0.34 : 0.95 }); }
  }
  /** Sawdust and shavings that a fan drives across the road. */
  private blow(track: Race['track'], def: { at: [number, number]; from: number }, power: number): void {
    const a = track.at(def.at[0]), L = track.at(def.at[1]) - a;
    for (let k = 0; k < 3; k++) { const s = a + Math.random() * L, i = track.index(s), p = track.point(s, def.from * (track.w[i] + 2)), v = -def.from * (24 + Math.random() * 14) * power, soft = Math.random() < 0.6; this.specks.add({ x: p.x, y: p.y + 0.3 + Math.random() * 3.2, z: p.z, vx: -track.tz[i] * v, vz: track.tx[i] * v, vy: (Math.random() - 0.4) * 2, size: soft ? 0.9 : 0.2, grow: soft ? 1.4 : 0, life: 0.62, color: soft ? 0xfff2d8 : 0xe8c48c, kind: soft ? PUFF : CRUMB, alpha: soft ? 0.3 : 0.95, spin: 9 }); }
  }
  /** Things that hang in the air around the camera and give the place some depth. */
  private air(dt: number, camera: THREE.Camera): void {
    if ((this.airTick -= dt) > 0) return;
    this.airTick = 0.07;
    for (const [sx, sy, sz] of this.world.steam) if (Math.hypot(sx - camera.position.x, sz - camera.position.z) < 130) this.specks.add({ x: sx + (Math.random() - 0.5) * 6, y: sy, z: sz + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 0.9, vy: 4 + Math.random() * 2, vz: (Math.random() - 0.5) * 0.9, size: 2.4, grow: 2, life: 3.2, color: 0xffffff, alpha: 0.6, kind: PUFF });
    const { air } = this.world.theme, p = camera.position, d = new THREE.Vector3(); camera.getWorldDirection(d);
    const x = p.x + d.x * 22 + (Math.random() - 0.5) * 44, z = p.z + d.z * 22 + (Math.random() - 0.5) * 44, y = this.world.track.landAt(x, z) + 1 + Math.random() * 12, v = (): number => (Math.random() - 0.5) * 1.2;
    if (air === 'dust') this.specks.add({ x, y, z, vx: v(), vy: 0.2, vz: v(), size: 0.09, life: 4, color: 0xfff0c8, kind: GLOW, alpha: 0.8, bright: 0.8 });
    else if (air === 'pollen') this.specks.add({ x, y, z, vx: 1.2 + v(), vy: 0.2, vz: v(), size: 0.13, life: 4, color: 0xffffe0, kind: GLOW, alpha: 0.8, bright: 0.4 });
    else if (air === 'sand') this.specks.add({ x, y: Math.max(y, 0) * 0.6 + 0.4, z, vx: 3.4 + v(), vy: 0.1, vz: 1 + v(), size: 0.08, life: 3, color: 0xfff2d0, kind: GLOW, alpha: 0.75, bright: 0.4 });
    else if (air === 'shavings') this.specks.add({ x, y, z, vx: v(), vy: -0.3, vz: v(), size: 0.1, life: 4, color: 0xffe2b0, kind: GLOW, alpha: 0.8, bright: 0.7 });
    else if (air === 'needles') this.specks.add({ x, y, z, vx: v(), vy: -0.25, vz: v(), size: 0.12, life: 4, color: Math.random() < 0.5 ? 0xffd88a : 0xffffff, kind: GLOW, alpha: 0.9, bright: 1 });
    else if (air === 'bubble') this.specks.add({ x, y: Math.max(y, 0) - 1, z, vx: v(), vy: 0.9, vz: v(), size: 0.3 + Math.random() * 0.9, life: 5, color: 0xf4feff, kind: BUBBLE, alpha: 0.7 });
    else this.specks.add({ x, y, z, vx: v(), vy: 0.15, vz: v(), size: 0.1, life: 4, color: 0xffcf8a, kind: GLOW, alpha: 0.9, bright: 0.9 });
  }
}

/** Follows a car the way a small remote-controlled helicopter would. */
export class Chase {
  readonly camera = new THREE.PerspectiveCamera(62, 1, 0.3, 700);
  private at = new THREE.Vector3(); private aim = new THREE.Vector3(); private yaw = 0; private fov = 62; private shake = 0; private turn = 0; private lift = 0; private fresh = true;
  /** 0 to 1: how much of an upright phone this is. The road ahead is then seen from further back and higher up. */
  tall = 0;
  /** 0 to 1: how hard the picture should rush past. */
  rush = 0;
  constructor(private world: World) {}
  cut(): void { this.fresh = true; }
  jolt(n: number): void { this.shake = Math.max(this.shake, n); }
  resize(w: number, h: number): void { this.camera.aspect = w / h; this.tall = clamp((1 - w / h) / 0.4); }

  follow(c: Car, p: Pose, dt: number, calm: boolean): void {
    const { camera: cam, world } = this, back = c.input.back && !c.done, v = Math.hypot(c.vx, c.vz), hot = c.boost > 0 || c.cork > 0;
    // Mostly behind the nose of the car, partly behind where it is really going.
    const way = v > 5 ? p.yaw + wrap(Math.atan2(c.vx, c.vz) - p.yaw) * (c.speed > 0 ? 0.45 : 0) : p.yaw;
    if (this.fresh) { this.yaw = way; this.turn = 0; }
    this.yaw += wrap(way - this.yaw) * ease(c.spin > 0 ? 1.2 : 6.5, dt);
    if (c.done) this.turn += dt * 0.35; else this.turn = 0;
    const a = this.yaw + this.turn + (back ? Math.PI : 0), tall = this.tall, far = (c.done ? 8.6 : 7.1) + (hot ? 1.0 : 0) + tall * 1.9, up = 3.35 + (c.air > 0.3 ? 0.7 : 0) + tall * 2.2, ahead = 5 + tall * 1.4;
    this.lift = this.fresh ? p.y : lerp(this.lift, p.y, ease(c.grounded ? 12 : 7, dt));
    const x = p.x - Math.sin(a) * far, z = p.z - Math.cos(a) * far, y = Math.max(this.lift + up, world.track.landAt(x, z) + 1.6);
    const k = this.fresh ? 1 : ease(18, dt); this.at.set(lerp(this.at.x, x, k), lerp(this.at.y, y, this.fresh ? 1 : ease(10, dt)), lerp(this.at.z, z, k));
    this.aim.set(p.x + Math.sin(a) * ahead, this.lift + 1.15, p.z + Math.cos(a) * ahead);
    this.shake *= Math.exp(-7 * dt); const s = calm ? 0 : this.shake * 0.16;
    cam.position.copy(this.at); if (s > 0.002) cam.position.add({ x: (Math.random() - 0.5) * s, y: (Math.random() - 0.5) * s, z: (Math.random() - 0.5) * s } as THREE.Vector3);
    cam.up.set(0, 1, 0); cam.lookAt(this.aim); if (!calm) cam.rotateZ(c.steer * 0.018 * clamp(v / 25));
    const want = 60 + clamp(v / 34) * 6 + (hot && !calm ? 9 : 0); this.fov = this.fresh ? want : lerp(this.fov, want, ease(4, dt)); this.lens(this.fov);
    this.rush = lerp(this.rush, hot && !calm ? 1 : 0, ease(5, dt)); this.fresh = false;
  }
  /** A narrow window sees less to the sides, so it gets a wider lens. */
  lens(fov: number): void { const { camera: c } = this, side = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * c.aspect), least = 0.98; c.fov = side < least ? (2 * Math.atan(Math.tan(least / 2) / c.aspect) * 180) / Math.PI : fov; c.updateProjectionMatrix(); }

  /** Slowly round a car standing still. */
  admire(p: { x: number; y: number; z: number; yaw: number }, time: number, near: number): void {
    const a = p.yaw + 0.62 + Math.sin(time * 0.22) * 0.5, { camera: c } = this;
    c.position.set(p.x + Math.sin(a) * near, p.y + 2.0 + Math.sin(time * 0.17) * 0.25, p.z + Math.cos(a) * near); c.up.set(0, 1, 0); c.lookAt(p.x, p.y + 0.95, p.z); this.lens(38); this.rush = 0; this.fresh = true;
  }
  /** Down from high above to the car on the grid, `t` from 0 to 1. */
  arrive(p: Pose, t: number): void {
    const e = 1 - (1 - t) ** 3, a = p.yaw + (1 - e) * 2.4, far = lerp(34, 7.1 + this.tall * 1.9, e), reach = 5 + this.tall * 1.4, { camera: c } = this;
    c.position.set(p.x - Math.sin(a) * far, p.y + lerp(20, 3.35 + this.tall * 2.2, e), p.z - Math.cos(a) * far); c.up.set(0, 1, 0); c.lookAt(p.x + Math.sin(p.yaw) * reach * e, p.y + 1.15, p.z + Math.cos(p.yaw) * reach * e); this.lens(60); this.rush = 0; this.fresh = true;
  }

  /** Cameras standing along the road, for the menu and the demo. */
  watch(track: World['track'], p: Pose, s: number, time: number): void {
    const n = 9, k = Math.floor(((s / track.length) * n + n) % n), shot = (k * 7 + 3) % 4, base = track.point(((k + 0.62) / n) * track.length, (k % 2 ? 1 : -1) * (track.w[0] + (shot === 1 ? 9 : 5))), y = Math.max(base.y, track.landAt(base.x, base.z)) + [2.2, 8, 1.6, 4.2][shot];
    const { camera: c } = this; c.position.set(base.x + Math.sin(time * 0.3) * 0.8, y, base.z); c.up.set(0, 1, 0); c.lookAt(p.x, p.y + 0.9, p.z); const d = c.position.distanceTo(this.aim.set(p.x, p.y, p.z)); this.lens(clamp(1500 / Math.max(12, d), 24, 56)); this.rush = 0; this.fresh = true;
  }
}
