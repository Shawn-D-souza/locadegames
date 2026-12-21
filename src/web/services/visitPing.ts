import { CLIENT_CONFIG } from "../config";

/**
 * TEMPORARY: tells the Worker someone opened the app, and the Worker pushes a notification to the owner's phone
 * (`src/server/visits/visitPing.ts`). At most once per visitor per day (one Worker request); never in development or
 * automated browsers (playtests, screenshots); never on a device opened once with `?me=1`.
 * Delete this file, its call in `main.tsx` and the Worker's part to remove it.
 */
const LAST_PING_KEY = "locade.visitPing.day";
const ME_KEY = "locade.visitPing.me";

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
    if (new URLSearchParams(window.location.search).get("me") === "1") localStorage.setItem(ME_KEY, "1");
    if (localStorage.getItem(ME_KEY) === "1") return;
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
    // Storage blocked or anything else: no ping, never an error for the player.
  }
}
