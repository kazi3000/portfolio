# Topics — Post, Discuss, Explore

A topics posting app by Kazi Hossain. Post topics, search and filter them,
like them, comment on them, edit or delete them — all data saved in a
**Cloudflare D1** database.

## What's inside

- `index.html` — post form, search, category filter, sort, topic list
- `styles.css` — dark theme, responsive layout
- `app.js` — talks to the API: list, post, like, comment, edit, delete
- `functions/api/topics.js` — GET list / POST create
- `functions/api/topic.js` — GET one / PUT edit / DELETE topic (by `?id=`)
- `functions/api/like.js` — POST a like (by `?id=`)
- `functions/api/comments.js` — GET / POST comments (by `?topic_id=`)
- `functions/api/contact.js` — leftover from the portfolio starter (unused)
- `wrangler.toml` — Cloudflare Pages config with the D1 binding

## Database

Cloudflare D1 database `topics-db`, bound to the Pages project as variable `DB`.

Tables: `topics`, `comments`, `likes`. They already exist in the `topics-db`
database (created 2026-11-30 via the D1 console in the Cloudflare dashboard).
The schema is:

## Deploy

Already deployed on Cloudflare Pages — every push to `main` redeploys
automatically. To set it up from scratch: connect this repo in
Workers & Pages, framework preset None, no build command, output directory `/`,
and add the D1 binding `DB` → `topics-db` in the project settings.
