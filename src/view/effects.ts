import * as THREE from 'three';
import { PHONE } from './device';
import { painted } from './textures';

/** Which picture a speck shows. */
export const PUFF = 0, SPARK = 1, GLOW = 2, RING = 3, DROP = 4, BUBBLE = 5, CRUMB = 6, STAR = 7;
const MAX = PHONE ? 420 : 1100;
export interface Speck { x: number; y: number; z: number; vx?: number; vy?: number; vz?: number; size: number; grow?: number; life: number; color: number; alpha?: number; kind: number; fall?: number; drag?: number; spin?: number; bright?: number }

/** All small flying things are drawn as one batch of little pictures that face the camera. */
export class Specks {
  readonly mesh: THREE.Mesh;
  private at = new Float32Array(MAX * 4); private look = new Float32Array(MAX * 4); private tint = new Float32Array(MAX * 4);
  private live: { v: [number, number, number]; age: number; life: number; size: number; grow: number; alpha: number; fall: number; drag: number; spin: number; on: boolean }[] = [];
  private next = 0; private geo = new THREE.InstancedBufferGeometry(); private c = new THREE.Color();

  constructor() {
    const g = this.geo; g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [name, a] of [['at', this.at], ['look', this.look], ['tint', this.tint]] as const) { const b = new THREE.InstancedBufferAttribute(a, 4); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, b); }
    g.instanceCount = MAX;
    const map = painted(512, 256, (x, r) => {
      const cell = (k: number, f: () => void): void => { x.save(); x.translate((k % 4) * 128 + 64, Math.floor(k / 4) * 128 + 64); f(); x.restore(); };
      const soft = (a: number, stops: [number, number][]): void => { const q = x.createRadialGradient(0, 0, 0, 0, 0, a); stops.forEach(([k, v]) => q.addColorStop(k, `rgba(255,255,255,${v})`)); x.fillStyle = q; x.beginPath(); x.arc(0, 0, a, 0, 7); x.fill(); };
      x.clearRect(0, 0, 512, 256);
      cell(PUFF, () => { for (let i = 0; i < 26; i++) { x.save(); x.translate((r() - 0.5) * 56, (r() - 0.5) * 56); soft(16 + r() * 16, [[0, 0.24], [0.6, 0.14], [1, 0]]); x.restore(); } });
      cell(SPARK, () => { x.scale(1, 0.2); soft(60, [[0, 1], [0.4, 0.8], [1, 0]]); });
      cell(GLOW, () => soft(60, [[0, 1], [0.18, 0.7], [0.5, 0.18], [1, 0]]));
      cell(RING, () => { x.strokeStyle = '#fff'; x.lineWidth = 8; x.beginPath(); x.arc(0, 0, 50, 0, 7); x.stroke(); });
      cell(DROP, () => { x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 8, 26, 0, 7); x.fill(); x.beginPath(); x.moveTo(-22, 0); x.lineTo(0, -46); x.lineTo(22, 0); x.fill(); });
      cell(BUBBLE, () => { soft(56, [[0, 0.05], [0.8, 0.16], [0.93, 0.85], [1, 0]]); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-20, -24, 12, 7, -0.7, 0, 7); x.fill(); });
      cell(CRUMB, () => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28, q = 30 + r() * 18; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.fill(); });
      cell(STAR, () => { x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28 - 1.57, q = i % 2 ? 22 : 54; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.fill(); });
    });
    map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
    const m = new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      // at: place and turn. look: size, picture, stretch, how much it adds light instead of covering. tint: colour and strength.
      vertexShader: `attribute vec4 at, look, tint; varying vec2 vUv; varying vec4 vTint; varying float vAdd;
        void main() { vec4 p = viewMatrix * vec4(at.xyz, 1.); float s = sin(at.w), c = cos(at.w); vec2 q = position.xy * vec2(look.x * look.z, look.x);
          p.xy += vec2(q.x * c - q.y * s, q.x * s + q.y * c); gl_Position = projectionMatrix * p;
          vUv = (vec2(mod(look.y, 4.), 1. - floor(look.y / 4.)) + position.xy * .98 + .5) / vec2(4., 2.); vTint = tint; vAdd = look.w; }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vTint; varying float vAdd;
        void main() { float a = texture2D(map, vUv).a * vTint.a; if (a < .004) discard; gl_FragColor = vec4(vTint.rgb, 1.);
          #include <tonemapping_fragment>
          // Light keeps its colour. Only solid specks are dimmed like the rest of the picture.
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vTint.rgb, step(.01, vAdd));
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - vAdd)); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    for (let i = 0; i < MAX; i++) this.live.push({ v: [0, 0, 0], age: 0, life: 0, size: 0, grow: 0, alpha: 0, fall: 0, drag: 0, spin: 0, on: false });
  }
  add(s: Speck): void {
    const i = this.next; this.next = (i + 1) % MAX;
    const p = this.live[i], v: [number, number, number] = [s.vx ?? 0, s.vy ?? 0, s.vz ?? 0];
    Object.assign(p, { v, age: 0, life: s.life, size: s.size, grow: s.grow ?? 0, alpha: s.alpha ?? 1, fall: s.fall ?? 0, drag: s.drag ?? 0, spin: s.spin ?? 0, on: true });
    this.at.set([s.x, s.y, s.z, s.kind === SPARK ? 0 : Math.random() * 6.28], i * 4); this.look.set([s.size, s.kind, 1, s.bright ?? 0], i * 4);
    this.c.setHex(s.color); this.tint.set([this.c.r, this.c.g, this.c.b, 0], i * 4);
  }
  update(dt: number, camera: THREE.Camera): void {
    const e = camera.matrixWorldInverse.elements;
    for (let i = 0; i < MAX; i++) {
      const p = this.live[i]; if (!p.on) continue;
      p.age += dt; const k = i * 4, t = p.age / p.life;
      if (t >= 1) { p.on = false; this.tint[k + 3] = 0; this.look[k] = 0; continue; }
      const d = Math.exp(-p.drag * dt); p.v[0] *= d; p.v[2] *= d; p.v[1] = p.v[1] * d - p.fall * dt;
      for (const a of [0, 1, 2] as const) this.at[k + a] += p.v[a] * dt;
      this.look[k] = Math.max(0, p.size + p.grow * p.age);
      if (this.look[k + 1] === SPARK) { // Sparks lie along the way they fly, as seen on the screen.
        const [x, y, z] = p.v, sx = e[0] * x + e[4] * y + e[8] * z, sy = e[1] * x + e[5] * y + e[9] * z; this.at[k + 3] = Math.atan2(sy, sx); this.look[k + 2] = 1 + Math.hypot(sx, sy) * 0.09;
      } else this.at[k + 3] += p.spin * dt;
      this.tint[k + 3] = p.alpha * Math.min(1, t * 12) * (1 - t) ** 0.8;
    }
    for (const n of ['at', 'look', 'tint']) (this.geo.attributes[n] as THREE.BufferAttribute).needsUpdate = true;
  }
  clear(): void { for (const p of this.live) p.on = false; this.tint.fill(0); this.look.fill(0); }
}

const MARKS = PHONE ? 400 : 1400;
/** Dark lines left on the road by sliding wheels. They fade after a while. */
export class Skids {
  readonly mesh: THREE.Mesh; private pos = new Float32Array(MARKS * 12); private born = new Float32Array(MARKS * 4).fill(-99); private next = 0; private last = new Map<number, [number, number, number, number, number]>();
  private time = { value: 0 }; private geo = new THREE.BufferGeometry();
  constructor() {
    const g = this.geo, index: number[] = []; for (let i = 0; i < MARKS; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('born', new THREE.BufferAttribute(this.born, 1).setUsage(THREE.DynamicDrawUsage)); g.setIndex(index);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { time: this.time }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, side: THREE.DoubleSide,
      vertexShader: 'attribute float born; uniform float time; varying float a; void main() { a = clamp(1. - (time - born) / 9., 0., 1.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying float a; void main() { gl_FragColor = vec4(.1, .06, .05, a * .34); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  /** `key` names a wheel. Call every frame while it slides, and `lift` when it stops. */
  draw(key: number, x: number, y: number, z: number, yaw: number, time: number): void {
    const was = this.last.get(key), w = 0.15, dx = Math.cos(yaw) * w, dz = -Math.sin(yaw) * w;
    if (was && Math.hypot(x - was[0], z - was[2]) < 0.45) return;
    if (was && Math.hypot(x - was[0], z - was[2]) < 4) {
      const i = this.next; this.next = (i + 1) % MARKS;
      this.pos.set([was[0] - was[3], was[1], was[2] - was[4], was[0] + was[3], was[1], was[2] + was[4], x - dx, y, z - dz, x + dx, y, z + dz], i * 12); this.born.fill(time, i * 4, i * 4 + 4);
      this.geo.attributes.position.needsUpdate = this.geo.attributes.born.needsUpdate = true;
    }
    this.last.set(key, [x, y, z, dx, dz]);
  }
  lift(key: number): void { this.last.delete(key); }
  update(time: number): void { this.time.value = time; }
  clear(): void { this.last.clear(); this.born.fill(-99); this.geo.attributes.born.needsUpdate = true; }
}
