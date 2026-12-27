/**
 * POST /api/contact — validate and store a contact-form message in D1.
 * Email delivery to Muse Mail (casper24@muse.ai) via FormSubmit happens
 * in the browser (app.js): FormSubmit does not deliver server-side
 * Worker/datacenter requests. Muse can also poll /api/contact-inbox
 * (token-protected) as a fallback.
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

  // TODO(whatsapp): notifyWhatsApp(...) hook goes here after CallMeBot setup.
  return json({ ok: true });
}
