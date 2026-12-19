import type { GameId } from "../../shared/games/catalog";
import { CARROM_SOUNDS } from "../games/carrom/sounds";
import { CHECKERS_SOUNDS } from "../games/checkers/sounds";
import { CHESS_SOUNDS } from "../games/chess/sounds";
import { DICE_SOUNDS } from "../games/dice/sounds";
import { DOTSBOXES_SOUNDS } from "../games/dotsboxes/sounds";
import { MEMORY_SOUNDS } from "../games/memory/sounds";
import { DOTSCLASH_SOUNDS } from "../games/dotsclash/sounds";
import { FOURINAROW_SOUNDS } from "../games/fourinarow/sounds";
import { HEADCRASH_SOUNDS } from "../games/headcrash/sounds";
import { LUDO_SOUNDS } from "../games/ludo/sounds";
import { POOL_SOUNDS } from "../games/pool/sounds";
import { RUNORBLOCK_SOUNDS } from "../games/runorblock/sounds";
import { SEABATTLE_SOUNDS } from "../games/seabattle/sounds";
import { SNAKESLADDERS_SOUNDS } from "../games/snakesladders/sounds";
import { TERRITORY_SOUNDS } from "../games/territory/sounds";
import { TICTACTOE_SOUNDS } from "../games/tictactoe/sounds";
import { ULTIMATE_SOUNDS } from "../games/ultimate/sounds";
import type { SoundDefinition } from "./definition";
import { ENDING_SOUNDS } from "./library/endingSounds";
import { INTERFACE_SOUNDS } from "./library/interfaceSounds";
import { PLAYING_SOUNDS } from "./library/playingSounds";
import { ROOM_SOUNDS } from "./library/roomSounds";

/**
 * Each game's own sounds, fetched only when that game is played. A new game adds its `games/<game>/sounds.ts` here, and in
 * `SOUNDS`. Sounds two games share (the die) are in both.
 */
export const GAME_SOUNDS = {
  tictactoe: TICTACTOE_SOUNDS,
  ultimate: ULTIMATE_SOUNDS,
  fourinarow: FOURINAROW_SOUNDS,
  checkers: CHECKERS_SOUNDS,
  chess: CHESS_SOUNDS,
  runorblock: RUNORBLOCK_SOUNDS,
  seabattle: SEABATTLE_SOUNDS,
  headcrash: HEADCRASH_SOUNDS,
  territory: TERRITORY_SOUNDS,
  dotsclash: DOTSCLASH_SOUNDS,
  dotsboxes: DOTSBOXES_SOUNDS,
  memory: MEMORY_SOUNDS,
  snakesladders: { ...SNAKESLADDERS_SOUNDS, ...DICE_SOUNDS },
  ludo: { ...LUDO_SOUNDS, ...DICE_SOUNDS },
  pool: POOL_SOUNDS,
  carrom: CARROM_SOUNDS,
} as const satisfies Record<GameId, Record<string, SoundDefinition>>;

/** Sounds every visit needs, in the order they get made in the background: what's needed soonest first, the big endings last. */
const PLATFORM_SOUNDS = {
  ...INTERFACE_SOUNDS,
  ...ROOM_SOUNDS,
  ...PLAYING_SOUNDS,
  ...ENDING_SOUNDS,
};

export const SOUNDS = {
  ...PLATFORM_SOUNDS,
  ...TICTACTOE_SOUNDS,
  ...ULTIMATE_SOUNDS,
  ...FOURINAROW_SOUNDS,
  ...CHECKERS_SOUNDS,
  ...CHESS_SOUNDS,
  ...RUNORBLOCK_SOUNDS,
  ...SEABATTLE_SOUNDS,
  ...HEADCRASH_SOUNDS,
  ...TERRITORY_SOUNDS,
  ...DOTSCLASH_SOUNDS,
  ...DOTSBOXES_SOUNDS,
  ...MEMORY_SOUNDS,
  ...SNAKESLADDERS_SOUNDS,
  ...LUDO_SOUNDS,
  ...POOL_SOUNDS,
  ...CARROM_SOUNDS,
  ...DICE_SOUNDS,
};

/** The plain name of any sound; a typo is a compile error. */
export type SoundName = keyof typeof SOUNDS;

/** One sound placed in a sequence of them: a whole moment, timed to its animation. */
export interface SoundStep {
  sound: SoundName;
  /** Ms from the start of the sequence. */
  at: number;
  /** Which take; left out, takes play in turn. */
  variant?: number;
  /** 0 … 1, on top of the sound's own level. */
  volume?: number;
}

/** Where a loop is heading: its volume and rate (1 is as made; above is faster and higher), reached in `inSeconds` from now. */
export interface LoopPoint {
  inSeconds: number;
  volume: number;
  rate: number;
}

export const soundDefinition = (name: SoundName): SoundDefinition => SOUNDS[name];
export const SOUND_NAMES = Object.keys(SOUNDS) as SoundName[];
export const PLATFORM_SOUND_NAMES = Object.keys(PLATFORM_SOUNDS) as SoundName[];
export const gameSoundNames = (game: GameId) => Object.keys(GAME_SOUNDS[game]) as SoundName[];
