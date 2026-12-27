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

test("no D1 / Topics backend remains", () => {
  assert.doesNotMatch(app, /\/api\//);
  assert.equal(existsSync(new URL("../functions", import.meta.url)), false);
  assert.equal(existsSync(new URL("../api.js", import.meta.url)), false);
});
