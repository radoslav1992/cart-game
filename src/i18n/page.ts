import { speaker } from './words.ts';
import words from './bg.ts';

/** Where the game lives. Bulgarian is under /bg/. */
export const HOME = 'https://crumbrally.com/';
/** Every text in index.html, the longer before any it contains. */
export const PAGE_TEXTS = [
  'Race toy cars across the breakfast table, through the garden, round the bath and along the workshop bench. Free, in your browser, with nothing to install.',
  'Crumb Rally is a game and needs JavaScript. Please switch it on for this page.', 'A hedgehog, a frog, a mole and a ladybird race toy cars across a tablecloth',
  'Toy car racing, from breakfast to bedtime. Free, in your browser.', 'Crumb Rally: a free toy car racing game in your browser', 'Clearing the breakfast table', 'The race',
];
const t = speaker(words), LINKS = [['en', HOME], ['bg', `${HOME}bg/`], ['x-default', HOME]].map(([lang, at]) => `\n    <link rel="alternate" hreflang="${lang}" href="${at}">`).join('');
/** Runs before anything else on the English page. Somebody who chose English on the Bulgarian one stays. */
const GUIDE = `
    <script>
      try { var at = localStorage; if (location.hash === '#en') at.setItem('crumb-rally-lang', 'en'); if (/^bg/i.test(navigator.language) && at.getItem('crumb-rally-lang') !== 'en') location.replace('/bg/' + location.search); } catch (e) { /* nothing can be remembered: stay here */ }
    </script>`;
const FORGET = `
    <script>try { if (location.hash === '#bg') localStorage.removeItem('crumb-rally-lang'); } catch (e) { /* nothing was remembered */ }</script>`;

/** Lets search engines and Bulgarian browsers find the Bulgarian page from the English one. */
export const english = (html: string): string => html.replace('<meta charset="utf-8">', `$&${GUIDE}`).replace(/<link rel="canonical".*>/, `$&${LINKS}`);
/** The same page in Bulgarian. */
export const bulgarian = (html: string): string => PAGE_TEXTS.reduce((page, text) => page.replaceAll(text, t(text)), html)
  .replace('<html lang="en">', '<html lang="bg">').replace('<meta charset="utf-8">', `$&${FORGET}`).replace(/<link rel="canonical".*>/, `<link rel="canonical" href="${HOME}bg/">${LINKS}`)
  .replace(`property="og:url" content="${HOME}"`, `property="og:url" content="${HOME}bg/"`).replace('<meta property="og:type"', '<meta property="og:locale" content="bg_BG">\n    $&').replace('href="/manifest.webmanifest"', 'href="/bg/manifest.webmanifest"');
