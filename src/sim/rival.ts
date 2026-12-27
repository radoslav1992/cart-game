import type { Car } from './car';
import { clamp, wrap } from './math';
import type { Race } from './race';

interface Mind { offset: number; next: number; wait: number; drifting: number; stuck: number }
const minds = new WeakMap<Car, Mind>();

/** What a rival does with the wheel. It uses the same controls as a player and nothing else. */
export function think(race: Race, car: Car, dt: number): void {
  const { track } = race, { rand } = race, inp = car.input;
  let m = minds.get(car);
  if (!m) minds.set(car, m = { offset: rand.in(-1, 1), next: 0, wait: 0, drifting: 0, stuck: 0 });
  if (race.time < 0) { inp.gas = race.time > -0.5; return; }
  const skill = car.human ? 0.9 : race.skill, v = Math.max(car.speed, 6), { i, s, lat } = car.spot;
  if ((m.next -= dt) < 0) { m.next = rand.in(1.5, 4); m.offset = clamp(m.offset * 0.5 + rand.in(-1, 1) * (1.25 - skill * 0.6), -1, 1); }

  // How sharp the road gets from here on.
  let sharp = 0, mean = 0;
  const reach = Math.round((v * 1.25) / track.step);
  for (let k = 0; k <= reach; k += 3) { const t = track.turn[(i + k) % track.n]; if (Math.abs(t) > Math.abs(sharp)) sharp = t; mean += t; }
  mean /= Math.floor(reach / 3) + 1;

  const look = 6 + v * 0.36, j = track.index(s + look), wide = track.w[j] - 1.8, open = track.kind[j] === 2 || track.kind[track.index(s + look * 2.2)] === 2;
  let want = track.line[j] * (open ? 0.35 : 1) + m.offset * (open ? 0.7 : 2.2);
  // Steer round whatever lies ahead, and towards sweets and strips when they are handy.
  const dodge = (at: number, l: number, r: number, far = 24): void => {
    const d = ((at - s + track.length * 1.5) % track.length) - track.length / 2;
    if (d < 1 || d > far || Math.abs(l - want) > r + 1.7) return;
    want = l + (want >= l && l + r + 1.8 < wide + 1.5 || l - r - 1.8 < -wide - 1.5 ? 1 : -1) * (r + 1.9);
  };
  if (!car.item && !car.roulette) {
    let best = 3.5;
    for (const b of race.boxes) { const d = ((b.s - s + track.length * 1.5) % track.length) - track.length / 2; if (b.off <= 0 && d > 4 && d < 26 && Math.abs(b.lat - want) < best) { best = Math.abs(b.lat - want); want = b.lat; } }
  }
  for (const [at, l] of track.def.pads ?? []) { const d = ((track.at(at) - s + track.length * 1.5) % track.length) - track.length / 2; if (d > 3 && d < 30 && Math.abs(l - want) < 5) want = l; }
  for (const b of track.def.belts ?? []) if (b.speed > 0 && Math.max(track.within(s, b.at), track.within(s + 26, b.at)) >= 0) want = clamp(want, b.lat[0] + 1.3, b.lat[1] - 1.3);
  for (const h of race.obstacles) if (h.def.kind !== 'spray') { if (h.def.kind === 'stomp') dodge(h.s, h.lat, h.def.r, 30); else dodge(h.s, h.lat, h.def.r + 0.6, 30); }
  for (const t of race.things) if (t.kind === 'jam') dodge(t.spot.s, t.spot.lat, t.r, 12 + skill * 10);
  for (const o of race.cars) if (o !== car && o.speed < v - 3) dodge(o.spot.s, o.spot.lat, 1, 12);
  for (const r of track.def.ramps ?? []) if (r.lat) { const d = ((track.at(r.at[0]) - s + track.length * 1.5) % track.length) - track.length / 2; if (d > 0 && d < 34 && skill > 0.9) want = clamp(want, r.lat[0] + 1.2, r.lat[1] - 1.2); }
  want = clamp(want, -wide, wide);

  const p = track.point(s + look, want), aim = wrap(Math.atan2(p.x - car.x, p.z - car.z) - Math.atan2(car.vx || Math.sin(car.yaw), car.vz || Math.cos(car.yaw)) * 0.35 - car.yaw * 0.65);
  const nose = wrap(Math.atan2(p.x - car.x, p.z - car.z) - car.yaw);
  inp.gas = true; inp.brake = false; inp.back = false;

  // The road turns `mean` per unit, and a car sliding gets round it faster than one that is not.
  const bend = Math.abs(sharp) * v, long = Math.abs(mean) * reach * track.step;
  if (!m.drifting && car.grounded && v > 15 && Math.abs(car.steer) < 1.1 && (bend > car.turning * 0.62 || long > 0.62) && Math.abs(mean) > 0.012 && !open && !car.helpless && rand() < skill * 0.12) m.drifting = Math.sign(mean);
  if (m.drifting) {
    const into = nose * -m.drifting;
    inp.drift = true;
    inp.steer = car.drift ? clamp(-aim * 2.6, -1, 1) : m.drifting;
    const now = track.turn[track.index(s + v * 0.35)] * m.drifting;
    if (car.drift && car.drift !== m.drifting || into < -0.42 || now < 0.006 && (car.level > 0 || now < -0.004) || car.helpless || !car.drift && car.grounded && car.air === 0 && rand() < 0.04) { m.drifting = 0; inp.drift = false; }
  } else { inp.drift = false; inp.steer = clamp(-aim * 2.8, -1, 1); }
  if (car.air > 0 && track.ramp(s - 4, lat) > 0 && !car.trick) inp.drift = rand() < skill * 0.2;

  const limit = (car.turning * (m.drifting ? 1.75 : 1.05) * (0.9 + skill * 0.12)) / Math.max(0.012, Math.abs(sharp));
  if (v > limit + 1.5 && car.grounded) { inp.gas = false; inp.brake = v > limit + 7 && !m.drifting; }
  if (open && Math.abs(lat) > track.w[i] - 2 && v > race.top * 0.7) inp.gas = false;
  if (Math.abs(nose) > 1.4) { inp.gas = v < 9; inp.brake = v > 12; }

  // Backing out when pressed against something.
  if (race.time > 2 && Math.abs(car.speed) < 2 && !car.helpless) m.stuck += dt; else if (m.stuck < 1.4) m.stuck = 0;
  if (m.stuck > 1.4) { inp.gas = false; inp.brake = true; inp.drift = false; inp.steer = clamp(nose * 2, -1, 1); if ((m.stuck += dt) > 3.2) m.stuck = 0; }

  if (!car.item || car.done) { m.wait = rand.in(0.6, 3.5); return; }
  if ((m.wait -= dt) > 0) return;
  const straight = Math.abs(sharp) < 0.03, ahead = race.cars.find((o) => o.rank === car.rank - 1), behind = race.cars.find((o) => o.rank === car.rank + 1);
  const gap = (o: Car | undefined): number => o ? Math.abs(o.run - car.run) : 999;
  const now = { sugar: straight, sugar3: straight, cork: true, pepper: car.rank > 2, wasp: gap(ahead) < 70, marble: gap(ahead) < 32 && straight, jam: gap(behind) < 26, bubble: true }[car.item];
  if (now || m.wait < -7) { inp.item = true; m.wait = rand.in(0.8, 2.5); }
}
