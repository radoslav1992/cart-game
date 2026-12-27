export const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How much of the way to go in `dt` when `rate` closes most of the distance in 1 / rate seconds. */
export const ease = (rate: number, dt: number): number => 1 - Math.exp(-rate * dt);
/** Brings an angle between -PI and PI. */
export const wrap = (a: number): number => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

/** Random numbers that repeat for the same seed, so a race can be replayed in a test. */
export type Rand = (() => number) & { in(a: number, b: number): number; pick<T>(list: readonly T[]): T };
export function rng(seed: number): Rand {
  let a = seed >>> 0;
  const f = (() => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }) as Rand;
  f.in = (lo, hi) => lo + f() * (hi - lo);
  f.pick = (list) => list[Math.floor(f() * list.length)];
  return f;
}
