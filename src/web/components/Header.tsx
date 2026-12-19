import { clsx } from "clsx";
import { useState } from "react";
import { IconButton } from "./IconButton";
import { SettingsModal } from "./SettingsModal";

interface HeaderProps {
  /** Left out, only the two buttons show (watching a match). */
  title?: string;
  onBack?: () => void;
  backLabel?: string;
  /** In the screen's corners however wide it is, over the top of the page instead of above it (and scrolling with it), so nothing moves when it goes (watching a match). */
  corners?: boolean;
}

/** Back button, screen title and the settings gear, sitting on the dotted background. */
export function Header({ title, onBack, backLabel = "Back", corners = false }: HeaderProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  return (
    <header className={clsx("flex w-full items-center gap-2 px-gutter pt-4", corners ? "absolute inset-x-0 top-0 z-raised" : "mx-auto max-w-content")}>
      {/* Without a back button an empty slot keeps the title centered. */}
      {onBack ? <IconButton icon="back" label={backLabel} onClick={onBack} /> : <span className="w-icon-button shrink-0" />}
      {title ? (
        <h1 className="min-w-0 flex-1 truncate text-center font-display text-title-fit font-black text-ink uppercase">{title}</h1>
      ) : (
        <span className="flex-1" />
      )}
      <IconButton icon="settings" label="Settings" onClick={() => setSettingsOpen(true)} />
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </header>
  );
}
