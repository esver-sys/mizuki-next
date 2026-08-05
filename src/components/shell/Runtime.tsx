"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, ListTree } from "lucide-react";
import { usePathname } from "next/navigation";
import { Fancybox } from "@fancyapps/ui";
import { expressiveCodeConfig, pioConfig, sakuraConfig, siteConfig } from "@/config";
import type { MarkdownHeading } from "@/lib/content-types";
import { filterTocHeadings, tocBadge } from "@/lib/toc";
import { FloatingMusic } from "./MusicPlayer";

export function Runtime({ headings = [] }: { headings?: MarkdownHeading[] }) {
  const pathname = usePathname();
  const [top, setTop] = useState(false),
    [toc, setToc] = useState(false),
    [activeHeadings, setActiveHeadings] = useState(headings);
  useEffect(() => setActiveHeadings(headings), [headings]);
  useEffect(() => {
    const update = (event: Event) => {
      const next = (event as CustomEvent<unknown>).detail;
      if (Array.isArray(next)) setActiveHeadings(next as MarkdownHeading[]);
    };
    addEventListener("post:unlocked", update);
    return () => removeEventListener("post:unlocked", update);
  }, []);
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
    for (const block of document.querySelectorAll<HTMLElement>("pre code")) {
      if (block.parentElement?.querySelector(".code-copy")) continue;
      const button = document.createElement("button");
      button.className = "code-copy";
      button.type = "button";
      button.textContent = "Copy";
      button.addEventListener("click", () => {
        void navigator.clipboard.writeText(block.textContent ?? "");
        button.textContent = "Copied";
        window.setTimeout(() => {
          button.textContent = "Copy";
        }, 1200);
      });
      block.parentElement?.append(button);
    }
    if (expressiveCodeConfig.collapsible.enable) {
      for (const wrapper of document.querySelectorAll<HTMLElement>(
        ".expressive-code.auto-collapsible"
      )) {
        if (wrapper.querySelector(".collapse-toggle-btn")) continue;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "collapse-toggle-btn";
        button.setAttribute("aria-label", "Expand code block");
        button.textContent = "⌄";
        button.addEventListener("click", () => {
          const collapsed = wrapper.classList.toggle("collapsed");
          button.setAttribute(
            "aria-label",
            collapsed ? "Expand code block" : "Collapse code block"
          );
        });
        wrapper.querySelector(".frame")?.append(button);
      }
    }
    if (expressiveCodeConfig.codeGroup.enable) {
      for (const group of document.querySelectorAll<HTMLElement>(".code-group")) {
        if (group.dataset.codeGroupReady) continue;
        const blocks = [...group.children].filter((child): child is HTMLElement =>
          child.classList.contains("expressive-code")
        );
        if (blocks.length < 2) continue;
        group.dataset.codeGroupReady = "true";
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
      }
    }
    return () => {
      themeObserver.disconnect();
      Fancybox.unbind("[data-fancybox]");
    };
  }, [activeHeadings, pathname]);
  useEffect(() => {
    const apply = (layout: string) => {
      const grid = document.getElementById("main-grid");
      const right = document.getElementById("right-sidebar");
      if (!grid) return;
      const gridMode = layout === "grid";
      grid.dataset.layoutMode = gridMode ? "grid" : "list";
      grid.style.gridTemplateColumns = gridMode ? "17.5rem minmax(0, 1fr)" : "";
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
      <div className="fixed right-4 bottom-4 z-40 flex flex-col gap-2 lg:right-5 lg:bottom-16">
        {siteConfig.toc.enable && siteConfig.toc.mobileTop && activeHeadings.length > 0 && (
          <button
            className="btn-card fixed top-16 right-4 z-40 flex h-11 w-11 items-center justify-center rounded-xl shadow-lg md:hidden"
            aria-label="Table of contents"
            onClick={() => setToc(!toc)}
          >
            <ListTree size={18} />
          </button>
        )}
        {siteConfig.toc.enable && siteConfig.toc.floating && activeHeadings.length > 0 && (
          <button
            className="btn-card hidden h-11 w-11 items-center justify-center rounded-xl shadow-lg md:flex"
            aria-label="Table of contents"
            onClick={() => setToc(!toc)}
          >
            <ListTree size={18} />
          </button>
        )}
        {top && (
          <button
            className="btn-card flex h-11 w-11 items-center justify-center rounded-xl shadow-lg"
            aria-label="Back to top"
            onClick={() => scrollTo({ top: 0, behavior: "smooth" })}
          >
            <ArrowUp size={18} />
          </button>
        )}
      </div>
      {toc && siteConfig.toc.enable && (
        <div className="card-base fixed inset-x-4 bottom-20 z-50 max-h-[55vh] overflow-y-auto p-4 shadow-2xl md:left-auto md:w-96">
          <h2 className="mb-3 font-bold">Table of Contents</h2>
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
      <Pio />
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

function Pio() {
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const frame = ref.current;
    if (!frame || !pioConfig.enable) return;
    const config = {
      model: {
        path: pioConfig.models?.[0] ?? "/pio/models/NOIR/noir.model3.json",
        tips: {
          welcomeMessage: Array.isArray(pioConfig.dialog?.welcome)
            ? pioConfig.dialog?.welcome
            : [pioConfig.dialog?.welcome ?? "Welcome!"],
        },
      },
      position: pioConfig.position === "right" ? "bottom-right" : "bottom-left",
      size: pioConfig.width ?? 280,
      transitionDuration: 1500,
      transitionType: "slide",
      _hideAbout: pioConfig.hideAboutMenu ?? true,
    };
    const send = () => frame.contentWindow?.postMessage({ type: "l2d-init", config }, "*");
    const message = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow) return;
      if (event.data?.type === "l2d-loaded") {
        frame.style.opacity = "1";
        frame.style.pointerEvents = "auto";
        frame.style.height = `${event.data.contentHeight || 500}px`;
      }
      if (event.data?.type === "l2d-action" && event.data.action === "home") location.href = "/";
    };
    frame.addEventListener("load", send);
    addEventListener("message", message);
    if (frame.contentDocument?.readyState === "complete") send();
    return () => {
      frame.removeEventListener("load", send);
      removeEventListener("message", message);
    };
  }, []);
  if (!pioConfig.enable) return null;
  return (
    <iframe
      ref={ref}
      id="l2d-iframe"
      title="Live2D assistant"
      src="/pio/live2d-host.html?v=4"
      className={`${pioConfig.hiddenOnMobile ? "hidden md:block" : "block"} fixed bottom-0 ${pioConfig.position === "right" ? "right-0" : "left-0"} z-[45] h-[600px] w-[280px] border-0 opacity-0 transition-opacity`}
      style={{ pointerEvents: "none" }}
    />
  );
}
