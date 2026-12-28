import { describe, expect, it } from 'vitest';
import { CHAMPIONS, championDrive, Diary, gapTo, SPOONS, spoonOf } from '../src/sim/champions';
import { PACES, RACER_IDS } from '../src/sim/config';
import { Race } from '../src/sim/race';
import { CUPS, TRACK_IDS } from '../src/sim/tracks';
import { cupKey } from '../src/save';
import { built } from './built';

describe.each(TRACK_IDS)('the champion of %s', (id) => {
  const { drives } = CHAMPIONS[id];
  it('needs exactly the time shown for each teaspoon', () => { SPOONS.forEach((s, i) => { const d = championDrive(built[id], id, i); expect(Math.abs(d.time - drives[i][2]), s).toBeLessThan(0.0051); expect(d.path.length).toBe(d.run!.length * 4); }); });
  it('gets faster from copper to gold, with steps worth trying for', () => { expect(drives[1][2] - drives[0][2]).toBeGreaterThan(3); expect(drives[2][2] - drives[1][2]).toBeGreaterThan(3); });
  it('keeps silver and gold for those who do more than hold on', () => {
    for (const racer of RACER_IDS) {
      const race = new Race({ track: built[id], pace: 'dash', you: racer, rivals: 0, seed: 11, items: false, alone: true }), you = race.you!; you.help = 0.85; you.lane = 1;
      while (!you.done && race.time < 260) { you.input.gas = race.time > -0.2; race.step(1 / 60); race.events.length = 0; }
      expect(you.done).toBe(true); expect(spoonOf(id, you.time), racer).toBeGreaterThan(1);
    }
  });
});
it('a time wins the best teaspoon it is good enough for', () => {
  const [g, s, c] = CHAMPIONS.garden.drives.map((d) => d[2]);
  expect([g - 1, g, g + 0.01, s, c, c + 0.01, undefined].map((t) => spoonOf('garden', t))).toEqual([0, 0, 1, 1, 2, 3, 3]);
});
it('the gap says how far behind or ahead of the champion you are', () => {
  const d = championDrive(built.bath, 'bath', 1), k = 400; expect(gapTo(d, d.run![k] / 10, 40)).toBeCloseTo(0, 1); expect(gapTo(d, d.run![k] / 10, 41.5)).toBeCloseTo(1.5, 1); expect(gapTo(d, d.run![k] / 10, 39)).toBeCloseTo(-1, 1); expect(gapTo({ time: 9, path: [] }, 50, 4)).toBeNull();
});
it('your own drive is written down from the start signal to the line', () => {
  const race = new Race({ track: built.breakfast, pace: 'dash', you: 'pim', rivals: 0, seed: 3, items: false, alone: true }), you = race.you!, d = new Diary(); you.help = 0.85; you.lane = 1; you.input.gas = true;
  while (!you.done && race.time < 200) { race.step(1 / 60); race.events.length = 0; d.note(race, you); }
  expect(you.done).toBe(true); expect(d.run.length).toBeGreaterThan(you.time * 10 - 2); expect(d.run.length).toBeLessThan(you.time * 10 + 12); expect(d.run.at(-1)! / 10).toBeGreaterThan(race.laps * race.track.length - 6);
});
it('the cups hold known tracks once, and keep their prizes apart', () => {
  for (const c of Object.values(CUPS)) { expect(new Set(c.tracks).size).toBe(c.tracks.length); for (const t of c.tracks) expect(TRACK_IDS).toContain(t); }
  expect(CUPS.crumb.tracks).toHaveLength(4); expect(CUPS.grand.tracks).toHaveLength(TRACK_IDS.length);
  const keys = (['crumb', 'grand'] as const).flatMap((c) => (Object.keys(PACES) as (keyof typeof PACES)[]).map((p) => cupKey(c, p))); expect(new Set(keys).size).toBe(6); expect(cupKey('crumb', 'dash')).toBe('dash');
});
