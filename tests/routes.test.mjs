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
  "app/albums/page.tsx",
  "app/albums/[id]/page.tsx",
  "app/rss/page.tsx",
  "app/rss.xml/route.ts",
  "app/atom/page.tsx",
  "app/atom.xml/route.ts",
  "app/robots.ts",
  "app/sitemap.ts",
  "app/og/[...slug]/route.tsx",
  "app/api/allPostMeta.json/route.ts",
  "app/api/calendar-data.json/route.ts",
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
