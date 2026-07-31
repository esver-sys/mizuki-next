import { navBarConfig, siteConfig } from "@/config";
import { LinkPreset, type NavBarLink } from "@/types/config";

export interface ResolvedNavLink extends Omit<NavBarLink, "children"> {
  children?: ResolvedNavLink[];
}

const presets: Record<LinkPreset, NavBarLink> = {
  [LinkPreset.Home]: { name: "Home", url: "/", icon: "material-symbols:home" },
  [LinkPreset.Archive]: { name: "Archive", url: "/archive/", icon: "material-symbols:archive" },
  [LinkPreset.About]: { name: "About", url: "/about/", icon: "material-symbols:person" },
  [LinkPreset.Friends]: { name: "Friends", url: "/friends/", icon: "material-symbols:group" },
  [LinkPreset.Anime]: { name: "Anime", url: "/anime/", icon: "material-symbols:movie" },
  [LinkPreset.Diary]: { name: "Diary", url: "/diary/", icon: "material-symbols:book" },
  [LinkPreset.Albums]: { name: "Gallery", url: "/albums/", icon: "material-symbols:photo-library" },
  [LinkPreset.Projects]: { name: "Projects", url: "/projects/", icon: "material-symbols:work" },
  [LinkPreset.Skills]: { name: "Skills", url: "/skills/", icon: "material-symbols:psychology" },
  [LinkPreset.Timeline]: { name: "Timeline", url: "/timeline/", icon: "material-symbols:timeline" },
  [LinkPreset.AITools]: { name: "AI Tools", url: "/ai-tools/", icon: "material-symbols:smart-toy" },
};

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
};

function resolve(items: (NavBarLink | LinkPreset)[]): ResolvedNavLink[] {
  return items.flatMap((item) => {
    const link = typeof item === "number" ? presets[item] : item;
    const feature = featureByUrl[link.url];
    if (feature && !siteConfig.featurePages[feature]) return [];
    const children = link.children ? resolve(link.children) : undefined;
    if (link.children && !children?.length) return [];
    return [{ ...link, children }];
  });
}

export const navigationLinks = resolve(navBarConfig.links);
