# 紙人宅 The Paper Effigy House — design

A complete folk-horror escape game for best-horror-game-20261220-1600: dark rooms the player
moves through, a lit cone, one thing in the dark that is only half seen, sanity and battery
readouts, and death and escape screens.

## The core idea: light that half-sees

The flashlight cone is classified per point into CORE (the beam's heart), EDGE (its penumbra
band) and DARK, with walls and furniture occluding every light via raycast visibility polygons
(`lighting.js`: `conePolygon`, `pointPolygon`, `classifyLight`). The paper effigy lives by that
classification:

- **EDGE** — it manifests: half seen, white painted face and red paper robe at 58% opacity,
  drifting toward you while your sanity drains.
- **CORE** — the beam's heart banishes it: it vanishes with a sting and a sanity hit, then
  reappears at a dark spot 210–460px away.
- **DARK** — invisible, stalking; on a dead battery it can reach you.

Candle and lantern light also reveal it (fully, in their cores) but cannot banish it — only the
aimed beam can. Safe light restores sanity, so the altar candles are both refuge and stage.

## The loop

Gather 3 talismans （符紙） scattered through the study, storage, bedroom, kitchen and hall; carry
them to the shrine altar and seal the effigy (E) to unlock the front gate; escape. The gate key
in storage offers a second, worse ending: leave unsealed, with it still hunting. Sanity drains
in darkness and at every sighting; battery drains with the beam and dies to a stub of light.
Death: sanity zero, or caught.

## The house

One 42×32-tile old house (`house.js`): study 書房， shrine 祠堂 with ancestral altar and tablet
shelf, storage 儲藏室 where the effigies are kept, bedroom 臥房， hall 正堂 with lanterns and
scrolls, kitchen 廚房， entrance 玄關 with the locked gate. Mirrors in the shrine and bedroom
reflect the room — and whatever stands in it.

## Screens and sound

Title, play, death （被紙人抓住 / 理智崩潰）, escape （逃出生天， sealed and key endings).
Procedural WebAudio (`audio.js`): a heartbeat that quickens with proximity and dread, a house
drone, wood creaks, the banish sting, the sealing bell. No audio files, no network requests:
Canvas 2D and ES modules only.

## Screenshots: the four-frame evidence chain

異常 → 威脅 → 反制 → 解決，one causal evidence per frame, staged deterministically in
`game/src/shots.js` and captured at 1280×720:

1. `1-cover.jpg` — 異常： a left-right contrast frame of the same corridor, same table,
   same lanterns, same effigy at the same spot. Left: the effigy's face in close-up at
   the cone's rim （光錐邊緣 — 紙人顯形， EDGE manifestation, alpha 0.66). Right: the
   beam's core struck it dead-on and the real state machine banished it — the figure is
   gone, only torn paper scraps and a faint broken afterimage hang where it stood under
   the core's warm wash （光心直射 — 紙人消散）. The staging runs genuine steps until
   the fade completes inside the vanishing window and renders that captured post-banish
   state; the banish fired at light classification CORE/cone, coneT≈0.016. The whole
   three-link causality — edge shows, core destroys — is inside the contact sheet, and
   the label matches the rendered state exactly. Framed tight on the altar table so the
   pair fills the frame; the objective banner sits inside the left half, never across
   the divide; both halves render the figure at one identical pinned position.
2. `2-explore.jpg` — 威脅： the study pulled in close, the effigy standing large at the
   beam's rim as the frame's first focal point, a talisman glowing below-left of it —
   danger reads before the goal. While it stands manifest, the player's own
   shadow stretches toward it along the floor, a red crack at their feet.
3. `3-seal.jpg` — 反制： the shrine altar in one compact field, two candles burning
   and one snuffed (smoke rising), three talismans held, the icon seal prompt up,
   gold light gathering over the altar, the effigy looming at the cone's rim right
   beside the candle row it is about to be sealed against.
4. `4-death.jpg` — 高潮： the caught instant — the effigy stepped out of the rim and
   fills the frame (face oval ≈30% of frame height, hat and face ≈56%), its paper
   face cracked, mouth torn, sockets hollowed, the cone's rim a hard bright edge
   slicing the face — one half lit, one half fallen dark — sanity at 4 (red readout),
   oil at 9, the yin-wind in a lull so the beam still reaches. The horror peak the
   first three frames build toward.

All four were checked by the author at 320px wide: the pointed-hat figure stays readable
(author self-check, not a blind test).

## Files

- `game/src/config.js` — tuning: cone, sanity, battery, entity speeds
- `game/src/random.js` — seeded RNG for reproducible frames
- `game/src/house.js` — tile map, rooms, furniture, candles, mirrors, items
- `game/src/lighting.js` — raycast visibility polygons, CORE/EDGE/DARK classification
- `game/src/player.js` — movement, collision, flashlight cone
- `game/src/entity.js` — the effigy state machine and scheme RULES
- `game/src/audio.js` — procedural heartbeat, drone, sting, bell
- `game/src/render.js` — house, effigy, darkness overlay, HUD, screens
- `game/src/game.js` — state machine, sanity/battery, sealing, endings
- `game/src/shots.js` — deterministic screenshot staging
- `game/src/main.js` — input, fixed-step loop, shot mode
- `main.ts` — hand-in: copies game/ + screenshots/ to /output, writes dossier.json
