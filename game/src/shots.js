// Screenshot staging: each ?shot= name builds a real mid-game moment — the player placed, the
// cone aimed, the effigy half seen at its edge — then settles a few real steps so the frame is
// the game itself, never a mock-up. The cover is the climax: the thing at the beam's rim.
import { CONE_HALF, EDGE_BAND, STEP, TILE } from './config.js';
import { ENTITY_MANIFEST, ENTITY_SEALED } from './entity.js';
import { SCREEN_DEAD, SCREEN_ESCAPE, SCREEN_PLAY } from './render.js';
import { updateObjective } from './game.js';

const at = (tx, ty) => ({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 });

/** Aim the cone so the effigy stands in the penumbra band: aim = bearing − (half − band/2). */
function aimAtEdge(player, entity) {
  const bearing = Math.atan2(entity.y - player.y, entity.x - player.x);
  return bearing - (CONE_HALF - EDGE_BAND * 0.55);
}

export function stageShot(name, state, step) {
  const p = state.player;
  const e = state.entity;
  state.screen = SCREEN_PLAY;
  state.shake = 0;

  if (name === 'explore') {
    // evidence chain frame 2: the threat made plain — the effigy half seen at the cone's far
    // rim while the talisman glows on the study floor: danger and goal in one frame, with
    // real distance between them so the eye must cross the dark to connect the two. The
    // camera frames the study's lit band so the subject rides high, not lost in black.
    p.x = 430;
    p.y = 360;
    e.x = 110;
    e.y = 300;
    state.camOverride = { x: 0, y: 0 };
    p.aim = aimAtEdge(p, e);
    p.sanity = 88;
    p.oil = 91;
    p.talismans = 0;
    state.time = 41;
  } else if (name === 'seal') {
    p.x = 860;
    p.y = 248;
    e.x = 1060;
    e.y = 300;
    p.aim = aimAtEdge(p, e);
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
    // the caught instant at arm's length: face and upper body fill ~60% of the frame
    // height, hat tip at the top edge, chin near the midline — not a figure on display
    // but a face already too close. The cone rim slices across its chest.
    p.x = 800;
    p.y = 820;
    e.x = 672;
    e.y = 700;
    p.aim = aimAtEdge(p, e);
    state.entityScaleMul = 6.8;
    state.camOverride = { x: 32, y: 316 };
    state.deathFrame = true;
    p.sanity = 4;
    p.oil = 9;
    p.talismans = 2;
    state.wind.level = 0.85;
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
    // cover: the left-right contrast frame — left, the effigy's face at the cone's rim in
    // close-up; right, the same house with no cone and an empty corridor
    p.x = 760;
    p.y = 800;
    e.x = 702;
    e.y = 695;
    p.aim = aimAtEdge(p, e);
    state.splitCover = true;
    state.entityScaleMul = 2.3;
    state.camOverride = { x: 402, y: 450 };
    p.sanity = 63;
    p.oil = 71;
    p.talismans = 1;
    state.wind.level = 0.42;
    state.time = 96;
  }

  // settle with real steps, holding the aim, then pin the staged manifestation for the frame
  const input = { up: false, down: false, left: false, right: false, slow: false, aimX: p.x + Math.cos(p.aim) * 300, aimY: p.y + Math.sin(p.aim) * 300, start: false, interact: false, restart: false };
  for (let i = 0; i < 24; i += 1) step(state, input, STEP);
  if (name === 'cover' || name === 'seal' || name === 'explore') {
    e.state = ENTITY_MANIFEST;
    e.alpha = 0.66;
    e.sway = 1.3;
    p.aim = aimAtEdge(p, e);
  }
  if (name === 'death' || name === 'deathpanel') {
    // pin the caught instant: the figure back at its staged spot, fully stepped out of the
    // rim (alpha 0.95, as the game's own caught state sets it), sanity pinned at 4
    e.x = 672;
    e.y = 700;
    e.state = ENTITY_MANIFEST;
    e.alpha = 0.95;
    e.sway = 1.3;
    p.aim = aimAtEdge(p, e);
    p.sanity = 4;
    p.oil = 9;
    if (name === 'deathpanel') {
      state.screen = SCREEN_DEAD;
      state.deathCause = 'caught';
    } else {
      state.screen = SCREEN_PLAY;
    }
  }
  if (name === 'explore') {
    // a rising yin-wind pulls the cone in: less empty triangle, more pressure
    state.wind.level = 0.5;
  }
  if (name === 'seal') {
    // pin the candle state after settling: two altar candles burning, one snuffed
    state.house.candles[0].lit = false;
    state.house.candles[1].lit = true;
    state.house.candles[2].lit = true;
    // the seal prompt renders as icons (talismans + candle states), not text
    state.sealIcons = true;
  }
  updateObjective(state);
  state.shake = 0;
}
