import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { ImageCurveWorkbench } from "@/components/features/ImageCurveWorkbench";
import { siteConfig } from "@/config";

export const metadata: Metadata = {
  title: "图片曲线工作台",
  description: "在浏览器本地提取图片轮廓，拟合数学曲线并导出 Desmos 表达式。",
  alternates: { canonical: "/other/image-curve/" },
};

export default function Page() {
  if (!siteConfig.featurePages.imageCurve) notFound();
  return (
    <MainGrid workbench>
      <ImageCurveWorkbench />
    </MainGrid>
  );
}
