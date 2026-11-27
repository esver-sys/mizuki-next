import Link from "next/link";
import { footerConfig, profileConfig, siteConfig } from "@/config";

export function Footer() {
  return (
    <footer className="col-span-full">
      <div className="mx-8 my-8 border-t border-dashed border-black/10 md:mx-20 lg:mx-32 lg:my-10 dark:border-white/15" />
      <div className="text-50 mb-20 flex flex-col items-center justify-center px-6 text-center text-sm lg:mb-12">
        <div className="mb-2">
          &copy; {new Date().getFullYear()} {profileConfig.name}. 保留所有权利。 /{" "}
          <Link className="link font-medium text-[var(--primary)]" href="/rss/">
            RSS
          </Link>{" "}
          /{" "}
          <Link className="link font-medium text-[var(--primary)]" href="/atom/">
            Atom
          </Link>{" "}
          /{" "}
          <Link className="link font-medium text-[var(--primary)]" href="/sitemap.xml">
            Sitemap
          </Link>
        </div>
        <div>
          Powered by{" "}
          <a
            className="link font-medium text-[var(--primary)]"
            href="https://nextjs.org"
            target="_blank"
            rel="noopener noreferrer"
          >
            Next.js
          </a>{" "}
          &amp;{" "}
          <a
            className="link font-medium text-[var(--primary)]"
            href="https://github.com/LyraVoid/Mizuki"
            target="_blank"
            rel="noopener noreferrer"
          >
            {siteConfig.title}
          </a>
          &nbsp; Version 9.0
        </div>
        {footerConfig.enable && footerConfig.customHtml && (
          <div className="mt-2" dangerouslySetInnerHTML={{ __html: footerConfig.customHtml }} />
        )}
      </div>
    </footer>
  );
}
