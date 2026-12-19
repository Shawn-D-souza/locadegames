// Run or Block: two players, one match (the whole tournament): running, walls dragged from the tray, put back and
// placed, one with no room refused, one placed with the keyboard, a jump over the other pawn, the win on the far side, each phone's result, the results,
// back to the room.
import { felt, heard, sees, STEP_TIMEOUT_MS } from "./session.mjs";

const SIZE = 9;
const board = (page) => page.getByRole("group", { name: "Board" });
const runTo = (page, row, column) => page.getByRole("button", { name: `Run to row ${row + 1}, column ${column + 1}`, exact: true });
const pawnAt = (page, row, column) => page.getByRole("img", { name: new RegExp(`pawn: row ${row + 1}, column ${column + 1}$`) });
const wallAt = (page, direction, row, column) => page.getByRole("img", { name: new RegExp(`wall ${direction} at row ${row + 1}, column ${column + 1}$`) });
const tray = (page, direction) => page.getByRole("button", { name: direction === "across" ? "Wall lying across" : "Wall standing up" });

/** Drags a wall from the tray and lets go with its middle at (x, y), in squares from the board's top-left as drawn. */
async function dragWall(page, direction, x, y, beforeLettingGo) {
  const from = await tray(page, direction).boundingBox();
  const on = await board(page).boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(on.x + (x / SIZE) * on.width, on.y + (y / SIZE) * on.height, { steps: 10 });
  await beforeLettingGo?.();
  await page.mouse.up();
}

export default async function runorblock(session) {
  let players = [];
  let first;
  let second;
  /** Runs there, and waits until both phones show it. */
  const run = async (page, row, column) => {
    await runTo(page, row, column).click();
    for (const p of players) await pawnAt(p, row, column).waitFor({ timeout: STEP_TIMEOUT_MS });
  };

  await session.step("2 players in a room; the host starts Run or Block", async () => {
    players = await session.room(2);
    await players[0].getByRole("button", { name: /^run or block/i }).click();
    for (const page of players) await board(page).waitFor();
    first = await Promise.any(players.map(async (page) => (await tray(page, "across").and(page.locator(":enabled")).waitFor({ timeout: STEP_TIMEOUT_MS }), page)));
    second = players.find((page) => page !== first);
  });
  await session.step("a tap runs; everyone runs up their own screen", async () => {
    // Seats: whoever starts may be either side; the bottom seat's pawn is on row 9.
    const bottomFirst = (await runTo(first, 7, 4).count()) > 0;
    if (!bottomFirst) throw new Error("the first player isn't on the bottom side (seat 0 starts)");
    await run(first, 7, 4);
    await run(second, 1, 4);
    for (const [page, row] of [[first, 7], [second, 1]]) {
      const pawn = await pawnAt(page, row, 4).boundingBox();
      const on = await board(page).boundingBox();
      if (pawn.y < on.y + on.height / 2) throw new Error("a player's own pawn isn't on their side of the screen");
    }
    await heard(first, "runOrBlockRun", "runOrBlockRun");
    await felt(first, "runOrBlockYouRan", "runOrBlockOpponentRan");
  });
  await session.step("a wall picked up and let go on the tray goes back; let go over a gap it's placed", async () => {
    await tray(first, "across").click();
    await dragWall(first, "across", 2, 10.2);
    await runTo(first, 6, 4).waitFor();
    // A tap on the board between two squares never places one.
    const on = await board(first).boundingBox();
    await first.mouse.click(on.x + (2 / SIZE) * on.width, on.y + (3.5 / SIZE) * on.height);
    if ((await first.getByRole("img", { name: /wall (across|down) at/ }).count()) > 0) throw new Error("a wall was placed without dragging it there");
    await dragWall(first, "across", 2, 3);
    for (const page of players) await wallAt(page, "across", 2, 1).waitFor({ timeout: STEP_TIMEOUT_MS });
    await first.getByRole("img", { name: /^9 walls left$/ }).waitFor();
    await heard(second, "runOrBlockWallPlaced");
    await felt(first, "runOrBlockWallMoved", "runOrBlockYouBlocked");
    await felt(second, "runOrBlockOpponentBlocked");
  });
  await session.step("over a gap with no room a wall says so and goes back; the keyboard places one", async () => {
    // On the second phone the board is turned round: the wall there is drawn with its middle at (7, 6).
    await dragWall(second, "down", 7, 6, () => second.getByText("WALL IN THE WAY").waitFor());
    await second.getByText("WALL IN THE WAY").waitFor({ state: "hidden" });
    if ((await second.getByRole("img", { name: /wall (across|down) at/ }).count()) !== 1) throw new Error("a wall crossing another was placed");
    await dragWall(second, "down", 1, 1);
    for (const page of players) await wallAt(page, "down", 7, 7).waitFor({ timeout: STEP_TIMEOUT_MS });
    await tray(first, "down").press("Enter");
    for (let i = 0; i < 3; i += 1) await first.keyboard.press("ArrowLeft");
    await first.keyboard.press("Enter");
    await first.getByRole("img", { name: /^8 walls left$/ }).waitFor();
    await dragWall(second, "across", 1, 8);
    await second.getByRole("img", { name: /^8 walls left$/ }).first().waitFor();
  });
  await session.step("face to face, a pawn jumps over the other", async () => {
    await run(first, 6, 4);
    await run(second, 2, 4);
    await run(first, 5, 4);
    await run(second, 3, 4);
    await run(first, 4, 4);
    await run(second, 5, 4);
    await heard(second, "runOrBlockJump");
  });
  await session.step("the first on the far side wins; each phone sees its own result", async () => {
    await run(first, 3, 4);
    await run(second, 6, 4);
    await run(first, 2, 4);
    await run(second, 7, 4);
    await run(first, 1, 4);
    await run(second, 8, 4);
    await sees(second, /you win!/i);
    await sees(first, /you lost/i);
    await heard(second, "boardThump", "matchWinFanfare");
    await felt(first, "thump", "matchLost");
  });
  await session.step("the results come by themselves, and the host takes everyone back to the room", async () => {
    for (const page of players) await sees(page, /champion!/i, 15_000);
    await players[0].getByRole("button", { name: "BACK TO ROOM", exact: true }).click();
    for (const page of players) await page.getByRole("button", { name: /territory/i }).waitFor();
  });
}
