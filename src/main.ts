import '@fontsource/shrikhand/latin-400.css';
import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
import './ui/style.css';
import { Game } from './game';
import { saved } from './save';
import { TRACKS } from './sim/tracks';
import { Menu } from './ui/menu';

const canvas = document.querySelector('canvas')!, root = document.querySelector<HTMLElement>('#ui')!, loading = document.querySelector<HTMLElement>('#loading')!;
const said = (text: string): void => { loading.querySelector('p')!.textContent = text; };
/** Search engines have no 3D graphics and get no further than the message, so it also has to say what the game is. */
function introduce(): void {
  const name = document.createElement('h1'), about = document.createElement('p');
  name.textContent = 'Crumb Rally'; about.textContent = document.querySelector<HTMLMetaElement>('meta[name=description]')!.content;
  loading.prepend(name, about);
}
async function start(): Promise<void> {
  // The banner over the start line is painted with these letters, so they have to be here first.
  await Promise.all([document.fonts.load('400 40px Shrikhand'), document.fonts.load("500 20px 'Barlow Semi Condensed'"), document.fonts.load("700 20px 'Barlow Semi Condensed'")]).catch(() => {});
  let game: Game;
  try { game = new Game(canvas); } catch { said('This game needs 3D graphics (WebGL), and this browser has them switched off. Try another browser, or switch on hardware acceleration in its settings.'); loading.classList.add('stuck'); introduce(); return; }
  await new Promise((r) => { setTimeout(r, 30); });
  game.load(TRACKS[saved.track] ? saved.track : 'breakfast');
  const menu = new Menu(root, game); menu.title(); game.warm();
  loading.classList.add('gone'); setTimeout(() => loading.remove(), 500);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); });
  if (import.meta.env.DEV) Object.assign(window, { game, menu });
}
void start();
