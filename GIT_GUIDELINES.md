# Mizuki Next Git 规范与工程化指南

本文档为 Mizuki Next 项目的 Git 提交、分支管理、代码检核及自动化工程化配置指南。

---

## 1. Commit Message 提交规范 (Conventional Commits)

本项目严格遵循 [Conventional Commits](https://www.conventionalcommits.org/) 标准格式：

```text
<type>(<scope>): <short description>
```

### 1.1 Type 类型枚举

| Type       | 说明                                             | 示例                                           |
| ---------- | ------------------------------------------------ | ---------------------------------------------- |
| `feat`     | 新增功能 (feature)                               | `feat(albums): 支持相册密码解锁与密码提示`     |
| `fix`      | 修复缺陷 / Bug                                   | `fix(content): 修复 Markdown 描述字段解析错误` |
| `docs`     | 文档修改 (如 README, FORMATTING)                 | `docs: 补充 Git 规范与工程化说明文档`          |
| `style`    | 代码格式调整（空格、分号等，不影响逻辑）         | `style: 运行 Prettier 格式化样式文件`          |
| `refactor` | 代码重构（既非新功能亦非 Bug 修复）              | `refactor(lib): 重构内容读取与 Feed 生成逻辑`  |
| `perf`     | 性能优化 (Performance)                           | `perf(images): 开启 Next Image 格式优化`       |
| `test`     | 增加或重构单元测试、路由契约测试                 | `test: 补充相册加密契约测试`                   |
| `build`    | 影响构建系统或外部依赖的改动 (pnpm, next.config) | `build: 升级 Next.js 与 React 相关依赖`        |
| `ci`       | 持续集成与 CI 配置文件修改                       | `ci: 添加 GitHub Actions 自动格式化检查`       |
| `chore`    | 辅助工具、脚手架或日常维护变动                   | `chore: 更新 .gitignore 与开发配置文件`        |
| `revert`   | 撤销之前的提交                                   | `revert: 撤销提交 5c4d3a2`                     |
| `init`     | 项目初始化提交                                   | `init: 初始化 Mizuki Next 项目`                |

### 1.2 Scope 作用域（可选）

指示本次修改影响的具体子系统或模块，如：`content`, `albums`, `ui`, `config`, `deps`, `auth`, `router` 等。

---

## 2. 分支管理策略

为了保证仓库提交历史清晰、可追溯，团队协作推荐以下分支命名规则：

- **`main` / `master`**: 生产主分支，必须保证时刻处于零错误、可发布状态。
- **`feat/<feature-name>`**: 新功能开发分支。
- **`fix/<bug-description>`**: 问题修复分支。
- **`docs/<doc-name>`**: 专有文档撰写与维护分支。
- **`refactor/<module-name>`**: 模块重构分支。

所有合并到主分支的代码建议通过 Pull Request (PR) 并经过 `pnpm check` 验证后合并。

---

## 3. Git Attributes 换行符与文件属性 (.gitattributes)

针对跨操作系统（Windows / macOS / Linux）协作问题，项目配置了 `.gitattributes`：

- **代码与文本文件**: 强制统一在 git 入库时转换为 **LF** (`\n`) 换行符。
- **二进制资源**: 图片 (PNG, JPG, WebP)、字体文件 (WOFF2)、Live2D 模型文件被标记为 `binary` 保护，防止 git 混淆换行或损坏文件。

---

## 4. Git Hooks 提交自动化检核 (Husky + lint-staged + Commitlint)

项目集成了轻量级 Git Hooks 自动化工具：

### 4.1 Commitlint 规范校验

在提交时（`commit-msg` 钩子），自动读取并校验提交描述信息是否符合 Conventional Commits 标准。

### 4.2 lint-staged 增量校验

在提交前（`pre-commit` 钩子），只对**处于 git 暂存区 (Staged)** 的变更文件执行格式化与 Lint 校验：

- `.ts`, `.tsx`, `.js`, `.jsx`: 执行 `prettier --write` 与 `eslint --fix`。
- `.json`, `.css`, `.md`, `.yml`: 执行 `prettier --write`。

相比全量扫描，增量检查速度提升 10 倍以上，极大地提升开发体验。

---

## 5. 常用命令

```bash
# 手动对暂存区运行格式化检查
npx lint-staged

# 手动验证 Commit Message 语法
npx commitlint --from=HEAD~1

# 运行全量格式化与质量管道
pnpm check
```
