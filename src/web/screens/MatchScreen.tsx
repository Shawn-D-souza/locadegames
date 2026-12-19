import { clsx } from "clsx";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Seat } from "../../shared/games/types";
import type { ClientMessage, RoomView } from "../../shared/protocol/messages";
import type { PlayerId } from "../../shared/rooms/types";
import { isLive, turnDeadline } from "../../shared/tournament/tournament";
import { TOURNAMENT_CONFIG } from "../../shared/tournament/config";
import type { Tournament, TurnMatch } from "../../shared/tournament/types";
import { Badge } from "../components/Badge";
import type { BoardEnding } from "../components/BoardFrame";
import { Header } from "../components/Header";
import { IconButton } from "../components/IconButton";
import { PillButton } from "../components/PillButton";
import { ScreenLayout } from "../components/ScreenLayout";
import { SeatCard } from "../components/SeatCard";
import { SeatChip } from "../components/SeatChip";
import { SunRays } from "../components/SunRays";
import { WinParticles } from "../components/WinParticles";
import { spacing, layout as sizes } from "../../theme";
import { CLIENT_CONFIG } from "../config";
import type { MatchLayout, MatchLook } from "../games/matchLook";
import type { GameState } from "../../shared/games/registry";
import { useAutoContinue } from "../hooks/useAutoContinue";
import { useElementSize } from "../hooks/useElementSize";
import { useMatchSounds } from "../hooks/useMatchSounds";
import { useNow } from "../hooks/useNow";
import { useScreenHeight } from "../hooks/useScreenHeight";
import { formatClock } from "../utils/arenaText";
import { CELEBRATION_TIMING } from "../utils/celebrationTiming";
import { playerStyle } from "../utils/playerStyle";
import { entrantName } from "../utils/tournamentText";

interface MatchScreenProps {
  room: RoomView;
  tournament: Tournament;
  /** The turn-based game's board, layout and sounds (loaded by the room). */
  look: MatchLook<GameState>;
  match: TurnMatch;
  myId: PlayerId;
  clockOffsetMs: number;
  send(message: ClientMessage): void;
  /** Watchers only: back to the points table (top arrow and bottom button). Players get no header, so nothing distracts from the board. */
  onBack?: () => void;
  /** Called once the match is over and its result has been shown (or on a tap). */
  onContinue?: () => void;
  /** Your own live match: a small ✕ in the corner to quit (the room asks first). */
  onQuit?: () => void;
}

/** How a finished match ended for whoever is looking at it; each gets its own ending. */
type Ending = "win" | "lose" | "draw" | "watch";

/**
 * How wide the column gets for the game's board. A board of small boards gets more room, and in landscape it sits
 * beside the seat cards (stacked), sized to the screen's height so all of it shows.
 */
const LAYOUT_CLASSES: Record<MatchLayout, { column: string; side: string; cards: string; board: string; topBadge: string; sideBadge: string; underBadge: string }> = {
  // Tic-tac-toe: the cards over the board, except on a phone held sideways, where it goes beside them like the bigger boards.
  board: {
    column: "max-w-board flex-col sideways:max-w-content-wide sideways:flex-row sideways:items-center sideways:justify-center",
    side: "sideways:w-board-side sideways:flex-none",
    cards: "grid-cols-2 sideways:grid-cols-1",
    board: "sideways:w-[calc(100dvh-var(--layout-board-reserve))] sideways:min-w-0 sideways:flex-initial",
    // On a laptop the cards reach up to the top row, so the badge goes beside the back button.
    topBadge: "flex left-1/2 -translate-x-1/2 landscape:left-[calc(var(--layout-gutter)+var(--layout-icon-button)+var(--space-3))] landscape:translate-x-0 sideways:hidden",
    sideBadge: "hidden",
    underBadge: "hidden sideways:flex",
  },
  largeBoard: {
    column: "max-w-board-large flex-col landscape:max-w-content-wide landscape:flex-row landscape:items-center landscape:justify-center",
    side: "landscape:w-board-side landscape:flex-none",
    cards: "grid-cols-2 landscape:grid-cols-1",
    board: "landscape:w-[min(var(--layout-board-wide),calc(100dvh-var(--layout-board-reserve)))] landscape:min-w-0 landscape:flex-initial",
    topBadge: "flex left-1/2 -translate-x-1/2 landscape:hidden",
    sideBadge: "hidden landscape:flex sideways:hidden",
    underBadge: "hidden sideways:flex",
  },
  boardAndTray: {
    column: "max-w-run-board-portrait flex-col run-board landscape:max-w-none landscape:flex-row landscape:items-center landscape:justify-center",
    side: "landscape:w-(--run-side) landscape:flex-none",
    cards: "grid-cols-2 landscape:grid-cols-1",
    board: "landscape:flex-none",
    // In landscape the badge goes into the tray's place, with the way back (`watcherSlot`).
    topBadge: "flex left-1/2 -translate-x-1/2 landscape:hidden",
    sideBadge: "hidden",
    underBadge: "hidden",
  },
  // Two boards: the chips on top, the boards centered in the height left (owner: room to breathe, not packed at the top).
  twoBoards: {
    column: "max-w-board-large flex-1 flex-col landscape:max-w-content-wide",
    side: "",
    cards: "grid-cols-2",
    board: "flex flex-1 flex-col justify-center",
    topBadge: "flex left-1/2 -translate-x-1/2 landscape:hidden",
    sideBadge: "hidden",
    underBadge: "hidden",
  },
};

/** Cards beside a board with an empty row above it move down by half that row: a seventh of the board's width (4 in a Row's columns), halved. */
const ROW_ABOVE_CLASSES = "landscape:translate-y-[calc(min(var(--layout-board-wide),100dvh-var(--layout-board-reserve))/14)]";

/** Which layouts stand the cards one over the other beside the board, and when. */
const STACKED: Partial<Record<MatchLayout, "landscape" | "sideways">> = { board: "sideways", largeBoard: "landscape" };

/** A watcher's slim chips in landscape: in the top row between the corner buttons, the badge between them. */
const WATCHED_CHIPS_CLASSES = "landscape:grid-cols-[1fr_auto_1fr] landscape:px-[calc(var(--layout-icon-button)+var(--space-2))]";

/** One 1v1 match: both players side by side (you on the left; the lit card is whose turn, then the winner), then the board. Also used to watch others. */
export function MatchScreen({ look, room, tournament, match, myId, clockOffsetMs, send, onBack, onContinue, onQuit }: MatchScreenProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const layout = LAYOUT_CLASSES[look.layout];
  const [columnRef, column] = useElementSize<HTMLDivElement>();
  const screenHeight = useScreenHeight();
  const live = isLive(match);
  const now = useNow(CLIENT_CONFIG.timerTickMs, live);
  const drawn = match.result === "draw";
  const mySeat = match.players.indexOf(myId);
  const watching = mySeat === -1;
  // You are always the left card; watchers see the higher seed on the left.
  const leftSeat: Seat = watching ? 0 : (mySeat as Seat);
  const rightSeat: Seat = leftSeat === 0 ? 1 : 0;
  // Who must act now: one player, or both at once (Sea Battle's placing). Their cards are lit, and the screen takes
  // their wash (both acting: yours if you're one of them).
  // A board that plays moves out (Sea Battle) says who must act as it shows it; the others act on the game as it is.
  const [shownToMove, setShownToMove] = useState<{ key: string; seats: readonly Seat[] } | null>(null);
  const matchKey = `${tournament.startedAt}:${match.id}`;
  const showToMove = useCallback(
    (seats: readonly Seat[]) =>
      setShownToMove((shown) => (shown?.key === matchKey && shown.seats.join() === seats.join() ? shown : { key: matchKey, seats })),
    [matchKey],
  );
  // A match that ends by a move, on a board that plays moves out (Sea Battle's last ball), still looks live until the
  // board has shown that move: the ending waits for it (never longer than `lastMoveWaitMs`).
  const [seenLive, setSeenLive] = useState({ key: matchKey, live });
  const [holding, setHolding] = useState<string | null>(null);
  if (seenLive.key !== matchKey || seenLive.live !== live) {
    setSeenLive({ key: matchKey, live });
    if (seenLive.key === matchKey && seenLive.live && !live && look.playsMovesOut && match.result !== "forfeit") setHolding(matchKey);
  }
  const lastMoveShown = useCallback(() => setHolding((key) => (key === matchKey ? null : key)), [matchKey]);
  const finishing = !live && holding === matchKey;
  useEffect(() => {
    if (!finishing) return;
    const timer = setTimeout(lastMoveShown, CLIENT_CONFIG.lastMoveWaitMs);
    return () => clearTimeout(timer);
  }, [finishing, lastMoveShown]);
  const looksLive = live || finishing;
  const seatsToMove = shownToMove?.key === matchKey ? shownToMove.seats : look.toMove(match.game);
  const toMove = seatsToMove.map((seat) => match.players[seat]);
  const turnId = toMove.includes(myId) ? myId : (toMove[0] ?? null);
  const turnEndsAt = turnDeadline(tournament, match) - clockOffsetMs;
  const msLeft = turnEndsAt - now;
  const countdown = live && msLeft <= CLIENT_CONFIG.countdownShowMs ? Math.max(0, Math.ceil(msLeft / 1000)) : null;
  // A game with a clock for each player (Chess): each card shows its time left, the mover's running down. When the
  // move's own limit will run out first, its last seconds show instead, marked MOVE.
  const clocks = look.clocks?.(match.game) ?? null;
  const clockOf = (seat: Seat) => {
    if (!clocks) return undefined;
    const moving = live && look.toMove(match.game).includes(seat);
    const left = clocks[seat] - (moving ? Math.max(0, now - (match.turnStartedAt - clockOffsetMs)) : 0);
    if (moving && msLeft < left && msLeft <= CLIENT_CONFIG.clockWarnMs) return { text: `MOVE ${formatClock(msLeft)}`, urgent: true };
    return { text: formatClock(left), urgent: moving && left <= CLIENT_CONFIG.clockWarnMs };
  };
  const leaver = match.result === "forfeit" ? match.players.find((id) => id !== match.winner)! : null;
  const ending: Ending | null = looksLive ? null : drawn ? "draw" : match.winner === myId ? "win" : watching ? "watch" : "lose";
  const endingText: Record<Ending, string> = {
    win: "YOU WIN!",
    lose: "YOU LOST",
    draw: "DRAW!",
    watch: `${entrantName(tournament, match.winner ?? match.players[0])} WINS!`,
  };
  // Points this result earned you, in a tournament (a one-match game has no table, so no points).
  const myPoints =
    ending === null || ending === "watch" || tournament.totalRounds === 1
      ? null
      : drawn
        ? TOURNAMENT_CONFIG.drawPoints
        : ending === "win"
          ? TOURNAMENT_CONFIG.winPoints
          : 0;
  const boardEnding: BoardEnding | null = ending && {
    tone: ending,
    label: endingText[ending],
    points: myPoints,
    detail: leaver !== null ? `${entrantName(tournament, leaver)} quit` : (look.endDetail?.(match.game) ?? null),
    winnerId: match.winner,
  };
  // The result stays a moment, then the room moves on; a tap anywhere skips the wait.
  useAutoContinue(!looksLive, CLIENT_CONFIG.resultShowMs, onContinue);
  useMatchSounds({
    matchKey,
    game: match.game,
    look,
    ending,
    leaver,
    yourTurn: live && toMove.includes(myId),
    viewer: watching ? null : (mySeat as Seat),
    countdown: live && toMove.includes(myId) ? countdown : null,
  });

  // The pieces on the cards react on your phone: your piece jumps for joy or droops; a draw makes both shrug.
  const pieceMotion = (id: PlayerId) =>
    ending === "draw" && !watching ? "shrug" : id !== myId ? null : ending === "win" ? "hop" : ending === "lose" ? "droop" : null;

  const card = (seat: Seat) => {
    const id = match.players[seat];
    const player = room.players.find((p) => p.id === id);
    // Live: who must act. Over: the winner (nobody after a draw).
    const active = looksLive ? toMove.includes(id) : id === match.winner;
    const seated = { id, name: entrantName(tournament, id), connected: player?.connected ?? false };
    if (look.cards === "slim") {
      return (
        <SeatChip
          player={seated}
          isYou={id === myId}
          active={active}
          countdown={live && active ? countdown : null}
          celebrate={ending === "win" && id === myId}
          defeated={ending === "lose" && id === myId}
        />
      );
    }
    return (
      <SeatCard
        player={seated}
        piece={look.Piece ? <look.Piece seat={seat} viewer={watching ? null : (mySeat as Seat)} className="size-full" /> : undefined}
        isYou={id === myId}
        active={active}
        countdown={live && active ? countdown : null}
        clock={clockOf(seat)}
        stock={look.stock && { count: look.stock.count(match.game, seat), view: <look.stock.View game={match.game} seat={seat} /> }}
        stacked={STACKED[look.layout]}
        celebrate={ending === "win" && id === myId}
        defeated={ending === "lose" && id === myId}
        pieceMotion={pieceMotion(id)}
      />
    );
  };

  // Watching someone else's live match: back + settings in the screen's corners and a WATCHING LIVE badge between them
  // (in landscape over the stacked cards, or under the board on a phone held sideways), in the places a player's ✕ has, so every board fits the screens it fits for
  // players and nothing moves when they go at the end.
  const watchingLive = looksLive && watching && onBack;
  // Its place stays through the ending (hidden), so the page never gets shorter under a watcher who scrolled to it.
  const toScores = watching ? (
    <PillButton fullWidth variant="deep" onClick={onBack} className={watchingLive ? undefined : "invisible"}>
      BACK TO SCORES
    </PillButton>
  ) : undefined;
  const liveBadge = (
    <Badge tone="ink" className="self-center">
      <span className="size-2 animate-live rounded-pill bg-coral" />
      WATCHING LIVE
    </Badge>
  );
  const hasTray = look.layout === "boardAndTray";
  // Slim chips (Sea Battle) share the top row with the corner buttons: a watcher's in landscape only, between both.
  const slim = look.cards === "slim";

  return (
    // A draw has no color: the plain dot grid says nobody won.
    // Slim chips start at the top, beside the corner ✕, so a tall board gets the screen's height.
    <ScreenLayout
      centered={look.cards === "full"}
      header={watchingLive ? <Header onBack={onBack} backLabel="Back to scores" corners /> : undefined}
      below={toScores && !hasTray ? { over: (screenHeight - column.height) / 2 >= sizes.tap + sizes.gutter + spacing[3], view: toScores } : undefined}
      wash={(drawn && !looksLive) || (looksLive && turnId === null) ? undefined : playerStyle(looksLive ? turnId! : match.winner!)}
      wide={hasTray ? "full" : true}
      onTap={!looksLive ? onContinue : undefined}
    >
      {ending === "win" && (
        <WinParticles
          board={boardRef}
          line={look.winningLine(match.game)}
          colorId={myId}
          lineAt={CELEBRATION_TIMING.lineAt}
          celebrateAt={CELEBRATION_TIMING.celebrateAt}
        />
      )}
      {/* Above the match column, which a tall board (Sea Battle) stretches up under it. */}
      {live && onQuit && (
        <div className="fixed top-4 left-4 z-raised">
          <IconButton icon="close" label="Quit match" onClick={onQuit} />
        </div>
      )}
      {watchingLive && <div className={clsx("absolute top-4 h-icon-button items-center", layout.topBadge)}>{liveBadge}</div>}
      {/* Players keep room under the corner ✕ in portrait (on a small phone it would sit on their card), for the whole match so nothing moves when it goes. */}
      <div
        ref={columnRef}
        className={clsx(
          "isolate flex w-full items-stretch gap-4",
          layout.column,
          slim ? watching && "portrait:pt-[calc(var(--layout-icon-button)+var(--space-3))]" : "portrait:pt-[calc(var(--layout-icon-button)+var(--space-1))]",
        )}
      >
        <div className={clsx("relative flex flex-col items-stretch gap-4", layout.side, look.rowAbove && ROW_ABOVE_CLASSES)}>
          {watchingLive && <div className={clsx("absolute inset-x-0 bottom-full mb-4 justify-center", layout.sideBadge)}>{liveBadge}</div>}
          {/* Slim chips share the top row with the corner ✕ (players), so the board gets the height. */}
          <div className={clsx("grid gap-3", layout.cards, slim && (watching ? WATCHED_CHIPS_CLASSES : "pl-[calc(var(--layout-icon-button)+var(--space-2))]"))}>
            {card(leftSeat)}
            {slim && watching && <div className={clsx("hidden items-center landscape:flex", !watchingLive && "invisible")}>{liveBadge}</div>}
            {card(rightSeat)}
          </div>
        </div>
        {/* Your win: sun rays turn behind the board and the cards, in your color (the column is its own stacking layer). */}
        <div className={clsx("relative", layout.board)} style={ending === "win" ? playerStyle(myId) : undefined}>
          {ending === "win" && <SunRays />}
          {watchingLive && <div className={clsx("absolute inset-x-0 top-full mt-1 justify-center", layout.underBadge)}>{liveBadge}</div>}
          <look.Board
            // A fresh board per match, so nothing it keeps (Sea Battle's fleet being placed) carries over.
            key={matchKey}
            ref={boardRef}
            game={match.game}
            seatColors={match.players}
            seatNames={[entrantName(tournament, match.players[0]), entrantName(tournament, match.players[1])]}
            playableSeat={live && !watching ? (mySeat as Seat) : null}
            viewerSeat={watching ? null : (mySeat as Seat)}
            turnEndsAt={turnEndsAt}
            celebrate={ending === "win"}
            ending={boardEnding}
            tagLandsAtMs={CELEBRATION_TIMING.celebrateAt}
            onPlay={(move) => send({ type: "move", move })}
            watcherSlot={
              hasTray && watchingLive ? (
                <div className="flex w-full flex-col items-stretch gap-3">
                  <div className="self-center portrait:hidden">{liveBadge}</div>
                  {toScores}
                </div>
              ) : undefined
            }
            onShownToMove={showToMove}
            onLastMoveShown={lastMoveShown}
          />
        </div>
      </div>
    </ScreenLayout>
  );
}
