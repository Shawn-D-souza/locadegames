import { CARROM_CONFIG } from "./carrom/config";
import { CHECKERS_CONFIG } from "./checkers/config";
import { CHESS_CONFIG } from "./chess/config";
import { DOTSBOXES_CONFIG } from "./dotsboxes/config";
import { DOTSCLASH_CONFIG } from "./dotsclash/config";
import { FOURINAROW_CONFIG } from "./fourinarow/config";
import { HEADCRASH_CONFIG } from "./headcrash/config";
import { LUDO_CONFIG } from "./ludo/config";
import { MEMORY_CONFIG } from "./memory/config";
import { POOL_CONFIG } from "./pool/config";
import { RUNORBLOCK_CONFIG } from "./runorblock/config";
import { SEABATTLE_CONFIG } from "./seabattle/config";
import { SNAKESLADDERS_CONFIG } from "./snakesladders/config";
import { TERRITORY_CONFIG } from "./territory/config";
import { TICTACTOE_CONFIG } from "./tictactoe/config";
import { ULTIMATE_CONFIG } from "./ultimate/config";

interface BaseGameInfo {
  id: string;
  name: string;
  /** Fewest players in the room needed to start it. */
  minPlayers: number;
  /** Most players it takes, when fewer than a full room (Pool, Carrom: 4); the host can't start it with more in the room. */
  maxPlayers?: number;
}

/** A 1v1 turn-based game: with more players in the room it becomes a Swiss-style tournament (points, no knockouts). */
export interface TurnGameInfo extends BaseGameInfo {
  format: "tournament";
  play: "turns";
  turnTimeMs: number;
}

/** A 1v1 real-time game: the same tournament, each match played live (the server runs it in memory, like an arena match). */
export interface LiveGameInfo extends BaseGameInfo {
  format: "tournament";
  play: "live";
}

export type TournamentGameInfo = TurnGameInfo | LiveGameInfo;

/** A real-time game: everyone in the room plays one match together in one arena. */
export interface ArenaGameInfo extends BaseGameInfo {
  format: "arena";
}

/** A turn-based game everyone in the room plays together on one board, taking turns (not 1v1, so no tournament). */
export interface PartyGameInfo extends BaseGameInfo {
  format: "party";
  turnTimeMs: number;
}

export type GameInfo = TournamentGameInfo | ArenaGameInfo | PartyGameInfo;

/** Every game the platform offers, in the order the room lists them (the room then moves tournaments and games it can't start lower: `orderGames`). */
export const GAMES = [
  {
    id: "dotsclash",
    name: "Dots Clash",
    minPlayers: DOTSCLASH_CONFIG.minPlayers,
    format: "party",
    turnTimeMs: DOTSCLASH_CONFIG.turnTimeMs,
  },
  {
    id: "runorblock",
    name: "Run or Block",
    minPlayers: 2,
    format: "tournament",
    play: "turns",
    turnTimeMs: RUNORBLOCK_CONFIG.turnTimeMs,
  },
  {
    id: "fourinarow",
    name: "4 in a Row",
    minPlayers: 2,
    format: "tournament",
    play: "turns",
    turnTimeMs: FOURINAROW_CONFIG.turnTimeMs,
  },
  {
    id: "seabattle",
    name: "Sea Battle",
    minPlayers: 2,
    format: "tournament",
    play: "turns",
    turnTimeMs: SEABATTLE_CONFIG.turnTimeMs,
  },
  {
    id: "territory",
    name: "Territory",
    minPlayers: TERRITORY_CONFIG.minPlayers,
    format: "arena",
  },
  {
    id: "headcrash",
    name: "Head Crash",
    minPlayers: HEADCRASH_CONFIG.minPlayers,
    format: "tournament",
    play: "live",
  },
  {
    id: "dotsboxes",
    name: "Dots & Boxes",
    minPlayers: DOTSBOXES_CONFIG.minPlayers,
    format: "party",
    turnTimeMs: DOTSBOXES_CONFIG.turnTimeMs,
  },
  {
    id: "pool",
    name: "Pool",
    minPlayers: POOL_CONFIG.minPlayers,
    maxPlayers: POOL_CONFIG.maxPlayers,
    format: "party",
    turnTimeMs: POOL_CONFIG.turnTimeMs,
  },
  {
    id: "ludo",
    name: "Ludo",
    minPlayers: LUDO_CONFIG.minPlayers,
    format: "party",
    turnTimeMs: LUDO_CONFIG.turnTimeMs,
  },
  {
    id: "checkers",
    name: "Checkers",
    minPlayers: 2,
    format: "tournament",
    play: "turns",
    turnTimeMs: CHECKERS_CONFIG.turnTimeMs,
  },
  {
    id: "memory",
    name: "Memory",
    minPlayers: MEMORY_CONFIG.minPlayers,
    format: "party",
    turnTimeMs: MEMORY_CONFIG.turnTimeMs,
  },
  {
    id: "carrom",
    name: "Carrom",
    minPlayers: CARROM_CONFIG.minPlayers,
    maxPlayers: CARROM_CONFIG.maxPlayers,
    format: "party",
    turnTimeMs: CARROM_CONFIG.turnTimeMs,
  },
  {
    id: "snakesladders",
    name: "Snakes & Ladders",
    minPlayers: SNAKESLADDERS_CONFIG.minPlayers,
    format: "party",
    turnTimeMs: SNAKESLADDERS_CONFIG.turnTimeMs,
  },
  {
    id: "chess",
    name: "Chess",
    minPlayers: 2,
    format: "tournament",
    play: "turns",
    // The longest a turn can be; each turn's own is the mover's clock if less is left on it (the game's `turnTimeMs`).
    turnTimeMs: CHESS_CONFIG.moveLimitMs,
  },
  {
    id: "tictactoe",
    name: "Tic-tac-toe",
    minPlayers: 2,
    format: "tournament",
    play: "turns",
    turnTimeMs: TICTACTOE_CONFIG.turnTimeMs,
  },
  {
    id: "ultimate",
    name: "Ultimate Tic-tac-toe",
    minPlayers: 2,
    format: "tournament",
    play: "turns",
    turnTimeMs: ULTIMATE_CONFIG.turnTimeMs,
  },
] as const satisfies readonly GameInfo[];

type CatalogEntry = (typeof GAMES)[number];
export type GameId = CatalogEntry["id"];
export type TournamentGameId = Extract<CatalogEntry, { format: "tournament" }>["id"];
export type TurnGameId = Extract<CatalogEntry, { play: "turns" }>["id"];
export type LiveGameId = Extract<CatalogEntry, { play: "live" }>["id"];
export type ArenaGameId = Extract<CatalogEntry, { format: "arena" }>["id"];
export type PartyGameId = Extract<CatalogEntry, { format: "party" }>["id"];

export function isGameId(value: unknown): value is GameId {
  return GAMES.some((game) => game.id === value);
}

export function getGame(id: GameId): GameInfo {
  return GAMES.find((game) => game.id === id)!;
}

export function isTournamentGame(id: GameId): id is TournamentGameId {
  return getGame(id).format === "tournament";
}

/** Whether a tournament game's matches are played live (real time) rather than turn by turn. */
export function isLiveGame(id: GameId): id is LiveGameId {
  const game = getGame(id);
  return game.format === "tournament" && game.play === "live";
}

export function getTurnGame(id: TurnGameId): TurnGameInfo {
  return getGame(id) as TurnGameInfo;
}

export function isPartyGame(id: GameId): id is PartyGameId {
  return getGame(id).format === "party";
}

export function getPartyGame(id: PartyGameId): PartyGameInfo {
  return getGame(id) as PartyGameInfo;
}
