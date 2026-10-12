import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");

test("content fixtures preserve aliases, drafts, and extended Markdown examples", async () => {
  const encrypted = await read("tests/fixtures/posts/encrypted-post.md");
  const extended = await read("tests/fixtures/posts/markdown-extended.md");
  const mermaid = await read("tests/fixtures/posts/markdown-mermaid.md");
  assert.match(encrypted, /alias:\s*["']encrypted-example/);
  assert.match(encrypted, /encrypted:\s*true/);
  assert.match(extended, /::github\{repo=/);
  assert.match(extended, /:::note/);
  assert.match(extended, /```plantuml/);
  assert.match(mermaid, /```mermaid/);
});

test("album fixtures expose the visible/encrypted contract", async () => {
  const visible = JSON.parse(await read("public/images/albums/AcgExample/info.json"));
  const encrypted = JSON.parse(await read("content/albums/EncryptedExample/info.json"));
  const hidden = JSON.parse(await read("public/images/albums/HiddenExample/info.json"));
  assert.equal(visible.hidden, false);
  assert.match(encrypted.passwordHash, /^scrypt\$v1\$/);
  assert.equal(Object.hasOwn(encrypted, "password"), false);
  assert.equal(hidden.hidden, true);
});
