import { clsx } from "clsx";
import { useLayoutEffect, useRef, type CSSProperties, type Ref } from "react";
import { RUNORBLOCK_CONFIG } from "../../../shared/games/runorblock/config";
import type { Wall } from "../../../shared/games/runorblock/types";
import { durations, easings } from "../../../theme";
import type { Point } from "./view";

/** A wall's thickness, and how far each end stops short of the next gap, in squares. */
const THICKNESS = 0.207;
const END_GAP = 0.06;

const share = (squares: number) => `${(squares / RUNORBLOCK_CONFIG.size) * 100}%`;

/** Where a wall sits over the squares' layer. */
function placeOf({ row, column, direction }: Wall): CSSProperties {
  const along = { start: END_GAP, length: 2 - END_GAP * 2 };
  const thin = { start: 1 - THICKNESS / 2, length: THICKNESS };
  const [x, y] = direction === "across" ? [along, thin] : [thin, along];
  return { left: share(column + x.start), top: share(row + y.start), width: share(x.length), height: share(y.length) };
}

/** A wall's size beside the board, as it is on it (`--run-board`: the board's width). */
export function sizeBesideBoard(direction: Wall["direction"]): CSSProperties {
  const px = (squares: number) => `calc(var(--run-board) * ${(squares / RUNORBLOCK_CONFIG.size).toFixed(4)})`;
  const [width, height] = direction === "across" ? [2 - END_GAP * 2, THICKNESS] : [THICKNESS, 2 - END_GAP * 2];
  return { width: px(width), height: px(height) };
}

/** placed: on the board; held: with your finger, above everything; landing: where it would go (faint); refused: it can't go there (grey, dashed). */
export type WallKind = "placed" | "held" | "landing" | "refused";

const KIND_CLASSES: Record<WallKind, string> = {
  placed: "bg-player",
  held: "z-raised bg-player",
  landing: "bg-player opacity-wall-landing",
  refused: "border-dashed bg-wall-refused",
};

interface WallPieceProps {
  /** As drawn on screen. */
  wall: Wall;
  kind: WallKind;
  /** The player's color variables. */
  style: CSSProperties;
  label?: string;
  /** Your own, just let go: it slides in from this far off, in px. Any other placed wall pops in. */
  from?: Point | undefined;
  ref?: Ref<HTMLSpanElement>;
}

/** One wall on the board, in its player's color. */
export function WallPiece({ wall, kind, style, label, from, ref }: WallPieceProps) {
  const slides = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (from) slides.current?.animate([{ translate: `${from.x}px ${from.y}px` }, { translate: "0px 0px" }], { duration: durations.fast, easing: easings.out });
  }, [from]);
  return (
    <span
      ref={ref ?? slides}
      className={clsx("pointer-events-none absolute rounded-art-cell border-thin border-ink", KIND_CLASSES[kind], kind === "placed" && !from && "animate-pop-in")}
      style={{ ...style, ...placeOf(wall) }}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    />
  );
}
