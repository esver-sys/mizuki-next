# 安全与媒体

- 文章密码使用服务端 scrypt 哈希校验，正文和目录只在解锁接口成功后返回。
- 受保护相册必须设置 `CONTENT_MEDIA_SIGNING_SECRET`；媒体签名有效期为短期令牌。
- 密钥只能通过环境变量提供，不得提交到 `src/config/`、`public/` 或 Git。
- 视频转换完全在浏览器 Worker 中进行，不上传服务器；构建时准备 `public/ffmpeg/`。
- 草稿、加密正文和受保护媒体不得进入公开 HTML、Feed、sitemap 或 OG 图片。
