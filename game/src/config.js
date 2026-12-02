// SYLLABLE STORM — every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule depends on screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds in a round; build as many storm words as you can before the clock runs out. */
export const ROUND_SECONDS = 90;

/** Seconds between wind shifts: the wind turns and changes strength. */
export const WIND_SHIFT_SECONDS = 15;

/** How many syllable tiles fly at once. */
export const TILE_COUNT = 9;

/** The biggest rack of caught tiles a player can hold. */
export const RACK_MAX = 8;

/** Points per letter of a built word; a golden tile doubles its word. */
export const POINTS_PER_LETTER = 10;

/** Storm meter: it fills this fast per second, and a gust scatters the rack at 100. */
export const STORM_FILL_PER_SECOND = 1.1;

/** Base drift of a tile, before the wind is added. */
export const TILE_DRIFT = 26;

export const PALETTE = {
  backdrop: '#101820',
  sky: '#16222e',
  panel: '#1d2b38',
  panelEdge: '#3a5068',
  text: '#e8f1f8',
  muted: '#9db4c6',
  gold: '#f2c94c',
  tile: '#2e4a63',
  tileEdge: '#6fa8c9',
  caught: '#2c4a22',
  safe: '#7ec850',
  risky: '#e5534b',
  wind: '#4fc3f7',
  storm: '#b388ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'syllable-storm.best';
