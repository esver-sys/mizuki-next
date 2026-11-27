export type ToolCategory = "utility" | "converter" | "text" | "dev" | "other";

export interface Tool {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: ToolCategory;
  url: string;
  tags?: string[];
  color?: string;
}

// 在下方添加你自己的工具；每个工具会显示为一张可点击跳转的卡片
export const toolsData: Tool[] = [
  {
    id: "media-converter",
    name: "媒体格式转换",
    description:
      "本地一站式图片与视频转换工作台：支持拖入自动识别、批量图片转码缩放滤镜（WebP/PNG/JPEG/AVIF/BMP/ICO）与 MP4/WebM 视频重编码。",
    icon: "material-symbols:perm-media",
    category: "converter",
    url: "/tools/media-converter/",
    tags: ["图片 / 视频", "智能识别", "批量转换", "本地处理"],
  },
];
