---
title: 加密文章示例
published: 2024-01-15
description: 用于测试页面加密与密码解锁功能的示例文章
encrypted: true
pinned: true
password: "123456"
passwordHint: "123456"
hideHomeContent: true
alias: "encrypted-example"
tags: ["测试", "加密"]
category: "技术"
---

本示例用于演示 Next.js App Router 项目中的文章加密、别名和 Markdown 内容行为。关于框架本身的用法，请参考 [Next.js App Router 文档](https://nextjs.org/docs/app)。

## 文章 front matter 配置

```yaml
---
title: 我的第一篇博客文章
published: 2023-09-09
description: 这是我的新博客的第一篇文章。
image: ./cover.jpg
tags: [前端, 示例]
category: 前端开发
draft: false
---
```

| 属性字段          | 描述说明                                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `title`           | 文章标题。                                                                                                                                                         |
| `published`       | 文章发布日期。                                                                                                                                                     |
| `pinned`          | 是否置顶显示。                                                                                                                                                     |
| `description`     | 文章摘要简述，展示在首页及列表页。                                                                                                                                 |
| `image`           | 封面图片路径。<br/>1. 以 `http://` 或 `https://` 开头：使用网络外链图片<br/>2. 以 `/` 开头：引用 `public` 目录下的图片<br/>3. 无前缀：相对于当前 Markdown 文件路径 |
| `tags`            | 文章标签列表。                                                                                                                                                     |
| `category`        | 文章分类。                                                                                                                                                         |
| `alias`           | 文章自定义别名。设置后可通过 `/posts/{alias}/` 访问（例如：`my-special-article`）。                                                                                |
| `licenseName`     | 文章版权许可协议名称。                                                                                                                                             |
| `author`          | 文章作者。                                                                                                                                                         |
| `sourceLink`      | 原文出处或参考链接。                                                                                                                                               |
| `draft`           | 是否为草稿。                                                                                                                                                       |
| `encrypted`       | 是否启用密码保护加密。                                                                                                                                             |
| `password`        | 解密文章所需的密码。                                                                                                                                               |
| `passwordHint`    | 密码提示信息，显示在密码输入框下方。                                                                                                                               |
| `hideHomeContent` | 是否隐藏公开摘要（显示为“该文章已加密”）。设置密码时默认为 `true`。                                                                                                |

## 文章存放位置

您的文章文件应存放在 `content/posts/` 目录下。您也可以创建子文件夹来更好地组织文章与关联资源：

```
content/posts/
├── post-1.md
└── post-2/
    ├── cover.png
    └── index.md
```

## 文章别名 (Alias)

您可以通过在 front-matter 中添加 `alias` 字段来为任意文章设置自定义别名路径：

```yaml
---
title: 我的特约文章
published: 2024-01-15
alias: "my-special-article"
tags: ["示例"]
category: "技术"
---
```

设置别名后：

- 文章可以通过自定义 URL 访问（例如 `/posts/my-special-article/`）
- 默认的 `/posts/{slug}/` 路径依然有效
- RSS/Atom 订阅源将自动使用自定义别名链接

## 加密原理与机制

```mermaid
graph LR
    A[用户输入密码] --> B[直接 AES 解密]
    B --> C{校验校验头?}
    C -- "找到 MIZUKI-VERIFY:" --> D[解密成功：渲染文章正文]
    C -- 乱码/错误 --> E[解密失败：密码错误]
```

## 页面加密功能

您可以通过在 front-matter 中设置 `encrypted: true` 并提供 `password` 来保护任意文章：

```yaml
---
title: 我的私密文章
published: 2024-01-15
encrypted: true
password: "my-secret-password"
passwordHint: "提示：密码是我宠物的名字"
hideHomeContent: true
---
```

输入正确密码后，浏览器将解密并展示正文内容。解密凭证保存在当前 Session 中，同一会话内无需重复输入密码。
