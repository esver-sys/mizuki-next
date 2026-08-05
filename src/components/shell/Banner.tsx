"use client";

import { useEffect, useMemo, useState } from "react";
import { siteConfig } from "@/config";
import { BANNER_HEIGHT_EXTEND } from "@/constants/constants";
import { SiteImage } from "@/components/ui/SiteImage";
import { Typewriter } from "@/components/features/Typewriter";

function array(value: string | string[] | undefined) {
  return value ? (Array.isArray(value) ? value : [value]) : [];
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
  const [index, setIndex] = useState(0);
  const max = Math.max(desktop.length, mobile.length);
  useEffect(() => {
    if (!siteConfig.banner.carousel?.enable || max < 2) return;
    const timer = window.setInterval(
      () => setIndex((value) => (value + 1) % max),
      Math.max(1500, (siteConfig.banner.carousel?.interval ?? 6) * 1000)
    );
    return () => window.clearInterval(timer);
  }, [max]);
  const text = siteConfig.banner.homeText;
  return (
    <div
      id="banner-wrapper"
      className={`absolute z-10 w-full overflow-hidden transition duration-700 ${home ? "" : "mobile-hide-banner"}`}
      style={{ top: `-${BANNER_HEIGHT_EXTEND}vh` }}
    >
      <div id="banner-carousel" className="relative h-full w-full" aria-hidden="true">
        {mobile.map((src, position) => (
          <div
            key={`m-${src}`}
            className={`banner-image-slot-mobile absolute inset-0 block overflow-hidden transition-opacity duration-1000 md:hidden ${position === index % mobile.length ? "opacity-100" : "opacity-0"}`}
          >
            <SiteImage fill src={src} alt="" sizes="100vw" className="banner-kb object-cover" />
          </div>
        ))}
        {desktop.map((src, position) => (
          <div
            key={`d-${src}`}
            className={`banner-image-slot-desktop absolute inset-0 hidden overflow-hidden transition-opacity duration-1000 md:block ${position === index % desktop.length ? "opacity-100" : "opacity-0"}`}
          >
            <SiteImage
              fill
              id={position === 0 ? "banner" : undefined}
              src={src}
              alt=""
              sizes="100vw"
              className="banner-kb object-cover"
            />
          </div>
        ))}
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
