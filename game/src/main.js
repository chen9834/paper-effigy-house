// Bootstrap: canvas, keyboard and mouse input, the fixed-step loop, and shot mode for the
// screenshot pipeline (?shot=cover|explore|seal|escape|death&seed=N renders one staged frame).
import { STEP, VIEW_H, VIEW_W } from './config.js';
import { createGame, stepGame } from './game.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { initAudio } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1);
const state = createGame(seed);

const keys = new Set();
let mouse = { x: VIEW_W / 2, y: VIEW_H / 2 };
let interactQueued = false;
let startQueued = false;
let restartQueued = false;

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

window.addEventListener('keydown', (event) => {
  initAudio();
  keys.add(event.code);
  if (event.code === 'KeyE') interactQueued = true;
  if (event.code === 'KeyR') restartQueued = true;
  if (event.code === 'Enter' || event.code === 'Space') startQueued = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
canvas.addEventListener('mousemove', (event) => {
  mouse = canvasPos(event);
});
canvas.addEventListener('mousedown', (event) => {
  initAudio();
  mouse = canvasPos(event);
  startQueued = true;
});

function camera() {
  const p = state.player;
  return {
    x: Math.max(0, Math.min(state.house.width - VIEW_W, p.x - VIEW_W / 2)),
    y: Math.max(0, Math.min(state.house.height - VIEW_H, p.y - VIEW_H / 2)),
  };
}

function readInput() {
  const cam = camera();
  const input = {
    up: keys.has('KeyW') || keys.has('ArrowUp'),
    down: keys.has('KeyS') || keys.has('ArrowDown'),
    left: keys.has('KeyA') || keys.has('ArrowLeft'),
    right: keys.has('KeyD') || keys.has('ArrowRight'),
    slow: keys.has('ShiftLeft') || keys.has('ShiftRight'),
    aimX: mouse.x + cam.x,
    aimY: mouse.y + cam.y,
    start: startQueued,
    interact: interactQueued,
    restart: restartQueued,
  };
  startQueued = false;
  interactQueued = false;
  restartQueued = false;
  return input;
}

const shot = params.get('shot');
if (shot) {
  stageShot(shot, state, stepGame);
  render(ctx, state);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      stepGame(state, readInput(), STEP);
      acc -= STEP;
    }
    render(ctx, state);
    status.textContent = `${state.roomLabel} 理智 ${Math.ceil(state.player.sanity)} 符紙 ${state.player.talismans}/3`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Playtest handle: the automated route drives the same step function the loop uses.
window.__game = { state, step: (input) => stepGame(state, input, STEP), stageShot: (name) => stageShot(name, state, stepGame) };
