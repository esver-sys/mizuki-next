"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { AnnouncementConfig } from "@/types/config";

export function Announcement({ config }: { config: AnnouncementConfig }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => setVisible(localStorage.getItem("announcementClosed") !== "true"), []);
  if (!visible) return null;
  return (
    <section className="card-base onload-animation p-4">
      <header className="mb-3 font-bold">Announcement</header>
      <p className="mb-3 leading-relaxed text-neutral-600 dark:text-neutral-300">
        {config.content}
      </p>
      <div className="flex items-center justify-between">
        {config.link?.enable ? (
          <a
            className="btn-regular rounded-lg px-3 py-1.5 text-sm font-medium"
            href={config.link.url}
            target={config.link.external ? "_blank" : undefined}
          >
            {config.link.text}
          </a>
        ) : (
          <span />
        )}
        {config.closable && (
          <button
            className="btn-regular h-8 w-8 rounded-lg"
            aria-label="Close announcement"
            onClick={() => {
              localStorage.setItem("announcementClosed", "true");
              setVisible(false);
            }}
          >
            <X size={14} />
          </button>
        )}
      </div>
    </section>
  );
}
