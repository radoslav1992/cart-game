import * as THREE from 'three';
import type { Rand } from '../sim/math';
import type { TrackId } from '../sim/tracks';
import { BATH, BREAKFAST, buttonProp, duck, GARDEN, LAMP, machine, SEWING, toast, yarnBall, type Model } from './props';
import { mottle, painted, speckle, wrapped } from './textures';
import { CHINA, CHROME, CLOTH, CRUMB, GLOSS, MATTE, METAL, PAINT, SATIN, STONE, Toy, WOOD, type Finish } from './Toy';

type Draw = (x: CanvasRenderingContext2D, rnd: () => number, w: number, h: number) => void;
export interface Surface { map: () => THREE.CanvasTexture; rough: number; bump: number; tile: number; metal?: number; sheen?: number }
export interface Theme {
  /** The blurred room around the table, drawn small: x is all the way round, y from straight up to straight down. */
  room: Draw;
  sun: { color: number; power: number; from: [number, number, number] };
  sky: [up: number, down: number, power: number];
  env: number; exposure: number; fog: [color: number, near: number, far: number];
  road: Surface; bridge: Surface; land: Surface & { size: number };
  kerb: [number, number]; kerbFinish: Finish;
  under: [color: number, finish: Finish];
  /** Small things standing along the border, in turn. */
  border: { gap: number; build: ((t: Toy, r: Rand) => void)[]; lift?: number };
  /** Posts and rail along bridges that have them. */
  post: (t: Toy) => void; rail: [color: number, finish: Finish, height: number];
  pier: (t: Toy, h: number) => void;
  ramp: [color: number, side: number, finish: Finish];
  slick: { color: number; opacity: number; rough: number };
  water?: { y: number; color: number; deep: number; clear: number };
  /** Named places for big things: [model, x, z, turn]. The rest is scattered from `scatter`. */
  place: [Model, number, number, number][];
  scatter: [Model, number][];
  obstacle: Record<string, (t: Toy) => void>;
  grass?: boolean;
  /** Light in the air: what drifts past. */
  air: 'dust' | 'pollen' | 'bubble' | 'glow';
  lamp?: { at: [number, number, number]; color: number; power: number };
  extra?: (t: Toy, r: Rand) => void;
  gate: [number, number];
}

const fill = (x: CanvasRenderingContext2D, c: string, a = 0, b = 0, w = 9999, h = 9999): void => { x.fillStyle = c; x.fillRect(a, b, w, h); };
const planks = (a: string[], cols: number, line: string, along = true): Draw => (x, r, w, h) => {
  const s = (along ? w : h) / cols;
  for (let i = 0; i < cols; i++) {
    x.save(); if (!along) { x.translate(0, h); x.rotate(-Math.PI / 2); }
    const L = along ? h : w; fill(x, a[i % a.length], i * s, 0, s, L);
    for (let k = 0; k < 46; k++) { x.strokeStyle = `rgba(60,28,8,${0.03 + r() * 0.1})`; x.lineWidth = 0.6 + r() * 2.4; const px = i * s + r() * s, bend = (r() - 0.5) * s * 0.25; x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + bend, L * 0.33, px - bend, L * 0.66, px, L); x.stroke(); }
    if (r() < 0.6) { const kx = i * s + s * (0.3 + r() * 0.4), ky = L * (0.15 + r() * 0.7); for (let q = 6; q > 0; q--) { x.strokeStyle = `rgba(70,32,10,${0.1 + (6 - q) * 0.05})`; x.lineWidth = 1.6; x.beginPath(); x.ellipse(kx, ky, q * s * 0.03, q * s * 0.07, 0, 0, 7); x.stroke(); } }
    fill(x, line, i * s, 0, Math.max(2, s * 0.018), L); fill(x, 'rgba(255,235,200,.22)', i * s + Math.max(2, s * 0.018), 0, 2, L);
    x.restore();
  }
  speckle(x, w, h, 0.05, r);
};
/** Blobs of colour for a room seen out of focus. */
const blobs = (x: CanvasRenderingContext2D, r: () => number, n: number, y: [number, number], size: [number, number], colors: string[]): void => { for (let i = 0; i < n; i++) { x.fillStyle = colors[Math.floor(r() * colors.length)]; const s = size[0] + r() * (size[1] - size[0]), px = r() * x.canvas.width, py = y[0] + r() * (y[1] - y[0]); wrapped(x, x.canvas.width, 9999, px, py, s, () => { x.beginPath(); x.ellipse(0, 0, s, s * (0.7 + r() * 0.8), 0, 0, 7); x.fill(); }); } };
const grad = (x: CanvasRenderingContext2D, h: number, stops: [number, string][]): void => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([k, c]) => g.addColorStop(k, c)); x.fillStyle = g; x.fillRect(0, 0, x.canvas.width, h); };
const glow = (x: CanvasRenderingContext2D, px: number, py: number, r: number, c: string, end = 'rgba(0,0,0,0)'): void => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, c); g.addColorStop(1, end); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };

const B = BREAKFAST, G = GARDEN, T = BATH, S = SEWING;
export const THEMES: Record<TrackId, Theme> = {
  breakfast: {
    room: (x, r, w, h) => {
      grad(x, h, [[0, '#f3e6cc'], [0.42, '#f0dfc0'], [0.52, '#d9bd93'], [0.56, '#8a5f3c'], [1, '#5a3a24']]);
      for (let i = 0; i < 9; i++) { fill(x, i % 2 ? '#7fa79a' : '#8bb3a5', i * w / 9, h * 0.36, w / 9 - 2, h * 0.17); fill(x, '#e8c98f', i * w / 9 + w / 20, h * 0.44, 3, 3); }
      // A bright window with curtains, where the sun comes from.
      fill(x, '#fffdf2', w * 0.56, h * 0.16, w * 0.17, h * 0.3); fill(x, '#cfe8f7', w * 0.57, h * 0.18, w * 0.15, h * 0.16); fill(x, '#a9cf8f', w * 0.57, h * 0.34, w * 0.15, h * 0.09); fill(x, '#fff8e8', w * 0.643, h * 0.16, 2, h * 0.3); fill(x, '#fff8e8', w * 0.56, h * 0.3, w * 0.17, 2);
      for (const a of [0.525, 0.72]) for (let q = 0; q < 5; q++) fill(x, q % 2 ? '#e9ddc4' : '#c98f7c', w * (a + q * 0.009), h * 0.13, w * 0.0095, h * 0.35);
      for (const [a, b] of [[0.04, 0.2], [0.27, 0.2], [0.82, 0.15]]) { fill(x, '#9a6a3f', w * a, h * 0.31, w * b, 2); for (let q = 0; q < 9; q++) { const c = ['#c4303a', '#e8b93e', '#f4f1e8', '#5f8fae', '#a8693a', '#6f9a5a'][Math.floor(r() * 6)], hh = 4 + r() * 8; fill(x, c, w * a + 3 + q * w * b / 9.4, h * 0.31 - hh, 2.5 + r() * 2.5, hh); } }
    },
    sun: { color: 0xffe2b4, power: 3.5, from: [-58, 74, -46] }, sky: [0xfff3dc, 0xb9875a, 0.9], env: 0.5, exposure: 1.02, fog: [0xf0dfc0, 130, 420],
    road: { map: () => painted(1024, 1024, (x, r, w, h) => {
      fill(x, '#f6ecd6');
      for (const [a, b, c] of [[0.045, 0.05, '#c4303a'], [0.115, 0.016, '#c4303a'], [0.905, 0.05, '#c4303a'], [0.869, 0.016, '#c4303a'], [0.15, 0.008, '#3f7fa8'], [0.842, 0.008, '#3f7fa8']] as const) fill(x, c, w * a, 0, w * b, h);
      for (let i = 0; i < 4; i++) fill(x, '#d9b77a', w * 0.49, i * h / 4 + h * 0.05, w * 0.02, h * 0.15);
      // The weave of the linen.
      for (let i = 0; i < w; i += 4) fill(x, `rgba(120,80,40,${0.03 + r() * 0.06})`, i, 0, 2, h);
      for (let i = 0; i < h; i += 4) fill(x, `rgba(${r() < 0.5 ? '255,255,255' : '110,70,30'},${0.04 + r() * 0.07})`, 0, i, w, 2);
      mottle(x, w, h, 5, 0.06, r);
    }), rough: 0.92, bump: 0.5, tile: 16 },
    bridge: { map: () => painted(1024, 1024, planks(['#d9a566', '#cf9857', '#e0b074', '#d39f60'], 5, '#6d431f'), 9), rough: 0.55, bump: 0.35, tile: 16 },
    land: { map: () => painted(1024, 1024, (x, r, w, h) => { planks(['#a86a3c', '#9c6136', '#b07444', '#a46639'], 6, '#4d2a14', false)(x, r, w, h); mottle(x, w, h, 4, 0.08, r); }, 21), rough: 0.42, bump: 0.25, tile: 1, size: 54 },
    kerb: [0xc4303a, 0xfdf6e6], kerbFinish: CLOTH, under: [0xb98350, WOOD],
    border: { gap: 2.5, build: [(t, r) => { t.box(1.75, 1.5, 1.75, 0xfffaf0, { p: [0, 0.75, 0], r: [0, r.in(-0.25, 0.25), 0], f: STONE }, 0.1); }, (t, r) => { t.box(1.75, 1.5, 1.75, 0xf3e3c4, { p: [0, 0.75, 0], r: [0, r.in(-0.25, 0.25), 0], f: STONE }, 0.1); }, (t) => { t.ring(0.72, 0.36, 0xdd9c45, { p: [0, 0.36, 0], r: [Math.PI / 2, 0, 0], f: CRUMB }, 16).ring(0.7, 0.35, 0xd48e3a, { p: [0.1, 1.0, 0], r: [Math.PI / 2 + 0.12, 0, 0], f: CRUMB }, 16); }] },
    post: (t) => { t.cyl(0.16, 0.16, 1.9, 0xe8c48c, { p: [0, 0.9, 0], f: WOOD }, 10).ball(0.27, 0xc4303a, { p: [0, 1.95, 0], f: GLOSS }, 12); }, rail: [0xf4ead2, CLOTH, 1.4],
    pier: (t, h) => { let y = h, i = 0; while (y > 0.3) { const k = Math.min(2, y); t.puck(2.5 - (i % 2) * 0.2, k * 0.92, [0xd99a4e, 0xf6e2b8, 0x8a5430][i % 3], { p: [0, y - k / 2, 0], f: CRUMB }, 24); y -= k; i++; } },
    ramp: [0xe9be78, 0xa9662c, CRUMB], slick: { color: 0xfffdf8, opacity: 0.97, rough: 0.08 },
    place: [[B.bowl, 14, -26, 0.4], [B.mugRed, -46, 2, 2.2], [B.rack, -98, -66, 0.5], [B.box, -30, -83, 0.12], [B.jug, 74, -20, 2.6], [B.jam, 66, 32, 0], [B.butter, 20, 34, 0.35], [B.mugBlue, 92, -62, -0.7], [B.croissant, -44, 48, 2.6], [B.spoon, -92, 8, 0.1], [B.fork, 120, -10, 0.2], [B.egg, 6, 14, 0], [B.box, 112, 74, -0.6]],
    scatter: [[B.berries, 10], [B.spill, 9], [B.sugar, 8], [B.egg, 3], [B.croissant, 2], [B.jam, 2], [B.mugRed, 1]],
    obstacle: { orange: (t) => { t.ball(3.1, 0xf08a24, { f: [0.42, 0, 0, 0] }, 40).ball(0.4, 0x5d9440, { p: [0, 3.0, 0], s: [1.2, 0.5, 1.2] }, 10).ball(0.5, 0xd97716, { p: [0, -3.02, 0], s: [1, 0.3, 1] }, 10); for (let i = 0; i < 240; i++) { const a = i * 2.39996, u = Math.acos(1 - (2 * (i + 0.5)) / 240); t.ball(0.09, 0xe07c18, { p: [Math.sin(a) * Math.sin(u) * 3.09, Math.cos(u) * 3.09, Math.cos(a) * Math.sin(u) * 3.09] }, 4); } } },
    air: 'dust', gate: [0xc4303a, 0xfdf6e6],
  },
  garden: {
    room: (x, r, w, h) => {
      grad(x, h, [[0, '#4f9fe0'], [0.3, '#8cc6f0'], [0.46, '#d8edf4'], [0.5, '#8fb06a'], [0.56, '#5d8a3f'], [1, '#44682d']]);
      blobs(x, r, 26, [h * 0.1, h * 0.36], [5, 14], ['rgba(255,255,255,.5)', 'rgba(255,255,255,.3)']);
      blobs(x, r, 70, [h * 0.42, h * 0.5], [7, 17], ['#4f7f38', '#5f9244', '#3f6d2e', '#74a552', '#86ad5a']);
      for (let i = 0; i < 40; i++) fill(x, i % 3 ? '#f0ebdc' : '#e2dac6', (i / 40) * w, h * 0.455, w / 62, h * 0.06);
      fill(x, '#c9694f', w * 0.1, h * 0.37, w * 0.12, h * 0.13); x.fillStyle = '#7a4a3c'; x.beginPath(); x.moveTo(w * 0.09, h * 0.375); x.lineTo(w * 0.16, h * 0.29); x.lineTo(w * 0.23, h * 0.375); x.fill();
      glow(x, w * 0.66, h * 0.16, h * 0.16, '#ffffff', 'rgba(255,250,220,0)');
    },
    sun: { color: 0xfff1cf, power: 3.7, from: [-46, 80, -52] }, sky: [0xcfe9ff, 0x7f9a4a, 1.15], env: 0.55, exposure: 1.0, fog: [0xcfe4ea, 130, 460],
    road: { map: () => painted(1024, 1024, (x, r, w, h) => {
      fill(x, '#b98a5a'); mottle(x, w, h, 6, 0.2, r);
      // Two worn wheel tracks, then grit.
      for (const a of [0.31, 0.69]) { const g = x.createLinearGradient(w * (a - 0.14), 0, w * (a + 0.14), 0); g.addColorStop(0, 'rgba(96,60,32,0)'); g.addColorStop(0.5, 'rgba(96,60,32,.4)'); g.addColorStop(1, 'rgba(96,60,32,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
      for (let i = 0; i < 2600; i++) { const px = r() * w, py = r() * h, s = 0.8 + r() ** 3 * 8, c = 120 + r() * 100; wrapped(x, w, h, px, py, s + 2, () => { x.fillStyle = 'rgba(50,28,12,.35)'; x.beginPath(); x.ellipse(1, 1.6, s, s * 0.8, 0, 0, 7); x.fill(); x.fillStyle = `rgb(${c + 18},${c - 6},${c - 38})`; x.beginPath(); x.ellipse(0, 0, s, s * 0.8, 0, 0, 7); x.fill(); }); }
      for (const [a, b] of [[0, 0.07], [0.93, 1]]) for (let i = 0; i < 420; i++) { const px = w * (a + r() * (b - a)), py = r() * h; x.strokeStyle = `rgba(${70 + r() * 50},${110 + r() * 50},40,.75)`; x.lineWidth = 3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 26, py + (r() - 0.5) * 26); x.stroke(); }
    }), rough: 0.96, bump: 1.1, tile: 15 },
    bridge: { map: () => painted(1024, 1024, planks(['#a9845c', '#9d7850', '#b18d66'], 7, '#3d2614', false), 12), rough: 0.8, bump: 0.6, tile: 15 },
    land: { map: () => painted(1024, 1024, (x, r, w, h) => {
      fill(x, '#5f9440'); mottle(x, w, h, 5, 0.12, r);
      for (let i = 0; i < 15000; i++) { const px = r() * w, py = r() * h, L = 8 + r() * 24, a = r() * 6.3; x.strokeStyle = `hsla(${84 + r() * 26},${40 + r() * 22}%,${24 + r() * 26}%,.6)`; x.lineWidth = 1.4 + r() * 2; wrapped(x, w, h, px, py, L, () => { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * L, Math.sin(a) * L); x.stroke(); }); }
    }), rough: 0.95, bump: 0.8, tile: 1, size: 26 },
    kerb: [0x8f8b80, 0xb9b3a3], kerbFinish: STONE, under: [0x7a5a3a, WOOD],
    border: { gap: 2.3, build: [(t, r) => { t.add(new THREE.DodecahedronGeometry(1.05, 1), 0xa8a498, { p: [0, 0.5, 0], s: [1.1, 0.8, 1], r: [0, r.in(0, 3), 0], f: STONE }); }, (t, r) => { t.add(new THREE.DodecahedronGeometry(1.0, 1), 0x8c887c, { p: [0, 0.5, 0], s: [1, 0.9, 1.1], r: [0, r.in(0, 3), 0.2], f: STONE }); }, (t, r) => { t.add(new THREE.DodecahedronGeometry(1.1, 1), 0xc0b8a2, { p: [0, 0.45, 0], s: [1.15, 0.72, 1], r: [0, r.in(0, 3), 0], f: STONE }); }] },
    post: (t) => { t.cyl(0.2, 0.22, 2, 0x7a5a3a, { p: [0, 0.9, 0], f: WOOD }, 8); }, rail: [0xc9a878, CLOTH, 1.4],
    pier: (t, h) => { for (const s of [-1, 1]) t.cyl(0.55, 0.65, h, 0x7a5a3a, { p: [s * 3.6, h / 2, 0], f: WOOD }, 12); },
    ramp: [0x7fb04a, 0x4f7f38, SATIN], slick: { color: 0x5a3d22, opacity: 0.9, rough: 0.12 },
    water: { y: -1.6, color: 0x4f8f86, deep: 0x1f4a44, clear: 0.78 },
    place: [[G.potFlowers, -8, 42, 0], [G.can, -66, 44, 2.4], [G.gnome, -70, -8, 1.2], [G.potTipped, 86, 6, 1.9], [G.trowel, 38, 14, 1], [G.potFlowers, 62, 54, 1], [G.ball, -30, 20, 0], [G.gnome, 118, -86, -0.7], [G.can, 20, -86, 0.4], [G.potFlowers, 90, -90, 0], [G.potFlowers, -126, 60, 0], [G.potTipped, -128, -12, 1.2]],
    scatter: [[G.daisyWhite, 26], [G.daisyBlue, 16], [G.daisyPink, 14], [G.leaves, 26], [G.shroom, 12], [G.stone, 10], [G.strawberryPlant, 8]],
    obstacle: {
      apple: (t) => { t.turn([[0, -2.0], [0.9, -2.4], [1.9, -1.9], [2.65, -0.3], [2.6, 0.9], [1.7, 2.1], [0.8, 2.1], [0, 1.4]], 0xc9252b, { f: GLOSS }, 40).cyl(0.13, 0.18, 1.7, 0x5a3a20, { p: [0, 2.2, 0], r: [0.2, 0, 0.1], f: WOOD }, 8).ball(0.9, 0x5d9440, { p: [0.8, 2.7, 0], s: [1.2, 0.12, 0.6], r: [0, 0, 0.3] }, 12); for (let i = 0; i < 30; i++) t.ball(0.07, 0xf3b85a, { p: [Math.sin(i * 2.4) * 2.45, -1.2 + (i / 30) * 2.4, Math.cos(i * 2.4) * 2.45] }, 5); },
      sprinkler: (t) => { t.puck(2.4, 0.5, 0x2b625c, { p: [0, 0.25, 0], f: PAINT }, 26).cyl(0.5, 0.7, 2.6, 0xd9a94e, { p: [0, 1.7, 0], f: METAL }).cyl(0.35, 0.35, 5, 0xd9a94e, { p: [0, 3.1, 0], r: [Math.PI / 2, 0, 0], f: METAL }).ball(0.6, 0xd2382f, { p: [0, 3.2, 0], f: GLOSS }).pill(0.5, 9, 0x3f8f45, { p: [0, 0.5, -6], r: [Math.PI / 2, 0, 0], f: MATTE }); },
    },
    grass: true, air: 'pollen', gate: [0x5d9440, 0xfdf6e6],
  },
  bath: {
    room: (x, r, w, h) => {
      grad(x, h, [[0, '#cfe6e8'], [0.3, '#a5d2d6'], [0.5, '#7fbcc4'], [0.56, '#5fa9b6'], [1, '#3f93a5']]);
      for (let i = 0; i < 48; i++) for (let j = 0; j < 9; j++) fill(x, `rgba(${r() < 0.24 ? '40,130,150' : '255,255,255'},${0.08 + r() * 0.2})`, (i / 48) * w + 1, h * (0.12 + j * 0.05), w / 48 - 1.5, h * 0.05 - 1.5);
      fill(x, '#ffffff', w * 0.6, h * 0.1, w * 0.13, h * 0.26); fill(x, '#fff7dd', w * 0.61, h * 0.12, w * 0.11, h * 0.22);
      fill(x, '#ef8c7a', w * 0.16, h * 0.32, w * 0.06, h * 0.17); fill(x, '#f4d35e', w * 0.24, h * 0.35, w * 0.04, h * 0.14); fill(x, '#8a5f3c', w * 0.36, h * 0.4, w * 0.12, h * 0.012); blobs(x, r, 9, [h * 0.36, h * 0.39], [1.5, 3.5], ['#4f9e5a', '#e86f9c', '#f4d35e', '#fdf6ee']);
    },
    sun: { color: 0xffedc8, power: 2.9, from: [-52, 72, -56] }, sky: [0xe4f6ff, 0x4fa7b4, 0.8], env: 0.42, exposure: 0.92, fog: [0xa9d8dc, 120, 420],
    road: { map: () => painted(1024, 1024, (x, r, w, h) => {
      // A rubber bath mat with rows of round studs.
      fill(x, '#1f8fa6'); fill(x, '#f2c230', 0, 0, w * 0.07, h); fill(x, '#f2c230', w * 0.93, 0, w * 0.07, h); fill(x, '#ffffff', w * 0.07, 0, w * 0.014, h); fill(x, '#ffffff', w * 0.916, 0, w * 0.014, h);
      for (let i = 0; i < 9; i++) for (let j = 0; j < 12; j++) { const px = w * (0.13 + (i + (j % 2) * 0.5) * 0.0875), py = (j + 0.5) * h / 12, s = w * 0.024; if (px > w * 0.9) continue; x.fillStyle = 'rgba(10,60,75,.34)'; x.beginPath(); x.arc(px + 3, py + 5, s, 0, 7); x.fill(); x.fillStyle = (i + j) % 7 ? '#37a9bf' : '#eaf6f6'; x.beginPath(); x.arc(px, py, s, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.arc(px - s * 0.3, py - s * 0.35, s * 0.36, 0, 7); x.fill(); }
      mottle(x, w, h, 4, 0.05, r);
    }), rough: 0.4, bump: 1.2, tile: 14 },
    bridge: { map: () => painted(1024, 1024, planks(['#dcb27a', '#d2a56b', '#e4bd88'], 8, '#6b4526', false), 14), rough: 0.5, bump: 0.7, tile: 15 },
    land: { map: () => painted(1024, 1024, (x, r, w, h) => { fill(x, '#ffffff'); for (let i = 0; i < 2600; i++) { const px = r() * w, py = r() * h, s = 5 + r() ** 2 * 42; wrapped(x, w, h, px, py, s, () => { x.strokeStyle = `rgba(120,180,200,${0.1 + r() * 0.2})`; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, s, 0, 7); x.stroke(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(-s * 0.25, -s * 0.3, s * 0.55, 0, 7); x.fill(); }); } }), rough: 0.5, bump: 0.9, tile: 1, size: 18 },
    kerb: [0xef7a68, 0xffffff], kerbFinish: GLOSS, under: [0xc08a52, WOOD],
    border: { gap: 1.9, lift: -0.2, build: [(t, r) => { for (let i = 0; i < 5; i++) t.ball(r.in(0.5, 0.95), 0xffffff, { p: [r.in(-0.5, 0.5), r.in(0.35, 0.95), r.in(-0.7, 0.7)], f: GLOSS }, 10); }, (t, r) => { for (let i = 0; i < 5; i++) t.ball(r.in(0.45, 1), i ? 0xffffff : 0xdff3fa, { p: [r.in(-0.5, 0.5), r.in(0.35, 0.9), r.in(-0.7, 0.7)], f: GLOSS }, 10); }, (t, r) => { for (let i = 0; i < 4; i++) t.ball(r.in(0.6, 1.1), i ? 0xffffff : 0xfbe3ec, { p: [r.in(-0.5, 0.5), r.in(0.3, 0.8), r.in(-0.7, 0.7)], f: GLOSS }, 10); }] },
    post: (t) => { t.cyl(0.17, 0.17, 1.9, 0xdfe4e6, { p: [0, 0.9, 0], f: CHROME }, 10).ball(0.27, 0xdfe4e6, { p: [0, 1.9, 0], f: CHROME }, 12); }, rail: [0xdfe4e6, CHROME, 1.5],
    pier: (t, h) => { t.box(3.4, h, 1.4, 0xc08a52, { p: [0, h / 2, 0], f: WOOD }, 0.2); },
    ramp: [0xf3c546, 0xd9a52e, CRUMB], slick: { color: 0xf6b9d4, opacity: 0.8, rough: 0.05 },
    water: { y: -1.2, color: 0x25b0c4, deep: 0x0b6e86, clear: 0.8 },
    place: [[T.duck, 40, 34, 2.4], [T.boat, -40, 40, 1], [T.sponge, 62, -26, 0.4], [T.shampoo, -84, -8, 0.3], [T.gel, -56, -14, -0.5], [T.tap, -128, -96, 0.9], [T.duckBlue, 14, -36, -0.6], [T.soap, 0, 26, 0.7], [T.duck, 104, -92, -0.4], [T.oil, -30, -98, 0.2], [T.brush, 22, 50, 1.4], [T.boat, 78, -92, 1.7], [T.shampoo, -132, 60, 1.1]],
    scatter: [[T.foam, 34], [T.duckBlue, 4], [T.soap, 4], [T.duck, 3], [T.sponge, 3]],
    obstacle: { duck: (t) => duck(t, 2.5, [0, -2.8, 0]), drop: (t) => { t.turn([[0, 0], [1.2, 0.25], [2.0, 1.2], [2.1, 2.2], [1.6, 3.5], [0.7, 5], [0, 6.2]], 0x7fd3e6, { f: [0.05, 0.1, 0.12, 0] }, 28).ball(0.4, 0xffffff, { p: [0.8, 2.9, 1.5], s: [0.6, 1, 0.4], f: GLOSS }, 8); } },
    air: 'bubble', gate: [0x48a9b8, 0xffffff],
  },
  sewing: {
    room: (x, r, w, h) => {
      grad(x, h, [[0, '#10142e'], [0.45, '#1c2246'], [0.56, '#191a36'], [1, '#0d0e20']]);
      fill(x, '#28346a', w * 0.08, h * 0.16, w * 0.15, h * 0.27); fill(x, '#4a63a8', w * 0.09, h * 0.18, w * 0.13, h * 0.23); fill(x, '#28346a', w * 0.152, h * 0.16, 2, h * 0.27); x.fillStyle = '#f2f0dc'; x.beginPath(); x.arc(w * 0.125, h * 0.25, 4, 0, 7); x.fill();
      glow(x, w * 0.62, h * 0.2, h * 0.34, 'rgba(255,196,110,.95)', 'rgba(255,170,80,0)'); glow(x, w * 0.35, h * 0.44, h * 0.1, 'rgba(255,160,90,.35)', 'rgba(0,0,0,0)');
      blobs(x, r, 30, [h * 0.36, h * 0.5], [3, 8], ['#2f2a52', '#3a2f4f', '#243356', '#4a3448']);
    },
    sun: { color: 0xffc27a, power: 3.3, from: [-34, 78, -40] }, sky: [0x6a7fd0, 0x5a3a4a, 1.25], env: 0.5, exposure: 1.18, fog: [0x1c2246, 110, 400],
    road: { map: () => painted(1024, 1024, (x, r, w, h) => {
      // A dressmaker's tape: ticks along both edges and big numbers.
      fill(x, '#f3c93f'); mottle(x, w, h, 5, 0.05, r);
      fill(x, '#fbe38a', w * 0.02, 0, w * 0.012, h); fill(x, '#fbe38a', w * 0.968, 0, w * 0.012, h);
      for (let i = 0; i < 20; i++) { const L = i % 10 === 0 ? 0.2 : i % 5 === 0 ? 0.13 : 0.08; fill(x, '#2b1d12', 0, i * h / 20, w * L, 7); fill(x, '#2b1d12', w * (1 - L), i * h / 20, w * L, 7); }
      x.fillStyle = '#2b1d12'; x.font = `700 ${w * 0.17}px 'Barlow Semi Condensed', 'Arial Narrow', sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let i = 0; i < 2; i++) x.fillText(String(8 - i), w * 0.5, (i + 0.5) * h / 2);
      for (let i = 0; i < w; i += 5) fill(x, `rgba(120,80,20,${0.02 + r() * 0.05})`, i, 0, 2, h);
      for (let i = 0; i < h; i += 5) fill(x, `rgba(255,255,255,${0.02 + r() * 0.06})`, 0, i, w, 2);
    }), rough: 0.62, bump: 0.4, tile: 22 },
    bridge: { map: () => painted(512, 512, (x, r, w, h) => { fill(x, '#c4304a'); for (let i = 0; i < 260; i++) fill(x, `rgba(${r() < 0.5 ? '255,190,200' : '80,0,20'},${r() * 0.09})`, 0, r() * h, w, 1 + r() * 2); for (const a of [0.03, 0.95]) fill(x, '#e8c46a', w * a, 0, w * 0.02, h); for (let i = 0; i < 4; i++) { x.fillStyle = '#f0d9a0'; x.beginPath(); x.arc(w / 2, (i + 0.5) * h / 4, w * 0.022, 0, 7); x.fill(); } }), rough: 0.34, bump: 0.15, tile: 12, sheen: 1 },
    land: { map: () => painted(1024, 1024, (x, r, w, h) => {
      const cols = ['#3b4a86', '#5a3f78', '#2f6470', '#7a3f5c', '#46589a', '#3a7a6a'], n = 4, s = w / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = cols[(i * 2 + j * 3 + ((i * j) % 2)) % 6], kind = (i + j * 2) % 4; fill(x, c, i * s, j * s, s, s); x.save(); x.beginPath(); x.rect(i * s, j * s, s, s); x.clip();
        for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) { const px = i * s + (a + 0.5) * s / 7, py = j * s + (b + 0.5) * s / 7; x.fillStyle = x.strokeStyle = 'rgba(255,240,215,.3)'; if (kind === 0) { x.beginPath(); x.arc(px, py, s * 0.022, 0, 7); x.fill(); } else if (kind === 1 && b === 0) fill(x, 'rgba(255,240,215,.16)', px - s * 0.03, j * s, s * 0.05, s); else if (kind === 2 && (a + b) % 2) fill(x, 'rgba(255,240,215,.12)', px - s / 14, py - s / 14, s / 7, s / 7); else if (kind === 3 && (a + b) % 2) { for (let q = 0; q < 5; q++) { x.beginPath(); x.arc(px + Math.cos(q * 1.257) * s * 0.022, py + Math.sin(q * 1.257) * s * 0.022, s * 0.014, 0, 7); x.fill(); } } }
        x.restore(); }
      x.strokeStyle = 'rgba(255,244,220,.75)'; x.lineWidth = 4; x.setLineDash([15, 11]); for (let i = 0; i < n; i++) for (const o of [-9, 9]) { const p = (i * s + o + w) % w; x.beginPath(); x.moveTo(p, 0); x.lineTo(p, h); x.stroke(); x.beginPath(); x.moveTo(0, p); x.lineTo(w, p); x.stroke(); }
      for (let i = 0; i < w; i += 3) { fill(x, `rgba(0,0,0,${r() * 0.12})`, i, 0, 1.5, h); fill(x, `rgba(255,255,255,${r() * 0.07})`, 0, i, w, 1.5); }
    }), rough: 0.96, bump: 0.8, tile: 1, size: 70 },
    kerb: [0xc4303a, 0xf4ead2], kerbFinish: CLOTH, under: [0x8f2038, CLOTH],
    border: { gap: 2.6, build: (['d9483b', 'f0c23e', '3f9fc6', '67a83c', 'f08fb4', 'f4ead2'].map((c) => (t: Toy, r: Rand): void => { buttonProp(t, 1.15, parseInt(c, 16), [0, 1.0, 0.12], [Math.PI / 2 - 0.12, 0, r.in(0, 3)], r() < 0.5 ? 2 : 4); })) },
    post: (t) => { t.cyl(0.07, 0.05, 2.4, 0xe4e7ea, { p: [0, 1.1, 0], f: METAL }, 8).ball(0.42, 0xf0c23e, { p: [0, 2.3, 0], f: GLOSS }, 14); }, rail: [0xf4ead2, CLOTH, 1.5],
    pier: (t, h) => { let y = h, i = 0; while (y > 0.4) { const k = Math.min(4.2, y); t.cyl(1.5, 1.5, k, [0x3f9fc6, 0xf0c23e, 0x67a83c][i % 3], { p: [0, y - k / 2, 0], f: CLOTH }, 22).puck(2.1, 0.5, 0xe2b679, { p: [0, y - 0.25, 0], f: WOOD }, 24).puck(2.1, 0.5, 0xe2b679, { p: [0, y - k + 0.25, 0], f: WOOD }, 24); y -= k; i++; } },
    ramp: [0xc4303a, 0x8f2038, CLOTH], slick: { color: 0xf0a83a, opacity: 0.85, rough: 0.1 },
    place: [[S.reels, 34, 40, 0], [S.cushion, -42, -24, 0], [S.scissors, 98, -20, 0.6], [S.yarn, -96, -40, 0.4], [S.jar, 62, -62, 0], [S.cloth, -58, 72, 0.2], [S.reelTall, -34, -44, 0], [S.thimble, 46, -12, 0], [S.reels, 104, 0, 0], [S.cloth, 14, -34, 1.2], [S.cushion, 146, 20, 0], [S.yarn, -136, 70, 0], [S.cloth, 66, -104, 0.7], [S.jar, -140, -80, 0]],
    scatter: [[S.pins, 14], [S.buttons, 16], [S.thimble, 6], [S.reelTall, 6], [S.reelDown, 7], [S.yarnRed, 5], [S.reels, 3]],
    obstacle: { needle: (t) => { t.cyl(0.34, 0.12, 9, 0xe4e7ea, { p: [0, 4.5, 0], f: METAL }, 14).cyl(1.5, 1.5, 7, 0xaeb5ba, { p: [0, 11.5, 0], f: METAL }, 24).box(4.2, 0.5, 4.2, 0xd5d9dc, { p: [0, 0.5, 0], f: METAL }, 0.2).cyl(0.3, 0.3, 8, 0xd5d9dc, { p: [1.4, 4.5, 0], f: METAL }, 10); }, spool: (t) => { t.cyl(1.9, 1.9, 5, 0x3f9fc6, { r: [0, 0, 0], f: CLOTH }, 28).puck(2.6, 0.8, 0xe2b679, { p: [0, 2.7, 0], f: WOOD }, 30).puck(2.6, 0.8, 0xe2b679, { p: [0, -2.7, 0], f: WOOD }, 30); }, yarn: (t) => yarnBall(t, 2.6, 0xf08a3c, [0, 0, 0]) },
    air: 'glow', lamp: { at: [-36, 58, 24], color: 0xffb867, power: 2600 }, gate: [0x3b4a86, 0xf3c93f],
    extra: () => undefined,
  },
};
export { LAMP, machine, toast, CHINA };
