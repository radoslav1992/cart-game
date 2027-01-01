import { readFileSync } from 'node:fs';
import type { ConfigEnv, Plugin, UserConfig } from 'vite';
import { expect, it, vi } from 'vitest';
import { bulgarian, english } from '../src/i18n/page';
import site from '../vite.config';

const read = (file: string): string => readFileSync(file, 'utf8');

it('tells search engines what the game is and where it lives', () => {
  const home = 'https://crumbrally.com/', page = read('index.html');
  expect(page).toMatch(/<title>Crumb Rally: .*racing game.*<\/title>/); expect(page).toContain(`<link rel="canonical" href="${home}">`);
  expect(read('public/robots.txt')).toContain(`Sitemap: ${home}sitemap.xml`); expect(read('public/sitemap.xml')).toContain(`<loc>${home}</loc>`);
});

it('the pages for game sites carry only that site, no links elsewhere and only near-by files', async () => {
  const page = read('index.html'), id = '0123456789abcdef0123456789abcdef'; vi.stubEnv('GD_GAME_ID', id);
  for (const [mode, own, other] of [['gamepix', 'integration.gamepix.com', 'gamedistribution'], ['gamedistribution', 'html5.api.gamedistribution.com', 'gamepix']]) {
    const config = await (site as (env: ConfigEnv) => UserConfig)({ mode, command: 'build' }), change = (config.plugins![0] as unknown as { transformIndexHtml: { handler: (html: string) => string } }).transformIndexHtml.handler, out = change(page);
    expect(config.base).toBe('./'); expect(config.publicDir).toBe(false); expect(out).toContain(own); expect(out).not.toContain(other);
    expect(out.match(/https?:\/\/[^/"']+/g)).toEqual([`https://${own}`]); expect(out).not.toMatch(/canonical|og:|twitter|manifest|apple-touch|full address/); expect(out).toContain('user-scalable=no'); expect(out).toContain('<title>Crumb Rally</title>');
    // Their script has to be there before the game's own.
    expect(out.indexOf(own)).toBeLessThan(out.indexOf('src/main.ts'));
  }
  vi.stubEnv('GD_GAME_ID', ''); expect(() => (site as (env: ConfigEnv) => UserConfig)({ mode: 'gamedistribution', command: 'build' })).toThrow('GD_GAME_ID'); vi.unstubAllEnvs();
  // Our own page has nothing of theirs. The one thing added there is the Bulgarian page.
  const own = await (site as (env: ConfigEnv) => UserConfig)({ mode: 'production', command: 'build' }); expect((own.plugins as Plugin[]).map((p) => p.name)).toEqual(['languages']);
  for (const made of [english(page), bulgarian(page)]) expect(made).not.toMatch(/gamepix|gamedistribution/i);
});
