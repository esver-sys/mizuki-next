# 安全与媒体

## 密码保护与签名媒体

- 文章密码使用服务端 scrypt 哈希校验（N=16384, r=8, p=1, salt 16 字节），正文和目录只在解锁接口成功后返回。
- 受保护相册必须设置 `CONTENT_MEDIA_SIGNING_SECRET` 环境变量；媒体签名有效期为 5 分钟短期令牌（HMAC-SHA256）。
- 密钥只能通过环境变量提供，不得提交到 `src/config/`、`public/` 或 Git。
- 解锁接口（`/api/unlock/post/{slug}` 和 `/api/unlock/album/{id}`）带有速率限制：每个 IP 每分钟最多尝试 5 次。

## 内容访问控制

- 草稿、加密正文和受保护媒体不得进入公开 HTML、Feed、sitemap 或 OG 图片。
- 加密文章可以出现在公开元数据 API（`/api/allPostMeta.json`）中，但只返回非正文元数据和 `password` 布尔标记。
- 加密文章的封面图片若使用本地路径（`public/content/posts/`），会在列表卡片中可见；建议使用远程 URL 或不配置封面。

## 远程媒体与代理

- **远程图片优化**：`next.config.mjs` 的 `images.remotePatterns` 目前允许任意 HTTPS 主机，`/_next/image` 成为开放优化代理。建议收紧为实际使用的图床域名白名单。
- **外链相册安全模型**：`mode: "external"` 的受保护相册，其 `photos[].src` 指向外部 URL，本站代理（`/api/media/album/{id}/{index}`）会 fetch 并转发；若外链本身可被公开访问，密码保护只是混淆层。外链相册建议仅用于已受访问控制的私有图床，且必须使用 HTTPS。

## 浏览器本地处理

- 视频转换（`/tools/video-converter/`）和图片转换（`/tools/image-converter/`）完全在浏览器 Worker/Canvas 中进行，不上传服务器。
- 视频转换使用 FFmpeg WebAssembly；构建时 `scripts/next.mjs` 自动准备 `public/ffmpeg/`（不纳入 Git，部署必须携带）。
