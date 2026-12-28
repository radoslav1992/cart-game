import type { TrackId } from '../sim/tracks';

/** Bars are split by "|", eight eighth-notes each. A dot is silence, a dash holds the note before it. */
export interface Song { bpm: number; swing: number; voice: 'whistle' | 'squeezebox' | 'marimba' | 'clarinet' | 'ukulele' | 'brass' | 'chimes'; chords: string[]; tune: string[]; bass: number[] }
const bars = (s: string): string[] => s.split('|').flatMap((b) => { const n = b.trim().split(/\s+/); if (n.length !== 8) throw new Error(`Bar with ${n.length} notes: ${b}`); return n; });

export const SONGS: Record<TrackId, Song> = {
  breakfast: { bpm: 136, swing: 0.16, voice: 'whistle', bass: [0, -1, -1, 7, 0, -1, 7, -1],
    chords: 'C Am F G C Am Dm G F G Em Am F G C C'.split(' '),
    tune: bars(`G4 . E4 G4 C5 . B4 C5 | A4 . E4 A4 C5 - - . | A4 . F4 A4 C5 . D5 C5 | B4 - G4 - D4 - - . | G4 . E4 G4 C5 . B4 C5 | E5 . D5 C5 A4 - - . | D5 . C5 A4 F4 . A4 B4 | C5 - G4 . C5 - - . |
      A4 C5 F5 . E5 . C5 . | D5 . B4 . G4 - - . | G4 B4 E5 . D5 . B4 . | C5 . A4 . E4 - - . | F4 A4 C5 . D5 . C5 . | B4 . D5 . F5 - D5 . | E5 . C5 . G4 . E4 . | C5 - - . . . . .`) },
  garden: { bpm: 128, swing: 0, voice: 'squeezebox', bass: [0, -1, 7, -1, 0, -1, 7, -1],
    chords: 'G C G D G C D G Em C G D Em C D D'.split(' '),
    tune: bars(`D5 . B4 D5 G5 . D5 B4 | C5 . E5 . C5 . G4 . | B4 . D5 . G4 A4 B4 C5 | A4 - D5 - A4 - - . | D5 . B4 D5 G5 . D5 B4 | E5 . G5 . E5 . C5 . | D5 C5 A4 . F#4 . A4 . | G4 - B4 . G4 - - . |
      E5 - - F#5 G5 . E5 . | C5 - - D5 E5 . G4 . | B4 . D5 . G5 . D5 . | F#5 - E5 - D5 - - . | G5 . F#5 . E5 . B4 . | E5 . D5 . C5 . G4 . | A4 B4 C5 D5 E5 F#5 A5 . | F#5 . D5 . A4 . . .`) },
  bath: { bpm: 116, swing: 0, voice: 'marimba', bass: [0, -1, -1, 0, -1, -1, 7, -1],
    chords: 'F Bb C F Dm Bb C F Bb C F Dm Bb C F F'.split(' '),
    tune: bars(`C5 . . A4 . . C5 . | D5 . . Bb4 . . F4 . | E5 . . C5 . . G4 . | F5 - . C5 A4 - . . | A4 . . D5 . . F5 . | D5 . . Bb4 . . D5 . | C5 . D5 . E5 . G5 . | F5 - - . . . . . |
      F5 . D5 . . Bb4 . D5 | G5 . E5 . . C5 . E5 | A5 . F5 . . C5 . F5 | A4 - D5 - F5 - - . | D5 . F5 . . D5 . Bb4 | C5 . E5 . . G4 . C5 | F5 . C5 . A4 . F4 . | F4 - - . . . . .`) },
  sewing: { bpm: 132, swing: 0.1, voice: 'clarinet', bass: [0, -1, -1, -1, 7, -1, -1, -1],
    chords: 'Dm Dm Gm A Dm Bb A Dm F C Gm Dm Bb Gm A A'.split(' '),
    tune: bars(`D5 . F5 . E5 D5 C#5 D5 | A4 - - . A4 Bb4 A4 G4 | G4 . Bb4 . D5 . C5 Bb4 | A4 - C#5 - E5 - - . | F5 . D5 . E5 D5 C#5 D5 | F5 . D5 . Bb4 . F4 . | E4 G4 A4 C#5 E5 . C#5 . | D5 - - . . . . . |
      A4 . C5 . F5 - C5 . | G4 . C5 . E5 - C5 . | Bb4 . D5 . G5 . F5 D5 | F5 - E5 - D5 - - . | D5 . F5 . Bb5 . A5 F5 | G5 . D5 . Bb4 . G4 . | A4 . C#5 . E5 . G5 . | F5 . E5 . C#5 . A4 .`) },
  beach: { bpm: 122, swing: 0, voice: 'ukulele', bass: [0, -1, -1, 7, -1, -1, 7, -1],
    chords: 'C F G C C F G C Am F C G Am F G C'.split(' '),
    tune: bars(`E5 . . G5 . E5 C5 . | A4 . . C5 . A4 F4 . | B4 . D5 . G5 . F5 D5 | E5 - - . C5 - . . | G5 . . E5 . G5 C5 . | A5 . . F5 . C5 A4 . | G4 B4 D5 . F5 . D5 B4 | C5 - - . . . . . |
      A4 . C5 . E5 - . C5 | F5 . E5 . C5 - . A4 | G4 . C5 . E5 - . G5 | D5 - - . B4 . D5 . | E5 . C5 . A4 . C5 E5 | F5 . A5 . F5 . C5 . | G5 . F5 . D5 . B4 . | C5 - - . G4 . C5 .`) },
  tree: { bpm: 126, swing: 0.16, voice: 'chimes', bass: [0, -1, 7, -1, 12, -1, 7, -1],
    chords: 'F Dm Bb C F Dm Gm C Bb F Gm Dm Bb C F C'.split(' '),
    tune: bars(`A4 . C5 F5 . C5 A4 . | D5 . F5 . A5 . F5 D5 | Bb4 . D5 F5 . D5 Bb4 . | G4 . C5 . E5 - - . | F5 . A5 . G5 F5 C5 . | D5 . A4 . F4 . A4 D5 | G4 Bb4 D5 . G5 . F5 D5 | E5 - - . C5 . . . |
      D5 . F5 . Bb5 - F5 . | C5 . F5 . A5 - F5 . | Bb4 . D5 . G5 F5 D5 . | A4 - D5 - F5 - - . | F5 . D5 . Bb4 D5 F5 . | E5 . G5 . E5 C5 G4 . | A4 . C5 . F5 . E5 F5 | G5 - E5 - C5 - - .`) },
  workshop: { bpm: 138, swing: 0.22, voice: 'brass', bass: [0, -1, 7, -1, 0, -1, 7, 0],
    chords: 'Gm Gm Cm D Gm Eb D Gm Bb F Cm Gm Eb Cm D D'.split(' '),
    tune: bars(`G4 . Bb4 . D5 . Bb4 G4 | G4 . Bb4 . D5 - . . | C5 . Eb5 . G5 . Eb5 C5 | D5 - - . A4 . F#4 . | G4 . Bb4 . D5 . G5 . | Eb5 . G5 . Bb4 . Eb5 . | D5 C5 A4 . F#4 . A4 . | G4 - - . . . . . |
      D5 . D5 F5 . D5 Bb4 . | C5 . C5 F5 . C5 A4 . | Eb5 . D5 . C5 . G4 . | Bb4 - A4 - G4 - . . | G4 . Bb4 . Eb5 . G5 . | Eb5 . C5 . G4 . C5 . | D5 . F#5 . A5 . F#5 D5 | C5 . A4 . F#4 . D4 .`) },
};
const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Half steps above the lowest C. */
export function pitch(name: string): number { const [, l, a, o] = /^([A-G])([#b]?)(\d)?$/.exec(name)!; return STEPS[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12 * Number(o ?? 0); }
export const hertz = (p: number): number => 16.3516 * 2 ** (p / 12);
export const chord = (name: string): number[] => { const minor = name.endsWith('m'), r = pitch(minor ? name.slice(0, -1) : name); return [r, r + (minor ? 3 : 4), r + 7]; };
