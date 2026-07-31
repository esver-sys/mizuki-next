import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { FeaturePageShell, FriendCard } from "@/components/features/FeatureCards";
import { FilteredCollection } from "@/components/features/FilteredCollection";
import { Comments } from "@/components/features/post-client";
import { commentConfig, siteConfig } from "@/config";
import { getFriendsList } from "@/data/friends";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import { getSpec, renderMarkdown } from "@/lib/content";

const title = i18n(I18nKey.friends),
  description = i18n(I18nKey.friendsSubtitle);
export const metadata: Metadata = { title, description, alternates: { canonical: "/friends/" } };

export default async function FriendsPage() {
  if (!siteConfig.featurePages.friends) notFound();
  const friends = getFriendsList();
  const tags = [...new Set(friends.flatMap((friend) => friend.tags))].sort();
  const tabs = [
    { value: "all", label: i18n(I18nKey.friendsFilterAll), count: friends.length },
    ...tags.map((tag) => ({
      value: tag,
      label: tag,
      count: friends.filter((friend) => friend.tags.includes(tag)).length,
    })),
  ];
  const spec = await getSpec("friends");
  const markdown = await renderMarkdown(spec.body);
  return (
    <MainGrid>
      <FeaturePageShell title={title} subtitle={description}>
        <FilteredCollection
          tabs={tabs}
          itemFilters={friends.map((friend) => friend.tags)}
          itemSearch={friends.map(
            (friend) => `${friend.title} ${friend.desc} ${friend.tags.join(" ")}`
          )}
          searchPlaceholder={i18n(I18nKey.friendsSearchPlaceholder)}
          className="feature-grid friends"
          emptyText={i18n(I18nKey.friendsNoResults)}
        >
          {friends.map((friend) => (
            <FriendCard friend={friend} key={friend.id} />
          ))}
        </FilteredCollection>
        <div className="markdown-shell mt-8">
          <div className="custom-md" dangerouslySetInnerHTML={{ __html: markdown.html }} />
        </div>
      </FeaturePageShell>
      <Comments path="/friends/" config={commentConfig} />
    </MainGrid>
  );
}
