// Pulau Terakhir — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** The island: an ellipse in the middle of the sea. */
export const ISLAND = { cx: 640, cy: 372, rx: 566, ry: 296 };

/** One full day lasts this many seconds of play. */
export const DAY_LENGTH = 120;
/** Night runs from this fraction of the day to this fraction. */
export const NIGHT_START = 0.62;
export const NIGHT_END = 0.97;

export const PLAYER = {
  speed: 235,
  radius: 16,
  invulnerable: 1.2,
};

export const NEEDS = {
  hungerDrain: 0.62,
  starveDamage: 2.2,
  wellFedHeal: 1.6,
  restHeal: 2.4,
  wellFedAbove: 55,
};

export const GATHER = {
  range: 62,
  time: 0.55,
  regrow: 45,
  treeYield: { wood: 2 },
  rockYield: { stone: 2 },
  bushYield: { berry: 3 },
};

export const COST = {
  campfire: { wood: 5, stone: 3 },
  shelter: { wood: 8, stone: 2 },
};

export const BUILD_SCORE = 50;
export const GATHER_SCORE = 2;
export const REPEL_SCORE = 15;
export const DAY_SCORE = 100;

export const BERRY = { hunger: 30, health: 6 };

export const WOLF = {
  speed: 178,
  bite: 12,
  biteCooldown: 1.1,
  biteRange: 30,
  fearFireRange: 110,
  swingRange: 78,
  knockback: 130,
  scaredTime: 4,
  baseCount: 2,
  perDay: 1,
  maxAlive: 4,
};

/** Action bits passed to world.step in one integer. */
export const ACT = {
  swing: 1,
  eat: 2,
  campfire: 8,
  shelter: 16,
};

export const NODES = { trees: 13, rocks: 8, bushes: 9 };

export const PALETTE = {
  seaDeep: '#0d4d6e',
  sea: '#12709e',
  seaLight: '#1b8ab8',
  sand: '#e8d29a',
  grass: '#5da244',
  grassDark: '#4c8a38',
  grassLight: '#79bd58',
  pond: '#3f9fd0',
  treeTrunk: '#7a5230',
  treeLeaf: '#2f7d33',
  treeLeafLight: '#4da34d',
  rock: '#9aa0a6',
  rockDark: '#6f757b',
  berryBush: '#2e6b2f',
  berry: '#c0392b',
  playerSkin: '#f0c08a',
  playerShirt: '#d95f43',
  playerHat: '#e8cf8f',
  playerPack: '#8a5a2b',
  wolf: '#5d6066',
  wolfDark: '#43464b',
  wolfEye: '#ffd94a',
  fireCore: '#ffd23f',
  fireMid: '#ff8c1a',
  fireOuter: '#e5491d',
  shelter: '#b5773a',
  shelterDark: '#8a5527',
  panel: 'rgba(12, 24, 18, 0.82)',
  panelBorder: 'rgba(255, 255, 255, 0.22)',
  text: '#f4f1e6',
  muted: '#c9c4ae',
  gold: '#ffd23f',
  health: '#58c96b',
  healthLow: '#e5491d',
  hunger: '#ff9f2e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'pulau-terakhir.best';
