// GET /api/topics — list topics with like/comment counts
// POST /api/topics — create a topic, returns a one-time edit token
// Requires a D1 binding named DB on the Pages project.

const ALLOWED_CATEGORIES = ["General", "Technology", "Programming", "Career", "Ideas", "Other"];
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

export async function onRequestGet(context) {
  const { results } = await context.env.DB.prepare(
    `SELECT t.id, t.title, t.body, t.category, t.author, t.created_at,
       (SELECT COUNT(*) FROM likes l WHERE l.topic_id = t.id) AS like_count,
       (SELECT COUNT(*) FROM comments c WHERE c.topic_id = t.id) AS comment_count
     FROM topics t ORDER BY t.created_at DESC, t.id DESC LIMIT 100`
  ).all();
  return json(results);
}

export async function onRequestPost(context) {
  let data;
  try {
    data = await context.request.json();
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }
  const { title, body, category, author } = data ?? {};

  if (!title || !body) return json({ error: "Title and details are required." }, 400);
  if (title.length > 120 || body.length > 2000) {
    return json({ error: "Title or details too long." }, 400);
  }
  if (author && author.length > 60) return json({ error: "Name too long." }, 400);

  const cat = ALLOWED_CATEGORIES.includes(category) ? category : "General";
  const token = crypto.randomUUID();
  const tokenHash = await sha256Hex(token);

  const result = await context.env.DB.prepare(
    `INSERT INTO topics (title, body, category, author, edit_token_hash) VALUES (?, ?, ?, ?, ?)`
  )
    .bind(title.trim(), body.trim(), cat, author?.trim() || "Anonymous", tokenHash)
    .run();

  // The edit token is shown to the poster once only. It is never stored
  // in plain text and never returned by any GET endpoint.
  return json({ ok: true, id: result.meta.last_row_id, edit_token: token }, 201);
}
