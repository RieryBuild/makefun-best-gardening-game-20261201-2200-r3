// CROSSBLOOM — main: boot, the game loop, and the screen state machine.
// One clear job: glue. It owns the canvas, the clock, and the input routing;
// the world owns the rules, render owns the drawing, shots owns the scenes.

import { GRID, VIEW } from './config.js';
import { CROP_IDS, plantDef } from './plants.js';
import { createAudio } from './audio.js';
import { burstCoin, burstCross, burstHarvest, burstWater, createEffects, stepEffects } from './effects.js';
import { createInput } from './input.js';
import { hitTest, render } from './render.js';
import { stageShot } from './shots.js';
import { buySeed, sellHarvest } from './market.js';
import { canHarvest, canWater, harvest, newWorld, plant, resetWorld, sleep, water } from './world.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shotName = params.get('shot');
const shotMode = shotName !== null;

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const game = {
  world: newWorld(seed),
  screen: 'title',
  cursor: 5,
  facing: 1,
  selectedSeed: null,
  catalogueOpen: false,
  time: shotMode ? 1.0 : 0,
  effects: createEffects(),
  audio: createAudio(),
  moveCooldown: 0,
};
const input = createInput(canvas);

// Expose a debug handle for the play-test (and a readiness flag for shots).
window.__game = game;
window.__ready = false;

if (shotMode) {
  const staged = stageShot(shotName, game.world, game);
  game.screen = staged.screen;
  game.cursor = staged.cursor;
  // Pick a sensible seed to show selected (the first plantable one).
  const first = Object.keys(game.world.seeds).find((id) => game.world.seeds[id] > 0);
  game.selectedSeed = first ?? null;
}

// ---- actions ---------------------------------------------------------------

function bedCentre(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.bedW + GRID.gapX) + GRID.bedW / 2,
    y: GRID.y + row * (GRID.bedH + GRID.gapY) + GRID.bedH - 10,
  };
}

function contextAction(index) {
  const { world } = game;
  const bed = world.beds[index];
  if (!bed) return;
  if (!bed.crop) {
    if (!game.selectedSeed) {
      // No seed picked yet: select the first one the player holds.
      const first = Object.keys(world.seeds).find((id) => world.seeds[id] > 0);
      if (first) game.selectedSeed = first;
      return;
    }
    if (plant(world, index, game.selectedSeed).ok) {
      const p = bedCentre(index);
      burstWater(game.effects, p.x, p.y - 20);
      game.audio.plant();
    } else {
      game.audio.error();
    }
    return;
  }
  if (bed.crop && world.beds[index].age >= plantDef(bed.crop).days) {
    const result = harvest(world, index);
    if (result.ok) {
      const p = bedCentre(index);
      burstHarvest(game.effects, p.x, p.y - 30, plantDef(result.id).color);
      game.audio.harvest();
    }
    return;
  }
  if (canWater(world, index)) {
    if (water(world, index).ok) {
      const p = bedCentre(index);
      burstWater(game.effects, p.x, p.y - 20);
      game.audio.water();
    }
    return;
  }
  game.audio.error();
}

function doSleep() {
  const { world } = game;
  if (world.over) return;
  const before = world.crosses.length;
  const result = sleep(world);
  if (!result.ok) return;
  game.audio.sleep();
  // Sparkle the beds that crossed last night.
  for (const [a, b] of world.crosses) {
    const pa = bedCentre(a);
    const pb = bedCentre(b);
    burstCross(game.effects, (pa.x + pb.x) / 2, (pa.y + pb.y) / 2 - 30);
  }
  if (world.crosses.length > before) game.audio.cross();
}

function doSellAll() {
  const { world } = game;
  let total = 0;
  for (const id of Object.keys(world.harvest)) {
    if (world.harvest[id] > 0) {
      const result = sellHarvest(world, id, world.harvest[id]);
      total += result.coins;
    }
  }
  if (total > 0) {
    game.audio.coin();
    const p = bedCentre(game.cursor);
    burstCoin(game.effects, p.x, p.y - 40);
  } else {
    game.audio.error();
  }
}

function moveCursor(dx, dy) {
  const col = game.cursor % GRID.cols;
  const row = Math.floor(game.cursor / GRID.cols);
  const nextCol = Math.max(0, Math.min(GRID.cols - 1, col + dx));
  const nextRow = Math.max(0, Math.min(GRID.rows - 1, row + dy));
  game.cursor = nextRow * GRID.cols + nextCol;
  if (dx !== 0) game.facing = dx;
}

// ---- input routing -----------------------------------------------------------

function handleClicks() {
  for (const click of input.clicks) {
    if (game.screen === 'title') {
      game.screen = 'play';
      continue;
    }
    if (game.screen === 'pause') {
      game.screen = 'play';
      continue;
    }
    if (game.world.over) {
      resetWorld(game.world);
      game.screen = 'play';
      game.catalogueOpen = false;
      continue;
    }
    const hit = hitTest(click.x, click.y, game.world, game);
    if (hit.kind === 'catalogue-close') {
      game.catalogueOpen = false;
    } else if (hit.kind === 'bed') {
      game.cursor = hit.index;
      contextAction(hit.index);
    } else if (hit.kind === 'seed') {
      game.selectedSeed = hit.id;
      game.audio.blip(440, 0.05, 'sine', 0.03);
    } else if (hit.kind === 'buy') {
      const result = buySeed(game.world, hit.id);
      if (result.ok) game.audio.coin();
      else game.audio.error();
    } else if (hit.kind === 'sell') {
      const result = sellHarvest(game.world, hit.id, game.world.harvest[hit.id]);
      if (result.coins > 0) game.audio.coin();
    } else if (hit.kind === 'sellAll') {
      doSellAll();
    } else if (hit.kind === 'sleep') {
      doSleep();
    } else if (hit.kind === 'catalogue') {
      game.catalogueOpen = !game.catalogueOpen;
    }
  }
}

function handleKeys() {
  if (input.wasPressed('m')) {
    game.audio.muted = !game.audio.muted;
  }
  if (game.screen === 'title') {
    if (input.wasPressed('space') || input.wasPressed('enter')) game.screen = 'play';
    return;
  }
  if (game.screen === 'pause') {
    if (input.wasPressed('p') || input.wasPressed('space')) game.screen = 'play';
    return;
  }
  if (game.world.over) {
    if (input.wasPressed('space') || input.wasPressed('enter')) {
      resetWorld(game.world);
      game.screen = 'play';
      game.catalogueOpen = false;
    }
    return;
  }
  if (input.wasPressed('p')) {
    game.screen = 'pause';
    return;
  }
  if (input.wasPressed('c')) {
    game.catalogueOpen = !game.catalogueOpen;
    return;
  }
  if (game.catalogueOpen) {
    if (input.wasPressed('space') || input.wasPressed('escape')) game.catalogueOpen = false;
    return;
  }
  if (input.wasPressed('n')) {
    doSleep();
    return;
  }
  // Number keys 1-8 select a base seed.
  for (let i = 0; i < CROP_IDS.length; i += 1) {
    if (input.wasPressed(String(i + 1))) {
      game.selectedSeed = CROP_IDS[i];
      return;
    }
  }
  if (input.wasPressed('space') || input.wasPressed('enter')) {
    contextAction(game.cursor);
  }
}

function handleMove(dt) {
  game.moveCooldown -= dt;
  if (game.moveCooldown > 0) return;
  let dx = 0;
  let dy = 0;
  if (input.isDown('arrowleft') || input.isDown('a')) dx = -1;
  else if (input.isDown('arrowright') || input.isDown('d')) dx = 1;
  else if (input.isDown('arrowup') || input.isDown('w')) dy = -1;
  else if (input.isDown('arrowdown') || input.isDown('s')) dy = 1;
  if (dx !== 0 || dy !== 0) {
    moveCursor(dx, dy);
    game.moveCooldown = 0.16;
  }
  // Mouse hover moves the cursor bed too.
  if (input.mouse.inside && game.screen === 'play' && !game.catalogueOpen) {
    const gx = input.mouse.x;
    const gy = input.mouse.y;
    for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
      const col = i % GRID.cols;
      const row = Math.floor(i / GRID.cols);
      const x = GRID.x + col * (GRID.bedW + GRID.gapX);
      const y = GRID.y + row * (GRID.bedH + GRID.gapY);
      if (gx >= x && gx < x + GRID.bedW && gy >= y && gy < y + GRID.bedH) {
        game.cursor = i;
        break;
      }
    }
  }
}

// ---- loop ----------------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode) game.time += dt;
  handleKeys();
  handleMove(dt);
  handleClicks();
  stepEffects(game.effects, dt);
  render(ctx, game);
  window.__ready = true;
  input.endFrame();
  requestAnimationFrame(frame);
}

render(ctx, game);
window.__ready = true;
requestAnimationFrame(frame);
