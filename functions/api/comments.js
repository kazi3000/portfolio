// GET /api/comments?topic_id=1 — list comments for a topic
// POST /api/comments?topic_id=1 — add a comment

function json(data, status = 200) {
  return Response.json(data, { status });
}

export async function onRequestGet(context) {
  const id = new URL(context.request.url).searchParams.get("topic_id");
  const { results } = await context.env.DB.prepare(
    `SELECT * FROM comments WHERE topic_id = ? ORDER BY created_at ASC, id ASC LIMIT 200`
  ).bind(id).all();
  return json(results);
}

export async function onRequestPost(context) {
  const id = new URL(context.request.url).searchParams.get("topic_id");
  const { body, author } = await context.request.json();
  if (!body) return json({ error: "Comment text is required." }, 400);
  if (body.length > 1000) return json({ error: "Comment too long." }, 400);

  const topic = await context.env.DB.prepare(
    `SELECT id FROM topics WHERE id = ?`
  ).bind(id).first();
  if (!topic) return json({ error: "Topic not found." }, 404);

  const result = await context.env.DB.prepare(
    `INSERT INTO comments (topic_id, author, body) VALUES (?, ?, ?)`
  ).bind(id, author?.trim() || "Anonymous", body.trim()).run();

  return json({ ok: true, id: result.meta.last_row_id }, 201);
}
