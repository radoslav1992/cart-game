# Notes

## Where the idea comes from

Three games were suggested as inspiration: Re-Volt, Crash Bandicoot's racing game and Mario Kart.

- **The world is closest to Re-Volt.** Being tiny in an ordinary room is easy to understand in one picture, and it gives every track a real reason to look different.
- **The driving is closest to Crash Team Racing.** Drifts that pay out boosts keep a player busy on every bend.
- **Items follow the kart racing tradition**, but each is a new thing from the kitchen or the nursery. No names, characters, shapes or tunes from those games are used, and none should be added.

## Choices made without asking

- **Name.** "Crumb Rally" came up free in a search for games in December 2026. It has not been checked against trademark registers.
- **No server.** Results live in the player's browser. This keeps the first version free to run, with no personal data. Online leaderboards or accounts would need a database.
- **No shop.** Nothing is sold in the game yet.
- **Everything is made by code**, apart from the fonts, which are free to use. There are no bought models, pictures, sounds or music.
- **Steering help has three levels.** "Some" is where computers start: it only acts near the edge of the road. "Lots" is where phones start: the car follows the bends by itself, the player chooses where on the road to be, a drift always goes with the bend and pays out when the bend ends. "Off" leaves everything to the player.
- **Phones can be steered in three ways:** an arrow under each thumb with Drift between them, sliding a thumb anywhere on the screen, or turning the phone like a wheel. The arrows are where everyone starts, because they explain themselves. A pretend player with a slow, shaky hand does about as well with them as with the sliding thumb: 2% slower, with one bump more in a race.
- **Computers are driven with the keyboard.** Some laptops with a touch screen say they are phones, so the buttons on the screen also go away at the first key or mouse click, and come back when a finger touches the screen.
- **Nothing may cover the road ahead.** Hints are one short line at the top, over the wall. Each one is shown once ever, and leaves as soon as the player does what it says. Big words such as "Last lap!" stand up there too.
- **Touch cars drive forward by themselves**, because two thumbs are already busy with steering, drifting and items.
- **Teaspoon times come from real drives.** The champion of each track is driven by the same code as the rivals, alone, at three levels of effort. Copper suits a careful drive, silver takes drifts and gold takes a clean, quick run. A test drives them again and compares the times.
- **The Crumb Cup keeps its four tracks**, so prizes already won still mean the same. All seven are in the Grand Tour.
- **Two game sites, same game.** GamePix and GameDistribution get everything that is on our own address. Neither asks to be the only one. Their versions have no links, no icons for a home screen, and a button that switches all sound off, on the menu and in the pause.
- **Adverts never touch a race.** They are asked for on the buttons after a race and when leaving one, not on "Start this race again" and not on a timer. No advert gives a faster car or a better item. The tablecloth stays drawn until the advert is over, so nothing starts behind it.
- **Not on Playgama for now.** Their rules turn down games whose pictures were all made with AI, and sounds that code makes while you play. This game has both.
- **Bulgarian is at `/bg/`, not at an address of its own.** The Bulgarian videos name crumbrally.com, results stay in the browser for one address only, and nothing has to be set up in Cloudflare this way. The name of the game stays Crumb Rally, because the videos use it.
- **Bulgarian browsers are led to the Bulgarian game.** Somebody who typed the address from a Bulgarian video should not land in English. Only a browser whose first language is Bulgarian is led there, and never again once its player has chosen English. Search engines read both pages and are told that they belong together.
- **Bulgarian is written anew, not word for word.** The drivers have names that suit them (Мишо the mouse, Охльо the snail), the sweets with items in them are "изненади", and no sentence guesses whether the player is a man or a woman. "Детски колички" would be prams, so the cars are "колички играчки". A place during a race reads 2/8, because endings such as "2-ро" are slow to read.
- **Headings mix two faces in Bulgarian.** Shrikhand has no Cyrillic. Figures and Latin letters stay Shrikhand and the rest is the heaviest italic Bitter, which has Bulgarian shapes. Its outline is a ring of shadows, because a thick stroke grows thorns at its sharp corners.
- **Stroll is the first speed offered.** A beginner should finish in the middle of the field, and someone who drifts should win.

## How it works

- **Fixed steps.** The race moves in steps of 1/60 second whatever the screen does, so the car drives the same on every device. Drawing blends between two steps.
- **Same seed, same race.** All chance in `src/sim/` comes from one seeded source, so a test that fails can be repeated.
- **Rivals obey the same rules.** They use the same driving code as the player. Each has its own line through the bends, its own skill, and makes mistakes. Those far ahead ease off a little and those far behind push a little, which keeps races close.
- **Picture quality adjusts itself.** There are four steps. On "Auto" the game drops one when frames take longer than 21 ms, and goes back if that did not help. The step that worked is remembered.
- **Phones get rounder shapes with fewer facets**, no bumps in the grain and no camera finish. They also leave out small things far away. A busy view is 450 to 850 thousand triangles there, and a quarter fewer on the lowest picture quality, which also drops the shadows of the borders and the crowd.
- **Ghosts** store ten positions a second, about 25 kB for a drive. A champion's drive is not stored: it is driven afresh when the race loads, which takes a few hundredths of a second.
- **The crowd, butterflies, gulls and paper planes** are drawn as groups, one draw call for each kind. They are only decoration and never touch the race.

## Checked

- The tests drive whole races on every track and speed: all cars finish, every rival can win, nobody gets stuck, bends are wide enough, drifts pay, falls cost crumbs, a run in a time trial is repeatable, each champion needs exactly the time shown, silver and gold are out of reach for someone who only holds on, and every track can be driven on a phone without touching the wheel.
- A pretend thumb, slow and shaky, drives every track at two speeds. With the steering of version 1 it came last each time, with 31 to 49 bumps into the walls. Now it hits 10 at most and ends anywhere from first to last. That was measured on the first four tracks.
- The versions for game sites, with a stand-in for each site: a race, a second one, another track, a whole cup to the prizes, leaving halfway, with adverts shown, refused, blocked and never answering, and with saving switched off. Single races and leaving also on a phone-sized screen. The game stood still and silent in every advert. The finished files also ran inside a frame with each site's real script. Not tried: their own upload pages.
- In a browser: every menu on a computer, a phone held upright and a phone held sideways, a whole Grand Tour to the prizes, a time trial with both pale cars, pausing, settings, real touches and a gamepad.
- In Bulgarian: every menu on a computer, a phone held upright and a phone held sideways, and a race, a time trial and a whole cup played to the end, where no English was left on the screen. Being led to `/bg/`, and choosing English there.

It has not been tried on real phones yet, only on phone-sized windows. Speed on older phones is the main thing to look at.

## Ideas for later, not built

Split screen for two, mirrored tracks, an attic with a Christmas box, a bookshelf, shortcuts, online best times, and paint or hats for the cars.
