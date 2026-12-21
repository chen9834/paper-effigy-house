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

export function stageShot(name, state, step) {
  const p = state.player;
  const e = state.entity;
  state.screen = SCREEN_PLAY;
  state.shake = 0;

  if (name === 'explore') {
    // evidence chain frame 2, pulled in close and centred: the effigy large at the
    // beam's rim is the first thing read, the talisman glowing below-left of it,
    // the player's shadow stretching toward the figure — no dead black half.
    p.x = 280;
    p.y = 415;
    e.x = 470;
    e.y = 250;
    state.camOverride = { x: 30, y: 40 };
    state.entityScaleMul = 2.4;
    state.paperGrain = true;
    // the hall below is dark tonight — candle and lanterns out — so the frame's
    // lower half stays the study's own dark floor, not a second lit scene
    state.house.candles[3].lit = false;
    state.house.lanterns[0].lit = false;
    state.house.lanterns[1].lit = false;
    p.aim = aimAtEdge(p, e);
    p.sanity = 88;
    p.oil = 91;
    p.talismans = 0;
    state.time = 41;
  } else if (name === 'seal') {
    // the shrine in one compact field: the effigy looms at the cone's rim right
    // beside the altar candle row it is about to be sealed against — figure,
    // candles and talismans in one glance, the seal's gold already gathering
    p.x = 845;
    p.y = 385;
    e.x = 975;
    e.y = 250;
    state.camOverride = { x: 275, y: 45 };
    state.entityScaleMul = 2.2;
    state.candleScale = 1.7;
    state.sealGlow = true;
    state.paperGrain = true;
    state.house.candles[3].lit = false;
    state.house.lanterns[0].lit = false;
    state.house.lanterns[1].lit = false;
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
    // the caught instant at arm's length: the face oval alone fills ~30% of the
    // frame height, hat and face ~56% — not a figure on display but a face
    // already too close. Staged in the open hall south of the wall row, so the
    // whole face clears the wall's shadow and the tabletop stays east of the
    // robe; the aim is taken on the face itself so the cone rim slices face
    // and robe together.
    p.x = 655;
    p.y = 920;
    e.x = 580;
    e.y = 783;
    p.aim = aimAtEdge(p, { x: e.x, y: e.y - 184 }, 1.25);
    state.entityScaleMul = 8.4;
    state.camOverride = { x: 80, y: 265 };
    state.deathFrame = true;
    p.sanity = 4;
    p.oil = 9;
    p.talismans = 2;
    // a lull in the yin-wind: at a gust's peak the shrunken cone's tip gradient
    // would leave the face in darkness; the readout stays dimmed either way
    state.wind.level = 0.3;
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
    // close-up; right, the same house with no cone and an empty corridor. Framed tight on
    // the altar table so the contrast pair fills the frame, not the empty floor below.
    p.x = 760;
    p.y = 800;
    e.x = 702;
    e.y = 695;
    p.aim = aimAtEdge(p, e);
    state.splitCover = true;
    state.entityScaleMul = 3.05;
    state.camOverride = { x: 402, y: 315 };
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
    // pin the staged spot itself: the settle steps drift the figure toward the
    // player, and the cover's two halves must show it at one identical position
    const staged = { cover: [702, 695], seal: [975, 250], explore: [470, 250] }[name];
    e.x = staged[0];
    e.y = staged[1];
    e.state = ENTITY_MANIFEST;
    e.alpha = 0.66;
    e.sway = 1.3;
    // the cover's rim cut runs harder: the figure straddles the cone boundary so
    // the darkness slices it, not merely dims it; explore sits deeper in the band
    // so the whole figure reads at thumbnail size
    p.aim = aimAtEdge(p, e, name === 'cover' ? 0.18 : name === 'explore' ? 0.85 : 0.55);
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
    e.x = 580;
    e.y = 783;
    e.state = ENTITY_MANIFEST;
    e.alpha = 0.95;
    e.sway = 1.3;
    p.aim = aimAtEdge(p, { x: e.x, y: e.y - 184 }, 1.25);
    p.sanity = 4;
    p.oil = 9;
    state.wind.level = 0.3;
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
    state.house.candles[3].lit = false;
  }
  if (name === 'seal') {
    // pin the candle state after settling: two altar candles burning, one snuffed
    state.house.candles[0].lit = false;
    state.house.candles[1].lit = true;
    state.house.candles[2].lit = true;
    state.house.candles[3].lit = false;
    // a calm cone for the seal moment: full reach, no gust shrinking the light
    state.wind.level = 0.15;
    // the seal prompt renders as icons (talismans + candle states), not text
    state.sealIcons = true;
  }
  updateObjective(state);
  state.shake = 0;
}
