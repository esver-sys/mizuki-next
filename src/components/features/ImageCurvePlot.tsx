"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { mathToScreen, pixelToMath, screenToMath } from "@/lib/image-curve/coordinates";
import type { CurvePoint, ImageCurveProject, ViewSettings } from "@/lib/image-curve/types";

const colors = {
  line: "#e65b62",
  quadratic: "#0c9c89",
  cubic: "#2f80d1",
  bezier: "#e39b2d",
  bspline: "#9366c7",
  fourier: "#d756a7",
};

interface PlotProps {
  project: ImageCurveProject | null;
  selected: number;
  showImage: boolean;
  typeColors: boolean;
  showNodes: boolean;
  redraw: boolean;
  onSelect: (index: number) => void;
  onViewChange: (update: (view: ViewSettings) => ViewSettings) => void;
  onRedraw: (points: CurvePoint[]) => void;
}

function stepForPixels(pixelsPerUnit: number) {
  const base = 10 ** Math.floor(Math.log10(90 / Math.max(1, pixelsPerUnit)));
  return (
    [1, 2, 5, 10].map((factor) => base * factor).find((step) => step * pixelsPerUnit >= 60) ??
    base * 10
  );
}

function pathFrom(points: CurvePoint[]) {
  return points
    .map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`)
    .join(" ");
}

export function ImageCurvePlot({
  project,
  selected,
  showImage,
  typeColors,
  showNodes,
  redraw,
  onSelect,
  onViewChange,
  onRedraw,
}: PlotProps) {
  const container = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, CurvePoint>());
  const lastPan = useRef<CurvePoint | null>(null);
  const lastPinch = useRef<{ distance: number; center: CurvePoint } | null>(null);
  const drawing = useRef<CurvePoint[]>([]);
  const moved = useRef(false);
  const [draft, setDraft] = useState<CurvePoint[]>([]);
  const [size, setSize] = useState({ width: 700, height: 520 });

  useEffect(() => {
    if (!container.current) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  const baseFit = project
    ? Math.min(
        1,
        (size.width - 48) / project.image.width,
        (size.height - 48) / project.image.height
      )
    : 1;
  const displayView = project ? { ...project.view, zoom: project.view.zoom * baseFit } : null;
  const rect = useMemo(
    () => ({ left: 0, top: 0, width: size.width, height: size.height }),
    [size.height, size.width]
  );
  const center: CurvePoint = [
    size.width / 2 + (project?.view.pan[0] ?? 0),
    size.height / 2 + (project?.view.pan[1] ?? 0),
  ];
  const pixelsPerUnit = (displayView?.scale ?? 100) * (displayView?.zoom ?? 1);
  const gridStep = stepForPixels(pixelsPerUnit);
  const gridX = Array.from(
    { length: Math.min(80, Math.ceil(size.width / (gridStep * pixelsPerUnit)) + 3) },
    (_, index) => {
      const first = Math.floor(-center[0] / pixelsPerUnit / gridStep) * gridStep;
      return first + index * gridStep;
    }
  );
  const gridY = Array.from(
    { length: Math.min(80, Math.ceil(size.height / (gridStep * pixelsPerUnit)) + 3) },
    (_, index) => {
      const first = Math.floor((center[1] - size.height) / pixelsPerUnit / gridStep) * gridStep;
      return first + index * gridStep;
    }
  );

  function coordinates(event: React.PointerEvent<SVGSVGElement>): CurvePoint {
    const bounds = svg.current!.getBoundingClientRect();
    return [event.clientX - bounds.left, event.clientY - bounds.top];
  }

  function pointToMath(point: CurvePoint): CurvePoint {
    if (!displayView) return [0, 0];
    return screenToMath(point, rect, displayView);
  }

  function handlePointerDown(event: React.PointerEvent<SVGSVGElement>) {
    if (!project) return;
    svg.current?.setPointerCapture(event.pointerId);
    const point = coordinates(event);
    pointers.current.set(event.pointerId, point);
    moved.current = false;
    if (redraw) {
      drawing.current = [pointToMath(point)];
      setDraft(drawing.current);
      return;
    }
    if (pointers.current.size === 1) lastPan.current = point;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      lastPinch.current = {
        distance: Math.hypot(a[0] - b[0], a[1] - b[1]),
        center: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      };
    }
  }

  function handlePointerMove(event: React.PointerEvent<SVGSVGElement>) {
    if (!project || !pointers.current.has(event.pointerId)) return;
    const point = coordinates(event);
    pointers.current.set(event.pointerId, point);
    moved.current = true;
    if (redraw) {
      const next = pointToMath(point);
      const previous = drawing.current.at(-1);
      if (
        !previous ||
        Math.hypot(next[0] - previous[0], next[1] - previous[1]) * project.view.scale >= 3
      ) {
        drawing.current = [...drawing.current, next];
        setDraft(drawing.current);
      }
      return;
    }
    if (pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const midpoint: CurvePoint = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const previous = lastPinch.current;
      if (previous && previous.distance > 0) {
        onViewChange((view) => ({
          ...view,
          zoom: Math.max(0.2, Math.min(8, (view.zoom * distance) / previous.distance)),
          pan: [
            view.pan[0] + midpoint[0] - previous.center[0],
            view.pan[1] + midpoint[1] - previous.center[1],
          ],
        }));
      }
      lastPinch.current = { distance, center: midpoint };
    } else if (lastPan.current) {
      const dx = point[0] - lastPan.current[0];
      const dy = point[1] - lastPan.current[1];
      onViewChange((view) => ({ ...view, pan: [view.pan[0] + dx, view.pan[1] + dy] }));
      lastPan.current = point;
    }
  }

  function handlePointerEnd(event: React.PointerEvent<SVGSVGElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.delete(event.pointerId);
    if (redraw && event.type === "pointerup" && project && drawing.current.length >= 2) {
      const source = drawing.current.map(
        (point) =>
          [
            point[0] * project.view.scale + project.image.width / 2,
            project.image.height / 2 - point[1] * project.view.scale,
          ] as CurvePoint
      );
      onRedraw(
        source.length > 256
          ? source.filter((_, index) => index % Math.ceil(source.length / 256) === 0)
          : source
      );
    }
    drawing.current = [];
    setDraft([]);
    lastPinch.current = null;
    lastPan.current = pointers.current.size === 1 ? [...pointers.current.values()][0] : null;
  }

  useEffect(() => {
    const element = svg.current;
    if (!element || !project) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const bounds = element.getBoundingClientRect();
      const cursor: CurvePoint = [
        event.clientX - bounds.left - size.width / 2,
        event.clientY - bounds.top - size.height / 2,
      ];
      onViewChange((view) => {
        const zoom = Math.max(0.2, Math.min(8, view.zoom * Math.exp(-event.deltaY * 0.001)));
        const ratio = zoom / view.zoom;
        return {
          ...view,
          zoom,
          pan: [
            cursor[0] - (cursor[0] - view.pan[0]) * ratio,
            cursor[1] - (cursor[1] - view.pan[1]) * ratio,
          ],
        };
      });
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, [onViewChange, project, size.height, size.width]);

  const toScreen = (point: CurvePoint): CurvePoint => mathToScreen(point, rect, displayView!);

  return (
    <div ref={container} className="image-curve-plot" data-redraw={redraw}>
      <svg
        ref={svg}
        viewBox={`0 0 ${size.width} ${size.height}`}
        role="application"
        aria-label="数学坐标、图片轮廓与拟合曲线"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={(event) => {
          if (!project?.segments.length) return;
          if (event.key === "ArrowRight") onSelect((selected + 1) % project.segments.length);
          if (event.key === "ArrowLeft")
            onSelect((selected - 1 + project.segments.length) % project.segments.length);
        }}
      >
        <rect width={size.width} height={size.height} className="image-curve-plot-bg" />
        {gridX.map((x) => {
          const screenX = center[0] + x * pixelsPerUnit;
          return (
            <line
              key={`x-${x}`}
              x1={screenX}
              x2={screenX}
              y1={0}
              y2={size.height}
              className={Math.abs(x) < 1e-8 ? "image-curve-axis" : "image-curve-grid"}
            />
          );
        })}
        {gridY.map((y) => {
          const screenY = center[1] - y * pixelsPerUnit;
          return (
            <line
              key={`y-${y}`}
              x1={0}
              x2={size.width}
              y1={screenY}
              y2={screenY}
              className={Math.abs(y) < 1e-8 ? "image-curve-axis" : "image-curve-grid"}
            />
          );
        })}
        {project && displayView && showImage && (
          <image
            href={project.image.dataUrl}
            x={center[0] - (project.image.width * displayView.zoom) / 2}
            y={center[1] - (project.image.height * displayView.zoom) / 2}
            width={project.image.width * displayView.zoom}
            height={project.image.height * displayView.zoom}
            preserveAspectRatio="none"
            opacity={0.27}
            pointerEvents="none"
          />
        )}
        {project &&
          displayView &&
          project.segments.map((segment, index) => {
            const original = segment.points.map((point) =>
              toScreen(
                pixelToMath(
                  point,
                  project.image.width,
                  project.image.height,
                  1 / project.view.scale
                )
              )
            );
            const stroke = typeColors ? colors[segment.fit.model] : "var(--primary)";
            return (
              <g key={segment.id}>
                <path
                  d={pathFrom(original) + (segment.closed ? " Z" : "")}
                  className="image-curve-source-path"
                />
                {segment.fit.pieces.map((piece, pieceIndex) => {
                  const path = pathFrom(piece.points.map(toScreen));
                  return (
                    <g key={pieceIndex}>
                      <path
                        d={path}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={index === selected ? 3.5 : 2.25}
                        opacity={index === selected ? 1 : 0.76}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                        pointerEvents="none"
                      />
                      <path
                        d={path}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={16}
                        pointerEvents="stroke"
                        role="button"
                        tabIndex={0}
                        aria-label={`选择曲线 ${index + 1}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          if (!redraw && !moved.current) onSelect(index);
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") onSelect(index);
                        }}
                      />
                    </g>
                  );
                })}
                {showNodes &&
                  index === selected &&
                  segment.points
                    .filter(
                      (_, pointIndex) =>
                        pointIndex % Math.max(1, Math.ceil(segment.points.length / 48)) === 0
                    )
                    .map((point, pointIndex) => {
                      const [x, y] = toScreen(
                        pixelToMath(
                          point,
                          project.image.width,
                          project.image.height,
                          1 / project.view.scale
                        )
                      );
                      return (
                        <circle
                          key={pointIndex}
                          cx={x}
                          cy={y}
                          r={3}
                          fill={stroke}
                          stroke="var(--card-bg)"
                          strokeWidth={1}
                          pointerEvents="none"
                        />
                      );
                    })}
              </g>
            );
          })}
        {draft.length > 1 && (
          <path
            d={pathFrom(draft.map(toScreen))}
            fill="none"
            stroke="var(--primary)"
            strokeWidth={3}
            strokeDasharray="5 4"
            pointerEvents="none"
          />
        )}
      </svg>
    </div>
  );
}
