import * as THREE from 'three';
import { Sound } from './audio/Sound';
import { Controls } from './input';
import { save, saved, type Quality } from './save';
import type { Car } from './sim/car';
import { CHAMPIONS, championDrive, Diary, gapTo, SPOONS, spoonOf, type Drive } from './sim/champions';
import { PACES, type PaceId, type RacerId } from './sim/config';
import { clamp, lerp, wrap } from './sim/math';
import { Race } from './sim/race';
import { Track } from './sim/track';
import { TRACKS, type TrackId } from './sim/tracks';
import { PHONE } from './view/device';
import { Lens } from './view/Lens';
import { Chase, Stage } from './view/stage';
import { World } from './view/world';

const DT = 1 / 60;
/** Picture quality in four steps: with the camera finish or not, and the most pixels drawn. */
const STEPS = [{ lens: true, pixels: 3.7e6 }, { lens: true, pixels: 1.9e6 }, { lens: false, pixels: 1.7e6 }, { lens: false, pixels: 0.8e6 }];
const CHOICE: Record<Exclude<Quality, 'auto'>, number> = { high: 0, medium: 2, low: 3 };
export interface Setup { track: TrackId; racer: RacerId; pace: PaceId; trial?: boolean; grid?: RacerId[] }
type View = 'none' | 'demo' | 'show' | 'arrive' | 'race';

const tracks = new Map<TrackId, Track>();
/** Measuring out a track takes a moment, so each is kept once it is made. */
export const trackOf = (id: TrackId): Track => tracks.get(id) ?? tracks.set(id, new Track(TRACKS[id])).get(id)!;

/** Runs the race, the picture and the sound. Knows nothing about menus. */
export class Game {
  readonly renderer: THREE.WebGLRenderer; readonly sound = new Sound(); readonly controls = new Controls();
  world: World | null = null; stage!: Stage; chase!: Chase; race: Race | null = null; setup: Setup | null = null;
  private lens: Lens | null = null; private trackId: TrackId | null = null;
  private view: View = 'none'; private time = 0; private since = 0; private left = 0; private last = 0; private near = 9; private star = 0;
  private step = 0; private slow: number[] = []; private before = 0; private settled = false;
  paused = false;
  /** The site around the game wants it to stand still, for an advert for example. */
  private held = false; private get still(): boolean { return this.paused || this.held; }
  /** Where in the window the car on show stands, from the middle, in parts of the window. */
  frame: [number, number] = [0, 0];
  private diary = new Diary(); private doneFor = 0;
  /** In a time trial, the pale cars on the road: your best drive, and the champion who holds the next teaspoon. */
  ghosts: { drive: Drive; racer: RacerId; color: number; spoon: number | null; at: [number, number, number, number] | null }[] = [];
  /** Called every frame of a race, before the list of happenings is emptied. */
  onFrame: (race: Race, you: Car, dt: number) => void = () => {}; onFinish: () => void = () => {}; private told = false;

  constructor(readonly canvas: HTMLCanvasElement) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping;
    this.quality(saved.quality);
    addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => this.hush());
    this.controls.onAny = () => this.sound.unlock(); this.loud();
    r.setAnimationLoop((t) => this.tick(t));
  }

  /** Sets how loud everything is, from what the player chose. */
  loud(): void { this.sound.set(saved.mute ? 0 : saved.sounds, saved.mute ? 0 : saved.music); }
  private hush(): void { this.sound.hush(document.hidden || this.held); this.last = 0; }
  /** The site around the game asks for silence and stillness, or gives the game back. */
  hold(on: boolean): void { this.held = on; this.controls.clear(); this.hush(); }

  quality(q: Quality): void { this.step = q === 'auto' ? Math.max(saved.step, PHONE ? 2 : 0) : CHOICE[q]; this.settled = q !== 'auto'; this.slow = []; this.before = 0; this.resize(); }
  resize(): void {
    const w = innerWidth, h = innerHeight; if (!w || !h) return;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(STEPS[this.step].pixels / (w * h)))); this.renderer.setSize(w, h, false);
    this.chase?.resize(w, h); this.world?.thin(this.step === STEPS.length - 1);
  }
  /** Draws less when frames take too long. If that did not help, the device is holding frames back on purpose, so the better picture returns. */
  private watch(ms: number): void {
    if (this.settled || this.still || document.hidden || this.view !== 'race' || !this.race || this.race.time < 1) return;
    this.slow.push(ms); if (this.slow.length < 150) return;
    const mid = this.slow.sort((a, b) => a - b)[75]; this.slow = [];
    if (this.before && mid > this.before * 0.92) { this.step--; this.settled = true; }
    else if (mid > 21 && this.step < STEPS.length - 1) { this.before = mid; this.step++; }
    else { this.settled = true; }
    save({ step: this.step }); this.resize();
  }

  /** Builds a place. This blocks for up to a second or two, so cover the picture first. */
  load(id: TrackId): void {
    if (this.trackId === id) return;
    this.stage?.leave(); this.world?.dispose(); this.renderer.renderLists.dispose();
    this.trackId = id; this.world = new World(trackOf(id), id, this.renderer, !PHONE && this.step < 2);
    this.stage = new Stage(this.world); this.chase = new Chase(this.world); this.renderer.toneMappingExposure = this.world.theme.exposure; this.resize();
  }
  private to(view: View): void { this.view = view; this.since = 0; this.left = 0; this.paused = false; this.told = false; this.doneFor = 0; this.controls.driving = view === 'race' || view === 'arrive'; this.controls.clear(); this.frame = [0, 0]; }

  /** A race among rivals to look at behind the menu. */
  demo(): void {
    if (this.view === 'demo') return;
    const race = this.race = new Race({ track: trackOf(this.trackId!), pace: 'dash', you: null, rivals: 8, laps: 999, seed: Math.floor(Math.random() * 1e6) });
    this.setup = null; for (let i = 0; i < 780; i++) race.step(DT);
    race.events.length = 0; this.stage.enter(race, []); this.star = Math.floor(Math.random() * 8); this.to('demo'); this.sound.band(this.trackId, true);
  }
  /** One car on the start line, to be looked at from close by. */
  show(racer: RacerId, near = 9): void { this.race = null; this.setup = null; this.stage.show(racer, trackOf(this.trackId!).point(-6)); const was = this.frame, t = this.view === 'show' ? this.since : 0; this.to('show'); this.frame = was; this.since = t; this.near = near; this.sound.band(this.trackId, true); }

  begin(s: Setup): void {
    this.setup = s; this.load(s.track);
    const race = this.race = new Race({ track: trackOf(s.track), pace: s.pace, you: s.racer, rivals: s.trial ? 0 : 7, seed: Math.floor(Math.random() * 1e6), items: !s.trial, alone: s.trial, grid: s.grid });
    this.diary = new Diary(); this.ghosts = []; this.helpful();
    if (s.trial) {
      const best = saved.records[s.track], spoon = spoonOf(s.track, best?.time) - 1;
      if (best) this.ghosts.push({ drive: best, racer: best.racer, color: 0xcfe9ff, spoon: null, at: null });
      if (spoon >= 0) this.ghosts.push({ drive: championDrive(race.track, s.track, spoon), racer: CHAMPIONS[s.track].racer, color: [0xffc02e, 0xe8eef4, 0xe0814a][spoon], spoon, at: null });
    }
    this.stage.enter(race, this.ghosts); this.to('arrive'); this.sound.band(s.track);
  }
  /** Draws once with everything in view, so that the first seconds of a race do not stutter. */
  warm(): void { this.renderer.compile(this.world!.scene, this.chase.camera); this.draw(0); }
  helpful(): void { const you = this.race?.you; if (you) { you.help = saved.aid === 'off' ? 0 : 0.85; you.lane = saved.aid === 'lots' ? 1 : 0; } }

  private tick(now: number): void {
    const ms = this.last ? now - this.last : 16; this.last = now; const dt = Math.min(0.1, ms / 1000);
    if (!this.world || this.view === 'none') return;
    this.watch(ms); this.sound.update();
    this.draw(dt);
  }
  private draw(dt: number): void {
    const { race, stage, chase, world, sound } = this; if (!world) return;
    const run = this.still ? 0 : dt; this.time += run; this.since += run;
    const you = race?.you, track = world.track; let mix = 0, focus = new THREE.Vector3();
    if (this.view !== 'race' || this.still) this.controls.idle();
    if (race && this.view !== 'arrive') {
      this.left += run;
      if (you && !you.done && !this.still) { this.controls.read(you.input, run); if (race.time < 0) you.input.item = false; }
      while (this.left >= DT) { this.left -= DT; stage.remember(); race.step(DT); if (you && this.setup?.trial) this.diary.note(race, you); }
      mix = this.left / DT;
    }
    if (this.view === 'arrive' && race && you) {
      const p = stage.pose(you.id, 1), t = saved.calm ? 1 : clamp(this.since / 2.3); chase.arrive(p, t); focus.set(p.x, p.y, p.z);
      if (t >= 1) { this.view = 'race'; this.left = 0; }
    } else if (this.view === 'race' && race && you) {
      const p = stage.pose(you.id, mix); chase.follow(you, p, run, saved.calm);
      if (!saved.calm) for (const e of race.events) if (e.car === you.id && !this.still) chase.jolt(e.kind === 'land' ? e.n / 24 : e.kind === 'wall' ? e.n / 16 : e.kind === 'spin' || e.kind === 'squash' ? 1.4 : 0); else if (e.kind === 'stomp' && Math.hypot(e.x - you.x, e.z - you.z) < 16) chase.jolt(0.5);
      focus.set(p.x + Math.sin(p.yaw) * 16, p.y, p.z + Math.cos(p.yaw) * 16); this.haunt(race);
      sound.hear(race, you); sound.drive(this.still ? null : race, you, run); if (race.events.some((e) => e.kind === 'last' && e.car === you.id)) sound.rush();
      this.onFrame(race, you, run);
      if (you.done && !this.told && (this.doneFor += run) > 2.6) { this.told = true; this.onFinish(); }
    } else if (this.view === 'demo' && race) {
      const c = race.cars[this.star], p = stage.pose(this.star, mix); chase.watch(track, p, c.spot.s, this.time); focus.set(p.x, p.y, p.z); sound.drive(null, null, run);
      if (this.since > 26) { this.since = 0; this.star = (this.star + 3) % 8; }
    } else if (this.view === 'show') { const p = track.point(-6); chase.admire(p, this.time, this.near); focus.set(p.x, p.y, p.z); sound.drive(null, null, run); }
    else sound.drive(null, null, run);

    if (run || !race) { stage.update(run, mix, chase.camera); world.update(race, this.time, focus); }
    if (race && !this.still) race.events.length = 0;
    const cam = chase.camera, w = innerWidth, h = innerHeight;
    // On an upright phone the car sits a little higher, clear of the thumbs.
    const [fx, fy] = this.view === 'race' || this.view === 'arrive' ? [0, -0.07 * chase.tall] : this.frame;
    if (fx || fy) cam.setViewOffset(w, h, -fx * w, -fy * h, w, h); else if (cam.view) cam.clearViewOffset();
    cam.updateMatrixWorld();
    if (STEPS[this.step].lens) {
      const lens = (this.lens ??= new Lens(this.renderer)), d = cam.position.distanceTo(focus), shown = this.view === 'show' || this.view === 'demo';
      lens.render(world.scene, cam, stage.sprites, shown ? 0.85 : 0.55, shown ? [d * 0.4, d * 0.7, d * 1.35 + 4, d * 3.2 + 14] : [0.5, 1, 62, 190], chase.rush);
    } else { this.renderer.setRenderTarget(null); this.renderer.render(world.scene, cam); this.renderer.autoClear = false; this.renderer.render(stage.sprites, cam); this.renderer.autoClear = true; }
  }
  /** Rain of paper for the winners. */
  cheer(): void { if (this.view === 'show' && !this.still) this.stage.confetti(this.world!.track.point(-6)); }

  private haunt(race: Race): void {
    const f = race.time * 10, i = Math.floor(f), k = f - i;
    this.ghosts.forEach((g, n) => {
      const p = g.drive.path; g.at = null;
      if (f >= 0 && (i + 2) * 4 <= p.length && Math.hypot(p[i * 4] - p[i * 4 + 4], p[i * 4 + 2] - p[i * 4 + 6]) < 900) {
        const at = (o: number): number => lerp(p[i * 4 + o], p[i * 4 + 4 + o], k) / 100, a = p[i * 4 + 3] / 100, b = p[i * 4 + 7] / 100; g.at = [at(0), at(1), at(2), a + wrap(b - a) * k];
      }
      this.stage.setGhost(n, g.at);
    });
  }
  /** What a time trial is about right now: your best time, the teaspoon to win next, and how far behind its champion you are. */
  chasing(): { best: number | null; spoon: string | null; time: number; gap: number | null } | null {
    const { race, setup } = this, you = race?.you; if (!race || !you || !setup?.trial) return null;
    const own = this.ghosts.find((g) => g.spoon === null), champ = this.ghosts.find((g) => g.spoon !== null), g = champ ?? own;
    return { best: own?.drive.time ?? null, spoon: champ ? SPOONS[champ.spoon!] : null, time: champ ? CHAMPIONS[setup.track].drives[champ.spoon!][2] : 0, gap: g && !you.done ? gapTo(g.drive, you.run, race.time) : null };
  }
  /** Keeps a drive that is the best so far. Returns the old best time, if there was one. */
  keep(you: Car): { best: boolean; old: number | null } {
    const id = this.setup!.track, was = saved.records[id], lap = Math.min(...you.laps), best = !was || you.time < was.time;
    if (best) save({ records: { ...saved.records, [id]: { time: you.time, lap: Math.min(lap, was?.lap ?? lap), racer: you.racer, path: this.diary.path, run: this.diary.run } } }); else if (lap < was.lap) { was.lap = lap; save(); }
    return { best, old: was?.time ?? null };
  }
  get top(): number { return PACES[this.setup?.pace ?? 'dash'].top; }
}
