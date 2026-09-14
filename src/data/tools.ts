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
    id: "video-converter",
    name: "视频编码转换",
    description: "在本地转换 MP4、WebM 视频，自由调整画质、分辨率与音轨。",
    icon: "material-symbols:swap-horiz",
    category: "converter",
    url: "/tools/video-converter/",
    tags: ["视频", "MP4 / WebM", "本地处理"],
  },
  {
    id: "image-converter",
    name: "图片格式转换",
    description: "本地批量转换图片格式、调整尺寸、应用滤镜，支持 PNG、JPEG、WebP、AVIF、BMP、ICO。",
    icon: "material-symbols:image",
    category: "converter",
    url: "/tools/image-converter/",
    tags: ["图片", "批量转换", "尺寸调整", "滤镜", "本地处理"],
  },
];
