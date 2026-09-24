import { Matrix, pseudoInverse } from "ml-matrix";
import fitBezierCurves from "fit-curve";
import FFT from "fft.js";
import interpolate from "b-spline";
import type { CurveModel, CurvePoint, FitPiece, FitResult } from "./types";

type Bezier = [CurvePoint, CurvePoint, CurvePoint, CurvePoint];
type Harmonic = { cos: number; sin: number };

const samplesPerPiece = 48;

function distance(a: CurvePoint, b: CurvePoint) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function textNumber(value: number) {
  const result = Number(value.toFixed(8));
  return Object.is(result, -0) ? "0" : String(result);
}

// Desmos treats plain braces as grouping when pasted; explicit LaTeX delimiters preserve restrictions.
function restriction(variable: "x" | "y" | "t", min: number, max: number | string) {
  return `\\left\\{${textNumber(min)}\\le ${variable}\\le ${typeof max === "number" ? textNumber(max) : max}\\right\\}`;
}

function solve(rows: number[][], values: number[]) {
  const result = pseudoInverse(new Matrix(rows)).mmul(Matrix.columnVector(values));
  const coefficients = Array.from({ length: result.rows }, (_, index) => result.get(index, 0));
  if (coefficients.some((value) => !Number.isFinite(value)))
    throw new Error("拟合结果不是有效数字。");
  return coefficients;
}

function evaluatePolynomial(coefficients: number[], t: number) {
  return coefficients.reduce((sum, coefficient, power) => sum + coefficient * t ** power, 0);
}

function polynomialText(coefficients: number[], variable: string) {
  return coefficients
    .map((coefficient, power) =>
      power === 0
        ? `(${textNumber(coefficient)})`
        : `(${textNumber(coefficient)})*${variable}${power === 1 ? "" : `^${power}`}`
    )
    .join("+");
}

function sample(evaluate: (t: number) => CurvePoint, count = samplesPerPiece): CurvePoint[] {
  return Array.from({ length: count + 1 }, (_, index) => evaluate(index / count));
}

function bezierAt(control: Bezier, t: number): CurvePoint {
  const s = 1 - t;
  return [
    s ** 3 * control[0][0] +
      3 * s ** 2 * t * control[1][0] +
      3 * s * t ** 2 * control[2][0] +
      t ** 3 * control[3][0],
    s ** 3 * control[0][1] +
      3 * s ** 2 * t * control[1][1] +
      3 * s * t ** 2 * control[2][1] +
      t ** 3 * control[3][1],
  ];
}

function bezierText(control: Bezier) {
  const coordinate = (index: 0 | 1) =>
    `(1-t)^3*(${textNumber(control[0][index])})+3*(1-t)^2*t*(${textNumber(control[1][index])})+3*(1-t)*t^2*(${textNumber(control[2][index])})+t^3*(${textNumber(control[3][index])})`;
  return `(${coordinate(0)},${coordinate(1)})${restriction("t", 0, 1)}`;
}

function distanceToSegment(point: CurvePoint, start: CurvePoint, end: CurvePoint) {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const squared = dx * dx + dy * dy;
  const t = squared
    ? Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / squared))
    : 0;
  return distance(point, [start[0] + t * dx, start[1] + t * dy]);
}

function measure(source: CurvePoint[], pieces: FitPiece[]) {
  const errors = source.map((point) =>
    Math.min(
      ...pieces.flatMap(({ points }) =>
        points.slice(1).map((end, index) => distanceToSegment(point, points[index], end))
      )
    )
  );
  return {
    sampleCount: source.length,
    rmsError: Math.sqrt(errors.reduce((sum, error) => sum + error ** 2, 0) / errors.length),
    maxError: Math.max(...errors),
  };
}

function lineFit(points: CurvePoint[]): Omit<FitResult, "metrics"> {
  const first = points[0];
  const last = points[points.length - 1];
  const dx = last[0] - first[0];
  const dy = last[1] - first[1];
  if (distance(first, last) < 1e-8) throw new Error("轮廓端点重合，无法拟合线段。");
  let expression: string;
  if (Math.abs(dx) < 1e-7) {
    const min = Math.min(first[1], last[1]);
    const max = Math.max(first[1], last[1]);
    expression = `x=${textNumber(first[0])}${restriction("y", min, max)}`;
  } else {
    const slope = dy / dx;
    const intercept = first[1] - slope * first[0];
    expression = `y=(${textNumber(slope)})*x+(${textNumber(intercept)})${restriction("x", Math.min(first[0], last[0]), Math.max(first[0], last[0]))}`;
  }
  return {
    model: "line",
    parameters: { first, last },
    pieces: [{ points: [first, last], domain: [0, 1] }],
    expression,
  };
}

function monotonicDirection(points: CurvePoint[], axis: 0 | 1) {
  const range =
    Math.max(...points.map((point) => point[axis])) -
    Math.min(...points.map((point) => point[axis]));
  if (range < 1e-7) return false;
  let positive = 0;
  let negative = 0;
  for (let index = 1; index < points.length; index++) {
    const delta = points[index][axis] - points[index - 1][axis];
    if (delta > range * 0.002) positive += delta;
    if (delta < -range * 0.002) negative -= delta;
  }
  return Math.min(positive, negative) < range * 0.08;
}

function polynomialFit(points: CurvePoint[], degree: 2 | 3): Omit<FitResult, "metrics"> {
  const xWorks = monotonicDirection(points, 0);
  if (!xWorks) throw new Error("这段轮廓不是 y=f(x) 单值曲线，不能用多项式表示。");
  const min = Math.min(...points.map((point) => point[0]));
  const max = Math.max(...points.map((point) => point[0]));
  const span = max - min;
  const coefficients = solve(
    points.map((point) =>
      Array.from({ length: degree + 1 }, (_, power) => ((point[0] - min) / span) ** power)
    ),
    points.map((point) => point[1])
  );
  const normalized = `((x-(${textNumber(min)}))/${textNumber(span)})`;
  const expression = `y=${polynomialText(coefficients, normalized)}${restriction("x", min, max)}`;
  const fitted = sample((t) => {
    const x = min + span * t;
    return [x, evaluatePolynomial(coefficients, t)];
  });
  return {
    model: degree === 2 ? "quadratic" : "cubic",
    parameters: { min, max, coefficients },
    pieces: [{ points: fitted, domain: [min, max] }],
    expression,
  };
}

function bezierFit(points: CurvePoint[], tolerance: number): Omit<FitResult, "metrics"> {
  const curves = fitBezierCurves(points, tolerance ** 2) as Bezier[];
  if (!curves.length || curves.length > 32) throw new Error("Bézier 分段过多，请提高平滑度。");
  return {
    model: "bezier",
    parameters: { curves },
    pieces: curves.map((control) => ({
      points: sample((t) => bezierAt(control, t)),
      domain: [0, 1],
    })),
    expression: curves.map(bezierText).join("\n"),
  };
}

function splineKnots(controlCount: number) {
  // Clamped knots keep the fitted curve anchored to both endpoints.
  const spans = controlCount - 3;
  return [
    0,
    0,
    0,
    0,
    ...Array.from({ length: spans - 1 }, (_, index) => (index + 1) / spans),
    1,
    1,
    1,
    1,
  ];
}

function cumulativeParameters(points: CurvePoint[]) {
  const lengths = [0];
  for (let index = 1; index < points.length; index++)
    lengths.push(lengths[index - 1] + distance(points[index - 1], points[index]));
  const total = lengths[lengths.length - 1];
  return lengths.map((length, index) =>
    total ? length / total : index / Math.max(1, points.length - 1)
  );
}

function splineFit(points: CurvePoint[]): Omit<FitResult, "metrics"> {
  if (points.length < 4) throw new Error("B-spline 至少需要四个采样点。");
  const controlCount = Math.min(12, Math.max(4, Math.ceil(points.length / 8)));
  const knots = splineKnots(controlCount);
  const normalized = cumulativeParameters(points);
  // The library evaluates each basis vector; ml-matrix solves their least-squares combination.
  const basis = normalized.map((t) =>
    Array.from(
      { length: controlCount },
      (_, column) =>
        interpolate(
          t,
          3,
          Array.from({ length: controlCount }, (_, row) => [row === column ? 1 : 0]),
          knots
        )[0]
    )
  );
  const xs = solve(
    basis,
    points.map((point) => point[0])
  );
  const ys = solve(
    basis,
    points.map((point) => point[1])
  );
  const controls = xs.map((x, index) => [x, ys[index]] as CurvePoint);
  const splineAt = (t: number) => interpolate(t, 3, controls, knots) as CurvePoint;
  const spans = controlCount - 3;
  const interpolationRows = [0, 1 / 3, 2 / 3, 1].map((t) => [1, t, t ** 2, t ** 3]);
  const pieces = Array.from({ length: spans }, (_, span) => ({
    points: sample((t) => splineAt((span + t) / spans)),
    domain: [span / spans, (span + 1) / spans] as [number, number],
  }));
  const expression = Array.from({ length: spans }, (_, span) => {
    const values = [0, 1 / 3, 2 / 3, 1].map((t) => splineAt((span + t) / spans));
    const x = solve(
      interpolationRows,
      values.map((point) => point[0])
    );
    const y = solve(
      interpolationRows,
      values.map((point) => point[1])
    );
    return `(${polynomialText(x, "t")},${polynomialText(y, "t")})${restriction("t", 0, 1)}`;
  }).join("\n");
  return { model: "bspline", parameters: { controls, knots }, pieces, expression };
}

function resampleClosed(points: CurvePoint[], count: number): CurvePoint[] {
  const loop = [...points, points[0]];
  const distances = [0];
  for (let index = 1; index < loop.length; index++)
    distances.push(distances[index - 1] + distance(loop[index - 1], loop[index]));
  const perimeter = distances[distances.length - 1];
  if (perimeter < 1e-7) throw new Error("闭合轮廓长度过短。");
  let segment = 0;
  return Array.from({ length: count }, (_, index) => {
    const target = (index / count) * perimeter;
    while (segment < points.length - 1 && distances[segment + 1] < target) segment++;
    const fraction =
      (target - distances[segment]) / (distances[segment + 1] - distances[segment] || 1);
    return [
      loop[segment][0] + (loop[segment + 1][0] - loop[segment][0]) * fraction,
      loop[segment][1] + (loop[segment + 1][1] - loop[segment][1]) * fraction,
    ];
  });
}

function harmonicCoefficients(values: number[], count: number): Harmonic[] {
  const fft = new FFT(values.length);
  const spectrum = fft.createComplexArray() as number[];
  fft.realTransform(spectrum, values);
  return Array.from({ length: count + 1 }, (_, index) => ({
    cos: (spectrum[index * 2] * (index ? 2 : 1)) / values.length,
    sin: index ? (-2 * spectrum[index * 2 + 1]) / values.length : 0,
  }));
}

function harmonicAt(coefficients: Harmonic[], angle: number) {
  return coefficients.reduce(
    (sum, harmonic, index) =>
      sum + harmonic.cos * Math.cos(index * angle) + harmonic.sin * Math.sin(index * angle),
    0
  );
}

function harmonicText(coefficients: Harmonic[]) {
  return coefficients
    .map((harmonic, index) =>
      index === 0
        ? `(${textNumber(harmonic.cos)})`
        : `(${textNumber(harmonic.cos)})*\\cos(${index}*2\\pi*t)+(${textNumber(harmonic.sin)})*\\sin(${index}*2\\pi*t)`
    )
    .join("+");
}

function fourierFit(points: CurvePoint[]): Omit<FitResult, "metrics"> {
  if (points.length < 6) throw new Error("Fourier 拟合需要至少六个闭合轮廓点。");
  const sampled = resampleClosed(points, 128);
  const harmonics = 12;
  const x = harmonicCoefficients(
    sampled.map((point) => point[0]),
    harmonics
  );
  const y = harmonicCoefficients(
    sampled.map((point) => point[1]),
    harmonics
  );
  return {
    model: "fourier",
    parameters: { x, y, harmonics },
    pieces: [
      {
        points: sample(
          (t) => [harmonicAt(x, 2 * Math.PI * t), harmonicAt(y, 2 * Math.PI * t)],
          256
        ),
        domain: [0, 1],
      },
    ],
    expression: `(${harmonicText(x)},${harmonicText(y)})${restriction("t", 0, 1)}`,
  };
}

export function fitCurve(
  points: CurvePoint[],
  model: CurveModel,
  closed = false,
  tolerance = 0.025
): FitResult {
  if (points.length < 2 || points.some((point) => point.some((value) => !Number.isFinite(value)))) {
    throw new Error("轮廓点不足或包含无效坐标。");
  }
  if (model === "fourier" && !closed) throw new Error("Fourier 拟合只适用于闭合轮廓。");
  const result =
    model === "line"
      ? lineFit(points)
      : model === "quadratic"
        ? polynomialFit(points, 2)
        : model === "cubic"
          ? polynomialFit(points, 3)
          : model === "bezier"
            ? bezierFit(points, tolerance)
            : model === "bspline"
              ? splineFit(points)
              : fourierFit(points);
  return { ...result, metrics: measure(points, result.pieces) };
}

export function autoFit(points: CurvePoint[], closed = false, tolerance = 0.025): FitResult {
  const models: CurveModel[] = closed
    ? ["fourier"]
    : ["line", "quadratic", "cubic", "bezier", "bspline"];
  const candidates = models.flatMap((model) => {
    try {
      return [fitCurve(points, model, closed, tolerance)];
    } catch {
      return [];
    }
  });
  if (!candidates.length) throw new Error("该轮廓无法拟合为可用曲线。");
  const complexity: Record<CurveModel, number> = {
    line: 2,
    quadratic: 3,
    cubic: 4,
    bezier: 8,
    bspline: 12,
    fourier: 25,
  };
  return candidates.sort((a, b) => {
    const aPass = a.metrics.rmsError <= tolerance;
    const bPass = b.metrics.rmsError <= tolerance;
    if (aPass !== bPass) return aPass ? -1 : 1;
    return aPass
      ? complexity[a.model] - complexity[b.model] || a.metrics.rmsError - b.metrics.rmsError
      : a.metrics.rmsError - b.metrics.rmsError;
  })[0];
}
