// test.mjs — automated playtest + screenshot capture for the paper-effigy house.
// Drives the real game through window.__game (the same step function the loop uses) and through
// real keyboard/mouse input, asserts the manifestation rules, the seal, both endings, zero
// external requests and zero console errors, then captures the four dossier screenshots.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// Chromium resolution, in order: $CHROMIUM_PATH, the browser playwright-core
// bundles for its own revision, any chromium already in the playwright
// cache, then playwright-core's default lookup.
function chromiumPath() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  try {
    const bundled = chromium.executablePath();
    if (bundled && existsSync(bundled)) return bundled;
  } catch { /* fall through to the cache scan */ }
  const cache = join(homedir(), '.cache', 'ms-playwright');
  if (existsSync(cache)) {
    const builds = readdirSync(cache).filter((d) => d.startsWith('chromium-')).sort().reverse();
    for (const b of builds) {
      const exe = join(cache, b, 'chrome-linux64', 'chrome');
      if (existsSync(exe)) return exe;
    }
  }
  return undefined;
}

const PORT = 8080;
const server = spawn('node', ['serve.ts'], { cwd: new URL('.', import.meta.url).pathname, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 900));

const browser = await chromium.launch({ executablePath: chromiumPath() });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const requests = [];
const errors = [];
page.on('request', (r) => requests.push(r.url()));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));

let failures = 0;
const ok = (cond, msg) => { console.log((cond ? 'PASS' : 'FAIL') + ':', msg); if (!cond) failures += 1; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
await sleep(500);
await page.mouse.click(640, 360);
await sleep(300);

const ev = (fn, arg) => page.evaluate(fn, arg);

// --- movement through real keys ---
const x0 = await ev(() => window.__game.state.player.x);
await page.keyboard.down('KeyD');
await sleep(450);
await page.keyboard.up('KeyD');
const x1 = await ev(() => window.__game.state.player.x);
ok(x1 > x0 + 20, `real WASD movement moves the player (${Math.round(x0)} -> ${Math.round(x1)})`);

// --- cone rules via the step API ---
const banish = await ev(() => {
  const g = window.__game;
  const s = g.state;
  s.player.x = 620; s.player.y = 700; s.player.oil = 90; s.player.sanity = 90;
  s.entity.x = 620; s.entity.y = 480; s.entity.state = 'hidden'; s.entity.cooldown = 0; s.entity.alpha = 0;
  const input = { up: false, down: false, left: false, right: false, slow: false, aimX: 620, aimY: 300, start: false, interact: false, restart: false };
  let sawVanish = false;
  for (let i = 0; i < 30; i += 1) { g.step(input); if (s.entity.state === 'vanishing') sawVanish = true; }
  return { sawVanish, sanity: s.player.sanity, state: s.entity.state };
});
ok(banish.sawVanish, 'beam core banishes the effigy (vanishing state)');
ok(banish.sanity < 90, `sighting costs sanity (90 -> ${banish.sanity.toFixed(1)})`);

const edge = await ev(() => {
  const g = window.__game;
  const s = g.state;
  s.player.x = 620; s.player.y = 700; s.player.oil = 90; s.player.sanity = 90;
  s.entity.x = 620; s.entity.y = 480; s.entity.state = 'hidden'; s.entity.cooldown = 0; s.entity.alpha = 0;
  // aim 0.36 rad off the bearing: the effigy sits in the penumbra band
  const aim = -Math.PI / 2 - 0.36;
  const input = { up: false, down: false, left: false, right: false, slow: false, aimX: 620 + Math.cos(aim) * 300, aimY: 700 + Math.sin(aim) * 300, start: false, interact: false, restart: false };
  for (let i = 0; i < 40; i += 1) g.step(input);
  return { state: s.entity.state, alpha: s.entity.alpha, level: s.entity.light.level };
});
ok(edge.state === 'manifest' && edge.alpha > 0.3, `cone edge manifests it half seen (state=${edge.state} alpha=${edge.alpha.toFixed(2)})`);

const dark = await ev(() => {
  const g = window.__game;
  const s = g.state;
  s.player.x = 620; s.player.y = 700;
  s.entity.x = 300; s.entity.y = 700; s.entity.alpha = 0.5; s.entity.state = 'manifest';
  const input = { up: false, down: false, left: false, right: false, slow: false, aimX: 620, aimY: 1000, start: false, interact: false, restart: false };
  for (let i = 0; i < 30; i += 1) g.step(input);
  return { alpha: s.entity.alpha, state: s.entity.state };
});
ok(dark.alpha < 0.05, `looking away returns it to darkness (alpha=${dark.alpha.toFixed(2)})`);

// --- talisman, seal, escape ---
const sealFlow = await ev(() => {
  const g = window.__game;
  const s = g.state;
  const t = s.house.items.find((i) => i.kind === 'talisman' && !i.taken);
  s.player.x = t.x; s.player.y = t.y; s.player.sanity = 95;
  const input = { up: false, down: false, left: false, right: false, slow: false, aimX: t.x, aimY: t.y - 100, start: false, interact: true, restart: false };
  g.step(input);
  const afterPickup = s.player.talismans;
  s.player.talismans = 3;
  s.player.x = s.house.altar.x; s.player.y = s.house.altar.y + 30;
  g.step({ ...input, aimX: s.house.altar.x, aimY: s.house.altar.y - 100 });
  const sealed = s.sealed && s.entity.state === 'sealed' && !s.house.gate.locked;
  s.player.x = s.house.gate.x + s.house.gate.w / 2; s.player.y = s.house.gate.y - 30;
  g.step({ ...input, aimX: s.player.x, aimY: s.player.y - 100 });
  return { afterPickup, sealed, screen: s.screen };
});
ok(sealFlow.afterPickup >= 1, 'E picks up a talisman');
ok(sealFlow.sealed, 'three talismans seal the effigy at the altar and unlock the gate');
ok(sealFlow.screen === 'escape', 'the open gate ends the game in escape');

// --- key ending + deaths ---
const keyFlow = await ev(() => {
  const g = window.__game;
  const s = g.state;
  g.step({ up: false, down: false, left: false, right: false, slow: false, aimX: 0, aimY: 0, start: false, interact: false, restart: true });
  s.player.hasKey = true; s.player.sanity = 80;
  s.player.x = s.house.gate.x + s.house.gate.w / 2; s.player.y = s.house.gate.y - 30;
  g.step({ up: false, down: false, left: false, right: false, slow: false, aimX: s.player.x, aimY: s.player.y - 100, start: false, interact: true, restart: false });
  return { screen: s.screen, sealed: s.sealed };
});
ok(keyFlow.screen === 'escape' && !keyFlow.sealed, 'the key opens the gate without the seal');

const deaths = await ev(() => {
  const g = window.__game;
  const s = g.state;
  const base = { up: false, down: false, left: false, right: false, slow: false, aimX: 0, aimY: 0, start: false, interact: false, restart: false };
  g.step({ ...base, restart: true });
  s.player.sanity = 0.4; s.player.oil = 0;
  s.player.x = 300; s.player.y = 900; s.entity.x = 1500; s.entity.y = 200;
  for (let i = 0; i < 240 && s.screen === 'play'; i += 1) g.step({ ...base, aimX: 300, aimY: 1000 });
  const sanityDeath = s.screen === 'dead' && s.deathCause === 'sanity';
  g.step({ ...base, restart: true });
  s.player.oil = 0; s.player.sanity = 90;
  s.player.x = 660; s.player.y = 700;
  s.entity.x = 668; s.entity.y = 692; s.entity.state = 'hidden'; s.entity.cooldown = 0;
  for (let i = 0; i < 30 && s.screen === 'play'; i += 1) g.step({ ...base, aimX: 660, aimY: 1000 });
  const caughtDeath = s.screen === 'dead' && s.deathCause === 'caught';
  return { sanityDeath, caughtDeath };
});
ok(deaths.sanityDeath, 'sanity reaching zero kills');
ok(deaths.caughtDeath, 'it catches the player in the dark on a dead battery');

// --- candle-keeping: wind, snuffing, relighting, the seal's candle threshold ---
const candleFlow = await ev(() => {
  const g = window.__game;
  const s = g.state;
  const base = { up: false, down: false, left: false, right: false, slow: false, aimX: 0, aimY: 0, start: false, interact: false, restart: false };
  g.step({ ...base, restart: true });
  // force a gust: level must rise and the cone must shrink
  s.wind.next = 0.001;
  let maxWind = 0;
  for (let i = 0; i < 240; i += 1) { g.step({ ...base, aimX: s.player.x, aimY: s.player.y - 100 }); maxWind = Math.max(maxWind, s.wind.level); }
  // seal blocked with only one altar candle lit
  s.house.candles.forEach((c) => { c.lit = true; });
  s.house.candles[0].lit = false;
  s.house.candles[1].lit = false;
  s.player.talismans = 3;
  s.player.x = s.house.altar.x; s.player.y = s.house.altar.y + 30;
  g.step({ ...base, aimX: s.house.altar.x, aimY: s.house.altar.y - 100, interact: true });
  const blocked = !s.sealed;
  // relight one altar candle for oil, then the seal goes through
  const oilBefore = s.player.oil;
  const dead = s.house.candles[0];
  s.player.x = dead.x; s.player.y = dead.y + 20;
  g.step({ ...base, aimX: dead.x, aimY: dead.y - 100, interact: true });
  const relit = dead.lit && s.player.oil < oilBefore;
  s.player.x = s.house.altar.x; s.player.y = s.house.altar.y + 30;
  g.step({ ...base, aimX: s.house.altar.x, aimY: s.house.altar.y - 100, interact: true });
  const sealedNow = s.sealed;
  // the effigy snuffs a candle it passes in darkness
  g.step({ ...base, restart: true });
  const candle = s.house.candles[4];
  candle.lit = true;
  s.entity.x = candle.x + 40; s.entity.y = candle.y; s.entity.state = 'hidden'; s.entity.snuffCd = 0;
  s.player.x = 1500; s.player.y = 1100;
  for (let i = 0; i < 10; i += 1) g.step({ ...base, aimX: 1500, aimY: 1200 });
  const snuffed = !candle.lit;
  return { maxWind, blocked, relit, sealedNow, snuffed };
});
ok(candleFlow.maxWind > 0.7, `yin-wind gust rises (peak level ${candleFlow.maxWind.toFixed(2)})`);
ok(candleFlow.blocked, 'seal is blocked below two lit altar candles');
ok(candleFlow.relit, 'E relights a candle for oil');
ok(candleFlow.sealedNow, 'seal succeeds once two altar candles burn');
ok(candleFlow.snuffed, 'the effigy snuffs a candle it passes in darkness');

// --- fuzz ---
const fuzz = await ev(() => {
  const g = window.__game;
  const s = g.state;
  g.step({ up: false, down: false, left: false, right: false, slow: false, aimX: 0, aimY: 0, start: false, interact: false, restart: true });
  let bad = 0;
  for (let i = 0; i < 900; i += 1) {
    const a = Math.random() * Math.PI * 2;
    g.step({
      up: Math.random() < 0.3, down: Math.random() < 0.3, left: Math.random() < 0.3, right: Math.random() < 0.3,
      slow: Math.random() < 0.2, aimX: s.player.x + Math.cos(a) * 300, aimY: s.player.y + Math.sin(a) * 300,
      start: false, interact: Math.random() < 0.05, restart: s.screen !== 'play',
    });
    if (!(s.player.sanity >= 0 && s.player.sanity <= 100)) bad += 1;
    if (!(s.player.oil >= 0 && s.player.oil <= 100)) bad += 1;
    if (!Number.isFinite(s.player.x + s.player.y + s.entity.x + s.entity.y)) bad += 1;
  }
  return bad;
});
ok(fuzz === 0, `900-step fuzz keeps every invariant (violations=${fuzz})`);

// --- network + errors ---
const external = requests.filter((u) => !u.startsWith(`http://localhost:${PORT}`) && !u.startsWith('data:'));
ok(external.length === 0, `zero external network requests (${requests.length} local)`);
ok(errors.length === 0, `zero console/page errors${errors.length ? ': ' + errors[0] : ''}`);

// --- screenshots ---
const shots = [
  ['1-cover.jpg', 'cover'],
  ['2-explore.jpg', 'explore'],
  ['3-seal.jpg', 'seal'],
  ['4-death.jpg', 'death'],
];
for (const [file, name] of shots) {
  await page.goto(`http://localhost:${PORT}/?shot=${name}&seed=7`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, { timeout: 8000 });
  await sleep(150);
  await page.screenshot({ path: `screenshots/${file}`, type: 'jpeg', quality: 82 });
  const size = statSync(`screenshots/${file}`).size;
  ok(size <= 262144, `${file} captured (${size} bytes <= 262144)`);
}

await browser.close();
server.kill();
console.log(failures === 0 ? 'ALL PASS' : `${failures} FAILURES`);
process.exitCode = failures === 0 ? 0 : 1;
