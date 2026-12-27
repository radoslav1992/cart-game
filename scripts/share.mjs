// Takes the picture for shared links (public/share.jpg) and the icon (public/icon.png) from the game itself.
// Start `npm run dev -- --port 5199` first. Needs Playwright, which is not part of this project.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), at = process.argv[2] ?? 'http://localhost:5199', to = (f) => fileURLToPath(new URL(`../public/${f}`, import.meta.url));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const game = async (width, height) => { const p = await b.newPage({ viewport: { width, height } }); p.on('pageerror', (e) => console.log(e.message)); await p.addInitScript(() => localStorage.setItem('crumb-rally', JSON.stringify({ quality: 'high', seen: true, sounds: 0, music: 0 }))); await p.goto(at); await p.waitForFunction(() => window.menu && !document.querySelector('#loading'), null, { timeout: 60000 }); return p; };

async function share() {
  const p = await game(1200, 630);
  await p.evaluate(async () => {
    const g = window.game; g.renderer.setAnimationLoop(null); await g.load('breakfast'); g.begin({ track: 'breakfast', racer: 'pim', pace: 'dash', help: true }); g.view = 'still'; g.chase.rush = 0;
    const r = g.race, t = g.world.track, start = t.at(9.35); r.time = 30;
    // Who drives where: metres along the road, metres to the side, and how far the car is turned.
    const row = [[0, -1.2, 0.05], [-7, 3.4, -0.1], [-8.5, -4.4, 0.06], [-14, 0.4, 0], [-19, 4, 0], [-21, -3.4, 0], [-27, 1, 0], [-32, -2, 0]];
    r.cars.forEach((c, i) => { const [s, lat, turn] = row[i], q = t.point(start + s, lat); Object.assign(c, { x: q.x, y: q.y, z: q.z, yaw: q.yaw + turn, vx: Math.sin(q.yaw) * 26, vz: Math.cos(q.yaw) * 26, grounded: true, steer: turn * 4, boost: i < 1 ? 1 : 0 }); c.spot = t.find(q.x, q.z, q.i); });
    g.stage.remember(); const cam = g.chase.camera, eye = t.point(start + 8.5, 3.4), look = t.point(start - 6, -2.6); cam.fov = 44; cam.position.set(eye.x, eye.y + 1.7, eye.z); cam.lookAt(look.x, look.y + 2.6, look.z); cam.updateProjectionMatrix();
    for (let i = 0; i < 8; i++) g.draw(1 / 60);
    const ui = document.querySelector('#ui'); ui.replaceChildren(); ui.insertAdjacentHTML('beforeend', '<section class="layer title" style="animation:none;opacity:1;justify-content:flex-start;background:linear-gradient(100deg,rgb(44 20 8/.5),transparent 48%)"><h1 style="font-size:142px;animation:none;opacity:1;margin:34px 0 0 14px;-webkit-text-stroke-width:22px"><span>Crumb</span><span>Rally</span></h1></section>');
  });
  await p.waitForTimeout(1500); await p.screenshot({ path: to('share.jpg'), type: 'jpeg', quality: 86 });
}
async function icon() {
  const s = await b.newPage(); await s.goto(`${at}/scripts/studio.html?size=512`); await s.waitForFunction(() => document.title === 'ready', null, { timeout: 90000 }); const face = await s.evaluate(() => window.pictures['face-pim']);
  const p = await game(512, 512);
  await p.evaluate((face) => { document.body.innerHTML = `<div style="position:fixed;inset:0;background:#c4203b"></div><div style="position:fixed;inset:34px;background:radial-gradient(circle,#fff8e7 0 60%,transparent 60.6%),#f6c945;-webkit-mask:var(--crimp) center/100% 100%;mask:var(--crimp) center/100% 100%"></div><div style="position:fixed;inset:67px;border-radius:50%;overflow:hidden"><img src="${face}" style="position:absolute;left:-22px;top:-24px;width:422px;height:422px"></div>`; }, face);
  await p.waitForTimeout(300); await p.screenshot({ path: to('icon.png') });
}
await Promise.all([share(), icon()]); await b.close();
