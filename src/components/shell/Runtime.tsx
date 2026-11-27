"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, ListTree, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { Fancybox } from "@fancyapps/ui";
import { expressiveCodeConfig, sakuraConfig, siteConfig } from "@/config";
import type { MarkdownHeading } from "@/lib/content-types";
import { filterTocHeadings, tocBadge } from "@/lib/toc";
import { FloatingMusic } from "./MusicPlayer";
import { useUnlockedHeadings } from "./useUnlockedHeadings";

export function Runtime({ headings = [] }: { headings?: MarkdownHeading[] }) {
  const pathname = usePathname();
  const [top, setTop] = useState(false),
    [toc, setToc] = useState(false),
    [activeHeadings, setActiveHeadings] = useState(headings);
  useEffect(() => setActiveHeadings(headings), [headings]);
  useUnlockedHeadings(setActiveHeadings);
  useEffect(() => {
    const listener = () => setTop(scrollY > 400);
    listener();
    addEventListener("scroll", listener, { passive: true });
    return () => removeEventListener("scroll", listener);
  }, []);
  useEffect(() => {
    Fancybox.bind("[data-fancybox]", {});
    const diagrams = [...document.querySelectorAll<HTMLElement>(".mermaid")];
    if (diagrams.length)
      void import("mermaid")
        .then(({ default: mermaid }) => {
          mermaid.initialize({
            startOnLoad: false,
            theme: document.documentElement.classList.contains("dark") ? "dark" : "default",
          });
          return mermaid.run({ nodes: diagrams });
        })
        .catch(() => {});
    const updatePlantUmlTheme = () => {
      const dark = document.documentElement.classList.contains("dark");
      for (const image of document.querySelectorAll<HTMLImageElement>("img[data-plantuml-light]")) {
        image.src = dark
          ? image.dataset.plantumlDark || image.dataset.plantumlLight || ""
          : image.dataset.plantumlLight || "";
      }
    };
    updatePlantUmlTheme();
    const themeObserver = new MutationObserver(updatePlantUmlTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    // 本 effect 注入的所有 DOM 增强都记录在 enhanced 中，cleanup 时统一移除
    const enhanced: { parent: Element; node: Node }[] = [];
    const copyTimers = new Set<number>();
    let disposed = false;
    const inject = (parent: Element | null, node: Node) => {
      parent?.append(node);
      if (parent) enhanced.push({ parent, node });
    };
    for (const block of document.querySelectorAll<HTMLElement>("pre code")) {
      const toolbar = block.closest(".frame") ?? block.parentElement;
      if (toolbar?.querySelector(".code-copy")) continue;
      const button = document.createElement("button");
      button.className = "code-copy";
      button.type = "button";
      button.textContent = "Copy";
      button.addEventListener("click", () => {
        void navigator.clipboard.writeText(block.textContent ?? "").then(
          () => {
            if (disposed) return;
            button.textContent = "Copied";
            const timer = window.setTimeout(() => {
              button.textContent = "Copy";
              copyTimers.delete(timer);
            }, 1200);
            copyTimers.add(timer);
          },
          () => {
            if (disposed) return;
            button.textContent = "Copy failed";
          }
        );
      });
      inject(toolbar, button);
    }
    if (expressiveCodeConfig.collapsible.enable) {
      for (const wrapper of document.querySelectorAll<HTMLElement>(
        ".expressive-code.auto-collapsible"
      )) {
        if (wrapper.querySelector(".collapse-toggle-btn")) continue;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "collapse-toggle-btn";
        button.setAttribute(
          "aria-label",
          wrapper.classList.contains("collapsed") ? "Expand code block" : "Collapse code block"
        );
        button.setAttribute("aria-expanded", String(!wrapper.classList.contains("collapsed")));
        button.textContent = "⌄";
        button.addEventListener("click", () => {
          const collapsed = wrapper.classList.toggle("collapsed");
          button.setAttribute("aria-expanded", String(!collapsed));
          button.setAttribute(
            "aria-label",
            collapsed ? "Expand code block" : "Collapse code block"
          );
        });
        inject(wrapper.querySelector(".frame"), button);
      }
    }
    if (expressiveCodeConfig.codeGroup.enable) {
      for (const group of document.querySelectorAll<HTMLElement>(".code-group")) {
        const blocks = [...group.children].filter(
          (child): child is HTMLElement =>
            child.classList.contains("expressive-code") &&
            !child.classList.contains("rcg-tab-container")
        );
        if (blocks.length < 2) continue;
        group.classList.add("rehype-code-group");
        const tabs = document.createElement("div");
        tabs.className = "rcg-tab-container";
        blocks.forEach((block, index) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = `rcg-tab${index === 0 ? " active" : ""}`;
          button.textContent = block.dataset.language || "Code";
          button.addEventListener("click", () => {
            blocks.forEach((item, itemIndex) => {
              item.hidden = itemIndex !== index;
            });
            for (const tab of tabs.querySelectorAll("button"))
              tab.classList.toggle("active", tab === button);
          });
          tabs.append(button);
          block.hidden = index !== 0;
        });
        group.prepend(tabs);
        enhanced.push({ parent: group, node: tabs });
      }
    }
    return () => {
      disposed = true;
      for (const timer of copyTimers) window.clearTimeout(timer);
      for (const { parent, node } of enhanced)
        if (node.parentElement === parent) parent.removeChild(node);
      themeObserver.disconnect();
      Fancybox.unbind("[data-fancybox]");
    };
  }, [activeHeadings, pathname]);
  useEffect(() => {
    if (!toc) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setToc(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [toc]);
  useEffect(() => {
    const apply = (layout: string) => {
      const grid = document.getElementById("main-grid");
      const right = document.getElementById("right-sidebar");
      if (!grid) return;
      const gridMode = layout === "grid";
      grid.dataset.layoutMode = gridMode ? "grid" : "list";
      grid.style.gridTemplateColumns = "";
      if (right) right.style.display = gridMode ? "none" : "";
      for (const list of document.querySelectorAll<HTMLElement>(".post-list-container")) {
        list.classList.toggle("grid-mode", gridMode);
        list.classList.toggle("list-mode", !gridMode);
        list.classList.add("js-initialized");
      }
    };
    const stored = localStorage.getItem("postListLayout") || "list";
    apply(stored);
    const change = (event: Event) =>
      apply((event as CustomEvent<{ layout: string }>).detail.layout);
    const storage = (event: StorageEvent) => {
      if (event.key === "postListLayout") apply(event.newValue || "list");
    };
    addEventListener("layoutChange", change);
    addEventListener("storage", storage);
    return () => {
      removeEventListener("layoutChange", change);
      removeEventListener("storage", storage);
    };
  }, [pathname]);
  return (
    <>
      <div className="fixed right-3 bottom-[4.25rem] z-40 flex flex-col gap-2 md:right-4 md:bottom-[4.5rem] lg:right-5">
        {siteConfig.toc.enable && siteConfig.toc.mobileTop && activeHeadings.length > 0 && (
          <button
            className="btn-card fixed top-20 right-3 z-40 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--line-divider)] shadow-lg md:hidden"
            aria-label="Table of contents"
            onClick={() => setToc(!toc)}
          >
            <ListTree size={18} />
          </button>
        )}
        {siteConfig.toc.enable && siteConfig.toc.floating && activeHeadings.length > 0 && (
          <button
            className="btn-card hidden h-11 w-11 items-center justify-center rounded-xl border border-[var(--line-divider)] shadow-lg md:flex"
            aria-label="Table of contents"
            onClick={() => setToc(!toc)}
          >
            <ListTree size={18} />
          </button>
        )}
        {top && (
          <button
            className="btn-card flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--line-divider)] shadow-lg"
            aria-label="Back to top"
            onClick={() => scrollTo({ top: 0, behavior: "smooth" })}
          >
            <ArrowUp size={18} />
          </button>
        )}
      </div>
      {toc && siteConfig.toc.enable && (
        <div
          id="mobile-toc-panel"
          className="card-base fixed inset-x-3 bottom-[4.5rem] z-50 max-h-[55vh] overflow-y-auto p-4 shadow-2xl md:right-4 md:bottom-[4.75rem] md:left-auto md:w-[min(22rem,calc(100vw-2rem))] lg:right-5"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-bold">Table of Contents</h2>
            <button
              type="button"
              className="btn-plain h-8 w-8 rounded-lg"
              aria-label="Close table of contents"
              onClick={() => setToc(false)}
            >
              <X size={15} />
            </button>
          </div>
          {filterTocHeadings(activeHeadings, siteConfig.toc.depth).map((heading, index) => (
            <a
              key={heading.slug}
              href={`#${heading.slug}`}
              onClick={() => setToc(false)}
              className="floating-toc-item"
              style={{ paddingLeft: `${heading.depth - 1}rem` }}
            >
              <span className="mr-2 text-xs text-[var(--primary)]">
                {tocBadge(index, Boolean(siteConfig.toc.useJapaneseBadge))}
              </span>
              {heading.text}
            </a>
          ))}
        </div>
      )}
      <FloatingMusic />
      <Sakura />
    </>
  );
}

function Sakura() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!sakuraConfig.enable || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = ref.current;
    if (!root) return;
    const count = Math.min(sakuraConfig.sakuraNum, 24);
    for (let i = 0; i < count; i++) {
      const petal = document.createElement("span");
      petal.className = "sakura-petal";
      petal.style.left = `${Math.random() * 100}%`;
      petal.style.animationDelay = `${Math.random() * 10}s`;
      petal.style.animationDuration = `${8 + Math.random() * 10}s`;
      petal.style.opacity = String(0.35 + Math.random() * 0.5);
      root.append(petal);
    }
    return () => {
      root.textContent = "";
    };
  }, []);
  return (
    <div
      ref={ref}
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
      aria-hidden="true"
    />
  );
}
