/**
 * Server-side input validation for the Topics API.
 * Every rule is enforced here, in one place, so handlers stay thin.
 * Each validator returns an error message string, or null when valid.
 */

export const CATEGORIES = [
  "General",
  "Technology",
  "Programming",
  "Career",
  "Ideas",
  "Other",
];

export const LIMITS = Object.freeze({
  title: 120,
  body: 2000,
  author: 60,
  comment: 1000,
});

/** @param {unknown} id */
export function isValidId(id) {
  return typeof id === "string" && /^\d{1,10}$/.test(id);
}

/** @param {unknown} category @returns {string} */
export function normalizeCategory(category) {
  return CATEGORIES.includes(category) ? category : "General";
}

/**
 * @param {{ title?: unknown, body?: unknown, author?: unknown }} input
 * @returns {string | null}
 */
export function validateTopic(input) {
  const { title, body, author } = input;
  if (!title || !body) return "Title and details are required.";
  if (typeof title !== "string" || typeof body !== "string") {
    return "Title and details must be text.";
  }
  if (title.length > LIMITS.title || body.length > LIMITS.body) {
    return "Title or details too long.";
  }
  if (author !== undefined && author !== null && typeof author !== "string") {
    return "Name must be text.";
  }
  if (typeof author === "string" && author.length > LIMITS.author) {
    return "Name too long.";
  }
  return null;
}

/**
 * @param {{ body?: unknown, author?: unknown }} input
 * @returns {string | null}
 */
export function validateComment(input) {
  const { body, author } = input;
  if (!body) return "Comment text is required.";
  if (typeof body !== "string") return "Comment must be text.";
  if (body.length > LIMITS.comment) return "Comment too long.";
  if (typeof author === "string" && author.length > LIMITS.author) {
    return "Name too long.";
  }
  return null;
}
