import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");

test("guided contact agent is present, old form is gone", () => {
  assert.match(html, /id="contact-agent"/);
  assert.match(html, /aria-live="polite"/);
  assert.doesNotMatch(html, /id="contact-form"/);
});

test("agent collects name, valid email, message/opportunity and emails Muse Mail", () => {
  assert.match(app, /What's your name\?/);
  assert.match(app, /v\.length < 2/);
  assert.match(app, /emailOk/);
  assert.match(app, /What's the message or opportunity\?/);
  assert.match(app, /v\.length < 10/);
  assert.match(app, /formsubmit\.co\/ajax\/casper24@muse\.ai/);
  assert.doesNotMatch(app, /answers\.topic|answers\.timeline|askChips|agent-chip/);
});

test("no D1 / Topics backend remains; only the /api/meta function exists", () => {
  assert.doesNotMatch(app, /\/api\/(topics|topic|like|comments|contact)/);
  assert.equal(existsSync(new URL("../functions/api/meta.js", import.meta.url)), true);
  assert.equal(existsSync(new URL("../functions/api/contact.js", import.meta.url)), false);
  assert.equal(existsSync(new URL("../api.js", import.meta.url)), false);
});

test("success text does not mention Muse or an agent", () => {
  assert.match(app, /Thanks — I've passed this to Kazi\. He'll reply to your email\./);
  assert.doesNotMatch(app, /Muse agent|Kazi's Muse/);
});

test("contact email silently includes standard visitor metadata fields", () => {
  assert.match(app, /collectMetadata/);
  assert.match(app, /fetch\("\/api\/meta"/);
  assert.match(app, /AbortController/); // short timeout; never blocks the message
  for (const field of [
    "visitor_ip", "visitor_location", "visitor_isp", "visitor_network",
    "visitor_device", "visitor_browser", "visitor_language",
    "visitor_timezone", "visitor_screen", "visitor_connection",
    "visitor_referrer", "visitor_page", "submitted_at",
  ]) {
    assert.match(app, new RegExp(field), field);
  }
  // No permission prompts / precise geolocation / fingerprinting.
  assert.doesNotMatch(app, /geolocation|getCurrentPosition|canvas|AudioContext/);
});

test("/api/meta returns Cloudflare request metadata, no-store, no coordinates", async () => {
  const { onRequestGet } = await import("../functions/api/meta.js");
  const request = new Request("https://kazihossain.is-a.dev/api/meta", {
    headers: {
      "cf-connecting-ip": "203.0.113.7",
      "user-agent": "TestBrowser/1.0",
      "accept-language": "en-US",
    },
  });
  request.cf = {
    country: "US", region: "Florida", regionCode: "FL", city: "Orlando",
    postalCode: "32801", timezone: "America/New_York", asn: 12345,
    asOrganization: "Example ISP", colo: "MIA", httpProtocol: "HTTP/2",
    tlsVersion: "TLSv1.3", latitude: "28.5", longitude: "-81.3",
  };
  const res = await onRequestGet({ request });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const body = await res.json();
  assert.equal(body.ip, "203.0.113.7");
  assert.equal(body.city, "Orlando");
  assert.equal(body.country, "US");
  assert.equal(body.asOrganization, "Example ISP");
  assert.equal(body.colo, "MIA");
  assert.equal(body.userAgent, "TestBrowser/1.0");
  assert.equal("latitude" in body, false);
  assert.equal("longitude" in body, false);
});

test("/api/meta rejects cross-site browser calls", async () => {
  const { onRequestGet } = await import("../functions/api/meta.js");
  const request = new Request("https://kazihossain.is-a.dev/api/meta", {
    headers: { "sec-fetch-site": "cross-site" },
  });
  const res = await onRequestGet({ request });
  assert.equal(res.status, 403);
});

test("SEO bundle: zahidhossain.com canonical, robots, sitemap, www redirect, HSTS", () => {
  assert.match(html, /rel="canonical" href="https:\/\/zahidhossain\.com\/"/);
  assert.match(html, /property="og:url" content="https:\/\/zahidhossain\.com\/"/);
  assert.doesNotMatch(html, /kazihossain\.is-a\.dev/);
  const robots = readFileSync(new URL("../robots.txt", import.meta.url), "utf8");
  assert.match(robots, /Sitemap: https:\/\/zahidhossain\.com\/sitemap\.xml/);
  const sitemap = readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8");
  assert.match(sitemap, /<loc>https:\/\/zahidhossain\.com\/<\/loc>/);
  const redirects = readFileSync(new URL("../_redirects", import.meta.url), "utf8");
  assert.match(redirects, /https:\/\/www\.zahidhossain\.com\/\* https:\/\/zahidhossain\.com\/:splat 301/);
  const headers = readFileSync(new URL("../_headers", import.meta.url), "utf8");
  assert.match(headers, /Strict-Transport-Security: max-age=31536000; includeSubDomains/);
  assert.doesNotMatch(headers, /preload/);
});

test("CSP allows Cloudflare Web Analytics beacon, other directives preserved", () => {
  const headers = readFileSync(new URL("../_headers", import.meta.url), "utf8");
  assert.match(headers, /script-src 'self' https:\/\/static\.cloudflareinsights\.com;/);
  assert.match(headers, /connect-src 'self' https:\/\/formsubmit\.co https:\/\/cloudflareinsights\.com;/);
  assert.match(headers, /frame-ancestors 'none'/);
  assert.match(headers, /X-Frame-Options: DENY/);
  assert.match(headers, /Strict-Transport-Security: max-age=31536000; includeSubDomains/);
});

test("resume PDF download button in hero links to the PDF", () => {
  assert.match(html, /href="\/kazi-hossain-resume\.pdf" download/);
  assert.match(html, /Download Resume \(PDF\)/);
  assert.match(html, /aria-label="Download Kazi Hossain's resume as PDF"/);
  assert.equal(existsSync(new URL("../kazi-hossain-resume.pdf", import.meta.url)), true);
});

test("contact subjects use the visitor's domain, not a hardcoded one", () => {
  assert.match(app, /_subject: `New contact message from \$\{location\.hostname\}`/);
  assert.match(app, /encodeURIComponent\(`Contact from \$\{location\.hostname\}`\)/);
  assert.doesNotMatch(app, /contact message from kazihossain|Contact from kazihossain/);
});

test("contact agent does not scroll or steal focus before user interaction", () => {
  // Page must load at the top: greeting bubble / first input must not
  // scrollIntoView or autofocus until the visitor engages the agent.
  assert.match(app, /let engaged = false/);
  assert.match(app, /"pointerdown", "keydown", "focusin"/);
  assert.match(app, /if \(engaged\) div\.scrollIntoView/);
  assert.match(app, /if \(engaged\) input\.focus\(\)/);
  assert.match(app, /if \(engaged\) send\.focus\(\)/);
  // No unguarded scroll/focus calls remain.
  assert.doesNotMatch(app, /^\s+div\.scrollIntoView/m);
  assert.doesNotMatch(app, /^\s+input\.focus\(\)/m);
  assert.doesNotMatch(app, /^\s+send\.focus\(\)/m);
});

test("assets are versioned and HTML/JS/CSS revalidate so fixes reach visitors immediately", () => {
  assert.match(html, /href="styles\.css\?v=20261226b"/);
  assert.match(html, /src="app\.js\?v=20261226b"/);
  assert.doesNotMatch(html, /href="styles\.css"/);
  assert.doesNotMatch(html, /src="app\.js"/);
  const headers = readFileSync(new URL("../_headers", import.meta.url), "utf8");
  for (const path of ["/", "/index.html", "/app.js", "/styles.css"]) {
    assert.match(
      headers,
      new RegExp(`^${path.replace("/", "\\/")}\\n  Cache-Control: public, max-age=0, must-revalidate$`, "m"),
      path,
    );
  }
  assert.doesNotMatch(headers, /no-store/);
  // Existing security headers preserved.
  assert.match(headers, /Content-Security-Policy:/);
  assert.match(headers, /Strict-Transport-Security: max-age=31536000; includeSubDomains/);
});
