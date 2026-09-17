import sharp from "sharp";
import { profileConfig, siteConfig } from "@/config";
import { getPostByRoute } from "@/lib/content";

export const runtime = "nodejs";
export const revalidate = 3600;

function escapeXml(value: string) {
  return value.replace(
    /[<>&'\"]/g,
    (character) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '\"': "&quot;" })[character] ??
      character
  );
}

function wrapText(value: string, maxCharacters: number) {
  const characters = Array.from(value.trim());
  const lines: string[] = [];
  for (let index = 0; index < characters.length; index += maxCharacters)
    lines.push(characters.slice(index, index + maxCharacters).join(""));
  return lines.length ? lines : [""];
}

export async function GET(_: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const segments = [...slug];
  segments[segments.length - 1] = segments[segments.length - 1].replace(/\.png$/, "");
  const post = await getPostByRoute(segments);
  if (!post || post.data.draft || post.data.encrypted)
    return new Response("Not found", { status: 404 });
  const primary = `hsl(${siteConfig.themeColor.hue} 90% 65%)`;
  const titleLines = wrapText(post.data.title, 25).map(escapeXml);
  const descriptionLines = wrapText(post.data.description, 48).map(escapeXml);
  const titleLineHeight = 78;
  const descriptionLineHeight = 44;
  const descriptionGap = post.data.description ? 28 : 0;
  const contentHeight =
    titleLines.length * titleLineHeight +
    descriptionGap +
    (post.data.description ? descriptionLines.length * descriptionLineHeight : 0);
  const contentTop = Math.max(150, 330 - contentHeight / 2);
  const titleSvg = titleLines
    .map((line, index) => `<tspan x="96" dy="${index === 0 ? 0 : titleLineHeight}">${line}</tspan>`)
    .join("");
  const descriptionSvg = post.data.description
    ? descriptionLines
        .map(
          (line, index) =>
            `<tspan x="96" dy="${index === 0 ? 0 : descriptionLineHeight}">${line}</tspan>`
        )
        .join("")
    : "";
  const accentHeight = Math.max(72, titleLines.length * titleLineHeight - 8);
  const date = post.data.published.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="hsl(${siteConfig.themeColor.hue} 15% 12%)"/><text x="60" y="86" fill="hsl(${siteConfig.themeColor.hue} 12% 74%)" font-family="Arial, sans-serif" font-size="34">${escapeXml(siteConfig.title)}</text><rect x="60" y="${contentTop + 8}" width="10" height="${accentHeight}" rx="6" fill="${primary}"/><text x="96" y="${contentTop + 62}" fill="#f8fafc" font-family="Arial, sans-serif" font-size="68" font-weight="700">${titleSvg}</text>${post.data.description ? `<text x="96" y="${contentTop + titleLines.length * titleLineHeight + descriptionGap + 42}" fill="hsl(${siteConfig.themeColor.hue} 12% 74%)" font-family="Arial, sans-serif" font-size="30">${descriptionSvg}</text>` : ""}<text x="60" y="574" fill="#f8fafc" font-family="Arial, sans-serif" font-size="27">${escapeXml(profileConfig.name)}</text><text x="1140" y="574" text-anchor="end" fill="hsl(${siteConfig.themeColor.hue} 12% 74%)" font-family="Arial, sans-serif" font-size="26">${escapeXml(date)}</text></svg>`;
  const image = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(image, {
    headers: {
      "content-type": "image/png",
      "cache-control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
