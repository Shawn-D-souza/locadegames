import type { MoveResult } from "../types";
import { CROSSINGS, RUNORBLOCK_CONFIG, SQUARE_COUNT } from "./config";
import type { PlayedMove, RunOrBlockMove, RunOrBlockState, Seat, Wall, WallDirection } from "./types";

const { size, wallsEach, repetitions } = RUNORBLOCK_CONFIG;

export const squareAt = (row: number, column: number) => row * size + column;
export const rowOf = (square: number) => Math.floor(square / size);
export const columnOf = (square: number) => square % size;
export const otherSeat = (seat: Seat): Seat => (seat === 0 ? 1 : 0);
/** The row a seat's pawn runs to: the far side. */
export const goalRow = (seat: Seat) => (seat === 0 ? 0 : size - 1);

type Step = readonly [rows: number, columns: number];
/** Each seat looks ahead first, then to the sides, then back, so ties between equally short ways go forward. */
const STEPS: readonly [readonly Step[], readonly Step[]] = [
  [[-1, 0], [0, -1], [0, 1], [1, 0]],
  [[1, 0], [0, -1], [0, 1], [-1, 0]],
];

export function createGame(firstTurn: Seat): RunOrBlockState {
  const middle = Math.floor(size / 2);
  const pawns: [number, number] = [squareAt(size - 1, middle), squareAt(0, middle)];
  return {
    pawns,
    walls: [],
    wallsLeft: [wallsEach, wallsEach],
    turn: firstTurn,
    winner: null,
    isDraw: false,
    lastMove: null,
    plies: 0,
    history: [positionKey(pawns, firstTurn)],
  };
}

export const isGameOver = (state: RunOrBlockState) => state.winner !== null || state.isDraw;

/** Where the pawns stand and whose turn it is (walls never move, so `history` starts again at each). */
const positionKey = (pawns: readonly number[], turn: Seat) => `${pawns[0]},${pawns[1]},${turn}`;

/** A wall's place as a number (a path search looks up hundreds), or -1 for one off the board, which is never placed. */
function wallKey(row: number, column: number, direction: WallDirection): number {
  if (row < 0 || row >= CROSSINGS || column < 0 || column >= CROSSINGS) return -1;
  return (row * CROSSINGS + column) * 2 + (direction === "down" ? 1 : 0);
}

/** The square one step away, or null off the board or behind a wall. */
function stepTo(walls: ReadonlySet<number>, square: number, [dr, dc]: Step): number | null {
  const row = rowOf(square);
  const column = columnOf(square);
  const toRow = row + dr;
  const toColumn = column + dc;
  if (toRow < 0 || toRow >= size || toColumn < 0 || toColumn >= size) return null;
  // The gap being crossed, and the two walls that could cover it there.
  const gapRow = Math.min(row, toRow);
  const gapColumn = Math.min(column, toColumn);
  const direction = dr !== 0 ? "across" : "down";
  const before = dr !== 0 ? wallKey(gapRow, gapColumn - 1, direction) : wallKey(gapRow - 1, gapColumn, direction);
  if (walls.has(wallKey(gapRow, gapColumn, direction)) || walls.has(before)) return null;
  return squareAt(toRow, toColumn);
}

const wallSet = (walls: readonly Wall[]) => new Set(walls.map((wall) => wallKey(wall.row, wall.column, wall.direction)));

/** How many steps each square is from `seat`'s goal row, pawns ignored (`Infinity`: walled off). */
export function distancesToGoal(walls: readonly Wall[], seat: Seat): number[] {
  const blocked = wallSet(walls);
  const distances = Array<number>(SQUARE_COUNT).fill(Infinity);
  const queue = Array.from({ length: size }, (_, column) => squareAt(goalRow(seat), column));
  for (const square of queue) distances[square] = 0;
  for (let i = 0; i < queue.length; i++) {
    for (const step of STEPS[seat]) {
      const next = stepTo(blocked, queue[i]!, step);
      if (next === null || distances[next] !== Infinity) continue;
      distances[next] = distances[queue[i]!]! + 1;
      queue.push(next);
    }
  }
  return distances;
}

/**
 * Every square `seat`'s pawn can run to: one step any way but diagonally. Next to the other pawn it jumps over it; with
 * a wall or the board's edge right behind that pawn, it steps to either side of it instead.
 */
export function runsFrom(state: Pick<RunOrBlockState, "pawns" | "walls">, seat: Seat): number[] {
  const blocked = wallSet(state.walls);
  const other = state.pawns[otherSeat(seat)];
  return STEPS[seat].flatMap((step) => {
    const next = stepTo(blocked, state.pawns[seat], step);
    if (next === null) return [];
    if (next !== other) return [next];
    const beyond = stepTo(blocked, other, step);
    if (beyond !== null) return [beyond];
    const sides: readonly Step[] = step[0] !== 0 ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]];
    return sides.flatMap((side) => stepTo(blocked, other, side) ?? []);
  });
}

/** Why a wall can't go there: one is in the way (they can't overlap or cross), or it would close a pawn's last way to its goal. */
export type WallProblem = "taken" | "closesLastWay";

export function wallProblem(state: Pick<RunOrBlockState, "pawns" | "walls">, wall: Wall): WallProblem | null {
  const { row, column, direction } = wall;
  const placed = wallSet(state.walls);
  const inTheWay = [
    wallKey(row, column, "across"),
    wallKey(row, column, "down"),
    ...[-1, 1].map((by) => (direction === "across" ? wallKey(row, column + by, direction) : wallKey(row + by, column, direction))),
  ];
  if (inTheWay.some((key) => placed.has(key))) return "taken";
  const walls = [...state.walls, wall];
  const closed = ([0, 1] as const).some((seat) => distancesToGoal(walls, seat)[state.pawns[seat]] === Infinity);
  return closed ? "closesLastWay" : null;
}

/** Pure move: returns a new state, never mutates the input. */
export function applyMove(state: RunOrBlockState, seat: Seat, move: RunOrBlockMove): MoveResult<RunOrBlockState> {
  if (isGameOver(state)) return { ok: false, error: "GAME_OVER" };
  if (state.turn !== seat) return { ok: false, error: "NOT_YOUR_TURN" };
  const next = otherSeat(seat);
  const plies = state.plies + 1;

  if (move.kind === "block") {
    if (state.wallsLeft[seat] === 0 || wallProblem(state, move.wall) !== null) return { ok: false, error: "INVALID_MOVE" };
    const wallsLeft: [number, number] = [...state.wallsLeft];
    wallsLeft[seat]--;
    const lastMove: PlayedMove = { kind: "block", seat, wall: move.wall };
    const walls = [...state.walls, { ...move.wall, seat }];
    return { ok: true, state: { ...state, walls, wallsLeft, turn: next, lastMove, plies, history: [positionKey(state.pawns, next)] } };
  }

  if (!runsFrom(state, seat).includes(move.to)) return { ok: false, error: "INVALID_MOVE" };
  const pawns: [number, number] = [...state.pawns];
  pawns[seat] = move.to;
  const won = rowOf(move.to) === goalRow(seat);
  const key = positionKey(pawns, next);
  const history = [...state.history, key];
  const isDraw = !won && history.filter((seen) => seen === key).length >= repetitions;
  const lastMove: PlayedMove = { kind: "run", seat, from: state.pawns[seat], to: move.to };
  return { ok: true, state: { ...state, pawns, turn: next, winner: won ? seat : null, isDraw, lastMove, plies, history } };
}

/**
 * Played when time runs out: the pawn runs to the square nearest its goal. There is always one: a pawn shut in by walls
 * and the other pawn would mean a last way closed, which no wall may do (tested over random games).
 */
export function shortestRun(state: RunOrBlockState): RunOrBlockMove {
  const distances = distancesToGoal(state.walls, state.turn);
  const runs = runsFrom(state, state.turn);
  return { kind: "run", to: runs.reduce((best, square) => (distances[square]! < distances[best]! ? square : best), runs[0]!) };
}

/** Reads an untrusted move from the wire, or null. */
export function parseMove(raw: unknown): RunOrBlockMove | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { kind, to, wall } = raw as { kind?: unknown; to?: unknown; wall?: unknown };
  const below = (value: unknown, limit: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < limit;
  if (kind === "run") return below(to, SQUARE_COUNT) ? { kind, to } : null;
  if (kind !== "block" || typeof wall !== "object" || wall === null) return null;
  const { row, column, direction } = wall as { row?: unknown; column?: unknown; direction?: unknown };
  if (!below(row, CROSSINGS) || !below(column, CROSSINGS) || (direction !== "across" && direction !== "down")) return null;
  return { kind, wall: { row, column, direction } };
}
