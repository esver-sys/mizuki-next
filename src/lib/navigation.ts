import { navBarConfig } from "@/config/navBarConfig";
import { siteConfig } from "@/config/siteConfig";
import { LinkPresets } from "@/constants/link-presets";
import { LinkPreset, type NavBarLink } from "@/types/config";

export interface ResolvedNavLink extends Omit<NavBarLink, "children"> {
  children?: ResolvedNavLink[];
}

const featureByUrl: Record<string, keyof typeof siteConfig.featurePages> = {
  "/anime/": "anime",
  "/diary/": "diary",
  "/friends/": "friends",
  "/projects/": "projects",
  "/skills/": "skills",
  "/timeline/": "timeline",
  "/albums/": "albums",
  "/devices/": "devices",
  "/ai-tools/": "aiTools",
  "/tools/": "tools",
  "/tools/video-converter/": "tools",
  "/tools/image-converter/": "tools",
  "/other/image-curve/": "imageCurve",
};

function resolve(items: (NavBarLink | LinkPreset)[]): ResolvedNavLink[] {
  return items.flatMap((item) => {
    const link = typeof item === "number" ? LinkPresets[item] : item;
    const feature = featureByUrl[link.url];
    if (feature && !siteConfig.featurePages[feature]) return [];
    const children = link.children ? resolve(link.children) : undefined;
    if (link.children && !children?.length) return [];
    return [{ ...link, children }];
  });
}

export const navigationLinks = resolve(navBarConfig.links);
