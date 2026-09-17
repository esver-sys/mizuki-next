"use client";

import { useEffect } from "react";
import type { MarkdownHeading } from "@/lib/content-types";

/**
 * 监听加密文章解锁后派发的 `post:unlocked` 事件，用解锁返回的目录更新本地状态。
 * Runtime 的浮动目录和 TableOfContents 的侧栏目录共用这一逻辑。
 */
export function useUnlockedHeadings(setHeadings: (headings: MarkdownHeading[]) => void) {
  useEffect(() => {
    const update = (event: Event) => {
      const next = (event as CustomEvent<unknown>).detail;
      if (Array.isArray(next)) setHeadings(next as MarkdownHeading[]);
    };
    addEventListener("post:unlocked", update);
    return () => removeEventListener("post:unlocked", update);
  }, [setHeadings]);
}
