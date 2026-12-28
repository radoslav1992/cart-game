import * as THREE from 'three';
import type { Rand } from '../sim/math';
import type { Flyer } from './life';
import type { Model, Prop } from './props';
import { speckle, wrapped } from './textures';
import type { Finish, Toy } from './Toy';

export type Draw = (x: CanvasRenderingContext2D, rnd: () => number, w: number, h: number) => void;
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
  border: { gap: number; build: ((t: Toy, r: Rand) => void)[]; lift?: number; /** Glowing parts go bright and dim, one kind after the other. */ twinkle?: boolean };
  /** Posts and rail along bridges that have them. */
  post: (t: Toy) => void; rail: [color: number, finish: Finish, height: number];
  pier: (t: Toy, h: number, wet: boolean) => void;
  ramp: [color: number, side: number, finish: Finish];
  slick: { color: number; opacity: number; rough: number };
  /** Water in a tub with a rim, in a pond, or a sea that goes on to the horizon on one side. */
  water?: { y: number; color: number; deep: number; clear: number; shape: 'tub' | 'pond' | 'sea' };
  /** How high the ground is beyond the edge of the land, if it goes on. */
  beyond?: (x: number, z: number, edge: number) => number;
  /** A wall behind the far edge, with things hanging on it. */
  wall?: Surface & { wide: number; high: number; hang: Prop };
  /** Named places for big things: [model, x, z, turn]. The rest is scattered from `scatter`. */
  place: [Model, number, number, number][];
  scatter: [Model, number][];
  obstacle: Record<string, (t: Toy) => void>;
  /** The part of an obstacle that stays where it is. */
  stand?: Record<string, (t: Toy) => void>;
  /** Blades along the road: how many, 1 being a lawn, and how green or yellow. */
  grass?: { many: number; hue: number };
  /** Light in the air: what drifts past. */
  air: 'dust' | 'pollen' | 'bubble' | 'glow' | 'sand' | 'shavings' | 'needles';
  lamp?: { at: [number, number, number]; color: number; power: number };
  gate: [number, number];
  /** What flies about. The bath has its bubbles. */
  flyer?: Flyer;
}

export const fill = (x: CanvasRenderingContext2D, c: string, a = 0, b = 0, w = 9999, h = 9999): void => { x.fillStyle = c; x.fillRect(a, b, w, h); };
export const planks = (a: string[], cols: number, line: string, along = true): Draw => (x, r, w, h) => {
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
export const blobs = (x: CanvasRenderingContext2D, r: () => number, n: number, y: [number, number], size: [number, number], colors: string[]): void => { for (let i = 0; i < n; i++) { x.fillStyle = colors[Math.floor(r() * colors.length)]; const s = size[0] + r() * (size[1] - size[0]), px = r() * x.canvas.width, py = y[0] + r() * (y[1] - y[0]); wrapped(x, x.canvas.width, 9999, px, py, s, () => { x.beginPath(); x.ellipse(0, 0, s, s * (0.7 + r() * 0.8), 0, 0, 7); x.fill(); }); } };
export const grad = (x: CanvasRenderingContext2D, h: number, stops: [number, string][]): void => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([k, c]) => g.addColorStop(k, c)); x.fillStyle = g; x.fillRect(0, 0, x.canvas.width, h); };
export const glow = (x: CanvasRenderingContext2D, px: number, py: number, r: number, c: string, end = 'rgba(0,0,0,0)'): void => { const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, c); g.addColorStop(1, end); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); };
