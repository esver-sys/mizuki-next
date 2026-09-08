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
    id: "example-tool",
    name: "示例工具",
    description: "在这里展示你的第一个小工具：简介一句话说明它是做什么的。",
    icon: "material-symbols:construction",
    category: "utility",
    url: "https://example.com",
    tags: ["示例"],
    color: "#C97758",
  },
  {
    id: "example-converter",
    name: "示例转换器",
    description: "一个格式转换类工具的占位示例，替换为你自己的工具链接。",
    icon: "material-symbols:swap-horiz",
    category: "converter",
    url: "https://example.com",
    tags: ["示例"],
    color: "#1A73E8",
  },
  {
    id: "example-dev",
    name: "示例开发工具",
    description: "面向开发场景的小工具占位示例，例如正则测试、时间戳转换等。",
    icon: "material-symbols:terminal",
    category: "dev",
    url: "https://example.com",
    tags: ["示例"],
    color: "#10A37F",
  },
];
