# AGENTS.md

本文件规定在 `mizuki-next` 中进行开发、维护和代理协作时必须遵守的规则。

## 项目边界

- 项目技术栈是 Next.js App Router、React 19 和 TypeScript。
- 保持目标项目不包含 Astro、Svelte 运行时依赖、文件或专属 API。
- 不要将 `.astro` 组件、Astro integration、`Astro.*` API 或 Svelte 组件复制到本项目。
- 除非用户明确要求，公开 URL 和页面行为应保持与 Mizuki 源项目兼容。

## 命令

所有命令都应在项目根目录使用 pnpm 执行：

```bash
pnpm dev
pnpm type-check
pnpm lint
pnpm format
pnpm format:check
pnpm test
pnpm check:migration
pnpm build
pnpm check
```

`pnpm check` 是必须执行的最终验证命令。只有全部通过，或已经在交付说明中记录剩余失败及其原因，修改才算完成。

## 架构规则

1. 优先使用服务端组件。只有组件需要浏览器 API、状态、事件处理器或客户端专用依赖时，才添加 `"use client"`。
2. 文件系统访问、Markdown 解析、Feed 生成和 Node 加密逻辑必须留在 `src/lib/` 等服务端模块中。
3. 浏览器行为应放在职责明确的客户端组件中。客户端组件不得导入服务端内容辅助函数。
4. 新增抽象或依赖前，先复用现有组件、辅助函数和样式约定。
5. 使用 `tsconfig.json` 中定义的 `@/`、`@components/` 等路径别名。项目没有设置 `baseUrl`。
6. 路由元数据应使用 App Router Metadata API（`metadata`、`generateMetadata`、`robots`、`sitemap` 或路由处理器），不要额外手写与框架冲突的文档元数据。
7. 遵守 [`FORMATTING.md`](./FORMATTING.md) 中定义的 Prettier 规范与编辑器规则（2 空格缩进、双引号、分号、LF 换行符、Tailwind 类名排序）。代码修改应保证 `pnpm format:check` 通过。
8. 遵循 [`GIT_GUIDELINES.md`](./GIT_GUIDELINES.md) 中的 Conventional Commits 提交规范（如 `feat`, `fix`, `docs`, `style`, `refactor` 等），禁止提交不合规的提交描述。

## 路由与内容规则

- 页面必须按 App Router 约定放在 `app/` 下。
- 新增、删除或映射公开路由时，同步更新 `docs/routes.md` 和 `INDEX.md`。
- 保持 `src/lib/content.ts` 处理的 slug、alias 和固定链接行为不变。
- Markdown 文章放在 `content/posts/` 下；加载器递归支持 `.md` 和 `.mdx`，front matter 必须包含非空的 `title` 和 `published`。
- 草稿不得出现在生产页面、Feed、sitemap 或 OG 图片中。加密文章不得进入首页公开摘要、相关文章或 RSS/Atom Feed。
- 当前公开文章元数据 API 会返回已发布加密文章的非正文元数据和 `password` 布尔标记；修改该契约时必须同步测试和文档。
- 图片 URL 必须兼容当前的相对路径、根路径和远程 URL 规则；相对文章图片还需要对应的 `public/content/posts/` 静态资源。
- 特色页面由 `siteConfig.featurePages` 控制；页面入口、导航过滤和 sitemap 过滤必须保持一致。

## 配置规则

- 通过 `src/config/index.ts` 导入公开配置。
- 修改配置结构时同步更新 `src/types/config.ts`。
- 站点 URL、canonical URL、Feed URL、sitemap URL 和 Open Graph URL 必须从 `siteConfig.siteURL` 派生。
- 不要将密钥放入 `src/config` 或 `public`。只有存在对应服务端消费者时，才使用环境变量。
- 不要在无关重构中悄悄修改默认语言、URL 格式、功能开关或资源路径。

## 样式与交互

- 新增全局规则前，优先复用 `src/styles/` 中已有的 CSS 变量和样式。
- 保持响应式断点、暗色模式、过渡动画、键盘焦点和 reduced-motion 行为。
- 交互代码必须放在客户端组件中，并在卸载时清理事件监听器、定时器、Observer 和第三方绑定；同时保留键盘焦点、暗色模式、响应式断点和 reduced-motion 行为。

## 编辑与验证

- 视频转换使用浏览器单线程 FFmpeg WebAssembly。`pnpm dev` 和 `pnpm build` 自动准备 `public/ffmpeg/`；该生成目录不纳入 Git，部署必须携带它。不要为此引入全站跨源隔离响应头。
- 图片曲线工作台在浏览器 Worker 内运行 OpenCV.js。`pnpm dev` 和 `pnpm build` 自动准备 `public/opencv/`；该生成目录不纳入 Git，部署必须携带它。原图和项目 JSON 不进入服务端，轮廓坐标须与 Desmos 表达式共用居中、y 向上的映射。

- 不要编辑 `.next/`、`node_modules/` 或 `tsconfig.tsbuildinfo`。
- 修改范围应紧贴用户请求，避免无关的依赖升级和格式化噪音。文档规范以 `README.md`、`INDEX.md`、`FORMATTING.md` 和本文件的职责划分为准。
- 修改路由契约、内容解析、加密逻辑或迁移边界时，在 `tests/` 下补充或更新针对性测试。
- 每完成一个有意义的模块修改，先运行相关的局部检查；交付前必须运行 `pnpm check`。
- 如果浏览器专属问题无法通过生产服务和构建检查复现，应在交付说明中区分应用错误、浏览器工具错误和嵌入式 iframe 诊断信息。

## 文档维护

- [`README.md`](./README.md) 面向安装、开发使用、配置和内容作者。
- [`INDEX.md`](./INDEX.md) 必须与路由、代码归属、数据流和重要配置文件保持同步。
- [`FORMATTING.md`](./FORMATTING.md) 规定 Prettier、ESLint、EditorConfig 及 VSCode 的格式化标准。
- [`GIT_GUIDELINES.md`](./GIT_GUIDELINES.md) 规定 Conventional Commits 提交格式、分支策略与 Git Hooks 检核策略。
- [`docs/routes.md`](./docs/routes.md) 必须与当前公开路由契约保持同步。
- [`public/images/albums/README.md`](./public/images/albums/README.md) 面向相册内容作者，必须与 `src/lib/albums.ts` 支持的字段和过滤行为保持同步。
- 修改公开路由、内容解析、Feed、Metadata、加密或相册数据格式时，应同步更新对应文档和 `tests/` 下的契约测试。
- 架构、命令或非显然约束发生变化时，更新本文件。
