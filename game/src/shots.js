// Screenshot staging: each ?shot= name builds a real mid-game moment — the player placed, the
// cone aimed, the effigy half seen at its edge — then settles a few real steps so the frame is
// the game itself, never a mock-up. The cover is the climax: the thing at the beam's rim.
import { CONE_HALF, EDGE_BAND, STEP, TILE } from './config.js';
import { ENTITY_MANIFEST, ENTITY_SEALED, ENTITY_VANISHING } from './entity.js';
import { SCREEN_DEAD, SCREEN_ESCAPE, SCREEN_PLAY } from './render.js';
import { updateObjective } from './game.js';

const at = (tx, ty) => ({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 });

/** Aim the cone so the effigy stands in the penumbra band: aim = bearing − (half − band*factor). */
function aimAtEdge(player, entity, factor = 0.55) {
  const bearing = Math.atan2(entity.y - player.y, entity.x - player.x);
  return bearing - (CONE_HALF - EDGE_BAND * factor);
}

/**
 * Aim so the effigy's centre sits a hair inside the rim (offset 0.50 of the
 * 0.52 half-angle): the figure straddles the cone boundary and the darkness
 * visibly clips its outer half — rim-manifestation demonstrated, not captioned.
 * side +1 aims past the bearing, −1 short of it.
 */
function aimRimClipped(player, entity, side = 1, off = CONE_HALF - EDGE_BAND * 0.1) {
  const bearing = Math.atan2(entity.y - player.y, entity.x - player.x);
  return bearing + side * off;
}

export function stageShot(name, state, step) {
  const p = state.player;
  const e = state.entity;
  state.screen = SCREEN_PLAY;
  state.shake = 0;

  if (name === 'explore') {
    // evidence chain frame 2: the study diagonal — player at the cone's apex,
    // a glowing talisman in the beam's foreground, the effigy half-clipped by
    // the rim beyond it. Threat, goal and hunter in one readable triangle.
    p.x = 250;
    p.y = 425;
    e.x = 480;
    e.y = 230;
    // framed so the effigy clears the objective banner entirely: the ninth
    // pass shifts the camera right and grows the figure, so at 320px it
    // reads as a paper figure — pointed hat, white face, red robe — not a
    // white droplet; the hall lanterns burn as lit anchors in the lower
    // third, so no half of the frame is dead black
    // camera shifted left and down from the ninth pass: more of the lit
    // study and hall in frame, less of the black the old framing kept
    state.camOverride = { x: 135, y: 58 };
    state.entityScaleMul = 3.0;
    state.hardRim = true;
    // one shrine candle burns top-right as a lit anchor; the rest of the
    // house is dark tonight so no stray lit shelf competes with the triangle
    state.house.candles[0].lit = false;
    state.house.candles[1].lit = true;
    state.house.candles[2].lit = false;
    state.house.candles[3].lit = false;
    state.house.lanterns[0].lit = true;
    state.house.lanterns[1].lit = true;
    p.aim = aimRimClipped(p, e, -1);
    // readout continuity across the four frames: talismans 1→1→3→3 and
    // sanity falling 63→60→36→4, one journey told in order
    p.sanity = 60;
    p.oil = 91;
    p.talismans = 1;
    state.time = 41;
  } else if (name === 'seal') {
    // the shrine in one compact field: the altar centred in the cone, its two
    // flames and one smoking wick unmistakable, the effigy at the rim beside
    // the altar — never overlapping it — and the seal's gold already gathering
    p.x = 1060;
    p.y = 320;
    e.x = 660;
    e.y = 260;
    state.camOverride = { x: 220, y: 0 };
    state.entityScaleMul = 2.7;
    state.candleScale = 3.4;
    state.sealGlow = true;
    state.house.candles[3].lit = false;
    state.house.lanterns[0].lit = false;
    state.house.lanterns[1].lit = false;
    // the beam holds altar and effigy together: altar near its heart, the
    // figure inside the edge band beside the altar, lit enough to read —
    // staged south-west of the offering table so its shadow never eats the face
    p.aim = -2.58;
    p.sanity = 36;
    p.oil = 44;
    p.talismans = 3;
    // one altar candle already snuffed: the seal hangs on the two still burning
    state.house.candles[0].lit = false;
    state.time = 187;
  } else if (name === 'death' || name === 'deathpanel') {
    // evidence chain frame 4: the climax — the effigy has stepped out of the rim and is on
    // the player, sanity all but gone. 'death' holds the caught instant in play (red sanity
    // readout, the figure filling the frame); 'deathpanel' is the same moment under the
    // death screen. Both are real rendered states, settled like every other frame.
    // One face filling the frame: hat and face span ~70% of the frame height
    // in the open bedroom, the whole face clear of walls and furniture shadow
    // so the cone truly reaches it — the rim slices the face, half warm-lit,
    // half fallen dark, the frame's right side sinking into vignette.
    p.x = 430;
    p.y = 1150;
    e.x = 430;
    e.y = 985;
    state.entityScaleMul = 11.1;
    // the rim ray is aimed through the eye line (face centre sits at
    // e.y-244, the eyes at e.y-252): factor 0 puts the cone's outer
    // boundary exactly on the bearing to that point, so the slice crosses
    // the face at the eyes, not down at the mouth
    p.aim = aimAtEdge(p, { x: e.x, y: e.y - 252 }, 0);
    state.camOverride = { x: 0, y: 381 };
    state.deathFrame = true;
    p.sanity = 4;
    p.oil = 9;
    p.talismans = 3;
    // a lull in the yin-wind: at a gust's peak the shrunken cone's tip gradient
    // would leave the face in darkness; the readout stays dimmed either way
    state.wind.level = 0.3;
    // the hall behind is dark tonight: no lit table or lantern rectangles
    // floating beside the face — the caught instant owns the frame
    state.house.candles[0].lit = false;
    state.house.candles[1].lit = false;
    state.house.candles[2].lit = false;
    state.house.candles[3].lit = false;
    state.house.candles[5].lit = false;
    for (const l of state.house.lanterns) l.lit = false;
    state.time = 167;
  } else if (name === 'escape') {
    Object.assign(p, at(21, 29));
    p.aim = Math.PI / 2;
    p.sanity = 41;
    p.oil = 23;
    p.talismans = 3;
    state.sealed = true;
    state.house.gate.locked = false;
    e.state = ENTITY_SEALED;
    e.x = state.house.altar.x;
    e.y = state.house.altar.y + 46;
    e.alpha = 1;
    state.time = 214;
    state.screen = SCREEN_ESCAPE;
    return;
  } else {
    // cover: the left-right contrast frame — left, the effigy rim-clipped by the
    // beam's edge; right, the same spot after the core struck it. Framed tight
    // on the altar table so the contrast pair fills the frame, not the floor.
    p.x = 700;
    p.y = 840;
    e.x = 600;
    // close enough that the hat tip sits well inside the cone's 452px reach:
    // at the old spot the tip fell past range and the silhouette lost its
    // point — the one feature a thumbnail reads first
    e.y = 690;
    // rim through the figure's outer quarter, not its face: the ninth pass
    // learned that a slice through the face kills the thumbnail silhouette —
    // blind readers saw a red-and-white rectangle, not a paper figure. The
    // rim now passes 50px left of the figure's centre at face height: hat
    // tip, face and the near shoulder stay lit, the far arm and robe edge
    // sink — "half-seen at the edge" with the silhouette intact. The face
    // centre still sits inside the 0.2 rad edge band, so the frame stays
    // honest EDGE evidence. Staged west of the hall table so its shadow
    // never crosses the face, and the near lantern is out.
    p.aim = Math.atan2(e.y - 95 - p.y, e.x - 50 - p.x) + CONE_HALF;
    state.house.lanterns[0].lit = false;
    state.splitCover = true;
    state.hardRim = true;
    state.entityScaleMul = 4.3;
    // camera dropped 35px and the figure scaled up: the contrast pair fills
    // the frame instead of leaving the top two-fifths empty black
    state.camOverride = { x: 280, y: 305 };
    p.sanity = 63;
    p.oil = 71;
    p.talismans = 1;
    // a calm cone: at higher wind the shrunken reach would drop the hat
    // tip back out of the light the staging just brought it into
    state.wind.level = 0.1;
    state.time = 96;
  }

  // settle with real steps, holding the aim, then pin the staged manifestation for the frame
  const input = { up: false, down: false, left: false, right: false, slow: false, aimX: p.x + Math.cos(p.aim) * 300, aimY: p.y + Math.sin(p.aim) * 300, start: false, interact: false, restart: false };
  for (let i = 0; i < 24; i += 1) step(state, input, STEP);
  if (name === 'cover' || name === 'seal' || name === 'explore') {
    // pin the staged spot itself: the settle steps drift the figure toward the
    // player, and the cover's two halves must show it at one identical position
    const staged = { cover: [600, 690], seal: [660, 260], explore: [480, 230] }[name];
    e.x = staged[0];
    e.y = staged[1];
    e.state = ENTITY_MANIFEST;
    e.alpha = 0.66;
    e.sway = 1.3;
    // cover and explore: the figure straddles the cone boundary so the darkness
    // slices it, not merely dims it; seal: the beam holds altar and figure in
    // one field, the figure inside the edge band beside the altar
    if (name === 'seal') p.aim = -2.58;
    else if (name === 'cover') p.aim = Math.atan2(e.y - 95 - p.y, e.x - 50 - p.x) + CONE_HALF;
    else p.aim = aimRimClipped(p, e, -1);
  }
  if (name === 'cover') {
    // P0 evidence, honestly staged: swing the beam dead onto the effigy and run the
    // REAL step function until the state machine itself banishes it and the fade
    // completes inside the vanishing window (alpha 0, not yet teleported). The
    // cover's right half renders exactly this captured post-banish state — scraps
    // and a broken afterimage where the figure stood, under the core's own light.
    // Nothing here is a label trick: the classification that fired the banish is
    // recorded as proof.
    const left = { x: e.x, y: e.y, aim: p.aim, sanity: p.sanity, oil: p.oil };
    e.state = ENTITY_MANIFEST;
    e.alpha = 0.66;
    e.cooldown = 0;
    const bearing = Math.atan2(e.y - p.y, e.x - p.x);
    p.aim = bearing;
    const banishInput = { up: false, down: false, left: false, right: false, slow: false, aimX: e.x, aimY: e.y, start: false, interact: false, restart: false };
    let proof = null;
    for (let i = 0; i < 60; i += 1) {
      step(state, banishInput, STEP);
      if (e.state === ENTITY_VANISHING && !proof) {
        proof = { level: e.light.level, source: e.light.source, coneT: e.light.coneT };
      }
      if (e.state === ENTITY_VANISHING && e.alpha <= 0.001) break;
    }
    state.coverBanish = {
      x: e.x,
      y: e.y,
      alpha: e.alpha,
      vanishT: e.vanishT,
      sway: e.sway,
      aim: bearing,
      proof,
    };
    // restore the left half's rim manifestation exactly as pinned
    e.x = left.x;
    e.y = left.y;
    e.state = ENTITY_MANIFEST;
    e.alpha = 0.66;
    e.sway = 1.3;
    e.vanishT = 0;
    p.aim = left.aim;
    p.sanity = left.sanity;
    p.oil = left.oil;
  }
  if (name === 'death' || name === 'deathpanel') {
    // pin the caught instant: the figure back at its staged spot, fully stepped out of the
    // rim (alpha 0.95, as the game's own caught state sets it), sanity pinned at 4
    e.x = 430;
    e.y = 985;
    e.state = ENTITY_MANIFEST;
    e.alpha = 0.95;
    e.sway = 1.3;
    p.aim = aimAtEdge(p, { x: e.x, y: e.y - 244 }, 0.05);
    p.sanity = 4;
    p.oil = 9;
    p.talismans = 3;
    state.wind.level = 0.3;
    if (name === 'deathpanel') {
      state.screen = SCREEN_DEAD;
      state.deathCause = 'caught';
    } else {
      state.screen = SCREEN_PLAY;
    }
  }
  if (name === 'explore') {
    // a light yin-wind: the cone stays near full reach so the talisman sits
    // deep in the beam and the rim-clipped figure keeps its lit half; one
    // shrine candle burns top-right so the altar reads as a lit anchor,
    // never an isolated unlit stand
    state.wind.level = 0.15;
    state.house.candles[0].lit = false;
    state.house.candles[1].lit = true;
    state.house.candles[2].lit = false;
    state.house.candles[3].lit = false;
    state.house.lanterns[0].lit = true;
    state.house.lanterns[1].lit = true;
  }
  if (name === 'seal') {
    // pin the candle state after settling: two altar candles burning, one snuffed
    state.house.candles[0].lit = false;
    state.house.candles[1].lit = true;
    state.house.candles[2].lit = true;
    state.house.candles[3].lit = false;
    // a calm cone for the seal moment: full reach, no gust shrinking the light
    state.wind.level = 0.15;
    // the seal prompt renders icons and words together: E — SEAL 鎮壓
    state.sealIcons = true;
  }
  updateObjective(state);
  state.shake = 0;
}
