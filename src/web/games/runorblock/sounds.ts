import type { PlayedMove } from "../../../shared/games/runorblock/types";
import { columnOf, rowOf } from "../../../shared/games/runorblock/rules";
import { defineSounds } from "../../sound/definition";
import { thump, woodTap } from "../../sound/kit";
import type { SoundName } from "../../sound/soundBook";

/** A wooden pawn on a wooden board, and wooden walls slotting into its grooves. */
export const RUNORBLOCK_SOUNDS = defineSounds({
  runOrBlockRun: {
    about: "A pawn runs one square and sets down: one light wooden tock. Take = played in turn, so repeats don't sound stamped out.",
    level: "event",
    room: 0.1,
    variants: 3,
    render(mix, take) {
      mix.add(woodTap(mix, { hz: 620 + take * 40, decay: 0.026, hardness: 0.4 }));
    },
  },
  runOrBlockJump: {
    about: "A pawn jumps over the other one: a tap on its head, then a higher tock as it lands.",
    level: "event",
    room: 0.12,
    render(mix) {
      mix.add(woodTap(mix, { hz: 820, decay: 0.02, hardness: 0.6 }), { gain: 0.7 });
      mix.add(woodTap(mix, { hz: 1_040, decay: 0.03, hardness: 0.5 }), { at: 0.085 });
    },
  },
  runOrBlockWallPicked: {
    about: "You pick up a wall: a small dry wooden click.",
    level: "event",
    room: 0.08,
    render(mix) {
      mix.add(woodTap(mix, { hz: 1_150, decay: 0.012, hardness: 0.6 }), { gain: 0.6 });
    },
  },
  runOrBlockWallPlaced: {
    about: "A wall drops into its groove: a click as it goes in, then the solid knock of it hitting home.",
    level: "event",
    room: 0.14,
    render(mix) {
      mix.add(woodTap(mix, { hz: 900, decay: 0.014, hardness: 0.8 }), { gain: 0.5 });
      mix.add(thump(mix, { hz: 130, decay: 0.07, box: 360 }), { at: 0.035 });
      mix.add(woodTap(mix, { hz: 430, decay: 0.04, hardness: 0.6 }), { at: 0.035, gain: 0.7 });
    },
  },
});

/** The sound of a move: a wall, a run, or a jump over the other pawn (it lands more than one step away). */
export function moveSound(move: PlayedMove): { sound: SoundName } {
  if (move.kind === "block") return { sound: "runOrBlockWallPlaced" };
  const steps = Math.abs(rowOf(move.to) - rowOf(move.from)) + Math.abs(columnOf(move.to) - columnOf(move.from));
  return { sound: steps > 1 ? "runOrBlockJump" : "runOrBlockRun" };
}
