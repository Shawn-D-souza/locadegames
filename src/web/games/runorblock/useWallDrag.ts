import { useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { CROSSINGS, RUNORBLOCK_CONFIG } from "../../../shared/games/runorblock/config";
import { wallProblem, type WallProblem } from "../../../shared/games/runorblock/rules";
import type { RunOrBlockState, Wall, WallDirection } from "../../../shared/games/runorblock/types";
import { durations, easings } from "../../../theme";
import { playHaptic } from "../../services/hapticPlayer";
import { playSound } from "../../services/soundPlayer";
import { isOverBoard, middleOf, wallDrawn, wallNear, type Point } from "./view";

/** A finger holds its wall this far above itself (in squares), so the wall isn't hidden under it. */
const TOUCH_LIFT = 1.3;

const sameWall = (a: Wall | null, b: Wall | null) => a === b || (a !== null && b !== null && a.row === b.row && a.column === b.column);

const translateBy = ({ x, y }: Point, square: number) => `${(x - 1) * square}px ${(y - 1) * square}px`;

interface Held {
  /** One per pick up, so each starts as a new element. */
  id: number;
  plies: number;
  direction: WallDirection;
  /** Where it would go if let go now, as drawn; null away from the board. */
  landing: Wall | null;
}

interface Drag {
  pointerId: number;
  plies: number;
  direction: WallDirection;
  lift: number;
  landing: Wall | null;
}

interface WallDragOptions {
  game: RunOrBlockState;
  /** You may place a wall now. */
  enabled: boolean;
  flipped: boolean;
  /** The squares' layer: pointer positions are read across it. */
  layer: RefObject<HTMLElement | null>;
  /** The held wall's element, drawn round the first crossing, (1, 1), and moved from there. */
  element: RefObject<HTMLElement | null>;
  /** Let go over a gap it fits: `from` is how far off it was held, in px. */
  onPlace(wall: Wall, from: Point): void;
}

/**
 * Placing a wall (owner decision: one drag, no buttons). It's picked up from the tray and stays with the finger, while
 * `landing` is the gap it would go in. Letting go there places it; anywhere else it goes back to its box and it's
 * still your turn. Walls here are as drawn on screen.
 */
export function useWallDrag({ game, enabled, flipped, layer, element, onPlace }: WallDragOptions) {
  const [state, setState] = useState<Held | null>(null);
  const drag = useRef<Drag | null>(null);
  /** The held wall's middle, and its box's: moved without rendering, so it keeps up with the finger. */
  const at = useRef<Point>({ x: 0, y: 0 });
  const box = useRef<Point>({ x: 0, y: 0 });
  const picks = useRef(0);

  // A held wall belongs to one turn: once a move lands (time ran out), it's gone.
  const held = enabled && state?.plies === game.plies ? state : null;
  const problemOf = (drawn: Wall): WallProblem | null => wallProblem(game, wallDrawn(drawn, flipped));

  const squarePx = () => (layer.current?.getBoundingClientRect().width ?? 0) / RUNORBLOCK_CONFIG.size;
  const pointOn = (clientX: number, clientY: number): Point => {
    const area = layer.current?.getBoundingClientRect();
    const square = squarePx();
    return area && square > 0 ? { x: (clientX - area.left) / square, y: (clientY - area.top) / square } : { x: 0, y: 0 };
  };
  const translateTo = (point: Point) => translateBy(point, squarePx());
  const moveTo = (point: Point) => {
    at.current = point;
    element.current?.style.setProperty("translate", translateTo(point));
  };
  const land = (landing: Wall | null) => {
    if (landing) playHaptic("runOrBlockWallMoved");
    setState((now) => now && { ...now, landing });
  };

  const pickUp = (direction: WallDirection, point: Point, landing: Wall | null) => {
    at.current = point;
    picks.current += 1;
    playSound("runOrBlockWallPicked");
    setState({ id: picks.current, plies: game.plies, direction, landing });
  };

  /** The free place nearest the middle of the board, for a wall picked with the keyboard. */
  const firstFree = (direction: WallDirection): Wall => {
    const middle = (CROSSINGS - 1) / 2;
    const places = Array.from({ length: CROSSINGS * CROSSINGS }, (_, i): Wall => ({ row: Math.floor(i / CROSSINGS), column: i % CROSSINGS, direction }));
    const away = (place: Wall) => Math.hypot(place.row - middle, place.column - middle);
    return places.sort((a, b) => away(a) - away(b)).find((place) => problemOf(place) === null) ?? places[0]!;
  };

  // Picked up: in place before it's first painted, coming out of its box to the finger.
  const heldId = held?.id ?? null;
  useLayoutEffect(() => {
    const node = element.current;
    const area = layer.current;
    if (heldId === null || !node || !area) return;
    const square = area.getBoundingClientRect().width / RUNORBLOCK_CONFIG.size;
    node.style.setProperty("translate", translateBy(at.current, square));
    if (!drag.current) return;
    const from = { x: (box.current.x - at.current.x) * square, y: (box.current.y - at.current.y) * square };
    node.animate([{ transform: `translate(${from.x}px, ${from.y}px)` }, { transform: "none" }], {
      duration: durations.fast,
      easing: easings.out,
    });
  }, [heldId, element, layer]);

  const letGo = (landing: Wall | null) => {
    if (landing && problemOf(landing) === null) {
      const middle = middleOf(landing);
      const square = squarePx();
      setState(null);
      onPlace(landing, { x: (at.current.x - middle.x) * square, y: (at.current.y - middle.y) * square });
      return;
    }
    const id = picks.current;
    const gone = () => setState((now) => (now?.id === id ? null : now));
    setState((now) => now && { ...now, landing: null });
    const back = element.current?.animate([{ translate: translateTo(box.current) }], {
      duration: durations.normal,
      easing: easings.out,
      fill: "forwards",
    });
    if (back) back.onfinish = gone;
    else gone();
  };

  return {
    held,
    problem: held?.landing ? problemOf(held.landing) : null,
    /** A finger down on one of the tray's walls. The surface takes the pointer, so it's followed everywhere. */
    grab(event: PointerEvent<HTMLElement>, direction: WallDirection, surface: HTMLElement | null) {
      if (!enabled || !surface || drag.current !== null || (event.pointerType === "mouse" && event.button !== 0)) return;
      const tray = event.currentTarget.getBoundingClientRect();
      box.current = pointOn(tray.left + tray.width / 2, tray.top + tray.height / 2);
      surface.setPointerCapture(event.pointerId);
      const lift = event.pointerType === "mouse" ? 0 : TOUCH_LIFT;
      drag.current = { pointerId: event.pointerId, plies: game.plies, direction, lift, landing: null };
      const finger = pointOn(event.clientX, event.clientY);
      pickUp(direction, { x: finger.x, y: finger.y - lift }, null);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const now = drag.current;
      if (now?.pointerId !== event.pointerId || now.plies !== game.plies || !enabled) return;
      const finger = pointOn(event.clientX, event.clientY);
      const middle = { x: finger.x, y: finger.y - now.lift };
      moveTo(middle);
      // Over the board goes by the finger, not the wall above it: a finger still on the tray never places one.
      const landing = isOverBoard(finger) ? wallNear(middle, now.direction, now.landing) : null;
      if (sameWall(now.landing, landing)) return;
      now.landing = landing;
      land(landing);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      const now = drag.current;
      if (now?.pointerId !== event.pointerId) return;
      drag.current = null;
      if (enabled && now.plies === game.plies) letGo(now.landing);
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      const now = drag.current;
      if (now?.pointerId !== event.pointerId) return;
      drag.current = null;
      if (enabled && now.plies === game.plies) letGo(null);
    },
    /** The keyboard and screen readers: a press picks a wall onto the board, the arrows move it, a second press places it. */
    press(direction: WallDirection) {
      if (!enabled || drag.current) return;
      if (held?.landing) {
        if (problemOf(held.landing) === null) letGo(held.landing);
        return;
      }
      const landing = firstFree(direction);
      pickUp(direction, middleOf(landing), landing);
    },
    nudge(by: Point) {
      if (!held?.landing || drag.current) return;
      const middle = middleOf(held.landing);
      const landing = wallNear({ x: middle.x + by.x, y: middle.y + by.y }, held.direction);
      moveTo(middleOf(landing));
      land(landing);
    },
    putBack: () => {
      if (held && !drag.current) setState(null);
    },
  };
}
