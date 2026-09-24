export type CurvePoint = [number, number];

export type CurveModel = "line" | "quadratic" | "cubic" | "bezier" | "bspline" | "fourier";

export interface ExtractionSettings {
  threshold: number;
  invert: boolean;
  smoothing: number;
  minArea: number;
  maxContours: number;
}

export interface ViewSettings {
  scale: number;
  zoom: number;
  pan: CurvePoint;
}

export interface FitMetrics {
  sampleCount: number;
  rmsError: number;
  maxError: number;
}

export interface FitPiece {
  points: CurvePoint[];
  domain: [number, number];
}

export interface FitResult {
  model: CurveModel;
  metrics: FitMetrics;
  parameters: Record<string, unknown>;
  pieces: FitPiece[];
  expression: string;
}

export interface CurveSegment {
  id: string;
  points: CurvePoint[];
  closed: boolean;
  hole: boolean;
  edited: boolean;
  fit: FitResult;
}

export interface ImageCurveProject {
  version: 1;
  image: {
    name: string;
    type: string;
    dataUrl: string;
    width: number;
    height: number;
  };
  extraction: ExtractionSettings;
  segments: CurveSegment[];
  view: ViewSettings;
  selectedSegment: number;
}

export const DEFAULT_EXTRACTION: ExtractionSettings = {
  threshold: 128,
  invert: false,
  smoothing: 1,
  minArea: 16,
  maxContours: 80,
};

export const DEFAULT_VIEW: ViewSettings = {
  scale: 100,
  zoom: 1,
  pan: [0, 0],
};

export const MODEL_LABELS: Record<CurveModel, string> = {
  line: "线段",
  quadratic: "二次多项式",
  cubic: "三次多项式",
  bezier: "三次 Bézier",
  bspline: "三次 B-spline",
  fourier: "Fourier",
};
