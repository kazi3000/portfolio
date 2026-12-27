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

test("agent collects structured fields and emails Muse Mail via FormSubmit", () => {
  for (const chip of ["Job opportunity", "Consulting", "Project", "Other",
                      "ASAP", "This month", "Flexible", "Just exploring"])
    assert.ok(app.includes(chip), chip);
  assert.match(app, /formsubmit\.co\/ajax\/casper24@muse\.ai/);
  assert.match(app, /topic: answers\.topic/);
  assert.match(app, /timeline: answers\.timeline/);
});

test("no D1 / Topics backend remains", () => {
  assert.doesNotMatch(app, /\/api\//);
  assert.equal(existsSync(new URL("../functions", import.meta.url)), false);
  assert.equal(existsSync(new URL("../api.js", import.meta.url)), false);
});
