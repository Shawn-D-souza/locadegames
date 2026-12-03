import clsx from "clsx";
import type { GameId } from "../../../shared/games/catalog";
import { ArtImage } from "./ArtImage";
import { BodyText } from "./BodyText";
import { PlayLink } from "./PlayLink";
import { PromiseRow } from "./PromiseRow";

interface PageHeroProps {
  heading: string;
  intro: readonly string[];
  /** On a game's page: the game, for its art, and the art's description. */
  art?: { id: GameId; alt: string };
}

/**
 * The top card of a page: the game's art, the one heading, what the page is about, the promise and PLAY NOW.
 * On a laptop a game's art sits on the left with the words beside it; a page without art keeps them centered.
 */
export function PageHero({ heading, intro, art }: PageHeroProps) {
  return (
    <section
      className={clsx(
        "flex w-full flex-col items-center gap-4 rounded-card border-thin border-ink bg-white p-card text-center laptop:gap-6 laptop:p-12",
        art && "laptop:flex-row laptop:items-center laptop:gap-12 laptop:text-left",
      )}
    >
      {art && (
        <div className="aspect-square w-1/2 laptop:w-hero-art laptop:shrink-0">
          <ArtImage id={art.id} alt={art.alt} />
        </div>
      )}
      <div className={clsx("flex w-full flex-col items-center gap-4 laptop:max-w-reading laptop:gap-6", art && "laptop:items-start")}>
        <h1 className="font-display text-title font-black uppercase laptop:text-display">{heading}</h1>
        <PromiseRow start={Boolean(art)} />
        <div className="flex flex-col gap-3 text-left">
          {intro.map((paragraph) => (
            <BodyText key={paragraph}>{paragraph}</BodyText>
          ))}
        </div>
        <PlayLink />
      </div>
    </section>
  );
}
