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
  workbench?: boolean;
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
  workbench = false,
}: MainGridProps) {
  const posts = await getAllPosts();
  const summaries = posts.map(toPostSummary);
  return (
    <>
      <div className="top-gradient-highlight" />
      <FullscreenWallpaper />
      <div
        id="top-row"
        className={`pointer-events-none relative z-50 mx-auto max-w-[var(--page-width)] px-0 md:px-4 ${workbench ? "workbench-top-row" : ""}`}
      >
        <div id="navbar-wrapper" className="pointer-events-auto sticky top-0">
          <Navbar posts={summaries} />
        </div>
      </div>
      {!workbench && (
        <Banner
          home={home}
          title={title}
          date={date?.toISOString().slice(0, 10)}
          category={category}
          words={words}
        />
      )}
      <div
        className={
          workbench
            ? "pointer-events-none relative z-30 w-full pt-20 md:pt-5"
            : `pointer-events-none absolute z-30 w-full ${home ? "" : "mobile-main-no-banner"}`
        }
        style={workbench ? undefined : { top: `${BANNER_HEIGHT}vh` }}
      >
        <div className="pointer-events-auto relative mx-auto max-w-[var(--page-width)]">
          <div
            id="main-grid"
            data-layout-mode="list"
            className={
              workbench
                ? "image-curve-site-grid mx-auto grid w-full grid-cols-1 gap-4 px-2 md:px-4"
                : `mobile-both-sidebar mx-auto grid w-full grid-cols-1 gap-4 px-2 transition duration-700 md:grid-cols-[17.5rem_1fr] md:px-4 lg:grid-cols-[17.5rem_1fr_17.5rem] ${wide ? "main-wide" : ""}`
            }
          >
            {!workbench && <LeftSidebar headings={headings} />}
            <main
              id="swup-container"
              className={
                workbench
                  ? "transition-main col-start-1 row-start-1 min-w-0"
                  : "transition-main col-start-1 row-start-1 min-w-0 md:col-start-2 lg:col-start-2"
              }
            >
              <div id="content-wrapper" className="page-enter transition-leaving">
                {children}
                <div className="footer hidden lg:block">
                  <Footer />
                </div>
              </div>
            </main>
            {!workbench && <RightSidebar />}
            <div className="footer col-span-full block lg:hidden">
              <Footer />
            </div>
          </div>
          <Runtime headings={headings} workbench={workbench} />
        </div>
      </div>
    </>
  );
}
