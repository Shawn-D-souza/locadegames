import { describe, expect, it } from "vitest";
import { CROSSINGS, RUNORBLOCK_CONFIG } from "../src/shared/games/runorblock/config";
import { runOrBlockGame } from "../src/shared/games/runorblock/game";
import { applyMove, createGame, distancesToGoal, goalRow, isGameOver, rowOf, runsFrom, shortestRun, squareAt, wallProblem } from "../src/shared/games/runorblock/rules";
import type { RunOrBlockMove, RunOrBlockState, Seat, Wall } from "../src/shared/games/runorblock/types";
import { seededRandom } from "../src/shared/random";
import { wallDrawn, wallNear } from "../src/web/games/runorblock/view";

const run = (row: number, column: number): RunOrBlockMove => ({ kind: "run", to: squareAt(row, column) });
const wall = (row: number, column: number, direction: Wall["direction"]): Wall => ({ row, column, direction });
const block = (row: number, column: number, direction: Wall["direction"]): RunOrBlockMove => ({ kind: "block", wall: wall(row, column, direction) });

function play(moves: RunOrBlockMove[], from = createGame(0)): RunOrBlockState {
  return moves.reduce((state, move) => {
    const result = applyMove(state, state.turn, move);
    if (!result.ok) throw new Error(`${result.error}: ${JSON.stringify(move)}`);
    return result.state;
  }, from);
}

/** Pawns put where a rule needs them. */
const position = (pawns: [number, number], walls: Wall[] = [], turn: Seat = 0): RunOrBlockState => ({
  ...createGame(turn),
  pawns,
  walls: walls.map((w) => ({ ...w, seat: 0 })),
});
const sorted = (squares: number[]) => [...squares].sort((a, b) => a - b);

describe("Run or Block rules", () => {
  it("starts in the middle of each side with 10 walls; a turn is a run or a block, never mutating the input", () => {
    const start = createGame(1);
    const after = play([run(1, 4), block(4, 4, "across")], start);
    expect([start.pawns, start.wallsLeft, start.walls, after.pawns[1], after.wallsLeft, after.walls.length, after.turn]).toEqual([
      [squareAt(8, 4), squareAt(0, 4)], [10, 10], [], squareAt(1, 4), [9, 10], 1, 1,
    ]);
  });

  it("a wall stops both squares along it, both ways, and no others", () => {
    const across = [wall(3, 3, "across")];
    const down = [wall(3, 3, "down")];
    const canStep = (walls: Wall[], from: number, to: number) => runsFrom(position([from, squareAt(0, 8)], walls), 0).includes(to);
    expect([
      canStep(across, squareAt(4, 3), squareAt(3, 3)),
      canStep(across, squareAt(3, 4), squareAt(4, 4)),
      canStep(across, squareAt(4, 5), squareAt(3, 5)),
      canStep(across, squareAt(4, 2), squareAt(3, 2)),
      canStep(down, squareAt(3, 3), squareAt(3, 4)),
      canStep(down, squareAt(4, 4), squareAt(4, 3)),
      canStep(down, squareAt(5, 3), squareAt(5, 4)),
      canStep(down, squareAt(2, 3), squareAt(2, 4)),
    ]).toEqual([false, false, true, true, false, false, true, true]);
  });

  it("jumps straight over the other pawn, or to its sides with a wall or the edge behind it", () => {
    const facing: [number, number] = [squareAt(4, 4), squareAt(3, 4)];
    const around = [squareAt(4, 3), squareAt(4, 5), squareAt(5, 4)];
    const atEdge = runsFrom(position([squareAt(4, 1), squareAt(4, 0)]), 0);
    expect([
      sorted(runsFrom(position(facing), 0)),
      sorted(runsFrom(position(facing, [wall(2, 4, "across")]), 0)),
      sorted(runsFrom(position(facing, [wall(2, 4, "across"), wall(3, 4, "down")]), 0)),
      sorted(runsFrom(position(facing, [wall(3, 4, "across")]), 0)),
      sorted(atEdge),
    ]).toEqual([
      sorted([squareAt(2, 4), ...around]),
      sorted([squareAt(3, 3), squareAt(3, 5), ...around]),
      // The wall at (3,4) down also stops the step to the right.
      sorted([squareAt(3, 3), squareAt(4, 3), squareAt(5, 4)]),
      sorted(around),
      sorted([squareAt(3, 0), squareAt(5, 0), squareAt(3, 1), squareAt(5, 1), squareAt(4, 2)]),
    ]);
  });

  it("walls can't overlap or cross, but may touch end to end", () => {
    const state = position([squareAt(8, 4), squareAt(0, 4)], [wall(3, 3, "across")]);
    expect([
      wallProblem(state, wall(3, 3, "across")),
      wallProblem(state, wall(3, 3, "down")),
      wallProblem(state, wall(3, 4, "across")),
      wallProblem(state, wall(3, 2, "across")),
      wallProblem(state, wall(3, 5, "across")),
      wallProblem(state, wall(4, 3, "down")),
    ]).toEqual(["taken", "taken", "taken", "taken", null, null]);
  });

  it("never closes a player's last way, the other's or your own", () => {
    // Across the whole board but the last column, whose gap a standing wall's side would close.
    const row = [0, 2, 4, 6].map((column) => wall(4, column, "across"));
    const state = position([squareAt(8, 4), squareAt(0, 4)], row);
    expect([wallProblem(state, wall(4, 7, "down")), wallProblem(state, wall(3, 7, "down")), wallProblem(state, wall(5, 7, "across"))]).toEqual([
      null, null, null,
    ]);
    const closing = position([squareAt(8, 4), squareAt(0, 4)], [...row, wall(5, 7, "down")]);
    const shut = { ...closing, walls: [...closing.walls, { ...wall(3, 7, "down"), seat: 0 as Seat }] };
    expect([wallProblem(shut, wall(6, 7, "across")), applyMove(shut, 0, block(6, 7, "across"))]).toEqual([
      "closesLastWay", { ok: false, error: "INVALID_MOVE" },
    ]);
  });

  it("refuses a block with no walls left, a run too far, the wrong turn, and anything after the end", () => {
    const empty = { ...createGame(0), wallsLeft: [0, 10] as [number, number] };
    const won = play([run(0, 0)], position([squareAt(1, 0), squareAt(0, 4)]));
    const errors = [applyMove(empty, 0, block(4, 4, "down")), applyMove(createGame(0), 0, run(6, 4)), applyMove(createGame(0), 1, run(1, 4)), applyMove(won, 1, run(1, 4))];
    expect(errors.map((r) => (r.ok ? "ok" : r.error))).toEqual(["INVALID_MOVE", "INVALID_MOVE", "NOT_YOUR_TURN", "GAME_OVER"]);
  });

  it("reaching the far side wins at once, on any of its squares", () => {
    const top = play([run(0, 0)], position([squareAt(1, 0), squareAt(0, 4)]));
    const bottom = play([run(8, 7)], position([squareAt(5, 0), squareAt(7, 7)], [], 1));
    expect([runOrBlockGame.outcome(top), runOrBlockGame.outcome(bottom)]).toEqual([{ kind: "win", seat: 0 }, { kind: "win", seat: 1 }]);
  });

  it("the same position a fifth time is a draw; a wall starts the count again", () => {
    const shuffle = [run(7, 4), run(1, 4), run(8, 4), run(0, 4)];
    const fourTimes = play([...shuffle, ...shuffle, ...shuffle, ...shuffle.slice(0, 3)]);
    const drawn = play([...shuffle, ...shuffle, ...shuffle, ...shuffle]);
    const walled = play([...shuffle, ...shuffle.slice(0, 2), block(4, 0, "across"), block(4, 2, "across")]);
    expect([fourTimes.isDraw, runOrBlockGame.outcome(drawn), walled.history.length]).toEqual([false, { kind: "draw" }, 1]);
  });

  it("a timeout runs along the shortest way, round the walls", () => {
    const walled = position([squareAt(4, 4), squareAt(0, 0)], [wall(3, 4, "across"), wall(3, 2, "across")]);
    expect([shortestRun(createGame(0)), shortestRun(walled), distancesToGoal([], 0)[squareAt(8, 4)]]).toEqual([run(7, 4), run(4, 5), 8]);
  });

  it("reads only well-formed moves off the wire", () => {
    const good = [run(0, 0), block(7, 7, "down")];
    const bad = [null, 4, {}, { kind: "run", to: 81 }, { kind: "run", to: 1.5 }, { kind: "block" }, { kind: "block", wall: wall(8, 0, "down") }, { kind: "block", wall: { row: 0, column: 0, direction: "up" } }];
    expect([good.map(runOrBlockGame.parseMove), bad.map(runOrBlockGame.parseMove)]).toEqual([good, bad.map(() => null)]);
  });

  it("100 random games: a pawn always has a run and a way to its goal, and timeouts alone always finish", () => {
    let stuck = 0;
    let closed = 0;
    let unfinished = 0;
    for (let game = 0; game < 100; game++) {
      const random = seededRandom(game);
      let state = createGame((game % 2) as Seat);
      for (let i = 0; i < 60 && !isGameOver(state); i++) {
        const runs = runsFrom(state, state.turn);
        if (runs.length === 0) stuck++;
        const at = wall(Math.floor(random() * CROSSINGS), Math.floor(random() * CROSSINGS), random() < 0.5 ? "across" : "down");
        const walls = state.wallsLeft[state.turn] > 0 && random() < 0.6 && wallProblem(state, at) === null;
        state = play([walls ? { kind: "block", wall: at } : { kind: "run", to: runs[Math.floor(random() * runs.length)]! }], state);
        // Only a wall can close a way.
        if (walls) for (const seat of [0, 1] as const) if (distancesToGoal(state.walls, seat)[state.pawns[seat]] === Infinity) closed++;
      }
      for (let i = 0; i < 200 && !isGameOver(state); i++) state = play([shortestRun(state)], state);
      if (!isGameOver(state)) unfinished++;
      if (state.winner !== null && rowOf(state.pawns[state.winner]) !== goalRow(state.winner)) unfinished++;
    }
    expect({ stuck, closed, unfinished }).toEqual({ stuck: 0, closed: 0, unfinished: 0 });
  });
});

describe("Run or Block on screen", () => {
  it("is turned round for the second seat, walls with it, and back", () => {
    const placed = wall(1, 2, "across");
    expect([wallDrawn(placed, false), wallDrawn(placed, true), wallDrawn(wallDrawn(placed, true), true)]).toEqual([placed, wall(6, 5, "across"), placed]);
  });

  it("finds the wall place nearest a point, never off the board", () => {
    const last = RUNORBLOCK_CONFIG.size - 2;
    expect([wallNear({ x: 4.1, y: 2.9 }, "down"), wallNear({ x: -3, y: 40 }, "across")]).toEqual([wall(2, 3, "down"), wall(last, 0, "across")]);
  });
});
