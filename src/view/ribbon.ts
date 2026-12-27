import * as THREE from 'three';
import type { Track } from '../sim/track';

export type Runs = [from: number, to: number][];
/** Unbroken stretches of samples for which `keep` holds. `to` may run past the end of the lap. */
export function runs(track: Track, keep: (kind: number) => boolean): Runs {
  const { n, kind } = track, out: Runs = [];
  let first = 0;
  while (first < n && keep(kind[first]) === keep(kind[(first + n - 1) % n])) first++;
  if (first === n) return keep(kind[0]) ? [[0, n]] : [];
  for (let k = 0; k < n;) {
    const i = (first + k) % n;
    if (!keep(kind[i])) { k++; continue; }
    let len = 0;
    while (len < n && keep(kind[(i + len) % n])) len++;
    out.push([i, i + len]); k += len;
  }
  return out;
}

/**
 * Sweeps a cross-section along the road. `shape` gives, for a sample, points as [sideways, height above the
 * road, u]; neighbouring points with the same place start a new face, so edges stay crisp.
 */
export function sweep(track: Track, list: Runs, shape: (i: number, k: number) => [number, number, number][], tile: number, caps = false): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], at: number[] = [], index: number[] = [], { n, step, length } = track;
  // A whole number of repeats per lap, so the pattern meets itself at the line.
  const per = Math.max(1, Math.round(length / tile)) / n;
  for (const [a, b] of list) {
    const base = pos.length / 3;
    let width = 0;
    for (let k = a; k <= b; k++) {
      const i = ((k % n) + n) % n, row = shape(i, k);
      width = row.length;
      for (const [lat, up, u] of row) {
        const p = track.point(i * step, lat);
        pos.push(p.x, p.y + up, p.z); uv.push(u, k * per); at.push(k * step);
      }
    }
    for (let k = 0; k < b - a; k++) for (let j = 0; j + 1 < width; j++) {
      const p = base + k * width + j, q = p + width;
      if (pos[p * 3] === pos[p * 3 + 3] && pos[p * 3 + 1] === pos[p * 3 + 4] && pos[p * 3 + 2] === pos[p * 3 + 5]) continue;
      index.push(p, p + 1, q, p + 1, q + 1, q);
    }
    if (caps) for (const [k, flip] of [[0, true], [b - a, false]] as const) { const o = base + k * width; for (let j = 1; j + 1 < width; j++) index.push(...(flip ? [o, o + j + 1, o + j] : [o, o + j, o + j + 1])); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('along', new THREE.Float32BufferAttribute(at, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A sheet lying on the road, from one distance to another and between two sideways offsets. */
export function patch(track: Track, from: number, to: number, lat0: number, lat1: number, up: (s: number, lat: number) => number, across = 6, along = 1): THREE.BufferGeometry {
  const rows = Math.max(2, Math.ceil((to - from) / along)), pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= across; c++) {
    const s = from + ((to - from) * r) / rows, lat = lat0 + ((lat1 - lat0) * c) / across, p = track.point(s, lat);
    pos.push(p.x, p.y + up(s, lat), p.z); uv.push(c / across, r / rows);
    if (r < rows && c < across) { const a = r * (across + 1) + c, b = a + across + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index); g.computeVertexNormals();
  return g;
}
