# Portfolio — Kazi Hossain

Personal portfolio of Kazi Hossain — Delivery Architect and Senior Software
Engineer in Orlando, FL. AI agentic software development (RAG, MCP), Java
microservices, cloud-native delivery, data engineering. Live at
https://kazihossain.is-a.dev — reflects Resume v1.0 (Dec 26, 2026). Built with Node.js standards
and deployed on Cloudflare Pages (free plan).

## Sections

- **Design** — Premium visual redesign (Dec 26, 2026): gradient hero, glass cards, reveal-on-scroll, and a persisted light/dark theme toggle (dark default, respects `prefers-color-scheme`); no external fonts or assets.

- **About** — Delivery Architect at Deloitte since 2015 (VA, IRS, North Dakota, Michigan), Barclays, LeanLogistics, MGH Group; BSc IUB 2000–2004; Orlando, FL
- **Experience** — Job experience timeline (added Dec 26, 2026 at Kazi's request, from Resume v1.0): Deloitte Apr 2015–Present (VA, IRS, State of Michigan, State of North Dakota), Barclays Investment Bank 2011–2015, LeanLogistics 2010–2011, MGH Group Sep 2004–Jan 2009, plus education card (B.S. Computer Science, Independent University Bangladesh, 2000–2004)
- **Skills** — AI agentic development, RAG, MCP, Java, Spring Boot, microservices, REST APIs, event-driven architecture, Python, AWS, Google Cloud, OpenShift, Kubernetes, Docker, CI/CD, DevSecOps, data engineering, Informatica, delivery architecture, Scrum, test automation
- **Topics UI removed (Dec 26, 2026)** — at Kazi's request the Topics nav/section was removed from the page (UI only, reversible). Backend routes (`/api/topics`, `/api/topic`, `/api/like`, `/api/comments`), D1 data, and `api.js` are retained for possible restore; no data was deleted.
- **Contact** — form posts to `/api/contact`, which validates and stores messages in the D1 `contact_messages` table; on success the browser then posts to FormSubmit, which emails Muse Mail (`casper24@muse.ai`) so Muse alerts Kazi (FormSubmit does not deliver server-side Worker requests, so this call is client-side; email failure never fails the form and the D1 copy is retained). CSP `connect-src` allows `https://formsubmit.co` for this. The token-protected `/api/contact-inbox` endpoint (Bearer `CONTACT_INBOX_TOKEN` Pages env var) is retained as a polling fallback. A WhatsApp notify hook (CallMeBot) will be added in `contact.js` once CallMeBot slots open and it is activated

## Project structure

```text
.
├── index.html            # About, Experience, Skills, Contact + rich metadata
├── styles.css            # Dark theme, responsive layout
├── app.js                # Front-end entry point (ES module)
├── api.js                # Typed client for the Topics API (retained; UI removed)
├── _headers              # Security headers (CSP, X-Frame-Options, ...)
├── wrangler.toml         # Pages config: nodejs_compat + D1 binding
├── package.json          # Scripts, engines, devDependencies
├── functions/
│   ├── _middleware.js    # Rate limiting for all /api/* routes
│   ├── api/              # Thin route handlers (topics, topic, like, comments, contact, contact-inbox)
│   └── lib/              # Shared modules: http, crypto, validate, tokens, rate-limit
└── tests/                # node:test suites for the shared modules
```

## Node.js standards

- ES modules throughout (`"type": "module"`), Node 20+.
- Backend uses Node.js APIs via the `nodejs_compat` compatibility flag
  (`node:crypto` for hashing and constant-time token comparison).
- Shared logic lives in `functions/lib/`; route handlers stay thin.
- Tests use the built-in `node:test` runner — no test framework dependency.
- Formatting with Prettier (`.prettierrc`).

## Development

```bash
npm install     # install dev tools (Prettier, Wrangler)
npm test        # run the test suites
npm run check   # syntax-check every JavaScript file
npm run format  # format with Prettier
npm run dev     # local dev server (Wrangler Pages)
npm run deploy  # deploy to Cloudflare Pages
```

## API

| Route | Method | Description |
| --- | --- | --- |
| `/api/topics` | GET | List topics with like/comment counts |
| `/api/topics` | POST | Create a topic (returns a one-time edit token) |
| `/api/topic?id=…` | GET / PUT / DELETE | One topic; PUT/DELETE need the `X-Edit-Token` header |
| `/api/like?id=…` | POST | Like a topic (one per IP) |
| `/api/comments?topic_id=…` | GET / POST | List / add comments |
| `/api/contact` | POST | Validate + store a contact-form message in D1 (browser emails Muse Mail via FormSubmit) |
| `/api/contact-inbox` | GET / POST | Token-protected: list unnotified messages / mark notified (Muse alerts) |

## Database

Cloudflare D1 database `topics-db` (ID `f8f77342-c1ab-4233-8d3f-0b2adcad6fa6`),
bound to the Pages project as variable `DB` in both Preview and Production.

Tables: `topics`, `comments`, `likes`, `rate_limits` (created lazily by the
middleware). The schema lives in `migrations/` in the local working copy.

## Security

- **Ownership tokens:** creating a topic returns a one-time edit token; only its
  SHA-256 hash is stored. Edit and delete require the token in the
  `X-Edit-Token` header, compared in constant time, so strangers cannot edit
  or wipe other people's topics. The front end keeps the token in localStorage
  and only shows Edit/Delete on topics posted from that browser.
- **One like per IP:** likes store a SHA-256 hash of the visitor IP with a
  unique `(topic_id, ip_hash)` index, so like counts cannot be inflated.
- **Rate limiting:** enforced in code (`functions/lib/rate-limit.js`) — 60 API
  requests per minute per IP, 429 beyond that. The Cloudflare dashboard rule
  was not an option: the free plan's single rule slot is already used by the
  "Leaked credential check" rule, so no upgrade was needed.
- **Input validation:** server-side length limits on all fields, category
  allow-list, numeric `id` checks, and clean 400s for malformed JSON.
- **Parameterized queries everywhere** — no SQL injection. All rendered
  content is HTML-escaped — no stored XSS. API responses allow only the
  site's own origin (`Access-Control-Allow-Origin`), not `*`.

## Deploy

Deployed on Cloudflare Pages at https://portfolio-5yp.pages.dev/ — every push to
`main` redeploys automatically. To set it up from scratch: connect this repo in
Workers & Pages, framework preset None, no build command, output directory `/`,
and add the D1 binding `DB` → `topics-db` in the project settings.
