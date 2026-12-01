/**
 * Cryptography helpers, using Node.js APIs (requires the `nodejs_compat`
 * compatibility flag in wrangler.toml).
 */
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";

/**
 * SHA-256 hex digest of a string. Used for edit tokens and IP addresses —
 * only hashes are ever stored, never the raw values.
 * @param {string} value
 * @returns {string}
 */
export function sha256Hex(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

/** @returns {string} A new random edit token (UUID v4). */
export function newEditToken() {
  return randomUUID();
}

/**
 * Constant-time string comparison, so token checks do not leak information
 * through timing.
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export function safeEqual(a, b) {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}
