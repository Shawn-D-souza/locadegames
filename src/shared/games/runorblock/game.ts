import type { MatchGame } from "../types";
import { applyMove, createGame, parseMove, shortestRun } from "./rules";
import type { RunOrBlockMove, RunOrBlockState } from "./types";

/** Run or Block plugged into the platform's match interface. */
export const runOrBlockGame: MatchGame<RunOrBlockState, RunOrBlockMove> = {
  create: createGame,
  parseMove,
  applyMove,
  turn: (state) => state.turn,
  outcome: (state) =>
    state.winner !== null ? { kind: "win", seat: state.winner } : state.isDraw ? { kind: "draw" } : { kind: "playing" },
  autoMove: shortestRun,
};
