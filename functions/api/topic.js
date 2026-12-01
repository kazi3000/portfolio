// GET /api/topic?id=1 — one topic
// PUT /api/topic?id=1 — edit title/body (requires the topic's edit token)
// DELETE /api/topic?id=1 — delete topic, comments and likes (requires the edit token)

const SITE_ORIGIN = "https://portfolio-5yp.pages.dev";

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Access-Control-Allow-Origin": SITE_ORIGIN },
  });
}

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function validId(id) {
  return typeof id === "string" && /^\d{1,10}$/.test(id);
}

async function requireToken(context, id) {
  const token = context.request.headers.get("X-Edit-Token");
  if (!token) return false;
  const row = await context.env.DB.prepare(
    `SELECT edit_token_hash FROM topics WHERE id = ?`
  ).bind(id).first();
  if (!row || !row.edit_token_hash) return false;
  return (await sha256Hex(token)) === row.edit_token_hash;
}

export async function onRequestGet(context) {
  const id = new URL(context.request.url).searchParams.get("id");
  if (!validId(id)) return json({ error: "Invalid topic id." }, 400);
  const topic = await context.env.DB.prepare(
    `SELECT t.id, t.title, t.body, t.category, t.author, t.created_at,
       (SELECT COUNT(*) FROM likes l WHERE l.topic_id = t.id) AS like_count,
       (SELECT COUNT(*) FROM comments c WHERE c.topic_id = t.id) AS comment_count
     FROM topics t WHERE t.id = ?`
  ).bind(id).first();
  if (!topic) return json({ error: "Topic not found." }, 404);
  return json(topic);
}

export async function onRequestPut(context) {
  const id = new URL(context.request.url).searchParams.get("id");
  if (!validId(id)) return json({ error: "Invalid topic id." }, 400);
  if (!(await requireToken(context, id))) {
    return json({ error: "Missing or invalid edit token." }, 403);
  }
  let data;
  try {
    data = await context.request.json();
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }
  const { title, body } = data ?? {};
  if (!title || !body) return json({ error: "Title and details are required." }, 400);
  if (title.length > 120 || body.length > 2000) {
    return json({ error: "Title or details too long." }, 400);
  }
  const result = await context.env.DB.prepare(
    `UPDATE topics SET title = ?, body = ? WHERE id = ?`
  ).bind(title.trim(), body.trim(), id).run();
  if (result.meta.changes === 0) return json({ error: "Topic not found." }, 404);
  return json({ ok: true });
}

export async function onRequestDelete(context) {
  const id = new URL(context.request.url).searchParams.get("id");
  if (!validId(id)) return json({ error: "Invalid topic id." }, 400);
  if (!(await requireToken(context, id))) {
    return json({ error: "Missing or invalid edit token." }, 403);
  }
  const db = context.env.DB;
  await db.batch([
    db.prepare(`DELETE FROM comments WHERE topic_id = ?`).bind(id),
    db.prepare(`DELETE FROM likes WHERE topic_id = ?`).bind(id),
    db.prepare(`DELETE FROM topics WHERE id = ?`).bind(id),
  ]);
  return json({ ok: true });
}
