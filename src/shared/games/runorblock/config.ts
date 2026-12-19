/** Gameplay numbers for Run or Block. */
export const RUNORBLOCK_CONFIG = {
  /** Squares per side. */
  size: 9,
  /** Walls each player starts with; a wall is two squares long. */
  wallsEach: 10,
  /** A draw once the same position (same side to move) comes up this many times. */
  repetitions: 5,
  /** Each move must be made within this time or your pawn runs for you. */
  turnTimeMs: 30_000,
} as const;

export const SQUARE_COUNT = RUNORBLOCK_CONFIG.size * RUNORBLOCK_CONFIG.size;
/** A wall's middle sits on a crossing of four squares: this many each way. */
export const CROSSINGS = RUNORBLOCK_CONFIG.size - 1;
