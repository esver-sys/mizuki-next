import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const ignored = new Set([".git", ".next", "node_modules"]);
const forbiddenExtensions = new Set([".astro", ".svelte"]);
const forbiddenImports = [
  /from\s+["']astro(?:\/|:|["'])/,
  /from\s+["']@astrojs\//,
  /Astro\.(?:props|site|url|redirect)/,
];

async function walk(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name)) continue;
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(target)));
    else files.push(target);
  }
  return files;
}

const files = await walk(root);
const invalid = files.filter((file) => forbiddenExtensions.has(path.extname(file)));
for (const file of files.filter((candidate) => /\.[cm]?[jt]sx?$/.test(candidate))) {
  const content = await readFile(file, "utf8");
  if (forbiddenImports.some((pattern) => pattern.test(content))) invalid.push(file);
}

const packageJson = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
for (const name of Object.keys(dependencies)) {
  if (name === "astro" || name.startsWith("@astrojs/") || name.includes("astro")) {
    invalid.push(`package dependency: ${name}`);
  }
}

if (invalid.length) {
  console.error("Astro/Svelte migration violations:\n" + invalid.join("\n"));
  process.exit(1);
}

console.log(`Migration boundary check passed (${files.length} files scanned).`);
