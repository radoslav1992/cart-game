// Takes the pictures in src/ui/art again after a car or item has changed.
// Start `npm run dev -- --port 5199` first. Needs Playwright, which is not part of this project.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
p.on('pageerror', (e) => console.log(e.message));
await p.goto(`${process.argv[2] ?? 'http://localhost:5199'}/scripts/studio.html`); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 90000 });
for (const [name, url] of Object.entries(await p.evaluate(() => window.pictures))) { const d = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(new URL(`../src/ui/art/${name}.webp`, import.meta.url), d); }
await b.close();
