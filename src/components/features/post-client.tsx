"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Share2 } from "lucide-react";
import type { CommentConfig } from "@/types/config";

export function ShareButton({ title, url }: { title: string; url: string }) {
  const [done, setDone] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title, url });
      else await navigator.clipboard.writeText(url);
      setDone(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setDone(false), 1600);
    } catch {}
  };
  return (
    <button
      className="btn-regular mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium"
      onClick={share}
    >
      {done ? <Check size={16} /> : <Share2 size={16} />}
      {done ? "Link copied" : "Share"}
    </button>
  );
}

export function Comments({ path, config }: { path: string; config: CommentConfig }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!config.enable || !root.current) return;
    const mount = root.current;
    const loaded = new Set<HTMLScriptElement>();
    const addScript = (script: HTMLScriptElement) => {
      loaded.add(script);
      document.body.append(script);
    };
    if (config.system === "giscus" && config.giscus) {
      const script = document.createElement("script");
      Object.assign(script, {
        src: "https://giscus.app/client.js",
        async: true,
        crossOrigin: "anonymous",
      });
      for (const [key, value] of Object.entries(config.giscus))
        script.setAttribute(
          `data-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`,
          value
        );
      // giscus renders its iframe into the container; clear both on unmount or re-run.
      mount.append(script);
      loaded.add(script);
    }
    if (config.system === "twikoo" && config.twikoo) {
      const script = document.createElement("script");
      script.src = "/assets/js/twikoo.all.min.js";
      script.onload = () =>
        (window as Window & { twikoo?: { init: (options: unknown) => void } }).twikoo?.init({
          envId: config.twikoo?.envId,
          el: mount,
          path,
          lang: config.twikoo?.lang,
        });
      addScript(script);
    }
    return () => {
      for (const script of loaded) script.remove();
      mount.textContent = "";
    };
  }, [config, path]);
  if (!config.enable) return null;
  return (
    <section className="card-base mt-4 p-6 sm:p-9">
      <h2 className="mb-5 text-xl font-bold">Comments</h2>
      <div ref={root} />
    </section>
  );
}
