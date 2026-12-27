import type { Place, TrackDef } from './track';

const P = (x: number, z: number, more: Partial<Place> = {}): Place => ({ x, z, ...more });
const hills = (x: number, z: number, a: number, k: number): number => a * (Math.sin(x * k + 1.3) * Math.cos(z * k * 1.17 + 0.4) + 0.5 * Math.sin(x * k * 2.1 + z * k * 1.3));

export type TrackId = 'breakfast' | 'garden' | 'bath' | 'sewing';
export const TRACKS: Record<TrackId, TrackDef & { blurb: string }> = {
  breakfast: {
    id: 'breakfast', name: 'Breakfast Table', blurb: 'Wide and friendly. Jump off the toast and mind the orange.', laps: 4, w: 7.4, side: 3.4,
    places: [
      P(-24, 66), P(26, 66), P(72, 62), P(99, 40), P(92, 12), P(60, 3), P(38, -16, { y: 1 }), P(56, -42, { y: 3 }), P(40, -66, { y: 6, w: 8.4 }), P(2, -70, { y: 7, w: 8.4 }),
      P(-26, -56, { y: 4 }), P(-32, -28, { y: 1 }), P(-14, -4), P(-20, 24), P(-48, 32), P(-68, 12), P(-70, -22), P(-88, -48), P(-112, -32), P(-114, 10), P(-102, 48), P(-68, 66),
    ],
    bridges: [{ at: [7.35, 8.7] }], gaps: [[8.7, 8.98]],
    ramps: [{ at: [1.25, 1.5], height: 2.6, lat: [-3.4, 3.4], look: 'toast' }, { at: [8.45, 8.7], height: 1.7, look: 'board' }],
    slicks: [{ at: [12.3, 12.95], lat: [-7, 1.5], kind: 'milk' }],
    hazards: [{ kind: 'roll', at: 18.75, reach: 11, r: 3.1, every: 5.2, look: 'orange' }],
    pads: [[0.95, 0], [8.2, 0], [16.6, -3], [20.7, 3]],
    boxes: [2.5, 6.4, 13.5, 19.6],
    crumbs: [[0.4, 0.8, -4, -4], [3.2, 4.4, -4.5, -4.5], [5.4, 6.2, 3, -3], [9.4, 10.3, 0, -4], [14.2, 15.2, -4, -4], [17.1, 18.2, 4, 4], [20.9, 21.7, -3, 3]],
    land: { x: 268, z: 182, height: () => 0 },
  },
  garden: {
    id: 'garden', name: 'Back Garden', blurb: 'Up and down, over the pond on a plank, and through the sprinkler.', w: 6.8, side: 3.2,
    places: [
      P(70, 78), P(24, 80, { y: 1 }), P(-22, 72, { y: 4 }), P(-54, 84, { y: 3 }), P(-88, 72), P(-104, 42, { y: 1 }), P(-86, 16, { y: 5 }), P(-54, 14, { y: 8 }), P(-34, -8, { y: 6 }), P(-52, -34, { y: 2 }),
      P(-86, -36, { y: 1 }), P(-106, -58, { y: 2 }), P(-90, -86, { y: 3 }), P(-52, -84, { y: 4 }), P(-22, -68, { y: 4.5, w: 5.4 }), P(12, -52, { y: 4.5, w: 5.4 }), P(38, -36, { y: 3 }), P(30, -10, { y: 5 }), P(4, 12, { y: 7 }), P(8, 40, { y: 5 }),
      P(38, 46, { y: 2 }), P(62, 26, { y: 2 }), P(66, -10, { y: 5 }), P(76, -50, { y: 6 }), P(104, -58, { y: 4 }), P(118, -28, { y: 2 }), P(112, 16, { y: 3 }), P(116, 54, { y: 1 }), P(100, 76),
    ],
    bridges: [{ at: [13.75, 15.3], open: true }],
    ramps: [{ at: [2.05, 2.35], height: 2, look: 'leaf' }, { at: [18.15, 18.4], height: 2.2, look: 'leaf' }, { at: [23.05, 23.3], height: 1.8, lat: [-6.8, 0.5], look: 'leaf' }],
    slicks: [{ at: [10.4, 11.1], lat: [-2, 6.8], kind: 'honey' }],
    hazards: [{ kind: 'spray', at: [25.2, 26.6], from: 1, every: 5, look: 'sprinkler' }, { kind: 'roll', at: 5.6, reach: 10, r: 2.7, every: 4.6, look: 'apple' }],
    pads: [[1.75, 0], [12.7, -3], [22.8, -3], [27.8, 0]],
    boxes: [0.8, 7.4, 12.2, 20.3, 26.9],
    crumbs: [[3.1, 4.2, 4, 4], [5.9, 6.8, -4, 0], [9.2, 10.2, -4.2, -4.2], [14, 15.1, 0, 0], [16.3, 17.4, -4, -3], [19.2, 20, 3, 3], [21.2, 22, -3, 3], [24.1, 25, 4, 4]],
    land: { x: 288, z: 226, height: (x, z) => { const pond = Math.hypot((x + 4) / 34, (z + 62) / 20); return hills(x, z, 2.2, 0.035) + 2.2 - (pond < 1.35 ? (1.35 - pond) * 9 + 1 : 0); } },
    drop: 6,
  },
  bath: {
    id: 'bath', name: 'Bath Time', blurb: 'Foam banks, slippery soap and a long drop off the bath rack.', w: 6.8, side: 2.6,
    places: [
      P(-10, 72, { y: 2 }), P(36, 74, { y: 2 }), P(80, 66, { y: 2 }), P(106, 40, { y: 3 }), P(98, 8, { y: 4 }), P(70, -4, { y: 6, w: 6 }), P(34, -4, { y: 8, w: 6 }), P(0, -4, { y: 8, w: 6 }), P(-32, -2, { y: 6, w: 6 }), P(-56, 14, { y: 3 }),
      P(-80, 34, { y: 2 }), P(-108, 22, { y: 2 }), P(-114, -14, { y: 3 }), P(-96, -44, { y: 5 }), P(-62, -48, { y: 5 }), P(-38, -66, { y: 3 }), P(-4, -76, { y: 2 }), P(32, -62, { y: 2 }), P(62, -46, { y: 4 }), P(98, -58, { y: 6 }),
      P(122, -34, { y: 8, w: 6 }), P(128, 12, { y: 9, w: 6 }), P(130, 60, { y: 8, w: 6 }), P(108, 92, { y: 7, w: 6 }), P(66, 100, { y: 6, w: 6 }), P(16, 102, { y: 6, w: 6 }), P(-32, 104, { y: 5, w: 6 }), P(-80, 108, { y: 3.4, w: 7.4 }), P(-102, 87, { y: 2.4, w: 7.4 }), P(-80, 66, { y: 2, w: 7.4 }), P(-44, 68, { y: 2 }),
    ],
    bridges: [{ at: [4.9, 5.5] }, { at: [5.5, 7.9], open: true }, { at: [7.9, 8.3] }, { at: [20.3, 26.5] }], gaps: [[6.5, 6.78]],
    ramps: [{ at: [6.24, 6.5], height: 1.8, look: 'ruler' }, { at: [15.1, 15.4], height: 2, look: 'sponge' }, { at: [24.4, 24.62], height: 1.8, look: 'ruler' }],
    slicks: [{ at: [2.3, 3], lat: [-2, 6.8], kind: 'soap' }, { at: [10.6, 11.4], lat: [-6.8, 1], kind: 'soap' }, { at: [17.4, 18.1], lat: [-1, 6.8], kind: 'soap' }],
    hazards: [{ kind: 'roll', at: 13.4, reach: 9, r: 2.8, every: 5, look: 'duck' }, { kind: 'stomp', at: 22.4, lat: -2.6, r: 2.2, every: 3.4, look: 'drop' }, { kind: 'stomp', at: 22.75, lat: 2.6, r: 2.2, every: 4.3, look: 'drop' }],
    pads: [[0.7, 0], [6.05, 0], [16.4, 3], [25.5, 0]],
    boxes: [1.6, 9.2, 14.4, 19.1, 26.9],
    crumbs: [[3.2, 4.3, -4, -4], [5.1, 6, 0, 0], [7, 8, 0, 0], [11.6, 12.6, -4, -4], [16.8, 17.5, -4, -4], [21, 22, 3, -3], [23, 24, 0, 0], [28.4, 29.4, -4, -4]],
    land: { x: 316, z: 248, height: (x, z) => -7 + hills(x, z, 0.8, 0.05) }, drop: 6,
  },
  sewing: {
    id: 'sewing', name: 'Sewing Table at Night', blurb: 'Lamplight, a ribbon in the air and a sewing machine that never stops.', w: 6.6, side: 3,
    places: [
      P(-40, 84), P(8, 86), P(54, 78, { y: 1 }), P(84, 54, { y: 4 }), P(82, 22, { y: 7 }), P(54, 6, { y: 9, w: 5.8 }), P(20, 8, { y: 10, w: 5.8 }), P(-14, 10, { y: 10, w: 5.8 }), P(-44, 4, { y: 7, w: 5.8 }), P(-72, -14, { y: 3 }),
      P(-76, -46, { y: 1 }), P(-52, -70), P(-22, -60), P(-12, -30), P(-6, 8, { y: -0.5 }), P(-18, 38), P(-52, 46, { y: 1 }), P(-90, 42, { y: 3 }), P(-116, 18, { y: 4 }), P(-114, -20, { y: 3 }),
      P(-118, -60, { y: 2 }), P(-98, -90, { y: 2 }), P(-52, -100, { y: 3 }), P(0, -98, { y: 5 }), P(30, -78, { y: 4 }), P(34, -44, { y: 2 }), P(60, -30, { y: 1 }), P(84, -50, { y: 2 }), P(104, -76, { y: 4 }), P(130, -58, { y: 5 }),
      P(130, -14, { y: 3 }), P(118, 30, { y: 2 }), P(122, 72, { y: 2 }), P(98, 104, { y: 3 }), P(48, 110, { y: 4 }), P(-10, 116, { y: 4 }), P(-66, 121, { y: 2, w: 7.2 }), P(-102, 114, { w: 7.2 }), P(-108, 92, { w: 7.2 }), P(-78, 80, { w: 7.2 }),
    ],
    bridges: [{ at: [4.8, 5.4] }, { at: [5.4, 8.1], open: true }, { at: [8.1, 8.4] }], gaps: [[6, 6.3]],
    ramps: [{ at: [5.72, 6], height: 1.8, look: 'ribbon' }, { at: [22.4, 22.65], height: 2.1, look: 'cushion' }, { at: [30.2, 30.45], height: 2, lat: [-6.6, 0], look: 'cushion' }],
    slicks: [{ at: [26, 26.7], lat: [-1, 6.6], kind: 'honey' }],
    hazards: [{ kind: 'stomp', at: 12.35, lat: 2.4, r: 2.3, every: 2.7, look: 'needle' }, { kind: 'stomp', at: 12.75, lat: -2.4, r: 2.3, every: 3.3, look: 'needle' }, { kind: 'roll', at: 19.6, reach: 10, r: 2.6, every: 4.2, look: 'spool' }, { kind: 'roll', at: 34.6, reach: 10, r: 2.6, every: 5, look: 'yarn' }],
    pads: [[0.8, 0], [5.45, 0], [22.1, 0], [31.6, 3], [36.4, -3]],
    boxes: [2.3, 10.2, 16.6, 20.8, 27.4, 33.5],
    crumbs: [[3.1, 4.4, -3.8, -3.8], [6.7, 7.8, 0, 0], [9.2, 10, 4, 0], [13.2, 14.6, 0, 3], [17.2, 18.3, -4, -4], [21.2, 21.9, -4, 0], [24.1, 25.2, 4, 4], [28.2, 29.3, 4, 4], [32.1, 33.1, -3.5, -3.5], [37.6, 38.8, -4, -4]],
    land: { x: 320, z: 280, height: (x, z) => hills(x, z, 1.6, 0.04) + 0.6 }, drop: 7,
  },
};
export const TRACK_IDS = Object.keys(TRACKS) as TrackId[];
