import { describe, expect, it } from 'vitest';
import { RACER_IDS, type PaceId } from '../src/sim/config';
import { Race } from '../src/sim/race';
import { TRACK_IDS, type TrackId } from '../src/sim/tracks';
import { built } from './built';

function run(id: TrackId, pace: PaceId, seed: number, limit = 400): { race: Race; count: Record<string, number>; stuck: number } {
  const race = new Race({ track: built[id], pace, you: null, rivals: 8, seed });
  const count: Record<string, number> = {};
  let stuck = 0;
  while (!race.over && race.time < limit) {
    race.step(1 / 60);
    for (const e of race.events) count[e.kind] = (count[e.kind] ?? 0) + 1;
    race.events.length = 0;
    for (const c of race.cars) { if (!Number.isFinite(c.x + c.y + c.z + c.vx + c.vz + c.yaw)) throw new Error('not a number'); if (race.time > 3 && !c.done && !c.helpless && c.speed < 2) stuck += 1 / 60; }
  }
  return { race, count, stuck };
}

describe.each(TRACK_IDS)('%s', (id) => {
  it('is a road that can be driven', () => {
    const t = built[id];
    let tight = 0, steep = 0;
    for (let i = 0; i < t.n; i++) { tight = Math.max(tight, Math.abs(t.turn[i])); steep = Math.max(steep, Math.abs(t.y[(i + 1) % t.n] - t.y[i]) / t.step); }
    expect(1 / tight).toBeGreaterThan(10);
    expect(steep).toBeLessThan(0.34);
  });
  it.each(['stroll', 'dash', 'rocket'] as const)('rivals finish at %s', (pace) => {
    const { race, count, stuck } = run(id, pace, 7);
    const times = race.cars.map((c) => c.time).sort((a, b) => a - b);
    if (process.env.SHOW) console.log(id, pace, 'first', times[0].toFixed(1), 'last', times[7].toFixed(1), 'best lap', Math.min(...race.cars.flatMap((c) => c.laps)).toFixed(1), 'stuck', stuck.toFixed(1), JSON.stringify(count));
    expect(race.over).toBe(true);
    expect(stuck).toBeLessThan(20);
    expect(count.lost ?? 0).toBeLessThan(26);
  });
});

it('anyone can win', () => {
  const wins: Record<string, number> = {};
  TRACK_IDS.forEach((id, k) => { for (let s = 1; s <= 4; s++) { const w = run(id, 'dash', s * 13 + k).race.results()[0].car.racer; wins[w] = (wins[w] ?? 0) + 1; } });
  if (process.env.SHOW) console.log(wins);
  expect(Object.keys(wins).length).toBeGreaterThanOrEqual(4);
  expect(RACER_IDS.length).toBe(8);
}, 60000);
