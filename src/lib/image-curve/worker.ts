/// <reference lib="webworker" />

import { pixelToMath } from "./coordinates";
import { autoFit } from "./fitting";
import type { CurvePoint, CurveSegment, ExtractionSettings } from "./types";

interface AnalyzeMessage {
  id: number;
  opencvUrl: string;
  pixels: Uint8ClampedArray;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  scale: number;
  settings: ExtractionSettings;
}

interface RawContour {
  points: CurvePoint[];
  hole: boolean;
  area: number;
}

function sourceMask(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  settings: ExtractionSettings
) {
  let transparent = 0;
  let borderSum = 0;
  let borderCount = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;
      if (pixels[index + 3] < 240) transparent++;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        borderSum +=
          pixels[index] * 0.2126 + pixels[index + 1] * 0.7152 + pixels[index + 2] * 0.0722;
        borderCount++;
      }
    }
  }
  const useAlpha = transparent > width * height * 0.01;
  const darkForeground = borderSum / Math.max(1, borderCount) >= 128;
  const mask = new Uint8Array(width * height);
  for (let index = 0; index < mask.length; index++) {
    const offset = index * 4;
    const lightness =
      pixels[offset] * 0.2126 + pixels[offset + 1] * 0.7152 + pixels[offset + 2] * 0.0722;
    const visible = useAlpha
      ? pixels[offset + 3] >= settings.threshold
      : darkForeground
        ? lightness <= settings.threshold
        : lightness >= settings.threshold;
    mask[index] = (settings.invert ? !visible : visible) ? 255 : 0;
  }
  return mask;
}

function samplePoints(points: CurvePoint[], limit: number) {
  if (points.length <= limit) return points;
  return Array.from(
    { length: limit },
    (_, index) => points[Math.floor((index / limit) * points.length)]
  );
}

function cornerIndices(points: CurvePoint[]) {
  const indices: number[] = [];
  if (points.length < 3) return indices;
  for (let index = 0; index < points.length; index++) {
    const prev = points[(index - 1 + points.length) % points.length];
    const next = points[(index + 1) % points.length];
    const current = points[index];
    const a = [prev[0] - current[0], prev[1] - current[1]];
    const b = [next[0] - current[0], next[1] - current[1]];
    const length = Math.hypot(...a) * Math.hypot(...b);
    if (!length) continue;
    const angle = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / length)));
    if (angle < (115 * Math.PI) / 180) indices.push(index);
  }
  return indices;
}

function splitContour(points: CurvePoint[]) {
  const corners = cornerIndices(points);
  if (corners.length < 3 || corners.length > 32) return [{ points, closed: true }];
  const result: { points: CurvePoint[]; closed: boolean }[] = [];
  for (let index = 0; index < corners.length; index++) {
    const start = corners[index];
    const end = corners[(index + 1) % corners.length];
    const segment: CurvePoint[] = [points[start]];
    for (
      let cursor = (start + 1) % points.length;
      cursor !== end;
      cursor = (cursor + 1) % points.length
    ) {
      segment.push(points[cursor]);
      if (segment.length > points.length) break;
    }
    segment.push(points[end]);
    if (segment.length >= 2) result.push({ points: segment, closed: false });
  }
  return result;
}

async function analyze(message: AnalyzeMessage): Promise<CurveSegment[]> {
  self.postMessage({ id: message.id, phase: "正在加载 OpenCV..." });
  // The package exports a thenable object, which stalls Webpack's dynamic import in a Worker.
  // Dev workers may run from blob: URLs, so their script URL must be resolved by the page.
  self.importScripts(message.opencvUrl);
  self.postMessage({ id: message.id, phase: "正在初始化 OpenCV..." });
  const cv = (
    self as typeof self & {
      cv?: typeof import("@techstark/opencv-js") & { then?: (ready: () => void) => void };
    }
  ).cv;
  if (!cv) throw new Error("OpenCV 脚本加载失败。");
  await new Promise<void>((resolve, reject) => {
    // Emscripten's `then` resolves with itself, so awaiting the module directly would recurse.
    const timeout = setTimeout(() => reject(new Error("OpenCV 初始化超时，请重试。")), 30_000);
    const finish = () => {
      clearTimeout(timeout);
      resolve();
    };
    if (cv.Mat) finish();
    else if (cv.then) cv.then(finish);
    else reject(new Error("OpenCV 初始化失败。"));
  });
  self.postMessage({ id: message.id, phase: "正在分析图像..." });
  const { width, height, settings } = message;
  const mask = sourceMask(message.pixels, width, height, settings);
  const foreground = mask.reduce((count, value) => count + (value === 255 ? 1 : 0), 0);
  if (foreground === 0 || foreground > width * height * 0.99) {
    throw new Error("没有识别到可拟合的轮廓。请调整阈值、反相或换用背景更清晰的图片。");
  }
  const source = new cv.Mat(height, width, cv.CV_8UC1);
  source.data.set(mask);
  const smoothed = new cv.Mat();
  const binary = new cv.Mat();
  const contours = new cv.MatVector();
  const hierarchy = new cv.Mat();
  try {
    if (settings.smoothing > 0) {
      const size = settings.smoothing * 2 + 1;
      cv.GaussianBlur(source, smoothed, new cv.Size(size, size), 0);
    } else {
      source.copyTo(smoothed);
    }
    cv.threshold(smoothed, binary, 127, 255, cv.THRESH_BINARY);
    cv.findContours(binary, contours, hierarchy, cv.RETR_TREE, cv.CHAIN_APPROX_SIMPLE);
    const raw: RawContour[] = [];
    const parents = hierarchy.data32S;
    for (let index = 0; index < contours.size(); index++) {
      const contour = contours.get(index);
      try {
        const area = Math.abs(cv.contourArea(contour));
        if (area < settings.minArea) continue;
        let depth = 0;
        let parent = parents[index * 4 + 3];
        while (parent >= 0 && depth <= contours.size()) {
          depth++;
          parent = parents[parent * 4 + 3];
        }
        const data = contour.data32S;
        const points: CurvePoint[] = [];
        for (let offset = 0; offset < data.length; offset += 2)
          points.push([data[offset], data[offset + 1]]);
        if (points.length >= 3) raw.push({ points, hole: depth % 2 === 1, area });
      } finally {
        contour.delete();
      }
    }
    const selected = raw.sort((a, b) => b.area - a.area).slice(0, settings.maxContours);
    const segments: CurveSegment[] = [];
    const ratioX = message.originalWidth / width;
    const ratioY = message.originalHeight / height;
    for (let contourIndex = 0; contourIndex < selected.length; contourIndex++) {
      const contour = selected[contourIndex];
      for (const part of splitContour(samplePoints(contour.points, 256))) {
        const pixels = part.points.map(([x, y]) => [x * ratioX, y * ratioY] as CurvePoint);
        const math = pixels.map((point) =>
          pixelToMath(point, message.originalWidth, message.originalHeight, 1 / message.scale)
        );
        try {
          segments.push({
            id: `contour-${contourIndex + 1}-${segments.length + 1}`,
            points: pixels,
            closed: part.closed,
            hole: contour.hole,
            edited: false,
            fit: autoFit(math, part.closed, 2.5 / message.scale),
          });
        } catch {
          // Small fragments can have too few usable points after contour simplification.
        }
      }
      if (segments.length >= 240) break;
    }
    if (!segments.length)
      throw new Error("没有识别到可拟合的轮廓。请调整阈值、反相或换用背景更清晰的图片。");
    return segments;
  } finally {
    source.delete();
    smoothed.delete();
    binary.delete();
    contours.delete();
    hierarchy.delete();
  }
}

self.onmessage = async (event: MessageEvent<AnalyzeMessage>) => {
  try {
    const segments = await analyze(event.data);
    self.postMessage({ id: event.data.id, segments });
  } catch (error) {
    self.postMessage({
      id: event.data.id,
      error: error instanceof Error ? error.message : String(error),
    });
  }
};
