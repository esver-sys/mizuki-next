import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { siteConfig } from "@/config";
import { MainGrid } from "@/components/shell/MainGrid";
import { FeaturePageShell } from "@/components/features/FeatureCards";
import { ImageConverter } from "@/components/features/ImageConverter";
export const metadata: Metadata = {
  title: "图片格式转换",
  description: "本地批量转换图片格式、调整尺寸、应用滤镜，支持 PNG、JPEG、WebP、AVIF、BMP、ICO。",
  alternates: { canonical: "/tools/image-converter/" },
};
export default function Page() {
  if (!siteConfig.featurePages.tools) notFound();
  return (
    <MainGrid wide>
      <FeaturePageShell title="图片格式转换">
        <Link href="/tools/" className="text-70 mb-6 inline-flex items-center gap-2 text-sm">
          <ArrowLeft size={16} /> 全部工具
        </Link>
        <ImageConverter />
      </FeaturePageShell>
    </MainGrid>
  );
}
