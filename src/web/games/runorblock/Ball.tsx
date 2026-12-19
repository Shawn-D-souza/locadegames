/** In the ball's own units, its square being 100 across: room round it, its reflection near the edge, the opponent's ring. */
const VIEW_BOX = { square: "-50 -50 100 100", box: "-38 -38 76 76" } as const;
const RADIUS = 35;
const OUTLINE = 5;
const SHINE = { cx: -15, cy: -17, rx: 4, ry: 7.5 } as const;
const RING_RADIUS = 15;

interface BallProps {
  /** The opponent's: a ring pressed into it. Your own is shiny (owner decision). */
  ringed: boolean;
  /** With its room in a square of the board, or filling its box (on a card). */
  fit?: keyof typeof VIEW_BOX;
}

/** A player's piece: a ball in their color (`playerStyle` on a parent), told apart by more than its color. */
export function Ball({ ringed, fit = "square" }: BallProps) {
  return (
    <svg viewBox={VIEW_BOX[fit]} className="size-full" strokeWidth={OUTLINE} aria-hidden="true">
      <circle r={RADIUS} className="fill-player stroke-ink" />
      {ringed ? (
        <circle r={RING_RADIUS} fill="none" className="stroke-player-dark" />
      ) : (
        <ellipse {...SHINE} transform={`rotate(48 ${SHINE.cx} ${SHINE.cy})`} className="fill-white" />
      )}
    </svg>
  );
}
