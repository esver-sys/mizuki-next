import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { siteConfig } from "@/config";

export const metadata: Metadata = {
  title: "视频编码转换",
  description: "已整合至媒体格式转换工作台，支持本地转换 MP4、WebM 视频并调整画质、分辨率与音轨。",
  alternates: { canonical: "/tools/media-converter/" },
};

export default function VideoConverterRedirectPage() {
  if (!siteConfig.featurePages.tools) notFound();
  redirect("/tools/media-converter/?mode=video");
}
