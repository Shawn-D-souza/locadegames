/**
 * TEMPORARY: a push notification to the owner's phone (ntfy.sh) when someone opens the app. The page calls
 * `POST /api/visit` at most once per visitor a day (`src/web/services/visitPing.ts`); the Worker forwards one short
 * line to ntfy, so the visitor's IP never reaches ntfy (ntfy also refuses posts sent from websites).
 * Delete this folder, its route in `worker.ts` and the client's file to remove it.
 */
const NTFY_URL = "https://ntfy.sh/locade-page-visited";

const SAFE_HOST = /^[a-z0-9.-]{1,60}$/i;

/** The visit as one line, from the page's few query values (anything unexpected is dropped) and Cloudflare's geo data. */
export function describeVisit(params: URLSearchParams, country?: string, city?: string): string {
  const device = params.get("device") === "phone" ? "a phone" : "a computer";
  const ref = params.get("ref") ?? "";
  const from = SAFE_HOST.test(ref) ? ref : "direct";
  const place = [city, country].filter(Boolean).join(", ") || "somewhere";
  const room = params.get("room") === "1" ? " (joining a room link)" : "";
  return `Someone opened Locade${room} on ${device}, from ${from}, in ${place}`;
}

/** Answers at once; the push to ntfy finishes after the response. */
/** Whatever goes wrong (ntfy slow, down or refusing), the page gets the same quick 204 and nothing else is touched. */
export function handleVisit(request: Request, ctx: ExecutionContext, cors: Record<string, string>): Response {
  try {
    const cf = request.cf as { country?: string; city?: string } | undefined;
    const message = describeVisit(new URL(request.url).searchParams, cf?.country, cf?.city);
    ctx.waitUntil(fetch(NTFY_URL, { method: "POST", body: message }).then(() => undefined, () => undefined));
  } catch {
    // Never an error for the visitor.
  }
  return new Response(null, { status: 204, headers: cors });
}
