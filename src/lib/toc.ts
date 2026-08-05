import type { MarkdownHeading } from "./content-types";

const japaneseBadges = [
  "あ",
  "い",
  "う",
  "え",
  "お",
  "か",
  "き",
  "く",
  "け",
  "こ",
  "さ",
  "し",
  "す",
  "せ",
  "そ",
  "た",
  "ち",
  "つ",
  "て",
  "と",
  "な",
  "に",
  "ぬ",
  "ね",
  "の",
];

export function filterTocHeadings(headings: MarkdownHeading[], depth: number) {
  return headings.filter((heading) => heading.depth <= depth);
}

export function tocBadge(index: number, useJapaneseBadge: boolean) {
  return useJapaneseBadge && index < japaneseBadges.length
    ? japaneseBadges[index]
    : String(index + 1);
}
