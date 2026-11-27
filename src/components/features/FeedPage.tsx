import Link from "next/link";
import { HelpCircle, Link2, Newspaper, Rss } from "lucide-react";
import { MainGrid } from "@/components/shell/MainGrid";
import { CopyTextButton } from "./FilteredCollection";
import { siteConfig } from "@/config";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import { getAllPosts } from "@/lib/content";

const keys = {
  rss: {
    title: I18nKey.rss,
    subtitle: I18nKey.rssSubtitle,
    link: I18nKey.rssLink,
    copyToReader: I18nKey.rssCopyToReader,
    copyLink: I18nKey.rssCopyLink,
    copied: I18nKey.rssCopied,
    latest: I18nKey.rssLatestPosts,
    what: I18nKey.rssWhatIsRSS,
    description: I18nKey.rssWhatIsRSSDescription,
    benefits: [I18nKey.rssBenefit1, I18nKey.rssBenefit2, I18nKey.rssBenefit3, I18nKey.rssBenefit4],
    how: I18nKey.rssHowToUse,
  },
  atom: {
    title: I18nKey.atom,
    subtitle: I18nKey.atomSubtitle,
    link: I18nKey.atomLink,
    copyToReader: I18nKey.atomCopyToReader,
    copyLink: I18nKey.atomCopyLink,
    copied: I18nKey.atomCopied,
    latest: I18nKey.atomLatestPosts,
    what: I18nKey.atomWhatIsAtom,
    description: I18nKey.atomWhatIsAtomDescription,
    benefits: [
      I18nKey.atomBenefit1,
      I18nKey.atomBenefit2,
      I18nKey.atomBenefit3,
      I18nKey.atomBenefit4,
    ],
    how: I18nKey.atomHowToUse,
  },
} as const;

export async function FeedPage({ type }: { type: keyof typeof keys }) {
  const text = keys[type],
    feedUrl = new URL(`/${type}.xml`, siteConfig.siteURL).toString();
  const posts = (await getAllPosts())
    .filter((post) => !post.data.encrypted && !post.data.draft)
    .slice(0, 6);
  return (
    <MainGrid>
      <div className="onload-animation space-y-6">
        <section className="card-base p-8 text-center">
          <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--primary)] text-white">
            <Rss size={32} />
          </span>
          <h1 className="mb-3 text-3xl font-bold text-[var(--primary)]">{i18n(text.title)}</h1>
          <p className="text-70 mx-auto max-w-2xl">{i18n(text.subtitle)}</p>
        </section>
        <section className="card-base p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center">
              <span className="mr-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--primary)] text-white">
                <Link2 />
              </span>
              <div>
                <h2 className="text-90 font-semibold">{i18n(text.link)}</h2>
                <p className="text-70 text-sm">{i18n(text.copyToReader)}</p>
              </div>
            </div>
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
              <code className="text-70 min-w-0 flex-1 overflow-x-auto rounded-lg border border-[var(--line-divider)] bg-[var(--card-bg)] px-3 py-2 text-sm break-all sm:break-normal sm:whitespace-nowrap">
                {feedUrl}
              </code>
              <CopyTextButton
                url={feedUrl}
                label={i18n(text.copyLink)}
                successLabel={i18n(text.copied)}
              />
            </div>
          </div>
        </section>
        <section className="card-base p-6">
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
            <Newspaper className="text-[var(--primary)]" />
            {i18n(text.latest)}
          </h2>
          <div className="space-y-4">
            {posts.map((post) => (
              <article
                className="rounded-xl border border-[var(--line-divider)] bg-[var(--card-bg)] p-4 transition-colors hover:border-[var(--primary)]"
                key={post.slug}
              >
                <h3 className="mb-2 text-lg font-semibold">
                  <Link href={post.url} className="hover:text-[var(--primary)] hover:underline">
                    {post.data.title}
                  </Link>
                </h3>
                {post.data.description && (
                  <p className="text-70 mb-3 line-clamp-2">{post.data.description}</p>
                )}
                <time className="text-50 text-sm" dateTime={post.data.published.toISOString()}>
                  {post.data.published.toISOString().slice(0, 10)}
                </time>
              </article>
            ))}
          </div>
        </section>
        <section className="card-base p-6">
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
            <HelpCircle className="text-[var(--primary)]" />
            {i18n(text.what)}
          </h2>
          <div className="text-70 space-y-3">
            <p>{i18n(text.description)}</p>
            <ul className="ml-5 list-disc space-y-1">
              {text.benefits.map((benefit) => (
                <li key={benefit}>{i18n(benefit)}</li>
              ))}
            </ul>
            <p className="text-sm">{i18n(text.how)}</p>
          </div>
        </section>
      </div>
    </MainGrid>
  );
}
