import { RUNORBLOCK_CONFIG } from "../../../shared/games/runorblock/config";
import type { RunOrBlockState } from "../../../shared/games/runorblock/types";
import type { MatchLook } from "../matchLook";
import { BallPiece } from "./BallPiece";
import { RunOrBlockBoard } from "./RunOrBlockBoard";
import { WallsLeft } from "./WallsLeft";

/** Run or Block on the match screen: seat cards with each player's ball and walls left, then the board and the tray, which size themselves to the room left. */
export const RUNORBLOCK_LOOK: MatchLook<RunOrBlockState> = {
  Board: RunOrBlockBoard,
  layout: "boardAndTray",
  Piece: BallPiece,
  stock: { View: WallsLeft, count: (game, seat) => game.wallsLeft[seat] },
  cards: "full",
  toMove: (game) => (game.winner !== null || game.isDraw ? [] : [game.turn]),
  winningLine: () => null,
  movesPlayed: (game) => game.plies,
  // The board plays each move's sound and feel itself: your own the moment you make it.
  moveSteps: () => [],
  lastMarkSound: () => null,
  opponentMoved: null,
  endDetail: (game) => (game.isDraw ? `Same position ${RUNORBLOCK_CONFIG.repetitions} times` : null),
};
