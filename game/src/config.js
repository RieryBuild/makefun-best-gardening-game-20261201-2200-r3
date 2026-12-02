// CROSSBLOOM — configuration: canvas, layout, economy, seasons, weather.
// One clear job: every tunable number lives here, nowhere else.

export const VIEW = { width: 1280, height: 720 };

// Garden grid: 4 x 4 beds. The beds are the hero — the largest area on screen.
export const GRID = { cols: 4, rows: 4, x: 36, y: 96, bedW: 178, bedH: 118, gapX: 14, gapY: 12 };
export const BED_COUNT = GRID.cols * GRID.rows;

// Top bar (calendar, coins, energy, weather) and bottom bar (field notes, hints).
export const TOPBAR = { height: 72 };
export const BOTTOMBAR = { y: 652, height: 68 };
// Right panel: seeds, harvest, market. Catalogue opens as an overlay (key C).
export const PANEL = { x: 816, width: 440, y: 84 };

// The year: 4 seasons x 7 days.
export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT; // 28
export const SEASONS = [
  { name: 'Spring', color: '#8fce7a', dark: '#4a7d3a' },
  { name: 'Summer', color: '#f2c14e', dark: '#a67c1a' },
  { name: 'Autumn', color: '#e07b39', dark: '#96501f' },
  { name: 'Winter', color: '#7fb3d9', dark: '#3f6d8f' },
];

// Economy.
export const START_COINS = 20;
export const START_ENERGY = 85;
export const YEAR_GOAL = 800;
export const SEASON_GOALS = [150, 350, 550, 800]; // cumulative gross, ramps to the year goal
export const ENERGY = { plant: 5, water: 3, harvest: 4, buy: 0, sell: 0 };
export const ORDER_BONUS = 4; // Collector standing order: sell 2 of the named crop
export const ORDER_QTY = 2;
export const DISCOVERY_BONUS = 8; // first cross of a hybrid pair (Collector's prize)

// Weather: deterministic roll per day (seeded). sun/rain/heatwave/frost.
export const WEATHER = {
  sun: { name: 'Sunny', weight: 50, color: '#f2c14e' },
  rain: { name: 'Rain', weight: 20, color: '#7fb3d9' },
  heat: { name: 'Heatwave', weight: 15, color: '#e07b39' },
  frost: { name: 'Frost', weight: 15, color: '#bcd8ea' },
};

// Soil: moisture and fertility run 0..2 on every bed.
export const SOIL_MAX = 2;

// Grades at year end, by coins earned vs the year goal.
export function gradeFor(earned) {
  if (earned >= 800) return 'S';
  if (earned >= 700) return 'A';
  if (earned >= 600) return 'B';
  if (earned >= 500) return 'C';
  if (earned >= 400) return 'D';
  return 'E';
}

export function seasonOf(day) {
  return Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
