# makefun-clockmakers-last-hour

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/AridropVip/makefun-clockmakers-last-hour/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/AridropVip/makefun-clockmakers-last-hour/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

**The Clockmaker's Last Hour.** A complete original escape room that runs
from static files in a desktop browser, keyboard and mouse, with no network
request. Midnight, one moonlit study, three locks that answer each other: a
desk drawer whose wheels remember the hour the tall clock stopped, a wall
safe behind the moon painting whose rotary dial turns to the stars counted
pane by pane in the window, and a door keypad that takes the hour the clock
wakes to once you wind it. An inventory bar, notes you can re-read, a hint
that only arrives once the room has stalled, three brass moths hidden in
plain sight, a sleeping cat, synthesised clicks, chimes and a meow, and a
scored escape into the moonlight.

## Play

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` through any static file server.

| Control | Action |
| --- | --- |
| Click | Examine, take, use, turn wheels and dials |
| Arrow keys / Tab | Choose a feature in the room |
| Enter | Use the chosen feature / confirm a lock |
| 0-9 | Type into the open drawer, dial or keypad |
| Esc | Step back from a lock or note |
| H | Hint (once the room has stalled) |
| M | Sound on / off |
| R | Restart |

## Build and verify

```sh
node tools/make-shots.mjs    # regenerate the 1280x480 screenshots
node tools/play-test.mjs     # headless play-test solves the whole room
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library in `vendor/makefun-game.ts`. Two runs write
identical bytes.

## Layout

- `game/` — the playable game: `index.html` plus ES modules in `game/src/`
  (`state.js` puzzle rules and the lock chain; `render.js` the one-frame
  room painter shared by browser and screenshots; `font.js` bitmap
  lettering; `audio.js` synthesised sound; `main.js` input and loop;
  `shots.js` staged screenshot poses)
- `screenshots/` — four 1280×480 renders of the game's own code
- `tools/` — deterministic screenshot renderer and headless play-test
- `vendor/makefun-game.ts` — the make.fun game library, copied from the kit

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
