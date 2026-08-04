# Mizuki Next 格式与开发规范

本文档说明项目当前实际使用的格式化、编辑器和代码风格规则。工具配置文件是最终事实来源：`.prettierrc.json`、`.editorconfig`、`.eslintrc.json`、`.prettierignore` 以及 `.vscode/`。

## 自动化工具

| 工具         | 配置                                               | 职责                                                                |
| ------------ | -------------------------------------------------- | ------------------------------------------------------------------- |
| Prettier     | `.prettierrc.json`、`.prettierignore`              | 统一 TS、JS、JSON、CSS、Markdown 等文件格式，并排序 Tailwind 类名。 |
| ESLint       | `.eslintrc.json`                                   | 检查 Next.js、React 和 TypeScript 代码质量。                        |
| EditorConfig | `.editorconfig`                                    | 统一字符集、缩进、换行符和文件结尾。                                |
| VS Code      | `.vscode/settings.json`、`.vscode/extensions.json` | 提供保存时格式化、显式 ESLint 修复和推荐扩展。                      |

Prettier 会忽略构建产物、依赖、第三方压缩资源以及 `public/` 下的大型静态资源；不要为了通过格式检查而改写这些文件。

## Prettier 规则

当前配置等价于：

```json
{
  "semi": true,
  "singleQuote": false,
  "tabWidth": 2,
  "useTabs": false,
  "trailingComma": "es5",
  "printWidth": 100,
  "bracketSpacing": true,
  "jsxSingleQuote": false,
  "arrowParens": "always",
  "endOfLine": "lf",
  "plugins": ["prettier-plugin-tailwindcss"]
}
```

因此，代码和文档应遵守以下约定：

- 使用 2 个空格缩进，不使用 Tab。
- TS、JS 和 JSX 使用双引号，并保留语句末尾分号。
- 单行目标宽度为 100 个字符；由 Prettier 自动换行。
- 文本文件使用 UTF-8 和 LF 换行，并保留文件末尾换行。
- JSX 的 Tailwind 类名交给 `prettier-plugin-tailwindcss` 排序，不手动制造例外。
- Markdown 需要保留有意的行尾空格时，以 Prettier 和 `.editorconfig` 的实际检查结果为准。

## 命名与目录

- React 组件文件通常使用 `PascalCase.tsx`，例如 `PostArticle.tsx`、`EncryptedContent.tsx`。
- 仅供客户端使用且属于文章交互的一组辅助文件可以使用已有的 `kebab-case` 约定，例如 `post-client.tsx`。新增文件优先跟随相邻目录的既有命名。
- 配置和数据文件使用已有的 `camelCase` 或语义明确的 `kebab-case`，例如 `siteConfig.ts`、`ai-tools.ts`。
- App Router 文件遵循 Next.js 约定：`page.tsx`、`layout.tsx`、`loading.tsx`、`not-found.tsx`、`route.ts` 或 `route.tsx`。
- 共享类型放在 `src/types/` 或对应服务端模块的类型文件中；类型导入优先使用 `import type`。

```ts
import type { PostEntry } from "@/lib/content-types";
import type { SiteConfig } from "@/types/config";
```

## React 与 Next.js 约定

- 页面和布局优先使用服务端组件。只有使用浏览器 API、状态、事件处理器或客户端专用依赖时，才在文件顶部声明 `"use client"`。
- 文件系统、Markdown、Feed 和 Node 加密逻辑留在服务端模块；客户端组件不得导入这些模块。
- 使用 `tsconfig.json` 中的路径别名，例如 `@/config`、`@/lib/content` 和 `@/components/...`；不要重新引入 `baseUrl`。
- 页面元数据使用 `metadata`、`generateMetadata`、`robots`、`sitemap` 或 Route Handler，不额外手写冲突的 `<title>`、canonical 或 Feed 元数据。
- 事件监听器、定时器、Observer 和第三方绑定必须在组件卸载时清理。交互应保留键盘焦点、响应式断点、暗色模式和 `prefers-reduced-motion` 行为。

## 命令

```bash
# 自动格式化项目文件
pnpm format

# 只检查格式，不修改文件
pnpm format:check

# 类型、Lint 和测试
pnpm type-check
pnpm lint
pnpm test

# 完整验收：迁移检查、类型、Lint、格式、测试和生产构建
pnpm check
```

提交前先运行与修改范围对应的局部检查，交付前必须运行 `pnpm check`。`pnpm format` 可能修改多个文件；运行后请检查 Git diff，确认没有无关的格式化噪音。

## VS Code

项目已提供推荐设置和扩展：

- `esbenp.prettier-vscode`
- `dbaeumer.vscode-eslint`
- `bradlc.vscode-tailwindcss`
- `editorconfig.editorconfig`

保存时会使用工作区 Prettier；ESLint 修复配置为 `explicit`，只有用户明确触发保存操作时才执行。若编辑器使用了全局 TypeScript 版本，建议切换到工作区 `node_modules/typescript/lib`。
