import { h } from "hastscript";
import type { Element, Properties, Root as HastRoot } from "hast";
import type { Code, Root as MdastRoot } from "mdast";
import type { Data, Node, Parent } from "unist";
import { visit } from "unist-util-visit";
import { plantUmlUrl } from "./plantuml";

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

export function remarkMizukiDirectives() {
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

      if (node.name === "code-group") {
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

export function remarkDiagrams() {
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
      if (language === "plantuml") {
        const source = String(node.value ?? "");
        node.data = {
          hName: "figure",
          hProperties: { className: ["plantuml"] },
          hChildren: [
            {
              type: "element",
              tagName: "img",
              properties: { src: plantUmlUrl(source), alt: "PlantUML diagram", loading: "lazy" },
              children: [],
            },
          ],
        };
      }
    });
  };
}

export function rehypeMizukiComponents() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element) => {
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
