// GET /api/comments?topic_id=1 — list comments for a topic
// POST /api/comments?topic_id=1 — add a comment

const SITE_ORIGIN = "https://portfolio-5yp.pages.dev";

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Access-Control-Allow-Origin": SITE_ORIGIN },
  });
}

export async function onRequestGet(context) {
  const id = new URL(context.request.url).searchParams.get("topic_id");
  if (!id || !/^\d{1,10}$/.test(id)) return json({ error: "Invalid topic id." }, 400);
  const { results } = await context.env.DB.prepare(
    `SELECT id, topic_id, author, body, created_at FROM comments WHERE topic_id = ? ORDER BY created_at ASC, id ASC LIMIT 200`
  ).bind(id).all();
  return json(results);
}

export async function onRequestPost(context) {
  const id = new URL(context.request.url).searchParams.get("topic_id");
  if (!id || !/^\d{1,10}$/.test(id)) return json({ error: "Invalid topic id." }, 400);
  let data;
  try {
    data = await context.request.json();
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }
  const { body, author } = data ?? {};
  if (!body) return json({ error: "Comment text is required." }, 400);
  if (body.length > 1000) return json({ error: "Comment too long." }, 400);
  if (author && author.length > 60) return json({ error: "Name too long." }, 400);

  const topic = await context.env.DB.prepare(
    `SELECT id FROM topics WHERE id = ?`
  ).bind(id).first();
  if (!topic) return json({ error: "Topic not found." }, 404);

  const result = await context.env.DB.prepare(
    `INSERT INTO comments (topic_id, author, body) VALUES (?, ?, ?)`
  ).bind(id, author?.trim() || "Anonymous", body.trim()).run();

  return json({ ok: true, id: result.meta.last_row_id }, 201);
}
