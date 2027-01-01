import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import words from '../src/i18n/bg';
import { bulgarian, english, HOME, PAGE_TEXTS } from '../src/i18n/page';
import { speaker } from '../src/i18n/words';
import { ITEMS, PACES, RACERS } from '../src/sim/config';
import { SPOONS } from '../src/sim/champions';
import { CUPS, TRACKS } from '../src/sim/tracks';

const read = (file: string): string => readFileSync(file, 'utf8'), files = ['src/main.ts', ...readdirSync('src/ui').filter((f) => f.endsWith('.ts')).map((f) => `src/ui/${f}`)];
const code = files.map(read).join('\n'), QUOTED = /'((?:[^'\\\n]|\\.)*)'/;
/** Every text that is looked up where it is shown, and every name and line in the tables of the game. */
const spoken = [...code.matchAll(new RegExp(`\\bt\\(${QUOTED.source}`, 'g'))].map((m) => m[1]);
const named = [...Object.values(RACERS).flatMap((r) => [r.name, r.animal, r.car]), ...Object.entries(ITEMS).filter(([id]) => id !== 'sugar3').flatMap(([, i]) => [i.name, i.does]), ...[PACES, TRACKS, CUPS].flatMap((all) => Object.values(all).flatMap((x) => [x.name, x.blurb])), ...SPOONS, '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
const texts = new Set([...spoken, ...named, ...PAGE_TEXTS]), holes = (s: string): string[] => [...s.matchAll(/\{\d\}/g)].map((m) => m[0]).sort();

it('every text a player can read is in Bulgarian, and none is left over', () => {
  expect(spoken.length).toBeGreaterThan(100);
  expect([...texts].filter((x) => !words[x])).toEqual([]); expect(Object.keys(words).filter((x) => !texts.has(x))).toEqual([]);
});

it('every translation fills in the same things and is written in Cyrillic', () => {
  for (const [en, bg] of Object.entries(words)) {
    expect(holes(bg), en).toEqual(holes(en));
    // Names, keys and the name of the game are the same in both.
    const latin = bg.replace(/\{\d\}|Crumb Rally|JavaScript|WebGL|Shift|Enter|\b(GT|LB|RB|[WASDEXB])\b/g, ''); expect(latin, en).not.toMatch(/[A-Za-z]/); expect(bg, en).not.toMatch(/["']/);
  }
});

it('no text in the menus or the race is shown without being looked up', () => {
  // The button that switches all sound off is only on game sites, which get the game in English.
  const same = ['Crumb Rally', 'Crumb', 'Rally', 'Sound', 'Sound on', 'Sound off', 'Esc', 'Q'];
  const rest = code.replace(new RegExp(`\\bt\\(${QUOTED.source}`, 'g'), '').split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l) && !l.startsWith('import')).join('\n');
  // Words with a capital. Names of keys and events, and code between two texts, are not that.
  const found = [...rest.matchAll(/(?:\{\}, |: |\? |, )'([A-Z][a-z]{2}[^'\n]*)'/g)].map((m) => m[1]).filter((s) => !same.includes(s)); expect(found).toEqual([]);
});

it('fills in values, starts with a capital and leaves unknown texts in English', () => {
  const t = speaker(words); expect(t('Lap {0} of {1}', 2, 4)).toBe('Обиколка 2 от 4'); expect(t('{0}, well driven', t('3rd'))).toBe('Трето място!'); expect(t('Not there')).toBe('Not there');
  expect(speaker({})('{0}, well driven', '2nd')).toBe('2nd, well driven');
});

it('the page is made in Bulgarian, and both pages name each other', () => {
  const page = read('index.html'), bg = bulgarian(page), en = english(page);
  for (const text of PAGE_TEXTS) { expect(page).toContain(text); expect(bg).not.toContain(text); }
  expect(bg).toContain('<html lang="bg">'); expect(bg).toContain(`<link rel="canonical" href="${HOME}bg/">`); expect(bg).toContain(`property="og:url" content="${HOME}bg/"`); expect(bg).toContain('href="/bg/manifest.webmanifest"');
  expect(en).toContain('<html lang="en">'); expect(en).toContain(`<link rel="canonical" href="${HOME}">`);
  for (const p of [en, bg]) for (const [lang, at] of [['en', HOME], ['bg', `${HOME}bg/`], ['x-default', HOME]]) expect(p).toContain(`<link rel="alternate" hreflang="${lang}" href="${at}">`);
  expect(read('public/sitemap.xml')).toContain(`<loc>${HOME}bg/</loc>`);
  // Everything a player reads on the page is translated: what is left in Latin letters is the name of the game.
  const body = bg.slice(bg.indexOf('<body>')).replace(/<[^>]*>/g, ' ').replace(/Crumb Rally|JavaScript/g, ''); expect(body).not.toMatch(/[A-Za-z]/);
});

/** Runs the small script at the top of a page, as a browser with this language and memory would. */
const visit = (page: string, language: string, hash = '', kept: Record<string, string> = {}): string | null => {
  let to: string | null = null; const script = /<script>([\s\S]*?)<\/script>/.exec(page)![1], store = { getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => { kept[k] = v; }, removeItem: (k: string) => { delete kept[k]; } };
  new Function('location', 'localStorage', 'navigator', script)({ hash, search: '', replace: (at: string) => { to = at; } }, store, { language }); return to;
};
it('leads Bulgarian browsers to the Bulgarian game, and keeps to what a player chose', () => {
  const page = read('index.html'), en = english(page), bg = bulgarian(page), kept = {};
  expect(visit(en, 'bg-BG')).toBe('/bg/'); expect(visit(en, 'bg')).toBe('/bg/'); expect(visit(en, 'en-US')).toBeNull(); expect(visit(en, 'de')).toBeNull();
  expect(visit(en, 'bg', '#en', kept)).toBeNull(); expect(visit(en, 'bg', '', kept)).toBeNull();
  expect(visit(bg, 'bg', '#bg', kept)).toBeNull(); expect(visit(en, 'bg', '', kept)).toBe('/bg/');
});
