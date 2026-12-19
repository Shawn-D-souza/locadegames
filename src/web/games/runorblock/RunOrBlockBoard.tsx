import { clsx } from "clsx";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { RUNORBLOCK_CONFIG, SQUARE_COUNT } from "../../../shared/games/runorblock/config";
import { applyMove, columnOf, goalRow, isGameOver, rowOf, runsFrom } from "../../../shared/games/runorblock/rules";
import type { RunOrBlockMove, RunOrBlockState, Seat } from "../../../shared/games/runorblock/types";
import { BoardFrame } from "../../components/BoardFrame";
import { OPPONENT_VOLUME, WATCHING_VOLUME } from "../../hooks/useMatchSounds";
import { hapticTarget, playHapticSequence } from "../../services/hapticPlayer";
import { playSoundSequence } from "../../services/soundPlayer";
import { durations } from "../../../theme";
import { playerStyle } from "../../utils/playerStyle";
import type { MatchBoardProps } from "../matchLook";
import { Ball } from "./Ball";
import { moveSound } from "./sounds";
import { ResultTag } from "../../components/ResultTag";
import { useWallDrag } from "./useWallDrag";
import { isFlipped, isRinged, pointOf, squareDrawnAt, wallDrawn, type Point } from "./view";
import { WallPiece } from "./WallPiece";
import { WallTray } from "./WallTray";

const SEATS: readonly Seat[] = [0, 1];
const ARROWS: Partial<Record<string, Point>> = { ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 } };
const placeName = (square: number) => `row ${rowOf(square) + 1}, column ${columnOf(square) + 1}`;

/**
 * Run or Block on the match screen: the 9 × 9 board, turned round on the second seat's phone so everyone runs up their
 * screen, and your tray under it (beside it in landscape). Tap a square with a
 * dot to run; drag a wall on and let go to place it. Your own move shows at once, before the server's answer.
 */
export function RunOrBlockBoard({ game, seatColors, seatNames, playableSeat, viewerSeat, celebrate, ending, tagLandsAtMs, watcherSlot, ref, onPlay }: MatchBoardProps<RunOrBlockState>) {
  const flipped = isFlipped(viewerSeat);
  const [sent, setSent] = useState<{ plies: number; seat: Seat; move: RunOrBlockMove } | null>(null);
  // Your move as the rules play it, until the server's state with it comes.
  const played = sent?.plies === game.plies ? applyMove(game, sent.seat, sent.move) : null;
  const shown = played?.ok ? played.state : game;
  const over = isGameOver(shown);
  const seat = playableSeat !== null && shown.turn === playableSeat && !over ? playableSeat : null;

  const surface = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const heldWall = useRef<HTMLSpanElement>(null);
  // Your wall just let go, to slide into its gap from where you held it.
  const [dropped, setDropped] = useState<{ index: number; from: Point } | null>(null);
  const drag = useWallDrag({
    game: shown,
    enabled: seat !== null && shown.wallsLeft[seat] > 0,
    flipped,
    layer,
    element: heldWall,
    onPlace: (wall, from) => {
      setDropped({ index: shown.walls.length, from });
      play({ kind: "block", wall: wallDrawn(wall, flipped) });
    },
  });
  const targets = seat !== null && drag.held === null ? runsFrom(shown, seat) : [];

  const play = (move: RunOrBlockMove) => {
    if (seat === null) return;
    setSent({ plies: game.plies, seat, move });
    onPlay(move);
  };

  // Each move is heard and felt once, as it lands: yours as you make it, the other's as it comes in (watchers feel
  // none; the move that ends the match lands into the ending's own thump).
  const heardPlies = useRef(shown.plies);
  useEffect(() => {
    const isNew = shown.plies === heardPlies.current + 1;
    heardPlies.current = shown.plies;
    const move = shown.lastMove;
    if (!isNew || !move) return;
    const mine = move.seat === viewerSeat;
    const at = move.kind === "run" ? durations.normal : mine ? durations.fast : 0;
    playSoundSequence([{ ...moveSound(move), at, volume: viewerSeat === null ? WATCHING_VOLUME : mine ? 1 : OPPONENT_VOLUME }]);
    if (viewerSeat === null || isGameOver(shown)) return;
    const haptic = move.kind === "run" ? (mine ? "runOrBlockYouRan" : "runOrBlockOpponentRan") : mine ? "runOrBlockYouBlocked" : "runOrBlockOpponentBlocked";
    playHapticSequence([{ haptic, at }]);
  }, [shown, viewerSeat]);

  const nudge = (event: KeyboardEvent) => {
    if (event.key === "Escape") drag.putBack();
    const by = ARROWS[event.key];
    if (!by || drag.held === null) return;
    event.preventDefault();
    drag.nudge(by);
  };

  const winner = ending !== null ? shown.winner : null;
  return (
    // Surface of every drag: it holds the finger while the tray changes under it.
    <div
      ref={surface}
      className="mx-auto grid w-(--run-board) touch-none gap-3 select-none landscape:w-auto landscape:grid-cols-[var(--run-board)_var(--run-side)] landscape:items-center landscape:gap-4"
      onPointerMove={drag.onPointerMove}
      onPointerUp={drag.onPointerUp}
      onPointerCancel={drag.onPointerCancel}
      onKeyDown={nudge}
    >
        <BoardFrame ref={ref} size={RUNORBLOCK_CONFIG.size} spacing="walls" winningLine={null} isDraw={shown.isDraw} ending={ending} countUp hideTag tagLandsAtMs={tagLandsAtMs}>
          {Array.from({ length: SQUARE_COUNT }, (_, index) => {
            const row = rowOf(squareDrawnAt(index, flipped));
            // The far row each player runs to, in their own color.
            const goalOf = SEATS.find((s) => goalRow(s) === row);
            return (
              <span key={index} className="aspect-square p-[6%]" style={goalOf === undefined ? undefined : playerStyle(seatColors[goalOf])}>
                <span className={clsx("block size-full rounded-art-cell", goalOf === undefined ? "bg-run-square" : "bg-player-wash")} />
              </span>
            );
          })}
          <div ref={layer} className="absolute inset-[0.67%] grid grid-cols-9 grid-rows-9">
            {targets.map((square) => {
              const { x, y } = pointOf(square, flipped);
              return (
                <button
                  key={square}
                  ref={hapticTarget}
                  type="button"
                  className="flex cursor-pointer items-center justify-center"
                  style={{ gridColumn: x + 1, gridRow: y + 1, ...playerStyle(seatColors[seat!]) }}
                  aria-label={`Run to ${placeName(square)}`}
                  onClick={() => play({ kind: "run", to: square })}
                >
                  <span className="flex size-[88%] items-center justify-center rounded-art-cell border-thin border-player-dark bg-player-light">
                    <span className="size-1/3 rounded-pill bg-player-dark" />
                  </span>
                </button>
              );
            })}
            {shown.walls.map((wall, i) => (
              <WallPiece
                key={`${wall.direction}${wall.row},${wall.column}`}
                wall={wallDrawn(wall, flipped)}
                kind="placed"
                from={dropped !== null && i === dropped.index ? dropped.from : undefined}
                style={playerStyle(seatColors[wall.seat])}
                label={`${seatNames[wall.seat]}'s wall ${wall.direction} at row ${wall.row + 1}, column ${wall.column + 1}`}
              />
            ))}
            {SEATS.map((s) => {
              const { x, y } = pointOf(shown.pawns[s], flipped);
              return (
                <span
                  key={s}
                  className="pointer-events-none absolute top-0 left-0 size-1/9 transition-[translate] duration-normal ease-out"
                  style={{ translate: `${x * 100}% ${y * 100}%`, ...playerStyle(seatColors[s]) }}
                  role="img"
                  aria-label={`${seatNames[s]}'s pawn: ${placeName(shown.pawns[s])}`}
                >
                  <span className={clsx("size-full", winner !== null && (s !== winner ? "animate-fade-back" : celebrate && "animate-mark-hop [--hop-order:0]"))}>
                    <Ball ringed={isRinged(s, viewerSeat)} />
                  </span>
                </span>
              );
            })}
            {drag.held?.landing && seat !== null && (
              <WallPiece wall={drag.held.landing} kind={drag.problem ? "refused" : "landing"} style={playerStyle(seatColors[seat])} />
            )}
            {drag.held && seat !== null && (
              <WallPiece
                key={drag.held.id}
                ref={heldWall}
                wall={{ row: 0, column: 0, direction: drag.held.direction }}
                kind="held"
                style={playerStyle(seatColors[seat])}
              />
            )}
          </div>
        </BoardFrame>
      {/* Your tray, then the result in its place (for a watcher, the way back to the scores, in the same room: nothing moves at the end). */}
      <div className={clsx("relative", viewerSeat === null && "flex items-center portrait:h-[calc(var(--run-board)*0.21+var(--space-3))]")}>
        {viewerSeat === null && ending === null && watcherSlot}
        {viewerSeat !== null && (
          <div className={clsx(ending !== null && "invisible")}>
            <WallTray
              active={seat !== null}
              wallsLeft={shown.wallsLeft[viewerSeat]}
              held={drag.held?.direction ?? null}
              problem={drag.problem}
              style={playerStyle(seatColors[viewerSeat])}
              onGrab={(event, direction) => drag.grab(event, direction, surface.current)}
              onPress={drag.press}
            />
          </div>
        )}
        {ending && (
          <div
            className="absolute inset-0 flex items-start landscape:items-center"
            style={ending.winnerId === null ? undefined : playerStyle(ending.winnerId)}
          >
            <ResultTag place="bar" {...ending} countUp landsAtMs={tagLandsAtMs} />
          </div>
        )}
      </div>
    </div>
  );
}
