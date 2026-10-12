import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { getAllPosts, getPostByRoute, categoryList, renderMarkdown } from "../src/lib/content.ts";
import { rssXml, atomXml } from "../src/lib/feeds.ts";
import sitemap from "../app/sitemap.ts";
import { GET as metadata } from "../app/api/allPostMeta.json/route.ts";

test("Redis curriculum has complete navigation and retains the original AI article", async () => {
  const all = await getAllPosts();
  assert.equal(all.length, 15);
  const redis = all.filter((post) => post.data.category === "Redis");
  assert.equal(redis.length, 14);
  assert.equal(redis.filter((post) => post.slug.startsWith("redis/beginner/")).length, 6);
  assert.equal(redis.filter((post) => post.slug.startsWith("redis/advanced/")).length, 8);
  const ai = await getPostByRoute(["ai_learn"]);
  assert.equal(ai?.data.title, "前端转 AI 全栈软件开发工程师：16 周学习路线与 GitHub 资源手册");
  assert.equal(ai?.data.category, "学习笔记");
  const urls = new Set(all.map((post) => post.url));
  for (const post of redis) {
    assert.ok(post.data.published instanceof Date);
    assert.equal(post.data.draft, false);
    assert.equal(post.data.encrypted, false);
    for (const heading of ["学习目标", "常见错误", "练习", "清理", "官方参考", "学习导航"]) {
      assert.ok(post.body.includes(heading), `${post.slug}: missing ${heading}`);
    }
    assert.doesNotMatch(post.body, /redis:latest/);
    const html = (await renderMarkdown(post.body, post)).html;
    assert.doesNotMatch(html, /class="[^"]*auto-collapsible collapsed/);
    for (const match of post.body.matchAll(/\]\((\/posts\/[^)]+)\)/g)) {
      assert.ok(urls.has(match[1]), `${post.slug}: broken lesson link ${match[1]}`);
    }
  }
  const first = redis.find((post) => post.slug.endsWith("01-getting-started"));
  for (const post of redis) assert.ok(first.body.includes(post.url));
  const ordered = [...redis].sort((a, b) => a.data.published - b.data.published);
  for (const [index, post] of ordered.entries()) {
    const navigation = post.body.split("## 学习导航")[1];
    if (index > 0) assert.ok(navigation.includes(ordered[index - 1].url));
    if (index < ordered.length - 1) assert.ok(navigation.includes(ordered[index + 1].url));
  }
  assert.ok(
    (await categoryList()).some((category) => category.name === "Redis" && category.count === 14)
  );
});

test("removed demo routes are absent from content, feeds, sitemap and metadata", async () => {
  for (const slug of [
    "draft",
    "guide",
    "encrypted-post",
    "encrypted-example",
    "markdown-extended",
    "markdown-mermaid",
    "markdown-tutorial",
    "image-grid-demo",
    "video",
  ]) {
    assert.equal(await getPostByRoute([slug]), undefined, slug);
  }
  const posts = await getAllPosts();
  const [rss, atom, map, response] = await Promise.all([
    rssXml(),
    atomXml(),
    sitemap(),
    metadata(),
  ]);
  const meta = await response.json();
  assert.equal(meta.length, 15);
  const mappedUrls = new Set(map.map((entry) => new URL(entry.url).pathname));
  for (const post of posts) {
    assert.ok(rss.includes(post.url));
    assert.ok(atom.includes(post.url));
    assert.ok(mappedUrls.has(post.url));
    assert.ok(meta.some((entry) => entry.url === post.url));
  }
  for (const output of [rss, atom, JSON.stringify(map), JSON.stringify(meta)]) {
    assert.doesNotMatch(
      output,
      /\/posts\/(?:guide|encrypted-post|encrypted-example|markdown-extended|markdown-mermaid|markdown-tutorial|image-grid-demo|video)\//
    );
  }
});

test("reading formats preserve table cells, long code and extended Markdown", async () => {
  const body = await readFile(new URL("./fixtures/reading-formats.md", import.meta.url), "utf8");
  const post = (await getAllPosts()).find((entry) => entry.data.category === "Redis");
  const { html, headings } = await renderMarkdown(body, post);
  assert.equal((html.match(/class="table-wrapper"/g) ?? []).length, 1);
  assert.ok(html.includes('role="region"'));
  assert.ok(html.includes('tabindex="0"'));
  assert.ok(html.includes("排查建议"));
  assert.ok(html.includes("最后一行必须完整显示"));
  assert.match(html, /auto-collapsible/);
  assert.doesNotMatch(html, /auto-collapsible collapsed/);
  assert.match(html, /<ol>/);
  assert.match(html, /<blockquote>/);
  assert.match(html, /katex-display/);
  assert.match(html, /class="mermaid"/);
  assert.match(html, /class="plantuml"/);
  assert.match(html, /<iframe/);
  assert.ok(headings[0].text.includes("LongUnbrokenHeading"));
  // 规格页保持原有折叠配置，文章只覆盖自己的默认值。
  assert.match((await renderMarkdown(body)).html, /auto-collapsible collapsed/);
});
