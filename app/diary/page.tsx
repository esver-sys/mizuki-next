import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { DiaryClient } from "@/components/features/DiaryClient";
import { siteConfig } from "@/config";
import { getDiaryList } from "@/data/diary";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";

const title = i18n(I18nKey.diary),
  description = i18n(I18nKey.diarySubtitle);
export const metadata: Metadata = { title, description, alternates: { canonical: "/diary/" } };

export default function DiaryPage() {
  if (!siteConfig.featurePages.diary) notFound();
  const moments = getDiaryList();
  return (
    <MainGrid>
      <section className="card-base feature-page overflow-hidden">
        <header className="p-6 pb-2 sm:px-9">
          <div className="diary-banner">
            <div>
              <h1>{title}</h1>
              <p>{description}</p>
            </div>
            <div className="text-center">
              <strong>{moments.length}</strong>
              <span>{i18n(I18nKey.diaryCount)}</span>
            </div>
          </div>
        </header>
        <div className="px-6 pt-2 pb-6 sm:px-9">
          <DiaryClient
            initialMoments={moments}
            apiUrl={siteConfig.diaryApiUrl || ""}
            allLabel={i18n(I18nKey.albumsFilterAll)}
            emptyText={i18n(I18nKey.diaryNoResults)}
          />
          <p className="text-50 mt-8 text-center text-sm italic">{i18n(I18nKey.diaryTips)}</p>
        </div>
      </section>
    </MainGrid>
  );
}
