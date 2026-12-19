import { clsx } from "clsx";
import type { CSSProperties } from "react";
import { playerStyle } from "../../utils/playerStyle";
import { Ball } from "./Ball";

const SIZE = 5;
const COLUMNS_STYLE: CSSProperties = { gridTemplateColumns: `repeat(${SIZE}, 1fr)` };
const at = (squares: number) => `${(squares / SIZE) * 100}%`;

/** Walls by their top-left corner and size, in squares: the first player's, then the other's. */
const WALLS = [
  { player: 0, x: 2.06, y: 1.87, width: 1.88, height: 0.26 },
  { player: 1, x: 1.06, y: 2.87, width: 1.88, height: 0.26 },
  { player: 0, x: 0.87, y: 1.06, width: 0.26, height: 1.88 },
] as const;
const BALLS = [
  { player: 1, x: 2, y: 1 },
  { player: 0, x: 2, y: 3 },
] as const;
/** The far rows, washed in the color of the player who runs there, as on the board. */
const GOAL_PLAYERS: Readonly<Record<number, number>> = { 0: 0, [SIZE - 1]: 1 };

/** The real board drawn small: the two balls facing each other, walls in the way: run, or block. */
export function RunOrBlockArt() {
  return (
    <div className="flex size-full items-center justify-center" aria-hidden="true">
      <div className="relative grid w-full rounded-art-cell border-thin border-ink bg-white" style={COLUMNS_STYLE}>
        {Array.from({ length: SIZE * SIZE }, (_, index) => {
          const goal = GOAL_PLAYERS[Math.floor(index / SIZE)];
          return (
            <span key={index} className="aspect-square p-[6%]" style={goal === undefined ? undefined : playerStyle(goal)}>
              <span className={clsx("block size-full rounded-art-cell", goal === undefined ? "bg-run-square" : "bg-player-wash")} />
            </span>
          );
        })}
        {WALLS.map(({ player, x, y, width, height }, index) => (
          <span
            key={index}
            className="absolute rounded-art-cell border-hair border-ink bg-player"
            style={{ ...playerStyle(player), left: at(x), top: at(y), width: at(width), height: at(height) }}
          />
        ))}
        {BALLS.map(({ player, x, y }) => (
          <span key={player} className="absolute size-1/5" style={{ ...playerStyle(player), left: at(x), top: at(y) }}>
            <Ball ringed={player === 1} />
          </span>
        ))}
      </div>
    </div>
  );
}
