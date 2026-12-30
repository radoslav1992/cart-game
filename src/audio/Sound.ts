import type { Car } from '../sim/car';
import { clamp, ease, lerp } from '../sim/math';
import type { Race } from '../sim/race';
import type { TrackId } from '../sim/tracks';
import { chord, hertz, pitch, SONGS } from './songs';

type Sfx = 'hop' | 'level1' | 'level2' | 'level3' | 'boost' | 'wall' | 'bump' | 'land' | 'trick' | 'spin' | 'squash' | 'sneeze' | 'pop' | 'splash' | 'fall' | 'box' | 'crumb' | 'item' | 'tick' | 'count' | 'go'
  | 'lap' | 'last' | 'win' | 'lose' | 'stall' | 'shatter' | 'stomp' | 'draft' | 'roll' | 'buzz' | 'jam' | 'bubble' | 'pepper' | 'cork' | 'click' | 'move' | 'wrong';
interface Tone { type?: OscillatorType; f0: number; f1?: number; dur: number; gain?: number; at?: number }
interface Noise { type?: BiquadFilterType; f0: number; f1?: number; q?: number; dur: number; gain?: number; at?: number }
/** A motor: two buzzing waves behind a filter. */
interface Motor { a: OscillatorNode; b: OscillatorNode; f: BiquadFilterNode; g: GainNode; pan: StereoPannerNode; pitch: number }

/** Every sound is made on the spot. There are no sound files. */
export class Sound {
  private ctx: AudioContext | null = null; private master!: GainNode; private sfx!: GainNode; private shots!: GainNode; private music!: GainNode; private noiseBuf!: AudioBuffer;
  private last = new Map<Sfx, number>(); private motors: Motor[] = []; private hiss!: { f: BiquadFilterNode; g: GainNode }; private wind!: { f: BiquadFilterNode; g: GainNode };
  private song: TrackId | null = null; private step = 0; private nextStep = 0; private hurry = 0; private mellow = false; private quiet = false;
  volume = { sounds: 0.8, music: 0.6 };

  /** Browsers only allow sound after a press, so this runs on the first one. */
  unlock(): void {
    if (this.quiet && !this.ctx) return;
    if (this.ctx) { if (this.ctx.state === 'suspended' && !this.quiet) void this.ctx.resume(); return; }
    if (typeof AudioContext === 'undefined') return;
    const ctx = (this.ctx = new AudioContext()), comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.connect(ctx.destination);
    const bus = (to: AudioNode, v: number): GainNode => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    this.master = bus(comp, 0.7); this.sfx = bus(this.master, this.volume.sounds); this.music = bus(this.master, this.volume.music * 0.5);
    // Single sounds sit well above the motors, which never stop.
    this.shots = bus(this.sfx, 1.9);
    this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (let k = 0; k < 2; k++) {
      const a = ctx.createOscillator(), b = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = bus(this.sfx, 0), pan = ctx.createStereoPanner();
      a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; f.Q.value = 2.4; g.disconnect(); a.connect(f); b.connect(f); f.connect(g).connect(pan).connect(this.sfx); a.start(); b.start();
      this.motors.push({ a, b, f, g, pan, pitch: 0 });
    }
    const air = (type: BiquadFilterType, q: number): { f: BiquadFilterNode; g: GainNode } => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = bus(this.sfx, 0); s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.Q.value = q; s.connect(f).connect(g); s.start(); return { f, g }; };
    this.hiss = air('bandpass', 3); this.wind = air('lowpass', 0.6);
  }
  set(sounds: number, music: number): void { this.volume = { sounds, music }; if (!this.ctx) return; this.sfx.gain.setTargetAtTime(sounds, this.ctx.currentTime, 0.03); this.music.gain.setTargetAtTime(music * 0.5, this.ctx.currentTime, 0.03); }
  /** While the page is hidden or an advert is on, nothing plays. */
  hush(on: boolean): void { this.quiet = on; if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()); }

  private tone({ type = 'sine', f0, f1 = f0, dur, gain = 0.3, at = 0 }: Tone, out: AudioNode, t0 = this.ctx!.currentTime): void {
    const ctx = this.ctx!, t = t0 + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  private noise({ type = 'bandpass', f0, f1 = f0, q = 1, dur, gain = 0.3, at = 0 }: Noise, out: AudioNode, t0 = this.ctx!.currentTime): void {
    const ctx = this.ctx!, t = t0 + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  play(id: Sfx, vol = 1, pan = 0): void {
    if (!this.ctx || this.ctx.state !== 'running' || vol < 0.03) return;
    const now = this.ctx.currentTime; if (now - (this.last.get(id) ?? -9) < 0.05) return; this.last.set(id, now);
    let out: AudioNode = this.shots; if (vol < 0.99 || pan) { const g = this.ctx.createGain(), p = this.ctx.createStereoPanner(); g.gain.value = vol; p.pan.value = clamp(pan, -1, 1); g.connect(p).connect(this.shots); out = g; }
    const v = 0.95 + Math.random() * 0.1, tone = (t: Tone): void => this.tone(t, out), noise = (n: Noise): void => this.noise(n, out), arp = (n: number[], gap: number, dur: number, type: OscillatorType = 'triangle', gain = 0.2, from = 0): void => n.forEach((f0, i) => tone({ type, f0, dur, gain, at: from + i * gap }));
    switch (id) {
      case 'hop': tone({ f0: 230 * v, f1: 480, dur: 0.11, gain: 0.3 }); break;
      case 'level1': arp([784, 988], 0.045, 0.12, 'triangle', 0.14); break;
      case 'level2': arp([988, 1318], 0.045, 0.14, 'triangle', 0.16); break;
      case 'level3': arp([1318, 1568, 2093], 0.045, 0.18, 'triangle', 0.17); break;
      case 'boost': noise({ f0: 500, f1: 3600, q: 0.6, dur: 0.6, gain: 0.8 }); tone({ type: 'sawtooth', f0: 130, f1: 620, dur: 0.38, gain: 0.2 }); break;
      case 'wall': tone({ f0: 160 * v, f1: 60, dur: 0.14, gain: 0.4 }); noise({ type: 'lowpass', f0: 1800, f1: 300, dur: 0.12, gain: 0.26 }); break;
      case 'bump': tone({ type: 'triangle', f0: 330 * v, f1: 150, dur: 0.1, gain: 0.3 }); noise({ f0: 1500, q: 2, dur: 0.06, gain: 0.2 }); break;
      case 'land': tone({ f0: 130 * v, f1: 48, dur: 0.16, gain: 0.42 }); noise({ type: 'lowpass', f0: 900, f1: 200, dur: 0.12, gain: 0.22 }); arp([1900 * v, 2500 * v], 0.03, 0.05, 'triangle', 0.05); break;
      case 'trick': arp([659, 880, 1175], 0.05, 0.12, 'square', 0.06); break;
      case 'spin': for (let i = 0; i < 4; i++) tone({ type: 'triangle', f0: 900 - i * 130, f1: 420 - i * 60, dur: 0.16, gain: 0.2, at: i * 0.15 }); noise({ f0: 2400, f1: 700, q: 3, dur: 0.6, gain: 0.16 }); break;
      case 'squash': tone({ f0: 120, f1: 36, dur: 0.3, gain: 0.6 }); tone({ type: 'square', f0: 700, f1: 180, dur: 0.28, gain: 0.08, at: 0.05 }); break;
      case 'sneeze': noise({ type: 'highpass', f0: 1200, f1: 3600, dur: 0.22, gain: 0.05 }); noise({ f0: 2600 * v, f1: 900, q: 0.8, dur: 0.24, gain: 0.34, at: 0.26 }); tone({ type: 'triangle', f0: 640 * v, f1: 300, dur: 0.18, gain: 0.16, at: 0.26 }); break;
      case 'pop': tone({ f0: 420 * v, f1: 1100, dur: 0.07, gain: 0.3 }); noise({ type: 'highpass', f0: 3000, dur: 0.05, gain: 0.16 }); break;
      case 'splash': noise({ type: 'lowpass', f0: 2600, f1: 260, dur: 0.6, gain: 0.44 }); tone({ f0: 300, f1: 90, dur: 0.3, gain: 0.2 }); break;
      case 'fall': tone({ type: 'triangle', f0: 1200, f1: 180, dur: 0.75, gain: 0.16 }); break;
      case 'box': noise({ f0: 3400 * v, q: 1.5, dur: 0.12, gain: 0.2 }); arp([1175, 1568, 2093], 0.035, 0.1, 'triangle', 0.13); break;
      case 'crumb': arp([1568 * v, 2093 * v], 0.04, 0.09, 'triangle', 0.1); break;
      case 'tick': tone({ type: 'square', f0: 1200 * v, dur: 0.025, gain: 0.05 }); break;
      case 'item': arp([784, 1175], 0.07, 0.16, 'triangle', 0.18); break;
      case 'count': tone({ type: 'triangle', f0: 392, dur: 0.26, gain: 0.34 }); tone({ type: 'square', f0: 392, dur: 0.12, gain: 0.05 }); break;
      case 'go': tone({ type: 'triangle', f0: 784, dur: 0.6, gain: 0.36 }); tone({ type: 'square', f0: 784, dur: 0.24, gain: 0.06 }); break;
      case 'lap': arp([659, 880, 1318], 0.08, 0.2, 'triangle', 0.18); break;
      case 'last': arp([784, 784, 1046, 1318, 1568], 0.09, 0.2, 'triangle', 0.2); break;
      case 'win': arp([523, 659, 784, 1046, 784, 1046, 1318, 1568], 0.12, 0.34, 'triangle', 0.22); arp([262, 330, 392, 523], 0.24, 0.4, 'sawtooth', 0.05); break;
      case 'lose': arp([523, 494, 440, 392], 0.16, 0.34, 'triangle', 0.18); break;
      case 'stall': tone({ type: 'sawtooth', f0: 130, f1: 40, dur: 0.5, gain: 0.2 }); for (let i = 0; i < 3; i++) noise({ type: 'lowpass', f0: 700, dur: 0.06, gain: 0.3, at: i * 0.13 }); break;
      case 'shatter': for (let i = 0; i < 4; i++) tone({ type: 'triangle', f0: 1900 + Math.random() * 2400, dur: 0.1, gain: 0.08, at: i * 0.02 }); break;
      case 'stomp': tone({ f0: 100, f1: 32, dur: 0.26, gain: 0.55 }); noise({ type: 'lowpass', f0: 1200, f1: 160, dur: 0.18, gain: 0.3 }); break;
      case 'draft': noise({ f0: 700, f1: 2600, q: 1, dur: 0.45, gain: 0.7 }); break;
      case 'roll': tone({ f0: 220, f1: 330, dur: 0.24, gain: 0.24 }); noise({ type: 'lowpass', f0: 700, dur: 0.3, gain: 0.22 }); break;
      case 'buzz': tone({ type: 'sawtooth', f0: 210, f1: 330, dur: 0.5, gain: 0.12 }); tone({ type: 'sawtooth', f0: 216, f1: 322, dur: 0.5, gain: 0.12 }); break;
      case 'jam': noise({ type: 'lowpass', f0: 900, f1: 220, dur: 0.2, gain: 0.4 }); tone({ f0: 260, f1: 90, dur: 0.18, gain: 0.26 }); break;
      case 'bubble': for (let i = 0; i < 5; i++) tone({ f0: 340 + i * 90, f1: 700 + i * 150, dur: 0.08, gain: 0.12, at: i * 0.05 }); break;
      case 'pepper': noise({ type: 'highpass', f0: 5000, dur: 0.12, gain: 0.18 }); noise({ type: 'highpass', f0: 5000, dur: 0.12, gain: 0.18, at: 0.16 }); break;
      case 'cork': tone({ f0: 280, f1: 900, dur: 0.06, gain: 0.5 }); noise({ type: 'highpass', f0: 2200, dur: 0.9, gain: 0.2, at: 0.05 }); break;
      case 'click': tone({ type: 'triangle', f0: 520, f1: 780, dur: 0.08, gain: 0.2 }); noise({ f0: 2600, q: 2, dur: 0.03, gain: 0.12 }); break;
      case 'move': tone({ type: 'triangle', f0: 640 * v, dur: 0.035, gain: 0.08 }); break;
      case 'wrong': arp([330, 262], 0.16, 0.18, 'square', 0.07); break;
    }
  }

  /** Turns what happened in the race into sounds. `ear` is the car the camera follows. */
  hear(race: Race, ear: Car): void {
    if (!this.ctx) return;
    const sin = Math.sin(ear.yaw), cos = Math.cos(ear.yaw);
    for (const e of race.events) {
      const mine = e.car === ear.id, dx = e.x - ear.x, dz = e.z - ear.z, all = e.kind === 'count' || e.kind === 'go', v = mine || all ? 1 : clamp(1 - Math.hypot(dx, dz) / 42) ** 2 * 0.55, pan = mine || all ? 0 : clamp((sin * dz - cos * dx) / 18, -0.8, 0.8);
      switch (e.kind) {
        case 'level': if (mine) this.play(`level${e.n}` as Sfx); break;
        case 'boost': case 'pad': this.play('boost', v, pan); break;
        case 'hop': if (mine) this.play('hop'); break;
        case 'lost': this.play(ear && (race.track.def.id === 'bath' || race.track.def.id === 'beach') ? 'splash' : 'fall', v, pan); break;
        case 'lap': case 'last': if (mine) this.play(e.kind); break;
        case 'crumb': case 'item': case 'draft': case 'stall': if (mine) this.play(e.kind); break;
        case 'finish': if (mine) this.play(e.n <= 3 ? 'win' : 'lose'); break;
        case 'use': this.play((['boost', 'boost', 'roll', 'buzz', 'jam', 'bubble', 'pepper', 'cork'] as const)[e.n], v, pan); break;
        case 'wall': case 'land': this.play(e.kind, v * clamp(e.n / 14, 0.3, 1), pan); break;
        case 'bump': case 'trick': case 'spin': case 'squash': case 'sneeze': case 'pop': case 'box': case 'count': case 'go': case 'shatter': case 'stomp': this.play(e.kind, v, pan); break;
        default: break;
      }
    }
  }

  /** The motors, tyres and wind. Call every frame, with nothing to be silent. */
  drive(race: Race | null, ear: Car | null, dt: number): void {
    const ctx = this.ctx; if (!ctx || !this.motors.length) return;
    const t = ctx.currentTime, set = (m: Motor, c: Car | null, vol: number, pan: number): void => {
      m.g.gain.setTargetAtTime(c ? vol : 0, t, 0.06); if (!c) return;
      const v = Math.abs(c.speed) / c.top, revs = race && race.time < 0 ? (c.input.gas ? 0.55 + Math.sin(t * 40) * 0.04 : 0.08) : v;
      // Three small gears, so that speeding up sounds like speeding up.
      const gear = Math.min(2, Math.floor(revs * 2.6)), inGear = revs * 2.6 - gear, f = (62 + inGear * 46 + gear * 24 + (c.boost > 0 ? 26 : 0)) * (1.12 - c.mass * 0.12) * (c.grounded ? 1 : 1.16);
      m.pitch = lerp(m.pitch || f, f, ease(9, dt)); m.a.frequency.setTargetAtTime(m.pitch, t, 0.03); m.b.frequency.setTargetAtTime(m.pitch * 2.005, t, 0.03); m.f.frequency.setTargetAtTime(320 + revs * 900 + (c.input.gas ? 260 : 0), t, 0.05); m.pan.pan.setTargetAtTime(pan, t, 0.05);
    };
    if (!race || !ear) { this.motors.forEach((m) => set(m, null, 0, 0)); this.hiss.g.gain.setTargetAtTime(0, t, 0.05); this.wind.g.gain.setTargetAtTime(0, t, 0.05); return; }
    set(this.motors[0], ear, 0.032, 0);
    let near: Car | null = null, best = 26; for (const c of race.cars) { const d = Math.hypot(c.x - ear.x, c.z - ear.z); if (c !== ear && d < best) { best = d; near = c; } }
    set(this.motors[1], near, 0.024 * (1 - best / 26), near ? clamp((Math.sin(ear.yaw) * (near.z - ear.z) - Math.cos(ear.yaw) * (near.x - ear.x)) / 12, -0.8, 0.8) : 0);
    const slide = ear.grounded && (ear.drift || ear.spin > 0) ? 1 : ear.grounded && ear.ground.surface === 'side' && ear.speed > 5 ? 0.6 : 0;
    this.hiss.f.frequency.setTargetAtTime(ear.drift ? 1500 + ear.level * 420 : 700, t, 0.06); this.hiss.g.gain.setTargetAtTime(slide * 0.075, t, 0.04);
    this.wind.f.frequency.setTargetAtTime(300 + Math.abs(ear.speed) * 26, t, 0.1); this.wind.g.gain.setTargetAtTime(clamp(Math.abs(ear.speed) / 45) ** 2 * 0.2 + (ear.boost > 0 ? 0.06 : 0), t, 0.1);
  }

  /** `mellow` leaves out most of the drums, for the menus. */
  band(song: TrackId | null, mellow = false): void { if (song !== this.song) { this.song = song; this.step = 0; this.nextStep = 0; } this.mellow = mellow; this.hurry = 0; }
  /** The last lap is played faster and a little higher. */
  rush(): void { this.hurry = 1; }
  update(): void {
    const { ctx, song } = this; if (!ctx || !song || ctx.state !== 'running' || !this.volume.music) return;
    const s = SONGS[song], now = ctx.currentTime, eighth = 60 / ((s.bpm * (this.mellow ? 0.84 : 1) * (1 + this.hurry * 0.11))) / 2;
    if (this.nextStep < now - 0.3) this.nextStep = now + 0.06;
    while (this.nextStep < now + 0.14) { this.beat(this.step, this.nextStep, eighth); this.nextStep += eighth * (this.step % 2 ? 1 - s.swing : 1 + s.swing); this.step = (this.step + 1) % (s.chords.length * 8); }
  }
  private beat(step: number, t: number, len: number): void {
    const s = SONGS[this.song!], out = this.music, k = step % 8, bar = Math.floor(step / 8), up = this.hurry ? 2 : 0, c = chord(s.chords[bar]), soft = this.mellow;
    const b = s.bass[k]; if (b >= 0) { const f0 = hertz(c[0] + 24 + b + up) * (c[0] + b > 14 ? 0.5 : 1) * 1; this.tone({ type: 'triangle', f0, dur: len * 1.7, gain: 0.42 }, out, t); this.tone({ f0: f0 * 2, dur: len, gain: 0.08 }, out, t); }
    if (k % 2 === 1) for (const n of c) this.tone({ type: s.voice === 'marimba' ? 'sine' : 'triangle', f0: hertz(n + 48 + up), dur: 0.11, gain: 0.075 }, out, t);
    const name = s.tune[step]; if (name !== '.' && name !== '-') { let hold = 1; while (s.tune[step + hold] === '-') hold++; this.lead(pitch(name) + up, t, len * hold * 0.92, s.voice, soft ? 0.7 : 1); }
    if (!soft) {
      if (k === 0 || k === 4 || (k === 7 && bar % 4 === 3)) this.tone({ f0: 140, f1: 44, dur: 0.14, gain: 0.5 }, out, t);
      if (k === 2 || k === 6) this.noise({ f0: 1900, q: 0.7, dur: 0.1, gain: 0.2 }, out, t);
      this.noise({ type: 'highpass', f0: 7800, dur: k % 2 ? 0.05 : 0.025, gain: k % 2 ? 0.07 : 0.04 }, out, t);
    } else if (k === 2 || k === 6) this.noise({ type: 'highpass', f0: 6000, dur: 0.06, gain: 0.05 }, out, t);
  }
  private lead(p: number, t: number, dur: number, voice: string, vol: number): void {
    const f = hertz(p), out = this.music;
    if (voice === 'marimba') { this.tone({ f0: f, dur: 0.42, gain: 0.3 * vol }, out, t); this.tone({ f0: f * 4, dur: 0.09, gain: 0.08 * vol }, out, t); this.tone({ type: 'triangle', f0: f * 2, dur: 0.16, gain: 0.05 * vol }, out, t); return; }
    if (voice === 'chimes') { for (const [k, d, v] of [[1, 0.9, 0.2], [2.76, 0.4, 0.06], [5.4, 0.18, 0.035], [2, 0.6, 0.05]]) this.tone({ type: 'sine', f0: f * k, dur: d, gain: v * vol }, out, t); return; }
    if (voice === 'ukulele') { for (const [type, k, d, v] of [['triangle', 1, 0.5, 0.26], ['sawtooth', 1.003, 0.16, 0.05], ['sine', 2, 0.3, 0.09], ['sine', 3.01, 0.1, 0.05]] as [OscillatorType, number, number, number][]) this.tone({ type, f0: f * k, dur: d, gain: v * vol }, out, t); return; }
    const ctx = this.ctx!, g = ctx.createGain(), lp = ctx.createBiquadFilter(), v = ctx.createOscillator(), depth = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = voice === 'whistle' ? 5200 : voice === 'clarinet' ? 1700 : 2300;
    // Brass opens up as it is blown.
    if (voice === 'brass') { lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(3000, t + 0.05); lp.frequency.linearRampToValueAtTime(1500, t + 0.05 + dur); lp.Q.value = 1.4; }
    v.frequency.value = 5.6; depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(f * 0.009, t + Math.min(0.25, dur)); v.connect(depth);
    const peak = (voice === 'whistle' ? 0.2 : voice === 'clarinet' ? 0.13 : 0.075) * vol; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.02); g.gain.setValueAtTime(peak * 0.85, t + Math.max(0.03, dur - 0.04)); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.03);
    for (const [type, tune] of (voice === 'whistle' ? [['triangle', 1], ['sine', 2]] : voice === 'clarinet' ? [['square', 1]] : [['sawtooth', 0.996], ['sawtooth', 1.004]]) as [OscillatorType, number][]) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f * tune; depth.connect(o.frequency); o.connect(lp); o.start(t); o.stop(t + dur + 0.06); }
    lp.connect(g).connect(out); v.start(t); v.stop(t + dur + 0.06);
  }
}
