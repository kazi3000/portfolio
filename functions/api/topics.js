// GET /api/topics — list topics with like/comment counts
// POST /api/topics — create a topic
// Requires a D1 binding named DB on the Pages project.

function json(data, status = 200) {
  return Response.json(data, { status });
}

export async function onRequestGet(context) {
  const { results } = await context.env.DB.prepare(
    `SELECT t.*, 
       (SELECT COUNT(*) FROM likes l WHERE l.topic_id = t.id) AS like_count,
       (SELECT COUNT(*) FROM comments c WHERE c.topic_id = t.id) AS comment_count
     FROM topics t ORDER BY t.created_at DESC, t.id DESC LIMIT 100`
  ).all();
  return json(results);
}

export async function onRequestPost(context) {
  const { title, body, category, author } = await context.request.json();

  if (!title || !body) return json({ error: "Title and details are required." }, 400);
  if (title.length > 120 || body.length > 2000) {
    return json({ error: "Title or details too long." }, 400);
  }

  const result = await context.env.DB.prepare(
    `INSERT INTO topics (title, body, category, author) VALUES (?, ?, ?, ?)`
  )
    .bind(title.trim(), body.trim(), category || "General", author?.trim() || "Anonymous")
    .run();

  return json({ ok: true, id: result.meta.last_row_id }, 201);
}
