import { defineHaptics } from "../../haptics/definition";

/** A wall ticks from gap to gap like a picker; a run lands with some weight, a wall with more. The other player's are a step lighter. */
export const RUNORBLOCK_HAPTICS = defineHaptics({
  runOrBlockWallMoved: { about: "The wall you're holding would go in another gap now.", pulses: [{ at: 0, level: "selection" }] },
  runOrBlockYouRan: { about: "Your pawn lands on the square you ran to.", pulses: [{ at: 0, level: "medium" }] },
  runOrBlockYouBlocked: { about: "Your wall drops into place.", pulses: [{ at: 0, level: "heavy" }] },
  runOrBlockOpponentRan: { about: "The other player's pawn ran: your turn.", pulses: [{ at: 0, level: "light" }] },
  runOrBlockOpponentBlocked: { about: "The other player placed a wall: your turn.", pulses: [{ at: 0, level: "medium" }] },
});
