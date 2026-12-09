/**
 * TEMPORARY: a push notification to the owner's phone (ntfy.sh) when someone opens the app.
 * Sent straight from the browser to ntfy.sh, so it never touches the Worker or its free-tier limits.
 * At most once per visitor per day; never in development or automated browsers (playtests, screenshots);
 * never on a device opened once with `?me=1`. Delete this file and its call in `main.tsx` to remove it.
 */
const NTFY_URL = "https://ntfy.sh/locade-page-visited";
const LAST_PING_KEY = "locade.visitPing.day";
const ME_KEY = "locade.visitPing.me";

function describeVisit(): string {
  const params = new URLSearchParams(window.location.search);
  const device = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? "phone" : "computer";
  const referrer = document.referrer ? new URL(document.referrer).hostname : "direct";
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const room = params.get("room") ? " (joining a room link)" : "";
  return `Someone opened Locade${room} on a ${device}, from ${referrer}, time zone ${zone}`;
}

export function sendVisitPing(): void {
  if (import.meta.env.DEV || navigator.webdriver) return;
  try {
    if (new URLSearchParams(window.location.search).get("me") === "1") localStorage.setItem(ME_KEY, "1");
    if (localStorage.getItem(ME_KEY) === "1") return;
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem(LAST_PING_KEY) === today) return;
    localStorage.setItem(LAST_PING_KEY, today);
    // A plain-text POST is a "simple" request: no preflight, and keepalive lets it finish if the tab closes.
    void fetch(NTFY_URL, { method: "POST", body: describeVisit(), keepalive: true }).catch(() => undefined);
  } catch {
    // Storage blocked or anything else: no ping, never an error for the player.
  }
}
