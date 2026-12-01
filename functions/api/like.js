// POST /api/like?id=1 — add a like to a topic.
// One like per IP address per topic (IP is hashed before storage).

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

export async function onRequestPost(context) {
  const id = new URL(context.request.url).searchParams.get("id");
  if (!id || !/^\d{1,10}$/.test(id)) return json({ error: "Invalid topic id." }, 400);

  const topic = await context.env.DB.prepare(
    `SELECT id FROM topics WHERE id = ?`
  ).bind(id).first();
  if (!topic) return json({ error: "Topic not found." }, 404);

  const ip = context.request.headers.get("CF-Connecting-IP") || "unknown";
  const ipHash = await sha256Hex(ip);

  // INSERT OR IGNORE: a second like from the same IP is a no-op thanks to
  // the unique (topic_id, ip_hash) index, so the count cannot be inflated.
  const insert = await context.env.DB.prepare(
    `INSERT OR IGNORE INTO likes (topic_id, ip_hash) VALUES (?, ?)`
  ).bind(id, ipHash).run();

  const { like_count } = await context.env.DB.prepare(
    `SELECT COUNT(*) AS like_count FROM likes WHERE topic_id = ?`
  ).bind(id).first();
  return json({ ok: true, like_count, liked: insert.meta.changes === 1 });
}
