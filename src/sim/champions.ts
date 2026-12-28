import type { RacerId } from './config';
import { Race } from './race';
import type { Track } from './track';
import type { TrackId } from './tracks';

/** A drive as lists of numbers, ten times a second: x, y, z and direction in hundredths, and how far the car had come in tenths. */
export interface Drive { time: number; path: number[]; run?: number[] }
/** The three teaspoons, best first. */
export const SPOONS = ['golden', 'silver', 'copper'] as const;
export type Spoon = (typeof SPOONS)[number];
interface Champion { racer: RacerId; /** For each teaspoon: how hard the champion drives, which of its drives it is, and the time that takes. */ drives: [pull: number, seed: number, time: number][] }

/** Who holds the teaspoons. Copper is a careful drive, silver takes drifts, gold takes a clean and quick one. */
export const CHAMPIONS: Record<TrackId, Champion> = {
  breakfast: { racer: 'dot', drives: [[1, 3, 88.18], [0.96, 2, 93.68], [0.89, 2, 100.73]] },
  garden: { racer: 'bramble', drives: [[1.07, 1, 86.22], [0.89, 4, 93.47], [0.86, 3, 99.62]] },
  bath: { racer: 'olive', drives: [[1.07, 1, 103.4], [0.93, 4, 109.52], [0.9, 4, 116.23]] },
  sewing: { racer: 'juno', drives: [[1.05, 3, 130.03], [1.03, 3, 138.13], [0.98, 1, 144.28]] },
  beach: { racer: 'pim', drives: [[0.99, 2, 96.62], [0.97, 3, 101.03], [0.95, 4, 106.02]] },
  workshop: { racer: 'tuck', drives: [[1.04, 2, 119.7], [0.96, 4, 123.47], [1.01, 2, 128.57]] },
  tree: { racer: 'moss', drives: [[1.09, 3, 114.13], [1.04, 3, 118.28], [1.01, 3, 124.18]] },
};
const cents = (t: number): number => Math.round(t * 100);
/** Which teaspoon a time wins: 0 golden, 1 silver, 2 copper, 3 none. */
export const spoonOf = (id: TrackId, time: number | undefined): number => { const at = time === undefined ? -1 : CHAMPIONS[id].drives.findIndex((d) => cents(time) <= cents(d[2])); return at < 0 ? 3 : at; };

/** Writes a car's drive down while it goes. */
export class Diary implements Drive {
  time = 0; path: number[] = []; run: number[] = [];
  note(race: Race, car: { x: number; y: number; z: number; yaw: number; run: number; done: boolean; time: number }): void {
    if (race.time < 0 || car.done && car.time < race.time - 1 || Math.floor(race.time * 10) < this.run.length) return;
    this.path.push(Math.round(car.x * 100), Math.round(car.y * 100), Math.round(car.z * 100), Math.round(car.yaw * 100)); this.run.push(Math.round(car.run * 10)); this.time = car.time;
  }
}
const kept = new Map<string, Drive>();
/** The champion's drive for a teaspoon. It is driven afresh the first time, which takes a few hundredths of a second. */
export function championDrive(track: Track, id: TrackId, spoon: number): Drive {
  const key = `${id}${spoon}`, was = kept.get(key); if (was) return was;
  const { racer, drives } = CHAMPIONS[id], [pull, seed] = drives[spoon], race = new Race({ track, pace: 'dash', you: null, rivals: 1, seed, items: false, alone: true, grid: [racer], pull }), car = race.cars[0], d = new Diary();
  while (race.time < 300 && !(car.done && race.time > car.time + 1)) { race.step(1 / 60); race.events.length = 0; d.note(race, car); }
  d.time = car.time; kept.set(key, d); return d;
}
/** Seconds you are behind a drive (below zero: ahead of it), by when it was where you are now. */
export function gapTo(d: Drive, run: number, time: number): number | null {
  const r = d.run; if (!r || time < 0.5 || run < 5) return null;
  let lo = 0, hi = r.length - 1; const want = run * 10; if (r[hi] <= want) return null;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (r[mid] <= want) lo = mid; else hi = mid; }
  return time - (lo + (want - r[lo]) / Math.max(1, r[hi] - r[lo])) / 10;
}
