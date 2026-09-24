# 路由与接口

## 页面

| URL                                                                                                | 实现                                              | 说明                                      |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ----------------------------------------- |
| `/`、`/{page}/`                                                                                    | `app/page.tsx`、`app/[...permalink]/page.tsx`     | 首页与数字分页                            |
| `/{permalink}/`                                                                                    | `app/[...permalink]/page.tsx`                     | 配置生成的根路径固定链接与规格页回退匹配  |
| `/posts/{slug}/`、`/posts/{alias}/`                                                                | `app/posts/[...slug]/page.tsx`                    | 默认文章路径与 `alias` 兼容路径           |
| `/archive/`                                                                                        | `app/archive/page.tsx`                            | 按年份、分类和标签浏览                    |
| `/about/`                                                                                          | `app/about/page.tsx`                              | 渲染 `content/spec/about.md`              |
| `/friends/`                                                                                        | `app/friends/page.tsx`                            | 渲染 `content/spec/friends.md` 与友链数据 |
| `/anime/`、`/diary/`、`/projects/`、`/skills/`、`/timeline/`、`/devices/`、`/ai-tools/`、`/tools/` | 对应特色页面                                      | 由 `siteConfig.featurePages` 控制访问     |
| `/tools/video-converter/`                                                                          | `app/tools/video-converter/page.tsx`              | 浏览器本地视频转换                        |
| `/tools/image-converter/`                                                                          | `app/tools/image-converter/page.tsx`              | 浏览器 Canvas 本地转换 PNG/JPEG/WebP      |
| `/other/image-curve/`                                                                              | `app/other/image-curve/page.tsx`                  | 本地提取图片轮廓并生成 Desmos 数学曲线    |
| `/albums/`、`/albums/{id}/`                                                                        | `app/albums/page.tsx`、`app/albums/[id]/page.tsx` | 相册列表与详情                            |
| `/rss/`、`/atom/`                                                                                  | `app/rss/page.tsx`、`app/atom/page.tsx`           | 面向读者的 Feed 说明页和最近文章列表      |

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
