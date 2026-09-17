"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-8 text-center">
      <div className="card-base flex flex-col items-center gap-5 p-10">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--btn-regular-bg)] text-[var(--primary)]">
          <AlertTriangle size={30} />
        </div>
        <h1 className="text-2xl font-bold">Something went wrong</h1>
        <p className="text-50 max-w-md text-sm">
          An unexpected error occurred while rendering this page. Try again, or return to the
          homepage.
          {error.digest && <span className="mt-1 block">Error code: {error.digest}</span>}
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={reset}
            className="btn-regular inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium"
          >
            <RotateCcw size={16} />
            Try again
          </button>
          <Link
            href="/"
            className="btn-regular inline-flex items-center rounded-lg px-4 py-2 text-sm font-medium"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
