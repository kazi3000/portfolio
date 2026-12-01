/**
 * Tests for the validation helpers (functions/lib/validate.js).
 * Run with: npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  CATEGORIES,
  isValidId,
  normalizeCategory,
  validateComment,
  validateTopic,
} from "../functions/lib/validate.js";

test("isValidId accepts plain integers only", () => {
  assert.equal(isValidId("1"), true);
  assert.equal(isValidId("123"), true);
  assert.equal(isValidId("abc"), false);
  assert.equal(isValidId("1; DROP TABLE topics"), false);
  assert.equal(isValidId(""), false);
  assert.equal(isValidId(null), false);
  assert.equal(isValidId(1), false);
});

test("normalizeCategory falls back to General", () => {
  assert.equal(normalizeCategory("Career"), "Career");
  assert.equal(normalizeCategory("Nope"), "General");
  assert.equal(normalizeCategory(undefined), "General");
  assert.deepEqual(CATEGORIES.length, 6);
});

test("validateTopic accepts a good topic", () => {
  assert.equal(validateTopic({ title: "Hello", body: "World" }), null);
  assert.equal(
    validateTopic({ title: "Hello", body: "World", author: "Kazi" }),
    null,
  );
});

test("validateTopic rejects missing or oversized fields", () => {
  assert.equal(validateTopic({ body: "World" }), "Title and details are required.");
  assert.equal(validateTopic({ title: "Hello" }), "Title and details are required.");
  assert.equal(
    validateTopic({ title: "x".repeat(121), body: "World" }),
    "Title or details too long.",
  );
  assert.equal(
    validateTopic({ title: "Hello", body: "x".repeat(2001) }),
    "Title or details too long.",
  );
  assert.equal(
    validateTopic({ title: "Hello", body: "World", author: "x".repeat(61) }),
    "Name too long.",
  );
});

test("validateComment accepts and rejects correctly", () => {
  assert.equal(validateComment({ body: "Nice!" }), null);
  assert.equal(validateComment({}), "Comment text is required.");
  assert.equal(validateComment({ body: "x".repeat(1001) }), "Comment too long.");
});
