// POST /api/like?id=1 — add a like to a topic

export async function onRequestPost(context) {
  const id = new URL(context.request.url).searchParams.get("id");
  const topic = await context.env.DB.prepare(
    `SELECT id FROM topics WHERE id = ?`
  ).bind(id).first();
  if (!topic) return Response.json({ error: "Topic not found." }, 404);

  await context.env.DB.prepare(
    `INSERT INTO likes (topic_id) VALUES (?)`
  ).bind(id).run();

  const { like_count } = await context.env.DB.prepare(
    `SELECT COUNT(*) AS like_count FROM likes WHERE topic_id = ?`
  ).bind(id).first();
  return Response.json({ ok: true, like_count });
}
