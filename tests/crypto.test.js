/**
 * Tests for the crypto helpers (functions/lib/crypto.js) and the edit-token
 * flow (functions/lib/tokens.js), using a fake D1 database.
 * Run with: npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import { newEditToken, safeEqual, sha256Hex } from "../functions/lib/crypto.js";
import { createEditToken, verifyEditToken } from "../functions/lib/tokens.js";

test("sha256Hex matches the known SHA-256 test vector", () => {
  assert.equal(
    sha256Hex("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
});

test("newEditToken returns unique UUIDs", () => {
  const a = newEditToken();
  const b = newEditToken();
  assert.notEqual(a, b);
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test("safeEqual compares in constant time semantics", () => {
  assert.equal(safeEqual("abc", "abc"), true);
  assert.equal(safeEqual("abc", "abd"), false);
  assert.equal(safeEqual("abc", "abcd"), false);
});

function fakeDb(storedHash) {
  return {
    prepare() {
      return {
        bind() {
          return {
            async first() {
              return storedHash ? { edit_token_hash: storedHash } : null;
            },
          };
        },
      };
    },
  };
}

test("edit tokens verify only with the right token", async () => {
  const { token, hash } = createEditToken();
  const db = fakeDb(hash);

  assert.equal(await verifyEditToken(db, "1", token), true);
  assert.equal(await verifyEditToken(db, "1", "wrong-token"), false);
  assert.equal(await verifyEditToken(db, "1", null), false);
  assert.equal(await verifyEditToken(fakeDb(null), "1", token), false);
});
