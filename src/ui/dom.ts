import type { Track } from '../sim/track';

type Child = Node | string | null | undefined | false;
type Props = Record<string, string | number | boolean | EventListener | null | undefined>;
/** Makes an element. Properties starting with "on" are listeners, the rest are attributes. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v === null || v === undefined || v === false) continue; if (typeof v === 'function') e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : String(v)); }
  for (const c of children.flat()) if (c || c === '') e.append(c);
  return e;
}
const art = import.meta.glob('./art/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const picture = (name: string): string => art[`./art/${name}.webp`];
export const img = (name: string, cls = ''): HTMLImageElement => h('img', { src: picture(name), alt: '', class: cls, width: 256, height: 256, draggable: 'false' });

export const clock = (t: number): string => { const c = Math.round(t * 100), m = Math.floor(c / 6000), s = Math.floor(c / 100) % 60; return `${m}:${String(s).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`; };
export const ending = (n: number): string => (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
export const nth = (n: number): string => n + ending(n);

const NS = 'http://www.w3.org/2000/svg';
export const svg = (tag: string, props: Record<string, string | number>): SVGElement => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) e.setAttribute(k, String(v)); return e; };
/** The road from above. Small maps and postcards are drawn from the track itself. */
export function map(track: Track, line: number): SVGSVGElement {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const pad = line * 1.6 + 4, d: string[] = ['', '', ''];
  for (let i = 0; i < track.n; i++) { x0 = Math.min(x0, track.x[i]); x1 = Math.max(x1, track.x[i]); z0 = Math.min(z0, track.z[i]); z1 = Math.max(z1, track.z[i]); }
  let on = -1; for (let q = 0; q <= track.n; q += 3) { const i = q % track.n, k = track.kind[i] === 3 ? -1 : track.kind[i] ? 1 : 0, p = `${track.x[i].toFixed(1)} ${track.z[i].toFixed(1)}`; if (k < 0) { on = -1; continue; } if (on >= 0 && on !== k) d[on] += `L${p}`; d[k] += (on === k ? 'L' : 'M') + p; on = k; }
  const s = svg('svg', { viewBox: `${x0 - pad} ${z0 - pad} ${x1 - x0 + pad * 2} ${z1 - z0 + pad * 2}`, class: 'map', 'aria-hidden': 'true' }) as SVGSVGElement, both = d[0] + d[1];
  s.append(svg('path', { d: both, class: 'edge', 'stroke-width': line * 1.7 }), svg('path', { d: d[0], class: 'way', 'stroke-width': line }), svg('path', { d: d[1] || 'M0 0', class: 'bridge', 'stroke-width': line }));
  const a = track.point(0, -line * 0.9), b = track.point(0, line * 0.9); s.append(svg('path', { d: `M${a.x} ${a.z}L${b.x} ${b.z}`, class: 'start', 'stroke-width': line * 0.5 }));
  return s;
}
