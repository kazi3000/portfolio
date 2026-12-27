/**
 * /api/contact-inbox — token-protected polling endpoint for Muse alerts.
 * GET  -> { messages: [...] } unnotified, oldest first, limit 50.
 * POST { ids: [...] } -> mark those messages notified.
 * Requires Authorization: Bearer <CONTACT_INBOX_TOKEN> (Pages env var).
 */
import { json, readJson } from "../lib/http.js";
import { isAuthorized } from "../lib/contact.js";
import { ensureContactTable } from "./contact.js";

function authorized(context) {
  return isAuthorized(
    context.request.headers.get("Authorization"),
    context.env.CONTACT_INBOX_TOKEN,
  );
}

export async function onRequestGet(context) {
  if (!authorized(context)) return json({ error: "Unauthorized." }, 401);
  await ensureContactTable(context.env.DB);
  const { results } = await context.env.DB.prepare(
    `SELECT id, name, email, message, created_at FROM contact_messages
     WHERE notified = 0 ORDER BY id ASC LIMIT 50`,
  ).all();
  return json({ messages: results });
}

export async function onRequestPost(context) {
  if (!authorized(context)) return json({ error: "Unauthorized." }, 401);
  const parsed = await readJson(context.request);
  if (parsed.error) return json({ error: parsed.error }, 400);
  const ids = parsed.data.ids;
  if (!Array.isArray(ids) || ids.some((id) => !Number.isInteger(id) || id <= 0))
    return json({ error: "ids must be an array of positive integers." }, 400);
  if (!ids.length) return json({ ok: true, updated: 0 });

  await ensureContactTable(context.env.DB);
  const placeholders = ids.map(() => "?").join(",");
  const result = await context.env.DB.prepare(
    `UPDATE contact_messages SET notified = 1 WHERE id IN (${placeholders})`,
  )
    .bind(...ids)
    .run();
  return json({ ok: true, updated: result.meta.changes ?? ids.length });
}
