// CROSSBLOOM — plants: the 8 base crops and the 12 hybrids.
// One clear job: what every plant is, how it grows, and which pairs cross.
// A crop's shape + colours are its identity: each one must read at 64px.

// Base crops. family: root | leaf | fruit | bloom. hardy survives frost.
// season: 0 Spring, 1 Summer, 2 Autumn, 3 Winter (in-season = x2 yield, full speed).
// yieldBase is 1; in-season yield is 2. sell is the base market price.
export const CROPS = {
  turnip: { name: 'Turnip', family: 'root', days: 1, cost: 2, sell: 3, season: 0, hardy: true, shape: 'globe', color: '#f3e9d2', accent: '#7fb069', leaf: '#5d9b4a' },
  spinach: { name: 'Spinach', family: 'leaf', days: 2, cost: 3, sell: 5, season: 3, hardy: true, shape: 'leaf', color: '#2f6b2a', accent: '#7fb069', leaf: '#2f6b2a' },
  beetroot: { name: 'Beetroot', family: 'root', days: 3, cost: 4, sell: 8, season: 2, hardy: true, shape: 'globe', color: '#8e2a4a', accent: '#c94f6d', leaf: '#5d9b4a' },
  aubergine: { name: 'Aubergine', family: 'fruit', days: 4, cost: 7, sell: 12, season: 1, hardy: false, shape: 'fruit', color: '#5b2a86', accent: '#9b5de5', leaf: '#3f7d3a' },
  pansy: { name: 'Pansy', family: 'bloom', days: 1, cost: 2, sell: 3, season: 0, hardy: true, shape: 'face', color: '#7b5ea7', accent: '#ffd23f', leaf: '#4a7d3a' },
  zinnia: { name: 'Zinnia', family: 'bloom', days: 2, cost: 4, sell: 5, season: 1, hardy: false, shape: 'pom', color: '#e85d04', accent: '#ffd23f', leaf: '#3f7d3a' },
  orchid: { name: 'Orchid', family: 'bloom', days: 3, cost: 6, sell: 8, season: 2, hardy: false, shape: 'spray', color: '#f7f0f5', accent: '#e75480', leaf: '#2f6b2a' },
  moonflower: { name: 'Moonflower', family: 'bloom', days: 4, cost: 8, sell: 11, season: 3, hardy: true, shape: 'star', color: '#f4f6ff', accent: '#bcd8ea', leaf: '#3a5a7a' },
};

export const CROP_IDS = Object.keys(CROPS);

// Hybrids. Each is born from one exact pair of base crops (order-free).
// A hybrid is season-neutral: it grows at full speed in every season and
// yields 1, but sells at a premium. Its shape + colours are unique on purpose
// (the Kilo critic's note: bold silhouettes, readable at 64px).
export const HYBRIDS = {
  emeraldTurnip: { name: 'Emerald Turnip', parents: ['turnip', 'spinach'], days: 2, sell: 9, shape: 'globe', color: '#2f9e44', accent: '#b7f5c0', leaf: '#1f6b2a' },
  crimsonGlobe: { name: 'Crimson Globe', parents: ['turnip', 'beetroot'], days: 3, sell: 12, shape: 'globe', color: '#c1121f', accent: '#f3e9d2', leaf: '#5d9b4a' },
  pansyroot: { name: 'Pansyroot', parents: ['turnip', 'pansy'], days: 2, sell: 10, shape: 'face', color: '#f3e9d2', accent: '#7b5ea7', leaf: '#5d9b4a' },
  verdantEggplant: { name: 'Verdant Eggplant', parents: ['spinach', 'aubergine'], days: 3, sell: 12, shape: 'fruit', color: '#3f7d3a', accent: '#5b2a86', leaf: '#2f6b2a' },
  emberleaf: { name: 'Emberleaf', parents: ['spinach', 'zinnia'], days: 3, sell: 12, shape: 'leaf', color: '#e85d04', accent: '#ffd23f', leaf: '#c1440e' },
  midnightBeet: { name: 'Midnight Beet', parents: ['beetroot', 'aubergine'], days: 4, sell: 17, shape: 'globe', color: '#2b0a3d', accent: '#9b5de5', leaf: '#3f7d3a' },
  wineOrchid: { name: 'Wine Orchid', parents: ['beetroot', 'orchid'], days: 4, sell: 18, shape: 'spray', color: '#8e2a4a', accent: '#f7f0f5', leaf: '#2f6b2a' },
  nightshadeStar: { name: 'Nightshade Star', parents: ['aubergine', 'moonflower'], days: 4, sell: 17, shape: 'star', color: '#5b2a86', accent: '#f4f6ff', leaf: '#3a5a7a' },
  harlequin: { name: 'Harlequin', parents: ['pansy', 'zinnia'], days: 2, sell: 10, shape: 'pom', color: '#e85d04', accent: '#7b5ea7', leaf: '#3f7d3a' },
  butterflyOrchid: { name: 'Butterfly Orchid', parents: ['pansy', 'orchid'], days: 3, sell: 14, shape: 'spray', color: '#e75480', accent: '#ffd23f', leaf: '#2f6b2a' },
  dawnpetal: { name: 'Dawnpetal', parents: ['zinnia', 'moonflower'], days: 3, sell: 14, shape: 'star', color: '#ffb3c1', accent: '#f4f6ff', leaf: '#3a5a7a' },
  ghostOrchid: { name: 'Ghost Orchid', parents: ['orchid', 'moonflower'], days: 4, sell: 20, shape: 'spray', color: '#f4f6ff', accent: '#bcd8ea', leaf: '#7fb3d9' },
};

export const HYBRID_IDS = Object.keys(HYBRIDS);

// The pair table: "a+b" (alphabetical) -> hybrid id. Each base crop sits in
// exactly 3 pairs (a 3-regular graph on 8 crops = 12 pairs).
const PAIR_TABLE = {};
for (const id of HYBRID_IDS) {
  const [a, b] = [...HYBRIDS[id].parents].sort();
  PAIR_TABLE[`${a}+${b}`] = id;
}

/** The hybrid born from crops a and b when planted side by side, or null. */
export function hybridOf(a, b) {
  if (!a || !b || a === b) return null;
  const [x, y] = [a, b].sort();
  return PAIR_TABLE[`${x}+${y}`] ?? null;
}

/** Every plant id (base + hybrid) with its definition. */
export function plantDef(id) {
  return CROPS[id] ?? HYBRIDS[id] ?? null;
}

export function isHybrid(id) {
  return id in HYBRIDS;
}

/** Growth stage 0..3 from age vs grow days: 0 sprout, 1 growing, 2 nearly, 3 ready. */
export function growthStage(age, days) {
  if (age >= days) return 3;
  const ratio = age / days;
  if (ratio <= 0.34) return 0;
  if (ratio <= 0.67) return 1;
  return 2;
}

/** Yield of a harvested crop: 2 when in-season, 1 otherwise. Hybrids always 1. */
export function yieldOf(id, season) {
  if (isHybrid(id)) return 1;
  return CROPS[id].season === season ? 2 : 1;
}
