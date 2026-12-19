// Run or Block's own screens: a game under way on the phone whose turn it is, a wall being placed, one that can't go
// there, and the winner's ending.
import { board, whoever } from "./camera.mjs";

const SIZE = 9;
const tray = (page, direction) => page.getByRole("button", { name: direction === "across" ? "Wall lying across" : "Wall standing up" });
const ready = (page) => tray(page, "across").and(page.locator(":enabled"));

/** Picks a wall up and holds it with its middle at (x, y), in squares as drawn. */
async function hold(page, direction, x, y) {
  const from = await tray(page, direction).boundingBox();
  const on = await board(page).boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(on.x + (x / SIZE) * on.width, on.y + (y / SIZE) * on.height, { steps: 6 });
}

/** Whoever's turn it is runs to the square this far up their own screen (the buttons are in board rows). */
async function run(pages, name) {
  const mover = await whoever(pages, ready);
  await mover.getByRole("button", { name: `Run to ${name}`, exact: true }).click();
  for (const page of pages) await page.getByRole("img", { name: new RegExp(`pawn: ${name}$`) }).waitFor({ timeout: 5_000 });
}

async function block(pages, direction, x, y) {
  const mover = await whoever(pages, ready);
  const before = await mover.getByRole("img", { name: /wall (across|down) at/ }).count();
  await hold(mover, direction, x, y);
  await mover.mouse.up();
  for (const page of pages) await page.getByRole("img", { name: /wall (across|down) at/ }).nth(before).waitFor({ timeout: 5_000 });
}

export default async function runorblock(camera) {
  const players = await camera.room(2);
  await players[0].getByRole("button", { name: /^run or block/i }).click();
  for (const page of players) await board(page).waitFor();
  const first = await whoever(players, ready);
  await run(players, "row 8, column 5");
  await run(players, "row 2, column 5");
  await block(players, "across", 4, 3);
  await block(players, "across", 4, 4);
  await block(players, "down", 6, 4);
  await block(players, "down", 2, 5);
  await tray(first, "across").and(first.locator(":enabled")).waitFor();
  await first.waitForTimeout(500);
  await camera.shoot(first, "match");

  await hold(first, "across", 6.3, 5.7);
  await first.waitForTimeout(300);
  await camera.shoot(first, "placing-a-wall");
  // The middle of the first wall: no room for another across it.
  await first.mouse.up();
  await run(players, "row 2, column 6");
  await hold(first, "down", 4.2, 2.8);
  await first.getByText("WALL IN THE WAY").waitFor();
  await camera.shoot(first, "no-room");
  await first.mouse.up();

  // Round the walls by the left to the far side, while the other goes to and fro.
  const route = ["row 7, column 5", "row 6, column 5", "row 6, column 4", "row 5, column 4", "row 4, column 4", "row 4, column 3", "row 3, column 3", "row 2, column 3", "row 1, column 3"];
  for (const [i, square] of route.entries()) {
    await run(players, square);
    if (i < route.length - 1) await run(players, i % 2 === 0 ? "row 2, column 5" : "row 2, column 6");
  }
  await first.getByText(/you win!/i).waitFor({ timeout: 5_000 });
  await first.waitForTimeout(1_200);
  await camera.shoot(first, "ending-win");
}
