import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("protected content uses server-side password hashes instead of client encryption", async () => {
  const [post, unlockRoute] = await Promise.all([
    readFile(new URL("./fixtures/posts/encrypted-post.md", import.meta.url), "utf8"),
    readFile(new URL("../app/api/unlock/post/[...slug]/route.ts", import.meta.url), "utf8"),
  ]);
  assert.match(post, /passwordHash:\s*["']scrypt\$v1\$/);
  assert.doesNotMatch(post, /^password:/m);
  assert.match(unlockRoute, /verifyPassword/);
  await assert.rejects(access(new URL("../src/lib/encryption.ts", import.meta.url)));
});

test("encrypted fixtures keep password-protected content out of home summaries", async () => {
  const source = await readFile(
    new URL("../src/components/features/PostList.tsx", import.meta.url),
    "utf8"
  );
  assert.match(source, /post\.data\.encrypted/);
  assert.match(source, /password protected/i);
});
