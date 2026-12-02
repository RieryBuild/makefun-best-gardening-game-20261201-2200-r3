// CROSSBLOOM — render: everything the player sees, on one canvas (1280x720).
// One clear job: draw the glasshouse, the beds, the gardener, and the tidy
// panels — with the beds as the hero. No rules here; the world owns those.

import { BOTTOMBAR, GRID, PANEL, SEASONS, TOPBAR, VIEW, dayInSeason, seasonOf } from './config.js';
import { CROPS, HYBRIDS, growthStage, hybridOf, isHybrid, plantDef } from './plants.js';
import { drawGardener, drawPlant } from './draw.js';
import { drawEffects } from './effects.js';
import { isReady, season, stageOf } from './world.js';
import { weatherColor, weatherName } from './weather.js';

// ---- layout helpers (shared with main.js hit-testing) ----------------------

export function bedRect(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.bedW + GRID.gapX),
    y: GRID.y + row * (GRID.bedH + GRID.gapY),
    w: GRID.bedW,
    h: GRID.bedH,
  };
}

export function bedAtPoint(x, y) {
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
    const r = bedRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

// ---- right-panel layout (flows from the top) ---------------------------------
// The seed grid grows with the hybrids the player actually owns, so every
// section below it (harvest, buttons, collector, catalogue strip) is laid out
// from a single function — never a fixed y — or the sections collide.

// Seeds shown: all 8 base crops + the hybrids the player holds seeds of.
// (Discovered-but-unowned hybrids live in the Catalogue, not here.)
export function seedList(world) {
  const out = [];
  for (const id of Object.keys(CROPS)) out.push({ id, base: true });
  for (const id of Object.keys(HYBRIDS)) {
    if ((world.seeds[id] ?? 0) > 0) out.push({ id, base: false });
  }
  return out;
}

export function rightPanelLayout(world) {
  const seeds = seedList(world);
  const harvestIds = Object.keys(world.harvest).filter((id) => world.harvest[id] > 0);
  const seedRows = Math.max(1, Math.ceil(seeds.length / 4));
  const harvestRows = Math.max(1, Math.ceil(harvestIds.length / 4));
  const seedGridY = 118;
  const seedEnd = seedGridY + seedRows * 64 - 6; // cell h 58, gap 6
  const harvestHeadingY = seedEnd + 14;
  const harvestGridY = harvestHeadingY + 8;
  const harvestEnd = harvestGridY + harvestRows * 42 - 6; // cell h 36, gap 6
  const buttonsY = harvestEnd + 12;
  const collectorHeadingY = buttonsY + 34 + 22;
  const collectorY = collectorHeadingY + 8;
  const catalogueHeadingY = collectorY + 52 + 16;
  const catalogueY = catalogueHeadingY + 8;
  return {
    seeds, harvestIds, seedRows, harvestRows,
    seedGridY, harvestHeadingY, harvestGridY, buttonsY,
    collectorHeadingY, collectorY, catalogueHeadingY, catalogueY,
  };
}

// Seed cells: a grid inside the right panel. 4 columns, rows as needed.
export const SEED_CELL = { w: 100, h: 58, gap: 8 };
export function seedCellRect(slot, world) {
  const col = slot % 4;
  const row = Math.floor(slot / 4);
  const y0 = world ? rightPanelLayout(world).seedGridY : 118;
  return {
    x: PANEL.x + 12 + col * (SEED_CELL.w + SEED_CELL.gap),
    y: y0 + row * 64,
    w: SEED_CELL.w,
    h: SEED_CELL.h,
  };
}

// Harvest cells: a grid below the seeds.
export const HARVEST_CELL = { w: 100, h: 36, gap: 8 };
export function harvestCellRect(slot, world) {
  const col = slot % 4;
  const row = Math.floor(slot / 4);
  const y0 = world ? rightPanelLayout(world).harvestGridY : 318;
  return {
    x: PANEL.x + 12 + col * (HARVEST_CELL.w + HARVEST_CELL.gap),
    y: y0 + row * 42,
    w: HARVEST_CELL.w,
    h: HARVEST_CELL.h,
  };
}

export function buttonRects(world) {
  const y = world ? rightPanelLayout(world).buttonsY : 416;
  return {
    sellAll: { x: PANEL.x + 12, y, w: 130, h: 34 },
    sleep: { x: PANEL.x + 158, y, w: 130, h: 34 },
    catalogue: { x: PANEL.x + 304, y, w: 124, h: 34 },
  };
}

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

// ---- the glasshouse ---------------------------------------------------------

function drawBackground(ctx, world, time) {
  // Evening sky through the glass roof (top strip).
  const sky = ctx.createLinearGradient(0, 0, 0, 110);
  sky.addColorStop(0, '#2b4a6b');
  sky.addColorStop(1, '#7fb3d9');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, 96);
  // Glass panes.
  ctx.strokeStyle = 'rgba(243, 234, 210, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 8; i += 1) {
    const x = (i / 8) * VIEW.width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 40, 96);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 48);
  ctx.lineTo(VIEW.width, 48);
  ctx.stroke();
  // Warm lamp glow (two lamps).
  for (const lx of [300, 980]) {
    const glow = ctx.createRadialGradient(lx, 60, 4, lx, 60, 150);
    glow.addColorStop(0, 'rgba(255, 210, 63, 0.5)');
    glow.addColorStop(1, 'rgba(255, 210, 63, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 150, 0, 300, 220);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(lx, 56, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b98a2f';
    ctx.fillRect(lx - 2, 20, 4, 30);
  }
  // Floor: wooden planks.
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(0, 96, VIEW.width, VIEW.height - 96);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (let y = 120; y < VIEW.height; y += 46) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
    ctx.stroke();
  }
  // Hanging planters along the top of the garden wall.
  for (const px of [120, 300, 480, 660]) {
    ctx.strokeStyle = '#8a6a45';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, 96);
    ctx.lineTo(px, 116);
    ctx.stroke();
    ctx.fillStyle = '#a8673a';
    ctx.beginPath();
    ctx.moveTo(px - 26, 116);
    ctx.lineTo(px + 26, 116);
    ctx.lineTo(px + 18, 138);
    ctx.lineTo(px - 18, 138);
    ctx.closePath();
    ctx.fill();
    drawPlant(ctx, { shape: 'leaf', color: '#2f6b2a', accent: '#7fb069', leaf: '#2f6b2a' }, 2, px, 138, 30);
  }
}

// ---- beds -------------------------------------------------------------------

function drawBeds(ctx, world, game) {
  for (let i = 0; i < world.beds.length; i += 1) {
    const bed = world.beds[i];
    const r = bedRect(i);
    // Wooden frame.
    ctx.fillStyle = '#8a6a45';
    roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8);
    ctx.fill();
    // Soil: darker when moist, paler when dry.
    ctx.fillStyle = bed.moisture === 0 ? '#7a5a3a' : bed.moisture === 1 ? '#5d4128' : '#3f2c1c';
    roundRect(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    // Soil richness: fertility dots (top-left).
    for (let f = 0; f < 2; f += 1) {
      ctx.fillStyle = f < bed.fertility ? '#8fce7a' : 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(r.x + 12 + f * 12, r.y + 12, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Moisture drops (top-right).
    for (let m = 0; m < 2; m += 1) {
      ctx.fillStyle = m < bed.moisture ? '#7fb3d9' : 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(r.x + r.w - 12 - m * 12, r.y + 12, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (bed.crop) {
      const def = plantDef(bed.crop);
      const stage = stageOf(bed);
      const cx = r.x + r.w / 2;
      const soilY = r.y + r.h - 16;
      drawPlant(ctx, def, stage, cx, soilY, 80);
      // A ready crop gets a READY tag.
      if (stage === 3) {
        ctx.fillStyle = '#ffd23f';
        roundRect(ctx, cx - 26, r.y + r.h - 30, 52, 18, 9);
        ctx.fill();
        text(ctx, 'READY', cx, r.y + r.h - 17, 11, '#3a2b1a', 'center', '800');
      }
      // A ready crop with a ready, compatible neighbour will cross tonight:
      // a persistent gold sparkle, so the player can see the pair at a glance.
      if (stage === 3) {
        const col = i % GRID.cols;
        const row = Math.floor(i / GRID.cols);
        const neighbours = [];
        if (col > 0) neighbours.push(i - 1);
        if (col < GRID.cols - 1) neighbours.push(i + 1);
        if (row > 0) neighbours.push(i - GRID.cols);
        if (row < GRID.rows - 1) neighbours.push(i + GRID.cols);
        const willCross = neighbours.some((n) => {
          const nb = world.beds[n];
          return nb.crop && isReady(nb) && hybridOf(bed.crop, nb.crop);
        });
        if (willCross) {
          const pulse = 0.6 + 0.4 * Math.sin(game.time * 4);
          ctx.globalAlpha = pulse;
          ctx.fillStyle = '#ffd23f';
          ctx.save();
          ctx.translate(cx, r.y + 24);
          ctx.rotate(game.time * 2);
          ctx.fillRect(-9, -2, 18, 4);
          ctx.fillRect(-2, -9, 4, 18);
          ctx.restore();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#ffd23f';
          ctx.lineWidth = 3;
          roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
          ctx.stroke();
        }
      }
      // Thirsty / frost cue.
      if (bed.moisture === 0) {
        text(ctx, 'THIRSTY', cx, r.y + 22, 11, '#ffd23f', 'center', '800');
      }
    } else {
      // An empty bed shows a faint furrow.
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 3;
      for (let f = 0; f < 3; f += 1) {
        ctx.beginPath();
        ctx.moveTo(r.x + 16, r.y + 34 + f * 28);
        ctx.lineTo(r.x + r.w - 16, r.y + 34 + f * 28);
        ctx.stroke();
      }
    }
    // Cursor highlight.
    if (game.cursor === i) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 4;
      roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 10);
      ctx.stroke();
      // The gardener stands at the cursor bed, watering can in hand.
      drawGardener(ctx, r.x + r.w / 2, r.y + r.h + 6, 1.25, game.facing, game.time);
    }
  }
}

// ---- top bar -----------------------------------------------------------------

function drawTopBar(ctx, world) {
  ctx.fillStyle = '#1e3d2b';
  ctx.fillRect(0, 0, VIEW.width, TOPBAR.height);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, TOPBAR.height - 3, VIEW.width, 3);
  text(ctx, 'CROSSBLOOM', 24, 30, 26, '#f3ead2', 'left', '800');
  text(ctx, 'a glasshouse of impossible plants', 24, 52, 12, '#bcd8a0', 'left', '500');
  // Season calendar: 4 seasons, 7 day-dots each, current day marked.
  const calX = 470;
  const calY = 14;
  const seasonW = 86;
  for (let s = 0; s < 4; s += 1) {
    const x = calX + s * (seasonW + 8);
    const current = seasonOf(world.day) === s;
    ctx.fillStyle = current ? SEASONS[s].color : '#2c4a38';
    roundRect(ctx, x, calY, seasonW, 44, 8);
    ctx.fill();
    text(ctx, SEASONS[s].name, x + seasonW / 2, calY + 16, 12, current ? '#1e3d2b' : '#bcd8a0', 'center', '700');
    for (let d = 0; d < 7; d += 1) {
      const dayNum = s * 7 + d + 1;
      const dx = x + 10 + d * 10;
      const dy = calY + 32;
      ctx.fillStyle = dayNum < world.day ? '#f3ead2' : dayNum === world.day ? '#ffd23f' : 'rgba(243,234,210,0.35)';
      ctx.beginPath();
      ctx.arc(dx, dy, dayNum === world.day ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  text(ctx, `Day ${world.day} / 28`, calX + 4 * (seasonW + 8) + 6, 42, 16, '#f3ead2', 'left', '700');
  // Coins, energy, weather (right).
  const rx = 980;
  text(ctx, `${world.coins}c`, rx, 32, 22, '#ffd23f', 'left', '800');
  text(ctx, `Year ${world.earned} / 800c`, rx, 54, 13, '#bcd8a0', 'left', '600');
  // Energy bar.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  roundRect(ctx, 1130, 16, 110, 14, 7);
  ctx.fill();
  ctx.fillStyle = world.energy > 30 ? '#8fce7a' : '#e07b39';
  roundRect(ctx, 1130, 16, 110 * (world.energy / 100), 14, 7);
  ctx.fill();
  text(ctx, `Energy ${world.energy}`, 1130, 50, 12, '#f3ead2', 'left', '600');
  // Weather.
  ctx.fillStyle = weatherColor(world.weather);
  ctx.beginPath();
  ctx.arc(1080, 30, 10, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, weatherName(world.weather), 1096, 34, 13, '#f3ead2', 'left', '600');
}

// ---- right panel ---------------------------------------------------------------

function drawRightPanel(ctx, world, game) {
  const x = PANEL.x;
  const L = rightPanelLayout(world);
  ctx.fillStyle = '#22452f';
  roundRect(ctx, x, PANEL.y, PANEL.width, 556, 12);
  ctx.fill();
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 2;
  roundRect(ctx, x, PANEL.y, PANEL.width, 556, 12);
  ctx.stroke();
  // SEEDS.
  text(ctx, 'SEEDS — click to plant · + to buy', x + 12, 110, 13, '#f3ead2', 'left', '700');
  const seeds = L.seeds;
  seeds.forEach((entry, slot) => {
    const r = seedCellRect(slot, world);
    const def = plantDef(entry.id);
    const owned = world.seeds[entry.id] ?? 0;
    const selected = game.selectedSeed === entry.id;
    ctx.fillStyle = selected ? '#ffd23f' : '#2c4a38';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#1e3d2b';
      ctx.lineWidth = 2;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
    drawPlant(ctx, def, 3, r.x + 22, r.y + r.h - 8, 32);
    const name = def.name.length > 14 ? `${def.name.slice(0, 13)}…` : def.name;
    text(ctx, name, r.x + 44, r.y + 20, 11, selected ? '#1e3d2b' : '#f3ead2', 'left', '700');
    text(ctx, `x${owned}`, r.x + 44, r.y + 36, 11, selected ? '#1e3d2b' : '#bcd8a0', 'left', '600');
    if (entry.base) {
      text(ctx, `+ ${def.cost}c`, r.x + 44, r.y + 51, 11, '#ffd23f', 'left', '700');
    } else {
      text(ctx, 'bred', r.x + 44, r.y + 51, 11, '#e75480', 'left', '700');
    }
  });
  // HARVEST.
  const harvestIds = L.harvestIds;
  text(ctx, `HARVEST — click a stack to sell · ${harvestIds.length === 0 ? 'nothing yet' : ''}`, x + 12, L.harvestHeadingY, 13, '#f3ead2', 'left', '700');
  harvestIds.forEach((id, slot) => {
    const r = harvestCellRect(slot, world);
    const def = plantDef(id);
    ctx.fillStyle = '#2c4a38';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    drawPlant(ctx, def, 3, r.x + 16, r.y + r.h - 5, 26);
    const name = def.name.length > 13 ? `${def.name.slice(0, 12)}…` : def.name;
    text(ctx, name, r.x + 32, r.y + 15, 11, '#f3ead2', 'left', '700');
    text(ctx, `x${world.harvest[id]} · ${world.prices[id]}c`, r.x + 32, r.y + 30, 10, '#ffd23f', 'left', '600');
  });
  // Buttons: sell all, sleep, catalogue.
  const buttons = buttonRects(world);
  for (const [key, r] of Object.entries(buttons)) {
    ctx.fillStyle = key === 'sleep' ? '#ffd23f' : '#3f6d4e';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    const label = key === 'sellAll' ? 'Sell all' : key === 'sleep' ? 'Sleep (N)' : 'Catalogue (C)';
    text(ctx, label, r.x + r.w / 2, r.y + 22, 13, key === 'sleep' ? '#1e3d2b' : '#f3ead2', 'center', '700');
  }
  // MARKET: the Collector's standing order.
  const order = world.order;
  const orderDef = plantDef(order.crop);
  text(ctx, 'COLLECTOR — standing order', x + 12, L.collectorHeadingY, 13, '#f3ead2', 'left', '700');
  ctx.fillStyle = order.done ? '#2c4a38' : '#3f2a1a';
  roundRect(ctx, x + 12, L.collectorY, PANEL.width - 24, 52, 8);
  ctx.fill();
  drawPlant(ctx, orderDef, 3, x + 38, L.collectorY + 44, 34);
  text(ctx, order.done ? `Done! +${order.bonus}c earned` : `Sell ${order.qty} ${orderDef.name} today: +${order.bonus}c`, x + 62, L.collectorY + 26, 13, order.done ? '#8fce7a' : '#ffd23f', 'left', '700');
  text(ctx, order.done ? 'A new order comes tomorrow.' : `Market price ${world.prices[order.crop]}c each · prices drift nightly`, x + 62, L.collectorY + 44, 11, '#bcd8a0', 'left', '500');
  // CATALOGUE strip: 12 hybrid slots.
  text(ctx, `SEED CATALOGUE — ${world.discovered} / 12 discovered`, x + 12, L.catalogueHeadingY, 13, '#f3ead2', 'left', '700');
  Object.keys(HYBRIDS).forEach((id, slot) => {
    const sx = x + 12 + slot * 36;
    const sy = L.catalogueY;
    const found = world.catalogue[id];
    ctx.fillStyle = found ? '#3f6d4e' : 'rgba(0,0,0,0.4)';
    roundRect(ctx, sx, sy, 32, 32, 6);
    ctx.fill();
    if (found) {
      drawPlant(ctx, HYBRIDS[id], 3, sx + 16, sy + 28, 24);
    } else {
      text(ctx, '?', sx + 16, sy + 22, 16, '#bcd8a0', 'center', '800');
    }
  });
}

// ---- bottom bar ----------------------------------------------------------------

function drawBottomBar(ctx, world) {
  ctx.fillStyle = '#1e3d2b';
  ctx.fillRect(0, BOTTOMBAR.y, VIEW.width, BOTTOMBAR.height);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, BOTTOMBAR.y, VIEW.width, 3);
  const notes = world.log.slice(-2);
  notes.forEach((line, i) => {
    text(ctx, line, 24, BOTTOMBAR.y + 24 + i * 20, 13, i === notes.length - 1 ? '#f3ead2' : '#bcd8a0', 'left', '500');
  });
  text(ctx, 'WASD move · Space plant / water / harvest · 1-8 seeds · N sleep · C catalogue · P pause', 24, BOTTOMBAR.y + 60, 11, '#8fae8a', 'left', '500');
  const goal = [150, 350, 550, 800][seasonOf(world.day)];
  text(ctx, `Season goal ${world.earned} / ${goal}c`, VIEW.width - 24, BOTTOMBAR.y + 24, 13, '#ffd23f', 'right', '700');
}

// ---- screens ---------------------------------------------------------------------

function drawTitle(ctx, world, game) {
  drawBackground(ctx, world, game.time);
  drawBeds(ctx, world, game);
  ctx.fillStyle = 'rgba(20, 40, 28, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'CROSSBLOOM', VIEW.width / 2, 210, 72, '#ffd23f', 'center', '800');
  text(ctx, 'a glasshouse of impossible plants', VIEW.width / 2, 252, 22, '#f3ead2', 'center', '500');
  text(ctx, 'Plant neighbours side by side. When two ready crops cross,', VIEW.width / 2, 320, 17, '#bcd8a0', 'center', '500');
  text(ctx, 'a brand-new hybrid seed is born. Breed all 12. Earn 800c in 28 days.', VIEW.width / 2, 346, 17, '#bcd8a0', 'center', '500');
  const pulse = 0.7 + 0.3 * Math.sin(game.time * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'Press SPACE to start', VIEW.width / 2, 420, 26, '#f3ead2', 'center', '800');
  ctx.globalAlpha = 1;
  text(ctx, 'WASD / arrows move · Space acts · 1-8 pick a seed · N sleep · C catalogue', VIEW.width / 2, 470, 14, '#8fae8a', 'center', '500');
  text(ctx, 'In-season crops yield double. Water keeps crops growing. Fallow beds rest.', VIEW.width / 2, 496, 14, '#8fae8a', 'center', '500');
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(20, 40, 28, 0.7)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'PAUSED', VIEW.width / 2, 350, 48, '#f3ead2', 'center', '800');
  text(ctx, 'Press P to keep gardening', VIEW.width / 2, 396, 18, '#bcd8a0', 'center', '500');
}

function drawYearEnd(ctx, world) {
  ctx.fillStyle = 'rgba(20, 40, 28, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'THE YEAR ENDS', VIEW.width / 2, 200, 44, '#ffd23f', 'center', '800');
  text(ctx, `Grade ${world.grade}`, VIEW.width / 2, 300, 72, '#f3ead2', 'center', '800');
  text(ctx, `${world.earned}c earned of the 800c goal`, VIEW.width / 2, 350, 20, '#bcd8a0', 'center', '600');
  text(ctx, `${world.discovered} of 12 hybrids discovered · ${world.stats.planted} planted · ${world.stats.harvested} harvested · ${world.stats.crosses} crosses`, VIEW.width / 2, 386, 16, '#bcd8a0', 'center', '500');
  text(ctx, 'Press SPACE to plant a new year', VIEW.width / 2, 450, 22, '#f3ead2', 'center', '700');
}

function drawCatalogueOverlay(ctx, world) {
  // A right-side panel (2 columns x 6 rows) so the left of the garden —
  // where a crossing pair stands — stays visible behind it.
  ctx.fillStyle = 'rgba(20, 40, 28, 0.85)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const px = 450;
  const py = 30;
  const pw = 770;
  const ph = 660;
  ctx.fillStyle = '#0a2e22';
  roundRect(ctx, px, py, pw, ph, 14);
  ctx.fill();
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 2;
  roundRect(ctx, px, py, pw, ph, 14);
  ctx.stroke();
  text(ctx, 'SEED CATALOGUE', px + pw / 2, py + 40, 30, '#ffd23f', 'center', '800');
  text(ctx, `${world.discovered} of 12 hybrids discovered — plant the two parents side by side, both ready at sleep`, px + pw / 2, py + 66, 13, '#bcd8a0', 'center', '500');
  const ids = Object.keys(HYBRIDS);
  ids.forEach((id, slot) => {
    const col = slot % 2;
    const row = Math.floor(slot / 2);
    const x = px + 24 + col * 360;
    const y = py + 80 + row * 98;
    const found = world.catalogue[id];
    const def = HYBRIDS[id];
    ctx.fillStyle = found ? '#22452f' : 'rgba(0,0,0,0.45)';
    roundRect(ctx, x, y, 344, 88, 10);
    ctx.fill();
    if (found) {
      drawPlant(ctx, def, 3, x + 36, y + 62, 44);
      text(ctx, def.name, x + 68, y + 26, 14, '#f3ead2', 'left', '700');
      text(ctx, `${def.parents.map((p) => CROPS[p].name).join(' x ')}`, x + 68, y + 44, 11, '#bcd8a0', 'left', '500');
      text(ctx, `${def.days}d · sells ${def.sell}c`, x + 68, y + 62, 11, '#ffd23f', 'left', '600');
      text(ctx, `Seeds held: ${world.seeds[id] ?? 0}`, x + 68, y + 80, 11, '#bcd8a0', 'left', '500');
    } else {
      text(ctx, '?', x + 36, y + 56, 30, '#8fae8a', 'center', '800');
      text(ctx, 'Undiscovered', x + 68, y + 26, 14, '#8fae8a', 'left', '700');
      text(ctx, `${def.parents.map((p) => CROPS[p].name).join(' x ')}`, x + 68, y + 44, 11, '#8fae8a', 'left', '500');
      text(ctx, 'Cross its parents to find it', x + 68, y + 62, 11, '#8fae8a', 'left', '500');
    }
  });
  text(ctx, 'Press C or click anywhere to close', px + pw / 2, py + ph + 18, 15, '#bcd8a0', 'center', '500');
}

// ---- main render -------------------------------------------------------------------

export function render(ctx, game) {
  const { world } = game;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (game.screen === 'title') {
    drawTitle(ctx, world, game);
    return;
  }
  drawBackground(ctx, world, game.time);
  drawBeds(ctx, world, game);
  drawTopBar(ctx, world);
  drawRightPanel(ctx, world, game);
  drawBottomBar(ctx, world);
  drawEffects(ctx, game.effects);
  if (game.screen === 'pause') drawPause(ctx);
  if (world.over && game.screen === 'play') drawYearEnd(ctx, world);
  if (game.catalogueOpen) drawCatalogueOverlay(ctx, world);
}

// Hit-test a click: returns {kind, ...} for the main loop.
export function hitTest(x, y, world, game) {
  if (game.catalogueOpen) return { kind: 'catalogue-close' };
  const bed = bedAtPoint(x, y);
  if (bed >= 0) return { kind: 'bed', index: bed };
  // Seed cells (only those shown).
  const seeds = seedList(world);
  for (let slot = 0; slot < seeds.length; slot += 1) {
    const r = seedCellRect(slot, world);
    if (inRect(x, y, r)) {
      // The "+" corner buys a base seed; the rest of the cell selects it.
      const buyZone = { x: r.x + r.w - 34, y: r.y, w: 34, h: 24 };
      if (seeds[slot].base && inRect(x, y, buyZone)) return { kind: 'buy', id: seeds[slot].id };
      return { kind: 'seed', id: seeds[slot].id };
    }
  }
  // Harvest cells: click sells that stack.
  const harvestIds = Object.keys(world.harvest).filter((id) => world.harvest[id] > 0);
  for (let slot = 0; slot < harvestIds.length; slot += 1) {
    const r = harvestCellRect(slot, world);
    if (inRect(x, y, r)) return { kind: 'sell', id: harvestIds[slot] };
  }
  for (const [key, r] of Object.entries(buttonRects(world))) {
    if (inRect(x, y, r)) return { kind: key };
  }
  return { kind: 'none' };
}
