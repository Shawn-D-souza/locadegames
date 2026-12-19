# Run or Block

Format: **tournament** (Swiss-style, 1v1 matches; see the tournament rules in [`CLAUDE.md`](../../CLAUDE.md)). Catalog id `runorblock`, 2+ players.

Two pawns race to opposite sides of the board. Every turn is one choice: run a square, or block the other with a wall. The name is the rule (owner's pick).

> This doc is Run or Block's source of truth: rules, owner decisions, how it works, its look and its files. Platform-wide rules, the tournament and the room flow are in [`CLAUDE.md`](../../CLAUDE.md); the shared visual language is in [`DESIGN.md`](../../DESIGN.md). Update this doc in the same change whenever something about the game changes.

---

## Rules (owner decisions unless marked)

- **The classic pawns-and-walls rules** (owner decision: those of Quoridor, not the 1975 Blockade with two pawns and a forced wall each turn). Our own name and look; never use either of those names for the game.
- **9 × 9 board, one pawn each**, starting in the middle of its own side. **10 walls each.**
- **A turn is one thing:** run one square (forward, back or sideways, never diagonally), or place a wall.
- **Walls** are two squares long and go in the gaps between squares, lying across or standing up. They can't overlap or cross (they may touch), never move, and stop both players.
- **A last way always stays open:** a wall that would leave either pawn no way to its far side can't be placed. Pawns don't count as being in the way.
- **Jumping:** next to the other pawn, you jump straight over it. With a wall or the board's edge right behind it, you step to either side of it instead.
- **Winning:** the first pawn on any square of the far row.
- **Draw** (owner decision: 5 times, not 3, which came up too easily): the same position, with the same player to move, a fifth time. A wall starts the count again.
- **30 s a turn** (shown in the plan the owner agreed to). When it runs out, **your pawn runs one square along its shortest way** (forward first when ways are equally long), so a match always ends even if both players leave.
- **Seats:** seat 0 starts at the bottom and moves first. Who that is follows Fair starts (CLAUDE.md).

## Numbers (`src/shared/games/runorblock/config.ts`)

`size` 9, `wallsEach` 10, `repetitions` 5, `turnTimeMs` 30 000. Squares are numbered row by row from the top: `row × 9 + column`. A wall is named by the crossing its middle sits on (`row`, `column` 0–7: the bottom-right corner of that square) and its `direction` (`across` / `down`). A run slides for `durations.normal`.

## How it works

- **A move** on the wire is `{ kind: "run", to }` or `{ kind: "block", wall }`, checked by `applyMove`.
- **A last way** is checked by a search outward from each goal row (`distancesToGoal`), which also gives the timeout its shortest run. It runs on the server once per wall and on the phone as a wall is moved.
- **There is always a run:** a pawn that can't move at all would be shut in with the other by walls, which the last-way rule forbids (tested over random games), so no passing is needed.
- **Your own move shows at once:** the board plays it with the same rules until the server's state arrives. Each move is heard and felt once.
- **Your view:** the board is turned round on the second seat's phone, so everyone runs up their own screen (watchers see the first seat's side).
- **Running:** tap a square with a dot (filled with your color, owner decision: they need it, so people see where to tap). The ball slides there, a jump the same way and just as quickly (owner decision: a jump that lifted off the board was tried and felt slower).
- **Blocking** (`useWallDrag`; owner decision: **one drag, no buttons**): pick up one of the tray's two walls (the way it lies is chosen there), drag it over the board and let go: it's placed and your turn is over. It stays with the finger, a little above it so it's in sight, while a faint wall shows the gap it will go in; let go, it slides in. **Let go off the board, or where it can't go, and it returns to its box, still your turn.** Where it can't go, the faint wall is grey and dashed and a tag over the tray says why. A tap on the board only ever runs. With a keyboard: Enter on a tray wall puts it on the board, the arrows move it, Enter places it, Escape takes it back.

## Cost (free tier)

Like the other turn-based games: each move is one WebSocket message and one SQLite row write, and nothing runs between turns. The state is at most a few KB of JSON (20 walls). Not measured yet.

## Look

- **Layout:** the platform's big seat cards (owner decision: like Checkers and Chess, not at the screen's top edge) with each player's ball, name and walls left (ten little walls in a white box, used ones gone pale, and the number just right of it, the two centered together; owner picks, tried against a number, words, bricks and walls along the board's edge), the board, then the tray (all sized from the board's width: `--run-board`, the `run-board` utility). On short screens (`short:`) the cards are slimmer, the ball small beside the name. In landscape (laptops, tablets and phones held sideways) the cards stand left of the board and the tray, then the result, right of it, in equal columns, so the board is in the middle. Every size from a 320 px phone to a large monitor fits without scrolling. **Watching** uses the same places: back and settings in the corners, `BACK TO SCORES` where a player's tray is (`watcherSlot`), so it fits the same screens and nothing moves when they go at the end.
- **Tray:** two square buttons in the middle with a little room between them (owner pick, tried against two filling the board's width), their walls as big as on the board, so what you pick up is what you place. They fade when it isn't your turn or you have no walls left.
- **Board** (owner approved): the shared white outlined card; faint indigo squares with narrow white gaps where the walls go, the same gap round the board's edge. The far row each player runs to is washed in their color (owner decision), so everyone sees where each pawn is heading.
- **Pawns are balls** (owner decision: the logo's pawn looked like chess) in the player's color, about 85% of their square. **Yours is shiny** (a small oval reflection near its edge), **the opponent's has a ring and no reflection** (owner pick, tried in the game against other shapes, reflections and marks), so they differ by more than color. Watching, the second seat's has the ring. **Walls** are in their owner's color with an ink outline, about 8 px thick on a phone (owner pick, tried against 10 and 7).
- **No text under the board** (owner decision): the lit card and the filled squares say it's your turn. Only a wall held where it can't go brings up a short tag over the tray, `WALL IN THE WAY` (it would overlap or cross one) or `NO WAY OUT` (it would close a player's last way; owner wording).
- **Endings** are the platform's, with no win line (the gaps fill with the winner's color and the winning ball jumps), except that **everything stays straight and in line** (owner decision): the result is a straight bar exactly where the tray was, as wide as the board, the same place for a win, a loss and a draw, so it never covers the winning ball; the winner's card keeps its size and its crown sits straight. A draw says `Same position 5 times`.
- **Tile art:** the board drawn small (5 × 5): the two balls facing each other, three walls in the way, the far rows in their colors.

## Sound

`sounds.ts`, wood on wood: a light tock for a run (three takes), a tap and a higher tock for a jump, a small click as you pick up a wall, and a solid knock as one is placed. Owner approved.

## Haptics

`haptics.ts`: a `selection` tick from gap to gap, `medium` for your run, `heavy` for your wall; the other player's are a step lighter. Watchers feel none, and the move that ends the match lands into the ending's thump. iPhones tick on a tap on a square or a button; not on the tray's walls, which are held.

---

## Files

| Path | Purpose |
|---|---|
| `src/shared/games/runorblock/config.ts` | Board size, walls, repetition, turn time |
| `src/shared/games/runorblock/types.ts` | Walls, moves, state |
| `src/shared/games/runorblock/rules.ts` | Pure rules: runs and jumps (`runsFrom`), where walls can go (`wallProblem`), ways to the goal (`distancesToGoal`), `applyMove`, the timeout's run (`shortestRun`), reading a move off the wire |
| `src/shared/games/runorblock/game.ts` | `MatchGame` adapter |
| `src/web/games/runorblock/look.ts` | Its look on the match screen |
| `src/web/games/runorblock/RunOrBlockBoard.tsx` | The whole game under the cards: board, tray; your own move shown at once; each move's sound and feel |
| `src/web/games/runorblock/useWallDrag.ts` | The wall being placed: picked up, dragged, let go (placed, or back to its box), the keyboard |
| `src/web/games/runorblock/Ball.tsx` | A player's ball: shiny, or ringed (the opponent's) |
| `src/web/games/runorblock/WallPiece.tsx` | One wall: placed, held, where it would land, or refused |
| `src/web/games/runorblock/WallsLeft.tsx` | A player's walls left, on their card |
| `src/web/games/runorblock/BallPiece.tsx` | A player's ball, on their card |
| `src/web/games/runorblock/WallTray.tsx` | The two walls to drag |
| `src/web/games/runorblock/view.ts` | Squares and walls to places on screen, turned round for the second seat |
| `src/web/games/runorblock/RunOrBlockArt.tsx` | Tile art |
| `src/web/games/runorblock/sounds.ts`, `haptics.ts` | Its sounds and feels |
| `src/web/preview/RunOrBlockEndingPreview.tsx` | Dev only: `?preview=runorblock-ending` plays the ending (win, lose, draw, watching, with points) on the real match screen |
| `tests/runorblock.test.ts` | Rules (walls, jumps, last ways, winning, draws, timeouts, the wire, 100 random games), the board turned round |
| `scripts/playtest/runorblock.mjs` | Playtest: a whole match with walls dragged, put back, refused and placed, a jump, the win, the results |
| `scripts/screenshots/runorblock.mjs` | Screenshots: a game under way, placing a wall, no room for it, the winner's ending |

## Ideas for later

- Four players on one board, 5 walls each (as a party game).
- The smaller board (7 × 7, fewer walls) for a quicker game.
