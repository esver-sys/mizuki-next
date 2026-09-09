"use client";

import { useEffect, useRef, useState } from "react";
import { Download, ImageIcon, LoaderCircle, ShieldCheck, Upload } from "lucide-react";

type Format = "webp" | "png" | "jpeg";
const MAX_SIZE = 30 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;
const buttonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--card-bg)] disabled:cursor-not-allowed disabled:opacity-50";

export function ImageConverter() {
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<Format>("webp");
  const [quality, setQuality] = useState(0.85);
  const [result, setResult] = useState<{
    url: string;
    name: string;
    size: number;
    width: number;
    height: number;
  } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const active = useRef<{ image: HTMLImageElement; url: string } | null>(null);
  const task = useRef(0);
  const locked = useRef(false);

  useEffect(
    () => () => {
      task.current += 1;
      if (active.current) {
        active.current.image.onload = null;
        active.current.image.onerror = null;
        active.current.image.src = "";
        URL.revokeObjectURL(active.current.url);
        active.current = null;
      }
    },
    []
  );
  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result]
  );

  function pick(files: FileList | null) {
    if (locked.current || !files?.length) return;
    setError("");
    if (files.length !== 1) return setError("请每次选择一张图片。");
    const next = files[0];
    if (
      !/^image\/(png|jpeg|webp|gif)$/.test(next.type) &&
      !(next.type === "" && /\.(png|jpe?g|webp|gif)$/i.test(next.name))
    )
      return setError("请选择 PNG、JPEG、WebP 或 GIF 图片。");
    if (!next.size || next.size > MAX_SIZE) return setError("请选择非空且不超过 30 MB 的图片。");
    setFile(next);
    setResult(null);
  }

  function convert() {
    if (!file || locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    setResult(null);
    const id = ++task.current;
    const finish = (message?: string) => {
      if (id !== task.current) return;
      if (active.current) {
        active.current.image.onload = null;
        active.current.image.onerror = null;
        URL.revokeObjectURL(active.current.url);
        active.current = null;
      }
      locked.current = false;
      setBusy(false);
      if (message) setError(message);
    };
    try {
      const image = new Image();
      const url = URL.createObjectURL(file);
      active.current = { image, url };
      image.onerror = () => finish("图片解码失败，文件可能损坏或当前浏览器不支持此图片。");
      image.onload = () => {
        if (id !== task.current) return;
        try {
          const { naturalWidth: width, naturalHeight: height } = image;
          if (!width || !height || width * height > MAX_PIXELS || width > 16384 || height > 16384) {
            finish("图片尺寸过大或无效：最多 4000 万像素，单边不超过 16384 像素。");
            return;
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const context = canvas.getContext("2d");
          if (!context) throw new Error("无法创建图片画布，请尝试其他浏览器。");
          if (format === "jpeg") {
            context.fillStyle = "#ffffff";
            context.fillRect(0, 0, width, height);
          }
          context.drawImage(image, 0, 0);
          canvas.toBlob(
            (blob) => {
              canvas.width = canvas.height = 0;
              if (id !== task.current) return;
              if (!blob || blob.type !== `image/${format}`) {
                finish("浏览器无法编码所选格式，请尝试 PNG 或其他浏览器。");
                return;
              }
              try {
                setResult({
                  url: URL.createObjectURL(blob),
                  name: `${file.name.replace(/\.[^.]+$/, "")}-converted.${format === "jpeg" ? "jpg" : format}`,
                  size: blob.size,
                  width,
                  height,
                });
                finish();
              } catch {
                finish("无法生成下载文件，请重试。");
              }
            },
            `image/${format}`,
            quality
          );
        } catch (cause) {
          finish(cause instanceof Error ? cause.message : "图片转换失败，请尝试较小的图片。");
        }
      };
      image.src = url;
    } catch {
      finish("无法读取图片，请重新选择文件。");
    }
  }

  return (
    <div className="min-w-0 space-y-6 [color-scheme:light] dark:[color-scheme:dark] [&_:is(button,a,select,input):focus-visible]:outline [&_:is(button,a,select,input):focus-visible]:outline-2 [&_:is(button,a,select,input):focus-visible]:outline-offset-4 [&_:is(button,a,select,input):focus-visible]:outline-[var(--primary)]">
      <p className="flex flex-wrap items-center gap-2 text-xs text-[var(--content-meta)]">
        <ShieldCheck size={16} className="text-[var(--primary)]" />
        本地处理 · 文件不上传 · 单文件 ≤ 30 MB
      </p>
      <div className="grid min-w-0 gap-6 md:grid-cols-[minmax(0,1.4fr)_minmax(200px,1fr)] md:gap-7">
        <section aria-label="源图片" className="min-w-0">
          <h2 className="mb-4 flex items-center gap-2 font-bold text-[var(--primary)]">
            <ImageIcon size={18} />
            源图片
          </h2>
          <input
            ref={input}
            hidden
            type="file"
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
            <strong className="max-w-full [overflow-wrap:anywhere]">
              {file?.name ?? "选择或拖入图片"}
            </strong>
            <span className="text-xs text-[var(--content-meta)]">
              {file
                ? `${(file.size / 1024 / 1024).toFixed(2)} MB · 点击重新选择`
                : "PNG · JPEG · WebP · GIF"}
            </span>
          </button>
        </section>
        <fieldset disabled={busy} className="flex min-w-0 flex-col gap-5 disabled:opacity-50">
          <legend className="pb-4 font-bold">输出设置</legend>
          <label className="flex flex-col gap-2 text-sm">
            输出格式
            <select
              className="h-[42px] rounded-lg border border-[var(--line-divider)] bg-[var(--card-bg)] px-3"
              value={format}
              onChange={(event) => {
                setFormat(event.target.value as Format);
                setResult(null);
              }}
            >
              <option value="webp">WebP</option>
              <option value="png">PNG</option>
              <option value="jpeg">JPEG</option>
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
              disabled={format === "png"}
              value={quality}
              onChange={(event) => {
                setQuality(Number(event.target.value));
                setResult(null);
              }}
            />
          </label>
          <p className="text-xs leading-6 text-[var(--content-meta)]">
            PNG 无损输出，不使用质量参数。JPEG
            将透明区域填充为白色。动画仅导出静态画面，不保留动画；不保留原始 EXIF
            等元数据。保持原始尺寸，输出不保证比原图更小。
          </p>
        </fieldset>
      </div>
      <div className="border-t border-[var(--line-divider)] pt-5">
        <button type="button" className={buttonClass} disabled={!file || busy} onClick={convert}>
          {busy && <LoaderCircle size={18} className="animate-spin motion-reduce:animate-none" />}
          {busy ? "正在转换…" : "开始转换"}
        </button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-400 bg-red-50 p-4 text-sm text-red-800 dark:bg-red-950 dark:text-red-200"
          >
            {error}
          </p>
        )}
        {result && (
          <section
            aria-label="转换结果"
            className="space-y-3 border-t border-[var(--line-divider)] pt-5"
          >
            <h2 className="font-bold text-[var(--primary)]">转换完成</h2>
            <p className="text-sm break-all">
              {result.name} · {result.width} × {result.height} ·{" "}
              {(result.size / 1024 / 1024).toFixed(2)} MB
            </p>
            <a className={buttonClass} href={result.url} download={result.name}>
              <Download size={18} />
              下载图片
            </a>
          </section>
        )}
      </div>
    </div>
  );
}
