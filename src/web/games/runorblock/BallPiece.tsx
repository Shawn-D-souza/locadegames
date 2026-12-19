import { clsx } from "clsx";
import type { Seat } from "../../../shared/games/runorblock/types";
import { Ball } from "./Ball";
import { isRinged } from "./view";

interface BallPieceProps {
  seat: Seat;
  viewer: Seat | null;
  className?: string;
}

/** A player's ball on their card, filling its box. */
export function BallPiece({ seat, viewer, className }: BallPieceProps) {
  return (
    <span className={clsx("block", className)}>
      <Ball ringed={isRinged(seat, viewer)} fit="box" />
    </span>
  );
}
