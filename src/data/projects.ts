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
    title: "Mizuki-Next",
    description: "基于 Next.js 构建的 博客主题，支持国际化、暗黑模式与响应式设计。",
    image: "/assets/projects/mizuki.webp",
    category: "web",
    techStack: ["Next.js", "TypeScript", "Tailwind CSS", "React", "Vercel"],
    status: "in-progress",
    sourceCode: "https://github.com/esver-sys/mizuki-next",
    visitUrl: "https://mizuki-next-62zn.vercel.app",
    startDate: "2026-01-01",
    endDate: "2026-10-01",
    featured: true,
    tags: ["博客", "主题", "个人"],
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
