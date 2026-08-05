"use client";

import { Fancybox } from "@fancyapps/ui";
import { FormEvent, useEffect, useState } from "react";
import { Eye, EyeOff, KeyRound, LockKeyhole } from "lucide-react";
import type { MarkdownHeading } from "@/lib/content-types";

interface UnlockResponse {
  html: string;
  headings: MarkdownHeading[];
}

export function PasswordPrompt({
  endpoint,
  hint,
  onUnlock,
}: {
  endpoint: string;
  hint?: string;
  onUnlock: (payload: unknown) => boolean;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ password }),
      });
      if (!response.ok) throw new Error("unlock failed");
      if (!onUnlock(await response.json())) throw new Error("invalid response");
      setPassword("");
    } catch {
      setError("Incorrect password. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card-base flex min-h-80 flex-col items-center justify-center p-8 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--btn-regular-bg)] text-[var(--primary)]">
        <LockKeyhole size={30} />
      </div>
      <h2 className="mb-2 text-2xl font-bold">Password Protected</h2>
      <p className="text-50 mb-6">
        Enter the password to view this content.
        {hint && <span className="mt-1 block">Hint: {hint}</span>}
      </p>
      <form onSubmit={submit} className="w-full max-w-sm">
        <div className="relative">
          <KeyRound className="text-50 absolute top-3.5 left-3" size={18} />
          <input
            aria-label="Content password"
            autoComplete="current-password"
            type={show ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-xl bg-[var(--btn-regular-bg)] py-3 pr-12 pl-10 outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="btn-plain absolute top-2 right-2 h-8 w-8 rounded-lg"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
        {error && (
          <p className="mt-2 text-sm text-red-500" role="alert">
            {error}
          </p>
        )}
        <button
          disabled={busy || !password}
          className="mt-4 w-full rounded-xl bg-[var(--primary)] px-4 py-3 font-bold text-white disabled:opacity-50"
        >
          {busy ? "Unlocking..." : "Unlock"}
        </button>
      </form>
    </div>
  );
}

export function EncryptedContent({ endpoint, hint }: { endpoint: string; hint?: string }) {
  const [content, setContent] = useState<UnlockResponse | null>(null);
  useEffect(() => {
    if (!content) return;
    Fancybox.bind("[data-fancybox]", {});
    window.dispatchEvent(new CustomEvent("post:unlocked", { detail: content.headings }));
    return () => Fancybox.unbind("[data-fancybox]");
  }, [content]);
  if (content)
    return (
      <div className="markdown-shell">
        <div className="custom-md" dangerouslySetInnerHTML={{ __html: content.html }} />
      </div>
    );
  return (
    <PasswordPrompt
      endpoint={endpoint}
      hint={hint}
      onUnlock={(payload) => {
        if (!payload || typeof payload !== "object") return false;
        const unlocked = payload as UnlockResponse;
        if (typeof unlocked.html !== "string" || !Array.isArray(unlocked.headings)) return false;
        setContent(unlocked);
        return true;
      }}
    />
  );
}
