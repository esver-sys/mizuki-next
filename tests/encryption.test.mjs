import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("encryption implementation uses AES-256-GCM and fresh random nonces", async () => {
  const source = await readFile(new URL("../src/lib/encryption.ts", import.meta.url), "utf8");
  assert.match(source, /createCipheriv\("aes-256-gcm"/);
  assert.match(source, /randomBytes\(saltLength\)/);
  assert.match(source, /randomBytes\(ivLength\)/);
  assert.match(source, /pbkdf2Sync\(password, salt, iterations, keyLength, "sha256"\)/);
  assert.match(source, /verifyPrefix/);
});

test("encrypted fixtures keep password-protected content out of home summaries", async () => {
  const source = await readFile(
    new URL("../src/components/features/PostList.tsx", import.meta.url),
    "utf8"
  );
  assert.match(source, /hideHomeContent/);
  assert.match(source, /password protected/i);
});
