# Crumb Rally

![Toy cars racing across a breakfast table](public/share.jpg)

A toy car racing game for the browser. Eight tiny cars race through giant everyday places: a breakfast table, a back garden, a bath, a sewing table at night, a picnic beach, a workshop bench and the floor under a Christmas tree. It runs on computers, phones and tablets, with keyboard, touch or gamepad. There is nothing to install and no account to make. It is in English, and in Bulgarian at [`/bg/`](https://crumbrally.com/bg/).

## Play it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev
```

Then open the address it prints, normally `http://localhost:5173`.

## How to drive

| | Keyboard | Touch | Gamepad |
|---|---|---|---|
| Steer | Left and right arrows, or A and D | An arrow under each thumb, with Drift between them. Sliding a thumb or tilting can be chosen in the settings | Left stick |
| Go | Up arrow or W | By itself | A or right trigger |
| Brake and reverse | Down arrow or S | Brake | B or left trigger |
| Hop and drift | Space or Shift | Hold Drift | Either shoulder button |
| Use a sweet | X, E or Enter | Tap it | X or Y |
| Look back | C or Q | | Press a stick |
| Pause | Escape or P | Pause button | Menu |

- **Drift:** hold drift while turning. The sparks go blue, orange and pink, and letting go gives a longer boost each time.
- **On a phone:** the car follows the bends by itself, and you move it left and right across the road. Hold Drift all through a bend and the boost comes at the end. "Steering help" in the settings changes this.
- **Crumbs:** each one makes you a little faster, up to ten. Falling off or being hit costs some.
- **Sweets:** drive through one to get an item. Cars further back get stronger ones.
- **Ramps:** tap drift as you leave one for a trick, and land with a boost.
- **Start:** press go just after the 1 appears for a flying start. Hold it from the beginning and the motor stalls.
- **Slipstream:** stay close behind another car and it pulls you along.

There are three ways to play: a single **race** against seven rivals, a **cup** and a **time trial**. The Crumb Cup runs over four tracks and the Grand Tour over all seven. In a time trial you chase the pale car of the track's champion for a copper, silver and golden teaspoon, along with a ghost of your own best drive. Three speeds (Stroll, Dash and Rocket) set how fast the cars and how sharp the rivals are.

Results, best times and settings are kept in the player's own browser. Nothing is sent anywhere.

## Put it online with Cloudflare

The game is only files, so it needs no database and no secrets.

1. In the Cloudflare dashboard, open **Workers & Pages**, choose **Create**, then **Import a repository**, and pick this one.
2. Keep the name `crumb-rally`. It has to match the name in `wrangler.jsonc`.
3. Leave the build settings as they are and choose **Deploy**.

Every change to `main` is then published by itself. To use your own domain, open the Worker's **Settings**, then **Domains & Routes**. After that, replace `https://crumbrally.com` in `index.html`, `src/i18n/page.ts`, `public/robots.txt` and `public/sitemap.xml` with your address, so that shared links show the picture and search engines find the game.

## Bulgarian

The same game at two addresses: `/` is English and `/bg/` is Bulgarian. Browsers that are set to Bulgarian are led to `/bg/` by themselves. A link on the title screen changes the language, and that choice is remembered. Results are shared between the two.

- English texts are the keys: `t('Lap {0} of {1}', 2, 4)`. Their Bulgarian versions are in `src/i18n/bg.ts`. Names in the tables of `src/sim/` stay English there and are translated where they are shown.
- `vite.config.ts` makes the Bulgarian page from `index.html`. Its own "not found" page and home screen entry are in `public/bg/`.
- `src/i18n/bg.css` has the Cyrillic letters and the sizes for longer words. Only Bulgarian visitors download these files.
- A new text needs a line in `bg.ts`. `npm test` names every text that has none.

## Versions for game sites

GamePix and GameDistribution show the game on their own pages, with their own adverts. Each gets its own build:

```bash
npm run build:gamepix                              # into dist-gamepix/
GD_GAME_ID=... npm run build:gamedistribution      # into dist-gamedistribution/
```

`GD_GAME_ID` is the game's number in the GameDistribution dashboard. It is not a secret. Zip what is inside the folder, so that `index.html` is at the top of the zip, and upload it.

Players see an advert only between races, never during one, and the site decides how often. GameDistribution also has one at the first press in the menu. If a site's script is missing, blocked or silent, the game simply goes on. These versions are in English only. All of this is in `src/portal.ts`, and the lines for the page are in `vite.config.ts`. The version on our own address has none of it.

## Work on it

```bash
npm run build   # checks the types and builds the game into dist/
npm test        # drives whole races without graphics, in about 25 seconds
```

| Where | What |
|---|---|
| `src/sim/` | The race itself: driving, tracks, items, rivals and rules. No graphics, so tests can run it |
| `src/view/` | Everything that is drawn: cars, tracks, effects, camera |
| `src/ui/` | Menus and the race display |
| `src/audio/` | Sounds and music, all made by code while you play |
| `src/game.ts` | Ties these together, frame by frame |
| `src/i18n/` | The game in Bulgarian |
| `src/portal.ts` | Adverts and pauses on game sites |
| `scripts/` | Retakes the menu pictures, the share picture and the icon |

A track is a list of points in `src/sim/tracks.ts`. The tests check that a new one can be driven, is wide enough and has no corners too tight to take. How it looks is a theme in `src/view/`: `workshop.ts`, `beach.ts` and `tree.ts` are good examples to copy. Its champion goes into `src/sim/champions.ts`.

`NOTES.md` has the reasons behind the main choices.
