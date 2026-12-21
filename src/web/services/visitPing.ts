import { CLIENT_CONFIG } from "../config";

/**
 * TEMPORARY: tells the Worker the app was opened, and the Worker sends the owner a Telegram message
 * (`src/server/visits/visitPing.ts`). Once per visitor a day (owner decision: a ping per visitor, so refreshes cost
 * nothing more), one Worker request; never in development or automated browsers (playtests, screenshots).
 * Delete this file, its call in `main.tsx` and the Worker's part to remove it.
 */
const LAST_PING_KEY = "locade.visitPing.day";

function visitQuery(): string {
  const query = new URLSearchParams();
  query.set("device", /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? "phone" : "computer");
  if (document.referrer) query.set("ref", new URL(document.referrer).hostname);
  if (new URLSearchParams(window.location.search).get("room")) query.set("room", "1");
  return query.toString();
}

export function sendVisitPing(): void {
  if (import.meta.env.DEV || navigator.webdriver) return;
  try {
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem(LAST_PING_KEY) === today) return;
    // A POST with no body is a "simple" request: no preflight, so one Worker request; keepalive lets it finish if the tab closes.
    void fetch(`${CLIENT_CONFIG.serverUrl}/api/visit?${visitQuery()}`, { method: "POST", keepalive: true }).then(
      (response) => {
        // Only a ping the Worker took counts for today, so a failed one is tried again on the next visit.
        if (response.ok) localStorage.setItem(LAST_PING_KEY, today);
      },
      () => undefined,
    );
  } catch {
    // Anything at all: no ping, never an error for the player.
  }
}
