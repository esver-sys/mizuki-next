"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config";

export function PageProgress() {
  const pathname = usePathname();
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const start = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
      const anchor = target as HTMLAnchorElement | null;
      if (
        !anchor ||
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        anchor.target === "_blank" ||
        anchor.origin !== location.origin
      )
        return;
      setProgress(70);
    };
    document.addEventListener("click", start);
    return () => document.removeEventListener("click", start);
  }, []);
  useEffect(() => {
    if (!progress) return;
    setProgress(100);
    const timer = window.setTimeout(() => setProgress(0), 250);
    return () => window.clearTimeout(timer);
  }, [pathname, progress]);
  if (!siteConfig.pageProgressBar?.enable) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 right-0 left-0 z-[100] origin-left bg-[var(--primary)] transition-transform"
      style={{
        height: `${siteConfig.pageProgressBar.height ?? 3}px`,
        transform: `scaleX(${progress / 100})`,
        transitionDuration: `${siteConfig.pageProgressBar.duration ?? 8000}ms`,
      }}
    />
  );
}
