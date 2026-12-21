// Shared tuning for the paper-effigy house: view, movement, flashlight cone, sanity and battery.
// Every scheme (cone manifestation, shadow rebellion, heartbeat echo, mirror house, candle
// keeping) reads these numbers, so the five candidates share one engine and differ only in rules.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TILE = 40;
export const STEP = 1 / 60;

export const PLAYER_R = 14;
export const PLAYER_SPEED = 178;
export const PLAYER_SLOW = 96;

export const CONE_RANGE = 452;
export const CONE_HALF = 0.52; // radians, half-angle of the lantern cone
export const EDGE_BAND = 0.2; // outer band of the cone where things are only half seen
export const CONE_DIM_RANGE = 128; // cone reach on a dead battery

export const CANDLE_RANGE = 168;
export const CANDLE_CORE = 64;
export const LANTERN_RANGE = 210;
export const LANTERN_CORE = 84;

export const SANITY_MAX = 100;
export const SANITY_DARK_DRAIN = 1.15; // per second standing in darkness
export const SANITY_LIGHT_RECOVER = 3.4; // per second inside candle or lantern light
export const SANITY_SIGHTING = 7; // one-off hit when the thing is seen vanish
export const SANITY_MANIFEST_DRAIN = 4.5; // per second while it stands half seen
export const OIL_MAX = 100;
export const OIL_DRAIN = 0.55; // per second the hand lantern burns
export const OIL_PICKUP = 55;
export const RELIGHT_OIL_COST = 4; // oil spent to relight one candle

// The yin-wind: gusts that shrink the lantern cone, lean the flames and snuff candles.
export const WIND_INTERVAL_MIN = 16;
export const WIND_INTERVAL_MAX = 28;
export const WIND_GUST_DUR = 3.2;
export const CONE_WIND_SHRINK = 0.35; // cone reach lost at a gust's peak
export const ALTAR_CANDLES_TO_SEAL = 2; // of the shrine's three altar candles
export const SNUFF_R = 95; // the effigy snuffs a candle it passes this close
export const SNUFF_COOLDOWN = 14;

export const INTERACT_R = 40;
export const CATCH_R = 30;
export const ENTITY_DRIFT = 34; // px/s while half seen at the cone edge
export const ENTITY_STALK = 62; // px/s moving through darkness toward the player
export const ENTITY_TELEPORT_MIN = 210; // never reappears closer than this
export const ENTITY_TELEPORT_MAX = 460;

export const TALISMANS_TO_SEAL = 3;
