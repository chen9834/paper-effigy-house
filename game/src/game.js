// Game state and rules: sanity and battery pressure, talisman gathering, the sealing at the
// shrine altar, the locked front gate, and the two ways out — seal the effigy, or take the key
// and run. Death comes by a broken mind or by paper hands.
import {
  ALTAR_CANDLES_TO_SEAL,
  INTERACT_R,
  OIL_DRAIN,
  OIL_PICKUP,
  RELIGHT_OIL_COST,
  SANITY_DARK_DRAIN,
  SANITY_LIGHT_RECOVER,
  SANITY_MAX,
  TALISMANS_TO_SEAL,
  WIND_GUST_DUR,
  WIND_INTERVAL_MAX,
  WIND_INTERVAL_MIN,
} from './config.js';
import { buildHouse, roomAt } from './house.js';
import { LIGHT_DARK, buildSegments, classifyLight, pointLightsOf } from './lighting.js';
import { coneOf, createPlayer, stepPlayer } from './player.js';
import { ENTITY_MANIFEST, ENTITY_SEALED, SANITY_SIGHTING, createEntity, entitySanityDrain, stepEntity } from './entity.js';
import { makeRng } from './random.js';
import { SCREEN_DEAD, SCREEN_ESCAPE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import * as audio from './audio.js';

export function createGame(seed = 1) {
  const house = buildHouse();
  const state = {
    house,
    segs: buildSegments(house.blockers),
    player: createPlayer(house.playerSpawn),
    // the effigy starts in the hall, one room from the entrance: its first
    // approach teaches the rim rule by encounter, not by caption
    entity: createEntity(house.entitySpawns[3]),
    rng: makeRng(seed),
    screen: SCREEN_TITLE,
    time: 0,
    shake: 0,
    wind: { level: 0, gustT: 0, next: 22 },
    sealed: false,
    deathCause: 'sanity',
    objective: '',
    prompt: '',
    roomLabel: '玄關',
    manifestSeen: false,
  };
  updateObjective(state);
  return state;
}

export function resetGame(state, seed = 1) {
  const fresh = createGame(seed);
  Object.assign(state, fresh);
  state.screen = SCREEN_PLAY;
}

/** Lit altar candles: the seal needs at least ALTAR_CANDLES_TO_SEAL of the shrine's three. */
export function altarLit(state) {
  return state.house.candles.filter((c) => c.altar && c.lit).length;
}

export function updateObjective(state) {
  const p = state.player;
  const altarDist = Math.hypot(p.x - state.house.altar.x, p.y - state.house.altar.y);
  if (state.sealed) {
    state.objective = '大門已開 — 逃出去！';
    state.objectiveEn = 'The gate is open — get out!';
  } else if (p.talismans >= TALISMANS_TO_SEAL && altarLit(state) < ALTAR_CANDLES_TO_SEAL) {
    state.objective = `祭壇燭火只剩 ${altarLit(state)} 盞 — 點亮燭火（E）再鎮壓`;
    state.objectiveEn = `Only ${altarLit(state)} altar candle(s) lit — relight (E), then seal`;
  } else if (p.talismans >= TALISMANS_TO_SEAL && altarDist < 280) {
    // at the altar the banner speaks in the sealing present, not travel directions
    state.objective = '祭壇之前 — 以三張符紙鎮壓紙人';
    state.objectiveEn = 'Before the altar — seal the effigy with the three talismans';
  } else if (p.talismans >= TALISMANS_TO_SEAL) {
    state.objective = '至祠堂祭壇鎮壓紙人';
    state.objectiveEn = 'Go to the shrine altar and seal the effigy';
  } else if (p.hasKey) {
    state.objective = `尋找符紙 ${p.talismans}/${TALISMANS_TO_SEAL} — 或用鑰匙開門逃生`;
    state.objectiveEn = `Find the talismans ${p.talismans}/${TALISMANS_TO_SEAL} — or escape with the key`;
  } else {
    state.objective = `尋找符紙 ${p.talismans}/${TALISMANS_TO_SEAL} — 紙人只在光錐邊緣顯形`;
    state.objectiveEn = `Find the talismans ${p.talismans}/${TALISMANS_TO_SEAL} — the effigy shows only at the rim`;
  }
}

function near(x1, y1, x2, y2, r) {
  return Math.hypot(x1 - x2, y1 - y2) <= r;
}

/** What E would do here, for the prompt line and the interaction itself. */
function interactTarget(state) {
  const p = state.player;
  const house = state.house;
  for (const item of house.items) {
    if (!item.taken && near(p.x, p.y, item.x, item.y, INTERACT_R)) return { type: 'item', item };
  }
  for (const candle of house.candles) {
    if (!candle.lit && near(p.x, p.y, candle.x, candle.y, INTERACT_R)) return { type: 'relight', candle };
  }
  if (!state.sealed && p.talismans >= TALISMANS_TO_SEAL && near(p.x, p.y, house.altar.x, house.altar.y, INTERACT_R + 26)) {
    return altarLit(state) >= ALTAR_CANDLES_TO_SEAL ? { type: 'seal' } : { type: 'sealBlocked' };
  }
  if (near(p.x, p.y, house.gate.x + house.gate.w / 2, house.gate.y - 10, INTERACT_R + 14)) {
    return { type: 'gate' };
  }
  return null;
}

function doInteract(state, target) {
  const p = state.player;
  if (!target) return;
  if (target.type === 'item') {
    target.item.taken = true;
    if (target.item.kind === 'talisman') p.talismans += 1;
    if (target.item.kind === 'oil') p.oil = Math.min(100, p.oil + OIL_PICKUP);
    if (target.item.kind === 'key') p.hasKey = true;
    audio.pickup();
  } else if (target.type === 'relight') {
    if (p.oil >= RELIGHT_OIL_COST) {
      p.oil -= RELIGHT_OIL_COST;
      target.candle.lit = true;
      audio.relight();
    }
  } else if (target.type === 'seal') {
    state.sealed = true;
    state.entity.state = ENTITY_SEALED;
    state.entity.x = state.house.altar.x;
    state.entity.y = state.house.altar.y + 46;
    state.entity.alpha = 1;
    state.house.gate.locked = false;
    audio.sealBell();
    state.shake = Math.max(state.shake, 0.35);
  } else if (target.type === 'gate') {
    if (state.sealed || p.hasKey) {
      state.house.gate.locked = false;
      state.screen = SCREEN_ESCAPE;
      audio.gateOpen();
    }
  }
  updateObjective(state);
}

function promptFor(state, target) {
  if (!target) return '';
  if (target.type === 'item') {
    const name = { talisman: '拾取符紙', oil: '拾取燈油', key: '拾取大門鑰匙' }[target.item.kind];
    return `[E] ${name}`;
  }
  if (target.type === 'relight') {
    return state.player.oil >= RELIGHT_OIL_COST ? `[E] 點亮燭火（燈油 -${RELIGHT_OIL_COST}）` : '燈油不足，點不亮燭火';
  }
  if (target.type === 'sealBlocked') return `祭壇燭火不足 — 需 ${ALTAR_CANDLES_TO_SEAL} 盞亮著才能鎮壓`;
  if (target.type === 'seal') return '[E] 以三張符紙鎮壓紙人 · SEAL';
  if (target.type === 'gate') {
    return state.sealed || state.player.hasKey ? '[E] 推開大門' : '大門鎖著 — 鎮壓紙人，或找到鑰匙';
  }
  return '';
}

/** Heartbeat rate from dread: proximity of the thing, its manifestation, and a failing mind. */
function heartbeatBpm(state) {
  const p = state.player;
  const e = state.entity;
  const dist = Math.hypot(p.x - e.x, p.y - e.y);
  let bpm = 52 + Math.max(0, 1 - dist / 520) * 58;
  if (e.state === ENTITY_MANIFEST) bpm += 26;
  bpm += Math.max(0, (45 - p.sanity) / 45) * 22;
  return Math.min(150, bpm);
}

/**
 * Advance the game one fixed step. input: movement keys, aim in world coordinates, and the
 * edge-triggered start / interact / restart flags main.js derives from raw events.
 */
export function stepGame(state, input, dt) {
  if (state.screen === SCREEN_TITLE) {
    if (input.start) {
      state.screen = SCREEN_PLAY;
      audio.initAudio();
    }
    return;
  }
  if (state.screen === SCREEN_DEAD || state.screen === SCREEN_ESCAPE) {
    if (input.restart) resetGame(state, 1 + Math.floor(state.time));
    return;
  }

  state.time += dt;
  const p = state.player;
  stepPlayer(p, input, state.house, dt);

  // the yin-wind: gusts on a slow schedule, level following a sine envelope
  const wind = state.wind;
  if (wind.gustT > 0) {
    wind.gustT -= dt;
    wind.level = Math.sin(Math.min(1, 1 - wind.gustT / WIND_GUST_DUR) * Math.PI);
    if (wind.gustT <= 0) wind.level = 0;
  } else {
    wind.next -= dt;
    if (wind.next <= 0) {
      wind.gustT = WIND_GUST_DUR;
      wind.next = state.rng.range(WIND_INTERVAL_MIN, WIND_INTERVAL_MAX);
      audio.windGust();
      // a gust worries every flame; altar candles are sheltered, the rest are not
      for (const candle of state.house.candles) {
        if (candle.lit && state.rng.next() < (candle.altar ? 0.08 : 0.14)) candle.lit = false;
      }
      updateObjective(state);
    }
  }
  const env = { wind: wind.level, time: state.time };
  const events = stepEntity(state.entity, state.house, state.segs, p, dt, state.rng, env);
  if (events.snuffed) {
    audio.whisper();
    updateObjective(state);
  }

  if (events.sighting) {
    p.sanity -= SANITY_SIGHTING;
    state.shake = Math.max(state.shake, 0.5);
    audio.sting(false);
    audio.whisper();
  }
  if (events.manifested && !state.manifestSeen) {
    state.manifestSeen = true;
    audio.sting(false);
  }
  if (events.manifested) state.shake = Math.max(state.shake, 0.22);
  if (events.caught) {
    state.screen = SCREEN_DEAD;
    state.deathCause = 'caught';
    state.shake = 1;
    state.entity.x = p.x + Math.cos(p.aim) * 34;
    state.entity.y = p.y + Math.sin(p.aim) * 34;
    state.entity.alpha = 1;
    audio.sting(true);
    return;
  }

  // sanity: candle and lantern light restores it; darkness and the half-seen thing take it.
  // The first minute is a grace period — oil and darkness drain at a quarter rate while the
  // player is still learning the house, so orientation is not punished before the first scare.
  const grace = state.time < 60 ? 0.25 : 1;
  const lights = pointLightsOf(state.house);
  const own = classifyLight(p.x, p.y, null, lights, state.segs);
  if (own.level !== LIGHT_DARK) p.sanity += SANITY_LIGHT_RECOVER * dt;
  else p.sanity -= SANITY_DARK_DRAIN * (p.oil > 0 ? 0.4 : 1) * grace * dt;
  p.sanity -= entitySanityDrain(state.entity, dt);
  p.sanity = Math.max(0, Math.min(SANITY_MAX, p.sanity));
  if (p.oil > 0) p.oil = Math.max(0, p.oil - OIL_DRAIN * grace * dt);
  if (p.sanity <= 0) {
    state.screen = SCREEN_DEAD;
    state.deathCause = 'sanity';
    audio.sting(true);
    return;
  }

  const target = interactTarget(state);
  state.prompt = promptFor(state, target);
  if (input.interact) doInteract(state, target);
  state.roomLabel = roomAt(p.x, p.y);
  updateObjective(state); // the banner follows the player's place, not only events
  state.shake = Math.max(0, state.shake - dt * 1.6);
  audio.stepHeartbeat(dt, heartbeatBpm(state));
}
