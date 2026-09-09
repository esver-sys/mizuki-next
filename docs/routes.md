# 路由与接口

## 页面

| URL                                                                                                | 实现                                          |
| -------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `/`、`/{page}/`                                                                                    | `app/page.tsx`、`app/[...permalink]/page.tsx` |
| `/posts/{slug}/`、`/posts/{alias}/`                                                                | `app/posts/[...slug]/page.tsx`                |
| `/archive/`                                                                                        | `app/archive/page.tsx`                        |
| `/about/`、`/friends/`                                                                             | 对应 `app/` 页面与 `content/spec/`            |
| `/anime/`、`/diary/`、`/projects/`、`/skills/`、`/timeline/`、`/devices/`、`/ai-tools/`、`/tools/` | 对应特色页面                                  |
| `/tools/video-converter/`                                                                          | `app/tools/video-converter/page.tsx`          | 浏览器本地视频转换                                                                        |
| `/tools/image-converter/`                                                                          | `app/tools/image-converter/page.tsx`          | `ImageConverter` 使用浏览器 Canvas 本地转换 PNG/JPEG/WebP；由 `featurePages.tools` 控制。 |
| `/albums/`、`/albums/{id}/`                                                                        | 相册列表与详情                                |

## Feed、Metadata 与 API

| URL                             | 实现                                            | 说明                       |
| ------------------------------- | ----------------------------------------------- | -------------------------- |
| `/rss.xml`、`/atom.xml`         | `app/rss.xml/route.ts`、`app/atom.xml/route.ts` | 排除草稿和加密文章         |
| `/robots.txt`、`/sitemap.xml`   | `app/robots.ts`、`app/sitemap.ts`               | Metadata 路由              |
| `/og/{slug}.png`                | `app/og/[...slug]/route.tsx`                    | 动态生成 OG 图片           |
| `/api/allPostMeta.json`         | 对应 Route Handler                              | 返回已发布文章非正文元数据 |
| `/api/calendar-data.json`       | 对应 Route Handler                              | 返回日期和 URL             |
| `/api/unlock/post/{slug}`       | 对应 Route Handler                              | 服务端校验后返回正文与目录 |
| `/api/unlock/album/{id}`        | 对应 Route Handler                              | 校验密码并签发媒体 URL     |
| `/api/media/album/{id}/{index}` | 对应 Route Handler                              | 校验签名后提供媒体         |

新增、删除或修改公开路由时，同步更新本文件、`INDEX.md` 和相关测试。
