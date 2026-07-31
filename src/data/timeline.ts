export interface TimelineLink {
  name: string;
  url: string;
  type: "website" | "certificate" | "project" | "other";
}

export interface TimelineItem {
  id: string;
  title: string;
  description: string;
  type: "education" | "work" | "project" | "achievement";
  startDate: string;
  endDate?: string;
  location?: string;
  organization?: string;
  position?: string;
  skills?: string[];
  achievements?: string[];
  links?: TimelineLink[];
  icon?: string;
  color?: string;
  featured?: boolean;
}

export const timelineData: TimelineItem[] = [
  {
    id: "current-study",
    title: "攻读计算机科学与技术专业",
    description: "目前正在攻读计算机科学与技术专业，重点关注 Web 前端开发与软件工程。",
    type: "education",
    startDate: "2022-09-01",
    location: "Beijing",
    organization: "北京理工大学",
    skills: ["Java", "Python", "JavaScript", "HTML/CSS", "MySQL"],
    achievements: [
      "当前 GPA: 3.6/4.0",
      "完成数据结构与算法课程设计",
      "参与多项大作业与实训项目开发",
    ],
    icon: "material-symbols:school",
    color: "#059669",
    featured: true,
  },
  {
    id: "mizuki-blog-project",
    title: "Mizuki 个人博客开发项目",
    description: "基于 Astro 框架开发的个人博客，作为学习现代前端技术的实践项目。",
    type: "project",
    startDate: "2024-06-01",
    endDate: "2024-08-01",
    skills: ["Astro", "TypeScript", "Tailwind CSS", "Git"],
    achievements: [
      "掌握了现代化前端开发技术栈",
      "深入学习了响应式设计与用户体验优化",
      "完成了从设计、编码到部署的全流程",
    ],
    links: [
      {
        name: "GitHub 仓库",
        url: "https://github.com/example/mizuki-blog",
        type: "project",
      },
      {
        name: "在线演示",
        url: "https://mizuki-demo.example.com",
        type: "website",
      },
    ],
    icon: "material-symbols:code",
    color: "#7C3AED",
    featured: true,
  },
  {
    id: "summer-internship-2024",
    title: "前端开发实习生",
    description: "在互联网公司进行暑期实习，参与 Web 前端应用开发。",
    type: "work",
    startDate: "2024-07-01",
    endDate: "2024-08-31",
    location: "Beijing",
    organization: "TechStart 科技公司",
    position: "Frontend Development Intern",
    skills: ["React", "JavaScript", "CSS3", "Git", "Figma"],
    achievements: [
      "完成了多个核心 UI 组件的开发",
      "熟悉了团队协作流程与代码规范",
      "获得优秀实习生称号与证书",
    ],
    icon: "material-symbols:work",
    color: "#DC2626",
    featured: true,
  },
  {
    id: "web-development-course",
    title: "完成 Web 全栈开发在线课程",
    description: "系统学习并完成了 Web 全栈开发在线课程，掌握了前后端基础。",
    type: "achievement",
    startDate: "2024-01-15",
    endDate: "2024-05-30",
    organization: "慕课网",
    skills: ["HTML", "CSS", "JavaScript", "Node.js", "Express"],
    achievements: ["获得课程结业证书", "完成了 5 个实战开发项目", "掌握了全栈开发基本知识"],
    links: [
      {
        name: "课程证书",
        url: "https://certificates.example.com/web-dev",
        type: "certificate",
      },
    ],
    icon: "material-symbols:verified",
    color: "#059669",
  },
  {
    id: "student-management-system",
    title: "学生管理系统课程设计",
    description: "数据库课程期末大作业，开发了一套完整的学生信息管理系统。",
    type: "project",
    startDate: "2023-11-01",
    endDate: "2023-12-15",
    skills: ["Java", "MySQL", "Swing", "JDBC"],
    achievements: [
      "课程设计获得优秀成绩",
      "实现了完整的 CRUD 增删改查功能",
      "掌握了数据库设计与 SQL 优化",
    ],
    icon: "material-symbols:database",
    color: "#EA580C",
  },
  {
    id: "programming-contest",
    title: "高校程序设计竞赛",
    description: "参加学校举办的程序设计竞赛，提升了算法思维与代码实现能力。",
    type: "achievement",
    startDate: "2023-10-20",
    location: "Beijing Institute of Technology",
    organization: "计算机学院",
    skills: ["C++", "Algorithms", "Data Structures"],
    achievements: [
      "获得校级程序设计竞赛三等奖",
      "提升了算法思维与逻辑能力",
      "巩固了编程语言基础知识",
    ],
    icon: "material-symbols:emoji-events",
    color: "#7C3AED",
  },
  {
    id: "part-time-tutor",
    title: "兼职编程辅导老师",
    description: "为高中生提供编程课后辅导，帮助他们掌握 Python 编程基础。",
    type: "work",
    startDate: "2023-09-01",
    endDate: "2024-01-31",
    position: "编程辅导老师",
    skills: ["Python", "Teaching", "Communication"],
    achievements: [
      "辅导 3 名学员顺利掌握 Python 基础",
      "锻炼并提升了表达与沟通能力",
      "积累了丰富的教学实践经验",
    ],
    icon: "material-symbols:school",
    color: "#059669",
  },
  {
    id: "high-school-graduation",
    title: "高中毕业并考入大学",
    description: "以优异成绩高中毕业，顺利考入北京理工大学计算机科学与技术专业。",
    type: "education",
    startDate: "2019-09-01",
    endDate: "2022-06-30",
    location: "Jinan, Shandong",
    organization: "济南第一中学",
    achievements: ["高考成绩：620 分", "获得市级三好学生荣誉称号", "获得高中数学竞赛省二等奖"],
    icon: "material-symbols:school",
    color: "#2563EB",
  },
  {
    id: "first-programming-experience",
    title: "初次接触编程",
    description: "在高中信息技术课上首次接触编程，开启了 Python 基础语法的学习之旅。",
    type: "education",
    startDate: "2021-03-01",
    skills: ["Python", "Basic Programming Concepts"],
    achievements: [
      '写下了人生中第一个 "Hello World" 程序',
      "学会了基础的循环与条件判断语句",
      "培养了对计算机编程的浓厚兴趣",
    ],
    icon: "material-symbols:code",
    color: "#7C3AED",
  },
];
