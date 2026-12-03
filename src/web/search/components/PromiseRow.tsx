import clsx from "clsx";
import { PROMISE } from "../content/sharedCopy";

/** "Free · No app · No sign-up · iPhone + Android": small outlined pills under a page's heading; `start`: lined up on the left (beside a game's art on a laptop). */
export function PromiseRow({ start = false }: { start?: boolean }) {
  return (
    <ul className={clsx("flex flex-wrap justify-center gap-2", start && "laptop:justify-start")}>
      {PROMISE.map((item) => (
        <li key={item} className="rounded-pill border-thin border-ink bg-white px-3 py-1 text-caption tracking-caption uppercase">
          {item}
        </li>
      ))}
    </ul>
  );
}
