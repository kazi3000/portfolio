// Cloudflare Pages Function: handles the contact form at POST /api/contact
// Deploy on Cloudflare Pages (free plan). Set the CONTACT_EMAIL secret in the
// Pages dashboard if you want the form emailed to you via a Mailchannels-style
// integration, or replace the TODO below with your preferred email service
// (e.g. Resend, Mailgun, or Cloudflare Email Routing + a Worker).

export async function onRequestPost(context) {
  try {
    const { name, email, message } = await context.request.json();

    if (!name || !email || !message) {
      return Response.json({ error: "All fields are required." }, { status: 400 });
    }
    if (typeof email !== "string" || !email.includes("@")) {
      return Response.json({ error: "Please provide a valid email address." }, { status: 400 });
    }

    // TODO: send the message. For now, log it (visible in Pages Function logs)
    // and return success so the form works end-to-end once email is wired up.
    console.log("Contact form submission:", { name, email, message });

    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: "Could not process the message." }, { status: 500 });
  }
}
