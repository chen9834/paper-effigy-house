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
Death: sanity zero, or caught. The first minute is a grace period (oil and darkness
drain at quarter rate) so orientation is not punished before the first scare; the effigy
starts in the hall and steers around furniture, so its first approach teaches the rim
rule by encounter. Talismans keep a gold glow through darkness wherever the player has
line of sight, so the pickup prompt never announces an invisible object. The objective
banner speaks Chinese with an English line beneath, and turns to the sealing present
（祭壇之前） when the player stands at the altar.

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

異常 → 威脅 → 反制 → 高潮，one causal evidence per frame, staged deterministically in
`game/src/shots.js` and captured at 1280×720. The readouts tell one journey in order:
talismans 1→1→3→3, sanity falling 63→59→35→4.

1. `1-cover.jpg` — 異常： a left-right contrast frame of the same hall, same table,
   same lanterns, same effigy at the same pinned spot (600,690), no HUD. Left: the
   cone's rim passes through the figure's outer quarter — hat tip, face and the
   near shoulder lit, the far arm and robe edge sunk into black (EDGE 顯形，
   alpha 0.66; the face centre sits inside the 0.2 rad edge band, and the figure
   stands close enough that its hat tip is well inside the cone's 452px reach;
   the hat carries a double edge — a pale outer band against the black, a
   dark inner line against the cone's gold — restored over the darkness on
   the figure's dark side and in the beam's radial falloff where the tip
   sits, so the silhouette holds its own shape at 320px and under a
   threshold (measured: hat-tip region 53.6% of pixels above luminance 60
   against a background near 8, apex peak 111) — a slice through the face
   itself, tried in an earlier pass, killed it). Right: the
   beam's core struck it dead-on and the real state machine banished it — eleven
   larger torn fragments hang along the broken outline where it stood, over a
   dark sheared afterimage (alpha 0.5, drawn dark against the core's bright
   wash so the remnant reads) (CORE 消散）. The staging runs genuine
   steps until the fade completes inside the vanishing window and renders that
   captured post-banish state; the banish fired at light classification
   CORE/cone. Both halves burn at matched brightness, so the disappearance reads
   as the core strike, never a lighting change. Bilingual verdict pills (EDGE
   顯形 / CORE 消散） stay readable at 320px wide.
2. `2-explore.jpg` — 威脅： the study diagonal — the player visible at the cone's
   apex, a talisman glowing gold in the beam's foreground, the effigy beyond it
   half-clipped by the rim (centre offset 0.50 of the 0.52 half-angle), its outer
   half fallen dark, framed clear of the objective banner and grown so the
   thumbnail reads a paper figure, not a droplet. On its core-facing edge three
   small torn scraps are already shedding toward the beam's heart — the cover's
   banish hinted inside the play frame: nearer the core, it comes apart. While
   it stands manifest, the player's own shadow stretches toward it along the
   floor — a broad dark band with a pale rim and clawed tip, wide enough to
   cross the lit cone floor visibly — yin-wind wisps curling at their feet. Two
   hall lanterns burn as lit anchors in the lower third — their light holds
   deeper into the room than a candle's (272px reach, stronger wash), the
   ambient floor is lifted a notch, and the camera sits left and down from
   the earlier framing, so the lower half measures 41.5% near-black pixels
   (luminance <32; 17.2% below 16), down from roughly half the frame; the
   dark itself is textured at normal exposure — plank
   seams with shadowed joints, fibre strokes and speckle, broad tonal
   mottling — so black reads as floorboards and old paper, not a void
   (measured dark-pixel std 12.8/255 in this frame, 10.5–13.8 across the
   four). After the darkness
   slices the figure, its dark-side half is redrawn a breath brighter with
   a thickened paper edge, clipped to the far side of the cone's outer
   boundary — the core side still vanishes exactly as the rule demands.
   Measured mean luminance 39.2/255.
3. `3-seal.jpg` — 反制： the shrine altar centred in the cone, two flames burning
   and one snuffed candle (candles drawn at 3.4×; flame cores burn near-white
   inside tight halos, so the two flames separate from the seal's gold wash and
   count at 320px — pixel-checked peaks 254/251 against the smoke's dimmer
   202/224; the snuffed wick's smoke is redrawn over the
   darkness layer together with its candle stub and holder — a dead candle
   punches no light hole, so smoke drawn with the candle body would be
   buried, and smoke redrawn alone reads as a floating droplet — the altar
   plume is capped short so it stays below the objective banner's text,
   and reads as a pale plume anchored to its candle; the ancestral
   tablets' inscriptions are dulled bronze so they never pass for flames),
   three talismans held, the seal prompt reading E — SEAL 鎮壓 beside its icons,
   gold light pooling down through the frame's lower third so figure, candle row
   and prompt form one lit field, the effigy at the cone's edge beside the altar.
   The three gathered talismans are laid in slots on the altar's front base —
   the same gold slips with red glyphs the explore frame shows in the beam,
   pinned under the flames with gold threads running up into the gathering
   light — so the cause chain closes inside the scene itself: cover the
   prompt's words and the frame still reads "the talismans are gathered; the
   altar can seal". The effigy beside the altar carries the same thickened
   paper edge as the explore rim pass, so at 320px it reads as a paper
   figure, not a pale mask.
4. `4-death.jpg` — 高潮： the caught instant — one face filling the frame (hat and
   face ≈70% of frame height, face oval ≈40%), sockets sunk as bold black masses
   and the mouth torn wide — shapes heavy enough to read at 320px — the face
   itself shaded as a rounded paper head lit from the lantern side (warm
   highlight plane, shadow side, brow and cheek planes, nose ridge, jaw
   shadow, all clipped to the oval beneath the black features), never a flat
   sticker scaled up; snuffed-candle smoke is suppressed in this frame so no
   floating residue competes with the face; the rim ray is aimed through
   the eye line and the face's dark side is lifted a breath over the
   darkness (clipped beyond the rim), so the whole oval reads at 320px —
   measured dark-half mean luminance 85.1 against 31.7 for the black
   behind it — the cone's rim
   slicing the face, one half warm-lit, one half fallen dark, the frame's right
   side sinking into vignette, sanity at 4 (red readout) with the three held
   talismans oversized and outlined in the HUD, drawn after the red dread wash
   so their gold survives it — the readout chain 1→1→3→3 holds in pixels
   through the final frame — the verdict on a dark plate, the restart line
   under it. The horror peak the first three frames build toward.

All four were checked thumbnail-first at 320px wide (downscale, then judge,
without the full-size frame to complete the picture): the cover's left paper
figure — hat, white face, red robe — and its right-hand fragments read, EDGE/CORE
pills legible, the hat tip's double edge holding the silhouette; explore
keeps its anchors — gold talisman, rim-clipped figure with its paper edge
intact, core-side scraps as specks at the figure's core-facing side (clear
at full size), the stretched shadow, two lanterns below, the lower half
textured and lit rather than dead black (41.5% near-black measured at full
size); seal's two flames count as separated white-cored peaks, the smoke
plume shows below the banner's text, and the three talismans on the altar
base read as gold slips under the flames; death's whole face — both
sockets, cheeks and torn mouth — verdict line and three lit talisman slips
read. The textured dark survives the downscale as material, not noise.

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
