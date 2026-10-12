import { h } from "hastscript";
import GithubSlugger from "github-slugger";
import type { Element, Properties, Root as HastRoot } from "hast";
import type { Code, Root as MdastRoot } from "mdast";
import type { Data, Node, Parent } from "unist";
import { visit } from "unist-util-visit";
import type { ExpressiveCodeConfig, MarkdownEnhancementConfig } from "@/types/config";
import type { PostEntry } from "./content-types";
import { injectPlantUmlTheme, plantUmlUrl } from "./plantuml";

const admonitions = new Set([
  "note",
  "tip",
  "important",
  "warning",
  "caution",
  "info",
  "abstract",
  "summary",
  "tldr",
  "todo",
  "hint",
  "success",
  "check",
  "done",
  "question",
  "help",
  "faq",
  "attention",
  "failure",
  "fail",
  "missing",
  "danger",
  "error",
  "bug",
  "example",
  "quote",
  "cite",
]);

const admonitionClass: Record<string, string> = {
  tip: "tip",
  hint: "tip",
  success: "tip",
  check: "tip",
  done: "tip",
  important: "important",
  question: "important",
  help: "important",
  faq: "important",
  warning: "warning",
  attention: "warning",
  caution: "caution",
  failure: "caution",
  fail: "caution",
  missing: "caution",
  danger: "caution",
  error: "caution",
  bug: "caution",
};

interface DirectiveNode extends Parent {
  type: "containerDirective" | "leafDirective" | "textDirective";
  name: string;
  attributes?: Record<string, string | null | undefined>;
  label?: string;
  data?: Data;
}

function isDirectiveNode(node: Node): node is DirectiveNode {
  return (
    node.type === "containerDirective" ||
    node.type === "leafDirective" ||
    node.type === "textDirective"
  );
}

function hasClass(node: Element, className: string) {
  const classes = node.properties.className;
  return Array.isArray(classes) && classes.includes(className);
}

export function remarkMizukiDirectives(options: Pick<ExpressiveCodeConfig, "codeGroup">) {
  return (tree: MdastRoot) => {
    visit(tree, (node) => {
      if (!isDirectiveNode(node)) return;
      node.data ??= {};
      node.attributes ??= {};

      if (admonitions.has(node.name)) {
        const kind = admonitionClass[node.name] ?? "note";
        node.data.hName = "blockquote";
        node.data.hProperties = {
          className: ["admonition", `bdm-${kind}`],
          "data-admonition-title": node.attributes.title ?? node.label ?? node.name.toUpperCase(),
        };
        return;
      }

      if (node.name === "grid") {
        node.data.hName = "div";
        node.data.hProperties = {
          className: ["image-grid"],
          "data-columns": String(node.attributes.columns ?? 3),
          "data-aspect": String(node.attributes.aspect ?? "16/10"),
          "data-fit": node.attributes.fit === "contain" ? "contain" : "cover",
        };
        return;
      }

      if (node.name === "github" && typeof node.attributes.repo === "string") {
        const repo = node.attributes.repo;
        node.data.hName = "a";
        node.data.hProperties = {
          className: ["card-github", "no-styling"],
          href: `https://github.com/${repo}`,
          target: "_blank",
          rel: ["noopener", "noreferrer", "nofollow"],
          "data-repo": repo,
        };
        node.children = [{ type: "text", value: repo }];
        return;
      }

      if (node.name === "code-group" && options.codeGroup.enable) {
        node.data.hName = "div";
        node.data.hProperties = { className: ["code-group"] };
        return;
      }

      const properties = Object.fromEntries(
        Object.entries(node.attributes).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string"
        )
      );
      const element = h(node.name, properties as Properties);
      node.data.hName = element.tagName;
      node.data.hProperties = element.properties;
    });
  };
}

function paragraphImageCount(node: { type?: string; children?: unknown[] }) {
  if (node.type !== "paragraph") return 0;
  let count = 0;
  for (const child of node.children ?? []) {
    if (!child || typeof child !== "object") return 0;
    const value = child as { type?: string; value?: string; children?: { type?: string }[] };
    if (value.type === "text" && !value.value?.trim()) continue;
    if (value.type === "image") {
      count++;
      continue;
    }
    if (
      value.type === "link" &&
      value.children?.length === 1 &&
      value.children[0].type === "image"
    ) {
      count++;
      continue;
    }
    return 0;
  }
  return count;
}

export function remarkAutoImageGrid(options: MarkdownEnhancementConfig["autoImageGrid"]) {
  return (tree: MdastRoot) => {
    if (!options.enable) return;
    const children = tree.children;
    const output: typeof children = [];
    for (let index = 0; index < children.length;) {
      const run: typeof children = [];
      let imageCount = 0;
      let cursor = index;
      while (cursor < children.length) {
        const count = paragraphImageCount(children[cursor]);
        if (!count) break;
        run.push(children[cursor]);
        imageCount += count;
        cursor++;
      }
      if (imageCount >= options.minImages) {
        output.push({
          type: "containerDirective",
          name: "grid",
          attributes: { columns: String(Math.min(imageCount, options.maxColumns)) },
          children: run,
        } as never);
        index = cursor;
      } else {
        output.push(children[index]);
        index++;
      }
    }
    tree.children = output;
  };
}

export function remarkWikiLinks(posts: PostEntry[]) {
  return (tree: MdastRoot) => {
    visit(tree, "text", (node, index, parent) => {
      if (index == null || !parent || parent.type === "link" || parent.type === "linkReference")
        return;
      const matches = [...node.value.matchAll(/\[\[([^\]\n]+)\]\]/g)];
      if (!matches.length) return;
      const replacements: unknown[] = [];
      let cursor = 0;
      for (const match of matches) {
        const raw = match[1].trim();
        const [targetPart, labelPart] = raw.split("|", 2);
        const [target, anchor] = targetPart.trim().split("#", 2);
        const post = posts.find(
          (item) =>
            item.slug === target ||
            item.data.alias === target ||
            item.data.title === target ||
            item.url.replace(/^\/posts\//, "").replace(/^\/|\/$/g, "") === target
        );
        if (!post) continue;
        if (match.index! > cursor)
          replacements.push({ type: "text", value: node.value.slice(cursor, match.index) });
        const anchorSlug = anchor ? new GithubSlugger().slug(anchor.trim()) : "";
        replacements.push({
          type: "link",
          url: `${post.url}${anchorSlug ? `#${anchorSlug}` : ""}`,
          children: [{ type: "text", value: labelPart?.trim() || post.data.title }],
        });
        cursor = match.index! + match[0].length;
      }
      if (!replacements.length) return;
      if (cursor < node.value.length)
        replacements.push({ type: "text", value: node.value.slice(cursor) });
      parent.children.splice(index, 1, ...(replacements as never[]));
    });
  };
}

export function remarkDiagrams(options: MarkdownEnhancementConfig["plantuml"]) {
  return (tree: MdastRoot) => {
    visit(tree, "code", (node: Code) => {
      const language = String(node.lang ?? "").toLowerCase();
      if (language === "mermaid") {
        node.data = {
          hName: "div",
          hProperties: { className: ["mermaid"], "data-mermaid-code": node.value },
          hChildren: [{ type: "text", value: node.value }],
        };
      }
      if (language === "plantuml" && options.enable) {
        const source = String(node.value ?? "");
        const lightUrl = plantUmlUrl(
          injectPlantUmlTheme(source, options.lightTheme),
          options.server
        );
        const darkUrl = plantUmlUrl(injectPlantUmlTheme(source, options.darkTheme), options.server);
        node.data = {
          hName: "figure",
          hProperties: { className: ["plantuml"] },
          hChildren: [
            {
              type: "element",
              tagName: "img",
              properties: {
                src: lightUrl,
                alt: "PlantUML diagram",
                loading: "lazy",
                dataPlantumlLight: lightUrl,
                dataPlantumlDark: darkUrl,
              },
              children: [],
            },
          ],
        };
      }
    });
  };
}

export function rehypeExpressiveCode(options: ExpressiveCodeConfig) {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "pre" || index == null || !parent) return;
      const code = node.children.find(
        (child): child is Element => child.type === "element" && child.tagName === "code"
      );
      if (!code) return;
      const classNames = Array.isArray(code.properties.className) ? code.properties.className : [];
      const languageClass = classNames.find(
        (className): className is string =>
          typeof className === "string" && className.startsWith("language-")
      );
      const language = languageClass?.slice("language-".length) || "text";
      const source = code.children
        .filter((child): child is { type: "text"; value: string } => child.type === "text")
        .map((child) => child.value)
        .join("");
      const lineCount = source ? source.split("\n").length : 0;
      const collapsible =
        options.collapsible.enable && lineCount > options.collapsible.lineThreshold;
      node.properties.className = [options.defaultWrap ? "wrap" : "nowrap"];
      node.properties.dataLanguage = language;
      const wrapperClasses = ["expressive-code"];
      if (collapsible) {
        wrapperClasses.push("auto-collapsible");
        if (options.collapsible.defaultCollapsed) wrapperClasses.push("collapsed");
      }
      if (options.languageBadge.enable) wrapperClasses.push("has-language-badge");
      if (options.languageLogo.enable && !options.languageLogo.excludedLangs?.includes(language))
        wrapperClasses.push(`language-logo-${options.languageLogo.color ?? "mono"}`);
      parent.children[index] = h(
        "div",
        {
          className: wrapperClasses,
          dataLanguage: language,
          dataThemeDark: options.darkTheme,
          dataThemeLight: options.lightTheme,
          style: collapsible
            ? `--code-collapse-preview-height:${Math.max(1, options.collapsible.previewLines) * 1.5}em`
            : undefined,
        },
        [h("div", { className: ["frame"] }, [node])]
      ) as unknown as (typeof parent.children)[number];
    });
  };
}

export function rehypeMizukiComponents() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element, index, parent) => {
      // 表格必须在自己的容器滚动，不能依靠文章卡片裁剪隐藏超宽列。
      if (
        node.tagName === "table" &&
        index != null &&
        parent &&
        !(parent.type === "element" && hasClass(parent, "table-wrapper"))
      ) {
        parent.children[index] = h(
          "div",
          {
            className: ["table-wrapper"],
            tabIndex: 0,
            role: "region",
            ariaLabel: "表格，可横向滚动",
          },
          [node]
        );
      }
      if (node.tagName === "blockquote" && node.properties?.dataAdmonitionTitle) {
        node.children.unshift(
          h("div", { class: "bdm-title" }, String(node.properties.dataAdmonitionTitle))
        );
      }

      if (node.tagName === "div" && hasClass(node, "image-grid")) {
        const columns = Math.min(6, Math.max(1, Number(node.properties.dataColumns) || 3));
        const aspect = String(node.properties.dataAspect ?? "16/10").replace("/", " / ");
        const fit = node.properties.dataFit === "contain" ? "contain" : "cover";
        node.properties.style = `--image-grid-columns:${columns};--image-grid-aspect-ratio:${aspect};--image-grid-fit:${fit}`;
      }

      if (node.tagName === "a" && node.properties?.dataRepo) {
        const repo = String(node.properties.dataRepo);
        const [owner, name] = repo.split("/");
        node.children = [
          h("div", { class: "gc-titlebar" }, [
            h("div", { class: "gc-owner" }, owner),
            h("span", { class: "gc-divider" }, "/"),
            h("div", { class: "gc-repo" }, name),
          ]),
          h("div", { class: "gc-description" }, "View this repository on GitHub"),
        ];
      }
    });
  };
}

export function rehypeImageLinks() {
  let gallery = 0;
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName !== "div" || !hasClass(node, "image-grid")) return;
      const galleryId = `image-grid-${gallery++}`;
      const images: Element[] = [];
      visit(node, "element", (child: Element) => {
        if (child.tagName === "img") images.push(child);
      });
      node.children = images.map((image) => {
        const title = String(image.properties?.title ?? image.properties?.alt ?? "");
        return h("figure", { class: "image-grid__item" }, [
          h(
            "a",
            {
              class: "image-grid__link no-styling",
              href: image.properties.src,
              "data-fancybox": galleryId,
              "data-caption": title,
            },
            [image]
          ),
          ...(title ? [h("figcaption", { class: "image-grid__caption" }, title)] : []),
        ]);
      });
    });
  };
}
