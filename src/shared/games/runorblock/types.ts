import type { Seat } from "../types";

export type { Seat } from "../types";

/** A wall lies across the board (stopping steps up and down) or stands down it (stopping steps sideways). */
export type WallDirection = "across" | "down";

/**
 * A wall, two squares long. Its middle sits on the crossing at the bottom-right corner of the square at `row`,
 * `column` (both 0–7), and it reaches one square each way.
 */
export interface Wall {
  row: number;
  column: number;
  direction: WallDirection;
}

export interface PlacedWall extends Wall {
  seat: Seat;
}

/** A turn is one or the other: run with your pawn, or block with a wall. */
export type RunOrBlockMove = { kind: "run"; to: number } | { kind: "block"; wall: Wall };

/** The move just played: a run also says where from. */
export type PlayedMove = { kind: "run"; seat: Seat; from: number; to: number } | { kind: "block"; seat: Seat; wall: Wall };

export interface RunOrBlockState {
  /** Each seat's pawn's square, row by row from the top: `row × 9 + column`. Seat 0 starts at the bottom and runs up. */
  pawns: [number, number];
  walls: PlacedWall[];
  wallsLeft: [number, number];
  turn: Seat;
  winner: Seat | null;
  /** The same position came up too often. */
  isDraw: boolean;
  lastMove: PlayedMove | null;
  /** Moves played (each player's turn counts one). */
  plies: number;
  /** Every position since the last wall (`positionKey`), for the repetition rule; none can come back past one. */
  history: string[];
}
