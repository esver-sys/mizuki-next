---
title: Mizuki 使用指南与配置说明
published: 2024-04-01
description: "如何配置和使用本博客主题。"
image: "./cover.webp"
tags: ["Mizuki", "博客", "使用指南"]
category: 指南
draft: false
---

本博客模板基于 [Next.js App Router](https://nextjs.org/docs/app) 与 React 开发。项目使用服务端 Markdown 管线；只有需要浏览器状态或事件处理时才使用客户端组件。

## 文章 front matter 配置

```yaml
---
title: 我的第一篇文章
published: 2023-09-09
description: 这是我的第一篇博客文章摘要。
image: ./cover.jpg
tags: [前端, Mizuki]
category: 笔记
draft: false
---
```

| 属性字段      | 描述说明                                                                                                                                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`       | 文章标题。                                                                                                                                                                                                                 |
| `published`   | 文章发布日期。                                                                                                                                                                                                             |
| `pinned`      | 是否将该文章置顶到列表最上方。                                                                                                                                                                                             |
| `priority`    | 置顶文章的优先级。数值越小优先级越高（0, 1, 2...）。                                                                                                                                                                       |
| `description` | 文章简短摘要，展示在首页文章列表中。                                                                                                                                                                                       |
| `image`       | 文章封面图路径。<br/>1. 以 `http://` 或 `https://` 开头：使用网络外链图片<br/>2. 以 `/` 开头：引用 `public` 目录下的静态图片<br/>3. 无上述前缀：相对于当前 Markdown 文件路径，并确保对应文件同步到 `public/content/posts/` |
| `tags`        | 文章标签列表。                                                                                                                                                                                                             |
| `category`    | 文章分类。                                                                                                                                                                                                                 |
| `licenseName` | 文章内容的版权许可协议名称。                                                                                                                                                                                               |
| `author`      | 文章作者。                                                                                                                                                                                                                 |
| `sourceLink`  | 文章转摘或原文参考链接。                                                                                                                                                                                                   |
| `draft`       | 是否为草稿，设置为 `true` 时在生产环境中隐藏。                                                                                                                                                                             |

## 文章文件存放目录

所有文章文件需存放在 `content/posts/` 目录下。您也可以创建子文件夹来更好地组织文章与其资源文件。

```
content/posts/
├── post-1.md
└── post-2/
    ├── cover.webp
    └── index.md
```
