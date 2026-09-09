# 系统架构

## 技术栈

项目使用 Next.js App Router、React 18、TypeScript、Tailwind CSS 和服务端 Markdown 管线。默认优先使用服务端组件；只有需要浏览器 API、状态或事件处理时才使用客户端组件。

## 请求与渲染拓扑

```text
app/layout.tsx
  -> 全局样式、Metadata、主题初始化、MusicProvider
  -> MainGrid（Navbar、Banner、Sidebar、Footer、Runtime）
  -> 页面路由或 Route Handler
       -> src/lib（内容、Markdown、Feed、导航、加密、媒体）
       -> src/config / src/data / content
       -> src/components / src/styles
```

文件系统访问、Markdown 解析、Feed 生成和 Node 加密逻辑必须留在服务端模块。客户端组件不得导入这些模块。

## 目录职责

| 目录              | 职责                                          |
| ----------------- | --------------------------------------------- |
| `app/`            | 页面、布局、Metadata 路由和 API Route Handler |
| `src/components/` | 页面壳层、功能组件和可复用 UI                 |
| `src/lib/`        | 服务端业务辅助函数和数据管线                  |
| `src/config/`     | 站点、导航、功能和 Widget 配置                |
| `src/data/`       | 特色页面静态数据                              |
| `content/`        | 文章、规格页面和受保护相册内容                |
| `public/`         | 浏览器直接访问的静态资源                      |
| `tests/`          | 内容、路由、安全和构建契约测试                |

## 设计约束

- 公开配置统一从 `src/config/index.ts` 导入。
- URL、Metadata、Feed、sitemap 和 Open Graph 地址从 `siteConfig.siteURL` 派生。
- `siteConfig.featurePages` 同时控制页面入口、导航和 sitemap。
- 使用 `tsconfig.json` 中的 `@/`、`@components/` 路径别名。
