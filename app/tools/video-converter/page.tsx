import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { siteConfig } from "@/config";
import { MainGrid } from "@/components/shell/MainGrid";
import { FeaturePageShell } from "@/components/features/FeatureCards";
import { VideoConverter } from "@/components/features/VideoConverter";

export const metadata: Metadata = {
  title: "视频编码转换",
  description: "本地转换 MP4、WebM 视频，调整编码、画质、分辨率与音轨。",
  alternates: { canonical: "/tools/video-converter/" },
};

export default function VideoConverterPage() {
  if (!siteConfig.featurePages.tools) notFound();
  return (
    <MainGrid wide>
      <FeaturePageShell title="视频编码转换">
        <Link
          href="/tools/"
          className="text-70 mb-6 inline-flex items-center gap-2 text-sm hover:text-[var(--primary)]"
        >
          <ArrowLeft size={16} /> 全部工具
        </Link>
        <VideoConverter />
      </FeaturePageShell>
    </MainGrid>
  );
}
