# Portfolio — Kazi Hossain

Personal portfolio starter, built from scratch. Static site with dynamic
features, ready to deploy on **Cloudflare Pages (free plan)**.

## What's inside

- `index.html` — hero, about, skills, live projects, contact form
- `styles.css` — dark theme, responsive layout
- `app.js` — loads public GitHub repos live from the GitHub API and submits
  the contact form
- `functions/api/contact.js` — Cloudflare Pages Function that receives the
  contact form (wire up your email service of choice where marked TODO)
- `wrangler.toml` — Cloudflare Pages project config

## Deploy on Cloudflare Pages (free)

1. Push this repo to GitHub.
2. In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**.
3. Pick this repository. Framework preset: **None**. Build command: *(leave empty)*.
   Output directory: `/` (root).
4. Deploy. Your site is live at `https://portfolio.pages.dev`.
5. Add a custom domain in Pages settings — e.g. `kazihossain.is-a.dev`.

## Local preview

Just open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

Note: the contact form posts to `/api/contact`, which only works once the
site is deployed on Cloudflare Pages (or run locally with `npx wrangler pages dev .`).

## Customize

- Edit the About text and skills in `index.html`.
- Change `GITHUB_USER` in `app.js` if the GitHub username changes.
- Style it your way in `styles.css`.
