/**
 * Rate limiting for the Topics API, backed by D1.
 * Limit: 60 API requests per minute per IP address (all endpoints combined).
 * IPs are SHA-256 hashed before storage; stale windows are cleaned up.
 * The table is created lazily on first use, so no separate migration is needed.
 */
import { sha256Hex } from "./crypto.js";

export const RATE_LIMIT = 60;
export const RATE_WINDOW_MS = 60_000;

/**
 * @param {import("@cloudflare/workers-types").D1Database} db
 * @param {string} ip
 * @returns {Promise<{ limited: boolean }>}
 */
export async function checkRateLimit(db, ip) {
  const ipHash = sha256Hex(ip);
  const windowStart = Math.floor(Date.now() / RATE_WINDOW_MS);

  const record = () =>
    db
      .prepare(
        `INSERT INTO rate_limits (ip_hash, window_start, count) VALUES (?, ?, 1)
         ON CONFLICT(ip_hash, window_start) DO UPDATE SET count = count + 1`,
      )
      .bind(ipHash, windowStart)
      .run();

  try {
    await record();
  } catch {
    // First run: the table does not exist yet — create it and retry once.
    await db
      .prepare(
        `CREATE TABLE IF NOT EXISTS rate_limits (
           ip_hash TEXT NOT NULL,
           window_start INTEGER NOT NULL,
           count INTEGER NOT NULL DEFAULT 1,
           PRIMARY KEY (ip_hash, window_start)
         )`,
      )
      .run();
    await record();
  }

  // Best-effort cleanup of old windows.
  await db
    .prepare("DELETE FROM rate_limits WHERE window_start < ?")
    .bind(windowStart - 1)
    .run()
    .catch(() => {});

  const row = await db
    .prepare("SELECT count FROM rate_limits WHERE ip_hash = ? AND window_start = ?")
    .bind(ipHash, windowStart)
    .first();

  return { limited: Boolean(row && row.count > RATE_LIMIT) };
}
