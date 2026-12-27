# Portfolio — Kazi Hossain

Personal portfolio of Kazi Hossain — Delivery Architect and Senior Software
Engineer in Orlando, FL. AI agentic software development (RAG, MCP), Java
microservices, cloud-native delivery, data engineering. Live at
https://kazihossain.is-a.dev — reflects Resume v1.0 (Dec 26, 2026). Static
site deployed on Cloudflare Pages (free plan); no database, one small
Pages Function (`functions/api/meta.js`, see Contact agent below).

## Sections

- **Design** — Premium visual redesign (Dec 26, 2026): gradient hero, glass cards, reveal-on-scroll, and a persisted light/dark theme toggle (dark default, respects `prefers-color-scheme`); no external fonts or assets.
- **About** — Delivery Architect at Deloitte since 2015 (VA, IRS, North Dakota, Michigan), Barclays, LeanLogistics, MGH Group; BSc IUB 2000–2004; Orlando, FL
- **Experience** — Job experience timeline (added Dec 26, 2026 at Kazi's request, from Resume v1.0): Deloitte Apr 2015–Present (VA, IRS, State of Michigan, State of North Dakota), Barclays Investment Bank 2011–2015, LeanLogistics 2010–2011, MGH Group Sep 2004–Jan 2009, plus education card (B.S. Computer Science, Independent University Bangladesh, 2000–2004)
- **Skills** — AI agentic development, RAG, MCP, Java, Spring Boot, microservices, REST APIs, event-driven architecture, Python, AWS, Google Cloud, OpenShift, Kubernetes, Docker, CI/CD, DevSecOps, data engineering, Informatica, delivery architecture, Scrum, test automation
- **Contact agent** — Guided chat-style assistant (Dec 26, 2026, replaces the contact form; simplified same day at Kazi's request): collects exactly name (min 2 chars), valid email (validated, re-asks until valid), and message or opportunity (min 10 chars), shows a summary, then the browser posts to FormSubmit, which emails Muse Mail (`casper24@muse.ai`) so Muse alerts Kazi with a summary. Accessible (`aria-live`, labels, keyboard, reduced-motion), with retry and a direct-email fallback. CSP `connect-src` allows `https://formsubmit.co`.

  **Visitor metadata (added Dec 26, 2026 at Kazi's request):** at send time,
  without asking the visitor anything extra, the email also includes
  standard form metadata as extra fields — `visitor_ip`,
  `visitor_location` (coarse city/region/country/postal code),
  `visitor_isp` (ISP + ASN), `visitor_network` (Cloudflare colo, HTTP/TLS
  versions), `visitor_device`, `visitor_browser` (user agent),
  `visitor_language`, `visitor_timezone`, `visitor_screen` (screen +
  viewport + pixel ratio), `visitor_connection`, `visitor_referrer`,
  `visitor_page`, and `submitted_at`. Server-side values come from the
  same-origin `GET /api/meta` Pages Function (Cloudflare request data,
  `Cache-Control: no-store`, cross-site calls rejected); the browser
  fetches it with a 1.5s timeout and sends the message without it if it
  fails. Not collected, because websites cannot access them: machine/host
  name, MAC address, local/LAN IP. No precise geolocation (no permission
  prompt, no latitude/longitude) and no fingerprinting. The metadata is
  not shown in the visitor-facing summary card. A WhatsApp notify hook (CallMeBot) may be added once CallMeBot slots open and it is activated.

## Removed Dec 26, 2026

Topics and all D1 functionality were deleted at Kazi's request: the Topics
UI, the `/api/topics|topic|like|comments|contact|contact-inbox` Pages
Functions, shared backend libraries, rate limiting, and the D1 binding in
`wrangler.toml`. The `topics-db` D1 database itself still exists in the
Cloudflare dashboard (no code uses it) and can be deleted there manually.

## Project structure

```text
.
├── index.html    # About, Experience, Skills, Contact agent + rich metadata
├── styles.css    # Premium design, light/dark themes, agent chat styles
├── app.js        # Theme toggle, reveal-on-scroll, guided contact agent
├── functions/
│   └── api/meta.js # GET /api/meta — visitor request metadata for the contact email
├── og.svg        # Social preview image
├── _headers      # Security headers (CSP, X-Frame-Options, ...)
├── wrangler.toml # Pages config (static, no bindings)
├── package.json  # Scripts, engines, devDependencies
└── tests/        # node:test smoke tests (agent, metadata fields, /api/meta)
```

## Development

```bash
npm install     # install dev tools (Prettier, Wrangler)
npm test        # run the test suites
npm run check   # syntax-check app.js
npm run format  # format with Prettier
npm run dev     # local dev server (Wrangler Pages)
npm run deploy  # deploy to Cloudflare Pages
```

## Security

- Strict CSP (`default-src 'self'`, no inline script/style; `connect-src`
  additionally allows only `https://formsubmit.co` for the contact agent),
  `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy` via
  `_headers`.
- No database or secrets in this repo. Contact messages (plus the standard
  visitor metadata documented above) go from the visitor's browser to
  FormSubmit to Muse Mail; nothing is stored here. `/api/meta` only echoes
  the caller's own Cloudflare request metadata back to their browser.
- All agent-rendered content uses `textContent` — no HTML injection.

## Deploy

Deployed on Cloudflare Pages at https://portfolio-5yp.pages.dev/ — every push
to `main` redeploys automatically. To set it up from scratch: connect this
repo in Workers & Pages, framework preset None, no build command, output
directory `/`. No bindings or environment variables are needed.
