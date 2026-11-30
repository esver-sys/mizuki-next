export type AIToolCategory =
  "chat" | "coding" | "image" | "audio" | "video" | "writing" | "search" | "other";

export type AIToolFrequency = "daily" | "weekly" | "occasional" | "experimental";

export type LocaleString = Partial<Record<"en" | "zh_CN" | "zh-CN" | "zh_TW" | "ja", string>>;

export function getLocaleString(value: LocaleString, lang: string): string {
  return value[lang as keyof LocaleString] ?? value["zh_CN"] ?? value["en"] ?? "";
}

export interface AITool {
  id: string;
  name: string;
  description: LocaleString;
  icon: string;
  /** 本地真实品牌图标路径（优先于 iconify 图标显示） */
  iconImage?: string;
  /** 单色 SVG 图标在暗色模式下自动反色以保证对比度 */
  iconMonochrome?: boolean;
  category: AIToolCategory;
  frequency: AIToolFrequency;
  url?: string;
  usage?: LocaleString;
  tags?: string[];
  color?: string;
}

export const aiToolsData: AITool[] = [
  {
    id: "antigravity",
    name: "Antigravity",
    description: {
      en: "Google's agent-first IDE & multi-agent platform for end-to-end coding, verification, and browser workflows.",
      zh_CN:
        "Google 推出的 Agent-First 智能研发平台，支持端到端代码编写、多代理协作与浏览器自动化验证。",
    },
    icon: "material-symbols:rocket-launch",
    iconImage: "/assets/ai-tools/antigravity.svg",
    category: "coding",
    frequency: "daily",
    url: "https://antigravity.google/",
    usage: {
      en: "Daily: full-stack engineering, UI redesign & browser QA",
      zh_CN: "每天：全栈开发、界面改版与自动化验收",
    },
    tags: ["Agent IDE", "编程", "多代理"],
    color: "#4285F4",
  },
  {
    id: "codex",
    name: "Codex",
    description: {
      en: "OpenAI's cloud & CLI software engineering agent for feature implementation, debugging, and PR reviews.",
      zh_CN: "OpenAI 推出的云端与命令行软件工程代理，擅长功能开发、深度排障与自动代码审查。",
    },
    icon: "material-symbols:terminal",
    iconImage: "/assets/ai-tools/codex.svg",
    category: "coding",
    frequency: "daily",
    url: "https://openai.com/codex/",
    usage: {
      en: "Daily: coding tasks, PR review & engineering automation",
      zh_CN: "每天：任务编码、PR 审查与工程自动化",
    },
    tags: ["OpenAI", "编程", "CLI"],
    color: "#10A37F",
  },
  {
    id: "claude-code",
    name: "Claude Code",
    description: {
      en: "Anthropic's agentic terminal coding assistant for deep repository understanding and complex refactoring.",
      zh_CN: "Anthropic 推出的终端编程代理，擅长大型代码库上下文理解、架构重构与复杂排错。",
    },
    icon: "material-symbols:code",
    iconImage: "/assets/ai-tools/claude-code.svg",
    category: "coding",
    frequency: "daily",
    url: "https://claude.com/product/claude-code",
    usage: {
      en: "Daily: architecture refactoring, code review & debugging",
      zh_CN: "每天：架构重构、代码审查与疑难调试",
    },
    tags: ["Anthropic", "编程", "终端"],
    color: "#D97757",
  },
  {
    id: "cursor",
    name: "Cursor",
    description: {
      en: "AI-native code editor featuring Tab autocomplete, multi-file Agent edits, and seamless IDE integration.",
      zh_CN: "AI 原生代码编辑器，集成了 Tab 智能补全、跨文件编辑与深度 IDE 开发体验。",
    },
    icon: "material-symbols:edit-square",
    iconImage: "/assets/ai-tools/cursor.svg",
    iconMonochrome: true,
    category: "coding",
    frequency: "weekly",
    url: "https://cursor.com/",
    usage: {
      en: "Weekly: interactive editing, Tab completion & quick prototyping",
      zh_CN: "每周：交互式编写、Tab 补全与快速原型",
    },
    tags: ["AI IDE", "编程", "补全"],
    color: "#6366F1",
  },
  {
    id: "deepseek-harness",
    name: "DeepSeek Harness",
    description: {
      en: "DeepSeek's open-source modular agent runtime (dsh) built on Cordis for workspace control, plugins, and tracing.",
      zh_CN:
        "DeepSeek 开源的模块化 Agent 运行时底座（dsh），基于插件架构支持工作区操控、调用追踪与多模型编排。",
    },
    icon: "material-symbols:hub",
    iconImage: "/assets/ai-tools/deepseek-harness.svg",
    category: "other",
    frequency: "experimental",
    url: "https://github.com/deepseek-ai/deepseek-harness",
    usage: {
      en: "Experimental: custom agent workflows, plugin authoring & tracing",
      zh_CN: "尝鲜：自定义 Agent 编排、插件扩展与工具链路追踪",
    },
    tags: ["DeepSeek", "Agent 运行时", "开源"],
    color: "#4D6BFE",
  },
];
