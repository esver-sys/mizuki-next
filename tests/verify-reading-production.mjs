import assert from "node:assert/strict";

// 需针对 pnpm build 后的 pnpm start 运行；仅加载器测试无法发现流式软 404。
const base = process.argv[2] || "http://localhost:5321";
const posts = await (await fetch(new URL("/api/allPostMeta.json", base))).json();
assert.equal(posts.length, 15);
for (const post of posts) {
  const response = await fetch(new URL(post.url, base));
  assert.equal(response.status, 200, post.url);
  const html = await response.text();
  assert.ok(html.includes("展开全宽"), post.url);
  assert.ok(html.includes(post.title), post.url);
}
for (const slug of [
  "guide",
  "encrypted-post",
  "encrypted-example",
  "markdown-tutorial",
  "markdown-extended",
  "markdown-mermaid",
  "image-grid-demo",
  "video",
  "draft",
  "unknown-reading-post",
]) {
  assert.equal((await fetch(new URL(`/posts/${slug}/`, base))).status, 404, slug);
}
for (const url of [
  "/",
  "/2/",
  "/archive/?category=Redis",
  "/rss.xml",
  "/atom.xml",
  "/sitemap.xml",
]) {
  assert.equal((await fetch(new URL(url, base))).status, 200, url);
}
const home = await (await fetch(new URL("/", base))).text();
assert.equal(
  home.match(/<article[\s\S]*?href="([^"]+)"/)[1],
  "/posts/redis/beginner/01-getting-started/"
);
console.log("生产阅读验证通过：15 篇文章、旧路径真实 404、首页课程置顶与公开输出。");
