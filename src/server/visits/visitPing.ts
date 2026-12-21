/**
 * TEMPORARY: a Telegram message to the owner (@Locade_bot) when someone opens the app. The page calls `POST /api/visit`
 * at most once per visitor a day (`src/web/services/visitPing.ts`); the Worker sends one short line, so the visitor's
 * IP never leaves Cloudflare. Needs the secrets `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`; without them it does nothing.
 * (ntfy.sh was tried first: it refuses posts from websites and from Cloudflare's servers.)
 * Delete this folder, its route in `worker.ts`, the two secrets and the client's file to remove it.
 */
import type { Env } from "../env";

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

/** Whatever goes wrong (Telegram slow, down or refusing), the page gets the same quick 204 and nothing else is touched. */
export function handleVisit(request: Request, env: Env, ctx: ExecutionContext, cors: Record<string, string>): Response {
  try {
    const token = env.TELEGRAM_BOT_TOKEN;
    const chatId = env.TELEGRAM_CHAT_ID;
    if (token && chatId) {
      const cf = request.cf as { country?: string; city?: string } | undefined;
      const text = describeVisit(new URL(request.url).searchParams, cf?.country, cf?.city);
      const send = fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      }).then(
        async (response) => {
          if (!response.ok) console.log("visit ping refused", response.status, (await response.text()).slice(0, 200));
        },
        (error: unknown) => console.log("visit ping failed", String(error)),
      );
      ctx.waitUntil(send);
    }
  } catch {
    // Never an error for the visitor.
  }
  return new Response(null, { status: 204, headers: cors });
}
