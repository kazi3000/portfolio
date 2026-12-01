/**
 * Ownership tokens for topics.
 * When a topic is created, a random token is returned to the poster once.
 * Only its SHA-256 hash is stored in the database. Edit and delete require
 * the token back in the `X-Edit-Token` header.
 */
import { newEditToken, safeEqual, sha256Hex } from "./crypto.js";

/**
 * Create a token for a new topic and return both the token (to show the
 * poster once) and the hash (to store).
 * @returns {{ token: string, hash: string }}
 */
export function createEditToken() {
  const token = newEditToken();
  return { token, hash: sha256Hex(token) };
}

/**
 * Check the token supplied in the request against the stored hash.
 * @param {import("@cloudflare/workers-types").D1Database} db
 * @param {string} topicId
 * @param {string | null} token
 * @returns {Promise<boolean>}
 */
export async function verifyEditToken(db, topicId, token) {
  if (!token) return false;
  const row = await db
    .prepare("SELECT edit_token_hash FROM topics WHERE id = ?")
    .bind(topicId)
    .first();
  if (!row?.edit_token_hash) return false;
  return safeEqual(sha256Hex(token), row.edit_token_hash);
}
