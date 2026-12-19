import { clsx } from "clsx";
import { useEffect, useState } from "react";
import { applyMove, createGame } from "../../shared/games/runorblock/rules";
import type { RunOrBlockState } from "../../shared/games/runorblock/types";
import type { RoomView } from "../../shared/protocol/messages";
import { currentRound, startTournament } from "../../shared/tournament/tournament";
import type { TurnMatch } from "../../shared/tournament/types";
import { useMatchLook } from "../games/matchLooks";
import { MatchScreen } from "../screens/MatchScreen";

type Outcome = "win" | "lose" | "draw" | "watch";
const OUTCOMES: readonly Outcome[] = ["win", "lose", "draw", "watch"];
/** The last move lands this long after the board shows. */
const LAST_MOVE_AT_MS = 900;
const NAMES = ["Brave Otter", "Calm Koala"];

/** One move before the end: you (seat 0) about to win, or the other player. */
function before(outcome: Outcome): RunOrBlockState {
  return {
    ...createGame(0),
    pawns: outcome === "lose" ? [21, 67] : [12, 58],
    turn: outcome === "lose" ? 1 : 0,
    wallsLeft: [6, 7],
    walls: [
      { row: 2, column: 3, direction: "across", seat: 1 },
      { row: 4, column: 1, direction: "down", seat: 0 },
      { row: 5, column: 4, direction: "across", seat: 0 },
      { row: 3, column: 6, direction: "down", seat: 1 },
      { row: 5, column: 6, direction: "across", seat: 0 },
      { row: 1, column: 1, direction: "across", seat: 1 },
      { row: 6, column: 2, direction: "across", seat: 0 },
    ],
  };
}

function after(outcome: Outcome): RunOrBlockState {
  const game = before(outcome);
  const seat = outcome === "lose" ? 1 : 0;
  const played = applyMove(game, seat, { kind: "run", to: outcome === "lose" ? 76 : outcome === "draw" ? 13 : 3 });
  if (!played.ok) throw new Error("the last move isn't allowed");
  return outcome === "draw" ? { ...played.state, isDraw: true } : played.state;
}

function Stage({ outcome, points }: { outcome: Outcome; points: boolean }) {
  const look = useMatchLook("runorblock");
  const [over, setOver] = useState(false);
  const [now] = useState(() => Date.now());
  useEffect(() => {
    if (!look) return;
    const timer = setTimeout(() => setOver(true), LAST_MOVE_AT_MS);
    return () => clearTimeout(timer);
  }, [look]);
  if (!look) return null;
  const seeds = NAMES.map((name, id) => ({ id, name, trophies: 0, joinOrder: id }));
  const tournament = { ...startTournament("runorblock", seeds, now, 1), totalRounds: points ? 2 : 1 };
  const match: TurnMatch = {
    ...(currentRound(tournament).matches[0] as TurnMatch),
    players: [0, 1],
    game: over ? after(outcome) : before(outcome),
    result: over ? (outcome === "draw" ? "draw" : "win") : null,
    winner: over && outcome !== "draw" ? (outcome === "lose" ? 1 : 0) : null,
  };
  const room: RoomView = {
    code: "111111",
    phase: "playing" as RoomView["phase"],
    hostId: 0,
    players: NAMES.map((name, id) => ({ id, name, connected: true, trophies: 0, suggestion: null })),
    tournament,
    arena: null,
    party: null,
    serverNow: now,
  };
  return <MatchScreen look={look} room={room} tournament={tournament} match={match} myId={outcome === "watch" ? 2 : 0} clockOffsetMs={0} send={() => undefined} {...(outcome === "watch" ? { onBack: () => undefined } : { onQuit: () => undefined })} />;
}

const BUTTON_CLASSES = "rounded-control border-thin border-ink px-3 py-2 font-display text-caption";

/** Dev-only: `?preview=runorblock-ending` plays Run or Block's ending on the real match screen, as often as you like. */
export function RunOrBlockEndingPreview() {
  const [outcome, setOutcome] = useState<Outcome>("win");
  const [points, setPoints] = useState(false);
  const [take, setTake] = useState(0);
  const replay = () => setTake((n) => n + 1);
  return (
    <>
      <Stage key={`${take} ${outcome} ${points}`} outcome={outcome} points={points} />
      <div className="fixed inset-x-0 bottom-2 z-devTool flex flex-wrap justify-center gap-1">
        {OUTCOMES.map((option) => (
          <button key={option} type="button" className={clsx(BUTTON_CLASSES, option === outcome ? "bg-ink text-white" : "bg-white")} onClick={() => setOutcome(option)}>
            {option.toUpperCase()}
          </button>
        ))}
        <button type="button" className={clsx(BUTTON_CLASSES, points ? "bg-ink text-white" : "bg-white")} onClick={() => setPoints(!points)}>
          +2
        </button>
        <button type="button" className={clsx(BUTTON_CLASSES, "bg-waiting")} onClick={replay}>
          REPLAY
        </button>
      </div>
    </>
  );
}
