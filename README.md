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

## Database

Cloudflare D1 database `topics-db` (ID `f8f77342-c1ab-4233-8d3f-0b2adcad6fa6`),
bound to the Pages project as variable `DB` in both Preview and Production.

Tables: `topics`, `comments`, `likes` (created 2026-11-30 via the D1 console).

## Deploy

Deployed on Cloudflare Pages at https://portfolio-5yp.pages.dev/ — every push to
`main` redeploys automatically. To set it up from scratch: connect this repo in
Workers & Pages, framework preset None, no build command, output directory `/`,
and add the D1 binding `DB` → `topics-db` in the project settings.
