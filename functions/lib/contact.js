/** Contact-form validation + inbox auth helpers (pure, unit-testable). */
import { safeEqual } from "./crypto.js";

export const CONTACT_LIMITS = Object.freeze({ name: 100, email: 200, message: 5000 });

/** @param {{name?:unknown,email?:unknown,message?:unknown}} input @returns {string|null} */
export function validateContact(input) {
  const { name, email, message } = input ?? {};
  if (!name || !email || !message) return "All fields are required.";
  if (typeof name !== "string" || typeof email !== "string" || typeof message !== "string")
    return "All fields must be text.";
  if (name.trim().length > CONTACT_LIMITS.name) return "Name too long.";
  if (email.trim().length > CONTACT_LIMITS.email) return "Email too long.";
  if (message.trim().length > CONTACT_LIMITS.message) return "Message too long.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    return "Please provide a valid email address.";
  return null;
}

/**
 * Constant-time Bearer-token check for the Muse inbox endpoint.
 * @param {string|null} authHeader @param {string|undefined} expected
 */
export function isAuthorized(authHeader, expected) {
  if (!expected || typeof authHeader !== "string") return false;
  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) return false;
  return safeEqual(authHeader.slice(prefix.length), expected);
}
