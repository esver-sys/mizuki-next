# 路由与接口

## 页面

| URL                                                                                                | 实现                                              | 说明                                              |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------- |
| `/`、`/{page}/`                                                                                    | `app/page.tsx`、`app/[...permalink]/page.tsx`     | 首页与数字分页                                    |
| `/{permalink}/`                                                                                    | `app/[...permalink]/page.tsx`                     | 配置生成的根路径固定链接与规格页回退匹配          |
| `/posts/{slug}/`、`/posts/{alias}/`                                                                | `app/posts/[...slug]/page.tsx`                    | 默认文章路径与 `alias` 兼容路径                   |
| `/archive/`                                                                                        | `app/archive/page.tsx`                            | 按年份、分类和标签浏览                            |
| `/about/`                                                                                          | `app/about/page.tsx`                              | 渲染 `content/spec/about.md`                      |
| `/friends/`                                                                                        | `app/friends/page.tsx`                            | 渲染 `content/spec/friends.md` 与友链数据         |
| `/anime/`、`/diary/`、`/projects/`、`/skills/`、`/timeline/`、`/devices/`、`/ai-tools/`、`/tools/` | 对应特色页面                                      | 由 `siteConfig.featurePages` 控制访问             |
| `/tools/media-converter/`                                                                          | `app/tools/media-converter/page.tsx`              | 统一的本地图片与视频格式转换工作台                |
| `/tools/video-converter/`                                                                          | `app/tools/video-converter/page.tsx`              | 兼容重定向至 `/tools/media-converter/?mode=video` |
| `/tools/image-converter/`                                                                          | `app/tools/image-converter/page.tsx`              | 兼容重定向至 `/tools/media-converter/?mode=image` |
| `/albums/`、`/albums/{id}/`                                                                        | `app/albums/page.tsx`、`app/albums/[id]/page.tsx` | 相册列表与详情                                    |
| `/rss/`、`/atom/`                                                                                  | `app/rss/page.tsx`、`app/atom/page.tsx`           | 面向读者的 Feed 说明页和最近文章列表              |

文章 `/posts/ai_learn/` 对应 `content/posts/ai_learn.md`，内容为前端转 AI 全栈软件开发工程师的 16 周学习路线与 GitHub 资源手册。

## Feed、Metadata 与 API

| URL                             | 实现                                            | 说明                                      |
| ------------------------------- | ----------------------------------------------- | ----------------------------------------- |
| `/rss.xml`、`/atom.xml`         | `app/rss.xml/route.ts`、`app/atom.xml/route.ts` | 排除草稿和加密文章                        |
| `/robots.txt`、`/sitemap.xml`   | `app/robots.ts`、`app/sitemap.ts`               | Metadata 路由；排除草稿、加密与受保护内容 |
| `/og/{slug}.png`                | `app/og/[...slug]/route.tsx`                    | 动态生成 OG 图片；排除草稿和加密文章      |
| `/api/allPostMeta.json`         | 对应 Route Handler                              | 返回已发布文章非正文元数据                |
| `/api/calendar-data.json`       | 对应 Route Handler                              | 返回日期和 URL                            |
| `/api/unlock/post/{slug}`       | 对应 Route Handler                              | 服务端校验后返回正文与目录；带速率限制    |
| `/api/unlock/album/{id}`        | 对应 Route Handler                              | 校验密码并签发媒体 URL；带速率限制        |
| `/api/media/album/{id}/{index}` | 对应 Route Handler                              | 校验签名后提供媒体                        |

新增、删除或修改公开路由时，同步更新本文件、`INDEX.md` 和相关测试。

## Redis 学习系列与旧文章移除

Redis 课程沿用默认文章路由，不新增 App Router 页面类型：

- `/posts/redis/beginner/{lesson}/`：6 篇入门文档，编号英文文件名映射为 lesson。
- `/posts/redis/advanced/{lesson}/`：8 篇进阶文档。
- `/posts/redis/beginner/01-getting-started/`：课程起点，正文列出全部 14 篇课程地址。
- `/archive/?category=Redis`：Redis 分类；可结合现有 tag 参数筛选入门或进阶。
- `/posts/ai_learn/`：保留原 AI 全栈 16 周路线，不改变 slug、分类或正文。

原 `/posts/guide/`、`/posts/video/`、`/posts/markdown-tutorial/`、`/posts/markdown-mermaid/`、`/posts/markdown-extended/`、`/posts/image-grid-demo/`、`/posts/encrypted-post/`、`/posts/encrypted-example/` 和 `/posts/draft/` 不再对应文章，访问返回 404，不设置重定向。公开集合现有 15 篇文章，其中 14 篇属于 Redis；Feed、sitemap、首页、归档及元数据 API 复用该集合。

根级不设置 `loading.tsx` 流式加载边界，避免在文章存在性检查前发送 HTTP 200，造成软 404。导航进度继续由根布局中的 `PageProgress` 提供；文章参数、别名和固定链接规则保持原有行为。状态码使用生产服务验证。
