// The old house: a tile map parsed into wall rectangles, plus the furniture, candles, lanterns,
// mirrors, items and doors every scheme shares. One house, five hauntings: the vote only changes
// the rules, never the rooms.
import { TILE } from './config.js';

// 42 x 32 tiles. # wall, . floor, D doorway, G the front gate (locked until the seal breaks).
const MAP = [
  '##########################################',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#######D##############D#############D#####',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............D.............D............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#######D#######............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '#.............#.............#............#',
  '####################GG####################',
];

export const ROOMS = [
  { name: 'study', label: '書房', x: 1, y: 1, w: 13, h: 10, tint: '#241c14' },
  { name: 'shrine', label: '祠堂', x: 15, y: 1, w: 13, h: 10, tint: '#2a1712' },
  { name: 'storage', label: '儲藏室', x: 29, y: 1, w: 12, h: 10, tint: '#1d1a16' },
  { name: 'bedroom', label: '臥房', x: 1, y: 12, w: 13, h: 19, tint: '#201820' },
  { name: 'hall', label: '正堂', x: 15, y: 12, w: 13, h: 9, tint: '#281a12' },
  { name: 'kitchen', label: '廚房', x: 29, y: 12, w: 12, h: 19, tint: '#1a2018' },
  { name: 'entrance', label: '玄關', x: 15, y: 22, w: 13, h: 9, tint: '#221a14' },
];

const px = (t) => t * TILE;
const center = (tx, ty) => ({ x: px(tx) + TILE / 2, y: px(ty) + TILE / 2 });

/** Furniture blocks movement and sight; kind drives its drawing in render.js. */
function furniture() {
  const F = [];
  const add = (kind, tx, ty, w, h) => F.push({ kind, x: px(tx), y: px(ty), w: px(w), h: px(h) });
  // shrine: the ancestral altar across the north wall, tablet shelf above it
  add('altar', 17, 1, 9, 2);
  add('tablets', 18, 3, 7, 1);
  add('offering', 20, 5, 3, 1);
  // study: desk, bookshelves, a screen
  add('bookshelf', 1, 1, 6, 1);
  add('bookshelf', 1, 3, 1, 5);
  add('desk', 5, 5, 4, 2);
  add('screen', 9, 2, 1, 4);
  add('cabinet', 11, 8, 2, 2);
  // storage: effigy shelf and crates — where the paper figures are kept
  add('effigyShelf', 30, 1, 9, 2);
  add('crate', 30, 5, 2, 2);
  add('crate', 37, 6, 2, 2);
  add('jar', 39, 9, 1, 1);
  add('jar', 30, 9, 1, 1);
  // bedroom: bed, wardrobe, dressing table with its mirror
  add('bed', 1, 13, 3, 6);
  add('wardrobe', 10, 12, 3, 2);
  add('dresser', 11, 20, 2, 3);
  add('chest', 2, 28, 3, 2);
  // hall: long table, chairs, a brazier
  add('table', 18, 15, 7, 2);
  add('brazier', 21, 18, 1, 1);
  // kitchen: stove, water jars, chopping block
  add('stove', 36, 12, 4, 2);
  add('jar', 30, 14, 1, 1);
  add('jar', 30, 16, 1, 1);
  add('block', 33, 19, 2, 2);
  add('shelf', 29, 24, 1, 5);
  // entrance: shoe cabinet and the gate mat
  add('cabinet', 15, 29, 2, 2);
  add('cabinet', 26, 29, 2, 2);
  return F;
}

/** Parse the tile map into merged wall rectangles (horizontal runs per row). */
function walls() {
  const out = [];
  for (let y = 0; y < MAP.length; y += 1) {
    let run = -1;
    for (let x = 0; x <= MAP[y].length; x += 1) {
      const wall = x < MAP[y].length && MAP[y][x] === '#';
      if (wall && run < 0) run = x;
      if (!wall && run >= 0) {
        out.push({ x: px(run), y: px(y), w: px(x - run), h: TILE });
        run = -1;
      }
    }
  }
  return out;
}

export function buildHouse() {
  const wallRects = walls();
  const furn = furniture();
  const blockers = [...wallRects, ...furn];
  const gate = { x: px(20), y: px(31), w: px(2), h: TILE, locked: true };
  return {
    width: px(42),
    height: px(32),
    walls: wallRects,
    furniture: furn,
    blockers,
    gate,
    playerSpawn: center(21, 28),
    altar: { x: px(21) + TILE / 2, y: 190 },
    candles: [
      { ...center(18, 3), lit: true, altar: true },
      { ...center(21, 3), lit: true, altar: true },
      { ...center(24, 3), lit: true, altar: true },
      { ...center(21, 15), lit: true, altar: false },
      { ...center(6, 6), lit: true, altar: false },
      { ...center(12, 21), lit: true, altar: false },
    ],
    lanterns: [
      { ...center(17, 13), lit: true },
      { ...center(25, 13), lit: true },
      { ...center(21, 24), lit: true },
    ],
    mirrors: [
      { x: px(15), y: px(5), w: 10, h: px(3), room: 'shrine' },
      { x: px(13) - 10, y: px(20), w: 10, h: px(3), room: 'bedroom' },
    ],
    items: [
      { kind: 'talisman', ...center(6, 8), taken: false },
      { kind: 'talisman', ...center(34, 4), taken: false },
      { kind: 'talisman', ...center(4, 25), taken: false },
      { kind: 'talisman', ...center(38, 27), taken: false },
      { kind: 'talisman', ...center(21, 19), taken: false },
      { kind: 'oil', ...center(11, 4), taken: false },
      { kind: 'oil', ...center(31, 22), taken: false },
      { kind: 'oil', ...center(17, 27), taken: false },
      { kind: 'key', ...center(38, 8), taken: false },
    ],
    entitySpawns: [center(21, 7), center(7, 16), center(34, 17), center(21, 14), center(4, 4), center(37, 26)],
  };
}

/** Room label at a world point, for the HUD's quiet "where am I" line. */
export function roomAt(x, y) {
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  const room = ROOMS.find((r) => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h);
  return room ? room.label : '走廊';
}
