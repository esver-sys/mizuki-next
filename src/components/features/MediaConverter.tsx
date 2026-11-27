"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Film, ImageIcon, ShieldCheck, Sparkles } from "lucide-react";
import { ImageWorkbench } from "./media-converter/ImageWorkbench";
import { VideoWorkbench } from "./media-converter/VideoWorkbench";
import type { MediaMode } from "./media-converter/types";

export function MediaConverter({ initialMode = "image" }: { initialMode?: MediaMode }) {
  const [mode, setMode] = useState<MediaMode>(initialMode);
  const [imageCount, setImageCount] = useState(0);
  const [videoCount, setVideoCount] = useState(0);
  const [incomingImages, setIncomingImages] = useState<{ id: number; files: File[] } | null>(null);
  const [incomingVideo, setIncomingVideo] = useState<{ id: number; file: File } | null>(null);
  const [toast, setToast] = useState("");
  const toastTimerRef = useRef<number | undefined>(undefined);
  const transferSeqRef = useRef(0);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 3200);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

  // 读取 URL 中的 ?mode=video|image 参数，兼容旧路由重定向
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("mode");
    if (param === "video" || param === "image") {
      setMode(param);
    }
  }, []);

  const handleModeChange = useCallback((next: MediaMode) => {
    setMode(next);
    const url = new URL(window.location.href);
    if (url.searchParams.get("mode") !== next) {
      url.searchParams.set("mode", next);
      window.history.replaceState(null, "", `${url.pathname}?${url.searchParams.toString()}`);
    }
  }, []);

  const handleRouteToVideo = useCallback(
    (file: File) => {
      handleModeChange("video");
      setIncomingVideo({ id: ++transferSeqRef.current, file });
      showToast(`已自动识别视频「${file.name}」，切换至视频编码模式`);
    },
    [handleModeChange, showToast]
  );

  const handleRouteToImage = useCallback(
    (files: File[]) => {
      handleModeChange("image");
      setIncomingImages({ id: ++transferSeqRef.current, files });
      showToast(`已自动识别 ${files.length} 张图片，切换至图片格式模式`);
    },
    [handleModeChange, showToast]
  );

  return (
    <div className="mc-studio min-w-0 space-y-6 [color-scheme:light] dark:[color-scheme:dark] [&_:is(button,a,select,input):focus-visible]:outline [&_:is(button,a,select,input):focus-visible]:outline-2 [&_:is(button,a,select,input):focus-visible]:outline-offset-2 [&_:is(button,a,select,input):focus-visible]:outline-[var(--primary)]">
      {/* 顶部工作台栏：安全声明 + 滑动模式切换 */}
      <div className="flex flex-col gap-4 border-b border-[var(--line-divider)] pb-5 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--content-meta)]">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--line-divider)] bg-[var(--btn-regular-bg)] px-3 py-1.5 font-medium text-[var(--deep-text)] dark:text-white/85">
            <span className="mc-pulse-dot" aria-hidden />
            <ShieldCheck size={14} className="text-[var(--primary)]" />
            100% 本地离线处理 · 文件不上传
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--btn-regular-bg)] px-3 py-1.5 font-medium">
            <Sparkles size={13} className="text-[var(--primary)]" />
            {mode === "image" ? "Canvas 实时渲染加速" : "FFmpeg WebAssembly 单线程引擎"}
          </span>
        </div>

        <div
          role="tablist"
          aria-label="媒体转换模式"
          data-mode={mode}
          className="mc-segmented w-full md:w-72"
          onKeyDown={(event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
              event.preventDefault();
              handleModeChange(mode === "image" ? "video" : "image");
            }
          }}
        >
          <span className="mc-segmented-thumb" aria-hidden />
          <button
            type="button"
            role="tab"
            id="tab-image-mode"
            aria-selected={mode === "image"}
            aria-controls="panel-image-mode"
            className="mc-segmented-tab"
            onClick={() => handleModeChange("image")}
          >
            <ImageIcon size={16} />
            <span>图片转换</span>
            {imageCount > 0 && (
              <span className="rounded-full bg-[var(--primary)]/15 px-1.5 py-0.5 text-[11px] leading-none font-bold text-[var(--primary)]">
                {imageCount}
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            id="tab-video-mode"
            aria-selected={mode === "video"}
            aria-controls="panel-video-mode"
            className="mc-segmented-tab"
            onClick={() => handleModeChange("video")}
          >
            <Film size={16} />
            <span>视频转换</span>
            {videoCount > 0 && (
              <span className="rounded-full bg-[var(--primary)]/15 px-1.5 py-0.5 text-[11px] leading-none font-bold text-[var(--primary)]">
                {videoCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 智能识别切换提示 */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="mc-toast flex items-center gap-2 rounded-xl border border-[var(--primary)]/35 bg-[var(--primary)]/10 px-3.5 py-2.5 text-xs font-semibold text-[var(--primary)]"
        >
          <Sparkles size={15} className="shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* 保持两个工作台挂载，切换模式时保留队列与参数状态 */}
      <div
        id="panel-image-mode"
        role="tabpanel"
        aria-labelledby="tab-image-mode"
        hidden={mode !== "image"}
      >
        <ImageWorkbench
          active={mode === "image"}
          incomingFiles={incomingImages}
          onRouteToVideo={handleRouteToVideo}
          onCountChange={setImageCount}
        />
      </div>

      <div
        id="panel-video-mode"
        role="tabpanel"
        aria-labelledby="tab-video-mode"
        hidden={mode !== "video"}
      >
        <VideoWorkbench
          incomingFile={incomingVideo}
          onRouteToImage={handleRouteToImage}
          onCountChange={setVideoCount}
        />
      </div>
    </div>
  );
}
