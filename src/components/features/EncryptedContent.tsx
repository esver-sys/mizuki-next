"use client";

import { Fancybox } from "@fancyapps/ui";
import { FormEvent, useEffect, useState } from "react";
import { Eye, EyeOff, KeyRound, LockKeyhole } from "lucide-react";
const verifyPrefix = "MIZUKI-VERIFY:";

export function EncryptedContent({ payload, hint }: { payload: string; hint?: string }) {
  const [password, setPassword] = useState(""),
    [html, setHtml] = useState(""),
    [error, setError] = useState(""),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!html) return;
    const frame = requestAnimationFrame(() => Fancybox.bind("[data-fancybox]", {}));
    return () => cancelAnimationFrame(frame);
  }, [html]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const decoded = Uint8Array.from(atob(payload), (character) => character.charCodeAt(0));
      const salt = decoded.slice(0, 16),
        iv = decoded.slice(16, 28),
        tag = decoded.slice(28, 44),
        ciphertext = decoded.slice(44);
      const material = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(password),
        "PBKDF2",
        false,
        ["deriveKey"]
      );
      const key = await crypto.subtle.deriveKey(
        { name: "PBKDF2", salt, iterations: 100_000, hash: "SHA-256" },
        material,
        { name: "AES-GCM", length: 256 },
        false,
        ["decrypt"]
      );
      const combined = new Uint8Array(ciphertext.length + tag.length);
      combined.set(ciphertext);
      combined.set(tag, ciphertext.length);
      const plain = new TextDecoder().decode(
        await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, combined)
      );
      if (!plain.startsWith(verifyPrefix)) throw new Error("verify");
      setHtml(plain.slice(verifyPrefix.length));
    } catch {
      setError("Incorrect password. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  if (html)
    return (
      <div className="markdown-shell">
        <div className="custom-md" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    );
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
            aria-label="Post password"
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
