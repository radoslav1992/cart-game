import type { Drive } from './sim/champions';
import type { PaceId, RacerId } from './sim/config';
import type { CupId, TrackId } from './sim/tracks';

export type Quality = 'auto' | 'high' | 'medium' | 'low';
/** Your best drive on a track. */
export interface Record_ extends Drive { lap: number; racer: RacerId }
/** How much the car follows the road by itself: all along it, only at the edges, or not at all. */
export type Aid = 'lots' | 'some' | 'off';
/** How a phone is steered. */
export type Wheel = 'thumb' | 'arrows' | 'tilt';
export interface Saved {
  racer: RacerId; track: TrackId; pace: PaceId; cup: CupId;
  aid: Aid; wheel: Wheel; buzz: boolean; sounds: number; music: number; /** All sound off, whatever the two sliders say. */ mute: boolean; quality: Quality; calm: boolean;
  /** Step of the automatic picture quality that ran smoothly last time. */
  step: number;
  /** Best finishing place on each track and speed, and in the cups. */
  places: Record<string, number>; cups: Record<string, number>;
  records: Partial<Record<TrackId, Record_>>;
  seen: boolean;
  /** Hints that were shown already. Each one comes once. */
  told: string[];
}
const KEY = 'crumb-rally';
const asks = (q: string): boolean => typeof matchMedia !== 'undefined' && matchMedia(q).matches;
const fresh = (): Saved => ({ racer: 'pim', track: 'breakfast', pace: 'stroll', cup: 'crumb', aid: asks('(pointer: coarse)') ? 'lots' : 'some', wheel: 'arrows', buzz: true, sounds: 0.8, music: 0.6, mute: false, quality: 'auto', calm: asks('(prefers-reduced-motion: reduce)'), step: 0, places: {}, cups: {}, records: {}, seen: false, told: [] });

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
/** Where the best place in a cup is kept. The first cup had no name yet when it was made. */
export const cupKey = (cup: CupId, pace: PaceId): string => cup === 'crumb' ? pace : `${cup}-${pace}`;
