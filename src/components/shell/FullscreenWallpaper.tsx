"use client";

import { useEffect, useMemo, useState } from "react";
import { fullscreenWallpaperConfig } from "@/config";
import { SiteImage } from "@/components/ui/SiteImage";

function sources(value: string | string[] | undefined) {
  return value ? (Array.isArray(value) ? value : [value]) : [];
}

export function FullscreenWallpaper() {
  const source = fullscreenWallpaperConfig.src;
  const desktop = useMemo(
    () =>
      typeof source === "object" && !Array.isArray(source)
        ? sources(source.desktop)
        : sources(source as string | string[]),
    [source]
  );
  const mobile = useMemo(
    () => (typeof source === "object" && !Array.isArray(source) ? sources(source.mobile) : desktop),
    [desktop, source]
  );
  const [index, setIndex] = useState(0);
  const count = Math.max(desktop.length, mobile.length);
  useEffect(() => {
    if (!fullscreenWallpaperConfig.carousel?.enable || count < 2) return;
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % count),
      Math.max(1500, (fullscreenWallpaperConfig.carousel.interval || 5) * 1000)
    );
    return () => window.clearInterval(timer);
  }, [count]);
  if (!fullscreenWallpaperConfig.enable || !count) return null;
  const position = fullscreenWallpaperConfig.position || "center";
  return (
    <div
      className="fullscreen-wallpaper pointer-events-none fixed inset-0 -z-10 opacity-0"
      style={{ zIndex: fullscreenWallpaperConfig.zIndex ?? -1 }}
      aria-hidden="true"
    >
      {desktop.map((src, itemIndex) => (
        <SiteImage
          fill
          key={`desktop-${src}`}
          src={src}
          alt=""
          sizes="100vw"
          className={`hidden object-cover transition-opacity duration-1000 md:block ${itemIndex === index % desktop.length ? "opacity-100" : "opacity-0"}`}
          style={{ objectPosition: position }}
          priority={itemIndex === 0}
        />
      ))}
      {mobile.map((src, itemIndex) => (
        <SiteImage
          fill
          key={`mobile-${src}`}
          src={src}
          alt=""
          sizes="100vw"
          className={`block object-cover transition-opacity duration-1000 md:hidden ${itemIndex === index % mobile.length ? "opacity-100" : "opacity-0"}`}
          style={{ objectPosition: position }}
          priority={itemIndex === 0}
        />
      ))}
      <span className="absolute inset-0 bg-[var(--page-bg)]/20" />
    </div>
  );
}
