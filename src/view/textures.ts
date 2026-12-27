import * as THREE from 'three';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}
function seeded(seed: number): () => number {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}
function asMap(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Repeating value noise with its own cell count per axis, 0 to 1. */
function noise(size: number, cx: number, cy: number, rnd: () => number): Float32Array {
  const grid = Float32Array.from({ length: cx * cy }, rnd);
  const out = new Float32Array(size * size);
  const fade = (t: number): number => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * cy;
    const y0 = Math.floor(fy);
    const ty = fade(fy - y0);
    const [r0, r1] = [(y0 % cy) * cx, ((y0 + 1) % cy) * cx];
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * cx;
      const x0 = Math.floor(fx);
      const tx = fade(fx - x0);
      const x1 = (x0 + 1) % cx;
      const top = grid[r0 + x0] + (grid[r0 + x1] - grid[r0 + x0]) * tx;
      out[y * size + x] = top + (grid[r1 + x0] + (grid[r1 + x1] - grid[r1 + x0]) * tx - top) * ty;
    }
  }
  return out;
}

let grain: THREE.DataTexture | null = null;
/** Four tiling height patterns in one image: wood grain, brushed metal, fibres, and lumps with pits. */
export function grainTexture(): THREE.DataTexture {
  if (grain) return grain;
  const S = 512;
  const rnd = seeded(97);
  const N = (cx: number, cy: number): Float32Array => noise(S, cx, cy, rnd);
  const [w1, w2, w3, pores] = [N(3, 26), N(5, 90), N(10, 240), N(14, 190)];
  const [b1, b2] = [N(5, 256), N(22, 256)];
  const [l1, l2, l3] = [N(9, 9), N(26, 26), N(90, 90)];

  const fibre = new Float32Array(S * S).fill(0.36);
  for (let i = 0; i < 17000; i++) {
    let [x, y] = [rnd() * S, rnd() * S];
    const a = rnd() * 6.283;
    const tone = 0.25 + rnd() * 0.75;
    for (let k = 0; k < 9; k++) {
      fibre[(Math.floor(y) & (S - 1)) * S + (Math.floor(x) & (S - 1))] = tone * (0.6 + k * 0.05);
      x += Math.cos(a);
      y += Math.sin(a);
    }
  }
  const data = new Uint8Array(S * S * 4);
  const byte = (v: number): number => Math.max(0, Math.min(255, v * 255));
  for (let i = 0; i < S * S; i++) {
    data[i * 4] = byte(0.12 + w1[i] * 0.36 + w2[i] * 0.28 + w3[i] * 0.2 - (pores[i] > 0.76 ? (pores[i] - 0.76) * 1.6 : 0));
    data[i * 4 + 1] = byte(0.5 + (b1[i] - 0.5) * 0.7 + (b2[i] - 0.5) * 0.4);
    data[i * 4 + 2] = byte(fibre[i]);
    data[i * 4 + 3] = byte(0.5 + (l1[i] - 0.5) * 0.45 + (l2[i] - 0.5) * 0.35 + (l3[i] - 0.5) * 0.45 - (l3[i] < 0.16 ? 0.22 : 0));
  }
  grain = new THREE.DataTexture(data, S, S);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.magFilter = THREE.LinearFilter;
  grain.minFilter = THREE.LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.anisotropy = 8;
  grain.needsUpdate = true;
  return grain;
}

let waves: THREE.DataTexture | null = null;
/** For water, tiling: the slope of a rippled surface, the net of light it throws on the bottom, and froth. */
export function waveTexture(): THREE.DataTexture {
  if (waves) return waves;
  const S = 256;
  const rnd = seeded(41);
  const [h1, h2, f1, f2] = [noise(S, 7, 7, rnd), noise(S, 15, 15, rnd), noise(S, 12, 12, rnd), noise(S, 40, 40, rnd)];
  const height = (x: number, y: number): number => { const i = (y & (S - 1)) * S + (x & (S - 1)); return h1[i] * 0.65 + h2[i] * 0.35; };
  // The net runs along the lines that are equally far from two of these points.
  const C = 6;
  const points = Array.from({ length: C * C }, (): [number, number] => [0.12 + rnd() * 0.76, 0.12 + rnd() * 0.76]);
  const net = (x: number, y: number): number => {
    const [px, py] = [(x / S) * C, (y / S) * C];
    let [a, b] = [9, 9];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const [cx, cy] = [Math.floor(px) + i, Math.floor(py) + j];
      const p = points[((cy + C) % C) * C + ((cx + C) % C)];
      const d = Math.hypot(cx + p[0] - px, cy + p[1] - py);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return Math.max(0, 1 - (b - a) * 2.6) ** 2.2;
  };
  const data = new Uint8Array(S * S * 4);
  const byte = (v: number): number => Math.max(0, Math.min(255, v * 255));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    data.set([byte(0.5 + (height(x + 2, y) - height(x - 2, y)) * 3), byte(0.5 + (height(x, y + 2) - height(x, y - 2)) * 3), byte(net(x, y)), byte(f1[i] * 0.55 + f2[i] * 0.45)], i * 4);
  }
  waves = new THREE.DataTexture(data, S, S);
  waves.wrapS = waves.wrapT = THREE.RepeatWrapping;
  waves.magFilter = THREE.LinearFilter;
  waves.minFilter = THREE.LinearMipmapLinearFilter;
  waves.generateMipmaps = true;
  waves.needsUpdate = true;
  return waves;
}
/** The board from above, brighter the closer the water is to the edge of something. */

/** A picture drawn once on a canvas, ready to repeat. `k` is how many units one repeat covers. */
export function painted(w: number, h: number, draw: (x: CanvasRenderingContext2D, rnd: () => number, w: number, h: number) => void, seed = 5): THREE.CanvasTexture {
  const [c, x] = canvas(w, h);
  draw(x, seeded(seed), w, h);
  const t = asMap(c);
  t.anisotropy = 8;
  return t;
}
/** Draws something near an edge again on the other side, so the picture repeats without a seam. */
export function wrapped(x: CanvasRenderingContext2D, w: number, h: number, px: number, py: number, r: number, draw: () => void): void {
  for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) if (px + dx > -r && px + dx < w + r && py + dy > -r && py + dy < h + r) { x.save(); x.translate(px + dx, py + dy); draw(); x.restore(); }
}
/** Lays fine speckle over the whole picture. */
export function speckle(x: CanvasRenderingContext2D, w: number, h: number, amount: number, rnd: () => number): void {
  const d = x.getImageData(0, 0, w, h), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const k = 1 + (rnd() - 0.5) * amount; a[i] *= k; a[i + 1] *= k; a[i + 2] *= k; }
  x.putImageData(d, 0, 0);
}
/** Broad soft blotches of light and dark, so that nothing big looks printed. */
export function mottle(x: CanvasRenderingContext2D, w: number, h: number, cells: number, amount: number, rnd: () => number): void {
  const S = 128, n = noise(S, cells, cells, rnd), m = noise(S, cells * 3, cells * 3, rnd), [c, y] = canvas(S, S), d = y.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { const v = (n[i] * 0.65 + m[i] * 0.35 - 0.5) * 2 * amount; d.data.set(v < 0 ? [0, 0, 0, -v * 255] : [255, 255, 255, v * 255], i * 4); }
  y.putImageData(d, 0, 0);
  x.drawImage(c, 0, 0, w, h);
}
