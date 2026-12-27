export type RacerId = 'pim' | 'dot' | 'olive' | 'bramble' | 'juno' | 'tuck' | 'moss' | 'fig';
export interface Racer { name: string; animal: string; car: string;
  /** From 1 to 5, as shown on the choosing screen. */
  speed: number; pickup: number; turning: number; weight: number; color: string }
export const RACERS: Record<RacerId, Racer> = {
  pim: { name: 'Pim', animal: 'Mouse', car: 'Matchbox Mk 2', speed: 3, pickup: 4, turning: 3, weight: 2, color: '#d8432f' },
  dot: { name: 'Dot', animal: 'Ladybird', car: 'Teacup Turbo', speed: 2, pickup: 5, turning: 4, weight: 1, color: '#3f9fc6' },
  olive: { name: 'Olive', animal: 'Frog', car: 'Soap Dish GT', speed: 3, pickup: 3, turning: 5, weight: 2, color: '#67a83c' },
  bramble: { name: 'Bramble', animal: 'Hedgehog', car: 'Sardine Special', speed: 5, pickup: 2, turning: 2, weight: 4, color: '#e2a51f' },
  juno: { name: 'Juno', animal: 'Bee', car: 'Cotton Reel', speed: 4, pickup: 3, turning: 4, weight: 1, color: '#8b5fbf' },
  tuck: { name: 'Tuck', animal: 'Beetle', car: 'Brick Buggy', speed: 3, pickup: 3, turning: 3, weight: 4, color: '#2b7f77' },
  moss: { name: 'Moss', animal: 'Snail', car: 'Walnut Whizz', speed: 4, pickup: 2, turning: 3, weight: 3, color: '#a8693a' },
  fig: { name: 'Fig', animal: 'Mole', car: 'Old Boot', speed: 5, pickup: 1, turning: 2, weight: 5, color: '#4a5a8c' },
};
export const RACER_IDS = Object.keys(RACERS) as RacerId[];

export type ItemId = 'sugar' | 'sugar3' | 'marble' | 'wasp' | 'jam' | 'bubble' | 'pepper' | 'cork';
export const ITEMS: Record<ItemId, { name: string; does: string }> = {
  sugar: { name: 'Sugar cube', does: 'One burst of speed' },
  sugar3: { name: 'Three sugar cubes', does: 'Three bursts of speed' },
  marble: { name: 'Marble', does: 'Rolls ahead, bounces off the edges and spins the first car it meets' },
  wasp: { name: 'Clockwork wasp', does: 'Chases the car in front of you' },
  jam: { name: 'Jam', does: 'A sticky patch behind you' },
  bubble: { name: 'Bubble', does: 'Takes the next hit for you' },
  pepper: { name: 'Pepper', does: 'Makes everyone in front of you sneeze and slow down' },
  cork: { name: 'Fizzy cork', does: 'Fires you up the road, for those far behind' },
};
/** Chances by position, first to last. Leaders get protection, those behind get speed. */
export const ODDS: Record<ItemId, number[]> = {
  sugar: [1, 3, 4, 4, 3, 2, 1, 0],
  sugar3: [0, 0, 1, 2, 4, 4, 4, 3],
  marble: [2, 4, 4, 3, 2, 1, 0, 0],
  wasp: [0, 2, 3, 3, 3, 2, 1, 0],
  jam: [6, 4, 2, 1, 0, 0, 0, 0],
  bubble: [5, 3, 2, 2, 1, 1, 0, 0],
  pepper: [0, 0, 0, 1, 2, 3, 3, 3],
  cork: [0, 0, 0, 0, 1, 3, 5, 8],
};

export type PaceId = 'stroll' | 'dash' | 'rocket';
export const PACES: Record<PaceId, { name: string; blurb: string; top: number; skill: number;
  /** Top speed of rivals next to yours, and how much they wait for you or hurry after you. */
  rivals: number; elastic: number }> = {
  stroll: { name: 'Stroll', blurb: 'Slow cars and kind rivals', top: 25, skill: 0.8, rivals: 0.85, elastic: 0.17 },
  dash: { name: 'Dash', blurb: 'The proper race', top: 30, skill: 0.92, rivals: 0.94, elastic: 0.1 },
  rocket: { name: 'Rocket', blurb: 'Fast cars, sharp rivals', top: 35, skill: 1, rivals: 1, elastic: 0.07 },
};
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
export const LAPS = 3;
export const MAX_CRUMBS = 10;
/** Seconds of drifting for the small, middle and big boost, and how long each one lasts. */
export const DRIFT_AT = [0.85, 1.75, 2.9];
export const DRIFT_BOOST = [0.55, 1.0, 1.65];
