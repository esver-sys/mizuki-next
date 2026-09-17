"use client";

import { useEffect, useMemo, useState } from "react";
import type { DiaryItem } from "@/data/diary";
import { DiaryCard } from "./FeatureCards";
import { FilteredCollection } from "./FilteredCollection";

interface MemoAttachment {
  type?: string;
  name?: string;
  filename?: string;
}
interface MemoItem {
  visibility?: string;
  state?: string;
  content?: string;
  createTime?: string;
  tags?: string[];
  attachments?: MemoAttachment[];
  location?: { placeholder?: string };
  pinned?: boolean;
}

export function DiaryClient({
  initialMoments,
  apiUrl,
  allLabel,
  emptyText,
}: {
  initialMoments: DiaryItem[];
  apiUrl: string;
  allLabel: string;
  emptyText: string;
}) {
  const [moments, setMoments] = useState(initialMoments);
  useEffect(() => {
    if (!apiUrl) return;
    const controller = new AbortController();
    const baseUrl = apiUrl.replace(/\/api\/.*$/, "");
    void fetch(apiUrl, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<{ memos?: MemoItem[] }>;
      })
      .then((data) => {
        const next = (data.memos || [])
          .filter((memo) => memo.visibility === "PUBLIC" && memo.state === "NORMAL")
          .map((memo, index): DiaryItem & { pinned?: boolean } => ({
            // 远程 memos 没有稳定数字 id；用时间+序号合成 key，避免纯下标在列表刷新时错位
            id: index,
            content: memo.content || "",
            date: memo.createTime || new Date(0).toISOString(),
            tags: memo.tags || [],
            images: memo.attachments
              ?.filter(
                (attachment) =>
                  attachment.type?.startsWith("image/") && attachment.name && attachment.filename
              )
              .map((attachment) => `${baseUrl}/file/${attachment.name}/${attachment.filename}`),
            location: memo.location?.placeholder,
            pinned: memo.pinned,
          }))
          .sort(
            (a, b) =>
              Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
              new Date(b.date).getTime() - new Date(a.date).getTime()
          );
        if (next.length) setMoments(next);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.error("Failed to load diary moments", error);
      });
    return () => controller.abort();
  }, [apiUrl]);
  const tags = useMemo(
    () => [...new Set(moments.flatMap((moment) => moment.tags || []))].sort(),
    [moments]
  );
  const tabs = [
    { value: "all", label: allLabel, icon: "material-symbols:apps", count: moments.length },
    ...tags.map((tag) => ({
      value: tag,
      label: tag,
      count: moments.filter((moment) => moment.tags?.includes(tag)).length,
    })),
  ];
  return (
    <FilteredCollection
      tabs={tags.length ? tabs : []}
      itemFilters={moments.map((moment) => moment.tags || [])}
      className="space-y-4"
      emptyText={emptyText}
    >
      {moments.map((moment, index) => (
        <DiaryCard moment={moment} index={index} key={`${moment.date}-${index}`} />
      ))}
    </FilteredCollection>
  );
}
