"use client";

import { type CSSProperties, useEffect, useMemo, useState } from "react";
import { siteConfig } from "@/config";
import { BANNER_HEIGHT_EXTEND } from "@/constants/constants";
import { SiteImage } from "@/components/ui/SiteImage";
import { Typewriter } from "@/components/features/Typewriter";

function array(value: string | string[] | undefined) {
  return value ? (Array.isArray(value) ? value : [value]) : [];
}

function BannerSlides({ images, mobile = false }: { images: string[]; mobile?: boolean }) {
  const [frames, setFrames] = useState([0]);
  const [loaded, setLoaded] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const interval = Math.max(1500, (siteConfig.banner.carousel?.interval || 6) * 1000);
  const fade = Math.min(Math.max(Math.round(interval * 0.4), 500), 1500);
  const enabled = Boolean(siteConfig.banner.carousel?.enable && images.length > 1);

  useEffect(() => {
    if (!enabled) return;
    const breakpoint = window.matchMedia("(min-width: 768px)");
    let timer: number;
    let started = 0;
    let remaining = interval;
    const schedule = () => {
      const inactive = paused || document.hidden || breakpoint.matches === mobile;
      if (started) remaining = Math.max(0, remaining - (performance.now() - started));
      window.clearTimeout(timer);
      started = 0;
      if (inactive) return;
      started = performance.now();
      timer = window.setTimeout(() => {
        setFrames((current) => (current.length === 1 ? [current[0], current[0] + 1] : current));
        remaining = interval;
        started = 0;
        schedule();
      }, remaining);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    breakpoint.addEventListener("change", schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
      breakpoint.removeEventListener("change", schedule);
    };
  }, [enabled, interval, mobile, paused]);

  if (!images.length) return null;
  // Keep the outgoing layer opaque and mounted so its zoom continues under the incoming layer.
  return (
    <div
      className={mobile ? "absolute inset-0 block md:hidden" : "absolute inset-0 hidden md:block"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={
        {
          "--banner-kb-duration": `${interval + fade}ms`,
          "--banner-fade-duration": `${fade}ms`,
          animationPlayState: paused ? "paused" : "running",
        } as CSSProperties
      }
    >
      {frames.map((value, position) => (
        <div
          key={value}
          className={`${mobile ? "banner-image-slot-mobile" : "banner-image-slot-desktop"} absolute inset-0 ${enabled && (value === 0 || loaded === value || position === 0) ? "banner-kb" : ""} ${value > 0 && (loaded === value || position === 0) ? "banner-crossfade" : ""}`}
          style={{
            opacity: position > 0 && loaded !== value ? 0 : 1,
            zIndex: position,
          }}
          onAnimationEnd={(event) => {
            if (event.animationName === "banner-crossfade") {
              setFrames((current) =>
                current.length === 2 && current[1] === value ? [value] : current
              );
            }
          }}
        >
          <SiteImage
            fill
            src={images[value % images.length]}
            alt=""
            sizes="100vw"
            priority
            className="object-cover"
            onLoad={() => {
              setLoaded(value);
              if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                setFrames((current) =>
                  current.length === 2 && current[1] === value ? [value] : current
                );
              }
            }}
          />
        </div>
      ))}
    </div>
  );
}

export function Banner({
  home = false,
  title,
  date,
  category,
  words,
}: {
  home?: boolean;
  title?: string;
  date?: string;
  category?: string;
  words?: number;
}) {
  const source = siteConfig.banner.src;
  const desktop = useMemo(
    () =>
      typeof source === "object" && !Array.isArray(source)
        ? array(source.desktop)
        : array(source as string | string[]),
    [source]
  );
  const mobile = useMemo(
    () => (typeof source === "object" && !Array.isArray(source) ? array(source.mobile) : desktop),
    [desktop, source]
  );
  const text = siteConfig.banner.homeText;
  return (
    <div
      id="banner-wrapper"
      className={`absolute z-10 w-full transition duration-700 ${home ? "" : "mobile-hide-banner"}`}
      style={{ top: `-${BANNER_HEIGHT_EXTEND}vh` }}
    >
      <div id="banner-carousel" className="relative h-full w-full" aria-hidden="true">
        <BannerSlides images={mobile} mobile />
        <BannerSlides images={desktop} />
      </div>
      {home && text?.enable && (
        <div className="banner-text-overlay absolute inset-0 z-20 flex items-center justify-center">
          <div className="w-4/5 text-center lg:w-3/4">
            <h1 className="banner-title mb-2 text-6xl font-bold text-white drop-shadow-lg lg:mb-4 lg:text-8xl">
              {text.title}
            </h1>
            <h2 className="banner-subtitle text-xl text-white/90 drop-shadow-md lg:text-3xl">
              <Typewriter
                text={text.subtitle ?? ""}
                speed={text.typewriter?.speed}
                deleteSpeed={text.typewriter?.deleteSpeed}
                pause={text.typewriter?.pauseTime}
                loop
              />
            </h2>
          </div>
        </div>
      )}
      {!home && title && (
        <div className="banner-page-overlay absolute inset-0 z-20 hidden items-center justify-center lg:flex">
          <div className="w-full px-4 text-center">
            <h2 className="page-overlay-title px-4 text-5xl font-bold text-white drop-shadow-lg">
              {title}
            </h2>
            {(date || category || words) && (
              <div className="page-overlay-meta mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-white/80">
                {date && <span>{date}</span>}
                {category && <span>{category}</span>}
                {words ? <span>{words.toLocaleString()} words</span> : null}
              </div>
            )}
          </div>
        </div>
      )}
      {siteConfig.banner.waves?.enable && (
        <div
          className="waves absolute -bottom-px h-[10vh] max-h-37.5 min-h-12.5 w-full md:h-[15vh]"
          id="header-waves"
        >
          <svg
            className="waves"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 20 150 32"
            preserveAspectRatio="none"
            shapeRendering="auto"
          >
            <defs>
              <path
                id="gentle-wave"
                d="M-160 44c30 0 58-18 88-18s58 18 88 18 58-18 88-18 58 18 88 18v48h-352z"
              />
            </defs>
            <g className="parallax">
              <use href="#gentle-wave" x="48" y="0" className="fill-[var(--page-bg)] opacity-25" />
              <use href="#gentle-wave" x="48" y="3" className="fill-[var(--page-bg)] opacity-50" />
              <use href="#gentle-wave" x="48" y="5" className="fill-[var(--page-bg)] opacity-75" />
              <use href="#gentle-wave" x="48" y="7" className="fill-[var(--page-bg)]" />
            </g>
          </svg>
        </div>
      )}
    </div>
  );
}
