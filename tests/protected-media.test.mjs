import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

// 这两个模块只依赖 node:crypto，可直接以 type-stripping 方式导入做行为级测试
const { signedAlbumMediaUrl, verifyAlbumMediaToken } =
  await import("../src/lib/protected-media.ts");
const { createPasswordHash, verifyPassword } = await import("../src/lib/passwords.ts");

process.env.CONTENT_MEDIA_SIGNING_SECRET = "unit-test-signing-secret";

test("signed album media tokens round-trip and expire", () => {
  const url = signedAlbumMediaUrl("album-a", 3);
  const token = new URL(`http://localhost${url}`).searchParams.get("token");
  assert.ok(token, "signed url carries a token");
  assert.equal(verifyAlbumMediaToken(token, "album-a", 3), true, "valid token verifies");
  assert.equal(verifyAlbumMediaToken(token, "album-b", 3), false, "album mismatch rejected");
  assert.equal(verifyAlbumMediaToken(token, "album-a", 4), false, "index mismatch rejected");
  assert.equal(verifyAlbumMediaToken(null, "album-a", 3), false, "missing token rejected");
});

test("tampered and expired tokens are rejected", () => {
  const url = signedAlbumMediaUrl("album-a", 0);
  const token = new URL(`http://localhost${url}`).searchParams.get("token");
  const [payload, signature] = token.split(".");
  assert.equal(verifyAlbumMediaToken(`${payload}.forgery`, "album-a", 0), false);
  // 篡改 payload（改过期时间）后沿用旧签名
  const forgedPayload = Buffer.from(
    JSON.stringify({ album: "album-a", index: 0, expiresAt: Date.now() + 600_000 })
  ).toString("base64url");
  assert.equal(verifyAlbumMediaToken(`${forgedPayload}.${signature}`, "album-a", 0), false);
  // 已过期的 payload 即使按当前密钥正确签名（模拟签发后时间流逝）也必须被拒绝
  const expired = Buffer.from(
    JSON.stringify({ album: "album-a", index: 0, expiresAt: Date.now() - 1 })
  ).toString("base64url");
  const expiredSig = createHmac("sha256", process.env.CONTENT_MEDIA_SIGNING_SECRET)
    .update(expired)
    .digest("base64url");
  assert.equal(verifyAlbumMediaToken(`${expired}.${expiredSig}`, "album-a", 0), false);
});

test("password hashes verify with the documented scrypt format", async () => {
  const hash = await createPasswordHash("correct horse battery staple");
  assert.match(hash, /^scrypt\$v1\$16384\$8\$1\$/);
  assert.equal(await verifyPassword("correct horse battery staple", hash), true);
  assert.equal(await verifyPassword("wrong password", hash), false);
  assert.equal(await verifyPassword("correct horse battery staple", "not-a-hash"), false);
  assert.equal(await verifyPassword("correct horse battery staple", ""), false);
  // 参数被篡改成资源耗尽向量时必须被拒绝
  const [scheme, version, cost, r, p, salt, key] = hash.split("$");
  const inflated = [scheme, version, "1073741824", r, p, salt, key].join("$");
  assert.equal(await verifyPassword("correct horse battery staple", inflated), false);
  const downgraded = [scheme, version, "1", r, p, salt, key].join("$");
  assert.equal(await verifyPassword("correct horse battery staple", downgraded), false);
});

test("password hash script stays in sync with the library parameters", async () => {
  const { readFile } = await import("node:fs/promises");
  const script = await readFile(new URL("../scripts/password-hash.mjs", import.meta.url), "utf8");
  // 脚本复制了库的参数；两边任一改动都必须同步
  assert.match(script, /N:\s*16_384/);
  assert.match(script, /r:\s*8/);
  assert.match(script, /p:\s*1/);
  assert.match(script, /"scrypt",\s*"v1",\s*"16384",\s*"8",\s*"1"/);
});
