import type { ReactNode } from "react";

/**
 * A white card with its heading inside, for a topic page's sections (their headings are too long for a tab label).
 * On a laptop the heading sits on the left and the section's text on the right, so lines stay a comfortable length.
 */
export function ContentCard({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="flex w-full flex-col gap-4 rounded-card border-thin border-ink bg-white p-card laptop:grid laptop:grid-cols-3 laptop:gap-12 laptop:p-8">
      <h2 className="font-display text-title font-black uppercase">{heading}</h2>
      <div className="flex flex-col gap-4 laptop:col-span-2">{children}</div>
    </section>
  );
}
