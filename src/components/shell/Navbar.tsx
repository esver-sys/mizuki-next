"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Ref } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Grid2X2, List, Menu, Moon, Palette, Search, Sun, X } from "lucide-react";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import { fullscreenWallpaperConfig, siteConfig } from "@/config";
import type { PostSummary } from "@/lib/content-types";
import { navigationLinks } from "@/lib/navigation";
import { Icon } from "@/components/ui/Icon";
import { HueWheel } from "@/components/ui/HueWheel";
import { SiteImage } from "@/components/ui/SiteImage";

export function Navbar({ posts }: { posts: PostSummary[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const searchBtnRef = useRef<HTMLButtonElement>(null);
  const searchPanelRef = useRef<HTMLDivElement>(null);
  const settingsBtnRef = useRef<HTMLButtonElement>(null);
  const settingsPanelRef = useRef<HTMLDivElement>(null);
  const themeTimer = useRef<number | undefined>(undefined);
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);
  const [expandedMobileMenus, setExpandedMobileMenus] = useState<Record<string, boolean>>({});
  const [settings, setSettings] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");
  const home = pathname === "/";

  const toggleMobileSubmenu = useCallback((name: string) => {
    setExpandedMobileMenus((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  }, []);

  useEffect(() => {
    if (!menu) {
      setExpandedMobileMenus({});
    }
  }, [menu]);
  useEffect(() => () => window.clearTimeout(themeTimer.current), []);
  useEffect(() => {
    if (!search) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        searchPanelRef.current &&
        !searchPanelRef.current.contains(target) &&
        searchBtnRef.current &&
        !searchBtnRef.current.contains(target)
      ) {
        setSearch(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSearch(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [search]);

  useEffect(() => {
    if (!settings) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        settingsPanelRef.current &&
        !settingsPanelRef.current.contains(target) &&
        settingsBtnRef.current &&
        !settingsBtnRef.current.contains(target)
      ) {
        setSettings(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSettings(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [settings]);
  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const nextDark =
      stored === "dark" || (!stored && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", nextDark);
    setDark(nextDark);
  }, []);
  useEffect(() => {
    const handler = () => root.current?.classList.toggle("scrolled", !home || scrollY > 50);
    handler();
    addEventListener("scroll", handler, { passive: true });
    return () => removeEventListener("scroll", handler);
  }, [home]);
  const results = useMemo(() => {
    const term = query.toLowerCase().trim();
    if (!term) return [];
    return posts
      .filter((post) =>
        `${post.data.title} ${post.data.description} ${post.data.tags.join(" ")}`
          .toLowerCase()
          .includes(term)
      )
      .slice(0, 8);
  }, [posts, query]);
  const toggleTheme = () => {
    const value = !dark;
    const update = () => {
      document.documentElement.classList.add("is-theme-transitioning");
      document.documentElement.classList.toggle("dark", value);
      localStorage.setItem("theme", value ? "dark" : "light");
      setDark(value);
      themeTimer.current = window.setTimeout(
        () => document.documentElement.classList.remove("is-theme-transitioning"),
        350
      );
    };
    if ("startViewTransition" in document)
      (
        document as Document & { startViewTransition: (fn: () => void) => void }
      ).startViewTransition(update);
    else update();
  };
  return (
    <div
      id="navbar"
      ref={root}
      className="group onload-animation z-50"
      data-transparent-mode={siteConfig.banner.navbar?.transparentMode ?? "semi"}
      data-is-home={home}
    >
      <div className="mx-auto flex h-[4.5rem] max-w-[var(--page-width)] items-center justify-between gap-1 !overflow-visible px-2.5 min-[1024px]:gap-2 min-[1024px]:px-4 md:px-3">
        <Link
          href="/"
          className="btn-plain scale-animation flex h-10 shrink-0 items-center rounded-lg px-2.5 font-bold whitespace-nowrap active:scale-95 min-[1024px]:px-5"
        >
          <SiteImage
            src={`/${siteConfig.navbarTitle?.icon ?? "assets/home/home.webp"}`}
            alt=""
            width={28}
            height={28}
            className="mr-1.5 h-6 w-6 shrink-0 object-contain min-[1024px]:mr-2 min-[1024px]:h-7 min-[1024px]:w-7"
          />
          <span>{siteConfig.navbarTitle?.text ?? siteConfig.title}</span>
        </Link>
        <nav
          className="hidden min-w-0 items-center gap-0.5 min-[1024px]:gap-1 md:flex"
          aria-label="Primary navigation"
        >
          {navigationLinks.map((link) => (
            <div className="dropdown-container group relative" key={`${link.name}-${link.url}`}>
              {link.children?.length ? (
                <button
                  type="button"
                  className="btn-plain scale-animation flex h-10 shrink-0 items-center rounded-lg px-2.5 text-sm font-bold whitespace-nowrap min-[1024px]:h-11 min-[1024px]:px-4 min-[1024px]:text-base"
                >
                  <Icon
                    icon={link.icon ?? "material-symbols:link"}
                    className="mr-1.5 shrink-0 min-[1024px]:mr-2"
                  />
                  <span>{link.name}</span>
                  <Icon
                    icon="material-symbols:keyboard-arrow-down-rounded"
                    className="dropdown-arrow ml-0.5 shrink-0 text-lg min-[1024px]:ml-1 min-[1024px]:text-xl"
                  />
                </button>
              ) : (
                <Link
                  href={link.url}
                  className="btn-plain scale-animation flex h-10 shrink-0 items-center rounded-lg px-2.5 text-sm font-bold whitespace-nowrap min-[1024px]:h-11 min-[1024px]:px-4 min-[1024px]:text-base"
                >
                  <Icon
                    icon={link.icon ?? "material-symbols:link"}
                    className="mr-1.5 shrink-0 min-[1024px]:mr-2"
                  />
                  <span>{link.name}</span>
                </Link>
              )}
              {link.children?.length ? (
                <div className="dropdown-menu">
                  <div className="dropdown-content">
                    {link.children.map((child) => (
                      <Link
                        key={`${child.name}-${child.url}`}
                        href={child.url}
                        target={child.external ? "_blank" : undefined}
                        rel={child.external ? "noopener noreferrer" : undefined}
                        className="dropdown-item whitespace-nowrap"
                      >
                        <span className="flex items-center">
                          <Icon
                            icon={child.icon ?? "material-symbols:link"}
                            className="mr-2 shrink-0"
                          />
                          {child.name}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-0.5 min-[1024px]:gap-1">
          <button
            ref={searchBtnRef}
            className="btn-plain scale-animation h-10 w-10 rounded-lg min-[1024px]:h-11 min-[1024px]:w-11"
            aria-label={i18n(I18nKey.search)}
            onClick={() => {
              setSearch(!search);
              setMenu(false);
              setSettings(false);
            }}
          >
            <Search size={20} />
          </button>
          {(siteConfig.themeColor.fixed === false ||
            (fullscreenWallpaperConfig.enable && fullscreenWallpaperConfig.switchable !== false) ||
            (siteConfig.postListLayout.enable && siteConfig.postListLayout.allowSwitch)) && (
            <button
              ref={settingsBtnRef}
              className="btn-plain scale-animation h-10 w-10 rounded-lg min-[1024px]:h-11 min-[1024px]:w-11"
              aria-label={i18n(I18nKey.displaySettings)}
              onClick={() => {
                setSettings(!settings);
                setMenu(false);
                setSearch(false);
              }}
            >
              <Palette size={20} />
            </button>
          )}
          <button
            className="btn-plain scale-animation h-10 w-10 rounded-lg min-[1024px]:h-11 min-[1024px]:w-11"
            aria-label={dark ? "Use light theme" : "Use dark theme"}
            onClick={toggleTheme}
          >
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button
            className="btn-plain scale-animation h-10 w-10 rounded-lg md:hidden"
            aria-label={i18n(I18nKey.more)}
            onClick={() => {
              setMenu(!menu);
              setSearch(false);
              setSettings(false);
            }}
          >
            {menu ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {search && (
          <div
            id="search-panel"
            ref={searchPanelRef}
            className="float-panel absolute top-[4.75rem] right-4 z-50 w-[min(28rem,calc(100vw-2rem))] p-3"
          >
            <label className="sr-only" htmlFor="site-search">
              {i18n(I18nKey.search)}
            </label>
            <input
              id="site-search"
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={i18n(I18nKey.searchPlaceholder)}
              className="w-full rounded-lg bg-[var(--btn-regular-bg)] px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
            <div className="mt-2 max-h-80 overflow-y-auto">
              {results.map((post) => (
                <button
                  key={post.slug}
                  className="btn-plain block w-full rounded-lg px-3 py-2 text-left"
                  onClick={() => {
                    setSearch(false);
                    router.push(post.url);
                  }}
                >
                  {post.data.title}
                  <span className="text-50 block text-xs">{post.data.description}</span>
                </button>
              ))}
              {query && !results.length && (
                <p className="text-50 p-4 text-center">{i18n(I18nKey.searchNoResults)}</p>
              )}
            </div>
          </div>
        )}
        {settings && <SettingsPanel ref={settingsPanelRef} onClose={() => setSettings(false)} />}
        {menu && (
          <div
            id="nav-menu-panel"
            className="float-panel absolute top-[4.75rem] right-4 z-50 w-[min(24rem,calc(100vw-2rem))] p-3 md:hidden"
          >
            {navigationLinks.map((link) => {
              const hasChildren = Boolean(link.children?.length);
              const isExpanded = Boolean(expandedMobileMenus[link.name]);

              return (
                <div key={link.name} className="py-0.5">
                  {hasChildren ? (
                    <button
                      type="button"
                      className="btn-plain flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left font-bold"
                      onClick={() => toggleMobileSubmenu(link.name)}
                      aria-expanded={isExpanded}
                    >
                      <span className="flex items-center">
                        <Icon
                          icon={link.icon ?? "material-symbols:link"}
                          className="mr-3 text-lg"
                        />
                        <span>{link.name}</span>
                      </span>
                      <Icon
                        icon="material-symbols:keyboard-arrow-down-rounded"
                        className={`text-xl transition-transform duration-200 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  ) : (
                    <Link
                      href={link.url}
                      target={link.external ? "_blank" : undefined}
                      rel={link.external ? "noopener noreferrer" : undefined}
                      className="btn-plain flex w-full items-center justify-start rounded-lg px-3 py-2.5 text-left font-bold"
                      onClick={() => setMenu(false)}
                    >
                      <Icon icon={link.icon ?? "material-symbols:link"} className="mr-3 text-lg" />
                      <span>{link.name}</span>
                    </Link>
                  )}

                  {hasChildren && link.children && (
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-in-out ${
                        isExpanded
                          ? "my-1 grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="ml-3 space-y-1 overflow-hidden border-l-2 border-(--line-color) pl-4">
                        {link.children.map((child) => (
                          <Link
                            key={`${child.name}-${child.url}`}
                            href={child.url}
                            target={child.external ? "_blank" : undefined}
                            rel={child.external ? "noopener noreferrer" : undefined}
                            className="btn-plain flex items-center justify-start rounded-lg px-3 py-2 text-left text-sm font-medium"
                            onClick={() => setMenu(false)}
                          >
                            <Icon
                              icon={child.icon ?? "material-symbols:link"}
                              className="mr-3 text-base"
                            />
                            <span>{child.name}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function SettingsPanel({ onClose, ref }: { onClose: () => void; ref: Ref<HTMLDivElement> }) {
  const [hue, setHue] = useState(siteConfig.themeColor.hue);
  const [mode, setMode] = useState(siteConfig.wallpaperMode.defaultMode);
  const [layout, setLayout] = useState(siteConfig.postListLayout.defaultMode);
  const applyMode = useCallback((value: string) => {
    setMode(value as typeof mode);
    localStorage.setItem("wallpaper-mode", value);
    document.body.classList.toggle("no-banner-mode", value === "none");
    document.body.classList.toggle(
      "wallpaper-transparent",
      value === "fullscreen" || value === "overlay"
    );
    document.body.classList.toggle("fullscreen-banner", value === "fullscreen");
    const overlay = value === "overlay";
    document.documentElement.style.setProperty(
      "--wallpaper-opacity",
      String(
        overlay
          ? (fullscreenWallpaperConfig.overlay?.opacity ?? 0.8)
          : (fullscreenWallpaperConfig.opacity ?? 0.8)
      )
    );
    document.documentElement.style.setProperty(
      "--wallpaper-blur",
      `${overlay ? (fullscreenWallpaperConfig.overlay?.blur ?? 0) : (fullscreenWallpaperConfig.blur ?? 0)}px`
    );
    document.documentElement.style.setProperty(
      "--card-transparent-opacity",
      String(overlay ? (fullscreenWallpaperConfig.overlay?.cardOpacity ?? 0.8) : 1)
    );
  }, []);
  const applyLayout = useCallback((value: "list" | "grid") => {
    setLayout(value);
    localStorage.setItem("postListLayout", value);
    window.dispatchEvent(new CustomEvent("layoutChange", { detail: { layout: value } }));
  }, []);
  useEffect(() => {
    const storedHue = Number(localStorage.getItem("hue"));
    const storedMode = localStorage.getItem("wallpaper-mode");
    if (Number.isFinite(storedHue) && storedHue >= 0) {
      setHue(storedHue);
      document.documentElement.style.setProperty("--hue", String(storedHue));
    }
    if (storedMode) applyMode(storedMode);
    const storedLayout = localStorage.getItem("postListLayout");
    if (storedLayout === "list" || storedLayout === "grid") applyLayout(storedLayout);
  }, [applyLayout, applyMode]);
  return (
    <div
      ref={ref}
      id="display-setting"
      className="float-panel absolute top-[4.75rem] right-4 z-50 w-[min(22rem,calc(100vw-2rem))] p-5"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-bold">{i18n(I18nKey.displaySettings)}</h2>
        <button
          className="btn-plain h-8 w-8 rounded-lg"
          onClick={onClose}
          aria-label={i18n(I18nKey.announcementClose)}
        >
          <X size={16} />
        </button>
      </div>
      {!siteConfig.themeColor.fixed && (
        <>
          <label className="block text-sm font-medium">{i18n(I18nKey.themeColor)}</label>
          <div className="mt-3 flex justify-center">
            <HueWheel
              value={hue}
              onChange={(value) => {
                setHue(value);
                document.documentElement.style.setProperty("--hue", String(value));
                localStorage.setItem("hue", String(value));
              }}
            />
          </div>
        </>
      )}
      {fullscreenWallpaperConfig.enable && fullscreenWallpaperConfig.switchable !== false && (
        <>
          <label className="mt-5 block text-sm font-medium">
            {i18n(I18nKey.wallpaperSettings)}
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {[
              ["banner", i18n(I18nKey.wallpaperBanner)],
              ["fullscreen", i18n(I18nKey.wallpaperFullscreen)],
              ["overlay", i18n(I18nKey.wallpaperFullscreen)],
              ["none", i18n(I18nKey.wallpaperNone)],
            ].map(([value, label]) => (
              <button
                key={value}
                className={`rounded-lg px-2 py-2 text-xs font-medium ${mode === value ? "bg-[var(--primary)] text-white" : "btn-regular"}`}
                onClick={() => applyMode(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
      {siteConfig.postListLayout.enable && siteConfig.postListLayout.allowSwitch && (
        <>
          <label className="mt-5 block text-sm font-medium">{i18n(I18nKey.postListLayout)}</label>
          <div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Post layout">
            <button
              type="button"
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm ${layout === "list" ? "bg-[var(--primary)] text-white" : "btn-regular"}`}
              aria-pressed={layout === "list"}
              onClick={() => applyLayout("list")}
            >
              <List size={16} />
              {i18n(I18nKey.postListLayoutList)}
            </button>
            <button
              type="button"
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm ${layout === "grid" ? "bg-[var(--primary)] text-white" : "btn-regular"}`}
              aria-pressed={layout === "grid"}
              onClick={() => applyLayout("grid")}
            >
              <Grid2X2 size={16} />
              {i18n(I18nKey.postListLayoutGrid)}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
