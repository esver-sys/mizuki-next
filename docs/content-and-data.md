# 内容与数据

## 文章管线

`src/lib/content.ts` 递归读取 `content/posts/**/*.md` 和 `*.mdx`。front matter 必须包含非空 `title` 与 `published`。内容经 Markdown、GFM、代码高亮、数学公式和目录插件处理后，由页面、Feed、Metadata 和 API 复用。

- 生产环境过滤草稿。
- 加密文章不进入首页摘要、相关文章或 Feed。
- 图片相对路径按文章目录解析，并需要对应的 `public/content/posts/` 资源。
- `alias` 和 `permalink` 保持固定链接兼容。

## 特色数据

`src/data/*.ts` 提供 Anime、Diary、Friends、Projects、Skills、Timeline、Devices 和 AI Tools 数据。页面开关由 `siteConfig.featurePages` 控制。

## 相册

`src/lib/albums.ts` 扫描公开相册与 `content/albums/`。隐藏相册不进入集合；受保护相册只存放在 `content/albums/`，通过服务端签名媒体 URL 提供访问。

## 可选存储

`src/lib/sqlite.ts` 提供懒加载 SQLite 单例，默认数据库为 `data/mizuki.db`，可由 `SQLITE_DB_PATH` 覆盖。目前没有业务模块依赖它。
