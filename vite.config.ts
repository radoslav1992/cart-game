import { defineConfig, type Plugin } from 'vite';
import { bulgarian, english } from './src/i18n/page.ts';

/** GameDistribution's script, as in their instructions. What it says is passed on to `src/portal.ts` as an event named "gd". */
const gd = (game: string): string => `
window["GD_OPTIONS"] = { "gameId": ${JSON.stringify(game)}, "onEvent": function (event) { window.dispatchEvent(new CustomEvent("gd", { detail: event.name })); } };
(function (d, s, id) {
  var js, fjs = d.getElementsByTagName(s)[0]; if (d.getElementById(id)) return;
  js = d.createElement(s); js.id = id; js.src = "https://html5.api.gamedistribution.com/main.min.js"; js.onerror = function () { window.GD_BLOCKED = true; };
  fjs.parentNode.insertBefore(js, fjs);
}(document, "script", "gamedistribution-jssdk"));
`;
/** What each game site wants at the top of the page. */
const SITES: Partial<Record<string, () => string>> = {
  gamepix: () => '<script>window.GamePixConfig = { lifecycle: "manual" };</script>\n    <script src="https://integration.gamepix.com/sdk/v3/gamepix.sdk.js"></script>',
  gamedistribution: () => {
    const game = process.env.GD_GAME_ID ?? ''; if (!/^[0-9a-f]{32}$/i.test(game)) throw new Error('GD_GAME_ID is missing. It is the 32 letters and digits shown for the game in the GameDistribution dashboard: GD_GAME_ID=... npm run build:gamedistribution');
    return `<script>${gd(game)}</script>`;
  },
};
/** Game sites allow no links to other addresses, and pinching must not zoom their page. */
const portal = (scripts: string): Plugin => ({ name: 'portal', transformIndexHtml: { order: 'pre', handler: (html) => html
  .replace(/^ *(<link rel="(canonical|icon|apple-touch-icon|manifest)"|<meta (property="og:|name="(twitter:|apple-mobile))|<!-- A full address).*\n/gm, '')
  .replace(/<title>.*<\/title>/, '<title>Crumb Rally</title>').replace('viewport-fit=cover', '$&, maximum-scale=1, user-scalable=no')
  .replace('<meta charset="utf-8">', () => `<meta charset="utf-8">\n    <style>body { touch-action: none; }</style>\n    ${scripts}`) } });
/** On our own address the game is in two languages. index.html is the English page, and the one at /bg/ is made from it here. */
const languages: Plugin = {
  name: 'languages', enforce: 'post',
  // While working on the game, one page is made at a time.
  transformIndexHtml: { order: 'pre', handler: (html, { server, originalUrl }) => (!server ? html : originalUrl?.startsWith('/bg/') ? bulgarian(html) : english(html)) },
  generateBundle(_, files) {
    const page = files['index.html']; if (page?.type !== 'asset') throw new Error('index.html is missing from the build.');
    const html = String(page.source); page.source = english(html); this.emitFile({ type: 'asset', fileName: 'bg/index.html', source: bulgarian(html) });
  },
};

export default defineConfig(({ mode }) => {
  const site = SITES[mode];
  return {
    base: site ? './' : '/', publicDir: site ? false : 'public', plugins: [site ? portal(site()) : languages],
    build: { target: 'es2022', outDir: site ? `dist-${mode}` : 'dist', chunkSizeWarningLimit: 900 },
  };
});
