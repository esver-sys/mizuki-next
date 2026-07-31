// Project data configuration file
// Used to manage data for the project display page

export interface Project {
  id: string;
  title: string;
  description: string;
  image: string;
  category: "web" | "mobile" | "desktop" | "other";
  techStack: string[];
  status: "completed" | "in-progress" | "planned";
  liveDemo?: string;
  sourceCode?: string;
  visitUrl?: string;
  startDate: string;
  endDate?: string;
  featured?: boolean;
  tags?: string[];
  showImage?: boolean;
}

export const projectsData: Project[] = [
  {
    id: "mizuki",
    title: "Mizuki",
    description:
      "基于 Astro 构建的下一代 Material Design 3 博客主题，支持国际化、暗黑模式与响应式设计。",
    image: "/assets/projects/mizuki.webp",
    category: "web",
    techStack: ["Astro", "TypeScript", "Tailwind CSS", "Svelte"],
    status: "completed",
    sourceCode: "https://github.com/LyraVoid/Mizuki",
    visitUrl: "https://mizuki.mysqil.com",
    startDate: "2024-01-01",
    endDate: "2024-06-01",
    featured: true,
    tags: ["博客", "主题", "开源"],
  },
  {
    id: "folkpatch",
    title: "FolkPatch",
    description:
      "基于 KernelPatch 的内核级 ROOT 解决方案，拥有精美 UI、APM 模块系统及 KPM 内核模块支持。",
    image: "/assets/projects/folkpatch.webp",
    category: "mobile",
    techStack: ["Kotlin", "Rust", "C++", "Java"],
    status: "in-progress",
    sourceCode: "https://github.com/LyraVoid/FolkPatch",
    visitUrl: "https://fp.mysqil.com",
    startDate: "2024-03-01",
    featured: true,
    tags: ["安卓", "Root", "内核"],
  },
  {
    id: "folktool",
    title: "FolkTool",
    description: "专为 FolkPatch 打造的图形化快速 ROOT 刷机工具，自动化操作简化复杂刷机流程。",
    image: "",
    category: "desktop",
    techStack: ["Flutter", "Dart", "C++", "CMake"],
    status: "completed",
    sourceCode: "https://github.com/LyraVoid/FolkTool",
    startDate: "2026-02-01",
    endDate: "2026-02-28",
    tags: ["安卓", "刷机工具", "桌面应用"],
    showImage: false,
  },
  {
    id: "folkadb",
    title: "FolkADB",
    description:
      "C 语言编写的便携式 ADB/Fastboot 命令行工具，支持交互式操作、Tab 补全与 Shizuku 激活。",
    image: "",
    category: "desktop",
    techStack: ["C"],
    status: "completed",
    sourceCode: "https://github.com/LyraVoid/FolkADB",
    startDate: "2025-06-01",
    endDate: "2026-01-01",
    tags: ["安卓", "ADB", "命令行工具"],
    showImage: false,
  },
  {
    id: "folksplash",
    title: "FolkSplash",
    description: "面向 OPPO/Realme/OnePlus 设备的网页端 splash.img 提取解包与替换预览工具。",
    image: "",
    category: "web",
    techStack: ["React", "TypeScript", "Vite", "Material-UI", "Zustand"],
    status: "completed",
    sourceCode: "https://github.com/LyraVoid/FolkSplash",
    visitUrl: "https://splash.mysqil.com",
    startDate: "2025-09-01",
    endDate: "2025-10-01",
    tags: ["安卓", "实用工具", "前端网页"],
    showImage: false,
  },
];

// Get project statistics
export const getProjectStats = () => {
  const total = projectsData.length;
  const completed = projectsData.filter((p) => p.status === "completed").length;
  const inProgress = projectsData.filter((p) => p.status === "in-progress").length;
  const planned = projectsData.filter((p) => p.status === "planned").length;

  return {
    total,
    byStatus: {
      completed,
      inProgress,
      planned,
    },
  };
};

// Get projects by category
export const getProjectsByCategory = (category?: string) => {
  if (!category || category === "all") {
    return projectsData;
  }
  return projectsData.filter((p) => p.category === category);
};

// Get featured projects
export const getFeaturedProjects = () => {
  return projectsData.filter((p) => p.featured);
};

// Get all tech stacks
export const getAllTechStack = () => {
  const techSet = new Set<string>();
  projectsData.forEach((project) => {
    project.techStack.forEach((tech) => {
      techSet.add(tech);
    });
  });
  return Array.from(techSet).sort();
};
