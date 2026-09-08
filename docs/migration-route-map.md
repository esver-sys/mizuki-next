# Astro 到 Next.js 迁移路由表

本文档记录 Mizuki 源项目到当前 Next.js App Router 实现的公开 URL 契约。除非用户明确要求，新增或修改路由时应保持 URL、尾部斜杠和功能开关行为兼容，并同步更新本表与 [`INDEX.md`](../INDEX.md)。

## 页面与内容路由

| 源项目公开路由    | Next.js 实现                                       | 渲染方式与说明                                                                     |
| ----------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `/`               | `app/page.tsx`                                     | 服务端页面；首页文章列表、分类栏和分页。                                           |
| `/{page}/`        | `app/[...permalink]/page.tsx`                      | 服务端动态路由；数字路径表示首页分页，例如 `/2/`。                                 |
| `/posts/{slug}/`  | `app/posts/[...slug]/page.tsx`                     | 服务端静态参数文章路由；支持嵌套 slug。                                            |
| `/posts/{alias}/` | `app/posts/[...slug]/page.tsx`                     | 文章 `alias` 的兼容入口。                                                          |
| 根路径固定链接    | `app/[...permalink]/page.tsx`                      | 由 `permalink` front matter 或 `permalinkConfig` 生成；与默认 `/posts/` 路径区分。 |
| `/archive/`       | `app/archive/page.tsx`                             | 服务端页面；支持 `tag`、`category` 和 `uncategorized` 查询参数。                   |
| `/about/`         | `app/about/page.tsx` + `content/spec/about.md`     | 服务端页面；规格 Markdown 在服务端解析。                                           |
| `/friends/`       | `app/friends/page.tsx` + `content/spec/friends.md` | 服务端页面与客户端筛选。                                                           |

## 特色页面

| 源项目公开路由  | Next.js 实现               | 渲染方式与说明                                                   |
| --------------- | -------------------------- | ---------------------------------------------------------------- |
| `/anime/`       | `app/anime/page.tsx`       | 服务端页面；数据来自本地或配置的数据源。                         |
| `/diary/`       | `app/diary/page.tsx`       | 服务端页面；`DiaryClient` 负责筛选和可选 API 请求。              |
| `/projects/`    | `app/projects/page.tsx`    | 服务端页面与卡片组件。                                           |
| `/skills/`      | `app/skills/page.tsx`      | 服务端页面与客户端筛选。                                         |
| `/timeline/`    | `app/timeline/page.tsx`    | 服务端页面与时间线数据。                                         |
| `/devices/`     | `app/devices/page.tsx`     | 服务端页面与客户端交互。                                         |
| `/ai-tools/`    | `app/ai-tools/page.tsx`    | 服务端页面与工具卡片。                                           |
| `/tools/`       | `app/tools/page.tsx`       | 服务端页面与自制工具卡片、分类筛选和搜索。                       |
| `/albums/`      | `app/albums/page.tsx`      | 服务端扫描相册目录；隐藏相册不进入集合。                         |
| `/albums/{id}/` | `app/albums/[id]/page.tsx` | 服务端生成相册内容；密码相册经服务端校验后返回短期签名媒体 URL。 |

特色页面由 `siteConfig.featurePages` 控制：关闭后页面返回 404，导航项和 sitemap 条目也会被过滤。当前 `getAlbums()` 会在入口处过滤 `hidden: true` 的相册，因此隐藏相册不会生成可访问的详情参数。

## Feed、Metadata 与 API

| 源项目公开路由                  | Next.js 实现                                 | 响应内容                                                                    |
| ------------------------------- | -------------------------------------------- | --------------------------------------------------------------------------- |
| `/rss/`                         | `app/rss/page.tsx`                           | RSS 说明页，由服务端组件渲染。                                              |
| `/atom/`                        | `app/atom/page.tsx`                          | Atom 说明页，由服务端组件渲染。                                             |
| `/rss.xml`                      | `app/rss.xml/route.ts` + `src/lib/feeds.ts`  | RSS 2.0 XML Route Handler；排除草稿和加密文章。                             |
| `/atom.xml`                     | `app/atom.xml/route.ts` + `src/lib/feeds.ts` | Atom XML Route Handler；排除草稿和加密文章。                                |
| `/robots.txt`                   | `app/robots.ts`                              | Next.js Metadata 路由；禁止 `/api/`，指向 `/sitemap.xml`。                  |
| `/sitemap.xml`                  | `app/sitemap.ts`                             | Next.js Metadata 路由；公开文章、启用页面和未加密相册。                     |
| `/og/{slug}.png`                | `app/og/[...slug]/route.tsx`                 | Node.js Route Handler；使用 `sharp` 生成文章 Open Graph PNG。草稿返回 404。 |
| `/api/allPostMeta.json`         | `app/api/allPostMeta.json/route.ts`          | 已发布文章元数据；加密文章仍返回标题、URL 和密码布尔标记，不返回正文。      |
| `/api/calendar-data.json`       | `app/api/calendar-data.json/route.ts`        | 已发布文章的日期和 URL。                                                    |
| `/api/unlock/post/{slug}`       | `app/api/unlock/post/[...slug]/route.ts`     | 服务端校验密码后返回加密文章正文与目录。                                    |
| `/api/unlock/album/{id}`        | `app/api/unlock/album/[id]/route.ts`         | 服务端校验密码后返回签名媒体 URL。                                          |
| `/api/media/album/{id}/{index}` | `app/api/media/album/[id]/[index]/route.ts`  | 校验短期签名后提供受保护媒体。                                              |

所有绝对 URL 都以 `siteConfig.siteURL` 为基础。`next.config.mjs` 启用尾部斜杠、远程图片模式和安全响应头；不要在页面中另行实现冲突的 URL 或 Metadata 逻辑。

## 内容与迁移边界

- 文章由 `src/lib/content.ts` 读取 `content/posts/**/*.md` 和 `*.mdx`；`.mdx` 使用普通 Markdown 解析器，不执行 JSX 或 MDX 组件，front matter 必须包含非空 `title` 和 `published`。
- 生产环境排除草稿；Feed、sitemap 和 OG 路由不会公开草稿。
- Feed 排除加密文章；加密正文和标题目录仅在服务端验证密码后由解锁 API 返回。受保护相册原图位于 `content/albums/`，必须配置 `CONTENT_MEDIA_SIGNING_SECRET`。
- `scripts/check-migration.mjs` 会忽略 `.git/`、`.next/` 和 `node_modules/`，检查 `.astro`、`.svelte`、Astro import/API 以及 Astro 依赖。
- 目标项目不得新增 Astro/Svelte 运行时依赖、文件、集成或专属 API；迁移检查必须通过。

修改路由、内容解析、加密、Feed、Metadata 或迁移边界时，应同步更新本表、[`INDEX.md`](../INDEX.md) 和针对性测试。
