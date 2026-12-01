# Portfolio — Kazi Hossain

Personal portfolio of Kazi Hossain — Technical Delivery Manager, Java developer,
AI agentic software development, data engineering.

## Sections

- **About** — Deloitte since 2015, Barclays, LeanLogistics, MGH Group; BSc IUB 2000–2004
- **Skills** — Java, AI Agentic Development, Data Engineering, Data Warehousing, Informatica, AWS, Google Cloud, Technical Delivery
- **Topics** — replaces the old Projects section: post topics, search and filter them, like them, comment on them, edit or delete them. All data is saved in a **Cloudflare D1** database (`topics-db`), not in the browser.
- **Contact** — form handled by the Cloudflare Pages Function at `/api/contact` (email delivery is still a TODO in that function)

## What's inside

- `index.html` — About, Skills, Topics, Contact
- `styles.css` — dark theme, responsive layout
- `app.js` — topics (list, post, like, comment, edit, delete) + contact form
- `functions/api/topics.js` — GET list / POST create
- `functions/api/topic.js` — GET one / PUT edit / DELETE topic (by `?id=`)
- `functions/api/like.js` — POST a like (by `?id=`)
- `functions/api/comments.js` — GET / POST comments (by `?topic_id=`)
- `functions/api/contact.js` — POST contact form
- `wrangler.toml` — Cloudflare Pages config with the D1 binding (`DB` → `topics-db`)
- `_headers` — security headers (CSP, X-Frame-Options, Permissions-Policy, same-origin CORS)
- `functions/_middleware.js` — rate limiting (60 API requests/min per IP, via D1)

## Security

- **Ownership tokens:** creating a topic returns a one-time edit token; only its
  SHA-256 hash is stored. Edit and delete require the token in the
  `X-Edit-Token` header, so strangers cannot edit or wipe other people's topics.
  The front end keeps the token in localStorage and only shows Edit/Delete on
  topics posted from that browser.
- **One like per IP:** likes store a SHA-256 hash of the visitor IP with a
  unique `(topic_id, ip_hash)` index, so like counts cannot be inflated.
- **Rate limiting:** enforced in code (`functions/_middleware.js`) with a D1
  table — 60 API requests per minute per IP, 429 beyond that. The Cloudflare
  dashboard rule was not an option: the free plan's single rule slot is
  already used by the "Leaked credential check" rule, so no upgrade was needed.
- **Input validation:** server-side length limits on all fields, category
  allow-list, numeric `id` checks, and clean 400s for malformed JSON.
- **Parameterized queries everywhere** — no SQL injection. All rendered
  content is HTML-escaped — no stored XSS. API responses allow only the
  site's own origin (`Access-Control-Allow-Origin`), not `*`.

## Database

Cloudflare D1 database `topics-db` (ID `f8f77342-c1ab-4233-8d3f-0b2adcad6fa6`),
bound to the Pages project as variable `DB` in both Preview and Production.

Tables: `topics`, `comments`, `likes` (created 2026-11-30 via the D1 console).

## Deploy

Deployed on Cloudflare Pages at https://portfolio-5yp.pages.dev/ — every push to
`main` redeploys automatically. To set it up from scratch: connect this repo in
Workers & Pages, framework preset None, no build command, output directory `/`,
and add the D1 binding `DB` → `topics-db` in the project settings.
