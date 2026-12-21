# pressure-bell

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/yohanlie2/pressure-bell/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/yohanlie2/pressure-bell/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

**Pressure Bell** is a one-room escape game inside a bathyscaphe cabin,
812 metres down, where the cable has snapped. It runs in a desktop browser
from static files, with no network requests and no build step.

One riveted cabin in a single frame: a porthole with an anglerfish watching,
a sounding chart, a bunk, a toolbox, a wireless set, and the escape hatch of
Hull No. 7. Three locks hold the hatch, and the room itself spells the way
out. Ten minutes of air on the gauge.

## How it plays

- **Click the room** to search it: the toolbox holds a spare fuse, the bunk
  pillow hides the hatch crank and the keeper's logbook
- **LOCK 1 · FUSE** — seat the spare fuse in the fuse box to wake the cabin
- **LOCK 2 · KEYPAD** — four digits, hidden in plain sight: the chart's last
  sounding where she rests, then her hull number. Type them or click the keys
- **LOCK 3 · DIAL** — equalise the pressure: stop the swinging needle inside
  the green band three times as the band narrows (click, or SPACE)
- Fit the crank, wind the hatch wheel eight turns, and rise. The escape is
  graded S to D on air left, hints used, and keypad tries; run out of air
  and the bell keeps her secret
- **H** hint, **M** mute, **R** dive again. Sonar, clanks, valve hiss and
  the wireless are synthesised with WebAudio; no audio files ship

## Layout

- `game/` — the playable game: `index.html`, `style.css`, and ES modules
  under `game/src/` (`model.js` pure puzzle rules, `render.js` the cabin,
  `audio.js` synthesised sound, `main.js` input and loop)
- `screenshots/` — four real renders: two locks open mid-escape, the keypad,
  the pressure dial, and the hatch open on the morning
- `tests/model.test.mjs` — unit tests for the puzzle chain
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — local play-test server: `node serve.ts`, then
  http://localhost:8080

MIT licensed. Original idea, art, sounds and names; no library or engine.
