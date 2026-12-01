// GET /api/topic?id=1 — one topic
// PUT /api/topic?id=1 — edit title/body
// DELETE /api/topic?id=1 — delete topic, comments and likes

function json(data, status = 200) {
  return Response.json(data, { status });
}

export async function onRequestGet(context) {
  const id = new URL(context.request.url).searchParams.get("id");
  const topic = await context.env.DB.prepare(
    `SELECT t.*,
       (SELECT COUNT(*) FROM likes l WHERE l.topic_id = t.id) AS like_count,
       (SELECT COUNT(*) FROM comments c WHERE c.topic_id = t.id) AS comment_count
     FROM topics t WHERE t.id = ?`
  ).bind(id).first();
  if (!topic) return json({ error: "Topic not found." }, 404);
  return json(topic);
}

export async function onRequestPut(context) {
  const id = new URL(context.request.url).searchParams.get("id");
  const { title, body } = await context.request.json();
  if (!title || !body) return json({ error: "Title and details are required." }, 400);
  const result = await context.env.DB.prepare(
    `UPDATE topics SET title = ?, body = ? WHERE id = ?`
  ).bind(title.trim(), body.trim(), id).run();
  if (result.meta.changes === 0) return json({ error: "Topic not found." }, 404);
  return json({ ok: true });
}

export async function onRequestDelete(context) {
  const id = new URL(context.request.url).searchParams.get("id");
  const db = context.env.DB;
  await db.batch([
    db.prepare(`DELETE FROM comments WHERE topic_id = ?`).bind(id),
    db.prepare(`DELETE FROM likes WHERE topic_id = ?`).bind(id),
    db.prepare(`DELETE FROM topics WHERE id = ?`).bind(id),
  ]);
  return json({ ok: true });
}
