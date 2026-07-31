# Mizuki Next

Mizuki Next 是 Mizuki 个人博客与内容站点的 Next.js App Router 实现。项目使用 React 18、TypeScript、Tailwind CSS 和服务端 Markdown 处理，并且只在确实需要交互时使用客户端组件。目标项目不包含 Astro 或 Svelte 运行时。

## 环境要求

- Node.js `>=20.9.0`
- pnpm `11.5.3`（由 `packageManager` 字段声明）

## 快速开始

```bash
pnpm install
pnpm dev
```

打开 <http://localhost:3000>。运行生产模式：

```bash
pnpm build
pnpm start
```

需要环境变量时，将 `.env.example` 复制为 `.env.local`。站点内容和大部分行为配置位于 `src/config/` 下的 TypeScript 文件中。

## 常用命令

| 命令                   | 用途                                                         |
| ---------------------- | ------------------------------------------------------------ |
| `pnpm dev`             | 启动 Next.js 开发服务器。                                    |
| `pnpm build`           | 创建优化后的生产构建。                                       |
| `pnpm start`           | 启动生产构建。                                               |
| `pnpm type-check`      | 执行 TypeScript 类型检查，不生成文件。                       |
| `pnpm lint`            | 执行 Next.js ESLint 检查。                                   |
| `pnpm format`          | 执行 Prettier 代码格式化（自动修改文件）。                   |
| `pnpm format:check`    | 检查代码格式是否符合规范（用于 CI）。                        |
| `pnpm test`            | 执行 Node.js fixture、内容和路由契约测试。                   |
| `pnpm check:migration` | 检查目标项目是否违反 Astro/Svelte 迁移边界。                 |
| `pnpm check`           | 依次执行迁移检查、类型检查、Lint、格式检查、测试和生产构建。 |

## 项目结构

```text
app/                 App Router 页面、路由处理器、Metadata 路由和布局
content/             Markdown 文章和内容规格文件
public/              静态图片、字体、相册数据、Live2D 资源和兼容脚本
src/components/      页面壳层、功能组件和可复用 UI 组件
src/config/          站点、导航、功能、Widget 和行为配置
src/data/            数据驱动的特色页面记录
src/i18n/            翻译键和语言字典
src/lib/             内容加载、Markdown、Feed、导航、加密和辅助函数
src/styles/          全局 CSS 和功能页面样式
src/types/           共享 TypeScript 类型契约
scripts/             迁移边界和维护脚本
tests/               路由、内容、加密和迁移测试
docs/                迁移说明和路由映射
```

详细的代码归属和路由索引见 [`INDEX.md`](./INDEX.md)，代码格式与规范见 [`FORMATTING.md`](./FORMATTING.md)，Git 提交与工程化规范见 [`GIT_GUIDELINES.md`](./GIT_GUIDELINES.md)，Astro 到 Next.js 的路由映射见 [`docs/migration-route-map.md`](./docs/migration-route-map.md)。

## 编写文章

将 Markdown 文件（或使用当前 Markdown 管线支持语法的 `.mdx` 文件）放在 `content/posts/` 下。目录形式的文章使用 `index.md`，同目录可以放置文章图片。

```md
---
title: 我的第一篇文章
published: 2025-01-01
description: 用于文章卡片和 Feed 的简短摘要。
image: ./cover.webp
tags: [Notes, Mizuki]
category: Journal
draft: false
---

文章正文。
```

支持的 front matter 字段包括 `title`、`published`、`updated`、`description`、`image`、`tags`、`category`、`lang`、`pinned`、`priority`、`author`、`sourceLink`、`licenseName`、`licenseUrl`、`draft`、`encrypted`、`password`、`passwordHint`、`hideHomeContent`、`alias` 和 `permalink`。

- 草稿在开发环境中可见，生产环境内容集合会排除草稿。
- 加密文章使用 `src/lib/encryption.ts` 中的 AES-256-GCM 实现，并且不会进入首页摘要或 RSS/Atom Feed。
- `alias` 和 `permalink` 用于保持稳定的公开 URL。修改前请先确认 `src/lib/content.ts` 中的路由匹配逻辑。
- 相对图片路径会根据文章目录解析并从 `/content/posts/...` 提供；根路径和远程 URL 会保持不变。

Markdown 管线支持 GFM、数学公式、代码高亮、Mermaid、PlantUML、Mizuki 指令、原始 HTML、标题锚点和图片链接。处理逻辑位于 `src/lib/content.ts` 和 `src/lib/markdown-plugins.ts`。

## 配置

导入配置时使用 `src/config/index.ts` 的统一导出。常用配置文件如下：

| 文件                    | 控制内容                                                                      |
| ----------------------- | ----------------------------------------------------------------------------- |
| `siteConfig.ts`         | 标题、语言、站点 URL、主题色相、特色页面开关、横幅、壁纸、目录和 SEO 默认值。 |
| `navBarConfig.ts`       | 内部链接、外部链接、预设链接和嵌套导航。                                      |
| `profileConfig.ts`      | 头像、个人资料文本和社交链接。                                                |
| `sidebarConfig.ts`      | Widget 的位置、顺序、动画和响应式断点。                                       |
| `pioConfig.ts`          | Live2D 模型、位置、可见性和对话内容。                                         |
| `musicConfig.ts`        | 本地音乐或 Meting 播放器配置。                                                |
| `commentConfig.ts`      | Twikoo 或 Giscus 评论系统配置。                                               |
| `permalinkConfig.ts`    | 可选的文章 URL 生成格式。                                                     |
| `relatedPostsConfig.ts` | 相关文章评分方式和数量。                                                      |

当 `siteConfig.featurePages` 中的功能被关闭时，对应路由和导航项会被过滤。修改配置结构时，请同步更新 `src/types/config.ts` 中的接口。

## 公共路由

项目保持 Astro 版本的公开路由契约，主要路由包括：

- `/`、`/archive/`、`/about/`
- `/posts/{slug}/` 和配置生成的根路径固定链接
- `/anime/`、`/diary/`、`/friends/`、`/projects/`、`/skills/`、`/timeline/`
- `/devices/`、`/ai-tools/`、`/albums/`、`/albums/{id}/`
- `/rss/`、`/atom/`、`/rss.xml`、`/atom.xml`
- `/robots.txt`、`/sitemap.xml` 和 `/og/{slug}.png`
- `/api/allPostMeta.json` 和 `/api/calendar-data.json`

Next Metadata 路由提供 canonical、Open Graph、Twitter、robots、sitemap、RSS 和 Atom 元数据。生成绝对链接时使用 `siteConfig.siteURL`，该值应以 `/` 结尾。

## 架构说明

- App Router 页面默认是服务端组件。只有需要浏览器状态、事件处理器或浏览器专用库时才添加 `"use client"`。
- Markdown 和 Feed 生成在服务端执行。不要在客户端组件中导入 `node:fs`、`node:crypto` 或服务端内容辅助函数。
- Fancybox、Mermaid、音乐播放器、樱花和 Live2D 由 `src/components/shell/` 下的专用客户端组件初始化。
- `next.config.mjs` 启用尾部斜杠、远程图片模式、安全响应头以及 AVIF/WebP 图片格式。
- `tsconfig.json` 有意移除了 `baseUrl`；路径别名直接声明在 `compilerOptions.paths` 中，以兼容 TypeScript 6 及更高版本。

## 验证与故障排查

提交修改前运行 `pnpm check`，这是本项目的完整验收命令。

如果编辑器仍提示已移除的 `baseUrl` 弃用警告，请重启 TypeScript Server 或重新加载编辑器，使其重新读取 `mizuki-next/tsconfig.json`。嵌入式浏览器有时显示的 `MutationObserver` 信息来自跨 iframe 调试注入；`public/pio/live2d-host.html` 已提供兼容性保护，应用功能不依赖该诊断信息。

不要手动编辑 `.next/`、`node_modules/` 或 `tsconfig.tsbuildinfo`，这些都是生成文件。新增依赖或从 Astro 源项目复制代码时，必须保持迁移检查通过。
