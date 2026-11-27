import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

// 行为级内容契约测试：在临时沙箱目录中构造已知夹具，chdir 后动态 import
// 服务端模块（它们基于 process.cwd() 定位 content/），再对真实行为断言。
// 注意：node:test 的顶层 test() 回调异步排队执行，因此所有断言都放在单个
// 测试回调内顺序执行，避免沙箱清理与模块缓存之间出现时序竞争。
const sandbox = await mkdtemp(path.join(tmpdir(), "mizuki-contract-"));
const originalCwd = process.cwd();

test("content and feed contracts (sandboxed)", { timeout: 60_000 }, async () => {
  await mkdir(path.join(sandbox, "content/posts"), { recursive: true });
  await mkdir(path.join(sandbox, "content/spec"), { recursive: true });
  await mkdir(path.join(sandbox, "public/images/albums"), { recursive: true });
  await mkdir(path.join(sandbox, "content/albums"), { recursive: true });
  await writeFile(
    path.join(sandbox, "content/posts/public-post.md"),
    [
      "---",
      'title: "Public Post"',
      "published: 2024-05-01",
      "description: A public post",
      "image: ./cover.webp",
      "tags: [alpha, beta]",
      "---",
      "# Public",
      "",
      "Visible body.",
    ].join("\n")
  );
  await writeFile(
    path.join(sandbox, "content/posts/encrypted-post.md"),
    [
      "---",
      'title: "Encrypted Post"',
      "published: 2024-05-02",
      "encrypted: true",
      'passwordHash: "scrypt$v1$16384$8$1$abc$def"',
      "alias: secret-alias",
      "---",
    ].join("\n")
  );
  await writeFile(
    path.join(sandbox, "content/posts/draft-post.md"),
    ["---", 'title: "Draft Post"', "published: 2024-05-03", "draft: true", "---"].join("\n")
  );

  process.env.NODE_ENV = "production";
  process.chdir(sandbox);
  try {
    const { getAllPosts, getPostByRoute, getSpec } = await import("../src/lib/content.ts");
    const { rssXml, atomXml } = await import("../src/lib/feeds.ts");

    const posts = await getAllPosts();
    const titles = posts.map((post) => post.data.title);
    assert.ok(titles.includes("Public Post"), "public posts are visible");
    assert.ok(titles.includes("Encrypted Post"), "encrypted posts are visible in metadata");
    assert.ok(!titles.includes("Draft Post"), "drafts must be filtered in production");

    assert.equal((await getPostByRoute(["public-post"]))?.data.title, "Public Post");
    assert.equal((await getPostByRoute(["secret-alias"]))?.data.title, "Encrypted Post");
    assert.equal(await getPostByRoute(["missing-post"]), undefined);

    const rss = await rssXml();
    const atom = await atomXml();
    for (const [label, feed] of [
      ["rss", rss],
      ["atom", atom],
    ]) {
      assert.ok(feed.includes("Public Post"), `${label} includes public posts`);
      assert.ok(!feed.includes("Encrypted Post"), `${label} must exclude encrypted posts`);
      assert.ok(!feed.includes("scrypt$v1"), `${label} must never contain password hashes`);
      assert.ok(!feed.includes("Draft Post"), `${label} must exclude drafts`);
    }

    const post = posts.find((candidate) => candidate.data.title === "Public Post");
    assert.equal(post?.cover, "/content/posts/public-post/cover.webp");

    const spec = await getSpec("missing");
    assert.equal(spec.body, "", "missing spec files degrade to empty content");

    // 本地加密相册无需 cover.webp 即可扫描目录中的本地图片，且公开视图不暴露照片列表
    await mkdir(path.join(sandbox, "content/albums/local-vault"), { recursive: true });
    await writeFile(
      path.join(sandbox, "content/albums/local-vault/info.json"),
      JSON.stringify({
        title: "Local Vault",
        date: "2026-11-27",
        passwordHash: "scrypt$v1$16384$8$1$abc$def",
      })
    );
    await writeFile(path.join(sandbox, "content/albums/local-vault/01.webp"), "fake-webp");
    await writeFile(path.join(sandbox, "content/albums/local-vault/02.png"), "fake-png");
    const { getAlbums, getProtectedAlbum } = await import("../src/lib/albums.ts");
    const albums = await getAlbums();
    const vaultPublic = albums.find((item) => item.id === "local-vault");
    assert.ok(vaultPublic, "local protected album loads without requiring cover.webp");
    assert.equal(vaultPublic.protected, true);
    assert.equal(vaultPublic.photoCount, 2);
    assert.deepEqual(vaultPublic.photos, []);
    const vaultPrivate = await getProtectedAlbum("local-vault");
    assert.equal(vaultPrivate?.privatePhotos.length, 2);
    assert.deepEqual(
      vaultPrivate?.privatePhotos.map((photo) => photo.src),
      ["01.webp", "02.png"]
    );

    // 无效日期必须快速失败，而不是静默回退到 1970
    await writeFile(
      path.join(sandbox, "content/posts/bad-date.md"),
      ["---", 'title: "Bad Date"', "published: not-a-date", "---"].join("\n")
    );
    const fresh = await import("../src/lib/content.ts?bad-date");
    await assert.rejects(() => fresh.getAllPosts(), /Invalid date value/);
  } finally {
    process.chdir(originalCwd);
    await rm(sandbox, { recursive: true, force: true });
  }
});
