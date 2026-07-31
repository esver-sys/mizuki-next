import Link from "next/link";
import { Home, SearchX } from "lucide-react";
import { MainGrid } from "@/components/shell/MainGrid";

export default function NotFound() {
  return (
    <MainGrid title="404">
      <div className="card-base relative flex min-h-96 w-full flex-col items-center justify-center overflow-hidden px-9 py-12 text-center">
        <div className="mb-4 text-8xl font-bold text-[var(--primary)] opacity-20 md:text-9xl">
          404
        </div>
        <SearchX className="mb-6 text-[var(--primary)]" size={58} />
        <h1 className="text-90 mb-4 text-3xl font-bold md:text-4xl">Page Not Found</h1>
        <p className="text-75 mb-8 max-w-md text-lg">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--primary)] px-6 py-3 font-medium text-white transition hover:opacity-90"
        >
          <Home size={19} />
          Back to Home
        </Link>
      </div>
    </MainGrid>
  );
}
