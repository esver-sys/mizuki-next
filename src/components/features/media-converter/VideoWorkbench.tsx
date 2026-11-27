"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FFmpeg } from "@ffmpeg/ffmpeg";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Film,
  LoaderCircle,
  Play,
  Terminal,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { calculateCompressionRatio, formatFileSize } from "@/lib/image-utils";
import { classifyMediaFiles } from "./types";

type VideoFormat = "mp4" | "webm";
type QualityPreset = "high" | "balanced" | "compact";
type Phase = "idle" | "loading" | "converting" | "done";

const MAX_SIZE = 200 * 1024 * 1024;

const FORMAT_CARDS: { value: VideoFormat; label: string; codec: string; hint: string }[] = [
  { value: "mp4", label: "MP4", codec: "H.264 + AAC", hint: "全平台通用兼容" },
  { value: "webm", label: "WebM", codec: "VP8 + Opus", hint: "网页轻量流媒体" },
];

const QUALITY_CARDS: { value: QualityPreset; label: string; desc: string }[] = [
  { value: "high", label: "高画质", desc: "细节优先 · 体积偏大" },
  { value: "balanced", label: "均衡推荐", desc: "画质与体积平衡" },
  { value: "compact", label: "轻量体积", desc: "更小文件 · 便于分享" },
];

const RESOLUTION_OPTIONS = [
  { value: "original", label: "原始" },
  { value: "1080", label: "1080p" },
  { value: "720", label: "720p" },
  { value: "480", label: "480p" },
];

function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export interface VideoWorkbenchProps {
  incomingFile?: { id: number; file: File } | null;
  onRouteToImage: (files: File[]) => void;
  onCountChange: (count: number) => void;
}

export function VideoWorkbench({
  incomingFile,
  onRouteToImage,
  onCountChange,
}: VideoWorkbenchProps) {
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState("");
  const [meta, setMeta] = useState<{ width: number; height: number; duration: number } | null>(
    null
  );
  const [format, setFormat] = useState<VideoFormat>("mp4");
  const [quality, setQuality] = useState<QualityPreset>("balanced");
  const [resolution, setResolution] = useState("original");
  const [audio, setAudio] = useState(true);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [showLogs, setShowLogs] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [previewError, setPreviewError] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<{ url: string; name: string; size: number } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const engineRef = useRef<FFmpeg | null>(null);
  const taskRef = useRef(0);
  const handledIncomingRef = useRef(0);
  const busy = phase === "loading" || phase === "converting";

  useEffect(() => {
    onCountChange(file ? 1 : 0);
  }, [file, onCountChange]);

  useEffect(() => {
    if (!file) {
      setSource("");
      setMeta(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setSource(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(
    () => () => {
      if (result) URL.revokeObjectURL(result.url);
    },
    [result]
  );

  useEffect(
    () => () => {
      taskRef.current += 1;
      engineRef.current?.terminate();
    },
    []
  );

  const selectFile = useCallback(
    (files: File[] | FileList | null) => {
      if (busy || !files?.length) return;
      const list = Array.from(files);
      const { images, videos } = classifyMediaFiles(list);

      if (videos.length === 0 && images.length > 0) {
        onRouteToImage(images);
        return;
      }

      setError("");
      if (videos.length === 0) {
        setError("请选择视频文件（如 MP4、MOV、MKV、WebM、AVI），或直接拖入图片切换模式。");
        return;
      }
      if (list.length > 1) {
        setNotice("视频模式每次处理一个文件，已为你载入第一个视频。");
      } else {
        setNotice("");
      }

      const next = videos[0];
      if (!next.size || next.size > MAX_SIZE) {
        setError("文件不能为空，且不能超过 200 MB。");
        return;
      }

      setFile(next);
      setResult(null);
      setPhase("idle");
      setProgress(0);
      setLogs([]);
      setPreviewError(false);
    },
    [busy, onRouteToImage]
  );

  useEffect(() => {
    if (!incomingFile || incomingFile.id === handledIncomingRef.current) return;
    handledIncomingRef.current = incomingFile.id;
    selectFile([incomingFile.file]);
  }, [incomingFile, selectFile]);

  const cancel = () => {
    taskRef.current += 1;
    engineRef.current?.terminate();
    engineRef.current = null;
    setPhase("idle");
    setProgress(0);
    setNotice("已取消转换并释放引擎内存，可以随时重新开始。");
  };

  const clearVideo = () => {
    if (busy) return;
    setFile(null);
    setResult(null);
    setError("");
    setNotice("");
    setLogs([]);
    setPhase("idle");
    setProgress(0);
  };

  const convert = async () => {
    if (!file || engineRef.current || busy) return;
    const id = ++taskRef.current;
    let current: FFmpeg | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let loading = true;
    let lastLogs: string[] = [];

    setPhase("loading");
    setError("");
    setNotice("");
    setResult(null);
    setProgress(0);
    setLogs(["正在加载本地 FFmpeg WebAssembly 引擎..."]);

    try {
      const { FFmpeg } = await import("@ffmpeg/ffmpeg");
      if (id !== taskRef.current) return;
      current = new FFmpeg();
      engineRef.current = current;

      current.on("progress", ({ progress: value }) => {
        if (id === taskRef.current && Number.isFinite(value)) {
          setProgress(Math.max(0, Math.min(99, Math.round(value * 100))));
        }
      });
      current.on("log", ({ message }) => {
        lastLogs = [...lastLogs.slice(-11), message];
        if (id === taskRef.current) setLogs(lastLogs);
      });

      await Promise.race([
        current.load({
          classWorkerURL: new URL("/ffmpeg/worker.js", window.location.origin).href,
          coreURL: new URL("/ffmpeg/ffmpeg-core.js", window.location.origin).href,
          wasmURL: new URL("/ffmpeg/ffmpeg-core.wasm", window.location.origin).href,
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("引擎加载超时，请检查网络后重试。")), 60000);
        }),
      ]);
      clearTimeout(timer);
      if (id !== taskRef.current) return;

      loading = false;
      setPhase("converting");
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (id !== taskRef.current) return;
      await current.writeFile("input", bytes);

      const crf =
        format === "mp4"
          ? { high: "18", balanced: "23", compact: "28" }
          : { high: "4", balanced: "10", compact: "20" };
      const height = resolution === "original" ? "ih" : `min(ih,${resolution})`;
      const args = [
        "-i",
        "input",
        "-map",
        "0:v:0",
        "-map",
        "0:a:0?",
        "-sn",
        "-dn",
        "-vf",
        `scale=w=-2:h='trunc(${height}/2)*2'`,
        "-c:v",
        format === "mp4" ? "libx264" : "libvpx",
        "-crf",
        crf[quality],
        "-pix_fmt",
        "yuv420p",
      ];
      args.push(
        ...(format === "mp4"
          ? ["-preset", "fast", "-movflags", "+faststart"]
          : ["-b:v", "4M", "-deadline", "realtime", "-cpu-used", "5"])
      );
      args.push(
        ...(audio ? ["-c:a", format === "mp4" ? "aac" : "libopus", "-b:a", "128k"] : ["-an"])
      );
      args.push(`output.${format}`);

      const code = await current.exec(args, 30 * 60 * 1000);
      if (id !== taskRef.current) return;
      if (code !== 0) {
        throw new Error(
          `转换失败（退出码 ${code}）。文件可能损坏、编码不受支持，或已超过 30 分钟处理时限。\n${lastLogs.slice(-6).join("\n")}`
        );
      }

      const data = await current.readFile(`output.${format}`);
      if (id !== taskRef.current) return;
      if (typeof data === "string" || data.byteLength === 0) {
        throw new Error("转换没有生成有效的视频文件。");
      }

      const blob = new Blob([new Uint8Array(data)], { type: `video/${format}` });
      setResult({
        url: URL.createObjectURL(blob),
        name: `${file.name.replace(/\.[^.]+$/, "")}-converted.${format}`,
        size: blob.size,
      });
      setProgress(100);
      setPhase("done");
    } catch (cause) {
      if (id !== taskRef.current) return;
      const detail = cause instanceof Error ? cause.message : String(cause);
      setError(
        `${loading ? "转换引擎加载失败，请检查网络及浏览器的 WebAssembly 支持。" : "视频转换未完成，可尝试降低分辨率或更换文件。"}\n${detail}`
      );
      setPhase("idle");
    } finally {
      clearTimeout(timer);
      current?.terminate();
      if (engineRef.current === current) engineRef.current = null;
    }
  };

  const stepIndex = phase === "idle" ? 0 : phase === "loading" ? 1 : phase === "converting" ? 2 : 3;

  return (
    <div className="mc-pane-enter space-y-6">
      <input
        ref={inputRef}
        type="file"
        accept="video/*,.mkv,.avi,.mov,.mts,.m2ts,.flv"
        hidden
        disabled={busy}
        onChange={(event) => {
          selectFile(event.target.files);
          event.target.value = "";
        }}
      />

      <div className="grid min-w-0 gap-6 min-[1024px]:grid-cols-[minmax(0,1.35fr)_minmax(300px,1fr)] min-[1024px]:items-start">
        {/* 左侧：视频舞台 */}
        <section className="min-w-0 space-y-4" aria-label="源视频舞台">
          {!file ? (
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
                selectFile(event.dataTransfer.files);
              }}
              className="mc-dropzone flex min-h-[280px] w-full flex-col items-center justify-center gap-4 p-6 text-center disabled:cursor-not-allowed disabled:opacity-50 md:min-h-[340px]"
            >
              <span className="mc-dropzone-icon flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--card-bg)] text-[var(--primary)] shadow-sm">
                <Film size={28} strokeWidth={1.75} />
              </span>
              <div className="space-y-1.5">
                <strong className="block text-base font-bold text-[var(--deep-text)] dark:text-white/90">
                  {dragging ? "松开即可载入视频" : "点击选择或拖入视频文件"}
                </strong>
                <p className="text-xs text-[var(--content-meta)]">
                  单文件 ≤ 200 MB · 浏览器本地 FFmpeg 转换 · 拖入图片将自动切换至图片模式
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5">
                {["MP4", "MOV", "MKV", "WebM", "AVI"].map((tag) => (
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
                selectFile(event.dataTransfer.files);
              }}
              className="mc-panel overflow-hidden"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-[#121318]">
                {source && !previewError ? (
                  <video
                    key={source}
                    src={source}
                    controls
                    preload="metadata"
                    className="h-full w-full object-contain"
                    onLoadedMetadata={(event) => {
                      const video = event.currentTarget;
                      setMeta({
                        width: video.videoWidth,
                        height: video.videoHeight,
                        duration: video.duration,
                      });
                    }}
                    onError={() => setPreviewError(true)}
                  />
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-white/75">
                    <Film size={32} className="text-[var(--primary)]" />
                    <p className="text-sm font-semibold">浏览器无法直接预览此封装格式</p>
                    <p className="text-xs text-white/55">
                      仍可点击右侧开始转换，由 FFmpeg 本地解码
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line-divider)] bg-[var(--card-bg)] p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold" title={file.name}>
                    {file.name}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--content-meta)]">
                    <span>{formatFileSize(file.size)}</span>
                    {meta && meta.width > 0 && (
                      <span>
                        {meta.width} × {meta.height}
                      </span>
                    )}
                    {meta && meta.duration > 0 && <span>{formatDuration(meta.duration)}</span>}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => inputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn-regular-bg)] px-3 py-2 text-xs font-semibold text-[var(--primary)] transition-colors hover:bg-[var(--btn-regular-bg-hover)] disabled:opacity-50"
                  >
                    <Upload size={14} />
                    更换视频
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={clearVideo}
                    aria-label="移除视频"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--content-meta)] transition-colors hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 转码管线进度面板 */}
          {(busy || phase === "done") && (
            <div className="mc-panel space-y-3.5 p-4" role="status" aria-live="polite">
              <div className="grid grid-cols-3 gap-2 text-xs">
                {[
                  { step: 1, label: "加载引擎" },
                  { step: 2, label: "本地转码" },
                  { step: 3, label: "导出就绪" },
                ].map((item) => {
                  const done = stepIndex > item.step || phase === "done";
                  const current = stepIndex === item.step && phase !== "done";
                  return (
                    <div
                      key={item.step}
                      className={`flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium transition-colors ${
                        done
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : current
                            ? "bg-[var(--primary)]/12 text-[var(--primary)]"
                            : "bg-[var(--card-bg)] text-[var(--content-meta)]"
                      }`}
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-current/15 text-[11px] font-bold">
                        {done ? <Check size={12} /> : item.step}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span>
                    {phase === "loading"
                      ? "正在加载 FFmpeg WebAssembly（约 32 MB）…"
                      : phase === "converting"
                        ? "正在进行本地视频编码…"
                        : "转码完成，可以预览并下载"}
                  </span>
                  <span className="font-bold text-[var(--primary)]">
                    {phase === "loading" ? "准备中" : `${progress}%`}
                  </span>
                </div>
                <div className="mc-progress-track h-2 w-full">
                  {phase === "loading" ? (
                    <div className="mc-progress-indeterminate" />
                  ) : (
                    <div className="mc-progress-fill" style={{ width: `${progress}%` }} />
                  )}
                </div>
              </div>

              {logs.length > 0 && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowLogs((value) => !value)}
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--content-meta)] hover:text-[var(--primary)]"
                  >
                    <Terminal size={13} />
                    查看引擎日志
                    <ChevronDown
                      size={13}
                      className={`transition-transform ${showLogs ? "rotate-180" : ""}`}
                    />
                  </button>
                  <div className="mc-collapse" data-open={showLogs}>
                    <div>
                      <pre className="mt-2 max-h-32 overflow-auto rounded-lg bg-[#121318] p-2.5 text-[11px] leading-relaxed text-neutral-300">
                        {logs.join("\n")}
                      </pre>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 右侧：视频编码控制台 */}
        <aside className="mc-panel min-w-0 space-y-5 p-4 sm:p-5" aria-label="视频编码设置">
          <fieldset disabled={busy} className="space-y-5 disabled:opacity-60">
            {/* 输出封装格式 */}
            <div className="space-y-2.5">
              <span className="block text-sm font-bold">封装与编码</span>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="输出格式">
                {FORMAT_CARDS.map((card) => {
                  const isActive = format === card.value;
                  return (
                    <button
                      key={card.value}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      data-active={isActive}
                      onClick={() => setFormat(card.value)}
                      className="mc-tile p-3 text-left"
                    >
                      <div className="flex items-center justify-between text-sm font-bold">
                        {card.label}
                        {isActive && <Check size={14} className="text-[var(--primary)]" />}
                      </div>
                      <div className="mt-0.5 text-xs font-medium text-[var(--primary)]">
                        {card.codec}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--content-meta)]">
                        {card.hint}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 画质档位 */}
            <div className="space-y-2">
              <span className="block text-sm font-semibold">画质档位</span>
              <div className="grid gap-2" role="radiogroup" aria-label="画质档位">
                {QUALITY_CARDS.map((card) => {
                  const isActive = quality === card.value;
                  return (
                    <button
                      key={card.value}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      data-active={isActive}
                      onClick={() => setQuality(card.value)}
                      className="mc-tile flex items-center justify-between px-3.5 py-2.5 text-left"
                    >
                      <div>
                        <div className="text-xs font-bold">{card.label}</div>
                        <div className="text-[11px] text-[var(--content-meta)]">{card.desc}</div>
                      </div>
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          isActive
                            ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                            : "border-[var(--line-divider)]"
                        }`}
                      >
                        {isActive && <Check size={10} strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 分辨率芯片 */}
            <div className="space-y-2">
              <span className="block text-sm font-semibold">最高分辨率</span>
              <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="最高分辨率">
                {RESOLUTION_OPTIONS.map((option) => {
                  const isActive = resolution === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => setResolution(option.value)}
                      className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                        isActive
                          ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                          : "border-[var(--line-divider)] bg-[var(--card-bg)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 音轨开关 */}
            <div className="flex items-center justify-between rounded-xl border border-[var(--line-divider)] bg-[var(--card-bg)] px-3.5 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--btn-regular-bg)] text-[var(--primary)]">
                  {audio ? <Volume2 size={16} /> : <VolumeX size={16} />}
                </span>
                <div>
                  <div className="text-xs font-bold">保留音轨</div>
                  <div className="text-[11px] text-[var(--content-meta)]">
                    {audio
                      ? format === "mp4"
                        ? "AAC 128 kbps"
                        : "Opus 128 kbps"
                      : "静音导出（无音轨）"}
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={audio}
                aria-label="保留音轨"
                onClick={() => setAudio((value) => !value)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  audio ? "bg-[var(--primary)]" : "bg-black/15 dark:bg-white/15"
                }`}
              >
                <span
                  className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                    audio ? "translate-x-5.5" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </fieldset>

          {/* 主行动区 */}
          <div className="space-y-2.5 border-t border-[var(--line-divider)] pt-4">
            <button
              type="button"
              disabled={!file || busy}
              onClick={convert}
              className="mc-cta-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busy ? (
                <LoaderCircle size={18} className="animate-spin motion-reduce:animate-none" />
              ) : (
                <Play size={17} />
              )}
              {phase === "loading"
                ? "正在加载转换引擎…"
                : phase === "converting"
                  ? `正在转码 (${progress}%)`
                  : `转换为 ${format.toUpperCase()}`}
            </button>

            {busy && (
              <button
                type="button"
                onClick={cancel}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-500/20 dark:text-red-400"
              >
                <X size={15} />
                取消转换并释放内存
              </button>
            )}
            <p className="text-center text-[11px] text-[var(--content-meta)]">
              首次转换需下载约 32 MB 本地 FFmpeg 引擎（缓存后复用）
            </p>
          </div>
        </aside>
      </div>

      {notice && (
        <p className="rounded-xl bg-[var(--btn-regular-bg)] px-3.5 py-2.5 text-xs text-[var(--content-meta)]">
          {notice}
        </p>
      )}

      {error && (
        <pre
          role="alert"
          className="rounded-xl border border-red-400/60 bg-red-500/10 p-3.5 font-[inherit] text-xs [overflow-wrap:anywhere] whitespace-pre-wrap text-red-700 dark:text-red-300"
        >
          {error}
        </pre>
      )}

      {/* 转换结果展示 */}
      {result && file && (
        <section
          aria-label="视频转换结果"
          className="mc-card-stagger space-y-4 border-t border-[var(--line-divider)] pt-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 size={20} />
              <h2 className="text-base font-bold">视频转换完成</h2>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl bg-[var(--btn-regular-bg)] px-3 py-1.5 text-xs">
              <span className="text-[var(--content-meta)]">
                {formatFileSize(file.size)} → {formatFileSize(result.size)}
              </span>
              <span
                className={`font-bold ${
                  result.size < file.size
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                }`}
              >
                {calculateCompressionRatio(file.size, result.size)}
              </span>
            </div>
          </div>

          <div className="mc-panel overflow-hidden">
            <video
              className="max-h-[420px] w-full bg-[#121318]"
              src={result.url}
              controls
              preload="metadata"
            />
            <div className="flex flex-col items-start justify-between gap-3 border-t border-[var(--line-divider)] bg-[var(--card-bg)] p-4 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{result.name}</p>
                <p className="text-xs text-[var(--content-meta)]">{formatFileSize(result.size)}</p>
              </div>
              <a
                href={result.url}
                download={result.name}
                className="mc-cta-btn inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-bold text-white"
              >
                <Download size={17} />
                下载转换后视频
              </a>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
