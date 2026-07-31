# Mizuki Next 全局索引

这是面向维护者的 Next.js 项目地图。需要定位路由、修改功能，或追踪 Markdown 到最终 HTML 的处理流程时，请从这里开始。

## 文档索引

| 文档                                                           | 用途                                        |
| -------------------------------------------------------------- | ------------------------------------------- |
| [`README.md`](./README.md)                                     | 安装、日常开发、配置、内容编写和故障排查。  |
| [`AGENTS.md`](./AGENTS.md)                                     | 代理和维护者必须遵守的编码约束与验证规则。  |
| [`FORMATTING.md`](./FORMATTING.md)                             | 代码格式化标准、工具链配置及格式规范说明。  |
| [`GIT_GUIDELINES.md`](./GIT_GUIDELINES.md)                     | Git 提交规范、分支管理及 Git Hooks 配置。   |
| [`docs/migration-route-map.md`](./docs/migration-route-map.md) | Astro 到 Next.js 的公开路由映射和迁移边界。 |

## 运行时拓扑

```text
app/layout.tsx
  -> 全局 CSS、Metadata、主题初始化、MusicProvider
  -> 页面壳层（MainGrid、Navbar、Banner、Sidebar、Footer、Runtime）
  -> 页面路由或路由处理器
       -> src/lib/content.ts / src/data/* / src/lib/*.ts
       -> src/components/features/* 和 src/components/ui/*
       -> src/styles/*
```

App Router 采用服务端优先的结构。除非页面需要浏览器状态、事件处理器或浏览器专用库，否则应保持为服务端组件。客户端逻辑主要集中在 `Runtime.tsx`、`MusicPlayer.tsx`、`DiaryClient.tsx`、`EncryptedContent.tsx`、筛选组件和文章交互组件中。

## 路由索引

| 公共 URL                      | 源码入口                                                                                             | 主要职责                                |
| ----------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `/`                           | [`app/page.tsx`](./app/page.tsx)                                                                     | 首页 Feed、横幅和文章列表。             |
| `/archive/`                   | [`app/archive/page.tsx`](./app/archive/page.tsx)                                                     | 文章归档、分类和标签视图。              |
| `/about/`                     | [`app/about/page.tsx`](./app/about/page.tsx)                                                         | 渲染 `content/spec/about.md`。          |
| `/posts/{slug}/`              | [`app/posts/[...slug]/page.tsx`](./app/posts/%5B...slug%5D/page.tsx)                                 | 默认文章 URL 方案的文章路由。           |
| `/{permalink}/`               | [`app/[...permalink]/page.tsx`](./app/%5B...permalink%5D/page.tsx)                                   | Alias、配置的固定链接和规格页回退匹配。 |
| `/anime/`                     | [`app/anime/page.tsx`](./app/anime/page.tsx)                                                         | 使用 `src/data/anime.ts` 的番剧数据。   |
| `/diary/`                     | [`app/diary/page.tsx`](./app/diary/page.tsx)                                                         | 日记页面和可选的 Memos 客户端。         |
| `/friends/`                   | [`app/friends/page.tsx`](./app/friends/page.tsx)                                                     | 友链数据和链接。                        |
| `/projects/`                  | [`app/projects/page.tsx`](./app/projects/page.tsx)                                                   | 项目数据和卡片。                        |
| `/skills/`                    | [`app/skills/page.tsx`](./app/skills/page.tsx)                                                       | 技能数据和筛选。                        |
| `/timeline/`                  | [`app/timeline/page.tsx`](./app/timeline/page.tsx)                                                   | 时间线数据和时间顺序。                  |
| `/devices/`                   | [`app/devices/page.tsx`](./app/devices/page.tsx)                                                     | 设备数据和客户端交互。                  |
| `/ai-tools/`                  | [`app/ai-tools/page.tsx`](./app/ai-tools/page.tsx)                                                   | AI 工具目录。                           |
| `/albums/`                    | [`app/albums/page.tsx`](./app/albums/page.tsx)                                                       | 相册索引和可见性过滤。                  |
| `/albums/{id}/`               | [`app/albums/[id]/page.tsx`](./app/albums/%5Bid%5D/page.tsx)                                         | 相册详情和加密解锁流程。                |
| `/rss/`、`/atom/`             | [`app/rss/page.tsx`](./app/rss/page.tsx)、[`app/atom/page.tsx`](./app/atom/page.tsx)                 | 面向用户的 Feed 说明页。                |
| `/rss.xml`、`/atom.xml`       | [`app/rss.xml/route.ts`](./app/rss.xml/route.ts)、[`app/atom.xml/route.ts`](./app/atom.xml/route.ts) | XML Feed 路由处理器。                   |
| `/robots.txt`、`/sitemap.xml` | [`app/robots.ts`](./app/robots.ts)、[`app/sitemap.ts`](./app/sitemap.ts)                             | 搜索引擎元数据路由。                    |
| `/og/{slug}.png`              | [`app/og/[...slug]/route.tsx`](./app/og/%5B...slug%5D/route.tsx)                                     | 动态 Open Graph 图片响应。              |
| `/api/allPostMeta.json`       | [`app/api/allPostMeta.json/route.ts`](./app/api/allPostMeta.json/route.ts)                           | 公开文章元数据 JSON。                   |
| `/api/calendar-data.json`     | [`app/api/calendar-data.json/route.ts`](./app/api/calendar-data.json/route.ts)                       | 日历数据 JSON。                         |

特色路由会通过 `src/lib/navigation.ts` 根据 `siteConfig.featurePages` 过滤；修改功能开关时必须同步确认导航配置。

## 组件职责

| 区域     | 文件                                                                                                    | 说明                                                              |
| -------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 页面壳层 | `src/components/shell/*.tsx`                                                                            | 布局、导航、横幅、侧边栏、页脚、音乐、樱花、Live2D 和运行时效果。 |
| 文章渲染 | `src/components/features/PostArticle.tsx`、`PostList.tsx`、`post-client.tsx`                            | 文章 HTML、卡片、加密内容、分享、相关文章/随机文章和客户端控制。  |
| 特色页面 | `src/components/features/FeedPage.tsx`、`FilteredCollection.tsx`、`FeatureCards.tsx`、`DiaryClient.tsx` | 通用页面组合和交互式列表。                                        |
| UI 原语  | `src/components/ui/*.tsx`                                                                               | 卡片、页面标题、筛选器和图标渲染。                                |
| 全局样式 | `src/styles/*.css`                                                                                      | 变量、布局、响应式修复、过渡、Markdown、Widget 和特色页面样式。   |

## 内容与数据流

1. `src/lib/content.ts` 递归读取 `content/posts/**/*.md` 和 `*.mdx`。
2. `gray-matter` 将 front matter 解析为 `src/lib/content-types.ts` 中的 `PostFrontmatter`。
3. `getAllPosts()` 负责草稿过滤、Slug 规范化、固定链接生成、摘要、字数和阅读时间计算。
4. `renderMarkdown()` 在 `src/lib/markdown-plugins.ts` 中运行 unified/remark/rehype 管线。
5. 页面路由通过 `PostArticle` 渲染 HTML，并将标题数据传递给 `Runtime` 实现目录行为。
6. Feed 处理器复用相同的内容管线，清理生成的 HTML，并排除草稿和加密文章。

相册数据从 `public/images/albums/*/info.json` 读取；加密相册使用客户端解锁界面和 `src/lib/encryption.ts` 中的 AES-GCM 辅助函数。

## 配置索引

通过 `@/config` 导入配置。修改公开配置结构时，同时更新 `src/types/config.ts` 中对应的类型。

| 配置内容                                   | 文件                                                                                       |
| ------------------------------------------ | ------------------------------------------------------------------------------------------ |
| 站点身份、功能开关、横幅、壁纸、目录和 SEO | `src/config/siteConfig.ts`                                                                 |
| 导航和预设链接                             | `src/config/navBarConfig.ts`、`src/constants/link-presets.ts`                              |
| 个人资料和社交链接                         | `src/config/profileConfig.ts`                                                              |
| 侧边栏/Widget 顺序和断点                   | `src/config/sidebarConfig.ts`                                                              |
| Markdown、许可协议、固定链接和分享         | `src/config/markdownConfig.ts`、`licenseConfig.ts`、`permalinkConfig.ts`、`shareConfig.ts` |
| 评论、音乐和 Live2D                        | `commentConfig.ts`、`musicConfig.ts`、`pioConfig.ts`                                       |
| 特效和文章推荐                             | `effectsConfig.ts`、`relatedPostsConfig.ts`、`randomPostsConfig.ts`                        |
| 特色页面数据                               | `src/data/*.ts`                                                                            |
| 翻译                                       | `src/i18n/i18nKey.ts`、`src/i18n/languages/*.ts`                                           |

## 构建与质量门禁

标准交付命令是 `pnpm check`，执行顺序如下：

```text
check:migration -> type-check -> lint -> test -> build
```

迁移检查会扫描项目中的 `.astro`/`.svelte` 文件、Astro import/API 使用情况和 Astro 依赖。生成目录会被主动忽略。不要用开发服务器能正常打开页面替代生产构建，因为 Markdown 内容集合和 Metadata 路由会在构建阶段执行。

## 生成目录与静态资源

- `.next/`、`tsconfig.tsbuildinfo`、`node_modules/`：生成或安装目录，禁止手动编辑。
- `public/`：浏览器直接访问的静态资源；配置中使用的资源路径通常以 `/` 开头。
- `content/`：内容源文件，修改可能影响静态生成、Feed、sitemap 和路由契约。
- `docs/`：迁移和维护说明；公开 URL 发生变化时同步更新路由映射。
