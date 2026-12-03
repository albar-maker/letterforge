// LETTERFORGE — every tuning number, colour and key in one place.
// The game is a fixed 1280x800 stage; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const STAGE = { width: 1280, height: 800 };

/** A round starts with this many seconds on the clock; bonuses can add more. */
export const START_SECONDS = 60;

/** Letters on the rack, and the shortest and longest word the forge accepts. */
export const RACK_SIZE = 7;
export const MIN_WORD = 3;
export const MAX_WORD = 8;

/** Letter frequencies for the rack draw (weighted like everyday English). */
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

/** Rare letters join the bag once the player reaches this level. */
export const RARE_LETTERS = 'JQZX';
export const RARE_LEVEL = 3;

/** A riddle card appears every this many seconds of play. */
export const RIDDLE_EVERY_SECONDS = 15;
/** Seconds a riddle stays on the table before it fades away unanswered. */
export const RIDDLE_LIFETIME_SECONDS = 12;

/** A wild ★ tile appears on the rack when this many seconds are left. */
export const WILD_AT_SECONDS_LEFT = 30;

/** Points: a word of length L scores L*L*10, times the chain multiplier. */
export const WORD_BASE = 10;
/** Each golden letter inside a forged word adds this many points. */
export const GOLDEN_LETTER_POINTS = 50;
/** Forging a word from every rack tile at once: bonus points and extra seconds. */
export const PERFECT_FORGE_POINTS = 250;
export const PERFECT_FORGE_SECONDS = 5;
/** Solving a riddle card: bonus points and extra seconds. */
export const RIDDLE_POINTS = 150;
export const RIDDLE_SECONDS = 3;
/** Reaching a new level adds this many seconds. */
export const LEVEL_UP_SECONDS = 3;
/** Points per level; the level also gates the rare letters. */
export const POINTS_PER_LEVEL = 200;
export const MAX_LEVEL = 8;
/** The chain multiplier stops growing here. */
export const MAX_CHAIN = 5;

/** How many entries the local leaderboard keeps (this browser only). */
export const LEADERBOARD_SIZE = 5;

export const PALETTE = {
  backdrop: '#17120b',
  panel: '#241c11',
  panelEdge: '#4a3a20',
  felt: '#1e2b1a',
  gold: '#f2c94c',
  goldDeep: '#c9962e',
  ember: '#e5534b',
  leaf: '#7dc383',
  sky: '#6ec6e8',
  ink: '#f5efe0',
  muted: '#b8a888',
  tile: '#f7ead0',
  tileInk: '#2b2113',
  tileUsed: '#8a7a5c',
  wild: '#b388ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score and leaderboard live between visits (this browser only). */
export const BEST_KEY = 'letterforge.best';
export const BOARD_KEY = 'letterforge.board';
export const MUTE_KEY = 'letterforge.muted';
