// The player: WASD movement with circle-vs-rectangle collision, mouse-aimed flashlight, and the
// two resources the HUD reads out — sanity and battery.
import { CONE_DIM_RANGE, CONE_RANGE, CONE_WIND_SHRINK, OIL_MAX, PLAYER_R, PLAYER_SLOW, PLAYER_SPEED, SANITY_MAX } from './config.js';

export function createPlayer(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    aim: -Math.PI / 2,
    sanity: SANITY_MAX,
    oil: OIL_MAX,
    talismans: 0,
    hasKey: false,
    moving: false,
    stepPhase: 0,
  };
}

/** Push a circle out of every blocker rectangle it overlaps (axis-separated sliding). */
function collide(p, blockers) {
  for (const b of blockers) {
    const nx = Math.max(b.x, Math.min(p.x, b.x + b.w));
    const ny = Math.max(b.y, Math.min(p.y, b.y + b.h));
    const dx = p.x - nx;
    const dy = p.y - ny;
    const d2 = dx * dx + dy * dy;
    if (d2 >= PLAYER_R * PLAYER_R) continue;
    if (d2 > 0.0001) {
      const d = Math.sqrt(d2);
      p.x = nx + (dx / d) * PLAYER_R;
      p.y = ny + (dy / d) * PLAYER_R;
    } else {
      // Centre inside the rectangle: leave by the shallowest side.
      const left = p.x - b.x;
      const right = b.x + b.w - p.x;
      const top = p.y - b.y;
      const bottom = b.y + b.h - p.y;
      const m = Math.min(left, right, top, bottom);
      if (m === left) p.x = b.x - PLAYER_R;
      else if (m === right) p.x = b.x + b.w + PLAYER_R;
      else if (m === top) p.y = b.y - PLAYER_R;
      else p.y = b.y + b.h + PLAYER_R;
    }
  }
}

/**
 * One movement step. input: {up,down,left,right,slow, aimX, aimY} with the aim already in world
 * coordinates. The gate counts as a blocker while locked.
 */
export function stepPlayer(p, input, house, dt) {
  let vx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let vy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(vx, vy);
  p.moving = len > 0;
  if (len > 0) {
    vx /= len;
    vy /= len;
    const speed = input.slow ? PLAYER_SLOW : PLAYER_SPEED;
    p.x += vx * speed * dt;
    p.y += vy * speed * dt;
    p.stepPhase += dt * (input.slow ? 5 : 8);
  }
  const blockers = house.gate.locked ? [...house.blockers, house.gate] : house.blockers;
  collide(p, blockers);
  p.x = Math.max(PLAYER_R, Math.min(house.width - PLAYER_R, p.x));
  p.y = Math.max(PLAYER_R, Math.min(house.height - PLAYER_R, p.y));
  p.aim = Math.atan2(input.aimY - p.y, input.aimX - p.x);
}

/**
 * The hand-lantern cone this frame: warm and flickering like a remnant candle, full reach while
 * the oil lasts, a stub of light when it dies, and shrunk by the yin-wind at a gust's peak.
 * env: {wind: 0..1 gust strength, time} — the same env the renderer and entity rules read.
 */
export function coneOf(p, env = { wind: 0, time: 0 }) {
  const flicker = 1 + Math.sin(env.time * 13.7) * 0.045 + Math.sin(env.time * 29.3 + 1.7) * 0.03;
  const base = p.oil > 0 ? CONE_RANGE : CONE_DIM_RANGE;
  return {
    x: p.x,
    y: p.y,
    angle: p.aim + Math.sin(env.time * 17.1) * 0.008 * (1 + env.wind * 2),
    range: base * flicker * (1 - CONE_WIND_SHRINK * env.wind),
  };
}
