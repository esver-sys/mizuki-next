import { copyFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const destination = new URL("../public/ffmpeg/", import.meta.url);
await mkdir(destination, { recursive: true });
for (const [specifier, filename] of [
  ["@ffmpeg/core", "ffmpeg-core.js"],
  ["@ffmpeg/core/wasm", "ffmpeg-core.wasm"],
]) {
  await copyFile(fileURLToPath(import.meta.resolve(specifier)), new URL(filename, destination));
}

// Preserve native dynamic imports in the upstream module worker.
const worker = import.meta.resolve("@ffmpeg/ffmpeg/worker");
for (const filename of ["worker.js", "const.js", "errors.js"]) {
  await copyFile(new URL(filename, worker), new URL(filename, destination));
}
