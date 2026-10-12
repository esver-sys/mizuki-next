# Mizuki Next

Mizuki Next 是一个基于 Next.js App Router、React 19 和 TypeScript 的个人博客与内容站点。项目使用服务端 Markdown 管线和 Tailwind CSS；只有需要浏览器 API、状态或事件处理时才使用客户端组件。

项目保持稳定的公开 URL 与页面行为，使用 Next.js App Router 提供完整的内容站点能力。

## 环境要求

- Node.js `>=20.9.0`
- pnpm `11.5.3`（由 `package.json` 的 `packageManager` 字段声明）

## 快速开始

在项目根目录执行：

```bash
pnpm install
pnpm dev
```

开发服务器默认地址为 <http://localhost:5321>。验证生产构建：

```bash
pnpm build
pnpm start
```

`.env.example` 目前提供可选的内容仓库同步变量与 SQLite 数据库路径模板。复制为 `.env.local` 后再填写实际值；不要把密钥提交到 `src/config/`、`public/` 或 Git。

项目已引入 SQLite（`better-sqlite3`）作为可选存储，服务端通过 `src/lib/sqlite.ts` 获取连接（默认 `data/mizuki.db`，可用 `SQLITE_DB_PATH` 覆盖）；当前仅引入，暂无业务使用。

## 常用命令

| 命令                | 用途                                                         |
| ------------------- | ------------------------------------------------------------ |
| `pnpm dev`          | 启动 Next.js 开发服务器。                                    |
| `pnpm build`        | 创建生产构建。                                               |
| `pnpm start`        | 启动已生成的生产构建。                                       |
| `pnpm type-check`   | 执行 TypeScript 类型检查，不生成输出文件。                   |
| `pnpm lint`         | 执行 Next.js ESLint 检查。                                   |
| `pnpm format`       | 使用 Prettier 格式化项目文件，会修改文件。                   |
| `pnpm format:check` | 检查 Prettier 格式，不修改文件。                             |
| `pnpm test`         | 执行 `tests/*.test.mjs` 中的 Node.js 测试。                  |
| `pnpm check`        | 依次执行迁移检查、类型检查、Lint、格式检查、测试和生产构建。 |

`pnpm check` 是交付前的完整验证命令。

## 项目结构

```text
app/                 App Router 页面、布局、Metadata 路由和 Route Handler
content/posts/       Markdown 文章与文章资源
content/spec/        About、Friends 等页面规格内容
public/              浏览器直接访问的图片、字体和相册资源
src/components/      页面壳层、功能组件和可复用 UI 组件
src/config/          站点、导航、功能和 Widget 配置
src/data/            特色页面的数据记录
src/i18n/            翻译键与语言字典
src/lib/             内容加载、Markdown、Feed、导航、加密和服务端辅助函数
src/styles/          全局 CSS 与功能页面样式
src/types/           共享 TypeScript 类型
scripts/             维护和迁移检查脚本
tests/               内容、路由、加密和迁移契约测试
docs/                维护说明与公开路由映射
```

维护者入口见 [`INDEX.md`](./INDEX.md)；格式与编辑器规范见 [`FORMATTING.md`](./FORMATTING.md)；提交和分支规范见 [`GIT_GUIDELINES.md`](./GIT_GUIDELINES.md)；系统文档见 [`docs/`](./docs/)。

## 编写文章

将 `.md` 或 `.mdx` 文件放在 `content/posts/` 下。内容加载器会递归扫描子目录；目录形式的文章使用 `index.md`，同目录可以放置相对图片资源。每篇文章的 front matter 必须包含非空的 `title` 和 `published`。`.mdx` 目前沿用同一套 Markdown 解析器，不会执行 JSX 或 MDX 组件。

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

支持的 front matter 字段：

| 字段                        | 说明                                                                                                            |
| --------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `title`、`published`        | 必填；标题必须是非空字符串，发布日期必须存在，建议使用可解析的日期值。                                          |
| `updated`                   | 可选的最后修改时间，用于文章元数据和 sitemap。                                                                  |
| `description`、`image`      | 文章摘要和封面图。                                                                                              |
| `tags`、`category`、`lang`  | 标签、分类和文章语言。                                                                                          |
| `pinned`、`priority`        | 是否置顶以及置顶排序；`priority` 数值越小越靠前。                                                               |
| `author`、`sourceLink`      | 作者和来源链接。                                                                                                |
| `licenseName`、`licenseUrl` | 文章许可协议及其链接。                                                                                          |
| `draft`                     | `true` 时仅在非生产环境内容集合中保留。                                                                         |
| `encrypted`、`passwordHash` | 启用服务端密码校验。设置 `encrypted: true` 时必须提供由 `pnpm password:hash <password>` 生成的 `passwordHash`。 |
| `hideHomeContent`           | 是否在首页隐藏公开摘要；加密文章建议设为 `true`。                                                               |
| `alias`、`permalink`        | 兼容旧链接或指定固定链接。                                                                                      |

文章 URL 的处理规则如下：

- 默认使用 `/posts/{slug}/`；`alias` 可作为 `/posts/{alias}/` 的替代路径。
- `permalink` 优先级最高；启用 `src/config/permalinkConfig.ts` 后，还可以按模板生成根路径固定链接。
- 相对图片路径按文章文件所在目录解析，并由 `/content/posts/...` 提供；以 `/` 开头的路径按 `public/` 静态资源处理，远程 URL 保持不变。使用相对图片时，需要确保对应资源存在于 `public/content/posts/`。
- 草稿不会出现在生产页面、API、sitemap 或 OG 图片中。
- 加密文章仍会进入文章集合，并且首页始终不显示正文摘要。解锁请求只会在服务端校验 scrypt 哈希，正文和标题目录不会写入初始 HTML、RSC payload、RSS/Atom 或相关文章；公开元数据 API 仍会返回已发布文章的标题、URL 与 `password` 布尔标记。
- 受保护相册放在 `content/albums/<id>/`，不要放入 `public/`。部署时必须设置随机的 `CONTENT_MEDIA_SIGNING_SECRET`，用于生成五分钟有效的签名媒体 URL。

Markdown 管线支持 GFM、数学公式、代码高亮、Mermaid、PlantUML、Mizuki 指令、原始 HTML、标题锚点、图片链接以及使用相同解析器的 `.mdx` 扩展名文件。实现位于 `src/lib/content.ts` 与 `src/lib/markdown-plugins.ts`。

## 配置

公开配置统一从 `src/config/index.ts` 导入；修改配置结构时同步更新 `src/types/config.ts`。常用配置文件如下：

| 文件                                            | 控制内容                                                                      |
| ----------------------------------------------- | ----------------------------------------------------------------------------- |
| `siteConfig.ts`                                 | 站点标题、语言、`siteURL`、主题色、特色页面开关、横幅、目录和 SEO 默认值。    |
| `navBarConfig.ts`                               | 预设链接、自定义链接、外部链接和嵌套导航。                                    |
| `profileConfig.ts`                              | 头像、个人资料和社交链接。                                                    |
| `sidebarConfig.ts`                              | Widget 位置、顺序、动画和响应式断点。                                         |
| `markdownConfig.ts`                             | 图片网格、Wiki Link 和 PlantUML 设置。                                        |
| `permalinkConfig.ts`                            | 可选的文章 URL 生成格式。                                                     |
| `commentConfig.ts`                              | Twikoo 或 Giscus 评论配置。                                                   |
| `musicConfig.ts`                                | 本地音乐或 Meting 播放器配置。                                                |
| `relatedPostsConfig.ts`、`randomPostsConfig.ts` | 相关文章和随机文章数量与开关。                                                |
| `src/data/*.ts`                                 | Anime、Diary、Friends、Projects、Skills、Timeline、Devices 和 AI Tools 数据。 |

`siteConfig.featurePages` 控制特色页面是否可访问，`src/lib/navigation.ts` 会同步过滤对应导航项；关闭功能时无需另行修改路由代码。站点 URL、canonical、Feed、sitemap 和 Open Graph 绝对 URL 均应从 `siteConfig.siteURL` 派生，该值建议以 `/` 结尾。

## 公共路由

| 类型      | URL                                                                       | 说明                                  |
| --------- | ------------------------------------------------------------------------- | ------------------------------------- |
| 页面      | `/`、`/{page}/`、`/archive/`、`/about/`                                   | 首页分页、归档和规格内容页。          |
| 文章      | `/posts/{slug}/`、根路径固定链接                                          | 默认文章路径、别名和 permalink 路径。 |
| 特色页面  | `/anime/`、`/diary/`、`/friends/`、`/projects/`、`/skills/`、`/timeline/` | 由对应功能开关控制。                  |
| 特色页面  | `/devices/`、`/ai-tools/`、`/albums/`、`/albums/{id}/`                    | 设备、AI 工具和相册。                 |
| Feed 页面 | `/rss/`、`/atom/`                                                         | Feed 使用说明和最近文章列表。         |
| Feed 数据 | `/rss.xml`、`/atom.xml`                                                   | RSS 2.0 和 Atom XML Route Handler。   |
| Metadata  | `/robots.txt`、`/sitemap.xml`                                             | Next.js Metadata 路由。               |
| 图片      | `/og/{slug}.png`                                                          | 动态生成文章 Open Graph PNG。         |
| API       | `/api/allPostMeta.json`、`/api/calendar-data.json`                        | 公开文章元数据和日历数据。            |

完整的源码入口和系统文档见 [`INDEX.md`](./INDEX.md) 与 [`docs/`](./docs/)。

## 架构约束

### 视频编码转换

`/tools/` 提供视频转换入口，`/tools/video-converter/` 支持输出 MP4（H.264/AAC）和 WebM（VP8/Opus），可选择画质、最高分辨率以及是否保留第一条音轨。分辨率保持比例，不放大视频，并对齐到偶数像素；字幕和额外音轨不保留。两个页面及 sitemap 入口均受 `siteConfig.featurePages.tools` 控制。

视频只在浏览器内处理，不上传服务器。单文件上限为 200 MB，单次转换最长 30 分钟；实际内存消耗可能高于文件体积，移动设备宜使用短视频。输入格式是否可转换取决于 FFmpeg 内置解码器，浏览器不能预览的格式仍可尝试转换。转换失败会显示错误，取消会终止 Worker 并释放引擎内存。

`pnpm dev`、`pnpm build` 和 `pnpm start` 统一通过 `scripts/next.mjs` 运行。脚本会准备锁定版本的 `@ffmpeg/core` 单线程引擎，将文件复制到被 Git 忽略的 `public/ffmpeg/`；开发模式默认启用 Turbopack，服务端口通过 `PORT` 环境变量设置（默认 `5321`）。首次转换按需从本站加载约 32 MB 资源，不依赖外部 CDN，也不需要跨源隔离响应头。部署时必须包含构建生成的 `public/ffmpeg/`；直接运行 `next dev` 或 `next build` 会跳过资源准备。FFmpeg core 使用 GPL-2.0-or-later，分发时应保留其许可证并遵守上游授权要求。

- 页面和布局默认使用服务端组件；浏览器状态、事件处理器或浏览器专用依赖放在职责明确的客户端组件中。
- 文件系统访问、Markdown 解析、Feed 生成和 Node 加密逻辑保留在服务端模块；客户端组件不得导入这些辅助函数。
- 使用 `tsconfig.json` 中声明的 `@/`、`@components/` 等路径别名；项目没有设置 `baseUrl`。
- 路由元数据使用 App Router Metadata API、Metadata 路由或 Route Handler，不额外写入与框架冲突的文档级元数据。

## 验证与排障

提交修改前运行：

```bash
pnpm check
```

不要手动编辑 `.next/`、`node_modules/` 或 `tsconfig.tsbuildinfo`。如果 `pnpm format:check` 报告格式问题，先运行 `pnpm format`，再查看变更是否超出本次任务范围。生成目录会被忽略，提交前应运行 `pnpm check` 完成完整验证。

### 图片转换

`/tools/image-converter/` 支持单张 PNG、JPEG、WebP、GIF 输入，输出 PNG、JPEG、WebP 或 ICO；AVIF、BMP 输出根据浏览器 Canvas 支持情况启用。文件完全在浏览器本地处理，不上传，也不加载额外转换引擎。支持点击选择、拖放、质量调节和下载；保留原始尺寸。文件须非空且不超过 30 MB，最多 4000 万像素，单边不超过 16384 像素。浏览器仍可能因设备资源或格式支持限制而转换失败，页面会显示错误。

PNG 和 ICO 无损输出，不使用质量参数；JPEG 将透明区域填充为白色；ICO 输出包含常用 favicon 尺寸；动画仅输出静态画面，原始 EXIF 等元数据不保留。输出文件不保证更小。页面、导航和 sitemap 入口均受 `siteConfig.featurePages.tools` 控制。图片与视频工具均使用 Tailwind 类名和站点颜色变量。

## Redis 学习系列与阅读模式

当前公开内容包含 Redis 分类的 14 篇课程（入门 6 篇、进阶 8 篇），以及保留的 [AI 全栈 16 周学习路线](/posts/ai_learn/)。从 [Redis 学习目录](/posts/redis/beginner/01-getting-started/) 开始，按正文的上一课、下一课导航学习；分类入口是 [Redis 归档](/archive/?category=Redis)。

课程位于 `content/posts/redis/beginner/` 和 `content/posts/redis/advanced/`，统一使用分类 `Redis`，以标签“入门”“进阶”和编号标题区分阶段，不扩展 front matter。第一课使用现有 `pinned` 字段置顶，方便直接找到学习目录。实验固定使用 `redis:7.4.11`，宿主机命令与 redis-cli 命令分别标注，键均采用 `learn:` 前缀。命令中的占位符必须先替换，资源清理只针对课程创建的实验资源。

文章标题区域的“展开全宽”按钮会隐藏两侧栏、解除内容区域总宽度限制，并以原字号阅读；“恢复布局”恢复站点缩放与侧栏。该设置不持久化，离开文章或刷新后恢复普通布局。浮动目录继续可用。

正文长表格、代码和公式在各自容器内横向滚动，代码默认完整展开，仍可手动折叠。桌面与移动端均保留键盘操作、焦点提示和 reduced-motion 支持。

原来的 8 篇演示文章（含草稿和加密示例）已移除，旧文章及别名地址返回 404；原有内容加载、加密和 Markdown 能力由测试专用 fixtures 继续验证，不再通过公开演示文章承载。

部署新增或删除文章后需重新运行 `pnpm build`，更新预渲染页面与 Feed。生产服务启动后，可运行 `pnpm exec node tests/verify-reading-production.mjs http://localhost:5321` 验证新文章、旧路径真实 404 和公开输出；自定义端口时替换 URL。根级不使用提前输出的流式 loading，导航进度保留现有 `PageProgress`。
