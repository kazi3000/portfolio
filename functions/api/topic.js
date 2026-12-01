/**
 * GET /api/topic?id=1 — one topic.
 * PUT /api/topic?id=1 — edit title/body (requires the topic's edit token).
 * DELETE /api/topic?id=1 — delete topic, comments and likes (requires the token).
 */
import { json, readJson } from "../lib/http.js";
import { verifyEditToken } from "../lib/tokens.js";
import { isValidId, validateTopic } from "../lib/validate.js";

function topicId(context) {
  return new URL(context.request.url).searchParams.get("id");
}

export async function onRequestGet(context) {
  const id = topicId(context);
  if (!isValidId(id)) return json({ error: "Invalid topic id." }, 400);

  const topic = await context.env.DB.prepare(
    `SELECT t.id, t.title, t.body, t.category, t.author, t.created_at,
       (SELECT COUNT(*) FROM likes l WHERE l.topic_id = t.id) AS like_count,
       (SELECT COUNT(*) FROM comments c WHERE c.topic_id = t.id) AS comment_count
     FROM topics t WHERE t.id = ?`,
  )
    .bind(id)
    .first();
  if (!topic) return json({ error: "Topic not found." }, 404);
  return json(topic);
}

export async function onRequestPut(context) {
  const id = topicId(context);
  if (!isValidId(id)) return json({ error: "Invalid topic id." }, 400);
  if (!(await verifyEditToken(context.env.DB, id, context.request.headers.get("X-Edit-Token")))) {
    return json({ error: "Missing or invalid edit token." }, 403);
  }

  const parsed = await readJson(context.request);
  if (parsed.error) return json({ error: parsed.error }, 400);

  const { title, body } = parsed.data;
  const error = validateTopic({ title, body });
  if (error) return json({ error }, 400);

  const result = await context.env.DB.prepare(
    "UPDATE topics SET title = ?, body = ? WHERE id = ?",
  )
    .bind(title.trim(), body.trim(), id)
    .run();
  if (result.meta.changes === 0) return json({ error: "Topic not found." }, 404);
  return json({ ok: true });
}

export async function onRequestDelete(context) {
  const id = topicId(context);
  if (!isValidId(id)) return json({ error: "Invalid topic id." }, 400);
  if (!(await verifyEditToken(context.env.DB, id, context.request.headers.get("X-Edit-Token")))) {
    return json({ error: "Missing or invalid edit token." }, 403);
  }

  const db = context.env.DB;
  await db.batch([
    db.prepare("DELETE FROM comments WHERE topic_id = ?").bind(id),
    db.prepare("DELETE FROM likes WHERE topic_id = ?").bind(id),
    db.prepare("DELETE FROM topics WHERE id = ?").bind(id),
  ]);
  return json({ ok: true });
}
