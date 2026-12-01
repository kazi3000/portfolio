// Rate limiting for all /api/* routes, enforced in code with D1.
// (The Cloudflare dashboard rate-limiting rule was not an option: the free
// plan's single rule slot is already used by the "Leaked credential check"
// rule on zahidhossain.com, so this runs here instead — no upgrade needed.)
//
// Limit: 60 API requests per minute per IP address (all endpoints combined).
// IPs are SHA-256 hashed before storage; old windows are cleaned up.

const LIMIT = 60;
const WINDOW_MS = 60_000;
const SITE_ORIGIN = "https://portfolio-5yp.pages.dev";

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequest(context) {
  const db = context.env.DB;
  if (!db) return context.next();

  const ip = context.request.headers.get("CF-Connecting-IP") || "unknown";
  const ipHash = await sha256Hex(ip);
  const windowStart = Math.floor(Date.now() / WINDOW_MS);

  const record = () =>
    db.prepare(
      `INSERT INTO rate_limits (ip_hash, window_start, count) VALUES (?, ?, 1)
       ON CONFLICT(ip_hash, window_start) DO UPDATE SET count = count + 1`
    ).bind(ipHash, windowStart).run();

  try {
    await record();
  } catch {
    // First run: the table does not exist yet — create it and retry once.
    await db.prepare(
      `CREATE TABLE IF NOT EXISTS rate_limits (
         ip_hash TEXT NOT NULL,
         window_start INTEGER NOT NULL,
         count INTEGER NOT NULL DEFAULT 1,
         PRIMARY KEY (ip_hash, window_start)
       )`
    ).run();
    await record();
  }

  // Best-effort cleanup of old windows.
  await db.prepare(
    `DELETE FROM rate_limits WHERE window_start < ?`
  ).bind(windowStart - 1).run().catch(() => {});

  const row = await db.prepare(
    `SELECT count FROM rate_limits WHERE ip_hash = ? AND window_start = ?`
  ).bind(ipHash, windowStart).first();

  if (row && row.count > LIMIT) {
    return Response.json(
      { error: "Too many requests — slow down." },
      {
        status: 429,
        headers: {
          "Retry-After": "60",
          "Access-Control-Allow-Origin": SITE_ORIGIN,
        },
      }
    );
  }

  return context.next();
}
