/**
 * POST /api/contact — store a contact-form message in D1 and email it to
 * Muse Mail (casper24@muse.ai) via FormSubmit, so Muse can alert Kazi.
 * Muse can also poll /api/contact-inbox (token-protected) as a fallback.
 * Future: a WhatsApp notify hook (CallMeBot, pending slots) can be called
 * after the INSERT once activated; intentionally not wired yet.
 */
import { json, readJson } from "../lib/http.js";
import { validateContact } from "../lib/contact.js";

export async function ensureContactTable(db) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS contact_messages (
         id INTEGER PRIMARY KEY AUTOINCREMENT,
         name TEXT NOT NULL,
         email TEXT NOT NULL,
         message TEXT NOT NULL,
         created_at TEXT NOT NULL DEFAULT (datetime('now')),
         notified INTEGER NOT NULL DEFAULT 0
       )`,
    )
    .run();
}

export async function onRequestPost(context) {
  const parsed = await readJson(context.request);
  if (parsed.error) return json({ error: parsed.error }, 400);
  const { name, email, message } = parsed.data;
  const error = validateContact({ name, email, message });
  if (error) return json({ error }, 400);

  await ensureContactTable(context.env.DB);
  await context.env.DB.prepare(
    `INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)`,
  )
    .bind(name.trim(), email.trim(), message.trim())
    .run();

  await emailToMuseMail({ name: name.trim(), email: email.trim(), message: message.trim() });

  // TODO(whatsapp): notifyWhatsApp(...) hook goes here after CallMeBot setup.
  return json({ ok: true });
}

/**
 * Best-effort email to Muse Mail via FormSubmit AJAX.
 * Failure never fails the form response — the message is already in D1.
 * Logs status only, never message content.
 */
export async function emailToMuseMail({ name, email, message }) {
  try {
    const res = await fetch("https://formsubmit.co/ajax/casper24@muse.ai", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        // FormSubmit ties the activated form to the site origin; without
        // these headers a server-side fetch is rejected/ignored.
        Referer: "https://kazihossain.is-a.dev/",
        Origin: "https://kazihossain.is-a.dev",
      },
      body: JSON.stringify({
        name,
        email,
        message,
        _subject: "New contact message from kazihossain.is-a.dev",
        _template: "table",
        _captcha: "false",
      }),
      signal: AbortSignal.timeout(5000),
    });
    let detail = "";
    try {
      const data = await res.json();
      detail = `success=${data?.success} message=${String(data?.message || "").slice(0, 120)}`;
    } catch {
      detail = "non-json response";
    }
    console.log("contact email via formsubmit.co status:", res.status, detail);
  } catch (err) {
    console.log("contact email via formsubmit.co failed:", err?.name || "error");
  }
}
