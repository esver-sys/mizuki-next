import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { siteConfig } from "@/config";

export const metadata: Metadata = {
  title: "图片格式转换",
  description: "已整合至媒体格式转换工作台，支持本地批量转换图片格式、调整尺寸与应用滤镜。",
  alternates: { canonical: "/tools/media-converter/" },
};

export default function ImageConverterRedirectPage() {
  if (!siteConfig.featurePages.tools) notFound();
  redirect("/tools/media-converter/?mode=image");
}
