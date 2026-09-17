"use client";

import { useEffect, useRef, useState } from "react";
import {
  Download,
  ImageIcon,
  LoaderCircle,
  ShieldCheck,
  Upload,
  Settings2,
  FileArchive,
  X,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  ZoomIn,
} from "lucide-react";
import JSZip from "jszip";
import {
  type ImageFormat,
  type ResizeOptions,
  type FilterOptions,
  calculateDimensions,
  checkFormatSupport,
  formatFileSize,
  calculateCompressionRatio,
} from "@/lib/image-utils";
import { convertToIco, getRecommendedIcoSizes } from "@/lib/ico-converter";

const MAX_SIZE = 30 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;
const MAX_FILES = 20;

const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--card-bg)] disabled:cursor-not-allowed disabled:opacity-50 transition-opacity";

const buttonSecondaryClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border-2 border-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50 transition-opacity";

interface ConversionResult {
  url: string;
  name: string;
  size: number;
  width: number;
  height: number;
  originalSize: number;
}

interface PresetSize {
  label: string;
  width: number;
  height: number;
}

const PRESET_SIZES: PresetSize[] = [
  { label: "原始尺寸", width: 0, height: 0 },
  { label: "1920×1080", width: 1920, height: 1080 },
  { label: "1280×720", width: 1280, height: 720 },
  { label: "800×600", width: 800, height: 600 },
  { label: "640×480", width: 640, height: 480 },
];

export function ImageConverter() {
  const [files, setFiles] = useState<File[]>([]);
  const [filePreviewUrls, setFilePreviewUrls] = useState<string[]>([]);
  const [format, setFormat] = useState<ImageFormat>("webp");
  const [quality, setQuality] = useState(0.85);
  const [results, setResults] = useState<ConversionResult[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [formatSupport, setFormatSupport] = useState<Record<ImageFormat, boolean>>({
    webp: true,
    png: true,
    jpeg: true,
    avif: false,
    bmp: false,
    ico: true,
  });

  // 尺寸调整选项
  const [resizeOptions, setResizeOptions] = useState<ResizeOptions>({
    maintainAspectRatio: true,
  });

  // 滤镜选项
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    brightness: 100,
    contrast: 100,
    rotation: 0,
    flipHorizontal: false,
    flipVertical: false,
  });

  const [showPreview, setShowPreview] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");

  const input = useRef<HTMLInputElement>(null);
  const filePreviewUrlsRef = useRef<string[]>([]);
  const task = useRef(0);
  const locked = useRef(false);

  // 检测格式支持
  useEffect(() => {
    (async () => {
      const avifSupport = await checkFormatSupport("avif");
      const bmpSupport = await checkFormatSupport("bmp");
      setFormatSupport((prev) => ({ ...prev, avif: avifSupport, bmp: bmpSupport }));
    })();
  }, []);

  // 清理结果 URL
  useEffect(
    () => () => {
      results.forEach((r) => URL.revokeObjectURL(r.url));
    },
    [results]
  );

  // 卸载时中止进行中的批量转换（task 递增使循环跳出），并释放已生成的结果 URL
  useEffect(
    () => () => {
      task.current += 1;
    },
    []
  );

  // 清理已选文件的预览 URL
  useEffect(() => {
    filePreviewUrlsRef.current = filePreviewUrls;
  }, [filePreviewUrls]);

  useEffect(
    () => () => {
      filePreviewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    },
    []
  );

  // 清理预览 URL
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl]
  );

  function pick(fileList: FileList | null) {
    if (locked.current || !fileList?.length) return;
    setError("");
    setResults([]);

    const newFiles: File[] = [];
    for (let i = 0; i < fileList.length && i < MAX_FILES; i++) {
      const file = fileList[i];
      if (
        !/^image\/(png|jpeg|webp|gif)$/.test(file.type) &&
        !(file.type === "" && /\.(png|jpe?g|webp|gif)$/i.test(file.name))
      ) {
        setError(`文件 ${file.name} 不是支持的图片格式。`);
        continue;
      }
      if (!file.size || file.size > MAX_SIZE) {
        setError(`文件 ${file.name} 超过 30 MB 限制。`);
        continue;
      }
      newFiles.push(file);
    }

    if (newFiles.length === 0) {
      setError("请选择有效的图片文件（PNG、JPEG、WebP 或 GIF）。");
      return;
    }

    if (fileList.length > MAX_FILES) {
      setError(`最多同时转换 ${MAX_FILES} 张图片，已选择前 ${MAX_FILES} 张。`);
    }

    setFiles(newFiles);
    setFilePreviewUrls(newFiles.map((file) => URL.createObjectURL(file)));
  }

  function removeFile(index: number) {
    if (locked.current) return;
    const previewUrl = filePreviewUrls[index];
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFiles((current) => current.filter((_, i) => i !== index));
    setFilePreviewUrls((current) => current.filter((_, i) => i !== index));
    setResults([]);
  }

  async function convertSingle(file: File): Promise<ConversionResult | null> {
    return new Promise((resolve) => {
      const image = new Image();
      const url = URL.createObjectURL(file);

      image.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };

      image.onload = async () => {
        try {
          const { naturalWidth, naturalHeight } = image;
          if (
            !naturalWidth ||
            !naturalHeight ||
            naturalWidth * naturalHeight > MAX_PIXELS ||
            naturalWidth > 16384 ||
            naturalHeight > 16384
          ) {
            URL.revokeObjectURL(url);
            resolve(null);
            return;
          }

          // ICO 格式特殊处理
          if (format === "ico") {
            try {
              const icoSizes = getRecommendedIcoSizes("favicon");
              const icoBlob = await convertToIco(image, icoSizes);
              URL.revokeObjectURL(url);

              resolve({
                url: URL.createObjectURL(icoBlob),
                name: `${file.name.replace(/\.[^.]+$/, "")}-converted.ico`,
                size: icoBlob.size,
                width: naturalWidth,
                height: naturalHeight,
                originalSize: file.size,
              });
            } catch {
              URL.revokeObjectURL(url);
              resolve(null);
            }
            return;
          }

          // 计算目标尺寸
          const targetDimensions = calculateDimensions(
            { width: naturalWidth, height: naturalHeight },
            resizeOptions
          );

          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            URL.revokeObjectURL(url);
            resolve(null);
            return;
          }

          // 处理旋转
          const { rotation = 0 } = filterOptions;
          if (rotation === 90 || rotation === 270) {
            canvas.width = targetDimensions.height;
            canvas.height = targetDimensions.width;
          } else {
            canvas.width = targetDimensions.width;
            canvas.height = targetDimensions.height;
          }

          // 应用变换
          ctx.save();
          ctx.translate(canvas.width / 2, canvas.height / 2);

          if (rotation) {
            ctx.rotate((rotation * Math.PI) / 180);
          }

          const scaleX = filterOptions.flipHorizontal ? -1 : 1;
          const scaleY = filterOptions.flipVertical ? -1 : 1;
          ctx.scale(scaleX, scaleY);

          if (filterOptions.brightness !== 100 || filterOptions.contrast !== 100) {
            ctx.filter = `brightness(${filterOptions.brightness}%) contrast(${filterOptions.contrast}%)`;
          }

          // JPEG 填充白色背景
          if (format === "jpeg") {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(-canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
          }

          const drawWidth =
            rotation === 90 || rotation === 270 ? targetDimensions.height : targetDimensions.width;
          const drawHeight =
            rotation === 90 || rotation === 270 ? targetDimensions.width : targetDimensions.height;
          ctx.drawImage(image, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
          ctx.restore();

          canvas.toBlob(
            (blob) => {
              canvas.width = canvas.height = 0;
              URL.revokeObjectURL(url);

              if (!blob || blob.type !== `image/${format}`) {
                resolve(null);
                return;
              }

              resolve({
                url: URL.createObjectURL(blob),
                name: `${file.name.replace(/\.[^.]+$/, "")}-converted.${format === "jpeg" ? "jpg" : format}`,
                size: blob.size,
                width: canvas.width,
                height: canvas.height,
                originalSize: file.size,
              });
            },
            `image/${format}`,
            format === "png" ? undefined : quality
          );
        } catch {
          URL.revokeObjectURL(url);
          resolve(null);
        }
      };

      image.src = url;
    });
  }

  async function convert() {
    if (files.length === 0 || locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    setResults([]);
    setProgress({ current: 0, total: files.length });

    const id = ++task.current;
    const newResults: ConversionResult[] = [];

    for (let i = 0; i < files.length; i++) {
      if (id !== task.current) break;

      setProgress({ current: i + 1, total: files.length });
      const result = await convertSingle(files[i]);

      if (id !== task.current) {
        // 批量任务已被中止（组件卸载或新任务启动）：释放刚生成的 URL，停止收集
        if (result) URL.revokeObjectURL(result.url);
        break;
      }
      if (result) {
        newResults.push(result);
      } else {
        setError((prev) => (prev ? `${prev}\n` : "") + `文件 ${files[i].name} 转换失败。`);
      }
    }

    if (id === task.current) {
      setResults(newResults);
      locked.current = false;
      setBusy(false);
    } else {
      // 任务中止：释放本次批量已生成的全部 URL
      newResults.forEach((result) => URL.revokeObjectURL(result.url));
    }
  }

  async function downloadAll() {
    if (results.length === 0) return;

    if (results.length === 1) {
      const link = document.createElement("a");
      link.href = results[0].url;
      link.download = results[0].name;
      link.click();
      return;
    }

    setBusy(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder("converted-images");

      for (const result of results) {
        const response = await fetch(result.url);
        const blob = await response.blob();
        folder?.file(result.name, blob);
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(zipBlob);
      link.download = `converted-images-${Date.now()}.zip`;
      link.click();
      URL.revokeObjectURL(link.href);
    } catch {
      setError("批量下载失败，请尝试单独下载。");
    } finally {
      setBusy(false);
    }
  }

  function applyPreset(preset: PresetSize) {
    if (preset.width === 0 && preset.height === 0) {
      setResizeOptions({ maintainAspectRatio: true });
    } else {
      setResizeOptions({
        width: preset.width,
        height: preset.height,
        maintainAspectRatio: true,
      });
    }
    setResults([]);
  }

  function showImagePreview(url: string) {
    setPreviewUrl(url);
    setShowPreview(true);
  }

  return (
    <div className="min-w-0 space-y-6 [color-scheme:light] dark:[color-scheme:dark] [&_:is(button,a,select,input):focus-visible]:outline [&_:is(button,a,select,input):focus-visible]:outline-2 [&_:is(button,a,select,input):focus-visible]:outline-offset-4 [&_:is(button,a,select,input):focus-visible]:outline-[var(--primary)]">
      <p className="flex flex-wrap items-center gap-2 text-xs text-[var(--content-meta)]">
        <ShieldCheck size={16} className="text-[var(--primary)]" />
        本地处理 · 文件不上传 · 单文件 ≤ 30 MB · 最多 {MAX_FILES} 张
      </p>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,1fr)] lg:gap-7">
        {/* 源图片区域 */}
        <section aria-label="源图片" className="min-w-0">
          <h2 className="mb-4 flex items-center gap-2 font-bold text-[var(--primary)]">
            <ImageIcon size={18} />
            源图片
          </h2>
          <input
            ref={input}
            hidden
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif"
            disabled={busy}
            onChange={(event) => {
              pick(event.target.files);
              event.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              if (!busy) setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              pick(event.dataTransfer.files);
            }}
            className={`flex min-h-[200px] w-full flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed bg-[var(--btn-regular-bg)] p-5 text-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50 md:min-h-60 ${dragging ? "border-[var(--primary)]" : "border-[var(--line-divider)] hover:border-[var(--primary)]"}`}
          >
            <Upload size={32} />
            <strong className="max-w-full text-center [overflow-wrap:anywhere]">
              {files.length > 0 ? `已选择 ${files.length} 张图片` : "选择或拖入图片"}
            </strong>
            <span className="text-xs text-[var(--content-meta)]">
              {files.length > 0 ? "点击重新选择" : "PNG · JPEG · WebP · GIF"}
            </span>
          </button>

          {/* 已选文件列表 */}
          {files.length > 0 && (
            <div className="mt-4 space-y-2">
              {files.map((file, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-lg bg-[var(--card-bg)] p-3 text-sm"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {filePreviewUrls[i] && (
                      <img
                        src={filePreviewUrls[i]}
                        alt=""
                        className="size-10 shrink-0 rounded object-cover"
                      />
                    )}
                    <span className="min-w-0 truncate">{file.name}</span>
                  </div>
                  <span className="ml-2 text-xs text-[var(--content-meta)]">
                    {formatFileSize(file.size)}
                  </span>
                  <button
                    type="button"
                    aria-label={`移除 ${file.name}`}
                    title="移除图片"
                    className="ml-3 rounded p-1 text-[var(--content-meta)] transition-colors hover:text-[var(--primary)]"
                    onClick={() => removeFile(i)}
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 输出设置区域 */}
        <div className="min-w-0 space-y-5">
          <fieldset disabled={busy} className="space-y-5 disabled:opacity-50">
            <legend className="font-bold">基础设置</legend>

            <label className="flex flex-col gap-2 text-sm">
              输出格式
              <select
                className="h-[42px] rounded-lg border border-[var(--line-divider)] bg-[var(--card-bg)] px-3"
                value={format}
                onChange={(event) => {
                  setFormat(event.target.value as ImageFormat);
                  setResults([]);
                }}
              >
                <option value="webp">WebP</option>
                <option value="png">PNG</option>
                <option value="jpeg">JPEG</option>
                <option value="avif" disabled={!formatSupport.avif}>
                  AVIF {!formatSupport.avif && "(不支持)"}
                </option>
                <option value="bmp" disabled={!formatSupport.bmp}>
                  BMP {!formatSupport.bmp && "(不支持)"}
                </option>
                <option value="ico">ICO</option>
              </select>
            </label>

            <label className="flex flex-col gap-2 text-sm">
              质量：{Math.round(quality * 100)}%
              <input
                className="w-full accent-[var(--primary)] disabled:opacity-50"
                type="range"
                min="0.1"
                max="1"
                step="0.05"
                disabled={format === "png" || format === "bmp" || format === "ico"}
                value={quality}
                onChange={(event) => {
                  setQuality(Number(event.target.value));
                  setResults([]);
                }}
              />
            </label>

            {/* 尺寸预设 */}
            <div className="space-y-2">
              <label className="text-sm">尺寸预设</label>
              <div className="flex flex-wrap gap-2">
                {PRESET_SIZES.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="rounded-lg border border-[var(--line-divider)] bg-[var(--card-bg)] px-3 py-1.5 text-xs hover:border-[var(--primary)] hover:text-[var(--primary)]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 自定义尺寸 */}
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-2 text-sm">
                宽度 (px)
                <input
                  type="number"
                  min="1"
                  max="16384"
                  placeholder="原始"
                  className="h-[42px] rounded-lg border border-[var(--line-divider)] bg-[var(--card-bg)] px-3"
                  value={resizeOptions.width || ""}
                  onChange={(event) => {
                    setResizeOptions((prev) => ({
                      ...prev,
                      width: event.target.value ? Number(event.target.value) : undefined,
                    }));
                    setResults([]);
                  }}
                />
              </label>
              <label className="flex flex-col gap-2 text-sm">
                高度 (px)
                <input
                  type="number"
                  min="1"
                  max="16384"
                  placeholder="原始"
                  className="h-[42px] rounded-lg border border-[var(--line-divider)] bg-[var(--card-bg)] px-3"
                  value={resizeOptions.height || ""}
                  onChange={(event) => {
                    setResizeOptions((prev) => ({
                      ...prev,
                      height: event.target.value ? Number(event.target.value) : undefined,
                    }));
                    setResults([]);
                  }}
                />
              </label>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={resizeOptions.maintainAspectRatio}
                onChange={(event) => {
                  setResizeOptions((prev) => ({
                    ...prev,
                    maintainAspectRatio: event.target.checked,
                  }));
                  setResults([]);
                }}
                className="accent-[var(--primary)]"
              />
              保持宽高比
            </label>
          </fieldset>

          {/* 高级选项 */}
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-2 text-sm font-semibold text-[var(--primary)]"
            disabled={busy}
          >
            <Settings2 size={16} />
            {showAdvanced ? "隐藏" : "显示"}高级选项
          </button>

          {showAdvanced && (
            <fieldset disabled={busy} className="space-y-5 disabled:opacity-50">
              <legend className="text-sm font-bold">高级选项</legend>

              <label className="flex flex-col gap-2 text-sm">
                亮度：{filterOptions.brightness}%
                <input
                  className="w-full accent-[var(--primary)]"
                  type="range"
                  min="50"
                  max="150"
                  step="5"
                  value={filterOptions.brightness}
                  onChange={(event) => {
                    setFilterOptions((prev) => ({
                      ...prev,
                      brightness: Number(event.target.value),
                    }));
                    setResults([]);
                  }}
                />
              </label>

              <label className="flex flex-col gap-2 text-sm">
                对比度：{filterOptions.contrast}%
                <input
                  className="w-full accent-[var(--primary)]"
                  type="range"
                  min="50"
                  max="150"
                  step="5"
                  value={filterOptions.contrast}
                  onChange={(event) => {
                    setFilterOptions((prev) => ({
                      ...prev,
                      contrast: Number(event.target.value),
                    }));
                    setResults([]);
                  }}
                />
              </label>

              <div className="space-y-2">
                <label className="text-sm">旋转和翻转</label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFilterOptions((prev) => ({
                        ...prev,
                        rotation: ((prev.rotation || 0) + 90) as 0 | 90 | 180 | 270,
                      }));
                      setResults([]);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line-divider)] bg-[var(--card-bg)] px-3 py-1.5 text-xs hover:border-[var(--primary)]"
                  >
                    <RotateCw size={14} />
                    旋转 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterOptions((prev) => ({
                        ...prev,
                        flipHorizontal: !prev.flipHorizontal,
                      }));
                      setResults([]);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs ${filterOptions.flipHorizontal ? "border-[var(--primary)] text-[var(--primary)]" : "border-[var(--line-divider)] hover:border-[var(--primary)]"}`}
                  >
                    <FlipHorizontal size={14} />
                    水平翻转
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterOptions((prev) => ({
                        ...prev,
                        flipVertical: !prev.flipVertical,
                      }));
                      setResults([]);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs ${filterOptions.flipVertical ? "border-[var(--primary)] text-[var(--primary)]" : "border-[var(--line-divider)] hover:border-[var(--primary)]"}`}
                  >
                    <FlipVertical size={14} />
                    垂直翻转
                  </button>
                </div>
              </div>
            </fieldset>
          )}
        </div>
      </div>

      {/* 操作按钮 */}
      <div className="flex flex-wrap gap-3 border-t border-[var(--line-divider)] pt-5">
        <button
          type="button"
          className={buttonClass}
          disabled={files.length === 0 || busy}
          onClick={convert}
        >
          {busy && <LoaderCircle size={18} className="animate-spin motion-reduce:animate-none" />}
          {busy
            ? `转换中 (${progress.current}/${progress.total})...`
            : files.length > 1
              ? `转换全部 (${files.length} 张)`
              : "开始转换"}
        </button>

        {results.length > 0 && (
          <button
            type="button"
            className={buttonSecondaryClass}
            disabled={busy}
            onClick={downloadAll}
          >
            {results.length > 1 ? (
              <>
                <FileArchive size={18} />
                打包下载 ({results.length} 张)
              </>
            ) : (
              <>
                <Download size={18} />
                下载图片
              </>
            )}
          </button>
        )}
      </div>

      {/* 错误提示 */}
      <div aria-live="polite" aria-atomic="true">
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-400 bg-red-50 p-4 text-sm whitespace-pre-wrap text-red-800 dark:bg-red-950 dark:text-red-200"
          >
            {error}
          </p>
        )}
      </div>

      {/* 转换结果 */}
      {results.length > 0 && (
        <section
          aria-label="转换结果"
          className="space-y-4 border-t border-[var(--line-divider)] pt-5"
        >
          <h2 className="font-bold text-[var(--primary)]">转换完成 ({results.length} 张)</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((result, i) => (
              <div
                key={i}
                className="space-y-3 rounded-lg border border-[var(--line-divider)] bg-[var(--card-bg)] p-4"
              >
                <button
                  type="button"
                  onClick={() => showImagePreview(result.url)}
                  className="group relative aspect-video w-full overflow-hidden rounded-lg bg-[var(--btn-regular-bg)]"
                >
                  <img
                    src={result.url}
                    alt={result.name}
                    className="h-full w-full object-contain"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                    <ZoomIn size={24} className="text-white" />
                  </div>
                </button>
                <div className="space-y-1 text-xs">
                  <p className="truncate font-semibold" title={result.name}>
                    {result.name}
                  </p>
                  <p className="text-[var(--content-meta)]">
                    {result.width} × {result.height}
                  </p>
                  <p className="text-[var(--content-meta)]">
                    {formatFileSize(result.size)}
                    <span
                      className={
                        result.size < result.originalSize
                          ? "ml-2 text-green-600 dark:text-green-400"
                          : "ml-2 text-orange-600 dark:text-orange-400"
                      }
                    >
                      {calculateCompressionRatio(result.originalSize, result.size)}
                    </span>
                  </p>
                </div>
                <a
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--primary)] px-3 py-2 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--primary)] hover:text-[var(--card-bg)]"
                  href={result.url}
                  download={result.name}
                >
                  <Download size={14} />
                  下载
                </a>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 预览模态框 */}
      {showPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowPreview(false)}
        >
          <button
            type="button"
            onClick={() => setShowPreview(false)}
            className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="关闭预览"
          >
            <X size={24} />
          </button>
          <img
            src={previewUrl}
            alt="预览"
            className="max-h-full max-w-full rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* 说明文字 */}
      <p className="text-xs leading-relaxed text-[var(--content-meta)]">
        PNG 和 BMP 无损输出，不使用质量参数。JPEG
        将透明区域填充为白色。动画仅导出静态画面，不保留动画；不保留原始 EXIF
        等元数据。输出不保证比原图更小。批量转换将打包为 ZIP 文件下载。
      </p>
    </div>
  );
}
