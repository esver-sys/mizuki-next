import type { Metadata } from "next";
import { FeedPage } from "@/components/features/FeedPage";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";

export const metadata: Metadata = {
  title: i18n(I18nKey.rss),
  description: i18n(I18nKey.rssSubtitle),
  alternates: { canonical: "/rss/", types: { "application/rss+xml": "/rss.xml" } },
};
export default function RssPage() {
  return <FeedPage type="rss" />;
}
