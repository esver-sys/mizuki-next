import assert from "node:assert/strict";
import test from "node:test";
import { autoFit, fitCurve } from "../src/lib/image-curve/fitting.ts";
import { mathToPixel, pixelToMath } from "../src/lib/image-curve/coordinates.ts";
import { imageSignature, parseProject } from "../src/lib/image-curve/project.ts";

const points = (count, getPoint) =>
  Array.from({ length: count }, (_, index) => getPoint(index / (count - 1)));

test("image-center coordinates round trip with upward y", () => {
  const source = [240, 130];
  const math = pixelToMath(source, 800, 600, 1 / 100);
  assert.deepEqual(math, [-1.6, 1.7]);
  assert.deepEqual(mathToPixel(math, 800, 600, 1 / 100), source);
});

test("line and polynomial expressions keep their domains", () => {
  const line = fitCurve(
    points(12, (t) => [t * 4, 2 * t + 1]),
    "line"
  );
  assert.ok(line.metrics.rmsError < 1e-9);
  assert.match(line.expression, /^y=/);
  assert.match(line.expression, /\\le x\\le/);

  const vertical = fitCurve(
    points(8, (t) => [2, t * 4]),
    "line"
  );
  assert.match(vertical.expression, /^x=2/);
  assert.match(vertical.expression, /\\le y\\le/);

  const quadratic = fitCurve(
    points(24, (t) => [t * 4 - 2, t * t * 3 + t]),
    "quadratic"
  );
  assert.ok(quadratic.metrics.rmsError < 0.005);
  assert.match(quadratic.expression, /^y=/);

  const cubic = fitCurve(
    points(24, (t) => [t * 4 - 2, t ** 3 * 3 - t ** 2]),
    "cubic"
  );
  assert.ok(cubic.metrics.rmsError < 0.005);
  assert.throws(
    () =>
      fitCurve(
        points(10, (t) => [2, t]),
        "quadratic"
      ),
    /多项式/
  );
});

test("parametric models fit open and closed synthetic contours", () => {
  const open = points(35, (t) => [t * 5, Math.sin(t * Math.PI) + 0.2 * t]);
  const bezier = fitCurve(open, "bezier");
  const spline = fitCurve(open, "bspline");
  assert.ok(bezier.metrics.rmsError < 0.08);
  assert.ok(spline.metrics.rmsError < 0.08);
  assert.match(bezier.expression, /0\\le t\\le 1/);
  assert.match(spline.expression, /0\\le t\\le 1/);
  assert.ok(spline.expression.split("\n").length >= 1);

  const circle = Array.from({ length: 96 }, (_, index) => {
    const angle = (index / 96) * Math.PI * 2;
    return [2 * Math.cos(angle), 2 * Math.sin(angle)];
  });
  const fourier = fitCurve(circle, "fourier", true);
  assert.ok(fourier.metrics.rmsError < 0.08);
  assert.match(fourier.expression, /2\\pi\*t/);
  assert.match(fourier.expression, /0\\le t\\le 1/);
  assert.equal(autoFit(circle, true).model, "fourier");
  assert.throws(() => fitCurve(open, "fourier"), /闭合/);
});

test("image signatures and imported fit numbers are validated", async () => {
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);
  assert.equal(await imageSignature(new Blob([png])), "image/png");
  assert.equal(await imageSignature(new Blob([Buffer.from("not an image")])), null);

  const project = {
    version: 1,
    image: {
      name: "shape.png",
      type: "image/png",
      dataUrl: `data:image/png;base64,${png.toString("base64")}`,
      width: 100,
      height: 100,
    },
    extraction: { threshold: 128, invert: false, smoothing: 1, minArea: 16, maxContours: 80 },
    segments: [
      {
        id: "a",
        points: [
          [0, 0],
          [10, 10],
        ],
        closed: false,
        hole: false,
        edited: false,
        fit: { model: "line", metrics: { rmsError: 0 } },
      },
    ],
    view: { scale: 100, zoom: 1, pan: [0, 0] },
    selectedSegment: 0,
  };
  assert.equal(parseProject(JSON.stringify(project)).segments[0].fit.model, "line");
  assert.throws(
    () => parseProject(JSON.stringify(project).replace('"rmsError":0', '"rmsError":1e999')),
    /无效数字/
  );
});
