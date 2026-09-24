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
  "app/tools/video-converter/page.tsx",
  "app/tools/image-converter/page.tsx",
  "app/other/image-curve/page.tsx",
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

test("video converter route and discovery respect the tools feature switch", async () => {
  const read = (file) => readFile(path.join(root, file), "utf8");
  const page = await read("app/tools/video-converter/page.tsx");
  assert.match(page, /if \(!siteConfig.featurePages.tools\) notFound\(\)/);
  assert.match(page, /canonical: "\/tools\/video-converter\/"/);
  assert.match(await read("src/data/tools.ts"), /url: "\/tools\/video-converter\/"/);
  assert.match(await read("src/lib/navigation.ts"), /"\/tools\/video-converter\/": "tools"/);
  assert.match(
    await read("app/sitemap.ts"),
    /siteConfig.featurePages.tools\s*\?\s*\["tools\/video-converter"\]/
  );
  for (const document of ["INDEX.md", "docs/routes.md"]) {
    assert.match(await read(document), /\/tools\/video-converter\//);
  }
});

test("image converter route and discovery respect the tools feature switch", async () => {
  const read = (file) => readFile(path.join(root, file), "utf8");
  const page = await read("app/tools/image-converter/page.tsx");
  assert.match(page, /if \(!siteConfig.featurePages.tools\) notFound\(\)/);
  assert.match(page, /canonical: "\/tools\/image-converter\/"/);
  assert.match(await read("src/data/tools.ts"), /url: "\/tools\/image-converter\/"/);
  assert.match(await read("src/lib/navigation.ts"), /"\/tools\/image-converter\/": "tools"/);
  assert.match(
    await read("app/sitemap.ts"),
    /siteConfig.featurePages.tools\s*\?\s*\["tools\/image-converter"\]/
  );
  for (const document of ["INDEX.md", "docs/routes.md", "README.md"]) {
    assert.match(await read(document), /\/tools\/image-converter\//);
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

test("image curve workbench route, menu, and sitemap share its feature switch", async () => {
  const read = (file) => readFile(path.join(root, file), "utf8");
  const page = await read("app/other/image-curve/page.tsx");
  assert.match(page, /if \(!siteConfig.featurePages.imageCurve\) notFound\(\)/);
  assert.match(page, /canonical: "\/other\/image-curve\/"/);
  assert.match(await read("src/config/navBarConfig.ts"), /url: "\/other\/image-curve\/"/);
  assert.match(await read("src/lib/navigation.ts"), /"\/other\/image-curve\/": "imageCurve"/);
  assert.match(await read("app/sitemap.ts"), /imageCurve: "other\/image-curve"/);
  for (const document of ["README.md", "INDEX.md", "docs/routes.md"]) {
    assert.match(await read(document), /\/other\/image-curve\//);
  }
});
