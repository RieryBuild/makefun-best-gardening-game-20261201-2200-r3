// CROSSBLOOM — weather: one roll per day, and what it does overnight.
// One clear job: the sky. Sun is neutral, rain waters free, heatwave dries,
// frost stalls tender crops (hardy roots and leaves keep growing).

import { WEATHER } from './config.js';
import { pickWeighted } from './random.js';

/** Roll tomorrow's weather from the rng. */
export function rollWeather(rng) {
  const items = Object.entries(WEATHER).map(([key, def]) => ({ key, weight: def.weight }));
  return pickWeighted(rng, items);
}

/**
 * Overnight weather effects on one bed. Returns a short note (or null).
 * Rain waters (+1 moisture, capped). Heatwave dries (-1 moisture).
 * Frost stalls a tender crop for the night (handled by world.growBed).
 */
export function weatherBedNote(weather, bed) {
  if (weather === 'rain' && bed.crop) {
    bed.moisture = Math.min(2, bed.moisture + 1);
    return null;
  }
  if (weather === 'heat' && bed.crop) {
    bed.moisture = Math.max(0, bed.moisture - 1);
    return null;
  }
  return null;
}

export function weatherName(key) {
  return WEATHER[key]?.name ?? key;
}

export function weatherColor(key) {
  return WEATHER[key]?.color ?? '#f2c14e';
}
