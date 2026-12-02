// Deterministic RNG (mulberry32). One clear job: every random choice in the
// game comes from here, so a fixed seed always gives the same year.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one item from a weighted list [{key, weight}] using the rng.
export function pickWeighted(rng, items) {
  let total = 0;
  for (const item of items) total += item.weight;
  let roll = rng() * total;
  for (const item of items) {
    roll -= item.weight;
    if (roll <= 0) return item.key;
  }
  return items[items.length - 1].key;
}
