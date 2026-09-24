import { spawn } from "node:child_process";
import { mkdir, copyFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const command = process.argv[2] || "dev";
const port = process.env.PORT || "5321";

async function prepareBrowserEngines() {
  const destination = new URL("../public/ffmpeg/", import.meta.url);
  await mkdir(destination, { recursive: true });
  for (const [specifier, filename] of [
    ["@ffmpeg/core", "ffmpeg-core.js"],
    ["@ffmpeg/core/wasm", "ffmpeg-core.wasm"],
  ]) {
    await copyFile(fileURLToPath(import.meta.resolve(specifier)), new URL(filename, destination));
  }

  const worker = import.meta.resolve("@ffmpeg/ffmpeg/worker");
  for (const filename of ["worker.js", "const.js", "errors.js"]) {
    await copyFile(new URL(filename, worker), new URL(filename, destination));
  }

  const opencvDestination = new URL("../public/opencv/", import.meta.url);
  await mkdir(opencvDestination, { recursive: true });
  await copyFile(
    fileURLToPath(import.meta.resolve("@techstark/opencv-js")),
    new URL("opencv.js", opencvDestination)
  );
}

const commandArgs = {
  dev: ["dev", "--turbo", "-p", port],
  build: ["build"],
  start: ["start", "-p", port],
}[command];

if (!commandArgs) {
  console.error(`Unknown command: ${command}. Use dev, build, or start.`);
  process.exit(1);
}

await prepareBrowserEngines();
const nextBin = fileURLToPath(import.meta.resolve("next/dist/bin/next"));
const child = spawn(process.execPath, [nextBin, ...commandArgs], {
  stdio: "inherit",
  env: process.env,
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 1);
});
