import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@/styles/main.css";
import "@/styles/mizuki-next.css";
import "@fancyapps/ui/dist/fancybox/fancybox.css";
import "katex/dist/katex.min.css";
import "highlight.js/styles/github-dark.css";
import { profileConfig, siteConfig } from "@/config";
import { MusicProvider } from "@/components/shell/MusicPlayer";

const url = new URL(siteConfig.siteURL);
const banner =
  typeof siteConfig.banner.src === "object" && !Array.isArray(siteConfig.banner.src)
    ? Array.isArray(siteConfig.banner.src.desktop)
      ? siteConfig.banner.src.desktop[0]
      : siteConfig.banner.src.desktop
    : Array.isArray(siteConfig.banner.src)
      ? siteConfig.banner.src[0]
      : siteConfig.banner.src;

export const metadata: Metadata = {
  metadataBase: url,
  title: {
    default: `${siteConfig.title} - ${siteConfig.subtitle}`,
    template: `%s - ${siteConfig.title}`,
  },
  description: siteConfig.subtitle,
  applicationName: siteConfig.title,
  authors: [{ name: profileConfig.name, url: siteConfig.siteURL }],
  creator: profileConfig.name,
  alternates: {
    canonical: "/",
    types: { "application/rss+xml": "/rss.xml", "application/atom+xml": "/atom.xml" },
  },
  openGraph: {
    type: "website",
    siteName: siteConfig.title,
    title: siteConfig.title,
    description: siteConfig.subtitle,
    url: "/",
    images: banner ? [{ url: banner }] : undefined,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.subtitle,
    images: banner ? [banner] : undefined,
  },
  icons: { icon: "/favicon/favicon.ico" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: `oklch(0.7 0.14 ${siteConfig.themeColor.hue})`,
  colorScheme: "light dark",
};

const init = `(function(){try{var mo=window.MutationObserver;if(mo){try{var probeNode=document.createTextNode('');var probeObserver=new mo(function(){});probeObserver.observe(probeNode,{characterData:true});probeObserver.disconnect()}catch(e){window.MutationObserver=undefined}}var d=document.documentElement;var t=localStorage.getItem('theme');var dark=t==='dark'||(!t&&matchMedia('(prefers-color-scheme:dark)').matches);d.classList.toggle('dark',dark);var h=localStorage.getItem('hue')||'${siteConfig.themeColor.hue}';d.style.setProperty('--hue',h);d.style.setProperty('--page-width','90rem');d.style.setProperty('--banner-height-extend','30vh');var m=localStorage.getItem('wallpaper-mode')||'${siteConfig.wallpaperMode.defaultMode}';addEventListener('DOMContentLoaded',function(){document.body.classList.toggle('no-banner-mode',m==='none');document.body.classList.toggle('wallpaper-transparent',m==='fullscreen'||m==='overlay')})}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang={siteConfig.lang.replace("_", "-")}
      suppressHydrationWarning
      data-waves-config-enabled={String(siteConfig.banner.waves?.enable ?? true)}
      data-waves-enabled={String(siteConfig.banner.waves?.enable ?? true)}
      data-banner-title-enabled={String(siteConfig.banner.homeText?.enable ?? true)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: init }} />
      </head>
      <body
        className={`enable-banner min-h-screen ${siteConfig.card?.border ? "enable-card-border" : ""}`}
      >
        <MusicProvider>{children}</MusicProvider>
      </body>
    </html>
  );
}
