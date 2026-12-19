import { CROSSINGS, RUNORBLOCK_CONFIG } from "../../../shared/games/runorblock/config";
import { columnOf, rowOf, squareAt } from "../../../shared/games/runorblock/rules";
import type { Seat, Wall, WallDirection } from "../../../shared/games/runorblock/types";

const { size } = RUNORBLOCK_CONFIG;

/** A place on the board as drawn, in squares from its top-left corner. */
export interface Point {
  x: number;
  y: number;
}

/** The board is turned round on the second seat's phone, so everyone runs up their screen (watchers see the first seat's side). */
export const isFlipped = (viewer: Seat | null) => viewer === 1;

/** Whose ball has the ring: the opponent's (owner decision); watching, the second seat's. */
export const isRinged = (seat: Seat, viewer: Seat | null) => (viewer === null ? seat === 1 : seat !== viewer);

/** Where a square is drawn (its top-left corner). */
export function pointOf(square: number, flipped: boolean): Point {
  const x = columnOf(square);
  const y = rowOf(square);
  return flipped ? { x: size - 1 - x, y: size - 1 - y } : { x, y };
}

/** The square drawn `index`-th, in reading order on screen. */
export const squareDrawnAt = (index: number, flipped: boolean) => (flipped ? squareAt(size - 1, size - 1) - index : index);

/** A wall as drawn, or a drawn one as it is on the board: turning round goes both ways. */
export const wallDrawn = (wall: Wall, flipped: boolean): Wall =>
  flipped ? { row: CROSSINGS - 1 - wall.row, column: CROSSINGS - 1 - wall.column, direction: wall.direction } : wall;

const onBoard = (crossing: number) => Math.min(CROSSINGS - 1, Math.max(0, crossing));

/** How much nearer another gap must be before a held wall moves over to it (in squares), so it doesn't flicker between two. */
const STICK = 0.1;

/** The place for a wall whose middle is nearest a point, as drawn; `now` is where it is, which it leaves a little late. */
export function wallNear(point: Point, direction: WallDirection, now: Wall | null = null): Wall {
  const near = (at: number, current: number | undefined) =>
    current !== undefined && Math.abs(at - (current + 1)) < 0.5 + STICK ? current : onBoard(Math.round(at) - 1);
  return { row: near(point.y, now?.row), column: near(point.x, now?.column), direction };
}

/** A finger this far past the board's edge still counts as on it (in squares): the tray starts just beyond. */
const EDGE_SLACK = 0.25;

/** Whether a finger is over the board: let go there, a wall is placed. */
export const isOverBoard = ({ x, y }: Point) => [x, y].every((along) => along > -EDGE_SLACK && along < size + EDGE_SLACK);

/** The middle of a wall, as drawn. */
export const middleOf = (wall: Wall): Point => ({ x: wall.column + 1, y: wall.row + 1 });
