import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { siteConfig } from "@/config";
import { MainGrid } from "@/components/shell/MainGrid";
import { FeaturePageShell } from "@/components/features/FeatureCards";
import { MediaConverter } from "@/components/features/MediaConverter";

export const metadata: Metadata = {
  title: "媒体格式转换",
  description:
    "本地一站式图片与视频格式转换工作台，支持批量图片转码缩放滤镜（WebP/PNG/JPEG/AVIF/BMP/ICO）与 MP4/WebM 视频重编码。",
  alternates: { canonical: "/tools/media-converter/" },
};

export default function MediaConverterPage() {
  if (!siteConfig.featurePages.tools) notFound();
  return (
    <MainGrid wide>
      <FeaturePageShell
        title="媒体格式转换"
        subtitle="本地一站式图片批量处理与视频重编码工作台，拖入文件自动识别类型"
      >
        <Link
          href="/tools/"
          className="text-70 mb-5 inline-flex items-center gap-2 text-sm hover:text-[var(--primary)]"
        >
          <ArrowLeft size={16} /> 全部工具
        </Link>
        <MediaConverter />
      </FeaturePageShell>
    </MainGrid>
  );
}
