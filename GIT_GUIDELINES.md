# Mizuki Next Git 规范

本文档说明提交消息、分支、换行符和本地质量检查约定。具体 Hook 是否启用，以仓库中实际跟踪的 `.husky/` 文件和 Git 配置为准。

## Commit Message

提交消息遵循 [Conventional Commits](https://www.conventionalcommits.org/)：

```text
<type>(<scope>): <subject>
```

`scope` 可选，用于说明影响范围，例如 `content`、`albums`、`config`、`router`、`ui` 或 `deps`。`subject` 使用简洁的动词短语，不以句号结尾。commitlint 当前允许的类型来自 `commitlint.config.mjs`：

| 类型       | 用途                   | 示例                                    |
| ---------- | ---------------------- | --------------------------------------- |
| `feat`     | 新增功能               | `feat(albums): add password unlock`     |
| `fix`      | 修复缺陷               | `fix(content): preserve post aliases`   |
| `docs`     | 修改文档               | `docs: clarify route map`               |
| `style`    | 只调整格式且不改变逻辑 | `style: format markdown files`          |
| `refactor` | 重构且不改变功能意图   | `refactor(lib): split feed helpers`     |
| `perf`     | 性能优化               | `perf(images): optimize banner loading` |
| `test`     | 增加或修改测试         | `test(routes): cover metadata handlers` |
| `build`    | 修改构建系统或依赖     | `build: update Next.js config`          |
| `ci`       | 修改 CI 或自动化配置   | `ci: check formatting in pipeline`      |
| `chore`    | 日常维护               | `chore: update editor settings`         |
| `revert`   | 撤销之前的提交         | `revert: revert route change`           |
| `init`     | 初始化项目             | `init: scaffold Mizuki Next`            |

## 分支

- `main` 或 `master`：稳定主分支。
- `codex/<topic>`：由 Codex 创建的工作分支；这是本项目协作环境的默认前缀。
- `feat/<topic>`：功能开发。
- `fix/<topic>`：问题修复。
- `docs/<topic>`：文档维护。
- `refactor/<topic>`：结构重构。

分支名使用短的 kebab-case 主题，例如 `docs/normalize-project-docs`。合并前应运行 `pnpm check`，并在审查说明中记录失败项及其原因。

## 换行符与文件属性

`.gitattributes` 将文本文件统一为 LF 换行，并将图片、字体、PDF、Live2D 模型等二进制资源标记为 binary。`.editorconfig` 与 Prettier 也要求文本文件使用 UTF-8、LF 和文件末尾换行。

不要提交 `.next/`、`node_modules/`、`.env`、`.env.*`（`.env.example` 除外）或 `*.tsbuildinfo`。这些路径已经由 `.gitignore` 忽略；不要用 Git 强行添加。

## Git Hooks 与增量检查

项目依赖中包含 Husky、lint-staged 和 commitlint，但当前仓库没有跟踪 `.husky/commit-msg`、`.husky/pre-commit` 等项目级 Hook 文件；`.husky/_/` 是安装过程生成的内部文件，不等同于已配置的项目 Hook。因此，不能把提交消息校验或 lint-staged 自动执行当作当前仓库的强制门禁。

需要手动执行时：

```bash
# 对暂存文件执行 lint-staged（仅在已安装依赖时可用）
pnpm exec lint-staged

# 校验最近一次提交消息
pnpm exec commitlint --from=HEAD~1 --to=HEAD --verbose

# 完整项目验证
pnpm check
```

如果将来新增或启用项目级 Hook，应同时提交 `.husky/commit-msg`、`.husky/pre-commit` 等脚本，并更新本节说明。Hook 脚本应只调用仓库已声明的 pnpm 命令，不应把未记录的全局工具作为前置条件。

## 提交前检查

文档或代码修改至少应执行与范围相关的检查；完整交付必须执行：

```bash
pnpm check
```

提交前检查 `git diff` 和 `git status --short`，确认没有生成文件、密钥或无关格式化变更。
