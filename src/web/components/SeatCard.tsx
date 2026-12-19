import { clsx } from "clsx";
import type { ReactNode } from "react";
import { playerStyle } from "../utils/playerStyle";
import { Avatar } from "./Avatar";
import { Icon } from "./Icon";

type PieceMotion = "hop" | "droop" | "shrug";

interface SeatCardProps {
  player: { id: number; name: string; connected: boolean };
  /** The piece this player plays (an X or O, 4 in a Row's disc), drawn to fill its box. Left out for a game without pieces (the round intro of a real-time game): their avatar shows. */
  piece?: ReactNode;
  isYou: boolean;
  /** Lit in the player's color: their turn, or the winner once decided. */
  active: boolean;
  /** Seconds left on this player's turn, shown only near the end (null: not yet). Left out, the card has no timer row (round intro). */
  countdown?: number | null;
  /** This player's clock, in a game that keeps one for each player (Chess): shown always in the timer row, coral once it's urgent. */
  clock?: { text: string; urgent: boolean };
  /**
   * What this player has left to use (Run or Block's walls): its picture under the name with the number beside
   * it, and the last seconds in the card's corner. On a short screen the card is slimmer, the piece small beside the name.
   */
  stock?: { count: number; view: ReactNode };
  /** When the two cards stand one over the other (beside the board): the name stays on one line, a little smaller, so both are the same size. */
  stacked?: "landscape" | "sideways";
  /** On the winner's own phone: a crown drops on, the card bounces and stays a little bigger. */
  celebrate?: boolean;
  /** On the loser's own phone: a small sad shake, then the card fades a little. */
  defeated?: boolean;
  /** The piece on the card reacts once the match ends: a happy spinning jump, a sad droop (it stays tipped), or a draw's shrug. */
  pieceMotion?: PieceMotion | null;
}

const PIECE_MOTION_CLASSES: Record<PieceMotion, string> = {
  hop: "origin-bottom animate-piece-hop",
  droop: "origin-bottom animate-piece-droop",
  shrug: "animate-piece-shrug",
};

const STACKED_NAME_CLASSES = {
  landscape: "landscape:block landscape:truncate landscape:text-caption",
  sideways: "sideways:block sideways:truncate sideways:text-caption",
};

/** Small ink pill (the YOU / AWAY tab, the countdown). */
const PILL_CLASSES = "rounded-pill bg-ink px-2 py-1 text-badge tracking-badge text-white";

/**
 * One side of a match: piece (or avatar), name, YOU / AWAY tab on the top edge. Lit means "their turn" (or "winner"),
 * so no extra words. Not tappable, so no lip.
 */
export function SeatCard({ player, piece, isYou, active, countdown, clock, stock, stacked, celebrate, defeated, pieceMotion = null }: SeatCardProps) {
  const tab = !player.connected ? "AWAY" : isYou ? "YOU" : null;
  // Cards in line with the board they share an edge with (owner decision, Run or Block): the winner's keeps its size, its crown straight.
  const straight = stock !== undefined;
  const face =
    piece === undefined ? (
        <Avatar name={player.name} colorIndex={player.id} />
      ) : (
        // The piece on a white disc, so it reads on every player color.
        <span className={clsx("inline-flex rounded-pill border-thin border-ink bg-white", stock === undefined ? "size-mark-badge p-1" : "size-mark-badge p-1 short:size-6 short:p-0", pieceMotion && PIECE_MOTION_CLASSES[pieceMotion])}>
          {piece}
        </span>
      );
  return (
    <div
      className={clsx(
        "relative flex min-w-0 flex-col items-center gap-2 rounded-control border-thin border-ink px-3 pt-4 pb-3",
        "transition-colors duration-normal ease-out",
        active ? "bg-player text-player-text" : "bg-white text-ink",
        celebrate && !straight && "animate-card-win",
        stock !== undefined && "short:flex-row short:flex-wrap short:gap-1 short:px-2 short:pt-3 short:pb-2",
        defeated && "animate-card-lose",
        !player.connected && "opacity-disconnected",
      )}
      style={playerStyle(player.id)}
    >
      {tab && <span className={clsx(PILL_CLASSES, "absolute top-0 left-1/2 -translate-1/2")}>{tab}</span>}
      {/* Tilted like the badges, it drops onto the card's corner. */}
      {celebrate && (
        <Icon
          name="crown"
          className={clsx("absolute size-mark-badge animate-crown fill-waiting stroke-ink", straight ? "top-2 left-2 short:top-0 short:-translate-y-1/2" : "top-0 left-0 translate-x-[-30%] -translate-y-1/2 rotate-(--transform-badge-tilt)")}
        />
      )}
      {face}
      <span className={clsx("max-w-full text-center", stock === undefined ? ["line-clamp-2 wrap-break-word", stacked && STACKED_NAME_CLASSES[stacked]] : "truncate text-caption short:min-w-0 short:flex-1 short:text-left")}>
        {player.name}
      </span>
      {stock !== undefined && (
        <span className="flex w-full items-center justify-center gap-2">
          <span className="w-3/4">{stock.view}</span>
          {/* Read out with the picture. */}
          <span className="font-display text-button tabular-nums" aria-hidden="true">
            {stock.count}
          </span>
        </span>
      )}
      {stock !== undefined && countdown != null && (
        <span className={clsx(PILL_CLASSES, "absolute top-2 right-2 border-thin border-ink short:top-0 short:-translate-y-1/2")} role="timer" aria-label={`${countdown} seconds left`}>
          {countdown}
        </span>
      )}
      {/* A player's clock: always there, in the games' number font; coral and blinking once it's nearly out. */}
      {clock ? (
        <span
          className={clsx(PILL_CLASSES, "border-thin border-ink font-display tabular-nums", clock.urgent && "animate-live bg-coral")}
          role="timer"
          aria-label={`${clock.text} left`}
        >
          {clock.text}
        </span>
      ) : (
        // Always there in a match (hidden until the last seconds), so the card never jumps when it appears.
        countdown !== undefined && stock === undefined && (
        <span
          className={clsx(PILL_CLASSES, "border-thin border-ink", countdown === null && "invisible")}
          role={countdown === null ? undefined : "timer"}
          aria-label={countdown === null ? undefined : `${countdown} seconds left`}
          aria-hidden={countdown === null}
        >
          {countdown ?? 0}
        </span>
        )
      )}
    </div>
  );
}
