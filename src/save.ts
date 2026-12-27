import type { PaceId, RacerId } from './sim/config';
import type { TrackId } from './sim/tracks';

export type Quality = 'auto' | 'high' | 'medium' | 'low';
/** A drive as a list of numbers: x, y, z and direction, ten times a second, in hundredths. */
export interface Record_ { time: number; lap: number; racer: RacerId; path: number[] }
/** How much the car follows the road by itself: all along it, only at the edges, or not at all. */
export type Aid = 'lots' | 'some' | 'off';
/** How a phone is steered. */
export type Wheel = 'thumb' | 'arrows' | 'tilt';
export interface Saved {
  racer: RacerId; track: TrackId; pace: PaceId;
  aid: Aid; wheel: Wheel; buzz: boolean; sounds: number; music: number; quality: Quality; calm: boolean;
  /** Step of the automatic picture quality that ran smoothly last time. */
  step: number;
  /** Best finishing place on each track and speed, and in the cup. */
  places: Record<string, number>; cups: Partial<Record<PaceId, number>>;
  records: Partial<Record<TrackId, Record_>>;
  seen: boolean;
}
const KEY = 'crumb-rally';
const asks = (q: string): boolean => typeof matchMedia !== 'undefined' && matchMedia(q).matches;
const fresh = (): Saved => ({ racer: 'pim', track: 'breakfast', pace: 'stroll', aid: asks('(pointer: coarse)') ? 'lots' : 'some', wheel: 'thumb', buzz: true, sounds: 0.8, music: 0.6, quality: 'auto', calm: asks('(prefers-reduced-motion: reduce)'), step: 0, places: {}, cups: {}, records: {}, seen: false });

function load(): Saved {
  try {
    const was = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved> & { help?: boolean };
    // Steering help used to be on or off.
    if (was.help === false) was.aid ??= 'off';
    delete was.help;
    return { ...fresh(), ...was };
  } catch { return fresh(); }
}
export const saved = load();
/** Private windows and full disks refuse to save. The game goes on without it. */
export function save(change: Partial<Saved> = {}): void { Object.assign(saved, change); try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* kept until the page closes */ } }
