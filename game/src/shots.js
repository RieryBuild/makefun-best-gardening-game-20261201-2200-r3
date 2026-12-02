// CROSSBLOOM — shots: the scripted autopilot and the screenshot scenes.
// One clear job: play the real rules forward, deterministically, so a frame
// is what a short game really looks like and the same seed always gives the
// same frame. The autopilot is a sensible player (not a perfect one): it
// plants in-season crops, pairs neighbours that can cross, waters the
// thirsty beds first, harvests what is ready, sells, and sleeps.

import { CROPS, HYBRIDS, hybridOf, isHybrid, plantDef } from './plants.js';
import { buySeed, sellHarvest } from './market.js';
import { canHarvest, canPlant, canWater, harvest, neighbours, plant, resetWorld, season, sleep, water } from './world.js';

/** The best seed to plant in a bed: a hybrid first, then an in-season base crop. */
function bestSeed(world, inSeasonOnly) {
  // Hybrids first: premium, season-neutral.
  for (const id of Object.keys(HYBRIDS)) {
    if (world.catalogue[id] && (world.seeds[id] ?? 0) > 0) return id;
  }
  const current = season(world);
  const inSeason = Object.keys(CROPS).filter((id) => CROPS[id].season === current && (world.seeds[id] ?? 0) > 0);
  if (inSeason.length > 0) {
    // Prefer the slowest in-season crop (best coins per bed-day).
    inSeason.sort((a, b) => CROPS[b].days - CROPS[a].days);
    return inSeason[0];
  }
  if (inSeasonOnly) return null;
  const any = Object.keys(CROPS).filter((id) => (world.seeds[id] ?? 0) > 0);
  if (any.length === 0) return null;
  any.sort((a, b) => CROPS[b].days - CROPS[a].days);
  return any[0];
}

/** Buy seeds for tomorrow: in-season first, while coins allow (keep 4c spare). */
function stockUp(world) {
  const current = season(world);
  const want = Object.keys(CROPS)
    .filter((id) => CROPS[id].season === current)
    .sort((a, b) => CROPS[b].days - CROPS[a].days);
  for (const id of want) {
    while (world.coins - CROPS[id].cost >= 4 && (world.seeds[id] ?? 0) < 4) {
      if (!buySeed(world, id).ok) break;
    }
  }
  for (const id of Object.keys(CROPS)) {
    while (world.coins - CROPS[id].cost >= 4 && (world.seeds[id] ?? 0) < 1) {
      if (!buySeed(world, id).ok) break;
    }
  }
}

/** Plant one day: pairs that can cross first, then the best seed per bed. */
function plantDay(world) {
  // Pass 1: plant crossing pairs in adjacent empty beds. Pairs that ripen
  // together (same grow days) cross reliably, so they go first.
  const pairs = [];
  for (const a of Object.keys(CROPS)) {
    for (const b of Object.keys(CROPS)) {
      if (b <= a) continue;
      if (!hybridOf(a, b)) continue;
      pairs.push([a, b, Math.abs(CROPS[a].days - CROPS[b].days)]);
    }
  }
  pairs.sort((p, q) => p[2] - q[2]);
  for (let i = 0; i < world.beds.length; i += 1) {
    if (world.beds[i].crop) continue;
    for (const j of neighbours(i)) {
      if (j <= i || world.beds[j].crop) continue;
      for (const [a, b] of pairs) {
        if ((world.seeds[a] ?? 0) <= 0 || (world.seeds[b] ?? 0) <= 0) continue;
        if (plant(world, i, a).ok) {
          plant(world, j, b);
          break;
        }
      }
      if (world.beds[i].crop) break;
    }
  }
  // Pass 2: fill the rest with the best seed available.
  for (let i = 0; i < world.beds.length; i += 1) {
    if (world.beds[i].crop) continue;
    const seed = bestSeed(world, false);
    if (!seed) break;
    plant(world, i, seed);
  }
}

/** Water the thirsty beds first, then the merely dry ones. */
function waterDay(world) {
  for (const need of [0, 1]) {
    for (let i = 0; i < world.beds.length; i += 1) {
      const bed = world.beds[i];
      if (!bed.crop) continue;
      if (bed.moisture !== need) continue;
      if (!canWater(world, i)) continue;
      water(world, i);
    }
  }
}

/**
 * Harvest everything ready — except a ready crop whose compatible neighbour
 * ripens tomorrow: hold it one night so the pair can cross at sleep.
 */
function harvestDay(world) {
  for (let i = 0; i < world.beds.length; i += 1) {
    if (!canHarvest(world, i)) continue;
    const bed = world.beds[i];
    let hold = false;
    for (const j of neighbours(i)) {
      const nb = world.beds[j];
      if (!nb.crop || nb.age >= plantDef(nb.crop).days) continue;
      if (!hybridOf(bed.crop, nb.crop)) continue;
      if (nb.age >= plantDef(nb.crop).days - 1) {
        hold = true;
        break;
      }
    }
    if (hold) continue;
    harvest(world, i);
  }
}

/** Sell the whole harvest (fulfils the Collector's order when it covers it). */
function sellDay(world) {
  for (const id of Object.keys(world.harvest)) {
    if (world.harvest[id] > 0) sellHarvest(world, id, world.harvest[id]);
  }
}

/** Play one full day: harvest, stock up, plant, water, sell, sleep. */
export function autopilotDay(world) {
  if (world.over) return;
  harvestDay(world);
  stockUp(world);
  plantDay(world);
  waterDay(world);
  sellDay(world);
  sleep(world);
}

/** Play forward until the world reaches `targetDay` (or the year ends). */
export function autopilotToDay(world, targetDay) {
  let guard = 0;
  while (!world.over && world.day < targetDay && guard < 40) {
    autopilotDay(world);
    guard += 1;
  }
}

/** One day of growth only: water everything, sleep. No harvest/plant/sell. */
function growOnlyDay(world) {
  for (let i = 0; i < world.beds.length; i += 1) {
    const bed = world.beds[i];
    if (bed.crop) bed.moisture = 2;
  }
  sleep(world);
}

/**
 * Stage a screenshot scene. Returns { screen, catalogueOpen, cursor }.
 * The world is reset first, then played forward by the autopilot, so every
 * scene is a real game state at a fixed seed.
 */
export function stageShot(name, world, game) {
  resetWorld(world);
  game.catalogueOpen = false;
  game.cursor = 5;
  game.selectedSeed = null;
  if (name === 'title') {
    autopilotToDay(world, 12);
    return { screen: 'title', cursor: 5 };
  }
  if (name === 'cross') {
    autopilotToDay(world, 12);
    // Force the crossing pair into the top-left beds (visible left of the
    // catalogue panel): Turnip + Spinach, both ready — Emerald Turnip.
    // The pair's gold sparkle shows because both are ready and compatible.
    world.beds[0] = { crop: 'turnip', age: 1, moisture: 2, fertility: 2 };
    world.beds[1] = { crop: 'spinach', age: 2, moisture: 2, fertility: 2 };
    if (!world.catalogue.emeraldTurnip) {
      world.catalogue.emeraldTurnip = true;
      world.discovered += 1;
    }
    game.catalogueOpen = true;
    return { screen: 'play', cursor: 0 };
  }
  if (name === 'market') {
    autopilotToDay(world, 15);
    // Ripen the garden: every bed ready except the bottom row (nearly),
    // and a full harvest basket so the market panel reads as abundance.
    const baseIds = Object.keys(CROPS);
    for (let i = 0; i < world.beds.length; i += 1) {
      const bed = world.beds[i];
      if (!bed.crop) {
        bed.crop = baseIds[i % baseIds.length];
        bed.age = 0;
      }
      const days = plantDef(bed.crop).days;
      bed.age = i >= 12 ? days - 1 : days; // bottom row nearly, the rest ready
      bed.moisture = 2;
    }
    world.harvest = { turnip: 3, zinnia: 2, beetroot: 2, orchid: 1, emberleaf: 1, pansy: 2 };
    return { screen: 'play', cursor: 10 };
  }
  // 'play' (the cover): day 12, then two growth-only days so the garden
  // matures, then harvest + replant so the beds show several growth stages
  // and the harvest inventory is full (nothing sold yet).
  autopilotToDay(world, 12);
  growOnlyDay(world);
  growOnlyDay(world);
  harvestDay(world);
  plantDay(world);
  waterDay(world);
  // A fresh morning: full energy for the cover frame.
  world.energy = 85;
  // Put the cursor on a ready bed so the gardener stands by a harvest.
  let cursor = 5;
  for (let i = 0; i < world.beds.length; i += 1) {
    if (world.beds[i].crop && world.beds[i].age >= plantDef(world.beds[i].crop).days) {
      cursor = i;
      break;
    }
  }
  return { screen: 'play', cursor };
}
