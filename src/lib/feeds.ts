import sanitizeHtml from "sanitize-html";
import { profileConfig, siteConfig } from "@/config";
import { getAllPosts, renderMarkdown } from "./content";

function xml(value: string) {
  return value.replace(
    /[<>&"']/g,
    (character) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[character] ||
      character
  );
}

function absolute(value: string) {
  try {
    return new URL(value, siteConfig.siteURL).toString();
  } catch {
    return value;
  }
}

async function entries() {
  const posts = (await getAllPosts()).filter((post) => !post.data.draft && !post.data.encrypted);
  return Promise.all(
    posts.map(async (post) => {
      const rendered = await renderMarkdown(post.body, post);
      const content = sanitizeHtml(rendered.html, {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "figure", "figcaption"]),
        allowedAttributes: {
          ...sanitizeHtml.defaults.allowedAttributes,
          img: ["src", "alt", "title", "loading"],
          a: ["href", "target", "rel"],
        },
        transformTags: {
          img: (tagName, attribs) => ({
            tagName,
            attribs: { ...attribs, src: absolute(attribs.src || "") },
          }),
          a: (tagName, attribs) => ({
            tagName,
            attribs: { ...attribs, href: absolute(attribs.href || "") },
          }),
        },
      });
      return { post, content, url: absolute(post.url) };
    })
  );
}

export async function rssXml() {
  const items = await entries();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${xml(siteConfig.title)}</title>
    <link>${xml(siteConfig.siteURL)}</link>
    <description>${xml(siteConfig.subtitle || "No description")}</description>
    <language>${xml(siteConfig.lang)}</language>
${items
  .map(
    ({ post, content, url }) => `    <item>
      <title>${xml(post.data.title)}</title>
      <link>${xml(url)}</link>
      <guid isPermaLink="true">${xml(url)}</guid>
      <pubDate>${post.data.published.toUTCString()}</pubDate>
      <description>${xml(post.data.description || post.data.title)}</description>
      <content:encoded><![CDATA[${content.replaceAll("]]>", "]]&gt;")}]]></content:encoded>
    </item>`
  )
  .join("\n")}
  </channel>
</rss>`;
}

export async function atomXml() {
  const items = await entries();
  const updated = items.reduce(
    (latest, { post }) => Math.max(latest, (post.data.updated ?? post.data.published).getTime()),
    0
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${xml(siteConfig.title)}</title>
  <subtitle>${xml(siteConfig.subtitle || "No description")}</subtitle>
  <link href="${xml(siteConfig.siteURL)}" rel="alternate" type="text/html" />
  <link href="${xml(absolute("/atom.xml"))}" rel="self" type="application/atom+xml" />
  <id>${xml(siteConfig.siteURL)}</id>
  <updated>${new Date(updated || Date.now()).toISOString()}</updated>
  <author><name>${xml(profileConfig.name)}</name></author>
${items
  .map(
    ({ post, content, url }) => `  <entry>
    <title>${xml(post.data.title)}</title>
    <link href="${xml(url)}" rel="alternate" type="text/html" />
    <id>${xml(url)}</id>
    <published>${post.data.published.toISOString()}</published>
    <updated>${(post.data.updated ?? post.data.published).toISOString()}</updated>
    <summary>${xml(post.data.description || post.data.title)}</summary>
    <content type="html"><![CDATA[${content.replaceAll("]]>", "]]&gt;")}]]></content>
    ${post.data.category ? `<category term="${xml(post.data.category)}" />` : ""}
  </entry>`
  )
  .join("\n")}
</feed>`;
}
