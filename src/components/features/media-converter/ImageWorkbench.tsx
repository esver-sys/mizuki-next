"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Download,
  FileArchive,
  FlipHorizontal,
  FlipVertical,
  ImageIcon,
  Link2,
  LoaderCircle,
  Plus,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Unlink2,
  Upload,
  X,
  ZoomIn,
} from "lucide-react";
import JSZip from "jszip";
import {
  type FilterOptions,
  type ImageFormat,
  type ResizeOptions,
  calculateCompressionRatio,
  calculateDimensions,
  checkFormatSupport,
  formatFileSize,
} from "@/lib/image-utils";
import { type IcoSizePreset, convertToIco, getRecommendedIcoSizes } from "@/lib/ico-converter";
import { classifyMediaFiles } from "./types";

const MAX_SIZE = 30 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;
const MAX_FILES = 20;

interface StagedImage {
  id: string;
  file: File;
  previewUrl: string;
  width?: number;
  height?: number;
}

interface ConversionResult {
  sourceId: string;
  sourcePreviewUrl: string;
  url: string;
  name: string;
  size: number;
  width: number;
  height: number;
  originalSize: number;
}

interface FormatMeta {
  value: ImageFormat;
  label: string;
  hint: string;
  lossless?: boolean;
}

const FORMAT_OPTIONS: FormatMeta[] = [
  { value: "webp", label: "WebP", hint: "网页高压缩" },
  { value: "png", label: "PNG", hint: "无损透明", lossless: true },
  { value: "jpeg", label: "JPEG", hint: "通用兼容" },
  { value: "avif", label: "AVIF", hint: "次世代压缩" },
  { value: "bmp", label: "BMP", hint: "无损位图", lossless: true },
  { value: "ico", label: "ICO", hint: "多尺寸图标", lossless: true },
];

const PRESET_SIZES = [
  { label: "原始尺寸", width: 0, height: 0 },
  { label: "1920×1080", width: 1920, height: 1080 },
  { label: "1280×720", width: 1280, height: 720 },
  { label: "800×600", width: 800, height: 600 },
  { label: "640×480", width: 640, height: 480 },
];

const DEFAULT_FILTERS: Required<FilterOptions> = {
  brightness: 100,
  contrast: 100,
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,
};

function qualityDescription(value: number): string {
  const pct = Math.round(value * 100);
  if (pct >= 90) return "极高画质";
  if (pct >= 75) return "推荐均衡";
  if (pct >= 50) return "体积优先";
  return "极限压缩";
}

function readImageDimensions(url: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export interface ImageWorkbenchProps {
  active: boolean;
  incomingFiles?: { id: number; files: File[] } | null;
  onRouteToVideo: (file: File) => void;
  onCountChange: (count: number) => void;
}

export function ImageWorkbench({
  active,
  incomingFiles,
  onRouteToVideo,
  onCountChange,
}: ImageWorkbenchProps) {
  const [items, setItems] = useState<StagedImage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [format, setFormat] = useState<ImageFormat>("webp");
  const [icoPreset, setIcoPreset] = useState<IcoSizePreset>("favicon");
  const [quality, setQuality] = useState(0.85);
  const [resizeOptions, setResizeOptions] = useState<ResizeOptions>({
    maintainAspectRatio: true,
  });
  const [filterOptions, setFilterOptions] = useState<Required<FilterOptions>>(DEFAULT_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [results, setResults] = useState<ConversionResult[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [compareItem, setCompareItem] = useState<ConversionResult | null>(null);
  const [compareSplit, setCompareSplit] = useState(50);
  const [formatSupport, setFormatSupport] = useState<Record<ImageFormat, boolean>>({
    webp: true,
    png: true,
    jpeg: true,
    avif: false,
    bmp: false,
    ico: true,
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<StagedImage[]>([]);
  const resultsRef = useRef<ConversionResult[]>([]);
  const taskRef = useRef(0);
  const lockedRef = useRef(false);
  const handledIncomingRef = useRef(0);
  const seqRef = useRef(0);

  useEffect(() => {
    itemsRef.current = items;
    onCountChange(items.length);
  }, [items, onCountChange]);

  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const [avifSupport, bmpSupport] = await Promise.all([
        checkFormatSupport("avif"),
        checkFormatSupport("bmp"),
      ]);
      if (mounted) {
        setFormatSupport((prev) => ({ ...prev, avif: avifSupport, bmp: bmpSupport }));
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(
    () => () => {
      taskRef.current += 1;
      itemsRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      resultsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    },
    []
  );

  useEffect(() => {
    if (!compareItem) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setCompareItem(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [compareItem]);

  const clearResults = useCallback(() => {
    setResults((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.url));
      return [];
    });
    setCompareItem(null);
  }, []);

  const addFiles = useCallback(
    (fileList: File[] | FileList | null, append = false) => {
      if (lockedRef.current || !fileList?.length) return;
      const incoming = Array.from(fileList);
      const { images, videos } = classifyMediaFiles(incoming);

      if (images.length === 0 && videos.length > 0) {
        onRouteToVideo(videos[0]);
        return;
      }

      setError("");
      clearResults();

      const base = append ? itemsRef.current : [];
      const remainingSlots = Math.max(0, MAX_FILES - base.length);
      const warnings: string[] = [];
      const valid: File[] = [];

      for (const file of images) {
        if (valid.length >= remainingSlots) {
          warnings.push(`最多同时转换 ${MAX_FILES} 张图片，超出部分已忽略。`);
          break;
        }
        if (!file.size || file.size > MAX_SIZE) {
          warnings.push(`文件 ${file.name} 为空或超过 30 MB 限制。`);
          continue;
        }
        valid.push(file);
      }

      const rejected = incoming.length - images.length;
      if (rejected > 0 && valid.length > 0) {
        warnings.push(`已跳过 ${rejected} 个非图片文件。`);
      }

      if (valid.length === 0) {
        setError(
          warnings.length
            ? warnings.join("\n")
            : "请选择有效的图片文件（PNG、JPEG、WebP 或 GIF），或直接拖入视频切换模式。"
        );
        return;
      }

      if (warnings.length) setError(warnings.join("\n"));

      if (!append) {
        itemsRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      }

      const created: StagedImage[] = valid.map((file) => ({
        id: `img-${++seqRef.current}`,
        file,
        previewUrl: URL.createObjectURL(file),
      }));

      const nextItems = append ? [...base, ...created] : created;
      setItems(nextItems);
      setSelectedId((prev) =>
        append && prev && nextItems.some((item) => item.id === prev) ? prev : created[0].id
      );

      for (const entry of created) {
        void readImageDimensions(entry.previewUrl).then((dims) => {
          if (!dims) return;
          setItems((current) =>
            current.map((item) =>
              item.id === entry.id ? { ...item, width: dims.width, height: dims.height } : item
            )
          );
        });
      }
    },
    [clearResults, onRouteToVideo]
  );

  useEffect(() => {
    if (!incomingFiles || incomingFiles.id === handledIncomingRef.current) return;
    handledIncomingRef.current = incomingFiles.id;
    addFiles(incomingFiles.files, false);
  }, [addFiles, incomingFiles]);

  useEffect(() => {
    if (!active) return;
    const onPaste = (event: ClipboardEvent) => {
      if (lockedRef.current) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const pasted = Array.from(event.clipboardData?.files ?? []);
      if (!pasted.length) return;
      const { images } = classifyMediaFiles(pasted);
      if (images.length) {
        event.preventDefault();
        addFiles(images, itemsRef.current.length > 0);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [active, addFiles]);

  const removeItem = (id: string) => {
    if (lockedRef.current) return;
    const target = items.find((item) => item.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    const next = items.filter((item) => item.id !== id);
    setItems(next);
    if (selectedId === id) setSelectedId(next[0]?.id ?? null);
    clearResults();
  };

  const clearAll = () => {
    if (lockedRef.current) return;
    items.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setItems([]);
    setSelectedId(null);
    setError("");
    clearResults();
  };

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) ?? items[0] ?? null,
    [items, selectedId]
  );

  const selectedResult = useMemo(
    () => (selectedItem ? results.find((r) => r.sourceId === selectedItem.id) : undefined),
    [results, selectedItem]
  );

  const activeFormatMeta =
    FORMAT_OPTIONS.find((item) => item.value === format) ?? FORMAT_OPTIONS[0];
  const isLossless = Boolean(activeFormatMeta.lossless);
  const hasFilters =
    filterOptions.brightness !== 100 ||
    filterOptions.contrast !== 100 ||
    filterOptions.rotation !== 0 ||
    filterOptions.flipHorizontal ||
    filterOptions.flipVertical;

  const activePresetLabel = useMemo(() => {
    if (!resizeOptions.width && !resizeOptions.height) return "原始尺寸";
    const found = PRESET_SIZES.find(
      (preset) => preset.width === resizeOptions.width && preset.height === resizeOptions.height
    );
    return found?.label ?? "";
  }, [resizeOptions.height, resizeOptions.width]);

  const previewTransformStyle = useMemo(() => {
    const transforms: string[] = [];
    if (filterOptions.rotation) transforms.push(`rotate(${filterOptions.rotation}deg)`);
    if (filterOptions.flipHorizontal) transforms.push("scaleX(-1)");
    if (filterOptions.flipVertical) transforms.push("scaleY(-1)");
    return {
      transform: transforms.length ? transforms.join(" ") : undefined,
      filter:
        filterOptions.brightness !== 100 || filterOptions.contrast !== 100
          ? `brightness(${filterOptions.brightness}%) contrast(${filterOptions.contrast}%)`
          : undefined,
    };
  }, [filterOptions]);

  const convertSingle = async (item: StagedImage): Promise<ConversionResult | null> => {
    return new Promise((resolve) => {
      const image = new Image();
      const url = URL.createObjectURL(item.file);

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

          if (format === "ico") {
            try {
              const icoSizes = getRecommendedIcoSizes(icoPreset);
              const icoBlob = await convertToIco(image, icoSizes);
              const maxSide = icoSizes[icoSizes.length - 1]?.width ?? 48;
              URL.revokeObjectURL(url);
              resolve({
                sourceId: item.id,
                sourcePreviewUrl: item.previewUrl,
                url: URL.createObjectURL(icoBlob),
                name: `${item.file.name.replace(/\.[^.]+$/, "")}-converted.ico`,
                size: icoBlob.size,
                width: maxSide,
                height: maxSide,
                originalSize: item.file.size,
              });
            } catch {
              URL.revokeObjectURL(url);
              resolve(null);
            }
            return;
          }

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

          const { rotation } = filterOptions;
          const rotated = rotation === 90 || rotation === 270;
          const outWidth = rotated ? targetDimensions.height : targetDimensions.width;
          const outHeight = rotated ? targetDimensions.width : targetDimensions.height;
          canvas.width = outWidth;
          canvas.height = outHeight;

          ctx.save();
          ctx.translate(outWidth / 2, outHeight / 2);
          if (rotation) ctx.rotate((rotation * Math.PI) / 180);
          ctx.scale(filterOptions.flipHorizontal ? -1 : 1, filterOptions.flipVertical ? -1 : 1);
          if (filterOptions.brightness !== 100 || filterOptions.contrast !== 100) {
            ctx.filter = `brightness(${filterOptions.brightness}%) contrast(${filterOptions.contrast}%)`;
          }
          if (format === "jpeg") {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(-outWidth / 2, -outHeight / 2, outWidth, outHeight);
          }
          ctx.drawImage(
            image,
            -targetDimensions.width / 2,
            -targetDimensions.height / 2,
            targetDimensions.width,
            targetDimensions.height
          );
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
                sourceId: item.id,
                sourcePreviewUrl: item.previewUrl,
                url: URL.createObjectURL(blob),
                name: `${item.file.name.replace(/\.[^.]+$/, "")}-converted.${format === "jpeg" ? "jpg" : format}`,
                size: blob.size,
                width: outWidth,
                height: outHeight,
                originalSize: item.file.size,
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
  };

  const convert = async () => {
    if (!items.length || lockedRef.current) return;
    lockedRef.current = true;
    setBusy(true);
    setError("");
    clearResults();
    setProgress({ current: 0, total: items.length });

    const id = ++taskRef.current;
    const produced: ConversionResult[] = [];
    const failedNames: string[] = [];

    for (let i = 0; i < items.length; i++) {
      if (id !== taskRef.current) break;
      setProgress({ current: i + 1, total: items.length });
      const result = await convertSingle(items[i]);
      if (id !== taskRef.current) {
        if (result) URL.revokeObjectURL(result.url);
        break;
      }
      if (result) produced.push(result);
      else failedNames.push(items[i].file.name);
    }

    if (id === taskRef.current) {
      setResults(produced);
      if (failedNames.length) {
        setError(`以下文件转换失败：${failedNames.join("、")}`);
      }
      lockedRef.current = false;
      setBusy(false);
    } else {
      produced.forEach((item) => URL.revokeObjectURL(item.url));
    }
  };

  const downloadAll = async () => {
    if (!results.length) return;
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
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `converted-images-${Date.now()}.zip`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError("批量打包失败，请尝试逐张下载。");
    } finally {
      setBusy(false);
    }
  };

  const totalStats = useMemo(() => {
    if (!results.length) return null;
    const before = results.reduce((sum, item) => sum + item.originalSize, 0);
    const after = results.reduce((sum, item) => sum + item.size, 0);
    return {
      before,
      after,
      ratio: calculateCompressionRatio(before, after),
      smaller: after < before,
    };
  }, [results]);

  return (
    <div className="mc-pane-enter space-y-6">
      <input
        ref={inputRef}
        hidden
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif"
        disabled={busy}
        onChange={(event) => {
          addFiles(event.target.files, items.length > 0);
          event.target.value = "";
        }}
      />

      <div className="grid min-w-0 gap-6 min-[1024px]:grid-cols-[minmax(0,1.35fr)_minmax(300px,1fr)] min-[1024px]:items-start">
        {/* 左侧：媒体舞台与队列 */}
        <section className="min-w-0 space-y-4" aria-label="源图片舞台">
          {items.length === 0 ? (
            <button
              type="button"
              disabled={busy}
              data-dragging={dragging}
              onClick={() => inputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                if (!busy) setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                addFiles(event.dataTransfer.files, false);
              }}
              className="mc-dropzone flex min-h-[280px] w-full flex-col items-center justify-center gap-4 p-6 text-center disabled:cursor-not-allowed disabled:opacity-50 md:min-h-[340px]"
            >
              <span className="mc-dropzone-icon flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--card-bg)] text-[var(--primary)] shadow-sm">
                <Upload size={28} strokeWidth={1.75} />
              </span>
              <div className="space-y-1.5">
                <strong className="block text-base font-bold text-[var(--deep-text)] dark:text-white/90">
                  {dragging ? "松开即可导入文件" : "点击选择、拖入图片或直接 Ctrl+V 粘贴"}
                </strong>
                <p className="text-xs text-[var(--content-meta)]">
                  单文件 ≤ 30 MB · 最多 {MAX_FILES} 张批量转换 · 拖入视频将自动切换至视频模式
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {["PNG", "JPEG", "WebP", "GIF"].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[var(--line-divider)] bg-[var(--card-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--content-meta)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </button>
          ) : (
            <div
              data-dragging={dragging}
              onDragOver={(event) => {
                event.preventDefault();
                if (!busy) setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                addFiles(event.dataTransfer.files, true);
              }}
              className="mc-panel overflow-hidden"
            >
              {/* 实时画布预览区 */}
              <div
                className={`relative flex aspect-[16/10] max-h-[360px] w-full items-center justify-center overflow-hidden p-4 transition-colors ${format === "jpeg" ? "bg-white" : "mc-checkerboard"}`}
              >
                {selectedItem && (
                  <img
                    src={selectedItem.previewUrl}
                    alt={selectedItem.file.name}
                    style={previewTransformStyle}
                    className="max-h-full max-w-full rounded-md object-contain shadow-sm transition-[transform,filter] duration-200"
                  />
                )}
                {dragging && (
                  <div className="absolute inset-0 z-20 flex items-center justify-center bg-[var(--primary)]/15 backdrop-blur-xs">
                    <span className="rounded-xl bg-[var(--card-bg)] px-4 py-2 text-sm font-semibold text-[var(--primary)] shadow-lg">
                      松开以追加图片到队列
                    </span>
                  </div>
                )}
                {/* 顶部悬浮信息条 */}
                {selectedItem && (
                  <div className="pointer-events-none absolute top-3 right-3 left-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex max-w-[75%] items-center gap-1.5 rounded-lg bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                      <ImageIcon size={13} className="shrink-0" />
                      <span className="truncate">{selectedItem.file.name}</span>
                    </span>
                    <span className="rounded-lg bg-black/60 px-2.5 py-1 text-xs text-white/90 backdrop-blur-sm">
                      {selectedItem.width && selectedItem.height
                        ? `${selectedItem.width}×${selectedItem.height} · `
                        : ""}
                      {formatFileSize(selectedItem.file.size)}
                    </span>
                  </div>
                )}
                {/* 已转换快捷对比按钮 */}
                {selectedResult && format !== "ico" && (
                  <button
                    type="button"
                    onClick={() => {
                      setCompareSplit(50);
                      setCompareItem(selectedResult);
                    }}
                    className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3 py-1.5 text-xs font-semibold text-white shadow-md transition-transform hover:scale-105"
                  >
                    <ZoomIn size={14} />
                    前后对比
                  </button>
                )}
              </div>

              {/* 队列操作栏 + 缩略图胶片带 */}
              <div className="border-t border-[var(--line-divider)] bg-[var(--card-bg)] p-3.5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--content-meta)]">
                    已选队列 ({items.length}/{MAX_FILES})
                    {hasFilters && (
                      <span className="ml-2 rounded bg-[var(--btn-regular-bg)] px-1.5 py-0.5 text-[11px] text-[var(--primary)]">
                        实时滤镜预览中
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy || items.length >= MAX_FILES}
                      onClick={() => inputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--btn-regular-bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--primary)] transition-colors hover:bg-[var(--btn-regular-bg-hover)] disabled:opacity-50"
                    >
                      <Plus size={14} />
                      添加图片
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={clearAll}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--content-meta)] transition-colors hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                      清空
                    </button>
                  </div>
                </div>

                <div className="hide-scrollbar flex gap-2.5 overflow-x-auto pb-1">
                  {items.map((item) => {
                    const isSelected = selectedItem?.id === item.id;
                    const done = results.find((r) => r.sourceId === item.id);
                    return (
                      <div
                        key={item.id}
                        className={`group relative w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                          isSelected
                            ? "border-[var(--primary)] shadow-sm"
                            : "border-transparent bg-[var(--btn-regular-bg)] hover:border-[var(--line-divider)]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedId(item.id)}
                          className="block w-full text-left"
                        >
                          <div className="mc-checkerboard relative h-16 w-full overflow-hidden">
                            <img
                              src={item.previewUrl}
                              alt={item.file.name}
                              className="h-full w-full object-cover"
                            />
                            {done && (
                              <span className="absolute right-1 bottom-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
                                <Check size={12} strokeWidth={3} />
                              </span>
                            )}
                          </div>
                          <div className="bg-[var(--card-bg)] px-1.5 py-1">
                            <p className="truncate text-[11px] font-medium">{item.file.name}</p>
                            <p className="text-[10px] text-[var(--content-meta)]">
                              {formatFileSize(item.file.size)}
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          aria-label={`移除 ${item.file.name}`}
                          onClick={() => removeItem(item.id)}
                          className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-90 transition-opacity hover:bg-red-500 md:opacity-0 md:group-hover:opacity-100"
                        >
                          <X size={11} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 右侧：参数控制台 */}
        <aside className="mc-panel min-w-0 space-y-5 p-4 sm:p-5" aria-label="图片输出设置">
          <fieldset disabled={busy} className="space-y-5 disabled:opacity-60">
            {/* 格式卡片网格 */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">输出格式</span>
                <span className="text-xs text-[var(--content-meta)]">{activeFormatMeta.hint}</span>
              </div>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="输出格式">
                {FORMAT_OPTIONS.map((option) => {
                  const supported = formatSupport[option.value];
                  const isActive = format === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      disabled={!supported}
                      data-active={isActive}
                      onClick={() => {
                        setFormat(option.value);
                        clearResults();
                      }}
                      className="mc-tile flex flex-col items-start px-3 py-2.5 text-left disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span className="flex w-full items-center justify-between text-sm font-bold">
                        {option.label}
                        {isActive && <Check size={14} className="text-[var(--primary)]" />}
                      </span>
                      <span className="mt-0.5 text-[11px] text-[var(--content-meta)]">
                        {supported ? option.hint : "浏览器不支持"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ICO 尺寸集选择 */}
            <div className="mc-collapse" data-open={format === "ico"}>
              <div>
                <div className="space-y-2 pt-1">
                  <span className="text-xs font-semibold text-[var(--content-meta)]">
                    ICO 多尺寸包
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ["favicon", "Favicon", "16 / 32 / 48 px"],
                        ["app-icon", "完整应用图标", "16 ~ 256 px"],
                      ] as const
                    ).map(([preset, title, desc]) => (
                      <button
                        key={preset}
                        type="button"
                        data-active={icoPreset === preset}
                        onClick={() => {
                          setIcoPreset(preset);
                          clearResults();
                        }}
                        className="mc-tile px-3 py-2 text-left"
                      >
                        <div className="text-xs font-bold">{title}</div>
                        <div className="text-[11px] text-[var(--content-meta)]">{desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 质量滑块（有损格式平滑展开） */}
            <div className="mc-collapse" data-open={!isLossless}>
              <div>
                <label className="block space-y-2 pt-0.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">压缩质量</span>
                    <span className="rounded-md bg-[var(--card-bg)] px-2 py-0.5 text-xs font-semibold text-[var(--primary)]">
                      {Math.round(quality * 100)}% · {qualityDescription(quality)}
                    </span>
                  </div>
                  <input
                    className="w-full cursor-pointer accent-[var(--primary)]"
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={quality}
                    onChange={(event) => {
                      setQuality(Number(event.target.value));
                      clearResults();
                    }}
                  />
                </label>
              </div>
            </div>
            {isLossless && (
              <p className="rounded-lg bg-[var(--card-bg)] px-3 py-2 text-xs text-[var(--content-meta)]">
                {activeFormatMeta.label} 为无损/图标格式，自动按最高清晰度导出。
              </p>
            )}

            {/* 尺寸调整 */}
            {format !== "ico" && (
              <div className="space-y-2.5">
                <span className="block text-sm font-semibold">尺寸调整</span>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_SIZES.map((preset) => {
                    const selected = activePresetLabel === preset.label;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setResizeOptions(
                            preset.width === 0
                              ? { maintainAspectRatio: resizeOptions.maintainAspectRatio }
                              : {
                                  width: preset.width,
                                  height: preset.height,
                                  maintainAspectRatio: true,
                                }
                          );
                          clearResults();
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                          selected
                            ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                            : "border-[var(--line-divider)] bg-[var(--card-bg)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-end gap-2">
                  <label className="min-w-0 flex-1 space-y-1 text-xs text-[var(--content-meta)]">
                    宽度 (px)
                    <input
                      type="number"
                      min="1"
                      max="16384"
                      placeholder="原始"
                      className="h-10 w-full rounded-lg border border-[var(--line-divider)] bg-[var(--card-bg)] px-3 text-sm text-[var(--deep-text)] dark:text-white/90"
                      value={resizeOptions.width || ""}
                      onChange={(event) => {
                        setResizeOptions((prev) => ({
                          ...prev,
                          width: event.target.value ? Number(event.target.value) : undefined,
                        }));
                        clearResults();
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    aria-pressed={resizeOptions.maintainAspectRatio}
                    title={resizeOptions.maintainAspectRatio ? "已锁定宽高比" : "自由拉伸比例"}
                    onClick={() => {
                      setResizeOptions((prev) => ({
                        ...prev,
                        maintainAspectRatio: !prev.maintainAspectRatio,
                      }));
                      clearResults();
                    }}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      resizeOptions.maintainAspectRatio
                        ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
                        : "border-[var(--line-divider)] bg-[var(--card-bg)] text-[var(--content-meta)]"
                    }`}
                  >
                    {resizeOptions.maintainAspectRatio ? (
                      <Link2 size={16} />
                    ) : (
                      <Unlink2 size={16} />
                    )}
                  </button>
                  <label className="min-w-0 flex-1 space-y-1 text-xs text-[var(--content-meta)]">
                    高度 (px)
                    <input
                      type="number"
                      min="1"
                      max="16384"
                      placeholder="原始"
                      className="h-10 w-full rounded-lg border border-[var(--line-divider)] bg-[var(--card-bg)] px-3 text-sm text-[var(--deep-text)] dark:text-white/90"
                      value={resizeOptions.height || ""}
                      onChange={(event) => {
                        setResizeOptions((prev) => ({
                          ...prev,
                          height: event.target.value ? Number(event.target.value) : undefined,
                        }));
                        clearResults();
                      }}
                    />
                  </label>
                </div>
              </div>
            )}

            {/* 高级画面调整（平滑手风琴） */}
            {format !== "ico" && (
              <div className="border-t border-[var(--line-divider)] pt-3">
                <button
                  type="button"
                  aria-expanded={showAdvanced}
                  onClick={() => setShowAdvanced((value) => !value)}
                  className="flex w-full items-center justify-between text-sm font-semibold text-[var(--primary)]"
                >
                  <span className="inline-flex items-center gap-2">
                    <SlidersHorizontal size={15} />
                    旋转、翻转与滤镜
                    {hasFilters && (
                      <span className="h-2 w-2 rounded-full bg-[var(--primary)]" aria-hidden />
                    )}
                  </span>
                  <span className="text-xs font-medium text-[var(--content-meta)]">
                    {showAdvanced ? "收起" : "展开"}
                  </span>
                </button>
                <div className="mc-collapse" data-open={showAdvanced}>
                  <div className="space-y-4 pt-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setFilterOptions((prev) => ({
                            ...prev,
                            rotation: ((prev.rotation + 270) % 360) as 0 | 90 | 180 | 270,
                          }));
                          clearResults();
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--line-divider)] bg-[var(--card-bg)] px-2.5 py-1.5 text-xs font-medium hover:border-[var(--primary)]"
                      >
                        <RotateCcw size={13} />
                        左转
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFilterOptions((prev) => ({
                            ...prev,
                            rotation: ((prev.rotation + 90) % 360) as 0 | 90 | 180 | 270,
                          }));
                          clearResults();
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--line-divider)] bg-[var(--card-bg)] px-2.5 py-1.5 text-xs font-medium hover:border-[var(--primary)]"
                      >
                        <RotateCw size={13} />
                        右转 {filterOptions.rotation ? `(${filterOptions.rotation}°)` : ""}
                      </button>
                      <button
                        type="button"
                        aria-pressed={filterOptions.flipHorizontal}
                        onClick={() => {
                          setFilterOptions((prev) => ({
                            ...prev,
                            flipHorizontal: !prev.flipHorizontal,
                          }));
                          clearResults();
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                          filterOptions.flipHorizontal
                            ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
                            : "border-[var(--line-divider)] bg-[var(--card-bg)] hover:border-[var(--primary)]"
                        }`}
                      >
                        <FlipHorizontal size={13} />
                        水平
                      </button>
                      <button
                        type="button"
                        aria-pressed={filterOptions.flipVertical}
                        onClick={() => {
                          setFilterOptions((prev) => ({
                            ...prev,
                            flipVertical: !prev.flipVertical,
                          }));
                          clearResults();
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                          filterOptions.flipVertical
                            ? "border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]"
                            : "border-[var(--line-divider)] bg-[var(--card-bg)] hover:border-[var(--primary)]"
                        }`}
                      >
                        <FlipVertical size={13} />
                        垂直
                      </button>
                      {hasFilters && (
                        <button
                          type="button"
                          onClick={() => {
                            setFilterOptions(DEFAULT_FILTERS);
                            clearResults();
                          }}
                          className="ml-auto text-xs font-medium text-[var(--content-meta)] hover:text-[var(--primary)]"
                        >
                          重置
                        </button>
                      )}
                    </div>

                    <label className="block space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span>亮度</span>
                        <span className="font-semibold text-[var(--primary)]">
                          {filterOptions.brightness}%
                        </span>
                      </div>
                      <input
                        className="w-full cursor-pointer accent-[var(--primary)]"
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
                          clearResults();
                        }}
                      />
                    </label>

                    <label className="block space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span>对比度</span>
                        <span className="font-semibold text-[var(--primary)]">
                          {filterOptions.contrast}%
                        </span>
                      </div>
                      <input
                        className="w-full cursor-pointer accent-[var(--primary)]"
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
                          clearResults();
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}
          </fieldset>

          {/* 主行动区 */}
          <div className="space-y-2.5 border-t border-[var(--line-divider)] pt-4">
            <button
              type="button"
              disabled={items.length === 0 || busy}
              onClick={convert}
              className="mc-cta-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busy ? (
                <LoaderCircle size={18} className="animate-spin motion-reduce:animate-none" />
              ) : (
                <Sparkles size={17} />
              )}
              {busy
                ? `正在转换 (${progress.current}/${progress.total})...`
                : items.length > 1
                  ? `批量转换为 ${activeFormatMeta.label} (${items.length} 张)`
                  : `转换为 ${activeFormatMeta.label}`}
            </button>

            {results.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={downloadAll}
                className="mc-cta-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[var(--primary)] bg-[var(--card-bg)] px-4 py-2 text-sm font-bold text-[var(--primary)] disabled:opacity-50"
              >
                {results.length > 1 ? (
                  <>
                    <FileArchive size={17} />
                    打包下载 ZIP ({results.length} 张)
                  </>
                ) : (
                  <>
                    <Download size={17} />
                    下载转换后图片
                  </>
                )}
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* 错误提示 */}
      <div aria-live="polite" aria-atomic="true">
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-400/60 bg-red-500/10 p-3.5 text-xs whitespace-pre-wrap text-red-700 dark:text-red-300"
          >
            {error}
          </p>
        )}
      </div>

      {/* 转换结果画廊 */}
      {results.length > 0 && (
        <section
          aria-label="图片转换结果"
          className="space-y-4 border-t border-[var(--line-divider)] pt-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--primary)]">
              <Check size={18} />
              转换完成 ({results.length} 张)
            </h2>
            {totalStats && (
              <div className="inline-flex flex-wrap items-center gap-2 rounded-xl bg-[var(--btn-regular-bg)] px-3 py-1.5 text-xs">
                <span className="text-[var(--content-meta)]">
                  {formatFileSize(totalStats.before)} → {formatFileSize(totalStats.after)}
                </span>
                <span
                  className={`font-bold ${
                    totalStats.smaller
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {totalStats.ratio}
                </span>
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((result, index) => {
              const smaller = result.size < result.originalSize;
              return (
                <article
                  key={result.url}
                  style={{ animationDelay: `${index * 45}ms` }}
                  className="mc-card-stagger overflow-hidden rounded-xl border border-[var(--line-divider)] bg-[var(--card-bg)]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCompareSplit(50);
                      setCompareItem(result);
                    }}
                    className="mc-checkerboard group relative block aspect-video w-full overflow-hidden"
                  >
                    <img
                      src={result.url}
                      alt={result.name}
                      className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                      <ZoomIn size={18} className="mr-1.5" />
                      {format === "ico" ? "放大查看" : "拖拽前后对比"}
                    </span>
                  </button>
                  <div className="space-y-2.5 p-3.5">
                    <div className="space-y-1 text-xs">
                      <p className="truncate font-bold" title={result.name}>
                        {result.name}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[var(--content-meta)]">
                        <span>
                          {result.width} × {result.height}
                        </span>
                        <span>
                          {formatFileSize(result.size)}
                          <span
                            className={`ml-1.5 font-semibold ${
                              smaller
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-amber-600 dark:text-amber-400"
                            }`}
                          >
                            {calculateCompressionRatio(result.originalSize, result.size)}
                          </span>
                        </span>
                      </div>
                    </div>
                    <a
                      href={result.url}
                      download={result.name}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--primary)] px-3 py-2 text-xs font-semibold text-[var(--primary)] transition-colors hover:bg-[var(--primary)] hover:text-white"
                    >
                      <Download size={14} />
                      下载图片
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* 前后对比模态框（挂载到 body，避免被祖先 container-type / transform 裁切） */}
      {compareItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="图片前后对比预览"
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
            onClick={() => setCompareItem(null)}
          >
            <div
              className="w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[var(--card-bg)] shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 border-b border-[var(--line-divider)] px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{compareItem.name}</p>
                  <p className="text-xs text-[var(--content-meta)]">
                    原图 {formatFileSize(compareItem.originalSize)} → 输出{" "}
                    {formatFileSize(compareItem.size)}（
                    {calculateCompressionRatio(compareItem.originalSize, compareItem.size)}）
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCompareItem(null)}
                  className="btn-plain h-9 w-9 shrink-0 rounded-lg"
                  aria-label="关闭预览"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="mc-checkerboard relative aspect-[16/10] max-h-[68vh] w-full overflow-hidden select-none">
                <img
                  src={compareItem.url}
                  alt="转换后"
                  className="absolute inset-0 h-full w-full object-contain p-3"
                />
                {format !== "ico" && compareItem.sourcePreviewUrl && (
                  <>
                    <img
                      src={compareItem.sourcePreviewUrl}
                      alt="原图"
                      style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                      className="absolute inset-0 h-full w-full object-contain p-3"
                    />
                    <div
                      style={{ left: `${compareSplit}%` }}
                      className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[var(--primary)] shadow-[0_0_0_1px_white]"
                    >
                      <span className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--primary)] text-xs font-bold text-white shadow-lg">
                        ⇆
                      </span>
                    </div>
                    <span className="pointer-events-none absolute top-3 left-3 rounded-md bg-black/65 px-2 py-1 text-xs font-medium text-white">
                      原图
                    </span>
                    <span className="pointer-events-none absolute top-3 right-3 rounded-md bg-[var(--primary)] px-2 py-1 text-xs font-medium text-white">
                      转换后
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={compareSplit}
                      aria-label="拖动对比原图与转换结果"
                      onChange={(event) => setCompareSplit(Number(event.target.value))}
                      className="mc-compare-range absolute inset-0 h-full w-full opacity-0"
                    />
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      <p className="text-xs leading-relaxed text-[var(--content-meta)]">
        PNG 与 BMP 无损输出；JPEG 会将透明区域填充为白色；ICO 导出多尺寸图标包；动态图仅导出首帧，
        且不保留原始 EXIF 元数据。多张转换支持一键打包为 ZIP 下载。
      </p>
    </div>
  );
}
