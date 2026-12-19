import { clsx } from "clsx";
import { RUNORBLOCK_CONFIG } from "../../../shared/games/runorblock/config";
import type { RunOrBlockState, Seat } from "../../../shared/games/runorblock/types";

interface WallsLeftProps {
  game: RunOrBlockState;
  seat: Seat;
}

/** A player's walls still to place, on their card: ten standing in a white box (so they read on a lit card too), used ones gone pale. */
export function WallsLeft({ game, seat }: WallsLeftProps) {
  const left = game.wallsLeft[seat];
  return (
    <span
      className="flex w-full gap-1 rounded-art-cell border-thin border-ink bg-white p-1"
      role="img"
      aria-label={`${left} ${left === 1 ? "wall" : "walls"} left`}
    >
      {Array.from({ length: RUNORBLOCK_CONFIG.wallsEach }, (_, i) => (
        <span key={i} className={clsx("h-4 flex-1 rounded-art-cell", i < left ? "border-hair border-ink bg-player" : "bg-run-square")} />
      ))}
    </span>
  );
}
