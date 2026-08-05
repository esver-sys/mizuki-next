# Mizuki Next 缺陷清单

> 审查日期：2026-08-04。修复完成于 2026-08-05；安全、配置、正确性和性能项均已处理，并以 `pnpm check`（迁移边界、类型、Lint、格式、测试、生产构建）验证。

## 1. 安全与保密性

| ID  | 严重程度 | 缺陷                                                         | 位置                                                                                                                                                                                                         | 影响                                                                                                                                     |
| --- | -------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | 高       | 加密文章的明文密码、密码提示与服务器绝对路径被序列化到客户端 | `MainGrid` 向客户端组件 `Navbar` 传入完整 `PostSummary[]`（`Navbar.tsx:1` 为 `"use client"`，`MainGrid.tsx:54`；`PostSummary` 含 `data.password`、`data.passwordHint`、`filePath`，见 `content.ts:244-248`） | 任意访客可在页面 HTML / RSC payload 中直接读取密码，加密功能失效。构建产物实测包含 `"password":"123456"` 与 `D:\Code Fille\...` 绝对路径 |
| S2  | 高       | 加密文章正文的标题大纲在解锁前泄露                           | `posts/[...slug]/page.tsx:27` 与 `[...permalink]/page.tsx:55` 用明文 body 计算 headings 并传给布局；`Sidebar.tsx:35`、`Runtime.tsx:83` 无条件渲染 TOC                                                        | 未输入密码即可看到正文章节结构。构建产物中 `encrypted-post.html` 已包含章节标题                                                          |
| S3  | 中       | 密码明文写入仓库，密文嵌入静态 HTML，纯客户端解密            | `content/posts/encrypted-post.md` front matter；`PostArticle.tsx:22`；`EncryptedContent.tsx`                                                                                                                 | 安全性完全取决于密码强度，弱密码可被离线暴力破解                                                                                         |
| S4  | 中       | 密码学参数在服务端与客户端重复定义                           | `src/lib/encryption.ts` 与 `EncryptedContent.tsx` 各自定义 `verifyPrefix` 与 PBKDF2 迭代次数 100000                                                                                                          | 单侧修改会导致解密失败或参数漂移                                                                                                         |
| S5  | 低       | OG 图片缓存策略与动态路由矛盾                                | `app/og/[...slug]/route.tsx:6,64`：`force-dynamic` 却返回 `public, immutable, max-age=31536000`                                                                                                              | 文章标题更新后，同一 URL 的 OG 图片一年内不会更新                                                                                        |

## 2. 配置系统：大量配置无消费者，修改不生效

| 配置                                                                                                                                               | 位置                                | 状态                                                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `markdownConfig`（autoImageGrid / wikiLink / plantuml enable·server·theme）                                                                        | `src/config/markdownConfig.ts`      | 无消费者；`plantuml.ts:28` 硬编码公共服务器且忽略 `enable` 开关                                         |
| `musicPlayerConfig`（local / meting 模式）                                                                                                         | `src/config/musicConfig.ts`         | 无消费者；曲目硬编码在 `MusicPlayer.tsx:18`，meting 模式未实现                                          |
| `expressiveCodeConfig` / `footerConfig` / `randomPostsConfig`                                                                                      | `src/config/*.ts`                   | 仅被导出，无任何使用方                                                                                  |
| `fullscreenWallpaperConfig`                                                                                                                        | `src/config/backgroundWallpaper.ts` | 无消费者；`MainGrid.tsx:36-39` 的壁纸路径硬编码                                                         |
| `generateOgImages` / `imageOptimization` / `favicon` / `tagStyle` / `pageScaling` / `pageProgressBar` / `thirdPartyAnalytics` / `themeColor.fixed` | `src/config/siteConfig.ts`          | 仅定义与导出，代码不读取                                                                                |
| `toc.depth` / `mobileTop` / `desktopSidebar` / `floating` / `useJapaneseBadge`                                                                     | `src/config/siteConfig.ts`          | 全部未生效；`Sidebar.tsx:257` 硬编码 `depth <= 3`                                                       |
| `bangumi.userId` / `bilibili.vmid` / `fetchOnDev` 等                                                                                               | `src/config/siteConfig.ts`          | 无消费者；`src/data/bangumi-data.json`、`bilibili-data.json` 不存在，也没有生成脚本，切换模式得到空列表 |

## 3. 正确性与健壮性

| ID  | 严重程度 | 缺陷                                                                                                                            | 位置                                                                    |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| C1  | 高       | `%post_id%` 按“发布时间升序序号”生成，新增或修改文章日期会让后续所有文章 URL 集体变化                                           | `content.ts:100-112,157-160`                                            |
| C2  | 中       | 上一篇/下一篇基于“置顶优先”排序而非时间顺序，置顶文章会打断时间线                                                               | `content.ts:163-175`                                                    |
| C3  | 中       | 草稿也参与 front matter 强校验，草稿缺少 `title`/`published` 会导致生产构建失败                                                 | `content.ts:62`                                                         |
| C4  | 中       | permalink 模式下数字 slug（如 `2`）与分页路由 `/2/` 冲突                                                                        | `app/[...permalink]/page.tsx`                                           |
| C5  | 中       | 全站 SSG 后，`Date.now()` 计算结果（运行天数、上次更新、日历“今天”）在构建时冻结，重新部署前不更新                              | `Sidebar.tsx:44-46`                                                     |
| C6  | 中       | 每篇文章页至少执行两次 `renderMarkdown`（计算 headings + `PostArticle` 渲染）；Feed 每次请求全量重渲染所有文章且无 `revalidate` | `posts/[...slug]/page.tsx:27`、`PostArticle.tsx:19`、`src/lib/feeds.ts` |
| C7  | 低       | slug 归一化后 `guide.md` 与 `guide/index.md` 会得到相同 slug，存在冲突                                                          | `content.ts` `normalizeSlug`                                            |

## 4. 性能与细节

- 全站使用裸 `<img>`，未使用 `next/image`：无尺寸约束与图片优化，1.3MB 的 `content/posts/guide/cover.webp` 原样下发；`next.config.mjs` 的 `images.remotePatterns` 因没有消费者而无效。
- `app/layout.tsx:59` 内联脚本硬编码 `--page-width: 90rem` 与 `--banner-height-extend: 30vh`，与 `src/constants/constants.ts` 中的常量重复，改常量不会同步。
- 以下 CSS 文件未被任何 `@import` 引用（约 26KB 死代码）：`encrypted-content.css`、`mobile-post-list-fix.css`、`mobile-transition-fix.css`、`photoswipe.css`、`twikoo.css`。
- `app/sitemap.ts` 静态页的 `lastModified` 每次构建都取 `new Date()`，产生无意义的变更。
