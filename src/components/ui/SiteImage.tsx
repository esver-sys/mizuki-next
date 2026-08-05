import Image, { type ImageProps } from "next/image";
import { siteConfig } from "@/config";

function noReferrer(src: ImageProps["src"]) {
  if (typeof src !== "string" || !/^https?:\/\//.test(src)) return false;
  const hostname = new URL(src).hostname;
  return (siteConfig.imageOptimization?.noReferrerDomains || []).some((pattern) => {
    const normalized = pattern.toLowerCase();
    return normalized.startsWith("*.")
      ? hostname.endsWith(normalized.slice(1))
      : hostname === normalized;
  });
}

export function SiteImage({ quality, ...props }: ImageProps) {
  return (
    // The wrapper forwards ImageProps, including the required alt attribute.
    // eslint-disable-next-line jsx-a11y/alt-text
    <Image
      {...props}
      quality={quality ?? siteConfig.imageOptimization?.quality}
      referrerPolicy={noReferrer(props.src) ? "no-referrer" : undefined}
    />
  );
}
