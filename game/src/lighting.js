// Lighting: raycast visibility polygons for the flashlight cone and candle point-lights, and the
// three-way light classification every scheme builds on — CORE (fully lit), EDGE (the cone's
// penumbra band where things are only half seen) and DARK. Walls and furniture occlude every
// light, so the half-seen thing can stand in a doorway's shadow two steps from the beam.
import { CANDLE_CORE, CANDLE_RANGE, CONE_HALF, EDGE_BAND, LANTERN_CORE, LANTERN_RANGE } from './config.js';

export const LIGHT_DARK = 0;
export const LIGHT_EDGE = 1;
export const LIGHT_CORE = 2;

const EPS = 0.0006;

/** Every blocker rectangle contributes four sight segments. */
export function buildSegments(blockers) {
  const segs = [];
  for (const b of blockers) {
    segs.push({ x1: b.x, y1: b.y, x2: b.x + b.w, y2: b.y });
    segs.push({ x1: b.x + b.w, y1: b.y, x2: b.x + b.w, y2: b.y + b.h });
    segs.push({ x1: b.x + b.w, y1: b.y + b.h, x2: b.x, y2: b.y + b.h });
    segs.push({ x1: b.x, y1: b.y + b.h, x2: b.x, y2: b.y });
  }
  return segs;
}

/** Distance along ray (dx,dy) from (ox,oy) to the nearest segment, or maxDist. */
export function rayHit(ox, oy, dx, dy, segs, maxDist) {
  let best = maxDist;
  for (let i = 0; i < segs.length; i += 1) {
    const s = segs[i];
    const ex = s.x2 - s.x1;
    const ey = s.y2 - s.y1;
    const denom = dx * ey - dy * ex;
    if (denom > -1e-9 && denom < 1e-9) continue;
    const t = ((s.x1 - ox) * ey - (s.y1 - oy) * ex) / denom;
    const u = ((s.x1 - ox) * dy - (s.y1 - oy) * dx) / denom;
    if (t > 0.001 && t < best && u >= 0 && u <= 1) best = t;
  }
  return best;
}

/** True when nothing blocks the straight line between two points. */
export function losClear(x1, y1, x2, y2, segs) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return true;
  return rayHit(x1, y1, dx / dist, dy / dist, segs, dist) >= dist - 1;
}

function angleDelta(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Visibility polygon of a cone of light: rays at both cone edges, at every wall endpoint inside
 * the cone (nudged both ways so corners wrap), and arc samples so open floor rounds off at range.
 */
export function conePolygon(x, y, angle, half, range, segs) {
  const angles = [angle - half, angle + half];
  for (let a = -half; a <= half; a += 0.05) angles.push(angle + a);
  for (const s of segs) {
    for (const [px, py] of [[s.x1, s.y1], [s.x2, s.y2]]) {
      const d = Math.hypot(px - x, py - y);
      if (d > range + 60) continue;
      const a = Math.atan2(py - y, px - x);
      if (Math.abs(angleDelta(a, angle)) <= half + 0.02) angles.push(a - EPS, a, a + EPS);
    }
  }
  angles.sort((p, q) => angleDelta(p, angle) - angleDelta(q, angle));
  const pts = [{ x, y }];
  for (const a of angles) {
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const t = rayHit(x, y, dx, dy, segs, range);
    pts.push({ x: x + dx * t, y: y + dy * t });
  }
  return pts;
}

/** Visibility polygon of a round point light (candle or lantern). */
export function pointPolygon(x, y, range, segs) {
  const angles = [];
  for (let a = 0; a < Math.PI * 2; a += 0.09) angles.push(a);
  for (const s of segs) {
    for (const [px, py] of [[s.x1, s.y1], [s.x2, s.y2]]) {
      if (Math.hypot(px - x, py - y) > range + 40) continue;
      const a = Math.atan2(py - y, px - x);
      angles.push(a - EPS, a + EPS);
    }
  }
  angles.sort((p, q) => p - q);
  const pts = [];
  for (const a of angles) {
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const t = rayHit(x, y, dx, dy, segs, range);
    pts.push({ x: x + dx * t, y: y + dy * t });
  }
  return pts;
}

/**
 * Classify the light at a point. Returns the strongest level, the cone offset (0 at the beam's
 * heart, 1 at its rim, Infinity outside), and which source lit it — the entity rules key on
 * exactly this: seen at the EDGE, banished by the CORE, free in the DARK.
 */
export function classifyLight(px, py, cone, pointLights, segs) {
  let level = LIGHT_DARK;
  let coneT = Infinity;
  let source = 'dark';
  if (cone) {
    const dx = px - cone.x;
    const dy = py - cone.y;
    const dist = Math.hypot(dx, dy);
    const off = Math.abs(angleDelta(Math.atan2(dy, dx), cone.angle));
    coneT = off / CONE_HALF;
    if (dist <= cone.range && off <= CONE_HALF && losClear(cone.x, cone.y, px, py, segs)) {
      level = off <= CONE_HALF - EDGE_BAND ? LIGHT_CORE : LIGHT_EDGE;
      source = 'cone';
    }
  }
  for (const light of pointLights) {
    if (!light.lit) continue;
    const range = light.kind === 'lantern' ? LANTERN_RANGE : CANDLE_RANGE;
    const core = light.kind === 'lantern' ? LANTERN_CORE : CANDLE_CORE;
    const dist = Math.hypot(px - light.x, py - light.y);
    if (dist > range) continue;
    if (!losClear(light.x, light.y, px, py, segs)) continue;
    const here = dist <= core ? LIGHT_CORE : LIGHT_EDGE;
    if (here > level) {
      level = here;
      source = light.kind;
    }
  }
  return { level, coneT, source };
}

/** All lit point lights of the house in one list, candles and lanterns tagged by kind. */
export function pointLightsOf(house) {
  const out = [];
  for (const c of house.candles) out.push({ x: c.x, y: c.y, lit: c.lit, kind: 'candle' });
  for (const l of house.lanterns) out.push({ x: l.x, y: l.y, lit: l.lit, kind: 'lantern' });
  return out;
}
