// The paper effigy: the one thing in the dark that is only half seen. Its state machine is the
// shared heart of all five schemes — it stalks through darkness, manifests where the light only
// half reaches, and is banished by the beam's core. The RULES table (filled by the winning
// scheme) tunes how it shows, how it hunts and how it is beaten.
import {
  CATCH_R,
  ENTITY_DRIFT,
  ENTITY_STALK,
  ENTITY_TELEPORT_MAX,
  ENTITY_TELEPORT_MIN,
  SANITY_MANIFEST_DRAIN,
  SANITY_SIGHTING,
  SNUFF_COOLDOWN,
  SNUFF_R,
} from './config.js';
import { LIGHT_CORE, LIGHT_DARK, LIGHT_EDGE, classifyLight, pointLightsOf } from './lighting.js';
import { coneOf } from './player.js';

export const ENTITY_HIDDEN = 'hidden';
export const ENTITY_MANIFEST = 'manifest';
export const ENTITY_VANISHING = 'vanishing';
export const ENTITY_SEALED = 'sealed';

/**
 * Scheme rules. Defaults are scheme 1 (cone manifestation): visible only in the cone's edge
 * band, banished by its core, sealed by three talismans at the altar. Other schemes override
 * visibility and hunting through the same hooks.
 */
export const RULES = {
  visibleInCore: false,
  visibleInEdge: true,
  visibleInDark: false,
  banishOnCore: true,
  manifestAlpha: 0.66,
  stalkSpeed: ENTITY_STALK,
  driftSpeed: ENTITY_DRIFT,
  vanishCooldown: 2.6,
  catchInDark: true,
  // scheme switches, set by the vote: shadowMode renders the entity as the player's detached
  // shadow; mirrorReveal shows it in mirrors even when the room hides it.
  shadowMode: false,
  mirrorReveal: false,
};

export function createEntity(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    state: ENTITY_HIDDEN,
    alpha: 0,
    light: { level: LIGHT_DARK, coneT: Infinity, source: 'dark' },
    cooldown: 0,
    snuffCd: 0,
    vanishT: 0,
    sway: 0,
    caught: false,
  };
}

function insideBlocker(x, y, blockers) {
  return blockers.some((b) => x > b.x - 8 && x < b.x + b.w + 8 && y > b.y - 8 && y < b.y + b.h + 8);
}

/** A dark spot at stalking distance: out of every light, out of the furniture, near enough to fear. */
function darkSpot(house, segs, player, cone, rng) {
  const lights = pointLightsOf(house);
  for (let tries = 0; tries < 60; tries += 1) {
    const a = rng.range(0, Math.PI * 2);
    const d = rng.range(ENTITY_TELEPORT_MIN, ENTITY_TELEPORT_MAX);
    const x = player.x + Math.cos(a) * d;
    const y = player.y + Math.sin(a) * d;
    if (x < 50 || y < 50 || x > house.width - 50 || y > house.height - 50) continue;
    if (insideBlocker(x, y, house.blockers)) continue;
    if (classifyLight(x, y, cone, lights, segs).level !== LIGHT_DARK) continue;
    return { x, y };
  }
  return house.entitySpawns[0];
}

function moveToward(e, tx, ty, speed, dt, blockers) {
  const dx = tx - e.x;
  const dy = ty - e.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) return;
  const step = Math.min(d, speed * dt);
  const nx = e.x + (dx / d) * step;
  const ny = e.y + (dy / d) * step;
  if (!insideBlocker(nx, e.y, blockers)) e.x = nx;
  if (!insideBlocker(e.x, ny, blockers)) e.y = ny;
  if (e.x === nx && e.y === ny) return;
  // Greedy detour: axis sliding alone wedges the figure against a table's north
  // edge forever, so when the direct line is blocked, take the free step among
  // eight directions that closes the most distance. It rounds furniture the
  // way a paper thing slipping through a dark house would.
  let best = null;
  let bestD = d;
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2;
    const cx = e.x + Math.cos(a) * step;
    const cy = e.y + Math.sin(a) * step;
    if (insideBlocker(cx, cy, blockers)) continue;
    const cd = Math.hypot(tx - cx, ty - cy);
    if (cd < bestD - 0.01) {
      bestD = cd;
      best = { x: cx, y: cy };
    }
  }
  if (best) {
    e.x = best.x;
    e.y = best.y;
  }
}

/**
 * Advance the effigy one step. Returns events for the game layer: {sighting, manifested, caught}
 * so sanity, audio stings and screen shake fire exactly once per scare.
 */
export function stepEntity(e, house, segs, player, dt, rng, env = { wind: 0, time: 0 }) {
  const events = { sighting: false, manifested: false, caught: false, snuffed: false };
  if (e.state === ENTITY_SEALED) {
    e.alpha = Math.min(1, e.alpha + dt * 2);
    return events;
  }
  const cone = coneOf(player, env);
  e.light = classifyLight(e.x, e.y, cone, pointLightsOf(house), segs);
  e.sway += dt;
  const dist = Math.hypot(player.x - e.x, player.y - e.y);

  if (e.state === ENTITY_VANISHING) {
    e.vanishT -= dt;
    e.alpha = Math.max(0, e.alpha - dt * 3.2);
    if (e.vanishT <= 0) {
      const spot = darkSpot(house, segs, player, cone, rng);
      e.x = spot.x;
      e.y = spot.y;
      e.state = ENTITY_HIDDEN;
      e.cooldown = RULES.vanishCooldown;
      e.alpha = 0;
    }
    return events;
  }

  const inCore = e.light.level === LIGHT_CORE && e.light.source === 'cone';
  const inEdge = e.light.level === LIGHT_EDGE;
  const inDark = e.light.level === LIGHT_DARK;

  if (inCore && RULES.banishOnCore && e.cooldown <= 0) {
    e.state = ENTITY_VANISHING;
    e.vanishT = 0.34;
    e.alpha = Math.max(e.alpha, 0.85);
    events.sighting = true;
    return events;
  }

  if (e.light.level >= LIGHT_EDGE && RULES.visibleInEdge) {
    // Any real light reveals it: the cone's rim half-sees it, a candle's heart shows it whole.
    // Only the beam's core banishes it.
    if (e.state !== ENTITY_MANIFEST) events.manifested = true;
    e.state = ENTITY_MANIFEST;
    const target = e.light.level === LIGHT_CORE ? 0.95 : RULES.manifestAlpha;
    e.alpha = Math.min(target, e.alpha + dt * 2.4);
    moveToward(e, player.x, player.y, RULES.driftSpeed, dt, house.blockers);
  } else if (inDark) {
    e.state = ENTITY_HIDDEN;
    e.alpha = Math.max(0, e.alpha - dt * 3);
    // It closes faster the further away it is, and slower once it is near enough to be feared.
    const speed = dist > 320 ? RULES.stalkSpeed * 1.55 : RULES.stalkSpeed;
    moveToward(e, player.x, player.y, speed, dt, house.blockers);
  } else {
    e.alpha = Math.max(0, e.alpha - dt * 3);
  }

  e.cooldown = Math.max(0, e.cooldown - dt);
  e.snuffCd = Math.max(0, e.snuffCd - dt);

  // Candle-keeping pressure: it snuffs any candle the beam's core is not guarding.
  if (e.snuffCd <= 0) {
    for (const candle of house.candles) {
      if (!candle.lit || Math.hypot(candle.x - e.x, candle.y - e.y) >= SNUFF_R) continue;
      const guarded = classifyLight(candle.x, candle.y, cone, pointLightsOf(house), segs);
      if (guarded.level === LIGHT_CORE && guarded.source === 'cone') continue;
      candle.lit = false;
      e.snuffCd = SNUFF_COOLDOWN;
      events.snuffed = true;
      break;
    }
  }

  const canCatch = e.state === ENTITY_MANIFEST || (inDark && RULES.catchInDark && player.oil <= 0);
  if (canCatch && dist < CATCH_R) {
    e.caught = true;
    events.caught = true;
  }
  return events;
}

/** Sanity pressure the effigy exerts this step, applied by the game layer. */
export function entitySanityDrain(e, dt) {
  let drain = 0;
  if (e.state === ENTITY_MANIFEST) drain += SANITY_MANIFEST_DRAIN * dt;
  return drain;
}

export { SANITY_SIGHTING };
