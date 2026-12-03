import clsx from "clsx";
import type { Faq } from "../types";
import { BodyText } from "./BodyText";

/** Questions people search for, each with its answer; `wide`: the card spans a laptop's page, so they sit in two columns there. */
export function FaqList({ faq, wide = false }: { faq: readonly Faq[]; wide?: boolean }) {
  return (
    <div className={clsx("flex flex-col gap-6", wide && "laptop:grid laptop:grid-cols-2 laptop:gap-x-12 laptop:gap-y-8")}>
      {faq.map((item) => (
        <div key={item.question} className="flex flex-col gap-2">
          <h3 className="text-label font-bold">{item.question}</h3>
          <BodyText>{item.answer}</BodyText>
        </div>
      ))}
    </div>
  );
}
