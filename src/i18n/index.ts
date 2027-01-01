import { SITE } from '../portal';
import { ending, speaker, type Words } from './words';

/** The page says which language it is in: index.html is English, and vite.config.ts makes the Bulgarian page at /bg/ from it. */
export const lang = document.documentElement.lang === 'bg' ? 'bg' : 'en';
// Every file with a text in it waits for this, so a text may be looked up as soon as its file loads.
// Game sites get the game in English only. Their builds leave the rest out.
const words: Words = import.meta.env.MODE !== 'gamepix' && import.meta.env.MODE !== 'gamedistribution' && lang === 'bg' ? (await Promise.all([import('./bg'), import('./bg.css')]))[0].default : {};

/** Says an English text in the language of the page: t('Lap {0}', 2). */
export const t = speaker(words);
const point = (s: string): string => (lang === 'bg' ? s.replace('.', ',') : s);
/** A number with so many decimals. */
export const decimal = (n: number, digits: number): string => point(n.toFixed(digits));
export const clock = (time: number): string => { const c = Math.round(time * 100), m = Math.floor(c / 6000), s = Math.floor(c / 100) % 60; return point(`${m}:${String(s).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`); };
/** A place in words: 2nd, or второ. */
export const nth = (n: number): string => t(n + ending(n));
/** A place in the big numbers over the race: 2nd, or 2/8. Bulgarian has no short endings that read well at a glance. */
export const rank = (n: number, of: number): string => `${n}<sup>${lang === 'bg' ? `/${of}` : ending(n)}</sup>`;

/** The same game in the other language. Browsers in Bulgarian are led to /bg/ by themselves, and #en says that this player chose English. */
export const other = SITE ? null : lang === 'bg' ? { href: '/#en', lang: 'en', name: 'English' } : { href: '/bg/#bg', lang: 'bg', name: 'Български' };
/** What has to be loaded before the first picture. The banner and the numbers over the start line are painted with the English ones. */
export const FONTS = ['400 40px Shrikhand', "500 20px 'Barlow Semi Condensed'", "700 20px 'Barlow Semi Condensed'", ...(lang === 'bg' ? ['400 40px Signs', "500 20px 'Sofia Sans Semi Condensed Variable'"] : [])];
