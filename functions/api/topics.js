/**
 * GET /api/topics — list topics with like/comment counts.
 * POST /api/topics — create a topic; returns a one-time edit token.
 */
import { json, readJson } from "../lib/http.js";
import { createEditToken } from "../lib/tokens.js";
import { normalizeCategory, validateTopic } from "../lib/validate.js";

export async function onRequestGet(context) {
  const { results } = await context.env.DB.prepare(
    `SELECT t.id, t.title, t.body, t.category, t.author, t.created_at,
       (SELECT COUNT(*) FROM likes l WHERE l.topic_id = t.id) AS like_count,
       (SELECT COUNT(*) FROM comments c WHERE c.topic_id = t.id) AS comment_count
     FROM topics t ORDER BY t.created_at DESC, t.id DESC LIMIT 100`,
  ).all();
  return json(results);
}

export async function onRequestPost(context) {
  const parsed = await readJson(context.request);
  if (parsed.error) return json({ error: parsed.error }, 400);

  const { title, body, category, author } = parsed.data;
  const error = validateTopic({ title, body, author });
  if (error) return json({ error }, 400);

  const { token, hash } = createEditToken();
  const result = await context.env.DB.prepare(
    `INSERT INTO topics (title, body, category, author, edit_token_hash)
     VALUES (?, ?, ?, ?, ?)`,
  )
    .bind(
      title.trim(),
      body.trim(),
      normalizeCategory(category),
      typeof author === "string" && author.trim() ? author.trim() : "Anonymous",
      hash,
    )
    .run();

  // The edit token is shown to the poster once only. It is never stored
  // in plain text and never returned by any GET endpoint.
  return json({ ok: true, id: result.meta.last_row_id, edit_token: token }, 201);
}
