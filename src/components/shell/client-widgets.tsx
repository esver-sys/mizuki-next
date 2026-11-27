"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Megaphone, X } from "lucide-react";
import type { AnnouncementConfig } from "@/types/config";

export function Announcement({ config }: { config: AnnouncementConfig }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => setVisible(localStorage.getItem("announcementClosed") !== "true"), []);
  if (!visible) return null;
  return (
    <section className="card-base onload-animation w-full p-4">
      <header className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--btn-regular-bg)] text-[var(--primary)]">
            <Megaphone size={15} />
          </span>
          <span className="text-sm font-bold">{config.title || "公告"}</span>
        </div>
        {config.closable && (
          <button
            type="button"
            className="btn-plain h-7 w-7 rounded-lg"
            aria-label="Close announcement"
            onClick={() => {
              localStorage.setItem("announcementClosed", "true");
              setVisible(false);
            }}
          >
            <X size={14} />
          </button>
        )}
      </header>
      <p className="mb-3 text-xs leading-relaxed text-[var(--content-meta)]">{config.content}</p>
      {config.link?.enable && (
        <a
          className="btn-regular inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all hover:text-[var(--primary)]"
          href={config.link.url}
          target={config.link.external ? "_blank" : undefined}
          rel={config.link.external ? "noopener noreferrer" : undefined}
        >
          <span>{config.link.text}</span>
          <ArrowRight size={13} />
        </a>
      )}
    </section>
  );
}
