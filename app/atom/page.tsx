import type { Metadata } from "next";
import { FeedPage } from "@/components/features/FeedPage";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";

export const metadata: Metadata = {
  title: i18n(I18nKey.atom),
  description: i18n(I18nKey.atomSubtitle),
  alternates: { canonical: "/atom/", types: { "application/atom+xml": "/atom.xml" } },
};
export default function AtomPage() {
  return <FeedPage type="atom" />;
}
