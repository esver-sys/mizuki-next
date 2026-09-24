import { pixelToMath } from "./coordinates";
import { fitCurve } from "./fitting";
import type { CurveModel, CurvePoint, ImageCurveProject } from "./types";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MODELS: CurveModel[] = ["line", "quadratic", "cubic", "bezier", "bspline", "fourier"];
export const MAX_IMAGE_BYTES = 30 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 40_000_000;
export const MAX_PROJECT_BYTES = 60 * 1024 * 1024;

export async function imageSignature(blob: Blob): Promise<string | null> {
  const bytes = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  if (
    bytes.length >= 8 &&
    [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)
  )
    return "image/png";
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    return "image/jpeg";
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
    return "image/webp";
  return null;
}

function validateFitData(value: unknown) {
  // Imported fits are recomputed from source points, but malformed saved values still invalidate the project.
  const stack = [{ value, depth: 0 }];
  let nodes = 0;
  while (stack.length) {
    const current = stack.pop()!;
    if (++nodes > 100_000 || current.depth > 12) throw new Error("项目拟合数据过大。");
    const item = current.value;
    if (typeof item === "number" && !Number.isFinite(item))
      throw new Error("项目拟合数据包含无效数字。");
    if (typeof item === "string" && item.length > 500_000) throw new Error("项目拟合表达式过长。");
    if (Array.isArray(item)) {
      if (item.length > 1024) throw new Error("项目拟合数据过大。");
      for (const entry of item) stack.push({ value: entry, depth: current.depth + 1 });
    } else if (item && typeof item === "object") {
      const entries = Object.values(item);
      if (entries.length > 32) throw new Error("项目拟合数据过大。");
      for (const entry of entries) stack.push({ value: entry, depth: current.depth + 1 });
    }
  }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("项目结构无效。");
  return value as Record<string, unknown>;
}

function boundedNumber(value: unknown, min: number, max: number, label: string) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${label}超出允许范围。`);
  }
  return value;
}

function imageData(value: unknown) {
  const image = record(value);
  if (typeof image.name !== "string" || image.name.length > 200 || !image.name)
    throw new Error("项目图片名称无效。");
  if (typeof image.type !== "string" || !IMAGE_TYPES.includes(image.type))
    throw new Error("项目图片格式无效。");
  const dataUrl = image.dataUrl;
  if (typeof dataUrl !== "string" || !dataUrl.startsWith(`data:${image.type};base64,`))
    throw new Error("项目图片数据无效。");
  const encoded = dataUrl.slice(dataUrl.indexOf(",") + 1);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || (encoded.length * 3) / 4 > MAX_IMAGE_BYTES + 2) {
    throw new Error("项目图片数据无效或超过 30 MB。");
  }
  const width = boundedNumber(image.width, 1, 16384, "图片宽度");
  const height = boundedNumber(image.height, 1, 16384, "图片高度");
  if (width * height > MAX_IMAGE_PIXELS) throw new Error("图片像素超过 4000 万限制。");
  return { name: image.name, type: image.type, dataUrl, width, height };
}

export function parseProject(text: string): ImageCurveProject {
  if (new TextEncoder().encode(text).length > MAX_PROJECT_BYTES)
    throw new Error("JSON 项目超过 60 MB 限制。");
  let decoded: unknown;
  try {
    decoded = JSON.parse(text);
  } catch {
    throw new Error("JSON 项目无法解析。");
  }
  const value = record(decoded);
  if (value.version !== 1) throw new Error("项目版本不受支持。");
  const image = imageData(value.image);
  const extraction = record(value.extraction);
  const settings = {
    threshold: boundedNumber(extraction.threshold, 0, 255, "阈值"),
    invert: extraction.invert === true,
    smoothing: boundedNumber(extraction.smoothing, 0, 5, "平滑度"),
    minArea: boundedNumber(extraction.minArea, 1, 10000, "最小面积"),
    maxContours: boundedNumber(extraction.maxContours, 1, 80, "轮廓上限"),
  };
  const view = record(value.view);
  const pan = view.pan;
  if (!Array.isArray(pan) || pan.length !== 2) throw new Error("项目视图位置无效。");
  const savedView = {
    scale: boundedNumber(view.scale, 10, 1000, "单位比例"),
    zoom: boundedNumber(view.zoom, 0.2, 8, "视图缩放"),
    pan: [
      boundedNumber(pan[0], -10000, 10000, "视图位置"),
      boundedNumber(pan[1], -10000, 10000, "视图位置"),
    ] as CurvePoint,
  };
  if (!Array.isArray(value.segments) || value.segments.length > 240)
    throw new Error("项目曲线数量无效。");
  const segments = value.segments.map((candidate, index) => {
    const segment = record(candidate);
    if (
      !Array.isArray(segment.points) ||
      segment.points.length < 2 ||
      segment.points.length > 256
    ) {
      throw new Error(`第 ${index + 1} 条曲线的采样点无效。`);
    }
    const points = segment.points.map((candidatePoint) => {
      if (!Array.isArray(candidatePoint) || candidatePoint.length !== 2)
        throw new Error("项目曲线坐标无效。");
      return [
        boundedNumber(candidatePoint[0], -image.width, image.width * 2, "曲线横坐标"),
        boundedNumber(candidatePoint[1], -image.height, image.height * 2, "曲线纵坐标"),
      ] as CurvePoint;
    });
    const closed = segment.closed === true;
    const savedFit = record(segment.fit);
    validateFitData(savedFit);
    const model = savedFit.model;
    if (typeof model !== "string" || !MODELS.includes(model as CurveModel))
      throw new Error("项目拟合模型无效。");
    const math = points.map((point) =>
      pixelToMath(point, image.width, image.height, 1 / savedView.scale)
    );
    return {
      id:
        typeof segment.id === "string" && segment.id.length < 100
          ? segment.id
          : `curve-${index + 1}`,
      points,
      closed,
      hole: segment.hole === true,
      edited: segment.edited === true,
      fit: fitCurve(math, model as CurveModel, closed, 2.5 / savedView.scale),
    };
  });
  const selectedSegment = boundedNumber(
    value.selectedSegment,
    0,
    Math.max(0, segments.length - 1),
    "选中曲线"
  );
  return { version: 1, image, extraction: settings, segments, view: savedView, selectedSegment };
}

export function expressionsText(project: ImageCurveProject) {
  return project.segments.map((segment) => segment.fit.expression).join("\n\n");
}
