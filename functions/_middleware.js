/**
 * Rate limiting for all /api/* routes (see lib/rate-limit.js).
 * The Cloudflare dashboard rule was not an option on the free plan — its
 * single rule slot is already used — so the limit is enforced here in code.
 */
import { json } from "./lib/http.js";
import { checkRateLimit } from "./lib/rate-limit.js";

export async function onRequest(context) {
  if (!context.env.DB) return context.next();

  const ip = context.request.headers.get("CF-Connecting-IP") || "unknown";
  const { limited } = await checkRateLimit(context.env.DB, ip);
  if (limited) {
    return json({ error: "Too many requests — slow down." }, 429, { "Retry-After": "60" });
  }
  return context.next();
}
