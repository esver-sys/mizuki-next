import type { CurvePoint, ViewSettings } from "./types";

interface PlotRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function pixelToMath(
  point: CurvePoint,
  width: number,
  height: number,
  unitsPerPixels = 1 / 100
): CurvePoint {
  return [(point[0] - width / 2) * unitsPerPixels, (height / 2 - point[1]) * unitsPerPixels];
}

export function mathToPixel(
  point: CurvePoint,
  width: number,
  height: number,
  unitsPerPixels = 1 / 100
): CurvePoint {
  return [point[0] / unitsPerPixels + width / 2, height / 2 - point[1] / unitsPerPixels];
}

export function screenToMath(point: CurvePoint, rect: PlotRect, view: ViewSettings): CurvePoint {
  const centerX = rect.left + rect.width / 2 + view.pan[0];
  const centerY = rect.top + rect.height / 2 + view.pan[1];
  return [
    (point[0] - centerX) / (view.zoom * view.scale),
    (centerY - point[1]) / (view.zoom * view.scale),
  ];
}

export function mathToScreen(point: CurvePoint, rect: PlotRect, view: ViewSettings): CurvePoint {
  return [
    rect.left + rect.width / 2 + view.pan[0] + point[0] * view.scale * view.zoom,
    rect.top + rect.height / 2 + view.pan[1] - point[1] * view.scale * view.zoom,
  ];
}
