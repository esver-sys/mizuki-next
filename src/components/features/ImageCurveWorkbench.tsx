"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleDot,
  Copy,
  Download,
  FileJson,
  Image as ImageIcon,
  LoaderCircle,
  Palette,
  Pencil,
  RotateCcw,
  Upload,
} from "lucide-react";
import { pixelToMath } from "@/lib/image-curve/coordinates";
import { autoFit, fitCurve } from "@/lib/image-curve/fitting";
import {
  expressionsText,
  imageSignature,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_PIXELS,
  MAX_PROJECT_BYTES,
  parseProject,
} from "@/lib/image-curve/project";
import {
  DEFAULT_EXTRACTION,
  DEFAULT_VIEW,
  MODEL_LABELS,
  type CurveModel,
  type CurvePoint,
  type CurveSegment,
  type ExtractionSettings,
  type ImageCurveProject,
  type ViewSettings,
} from "@/lib/image-curve/types";
import { ImageCurvePlot } from "./ImageCurvePlot";

const MODELS = Object.keys(MODEL_LABELS) as CurveModel[];
const MAX_SIDE = 1600;

function readDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("图片文件读取失败。"));
    reader.readAsDataURL(file);
  });
}

function dataUrlBlob(dataUrl: string) {
  const [header, body] = dataUrl.split(",", 2);
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: header.slice(5).split(";")[0] });
}

function cleanName(name: string) {
  return (
    name
      .replace(/\.[^.]+$/, "")
      .replace(/[^\p{L}\p{N}._-]+/gu, "-")
      .slice(0, 64) || "image-curve"
  );
}

export function ImageCurveWorkbench() {
  const [project, setProject] = useState<ImageCurveProject | null>(null);
  const [settings, setSettings] = useState<ExtractionSettings>(DEFAULT_EXTRACTION);
  const [scaleDraft, setScaleDraft] = useState(DEFAULT_VIEW.scale);
  const [modelDraft, setModelDraft] = useState<CurveModel>("line");
  const [showImage, setShowImage] = useState(true);
  const [typeColors, setTypeColors] = useState(true);
  const [showNodes, setShowNodes] = useState(false);
  const [redraw, setRedraw] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("等待图片");
  const [copied, setCopied] = useState(false);
  const imageInput = useRef<HTMLInputElement>(null);
  const projectInput = useRef<HTMLInputElement>(null);
  const imageBlob = useRef<Blob | null>(null);
  const worker = useRef<Worker | null>(null);
  const task = useRef(0);
  const timers = useRef(new Set<number>());
  const objectUrls = useRef(new Set<string>());

  useEffect(
    () => () => {
      task.current++;
      worker.current?.terminate();
      timers.current.forEach(window.clearTimeout);
      objectUrls.current.forEach(URL.revokeObjectURL);
    },
    []
  );

  function download(name: string, value: Blob) {
    const url = URL.createObjectURL(value);
    objectUrls.current.add(url);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    const timer = window.setTimeout(() => {
      URL.revokeObjectURL(url);
      objectUrls.current.delete(url);
      timers.current.delete(timer);
    }, 1000);
    timers.current.add(timer);
  }

  const selectedIndex = project?.selectedSegment ?? 0;
  const selected = project?.segments[selectedIndex];

  useEffect(() => {
    if (selected) setModelDraft(selected.fit.model);
  }, [selected]);

  const onViewChange = useCallback((update: (view: ViewSettings) => ViewSettings) => {
    setProject((current) => current && { ...current, view: update(current.view) });
  }, []);

  async function analyze(
    image: ImageCurveProject["image"],
    blob: Blob,
    extraction: ExtractionSettings,
    view: ViewSettings
  ) {
    const id = ++task.current;
    worker.current?.terminate();
    worker.current = null;
    setBusy(true);
    setError("");
    setStatus("正在读取轮廓...");
    try {
      const bitmap = await createImageBitmap(blob);
      const width = bitmap.width;
      const height = bitmap.height;
      if (
        width < 1 ||
        height < 1 ||
        width > 16384 ||
        height > 16384 ||
        width * height > MAX_IMAGE_PIXELS
      ) {
        bitmap.close();
        throw new Error("图片尺寸超过 4000 万像素或单边 16384 像素限制。");
      }
      const ratio = Math.min(1, MAX_SIDE / Math.max(width, height));
      const analysisWidth = Math.max(1, Math.round(width * ratio));
      const analysisHeight = Math.max(1, Math.round(height * ratio));
      const canvas = document.createElement("canvas");
      canvas.width = analysisWidth;
      canvas.height = analysisHeight;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) {
        bitmap.close();
        throw new Error("浏览器无法创建图像画布。");
      }
      context.drawImage(bitmap, 0, 0, analysisWidth, analysisHeight);
      bitmap.close();
      const pixels = context.getImageData(0, 0, analysisWidth, analysisHeight).data;
      canvas.width = canvas.height = 0;
      if (id !== task.current) return;

      const background = new Worker(new URL("../../lib/image-curve/worker.ts", import.meta.url));
      worker.current = background;
      const segments = await new Promise<CurveSegment[]>((resolve, reject) => {
        background.onmessage = (
          event: MessageEvent<{
            id: number;
            phase?: string;
            segments?: CurveSegment[];
            error?: string;
          }>
        ) => {
          if (event.data.id !== id) return;
          if (event.data.phase) {
            setStatus(event.data.phase);
            return;
          }
          if (event.data.error) reject(new Error(event.data.error));
          else resolve(event.data.segments ?? []);
        };
        background.onerror = () => reject(new Error("轮廓处理引擎加载失败，请检查浏览器兼容性。"));
        background.postMessage(
          {
            id,
            opencvUrl: new URL("/opencv/opencv.js", window.location.origin).href,
            pixels,
            width: analysisWidth,
            height: analysisHeight,
            originalWidth: width,
            originalHeight: height,
            scale: view.scale,
            settings: extraction,
          },
          [pixels.buffer]
        );
      });
      if (id !== task.current) return;
      imageBlob.current = blob;
      setProject({ version: 1, image, extraction, segments, view, selectedSegment: 0 });
      setSettings(extraction);
      setScaleDraft(view.scale);
      setStatus(`已提取 ${segments.length} 条曲线`);
    } catch (cause) {
      if (id === task.current) {
        const message = cause instanceof Error ? cause.message : "图片处理失败。";
        setError(message);
        setStatus("处理失败");
      }
    } finally {
      if (id === task.current) {
        worker.current?.terminate();
        worker.current = null;
        setBusy(false);
      }
    }
  }

  async function openImage(file: File) {
    if (busy) return;
    if (
      project?.segments.some((segment) => segment.edited) &&
      !window.confirm("更换图片会丢弃当前手绘修改，确定继续吗？")
    )
      return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("请选择 PNG、JPEG 或 WebP 图片。");
      return;
    }
    if (!file.size || file.size > MAX_IMAGE_BYTES) {
      setError("图片必须非空且不超过 30 MB。");
      return;
    }
    setBusy(true);
    try {
      if ((await imageSignature(file)) !== file.type)
        throw new Error("图片内容与声明格式不一致，或文件已损坏。");
      const dataUrl = await readDataUrl(file);
      const bitmap = await createImageBitmap(file);
      const image = {
        name: file.name,
        type: file.type,
        dataUrl,
        width: bitmap.width,
        height: bitmap.height,
      };
      bitmap.close();
      await analyze(image, file, DEFAULT_EXTRACTION, { ...DEFAULT_VIEW, pan: [0, 0] });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "图片读取失败。");
      setBusy(false);
    }
  }

  async function reextract() {
    if (!project || busy) return;
    if (
      project.segments.some((segment) => segment.edited) &&
      !window.confirm("重新提取会丢弃手绘曲线，确定继续吗？")
    )
      return;
    const blob = imageBlob.current ?? dataUrlBlob(project.image.dataUrl);
    await analyze(project.image, blob, settings, project.view);
  }

  async function importJson(file: File) {
    if (busy) return;
    if (file.size > MAX_PROJECT_BYTES) {
      setError("JSON 项目超过 60 MB 限制。");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const restored = parseProject(await file.text());
      const blob = dataUrlBlob(restored.image.dataUrl);
      if ((await imageSignature(blob)) !== restored.image.type)
        throw new Error("项目图片内容与声明格式不一致。");
      const bitmap = await createImageBitmap(blob);
      const valid =
        bitmap.width === restored.image.width && bitmap.height === restored.image.height;
      bitmap.close();
      if (!valid) throw new Error("项目记录的图片尺寸与实际数据不一致。");
      imageBlob.current = blob;
      setProject(restored);
      setSettings(restored.extraction);
      setScaleDraft(restored.view.scale);
      setStatus(`已恢复 ${restored.segments.length} 条曲线`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "项目导入失败。");
    } finally {
      setBusy(false);
    }
  }

  function redrawSelected(points: CurvePoint[]) {
    if (!project || !selected || points.length < 2) return;
    const first = points[0];
    const last = points.at(-1)!;
    const closed = points.length > 5 && Math.hypot(first[0] - last[0], first[1] - last[1]) <= 15;
    try {
      const math = points.map((point) =>
        pixelToMath(point, project.image.width, project.image.height, 1 / project.view.scale)
      );
      let fit;
      try {
        fit = fitCurve(math, modelDraft, closed, 2.5 / project.view.scale);
      } catch {
        fit = autoFit(math, closed, 2.5 / project.view.scale);
      }
      setProject((current) => {
        if (!current) return current;
        const segments = [...current.segments];
        segments[selectedIndex] = { ...segments[selectedIndex], points, closed, edited: true, fit };
        return { ...current, segments };
      });
      setStatus(`曲线 ${selectedIndex + 1} 已重描`);
      setError("");
      setRedraw(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "重描拟合失败。");
    }
  }

  function refit() {
    if (!project || !selected) return;
    try {
      const points = selected.points.map((point) =>
        pixelToMath(point, project.image.width, project.image.height, 1 / project.view.scale)
      );
      const fit = fitCurve(points, modelDraft, selected.closed, 2.5 / project.view.scale);
      setProject((current) => {
        if (!current) return current;
        const segments = [...current.segments];
        segments[selectedIndex] = { ...segments[selectedIndex], fit };
        return { ...current, segments };
      });
      setStatus(`曲线 ${selectedIndex + 1} 已重新拟合`);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "重新拟合失败。");
    }
  }

  async function applyScale() {
    if (!project || busy || scaleDraft === project.view.scale) return;
    if (!Number.isFinite(scaleDraft) || scaleDraft < 10 || scaleDraft > 1000) {
      setError("单位比例须在 10 到 1000 像素之间。");
      return;
    }
    setBusy(true);
    setStatus("正在更新表达式...");
    try {
      const segments: CurveSegment[] = [];
      for (const segment of project.segments) {
        const math = segment.points.map((point) =>
          pixelToMath(point, project.image.width, project.image.height, 1 / scaleDraft)
        );
        segments.push({
          ...segment,
          fit: fitCurve(math, segment.fit.model, segment.closed, 2.5 / scaleDraft),
        });
        if (segments.length % 8 === 0)
          await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      }
      setProject({ ...project, segments, view: { ...project.view, scale: scaleDraft } });
      setStatus("坐标比例已更新");
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "比例更新失败。");
    } finally {
      setBusy(false);
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setStatus("表达式已复制");
      const timer = window.setTimeout(() => {
        setCopied(false);
        timers.current.delete(timer);
      }, 1800);
      timers.current.add(timer);
    } catch {
      setError("浏览器未授权复制，请从表达式区域手动选取文本。");
    }
  }

  return (
    <div
      className="image-curve-workbench"
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (event.dataTransfer.files[0]) void openImage(event.dataTransfer.files[0]);
      }}
    >
      <input
        ref={imageInput}
        type="file"
        accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void openImage(file);
          event.target.value = "";
        }}
      />
      <input
        ref={projectInput}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void importJson(file);
          event.target.value = "";
        }}
      />

      <header className="image-curve-header">
        <div>
          <h1>图片曲线工作台</h1>
          <p>{project ? project.image.name : "PNG · JPEG · WebP"}</p>
        </div>
        <div className="image-curve-header-actions">
          <button
            type="button"
            className="image-curve-button primary"
            disabled={busy}
            onClick={() => imageInput.current?.click()}
          >
            <Upload size={17} />
            上传图片
          </button>
          <button
            type="button"
            className="image-curve-button"
            disabled={busy}
            onClick={() => projectInput.current?.click()}
          >
            <FileJson size={17} />
            导入项目
          </button>
        </div>
      </header>

      <div className="image-curve-toolbar" role="toolbar" aria-label="绘图工具">
        <button
          type="button"
          title="叠加原图"
          aria-pressed={showImage}
          disabled={!project}
          onClick={() => setShowImage(!showImage)}
        >
          <ImageIcon size={17} />
          <span>原图</span>
        </button>
        <button
          type="button"
          title="按拟合类型着色"
          aria-pressed={typeColors}
          disabled={!project}
          onClick={() => setTypeColors(!typeColors)}
        >
          <Palette size={17} />
          <span>类型着色</span>
        </button>
        <button
          type="button"
          title="显示插值节点"
          aria-pressed={showNodes}
          disabled={!project}
          onClick={() => setShowNodes(!showNodes)}
        >
          <CircleDot size={17} />
          <span>节点</span>
        </button>
        <span className="image-curve-toolbar-divider" />
        <button
          type="button"
          title="逐段重描当前曲线"
          aria-pressed={redraw}
          disabled={!selected || busy}
          onClick={() => setRedraw(!redraw)}
        >
          <Pencil size={17} />
          <span>重描</span>
        </button>
        <button
          type="button"
          title="复位画布平移和缩放"
          disabled={!project}
          onClick={() => onViewChange((view) => ({ ...view, pan: [0, 0], zoom: 1 }))}
        >
          <RotateCcw size={17} />
          <span>复位视图</span>
        </button>
        {project && (
          <span className="image-curve-toolbar-zoom">{Math.round(project.view.zoom * 100)}%</span>
        )}
      </div>

      {error && (
        <div className="image-curve-error" role="alert">
          {error}
        </div>
      )}

      <div className="image-curve-layout">
        <section
          className={`image-curve-canvas-shell ${dragging ? "is-dragging" : ""}`}
          aria-label="数学曲线画布"
        >
          <div className="image-curve-section-heading">
            <h2>坐标画布</h2>
            <span>{project ? `${project.image.width} × ${project.image.height}` : ""}</span>
          </div>
          <div className="image-curve-plot-wrap">
            <ImageCurvePlot
              project={project}
              selected={selectedIndex}
              showImage={showImage}
              typeColors={typeColors}
              showNodes={showNodes}
              redraw={redraw}
              onSelect={(index) =>
                setProject((current) => current && { ...current, selectedSegment: index })
              }
              onViewChange={onViewChange}
              onRedraw={redrawSelected}
            />
            {!project && !busy && (
              <button
                type="button"
                className="image-curve-empty"
                onClick={() => imageInput.current?.click()}
              >
                <Upload size={28} />
                <strong>选择或拖入图片</strong>
                <span>PNG、JPEG、WebP · 单张 ≤ 30 MB</span>
              </button>
            )}
            {busy && (
              <div className="image-curve-loading" role="status">
                <LoaderCircle size={26} className="animate-spin" />
                <span>{status}</span>
              </div>
            )}
          </div>
        </section>

        <aside className="image-curve-inspector" aria-label="曲线详情">
          <section>
            <div className="image-curve-section-heading">
              <h2>轮廓提取</h2>
              <button
                type="button"
                className="image-curve-small-button"
                disabled={!project || busy}
                onClick={() => void reextract()}
              >
                <RotateCcw size={15} />
                重新提取
              </button>
            </div>
            <label className="image-curve-field">
              <span>
                阈值 <strong>{settings.threshold}</strong>
              </span>
              <input
                type="range"
                min="0"
                max="255"
                value={settings.threshold}
                disabled={!project || busy}
                onChange={(event) =>
                  setSettings({ ...settings, threshold: Number(event.target.value) })
                }
              />
            </label>
            <label className="image-curve-field">
              <span>
                平滑度 <strong>{settings.smoothing}</strong>
              </span>
              <input
                type="range"
                min="0"
                max="5"
                value={settings.smoothing}
                disabled={!project || busy}
                onChange={(event) =>
                  setSettings({ ...settings, smoothing: Number(event.target.value) })
                }
              />
            </label>
            <label className="image-curve-checkbox">
              <input
                type="checkbox"
                checked={settings.invert}
                disabled={!project || busy}
                onChange={(event) => setSettings({ ...settings, invert: event.target.checked })}
              />
              反相前景
            </label>
            <div className="image-curve-scale-row">
              <label htmlFor="image-curve-scale">每单位像素</label>
              <input
                id="image-curve-scale"
                type="number"
                min="10"
                max="1000"
                step="10"
                value={scaleDraft}
                disabled={!project || busy}
                onChange={(event) => setScaleDraft(Number(event.target.value))}
              />
              <button
                type="button"
                className="image-curve-small-button"
                disabled={!project || busy || scaleDraft === project.view.scale}
                onClick={() => void applyScale()}
              >
                应用
              </button>
            </div>
          </section>

          <section>
            <div className="image-curve-section-heading">
              <h2>当前曲线</h2>
              <span>
                {project?.segments.length
                  ? `${selectedIndex + 1} / ${project.segments.length}`
                  : "0 / 0"}
              </span>
            </div>
            <div className="image-curve-navigation">
              <button
                type="button"
                title="上一条曲线"
                aria-label="上一条曲线"
                disabled={!project?.segments.length}
                onClick={() =>
                  setProject(
                    (current) =>
                      current && {
                        ...current,
                        selectedSegment:
                          (current.selectedSegment - 1 + current.segments.length) %
                          current.segments.length,
                      }
                  )
                }
              >
                <ArrowLeft size={18} />
              </button>
              <select
                aria-label="选择曲线"
                value={selectedIndex}
                disabled={!project?.segments.length}
                onChange={(event) =>
                  setProject(
                    (current) =>
                      current && { ...current, selectedSegment: Number(event.target.value) }
                  )
                }
              >
                {project?.segments.map((segment, index) => (
                  <option key={segment.id} value={index}>
                    曲线 {index + 1}
                    {segment.hole ? " · 孔洞" : ""}
                    {segment.edited ? " · 已重描" : ""}
                  </option>
                ))}
              </select>
              <button
                type="button"
                title="下一条曲线"
                aria-label="下一条曲线"
                disabled={!project?.segments.length}
                onClick={() =>
                  setProject(
                    (current) =>
                      current && {
                        ...current,
                        selectedSegment: (current.selectedSegment + 1) % current.segments.length,
                      }
                  )
                }
              >
                <ArrowRight size={18} />
              </button>
            </div>
            <div className="image-curve-model-row">
              <select
                aria-label="拟合类型"
                value={modelDraft}
                disabled={!selected || busy}
                onChange={(event) => setModelDraft(event.target.value as CurveModel)}
              >
                {MODELS.map((model) => (
                  <option
                    key={model}
                    value={model}
                    disabled={model === "fourier" && !selected?.closed}
                  >
                    {MODEL_LABELS[model]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="image-curve-small-button"
                disabled={!selected || busy}
                onClick={refit}
              >
                <RotateCcw size={15} />
                重新拟合
              </button>
            </div>
            {selected && (
              <dl className="image-curve-metrics">
                <div>
                  <dt>采样点</dt>
                  <dd>{selected.fit.metrics.sampleCount}</dd>
                </div>
                <div>
                  <dt>均方根误差</dt>
                  <dd>{(selected.fit.metrics.rmsError * project!.view.scale).toFixed(2)} px</dd>
                </div>
                <div>
                  <dt>最大误差</dt>
                  <dd>{(selected.fit.metrics.maxError * project!.view.scale).toFixed(2)} px</dd>
                </div>
                <div>
                  <dt>表达式数</dt>
                  <dd>{selected.fit.expression.split("\n").length}</dd>
                </div>
              </dl>
            )}
          </section>

          <section>
            <div className="image-curve-section-heading">
              <h2>Desmos 表达式</h2>
              <button
                type="button"
                className="image-curve-small-button"
                disabled={!selected}
                onClick={() => void copy(selected!.fit.expression)}
              >
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? "已复制" : "复制当前"}
              </button>
            </div>
            <textarea
              readOnly
              aria-label="当前曲线 Desmos 表达式"
              value={selected?.fit.expression ?? ""}
              placeholder="上传图片后显示表达式"
            />
            {selected && (
              <div className="image-curve-parameters">
                <span>拟合数据</span>
                <code>{JSON.stringify(selected.fit.parameters)}</code>
              </div>
            )}
          </section>

          <section className="image-curve-export">
            <div className="image-curve-section-heading">
              <h2>导出</h2>
            </div>
            <div>
              <button
                type="button"
                className="image-curve-button"
                disabled={!project}
                onClick={() => project && void copy(expressionsText(project))}
              >
                <Copy size={16} />
                复制全部
              </button>
              <button
                type="button"
                className="image-curve-button"
                disabled={!project}
                onClick={() =>
                  project &&
                  download(
                    `${cleanName(project.image.name)}-desmos.txt`,
                    new Blob([expressionsText(project)], { type: "text/plain;charset=utf-8" })
                  )
                }
              >
                <Download size={16} />
                表达式
              </button>
              <button
                type="button"
                className="image-curve-button"
                disabled={!project}
                onClick={() =>
                  project &&
                  download(
                    `${cleanName(project.image.name)}-project.json`,
                    new Blob([JSON.stringify(project)], { type: "application/json" })
                  )
                }
              >
                <FileJson size={16} />
                项目 JSON
              </button>
            </div>
          </section>
        </aside>
      </div>

      <footer className="image-curve-status" aria-live="polite">
        <span>{project?.segments.length ?? 0} 条曲线</span>
        <span>{redraw ? "正在重描当前曲线" : status}</span>
      </footer>
    </div>
  );
}
