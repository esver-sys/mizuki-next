# Mizuki Next 项目索引

这是面向维护者的代码地图。需要定位路由、修改功能，或追踪 Markdown 从源文件到页面与 Feed 的处理流程时，请从这里开始。安装、日常开发和内容作者说明见 [`README.md`](./README.md)。

## 文档索引

| 文档                                                                    | 读者                 | 用途                                             |
| ----------------------------------------------------------------------- | -------------------- | ------------------------------------------------ |
| [`README.md`](./README.md)                                              | 所有开发者与内容作者 | 安装、命令、配置、文章编写、公共路由和排障。     |
| [`AGENTS.md`](./AGENTS.md)                                              | 维护者与代理         | 项目边界、架构约束、内容规则和交付验证要求。     |
| [`FORMATTING.md`](./FORMATTING.md)                                      | 所有贡献者           | Prettier、ESLint、EditorConfig 和 VS Code 规范。 |
| [`GIT_GUIDELINES.md`](./GIT_GUIDELINES.md)                              | 所有贡献者           | Conventional Commits、分支策略和 Git 工具说明。  |
| 文档结构见 [`docs/`](./docs/)，按架构、路由、内容、安全和开发主题组织。 |
| [`public/images/albums/README.md`](./public/images/albums/README.md)    | 相册内容作者         | 本地相册、外链相册和密码保护相册的数据格式。     |

## 运行时拓扑

```text
app/layout.tsx
  -> 全局 CSS、Metadata、主题初始化、MusicProvider
  -> MainGrid
       -> Navbar、Banner、Sidebar、Footer、Runtime
       -> 页面路由或 Route Handler
            -> src/lib/content.ts / src/lib/feeds.ts / src/lib/*.ts
            -> src/data/*.ts / content/spec/*.md
            -> src/components/features/* / src/components/ui/*
            -> src/styles/*
```

页面和布局默认是服务端组件。需要浏览器状态、事件处理器或浏览器专用依赖的逻辑集中在 `Runtime.tsx`、`MusicPlayer.tsx`、`DiaryClient.tsx`、`EncryptedContent.tsx`、`FilteredCollection.tsx`、`post-client.tsx` 和相关客户端 UI 中。

## 路由索引

### 页面与文章

| 公共 URL          | 源码入口                                                             | 主要职责                                                                                       |
| ----------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `/`               | [`app/page.tsx`](./app/page.tsx)                                     | 首页个人空间 Bento 导览（专题、工具、项目、相册与快捷导航）；文章浏览统一由 `/archive/` 承接。 |
| `/{page}/`        | [`app/[...permalink]/page.tsx`](./app/%5B...permalink%5D/page.tsx)   | 首页分页；数字段由同一动态路由处理。                                                           |
| `/archive/`       | [`app/archive/page.tsx`](./app/archive/page.tsx)                     | 按年份、分类和标签浏览文章。                                                                   |
| `/about/`         | [`app/about/page.tsx`](./app/about/page.tsx)                         | 读取并渲染 `content/spec/about.md`。                                                           |
| `/posts/{slug}/`  | [`app/posts/[...slug]/page.tsx`](./app/posts/%5B...slug%5D/page.tsx) | 默认文章路径，也处理文章目录 slug。                                                            |
| `/posts/{alias}/` | [`app/posts/[...slug]/page.tsx`](./app/posts/%5B...slug%5D/page.tsx) | 文章 `alias` 的兼容路径。                                                                      |
| `/{permalink}/`   | [`app/[...permalink]/page.tsx`](./app/%5B...permalink%5D/page.tsx)   | 配置生成的根路径固定链接和规格页回退匹配。                                                     |

文章 [`content/posts/ai_learn.md`](./content/posts/ai_learn.md) 通过 `/posts/ai_learn/` 提供前端转 AI 全栈软件开发工程师的 16 周学习路线与 GitHub 资源手册。

### 特色页面

| 公共 URL                  | 源码入口                                                                     | 数据与交互                                                                                                    |
| ------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `/anime/`                 | [`app/anime/page.tsx`](./app/anime/page.tsx)                                 | `src/data/anime.ts` 或站点配置指定的数据源。                                                                  |
| `/diary/`                 | [`app/diary/page.tsx`](./app/diary/page.tsx)                                 | 静态日记数据，可选由 `diaryApiUrl` 提供客户端数据。                                                           |
| `/friends/`               | [`app/friends/page.tsx`](./app/friends/page.tsx)                             | `src/data/friends.ts`、标签筛选和 `content/spec/friends.md`。                                                 |
| `/projects/`              | [`app/projects/page.tsx`](./app/projects/page.tsx)                           | `src/data/projects.ts` 和卡片列表。                                                                           |
| `/skills/`                | [`app/skills/page.tsx`](./app/skills/page.tsx)                               | `src/data/skills.ts` 和筛选。                                                                                 |
| `/timeline/`              | [`app/timeline/page.tsx`](./app/timeline/page.tsx)                           | `src/data/timeline.ts` 和时间顺序。                                                                           |
| `/devices/`               | [`app/devices/page.tsx`](./app/devices/page.tsx)                             | `src/data/devices.ts` 和客户端交互。                                                                          |
| `/ai-tools/`              | [`app/ai-tools/page.tsx`](./app/ai-tools/page.tsx)                           | `src/data/ai-tools.ts` 和工具目录。                                                                           |
| `/tools/`                 | [`app/tools/page.tsx`](./app/tools/page.tsx)                                 | `src/data/tools.ts` 和自制工具目录。                                                                          |
| `/tools/media-converter/` | [`app/tools/media-converter/page.tsx`](./app/tools/media-converter/page.tsx) | `MediaConverter` 整合本地图片（Canvas）与视频（FFmpeg WebAssembly）转换工作台；由 `featurePages.tools` 控制。 |
| `/tools/video-converter/` | [`app/tools/video-converter/page.tsx`](./app/tools/video-converter/page.tsx) | 兼容入口，重定向至 `/tools/media-converter/?mode=video`；由 `featurePages.tools` 控制。                       |
| `/tools/image-converter/` | [`app/tools/image-converter/page.tsx`](./app/tools/image-converter/page.tsx) | 兼容入口，重定向至 `/tools/media-converter/?mode=image`；由 `featurePages.tools` 控制。                       |
| `/albums/`                | [`app/albums/page.tsx`](./app/albums/page.tsx)                               | 扫描公开与受保护相册目录，过滤隐藏相册。                                                                      |
| `/albums/{id}/`           | [`app/albums/[id]/page.tsx`](./app/albums/%5Bid%5D/page.tsx)                 | 相册详情、Fancybox 画廊和服务端密码解锁。                                                                     |

特色页面在页面入口使用 `siteConfig.featurePages` 做访问控制；`src/lib/navigation.ts` 使用同一配置过滤导航；`app/sitemap.ts` 使用同一配置过滤 sitemap。新增、删除或重命名特色路由时，必须同步更新这三处行为及 [`docs/routes.md`](./docs/routes.md)。

### Feed、Metadata 与 API

| 公共 URL                        | 源码入口                                                                                           | 响应内容                                               |
| ------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `/rss/`、`/atom/`               | [`app/rss/page.tsx`](./app/rss/page.tsx)、[`app/atom/page.tsx`](./app/atom/page.tsx)               | 面向读者的 Feed 说明页和最近文章列表。                 |
| `/rss.xml`                      | [`app/rss.xml/route.ts`](./app/rss.xml/route.ts)                                                   | RSS 2.0 XML；排除草稿和加密文章。                      |
| `/atom.xml`                     | [`app/atom.xml/route.ts`](./app/atom.xml/route.ts)                                                 | Atom XML；排除草稿和加密文章。                         |
| `/robots.txt`                   | [`app/robots.ts`](./app/robots.ts)                                                                 | 允许站点内容、禁止 `/api/`，并指向 sitemap。           |
| `/sitemap.xml`                  | [`app/sitemap.ts`](./app/sitemap.ts)                                                               | 静态页、启用的特色页、公开文章和未加密相册。           |
| `/og/{slug}.png`                | [`app/og/[...slug]/route.tsx`](./app/og/%5B...slug%5D/route.tsx)                                   | Node.js Route Handler 生成文章 Open Graph PNG。        |
| `/api/allPostMeta.json`         | [`app/api/allPostMeta.json/route.ts`](./app/api/allPostMeta.json/route.ts)                         | 已发布文章元数据；加密文章只保留元数据和密码布尔标记。 |
| `/api/calendar-data.json`       | [`app/api/calendar-data.json/route.ts`](./app/api/calendar-data.json/route.ts)                     | 已发布文章的日期和 URL。                               |
| `/api/unlock/post/{slug}`       | [`app/api/unlock/post/[...slug]/route.ts`](./app/api/unlock/post/%5B...slug%5D/route.ts)           | 服务端校验密码后返回加密文章正文。                     |
| `/api/unlock/album/{id}`        | [`app/api/unlock/album/[id]/route.ts`](./app/api/unlock/album/%5Bid%5D/route.ts)                   | 服务端校验相册密码并签发短期媒体 URL。                 |
| `/api/media/album/{id}/{index}` | [`app/api/media/album/[id]/[index]/route.ts`](./app/api/media/album/%5Bid%5D/%5Bindex%5D/route.ts) | 校验签名后提供受保护媒体。                             |

站点的 `metadataBase`、canonical、Feed、sitemap、robots 和 Open Graph 绝对 URL 都从 `siteConfig.siteURL` 派生。修改 URL 格式时应同时检查 `src/lib/content.ts`、`src/lib/post-metadata.ts`、`src/lib/feeds.ts` 和相关测试。

## 内容与数据流

1. `src/lib/content.ts` 递归读取 `content/posts/**/*.md` 和 `*.mdx`，并读取 `content/spec/*.md`；`.mdx` 使用普通 Markdown 解析器，不执行 JSX 或 MDX 组件。
2. `gray-matter` 解析 front matter；`title` 和 `published` 缺失时，文章加载会失败，无法解析的日期当前回退到 Unix epoch。
3. `getAllPosts()` 规范化 slug，计算封面路径、字数和阅读时间，按环境过滤草稿，再生成文章 URL、置顶排序和前后文章摘要。
4. `renderMarkdown()` 使用 unified、remark 和 rehype 管线生成 HTML，同时收集标题目录；图片相对路径按文章 slug 转换。
5. 页面路由通过 `PostArticle` 渲染正文；加密文章的密码只在服务端按 scrypt 哈希校验，成功后由解锁 API 返回正文与目录。
6. `src/lib/feeds.ts` 复用文章与 Markdown 管线，清理 HTML，并排除草稿和加密文章。
7. API Route Handler 和 sitemap 复用文章集合，但公开元数据 API 仍可能包含已发布加密文章的标题、URL 等非正文信息。

相册由 `src/lib/albums.ts` 扫描 `public/images/albums/` 和 `content/albums/`：缺少 `info.json`、封面或必需外链字段的目录会被忽略，`hidden: true` 的目录不会进入相册集合。含 `passwordHash` 的相册只允许放在 `content/albums/`，服务端在校验密码后签发短期媒体 URL；必须在部署环境设置 `CONTENT_MEDIA_SIGNING_SECRET`。

SQLite（`better-sqlite3`）已作为可选存储引入：服务端模块 `src/lib/sqlite.ts` 提供懒加载单例连接，默认文件为项目根目录 `data/mizuki.db`，可用 `SQLITE_DB_PATH` 覆盖；当前仅引入，暂无业务使用。

## 配置索引

应用代码通过 `@/config` 或 `@/config/<file>` 导入配置。

| 配置内容                                         | 文件                                                                  |
| ------------------------------------------------ | --------------------------------------------------------------------- |
| 站点身份、语言、功能开关、横幅、壁纸、目录和 SEO | `src/config/siteConfig.ts`                                            |
| 导航与预设链接                                   | `src/config/navBarConfig.ts`、`src/constants/link-presets.ts`         |
| 个人资料和社交链接                               | `src/config/profileConfig.ts`                                         |
| 侧边栏、Widget 顺序和断点                        | `src/config/sidebarConfig.ts`                                         |
| Markdown 增强和 PlantUML                         | `src/config/markdownConfig.ts`                                        |
| 许可协议、固定链接和分享                         | `licenseConfig.ts`、`permalinkConfig.ts`、`shareConfig.ts`            |
| 评论、音乐和效果                                 | `commentConfig.ts`、`musicConfig.ts`、`effectsConfig.ts`              |
| 公告、页脚和代码块                               | `announcementConfig.ts`、`footerConfig.ts`、`expressiveCodeConfig.ts` |
| 相关文章和随机文章                               | `relatedPostsConfig.ts`、`randomPostsConfig.ts`                       |
| 特色页面数据                                     | `src/data/*.ts`                                                       |
| 翻译                                             | `src/i18n/i18nKey.ts`、`src/i18n/languages/*.ts`                      |

## 构建与质量门禁

`pnpm check` 的实际执行顺序来自 `package.json`：

```text
check:migration -> type-check -> lint -> format:check -> test -> build
```

不要以开发服务器能够打开页面替代生产构建；文章集合、动态参数、Metadata 路由和图片生成路径都可能在构建阶段暴露问题。

## Redis 内容与文章阅读布局

- `content/posts/redis/beginner/`：6 篇入门课程；`content/posts/redis/advanced/`：8 篇进阶课程。统一分类 Redis，使用阶段标签与编号标题；完整学习目录在 `/posts/redis/beginner/01-getting-started/`，课间链接写在正文中，不依赖博客发布时间排序。
- `content/posts/ai_learn.md` 与 `/posts/ai_learn/` 保留原有 AI 学习路线内容及分类。
- `MainGrid` 保持服务端组件，内容外层使用 `.reading-layout`。`ReadingWidthButton` 在当前文章内切换 `data-reader-wide`，离开路由时清理，不写入 localStorage；`src/styles/reading.css` 负责全宽、侧栏隐藏、缩放恢复和正文防溢出。
- `renderMarkdown()` 仅为文章覆盖默认代码折叠状态，规格页保留原配置；Markdown 管线为表格生成可聚焦的滚动容器。`Runtime` 复用浮动目录、复制和折叠交互，复制按钮位于代码滚动区外。
- 旧示例正文中仍被测试引用的内容移至 `tests/fixtures/posts/`；`tests/fixtures/reading-formats.md` 覆盖复杂阅读格式，`tests/redis-learning.test.mjs` 验证课程、导航、保留文章和公开输出契约。旧示例地址不再解析，也不进入 Feed、sitemap 或文章元数据 API。
- 移除根级 `app/loading.tsx`，避免在文章存在性检查前发送流式 HTTP 200；保留根布局现有 `PageProgress` 导航进度。文章参数、别名与固定链接规则不变；`tests/verify-reading-production.mjs` 面向生产服务验证真实状态码。
