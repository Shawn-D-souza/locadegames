import { GAMES } from "../../shared/games/catalog";
import { GAMES_INDEX_PATH } from "../search/paths";

/** A quiet line under home's card to the page listing every game (made for search): for the curious, and so search engines find those pages. */
export function GamesPageLink() {
  return (
    <p className="text-center">
      <a href={GAMES_INDEX_PATH} className="bg-background px-2 text-caption font-medium tracking-caption text-section-label underline">
        See all {GAMES.length} games
      </a>
    </p>
  );
}
