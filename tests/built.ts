import { Track } from '../src/sim/track';
import { TRACK_IDS, TRACKS, type TrackId } from '../src/sim/tracks';

export const built = Object.fromEntries(TRACK_IDS.map((id) => [id, new Track(TRACKS[id])])) as Record<TrackId, Track>;
