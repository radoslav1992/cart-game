import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const read = (file: string): string => readFileSync(file, 'utf8');

it('tells search engines what the game is and where it lives', () => {
  const home = 'https://crumbrally.com/', page = read('index.html');
  expect(page).toMatch(/<title>Crumb Rally: .*racing game.*<\/title>/); expect(page).toContain(`<link rel="canonical" href="${home}">`);
  expect(read('public/robots.txt')).toContain(`Sitemap: ${home}sitemap.xml`); expect(read('public/sitemap.xml')).toContain(`<loc>${home}</loc>`);
});
