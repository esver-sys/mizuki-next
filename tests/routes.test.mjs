import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const root = process.cwd();
const routes = [
  "app/page.tsx",
  "app/about/page.tsx",
  "app/archive/page.tsx",
  "app/anime/page.tsx",
  "app/diary/page.tsx",
  "app/friends/page.tsx",
  "app/projects/page.tsx",
  "app/skills/page.tsx",
  "app/timeline/page.tsx",
  "app/devices/page.tsx",
  "app/ai-tools/page.tsx",
  "app/tools/page.tsx",
  "app/tools/media-converter/page.tsx",
  "app/tools/video-converter/page.tsx",
  "app/tools/image-converter/page.tsx",
  "app/albums/page.tsx",
  "app/albums/[id]/page.tsx",
  "app/posts/[...slug]/page.tsx",
  "app/[...permalink]/page.tsx",
  "app/error.tsx",
  "app/global-error.tsx",
  "app/rss/page.tsx",
  "app/rss.xml/route.ts",
  "app/atom/page.tsx",
  "app/atom.xml/route.ts",
  "app/robots.ts",
  "app/sitemap.ts",
  "app/og/[...slug]/route.tsx",
  "app/api/allPostMeta.json/route.ts",
  "app/api/calendar-data.json/route.ts",
  "app/api/unlock/post/[...slug]/route.ts",
  "app/api/unlock/album/[id]/route.ts",
  "app/api/media/album/[id]/[index]/route.ts",
  "content/spec/about.md",
  "content/spec/friends.md",
];

test("migration route contract is present", async () => {
  await Promise.all(routes.map((route) => access(path.join(root, route))));
});

test("target source has no Astro or Svelte runtime dependency", async () => {
  const migrationScript = await readFile(path.join(root, "scripts", "check-migration.mjs"), "utf8");
  const packageJson = await readFile(path.join(root, "package.json"), "utf8");
  assert.match(migrationScript, /\.astro/);
  assert.match(migrationScript, /\.svelte/);
  assert.doesNotMatch(packageJson, /@astrojs|"astro"/);
});

test("unified media converter route and legacy redirects respect the tools feature switch", async () => {
  const read = (file) => readFile(path.join(root, file), "utf8");
  const mediaPage = await read("app/tools/media-converter/page.tsx");
  assert.match(mediaPage, /if \(!siteConfig.featurePages.tools\) notFound\(\)/);
  assert.match(mediaPage, /canonical: "\/tools\/media-converter\/"/);
  assert.match(await read("src/data/tools.ts"), /url: "\/tools\/media-converter\/"/);
  assert.match(await read("src/lib/navigation.ts"), /"\/tools\/media-converter\/": "tools"/);
  assert.match(
    await read("app/sitemap.ts"),
    /siteConfig.featurePages.tools\s*\?\s*\["tools\/media-converter"\]/
  );
  const videoPage = await read("app/tools/video-converter/page.tsx");
  assert.match(videoPage, /if \(!siteConfig.featurePages.tools\) notFound\(\)/);
  assert.match(videoPage, /redirect\("\/tools\/media-converter\/\?mode=video"\)/);
  const imagePage = await read("app/tools/image-converter/page.tsx");
  assert.match(imagePage, /if \(!siteConfig.featurePages.tools\) notFound\(\)/);
  assert.match(imagePage, /redirect\("\/tools\/media-converter\/\?mode=image"\)/);
  for (const document of ["INDEX.md", "docs/routes.md", "README.md"]) {
    assert.match(await read(document), /\/tools\/media-converter\//);
  }
});

test("about route is wired into sitemap and spec content", async () => {
  const read = (file) => readFile(path.join(root, file), "utf8");
  const page = await read("app/about/page.tsx");
  assert.match(page, /getSpec\("about"\)/);
  assert.match(page, /canonical: "\/about\/"/);
  assert.match(await read("app/sitemap.ts"), /"about"/);
  const spec = await read("content/spec/about.md");
  assert.match(spec, /^title:/m);
});
