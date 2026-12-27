import { test } from "node:test";
import assert from "node:assert/strict";
import { validateContact, isAuthorized } from "../functions/lib/contact.js";

test("validateContact accepts a good message", () => {
  assert.equal(validateContact({ name: "A", email: "a@b.com", message: "Hi" }), null);
});
test("validateContact rejects missing, bad email, oversized", () => {
  assert.ok(validateContact({ name: "", email: "a@b.com", message: "Hi" }));
  assert.ok(validateContact({ name: "A", email: "nope", message: "Hi" }));
  assert.ok(validateContact({ name: "x".repeat(101), email: "a@b.com", message: "Hi" }));
  assert.ok(validateContact({ name: "A", email: "a@b.com", message: "x".repeat(5001) }));
});
test("isAuthorized requires exact Bearer token", () => {
  assert.equal(isAuthorized("Bearer secret123", "secret123"), true);
  assert.equal(isAuthorized("Bearer wrong", "secret123"), false);
  assert.equal(isAuthorized("secret123", "secret123"), false);
  assert.equal(isAuthorized(null, "secret123"), false);
  assert.equal(isAuthorized("Bearer secret123", undefined), false);
});
