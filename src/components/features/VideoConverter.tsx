"use client";

import { useEffect, useRef, useState } from "react";
import type { FFmpeg } from "@ffmpeg/ffmpeg";
import {
  CheckCircle2,
  Download,
  Film,
  LoaderCircle,
  Play,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import styles from "./VideoConverter.module.css";

type Format = "mp4" | "webm";
type Phase = "idle" | "loading" | "converting" | "done";
const MAX_SIZE = 200 * 1024 * 1024;
const sizes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;

export function VideoConverter() {
  const [file, setFile] = useState<File | null>(null);
  const [source, setSource] = useState("");
  const [format, setFormat] = useState<Format>("mp4");
  const [quality, setQuality] = useState("balanced");
  const [resolution, setResolution] = useState("original");
  const [audio, setAudio] = useState(true);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [previewError, setPreviewError] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<{ url: string; name: string; size: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const engine = useRef<FFmpeg | null>(null);
  const task = useRef(0);
  const busy = phase === "loading" || phase === "converting";

  useEffect(() => {
    if (!file) {
      setSource("");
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
      task.current += 1;
      engine.current?.terminate();
    },
    []
  );

  function selectFile(files: FileList | null) {
    if (busy || !files?.length) return;
    setError("");
    if (files.length !== 1) {
      setError("每次请选择一个视频文件。");
      return;
    }
    const next = files[0];
    if (
      !/\.(mp4|m4v|mov|mkv|webm|avi|mpeg|mpg|ts|mts|m2ts|flv|ogv)$/i.test(next.name) &&
      !next.type.startsWith("video/")
    ) {
      setError("请选择视频文件，例如 MP4、MOV、MKV 或 WebM。");
      return;
    }
    if (!next.size || next.size > MAX_SIZE) {
      setError("文件不能为空，且不能超过 200 MB。");
      return;
    }
    setFile(next);
    setResult(null);
    setPhase("idle");
    setProgress(0);
    setNotice("");
    setPreviewError(false);
  }

  function cancel() {
    task.current += 1;
    engine.current?.terminate();
    engine.current = null;
    setPhase("idle");
    setProgress(0);
    setNotice("已取消转换，可以重新开始。");
  }

  async function convert() {
    if (!file || engine.current || busy) return;
    const id = ++task.current;
    let current: FFmpeg | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let loading = true;
    let lastLogs: string[] = [];
    setPhase("loading");
    setError("");
    setNotice("");
    setResult(null);
    setProgress(0);
    try {
      const { FFmpeg } = await import("@ffmpeg/ffmpeg");
      if (id !== task.current) return;
      current = new FFmpeg();
      engine.current = current;
      current.on("progress", ({ progress: value }) => {
        if (id === task.current && Number.isFinite(value))
          setProgress(Math.max(0, Math.min(99, Math.round(value * 100))));
      });
      current.on("log", ({ message }) => {
        lastLogs = [...lastLogs.slice(-7), message];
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
      if (id !== task.current) return;
      loading = false;
      setPhase("converting");
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (id !== task.current) return;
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
        crf[quality as keyof typeof crf],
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
      if (id !== task.current) return;
      if (code !== 0)
        throw new Error(
          `转换失败（退出码 ${code}）。文件可能损坏、编码不受支持，或已超过 30 分钟处理时限。\n${lastLogs.join("\n")}`
        );
      const data = await current.readFile(`output.${format}`);
      if (id !== task.current) return;
      if (typeof data === "string" || data.byteLength === 0)
        throw new Error("转换没有生成有效的视频文件。");
      const blob = new Blob([new Uint8Array(data)], { type: `video/${format}` });
      setResult({
        url: URL.createObjectURL(blob),
        name: `${file.name.replace(/\.[^.]+$/, "")}-converted.${format}`,
        size: blob.size,
      });
      setProgress(100);
      setPhase("done");
    } catch (cause) {
      if (id !== task.current) return;
      const detail = cause instanceof Error ? cause.message : String(cause);
      setError(
        `${loading ? "转换引擎加载失败，请检查网络及浏览器的 WebAssembly 支持。" : "视频转换未完成，可尝试降低分辨率或更换文件。"}\n${detail}`
      );
      setPhase("idle");
    } finally {
      clearTimeout(timer);
      current?.terminate();
      if (engine.current === current) engine.current = null;
    }
  }

  return (
    <div className={styles.converter}>
      <div className={styles.meta}>
        <span>
          <ShieldCheck size={16} /> 本地处理 · 文件不上传
        </span>
        <span>单文件 ≤ 200 MB</span>
      </div>
      <div className={styles.workspace}>
        <section className={styles.media} aria-label="源视频">
          <div className={styles.sectionTitle}>
            <Film size={18} />
            <h2>源视频</h2>
          </div>
          <input
            ref={input}
            type="file"
            accept="video/*,.mkv,.avi,.mov,.mts,.m2ts,.flv"
            hidden
            disabled={busy}
            onChange={(event) => {
              selectFile(event.target.files);
              event.target.value = "";
            }}
          />
          {file ? (
            <>
              <div className={styles.preview}>
                {source && (
                  <video
                    key={source}
                    src={source}
                    controls
                    preload="metadata"
                    onError={() => setPreviewError(true)}
                  />
                )}
              </div>
              {previewError && <p className={styles.hint}>浏览器无法预览此编码，仍可尝试转换。</p>}
              <div className={styles.fileRow}>
                <div>
                  <strong>{file.name}</strong>
                  <span>{sizes(file.size)}</span>
                </div>
                <button
                  type="button"
                  className={styles.iconButton}
                  title="移除视频"
                  aria-label="移除视频"
                  disabled={busy}
                  onClick={() => {
                    setFile(null);
                    setResult(null);
                    setError("");
                    setNotice("");
                    setPhase("idle");
                  }}
                >
                  <X size={18} />
                </button>
              </div>
              <button
                type="button"
                className={styles.secondary}
                disabled={busy}
                onClick={() => input.current?.click()}
              >
                <Upload size={16} /> 更换视频
              </button>
            </>
          ) : (
            <button
              type="button"
              className={`${styles.dropzone} ${dragging ? styles.dragging : ""}`}
              onClick={() => input.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                selectFile(event.dataTransfer.files);
              }}
            >
              <Upload size={32} strokeWidth={1.5} />
              <strong>选择或拖入视频</strong>
              <span>MP4 · MOV · MKV · WebM · AVI</span>
            </button>
          )}
        </section>
        <fieldset className={styles.settings} disabled={busy}>
          <legend>输出设置</legend>
          <div>
            <span className={styles.label} id="video-format">
              输出格式
            </span>
            <div className={styles.segmented} role="group" aria-labelledby="video-format">
              {(["mp4", "webm"] as const).map((value) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={format === value}
                  onClick={() => setFormat(value)}
                >
                  {value.toUpperCase()}
                </button>
              ))}
            </div>
            <p className={styles.hint}>{format === "mp4" ? "H.264 / AAC" : "VP8 / Opus"}</p>
          </div>
          <label className={styles.field}>
            画质
            <select value={quality} onChange={(event) => setQuality(event.target.value)}>
              <option value="high">高画质</option>
              <option value="balanced">均衡</option>
              <option value="compact">较小体积</option>
            </select>
          </label>
          <label className={styles.field}>
            分辨率
            <select value={resolution} onChange={(event) => setResolution(event.target.value)}>
              <option value="original">原始分辨率</option>
              <option value="1080">最高 1080p</option>
              <option value="720">最高 720p</option>
              <option value="480">最高 480p</option>
            </select>
          </label>
          <label className={styles.checkbox}>
            <input
              type="checkbox"
              checked={audio}
              onChange={(event) => setAudio(event.target.checked)}
            />{" "}
            保留音轨
          </label>
        </fieldset>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} disabled={!file || busy} onClick={convert}>
          {busy ? <LoaderCircle size={18} className={styles.spinner} /> : <Play size={18} />}
          {phase === "loading" ? "加载转换引擎" : phase === "converting" ? "正在转换" : "开始转换"}
        </button>
        {busy && (
          <button type="button" className={styles.secondary} onClick={cancel}>
            <X size={16} /> 取消
          </button>
        )}
        <span className={styles.hint}>首次转换需加载约 32 MB 引擎</span>
      </div>
      <div aria-live="polite" role="status">
        {busy && (
          <div className={styles.progress}>
            <span>{phase === "loading" ? "正在准备引擎…" : `转换进度 ${progress}%`}</span>
            <progress
              max={100}
              value={phase === "loading" ? undefined : progress}
              aria-label="转换进度"
            />
          </div>
        )}
        {notice && <p className={styles.hint}>{notice}</p>}
      </div>
      {error && (
        <pre className={styles.error} role="alert">
          {error}
        </pre>
      )}
      {result && (
        <section className={styles.result} aria-label="转换结果">
          <div className={styles.sectionTitle}>
            <CheckCircle2 size={20} />
            <h2>转换完成</h2>
          </div>
          <div className={styles.fileRow}>
            <div>
              <strong>{result.name}</strong>
              <span>{sizes(result.size)}</span>
            </div>
            <a className={styles.primary} href={result.url} download={result.name}>
              <Download size={18} /> 下载视频
            </a>
          </div>
          <video className={styles.resultVideo} src={result.url} controls preload="metadata" />
        </section>
      )}
    </div>
  );
}
