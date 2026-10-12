"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { usePathname } from "next/navigation";

export function ReadingWidthButton() {
  const pathname = usePathname();
  const button = useRef<HTMLButtonElement>(null);
  const [wide, setWide] = useState(false);

  useEffect(() => {
    setWide(false);
    const layout = button.current?.closest<HTMLElement>(".reading-layout");
    // 不写入持久化设置，路由离开及 Strict Mode 重挂载都必须恢复原布局。
    return () => layout?.removeAttribute("data-reader-wide");
  }, [pathname]);

  useEffect(() => {
    const layout = button.current?.closest<HTMLElement>(".reading-layout");
    if (wide) layout?.setAttribute("data-reader-wide", "true");
    else layout?.removeAttribute("data-reader-wide");
  }, [wide]);

  return (
    <button
      ref={button}
      type="button"
      aria-pressed={wide}
      aria-controls="swup-container"
      className="btn-regular mb-4 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]"
      onClick={() => setWide((value) => !value)}
    >
      {wide ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
      {wide ? "恢复布局" : "展开全宽"}
    </button>
  );
}
