# Munch Quest

A single-player math arcade game. Help Pip collect all the matching tiles in Sprout Valley, Coral Cove and Starfall Peak. The game works with touch, mouse and keyboard. It has no account, analytics or backend.

## Play

Choose a topic on the opening screen for a scored game of Addition, Subtraction, Multiplication, Division, Primes, Multiples, Factors, Even & odd, Comparison, Fractions, Squares or Mixed math. Use the arrow keys and Enter or tap a choice.

Click or tap a tile to hop there and eat it. Use the arrow keys or WASD to move without eating, then press Space or Enter to munch. P pauses, Escape pauses or closes a menu, and H opens a math hint when available. Select the gold mode button to switch games. Use the flag to replay unlocked Adventure levels.

Correct bites start at 100 points. Each consecutive success adds 20 to the next bite, up to 200 points per bite. Avoid purple puffs, including when they stand on a matching tile. Puffs start moving after your first action. An adjacent puff flashes red before it moves. Four consecutive bites on a board with puffs grant a shield that absorbs one collision. Shields do not stack or protect against incorrect answers.

| Mode | Rules |
| --- | --- |
| Topic modes | Stay on one skill. Three hearts and a separate best score for each skill. Boards get harder and restore one missing heart every three clears. |
| Adventure | 60 levels in three worlds. Each level starts with three hearts. Earn a star for each remaining heart, minus one for using a highlight, with a minimum of one star on completion. Explanations are free. Pick a new Pip color in Settings at 5, 30 and 75 stars. |
| Sprint | Race through boards for 60 seconds. Each miss costs five seconds. No puffs or hints. |
| Daily | Play three seeded boards, one per world, with three shared hearts and no hints. The set changes at midnight UTC. A run in progress keeps the same set. |
| Endless | Carry hearts and points between increasingly difficult boards. Recover one missing heart every three boards. |
| Practice | Choose one of 12 skills and three difficulties. Unlimited tries, hints, no clock and no puffs. |

The browser saves stars, unlocked levels, high scores and settings locally. Reloading opens the mode picker. Choose Adventure to continue your campaign. Unfinished rounds are not saved. Saved progress is specific to the browser and origin. Private browsing, blocked storage or moving the portable file can affect persistence.

## Development

Use Node.js 22.12+ or 24 and npm. Run these commands at the project root.

```sh
npm ci
npm run dev
```

- `npm run build` creates a static web build in `dist/`. Serve the entire directory over HTTP. Use `npm run preview` to try it locally.
- `npm run portable` creates `portable/index.html` with embedded scripts, art, fonts and licenses. Save this file under any name ending in .html and open it in a modern browser. Sound starts after a key press or tap. Music is optional in Settings.

## Verification

```sh
npm test
npm run test:topics
npm run playtest
npm run portable
PORTABLE=1 npm run test:topics
PORTABLE=1 npm run playtest
```

The Node tests cover board generation, independent math checks and game rules. The browser suite uses Playwright Core and expects Chromium at `/usr/bin/chromium`. Set the `CHROMIUM` environment variable to override the executable. The suite launches its own Vite server. The portable test supplies the built document directly to Chromium and rejects external requests. Both runs solve boards from their visible text and use normal browser input.

## Project layout

- `src/math.js` defines the campaign and seeded question sets.
- `src/game.js` implements the topic modes and five other ways to play, scoring, enemy movement and timing.
- `src/main.js`, `src/screens.js` and `src/style.css` implement controls, persistence and display.
- `src/images/` contains original ChatGPT-generated backgrounds and character sprites. The logo and pixel icons are drawn in `src/art.js`.
- `src/audio.js` synthesizes the original sound effects and looping music with Web Audio.
- Jersey 10 and Nunito are bundled through Fontsource. See `public/fonts.txt` for the SIL Open Font License notices.
