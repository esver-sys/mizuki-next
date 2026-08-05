"use client";

import { useEffect, useState } from "react";
import { siteConfig } from "@/config";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import type { MarkdownHeading } from "@/lib/content-types";
import { filterTocHeadings, tocBadge } from "@/lib/toc";
import { Icon } from "@/components/ui/Icon";

export function TableOfContents({ headings: initialHeadings }: { headings: MarkdownHeading[] }) {
  const [headings, setHeadings] = useState(initialHeadings);
  useEffect(() => {
    setHeadings(initialHeadings);
  }, [initialHeadings]);
  useEffect(() => {
    const update = (event: Event) => {
      const next = (event as CustomEvent<unknown>).detail;
      if (Array.isArray(next)) setHeadings(next as MarkdownHeading[]);
    };
    addEventListener("post:unlocked", update);
    return () => removeEventListener("post:unlocked", update);
  }, []);

  if (!siteConfig.toc.enable || !siteConfig.toc.desktopSidebar) return null;
  const visible = filterTocHeadings(headings, siteConfig.toc.depth);
  if (!visible.length) return null;
  return (
    <section className="card-base onload-animation p-4">
      <header className="mb-3 flex items-center gap-2 font-bold">
        <Icon icon="material-symbols:toc" className="text-xl text-[var(--primary)]" />
        <span>{i18n(I18nKey.tableOfContents)}</span>
      </header>
      <nav aria-label="Table of contents" className="max-h-80 overflow-y-auto">
        {visible.map((heading, index) => (
          <a
            key={heading.slug}
            href={`#${heading.slug}`}
            className="floating-toc-item"
            style={{ paddingLeft: `${(heading.depth - 1) * 0.75 + 0.5}rem` }}
          >
            <span className={heading.depth === 2 ? "floating-toc-dot" : "floating-toc-dot-small"}>
              {tocBadge(index, Boolean(siteConfig.toc.useJapaneseBadge))}
            </span>
            <span className="floating-toc-text">{heading.text}</span>
          </a>
        ))}
      </nav>
    </section>
  );
}
