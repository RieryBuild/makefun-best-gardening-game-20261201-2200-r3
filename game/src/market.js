// CROSSBLOOM — market: daily prices, the Collector's standing order, and the
// first-discovery prize. One clear job: what a harvest is worth today.
// Prices are a bounded random walk around each plant's base sell price:
// they drift a little each night, never below 4c and never above twice base.

import { ORDER_BONUS, ORDER_QTY } from './config.js';
import { CROPS, HYBRIDS, plantDef } from './plants.js';

export function basePrice(id) {
  return plantDef(id).sell;
}

/** First prices of the year: every plant at its base sell price. */
export function startingPrices() {
  const prices = {};
  for (const id of [...Object.keys(CROPS), ...Object.keys(HYBRIDS)]) prices[id] = basePrice(id);
  return prices;
}

/** Reprice overnight: each price moves -2..+2, clamped to [4, 2x base]. */
export function reprice(rng, prices) {
  const next = {};
  for (const id of Object.keys(prices)) {
    const base = basePrice(id);
    const drift = Math.floor(rng() * 5) - 2;
    next[id] = Math.max(4, Math.min(base * 2, prices[id] + drift));
  }
  return next;
}

/**
 * The Collector's standing order for a day: one plant, ORDER_QTY of it, for a
 * flat ORDER_BONUS on top of the sale price. The order favours plants the
 * player actually holds (so it is usually fillable), else a base crop.
 */
export function rollOrder(rng, harvest, seeds) {
  const held = Object.keys(harvest).filter((id) => harvest[id] > 0);
  const owned = Object.keys(seeds).filter((id) => seeds[id] > 0);
  const pool = held.length > 0 ? held : owned.length > 0 ? owned : Object.keys(CROPS);
  const crop = pool[Math.floor(rng() * pool.length)];
  return { crop, qty: ORDER_QTY, bonus: ORDER_BONUS, done: false };
}

/**
 * Sell a harvest stack. Returns { coins, bonus, notes } — the order bonus is
 * paid once when the sold amount covers the order's quantity.
 */
export function sellHarvest(state, id, count) {
  const have = state.harvest[id] ?? 0;
  const sell = Math.max(0, Math.min(count, have));
  if (sell === 0) return { coins: 0, bonus: 0, sold: 0 };
  const price = state.prices[id] ?? basePrice(id);
  let coins = sell * price;
  let bonus = 0;
  if (!state.order.done && state.order.crop === id && sell >= state.order.qty) {
    bonus = state.order.bonus;
    state.order.done = true;
    coins += bonus;
  }
  state.harvest[id] = have - sell;
  state.coins += coins;
  state.earned += coins;
  return { coins, bonus, sold: sell };
}

/** Buy one seed of a base crop (hybrids are bred, never bought). */
export function buySeed(state, id) {
  const def = CROPS[id];
  if (!def) return { ok: false, why: 'Hybrids are bred, not bought.' };
  if (state.coins < def.cost) return { ok: false, why: 'Not enough coins.' };
  state.coins -= def.cost;
  state.seeds[id] = (state.seeds[id] ?? 0) + 1;
  return { ok: true };
}
