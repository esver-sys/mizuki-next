# Mizuki Next 代码格式与开发规范

本文档为 Mizuki Next 项目的代码格式化、编辑器配置及代码风格规范指南。全员遵循统一的代码规范能极大提高项目的可读性、维护性与协作效率。

---

## 1. 规范总览与架构

项目采用现代化 TypeScript + React 18 + Next.js App Router 栈，并集成了以下自动化工具链来保证代码质量与格式统一：

- **Prettier**: 负责全项目代码风格格式化（支持 TS/JS/JSON/CSS/Markdown 以及 Tailwind CSS 类名自动排序）。
- **ESLint**: 负责代码质量规则校验与 React / Next.js 最佳实践指导。
- **EditorConfig**: 跨编辑器/IDE 保证缩进、换行符、字符集一致。
- **VSCode 插件及配置**: 提供保存时自动格式化 (Format on Save) 与保存时修复 (Fix on Save) 体验。

---

## 2. 自动化配置文件

项目根目录下已配置好标准化配置文件：

| 配置文件                  | 说明                                                                   |
| ------------------------- | ---------------------------------------------------------------------- |
| `.prettierrc.json`        | Prettier 格式化主配置文件                                              |
| `.prettierignore`         | Prettier 忽略目录/文件（排除构建产物、依赖及第三方 Minified 静态资源） |
| `.editorconfig`           | 编辑器基础规范配置文件（支持 VSCode、JetBrains 等）                    |
| `.eslintrc.json`          | Next.js 与 TypeScript 代码质量校验规则                                 |
| `.vscode/settings.json`   | 工作区推荐编辑器设置（保存时自动格式化）                               |
| `.vscode/extensions.json` | 工作区推荐安装的 VSCode 插件                                           |

---

## 3. Prettier 代码格式标准

具体的 Prettier 配置策略如下：

```json
{
  "semi": true,
  "singleQuote": false,
  "tabWidth": 2,
  "useTabs": false,
  "trailingComma": "es5",
  "printWidth": 100,
  "bracketSpacing": true,
  "jsxSingleQuote": false,
  "arrowParens": "always",
  "endOfLine": "lf",
  "plugins": ["prettier-plugin-tailwindcss"]
}
```

### 核心规则说明：

1. **缩进**: 统一使用 **2 个空格** 缩进，禁止使用 Tab。
2. **引号**: JSX 与 TS/JS 中默认统一使用 **双引号 `"`**（与项目整体既有风格保持一致）。
3. **分号**: 每一个语句末尾必须显式添加分号 `;`。
4. **单行长度限制**: 单行最长为 **100 个字符**，超出将自动折行。
5. **换行符**: 统一强制使用 **Unix/Linux 风格 `LF` (`\n`)**，防止 Windows 与 POSIX 协作时产生 `CRLF` 冲突。
6. **Tailwind CSS 顺序**: 集成 `prettier-plugin-tailwindcss` 插件，自动对 `className` 中的 Tailwind 样式类进行标准化排序。

---

## 4. 目录与命名规范

### 4.1 文件与目录命名

- **React 组件文件**: 使用 `PascalCase`（例如：`PostArticle.tsx`, `EncryptedContent.tsx`）；客户端专用同级辅助组件文件可使用 `kebab-case`（如 `post-client.tsx`）。
- **数据与配置文件**: 使用 `camelCase` 或 `kebab-case`（例如：`siteConfig.ts`, `ai-tools.ts`）。
- **Next.js App Router 路由文件**: 遵循 Next.js 官方命名约定：
  - `page.tsx`: 页面入口
  - `layout.tsx`: 页面布局
  - `loading.tsx`: 加载占位
  - `not-found.tsx`: 404 页面
  - `route.ts` / `route.tsx`: API 路由与动态生成处理器（如 RSS / Sitemap）

### 4.2 TypeScript & React 编写规范

- **类型导入**: 引入 TypeScript 类型时推荐显式增加 `type` 关键字：
  ```ts
  import type { PostEntry } from "@/lib/content-types";
  import type { SiteConfig } from "@/types/config";
  ```
- **服务端组件优先**: 页面默认使用 React Server Components (RSC)，仅在包含交互逻辑（如按钮状态、动画、状态存储）时在文件顶部声明 `"use client"`。
- **组件导出**: 推荐使用具名导出声明函数：
  ```tsx
  export async function PostArticle({ post }: { post: PostEntry }) {
    // ...
  }
  ```

---

## 5. 格式化常用命令与 CI 集成

在 `package.json` 中配置了以下方便的 npm/pnpm 命令：

```bash
# 执行 Prettier 格式化（自动修复并格式化全项目文件）
pnpm format

# 检查项目代码格式是否符合规范（不修改文件，常用于 CI/CD）
pnpm format:check

# 运行 TypeScript 类型检查
pnpm type-check

# 运行 Next.js ESLint 检查
pnpm lint

# 运行完整质量管道（包含迁移边界检查、类型检查、Lint、格式检查、单元测试与生产构建）
pnpm check
```

---

## 6. VSCode 开发体验配置

项目包含了 `.vscode/settings.json` 与 `.vscode/extensions.json`。建议开发人员安装以下 Recommended 插件：

1. **Prettier - Code formatter** (`esbenp.prettier-vscode`)
2. **ESLint** (`dbaeumer.vscode-eslint`)
3. **Tailwind CSS IntelliSense** (`bradlc.vscode-tailwindcss`)
4. **EditorConfig for VS Code** (`editorconfig.editorconfig`)

配置完成后，按下 <kbd>Ctrl</kbd> + <kbd>S</kbd>（Mac 下 <kbd>Cmd</kbd> + <kbd>S</kbd>）保存文件时即可自动格式化并修复排版。
