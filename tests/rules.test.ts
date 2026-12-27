import { describe, expect, it } from 'vitest';
import { Car, idle } from '../src/sim/car';
import { ITEMS, ODDS, type ItemId } from '../src/sim/config';
import { Race } from '../src/sim/race';
import { TRACKS } from '../src/sim/tracks';
import { SONGS } from '../src/audio/songs';
import { built } from './built';

const race = (rivals = 3): Race => { const r = new Race({ track: built.breakfast, pace: 'dash', you: 'pim', rivals, seed: 5 }); while (r.time < 0) r.step(1 / 60); r.events.length = 0; return r; };
const step = (r: Race, seconds: number, each?: () => void): void => { for (let i = 0; i < seconds * 60; i++) { each?.(); r.step(1 / 60); } };
/** Puts a car somewhere on the road, driving along it. */
function place(c: Car, r: Race, s: number, lat = 0, v = 0): void {
  const p = r.track.point(s, lat); Object.assign(c, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: Math.sin(p.yaw) * v, vz: Math.cos(p.yaw) * v, vy: 0, grounded: true }); c.spot = r.track.find(p.x, p.z, p.i); c.run = s;
}
const kinds = (r: Race): string[] => r.events.map((e) => e.kind);

describe('sweets', () => {
  it.each(Object.keys(ITEMS) as ItemId[])('%s can be won in some position', (id) => { expect(ODDS[id]).toHaveLength(8); expect(Math.max(...ODDS[id])).toBeGreaterThan(0); });
  it('a sweet turns into an item after a moment', () => {
    const r = race(), you = r.you!, b = r.boxes[2]; Object.assign(you, { x: b.x, y: b.y, z: b.z }); you.spot = r.track.find(b.x, b.z, b.i);
    r.step(1 / 60); expect(you.roulette).toBeGreaterThan(0); step(r, 1.3); expect(you.item).not.toBeNull(); expect(kinds(r)).toContain('box');
  });
  it('three sugar cubes can be used three times', () => { const r = race(), you = r.you!; you.item = 'sugar3'; you.count = 3; for (const left of [2, 1, 0]) { r.use(you); expect(you.boost).toBeGreaterThan(1); expect(you.count).toBe(left); } expect(you.item).toBeNull(); });
  it('a marble spins the car in front', () => {
    const r = race(), you = r.you!, foe = r.cars.find((c) => !c.human)!; r.cars.forEach((c, i) => place(c, r, 300 + i * 40, 5)); place(you, r, 20); place(foe, r, 32);
    you.item = 'marble'; you.count = 1; r.use(you); step(r, 1); expect(kinds(r)).toContain('spin'); expect(r.things).toHaveLength(0);
  });
  it('a wasp finds the next car ahead, and a bubble stops it', () => {
    for (const bubble of [0, 60]) {
      const r = race(1), you = r.you!, foe = r.cars.find((c) => !c.human)!; place(foe, r, 120, 0, 28); place(you, r, 30, 0, 28); you.rank = 2; foe.rank = 1; foe.bubble = bubble;
      you.item = 'wasp'; you.count = 1; r.use(you); expect(r.things[0].target).toBe(foe.id); step(r, 8); expect(kinds(r)).toContain(bubble ? 'pop' : 'spin');
    }
  });
  it('jam lies behind you and does not catch you at once', () => { const r = race(0), you = r.you!; place(you, r, 60, 0, 25); you.item = 'jam'; you.count = 1; you.input.gas = true; r.use(you); step(r, 1); expect(you.spin).toBe(0); expect(r.things).toHaveLength(1); expect(r.things[0].spot.s).toBeLessThan(you.spot.s - 8); });
  it('pepper only reaches those in front', () => { const r = race(), you = r.you!; r.cars.forEach((c, i) => { c.rank = i + 1; }); you.rank = 3; r.cars[2].rank = 4; you.item = 'pepper'; you.count = 1; r.use(you); for (const c of r.cars) if (c !== you) expect(c.sneeze > 0).toBe(c.rank < 3); });
  it('a cork cannot be hit', () => { const r = race(), you = r.you!; you.item = 'cork'; you.count = 1; r.use(you); expect(r.strike(you, 'spin')).toBe(false); expect(you.spin).toBe(0); });
});

describe('driving', () => {
  const straight = (help = 0): { r: Race; you: Car } => { const r = race(0), you = r.you!; you.help = help; place(you, r, 5, 0, 20); return { r, you }; };
  it('a long drift pays out a boost, a short one nothing', () => {
    const t = built.garden, sum = (i: number): number => { let a = 0; for (let k = 0; k < 40; k++) a += t.turn[(i + k) % t.n]; return a; }, ramps = (i: number): boolean => { for (let k = 0; k < 60; k++) if (t.ramp((i + k) * t.step, 0)) return true; return false; };
    let bend = 0; for (let i = 0; i < t.n; i += 5) if (t.kind[i] === 0 && !ramps(i) && Math.abs(sum(i)) > Math.abs(sum(bend))) bend = i;
    const way = Math.sign(sum(bend));
    for (const [seconds, paid] of [[0.5, false], [1.9, true]] as const) {
      const r = new Race({ track: t, pace: 'dash', you: 'pim', rivals: 0, seed: 1 }), you = r.you!; r.time = 1; place(you, r, bend * t.step, 0, 20);
      step(r, seconds, () => { Object.assign(you.input, { gas: true, drift: true, steer: way * (you.drift && you.spot.lat * way > 1 ? -0.8 : 0.7) }); }); expect(you.drift).toBe(way);
      Object.assign(you.input, { drift: false, steer: 0 }); r.events.length = 0; r.step(1 / 60); expect(kinds(r).includes('boost')).toBe(paid);
    }
  });
  it('steering help keeps a car on the road that drives straight on', () => {
    const wide = (help: number): number => { const { r, you } = straight(help); let out = 0; step(r, 14, () => { you.input.gas = true; if (Math.abs(you.spot.lat) > r.track.w[you.spot.i]) out++; }); return out; };
    expect(wide(0.85)).toBeLessThan(wide(0) * 0.5);
  });
  describe('following the road, as on phones', () => {
    const drive = (id: keyof typeof built, each: (you: Car, t: number) => void, seconds = 40): { r: Race; you: Car; off: number } => {
      const r = new Race({ track: built[id], pace: 'dash', you: 'pim', rivals: 0, seed: 3 }), you = r.you!; Object.assign(you, { help: 0.85, lane: 1 }); let off = 0;
      step(r, seconds, () => { you.input.gas = r.time > -0.2; each(you, r.time); if (Math.abs(you.spot.lat) > r.track.w[you.spot.i]) off++; }); return { r, you, off: off / 60 };
    };
    it.each(Object.keys(built) as (keyof typeof built)[])('%s can be driven without touching the wheel', (id) => {
      const { you, off } = drive(id, () => {}); expect(you.run).toBeGreaterThan(600); expect(off).toBeLessThan(4);
    });
    it('the wheel moves the car across the road and lets it stay there', () => {
      const mean = (steer: number): number => { let sum = 0, n = 0; drive('breakfast', (you, t) => { you.input.steer = t > 3 ? steer : 0; if (t > 5) { sum += you.spot.lat; n++; } }, 16); return sum / n; };
      expect(mean(0.6)).toBeGreaterThan(mean(0) + 1.2); expect(mean(-0.6)).toBeLessThan(mean(0) - 1.2);
    });
    it('a drift goes the way of the bend, whatever the thumb does, and ends with it', () => {
      let wrong = 0, drifted = 0, ends = 0, was = 0;
      drive('garden', (you, t) => {
        Object.assign(you.input, { drift: t > 2 && Math.floor(t * 0.5) % 2 === 1, steer: Math.sin(t * 7) * 0.4 });
        const j = (you.spot.i + 12) % built.garden.n; if (you.drift) { drifted++; if (built.garden.turn[j] * you.drift < -0.02) wrong++; }
        if (was && !you.drift && you.input.drift) ends++; was = you.drift;
      }, 60);
      expect(drifted).toBeGreaterThan(120); expect(wrong).toBeLessThan(drifted * 0.12); expect(ends).toBeGreaterThan(0);
    });
  });
  it('a car that misses the jump comes back past the gap', () => {
    const r = new Race({ track: built.bath, pace: 'dash', you: 'pim', rivals: 0, seed: 1 }), you = r.you!, at = r.track.at(6.6); r.time = 1; place(you, r, at, 0, 3); you.y -= 1; you.grounded = false; you.crumbs = 8;
    step(r, 5); expect(kinds(r)).toEqual(expect.arrayContaining(['lost', 'back'])); expect(you.lost).toBe(0); expect(you.spot.s).toBeGreaterThan(r.track.at(6.78) - 1); expect(you.crumbs).toBe(5); expect(you.y).toBeGreaterThan(r.track.y[you.spot.i] - 1);
  });
  it('a hop is as short downhill as on the flat', () => {
    const t = built.garden, air = (i: number): number => { const r = new Race({ track: t, pace: 'dash', you: 'pim', rivals: 0, seed: 1 }), you = r.you!; r.time = 1; place(you, r, i * t.step, 0, 24); step(r, 0.1); you.input.drift = true; let n = 0; step(r, 0.8, () => { if (!you.grounded) n++; }); return n / 60; };
    let down = 0, flat = 0; const slope = (i: number): number => (t.y[(i + 24) % t.n] - t.y[i]) / 24, bent = (i: number): number => Math.max(...[0, 6, 12, 18].map((k) => Math.abs(slope((i + k) % t.n) - slope(i)))), clear = (i: number): boolean => { for (let k = -4; k < 50; k++) if (t.kind[(i + k + t.n) % t.n] || t.ramp((i + k) * t.step, 0)) return false; return bent(i) < 0.06; };
    for (let i = 0; i < t.n; i += 3) if (clear(i)) { if (slope(i) < slope(down)) down = i; if (Math.abs(slope(i)) < Math.abs(slope(flat))) flat = i; }
    expect(slope(down)).toBeLessThan(-0.08); expect(air(down)).toBeLessThan(air(flat) + 0.12);
  });
  it('going backwards over the line does not count as a lap', () => { const r = race(0), you = r.you!; place(you, r, 2); you.run = 2; step(r, 3, () => { you.input = { ...idle(), brake: true }; }); expect(you.run).toBeLessThan(0); expect(you.lap).toBe(0); expect(you.laps).toHaveLength(0); });
  it('pressing go just after "1" is a flying start, and far too early stalls', () => {
    for (const [from, kind] of [[-0.6, 'boost'], [-3, 'stall']] as const) { const r = new Race({ track: built.breakfast, pace: 'dash', you: 'pim', rivals: 0 }); while (r.time < 0.02) { r.you!.input.gas = r.time > from; r.step(1 / 60); } expect(kinds(r)).toContain(kind); }
  });
});

it('time trials start with three sugar cubes and no sweets on the road', () => { const r = new Race({ track: built.garden, pace: 'dash', you: 'fig', rivals: 0, items: false, alone: true }); expect(r.you!.item).toBe('sugar3'); expect(r.boxes).toHaveLength(0); expect(r.cars).toHaveLength(1); });
it('every tune fits its chords', () => { for (const [id, s] of Object.entries(SONGS)) { expect(TRACKS).toHaveProperty(id); expect(s.tune).toHaveLength(s.chords.length * 8); } });
