import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import "@/styles/main.css";
import "@/styles/mizuki-next.css";
import "@fancyapps/ui/dist/fancybox/fancybox.css";
import "katex/dist/katex.min.css";
import "highlight.js/styles/github-dark.css";
import {
  expressiveCodeConfig,
  fullscreenWallpaperConfig,
  profileConfig,
  siteConfig,
} from "@/config";
import { MusicProvider } from "@/components/shell/MusicPlayer";
import { PageProgress } from "@/components/shell/PageProgress";
import { BANNER_HEIGHT_EXTEND, PAGE_WIDTH } from "@/constants/constants";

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
  icons: {
    icon: siteConfig.favicon.length
      ? siteConfig.favicon.map(({ src, sizes, theme }) => ({
          url: src,
          sizes,
          media: theme ? `(prefers-color-scheme: ${theme})` : undefined,
        }))
      : "/favicon/favicon.ico",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: `oklch(0.7 0.14 ${siteConfig.themeColor.hue})`,
  colorScheme: "light dark",
};

const wallpaper = JSON.stringify({
  fullscreen: {
    opacity: fullscreenWallpaperConfig.opacity ?? 0.8,
    blur: fullscreenWallpaperConfig.blur ?? 0,
  },
  overlay: {
    opacity: fullscreenWallpaperConfig.overlay?.opacity ?? 0.8,
    blur: fullscreenWallpaperConfig.overlay?.blur ?? 0,
    cardOpacity: fullscreenWallpaperConfig.overlay?.cardOpacity ?? 0.8,
  },
});

const init = `(function(){try{var mo=window.MutationObserver;if(mo){try{var probeNode=document.createTextNode('');var probeObserver=new mo(function(){});probeObserver.observe(probeNode,{characterData:true});probeObserver.disconnect()}catch(e){window.MutationObserver=undefined}}var d=document.documentElement;var t=localStorage.getItem('theme');var dark=t==='dark'||(!t&&matchMedia('(prefers-color-scheme:dark)').matches);d.classList.toggle('dark',dark);d.style.setProperty('--hue',localStorage.getItem('hue')||'${siteConfig.themeColor.hue}');d.style.setProperty('--page-width','${PAGE_WIDTH}rem');d.style.setProperty('--banner-height-extend','${BANNER_HEIGHT_EXTEND}vh');var w=${wallpaper};var m=localStorage.getItem('wallpaper-mode')||'${siteConfig.wallpaperMode.defaultMode}';function applyWallpaper(mode){document.body.classList.toggle('no-banner-mode',mode==='none');document.body.classList.toggle('wallpaper-transparent',mode==='fullscreen'||mode==='overlay');document.body.classList.toggle('fullscreen-banner',mode==='fullscreen');var current=mode==='overlay'?w.overlay:w.fullscreen;d.style.setProperty('--wallpaper-opacity',String(current.opacity));d.style.setProperty('--wallpaper-blur',current.blur+'px');d.style.setProperty('--card-transparent-opacity',String(mode==='overlay'?w.overlay.cardOpacity:1));}applyWallpaper(m);var enabled=${Boolean(siteConfig.pageScaling?.enable)};var target=${siteConfig.pageScaling?.targetWidth ?? 0};function scale(){var value=enabled&&target&&innerWidth>=768?Math.max(.5,Math.min(1,innerWidth/target)):1;d.style.setProperty('--page-scale',String(value));d.dataset.pageScaling=enabled?'true':'false';}scale();addEventListener('resize',scale,{passive:true})}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang={siteConfig.lang.replace("_", "-")}
      suppressHydrationWarning
      data-waves-config-enabled={String(siteConfig.banner.waves?.enable ?? true)}
      data-waves-enabled={String(siteConfig.banner.waves?.enable ?? true)}
      data-banner-title-enabled={String(siteConfig.banner.homeText?.enable ?? true)}
      data-code-hide-during-transition={String(
        expressiveCodeConfig.hideDuringThemeTransition ?? true
      )}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: init }} />
      </head>
      <body
        className={`enable-banner min-h-screen ${siteConfig.card?.border ? "enable-card-border" : ""}`}
        data-tag-style={siteConfig.tagStyle?.useNewStyle ? "new" : "classic"}
      >
        <MusicProvider>
          <PageProgress />
          {children}
        </MusicProvider>
        {siteConfig.thirdPartyAnalytics?.enable && siteConfig.thirdPartyAnalytics.clarityId && (
          <Script id="microsoft-clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window,document,"clarity","script","${siteConfig.thirdPartyAnalytics.clarityId}");`}
          </Script>
        )}
      </body>
    </html>
  );
}
