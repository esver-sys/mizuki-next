import type { ReactNode } from "react";
import { getAllPosts, toPostSummary } from "@/lib/content";
import type { MarkdownHeading } from "@/lib/content-types";
import { BANNER_HEIGHT } from "@/constants/constants";
import { Banner } from "./Banner";
import { Footer } from "./Footer";
import { FullscreenWallpaper } from "./FullscreenWallpaper";
import { Navbar } from "./Navbar";
import { Runtime } from "./Runtime";
import { LeftSidebar, RightSidebar } from "./Sidebar";

interface MainGridProps {
  children: ReactNode;
  home?: boolean;
  title?: string;
  date?: Date;
  category?: string;
  words?: number;
  headings?: MarkdownHeading[];
  wide?: boolean;
}

export async function MainGrid({
  children,
  home = false,
  title,
  date,
  category,
  words,
  headings = [],
  wide = false,
}: MainGridProps) {
  const posts = await getAllPosts();
  const summaries = posts.map(toPostSummary);
  return (
    <>
      <div className="top-gradient-highlight" />
      <FullscreenWallpaper />
      <div
        id="top-row"
        className="pointer-events-none relative z-50 mx-auto max-w-[var(--page-width)] px-0 md:px-4"
      >
        <div id="navbar-wrapper" className="pointer-events-auto sticky top-0">
          <Navbar posts={summaries} />
        </div>
      </div>
      <Banner
        home={home}
        title={title}
        date={date?.toISOString().slice(0, 10)}
        category={category}
        words={words}
      />
      <div
        className={`pointer-events-none absolute z-30 w-full ${home ? "" : "mobile-main-no-banner"}`}
        style={{ top: `${BANNER_HEIGHT}vh` }}
      >
        <div className="reading-layout pointer-events-auto relative mx-auto max-w-[var(--page-width)]">
          <div
            id="main-grid"
            data-layout-mode="list"
            className={`mobile-both-sidebar mx-auto grid w-full grid-cols-1 gap-4 px-2 transition duration-700 min-[1024px]:grid-cols-[15.5rem_minmax(0,1fr)] md:px-4 lg:grid-cols-[17.5rem_minmax(0,1fr)_17.5rem] ${wide ? "main-wide" : ""}`}
          >
            <LeftSidebar headings={headings} />
            <main
              id="swup-container"
              className="transition-main col-start-1 row-start-1 min-w-0 min-[1024px]:col-start-2 lg:col-start-2"
            >
              <div id="content-wrapper" className="page-enter transition-leaving min-w-0">
                {children}
                <div className="footer hidden lg:block">
                  <Footer />
                </div>
              </div>
            </main>
            <RightSidebar />
            <div className="footer col-span-full block lg:hidden">
              <Footer />
            </div>
          </div>
          <Runtime headings={headings} />
        </div>
      </div>
    </>
  );
}
