# 开发与验证

## 常用命令

```bash
pnpm dev
pnpm type-check
pnpm lint
pnpm format:check
pnpm test
pnpm build
pnpm check
```

`pnpm check` 是交付前必跑的完整检查，顺序由 `package.json` 定义。修改路由、内容解析、Feed、Metadata、加密或相册格式时，应补充针对性测试。

## Agent 定位顺序

1. 先读 `AGENTS.md` 和本目录对应主题文档。
2. 从 `INDEX.md` 定位公共 URL、源码入口和数据流。
3. 优先复用现有 `src/lib/`、组件和配置，不做无关重构。
4. 修改后先跑局部检查，交付前运行 `pnpm check`。
