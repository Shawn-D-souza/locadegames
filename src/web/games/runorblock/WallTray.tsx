import { clsx } from "clsx";
import type { CSSProperties, PointerEvent } from "react";
import type { WallProblem } from "../../../shared/games/runorblock/rules";
import type { WallDirection } from "../../../shared/games/runorblock/types";
import { sizeBesideBoard } from "./WallPiece";

const DIRECTIONS: readonly WallDirection[] = ["across", "down"];
/** Why the wall you're holding can't go there. */
const PROBLEM_TEXT: Record<WallProblem, string> = { taken: "WALL IN THE WAY", closesLastWay: "NO WAY OUT" };

interface WallTrayProps {
  /** It's your turn to run or block. */
  active: boolean;
  wallsLeft: number;
  /** The wall you're holding: its box is empty. */
  held: WallDirection | null;
  problem: WallProblem | null;
  style: CSSProperties;
  onGrab(event: PointerEvent<HTMLElement>, direction: WallDirection): void;
  onPress(direction: WallDirection): void;
}

/** Under the board (beside it in landscape): a wall lying each way to drag on, as big as on the board. */
export function WallTray({ active, wallsLeft, held, problem, style, onGrab, onPress }: WallTrayProps) {
  const canBlock = active && wallsLeft > 0;
  return (
    <div className="relative flex justify-center gap-6 landscape:flex-col landscape:items-center" style={style}>
      {DIRECTIONS.map((direction) => (
        <button
          key={direction}
          type="button"
          className="flex size-[calc(var(--run-board)*0.21+var(--space-3))] touch-none items-center justify-center rounded-control border-thin border-ink bg-white enabled:cursor-grab disabled:opacity-disabled"
          disabled={!canBlock}
          aria-label={direction === "across" ? "Wall lying across" : "Wall standing up"}
          onPointerDown={(event) => onGrab(event, direction)}
          onClick={(event) => {
            // Fingers and the mouse are handled as they press; a key press has no pointer.
            if (event.detail === 0) onPress(direction);
          }}
        >
          <span
            className={clsx("rounded-art-cell border-thin border-ink bg-player", held === direction && "invisible")}
            style={sizeBesideBoard(direction)}
          />
        </button>
      ))}
      {problem && (
        <span className="pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 rounded-pill bg-ink px-4 py-2 font-display text-caption whitespace-nowrap text-white">
          {PROBLEM_TEXT[problem]}
        </span>
      )}
    </div>
  );
}
