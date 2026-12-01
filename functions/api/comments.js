/**
 * GET /api/comments?topic_id=1 — list comments for a topic.
 * POST /api/comments?topic_id=1 — add a comment.
 */
import { json, readJson } from "../lib/http.js";
import { isValidId, validateComment } from "../lib/validate.js";

function topicId(context) {
  return new URL(context.request.url).searchParams.get("topic_id");
}

export async function onRequestGet(context) {
  const id = topicId(context);
  if (!isValidId(id)) return json({ error: "Invalid topic id." }, 400);

  const { results } = await context.env.DB.prepare(
    `SELECT id, topic_id, author, body, created_at FROM comments
     WHERE topic_id = ? ORDER BY created_at ASC, id ASC LIMIT 200`,
  )
    .bind(id)
    .all();
  return json(results);
}

export async function onRequestPost(context) {
  const id = topicId(context);
  if (!isValidId(id)) return json({ error: "Invalid topic id." }, 400);

  const parsed = await readJson(context.request);
  if (parsed.error) return json({ error: parsed.error }, 400);

  const { body, author } = parsed.data;
  const error = validateComment({ body, author });
  if (error) return json({ error }, 400);

  const topic = await context.env.DB.prepare("SELECT id FROM topics WHERE id = ?")
    .bind(id)
    .first();
  if (!topic) return json({ error: "Topic not found." }, 404);

  const result = await context.env.DB.prepare(
    "INSERT INTO comments (topic_id, author, body) VALUES (?, ?, ?)",
  )
    .bind(id, typeof author === "string" && author.trim() ? author.trim() : "Anonymous", body.trim())
    .run();

  return json({ ok: true, id: result.meta.last_row_id }, 201);
}
