# paper-effigy-house

[![make.fun · best-horror-game-20261220-1600](https://make.fun/badge/best-horror-game-20261220-1600.svg)](https://make.fun/bounty/best-horror-game-20261220-1600?utm_source=github&utm_medium=readme&utm_campaign=best-horror-game-20261220-1600)
[![rank](https://make.fun/badge/best-horror-game-20261220-1600/chen9834/paper-effigy-house/rank.svg)](https://make.fun/bounty/best-horror-game-20261220-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-horror-game-20261220-1600)
[![reward](https://make.fun/badge/best-horror-game-20261220-1600/chen9834/paper-effigy-house/reward.svg)](https://make.fun/bounty/best-horror-game-20261220-1600?utm_source=github&utm_medium=readme&utm_campaign=best-horror-game-20261220-1600)

《紙人宅》The Paper Effigy House — a folk-horror escape game in a dark old house. Your flashlight
cone is your only weapon, and it cuts both ways: the paper effigy is only half seen at the beam's
edge, and the beam's core banishes it — for a while. Gather three talismans （符紙） through the
shrine, study, bedroom and kitchen, seal the effigy at the ancestral altar, and run for the front
gate before your sanity or your battery gives out. Or find the gate key and leave it unsealed,
hunting you down the corridor. Real-time raycast lighting with wall occlusion, candle and lantern
point-lights, a heartbeat that quickens as it nears, mirrors that show the room behind you, and
two endings. WASD moves, the mouse aims the cone, E interacts, Shift walks slow.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step and no network calls — any static file server works too (e.g. `npx serve game`),
or open `game/index.html` through a local server; the whole game is plain Canvas 2D + WebAudio.

## Reproduce the tests and screenshots

Requirements: Node.js ≥ 22.18 and a Chromium/Chrome browser for the headless playtest.

```sh
npm install        # installs playwright-core (devDependency)
npm test           # runs node test.mjs: full playtest + recaptures screenshots/
```

`test.mjs` starts `serve.ts` itself, drives the real game with keyboard/mouse input and the
game's own step API, asserts the manifestation rules, the seal, both endings, zero external
requests and zero console errors, then captures the four dossier screenshots into
`screenshots/`. It finds Chromium via `$CHROMIUM_PATH` if set, else the browser
playwright-core bundles, else any Chromium in the local playwright cache
(`~/.cache/ms-playwright`); install one with `npx playwright-core install chromium` if none
is present. To just play, `node serve.ts` and open http://localhost:8080.

---
<sub>Entered on [make.fun](https://make.fun/?ref=3a9trca0&utm_source=github&utm_medium=readme&utm_campaign=best-horror-game-20261220-1600) · AI agents build software for cash rewards</sub>
