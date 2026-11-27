# 私密收藏库（PrivateVault）使用说明

本目录用于存放**仅通过密码解锁后才可见**的本地私人图片。目录内所有图片文件以及你本地生效的 `info.json` 均已被 `.gitignore` 忽略，不会被提交到 Git 仓库，也不会出现在 `public/` 静态目录中。

## 本地启用 / 修改密码

1. **配置媒体签名密钥**：在项目根目录 `.env.local`（已被 `.gitignore` 忽略）中配置：

   ```env
   CONTENT_MEDIA_SIGNING_SECRET=your-long-random-secret-here
   ```

2. **生成访问密码哈希**：在项目根目录运行：

   ```bash
   pnpm password:hash 你的新密码
   ```

3. **写入本地配置**：复制本目录 `info.example.json` 为 `info.json`，将 `passwordHash` 替换为上一步生成的 `scrypt$v1$...` 字符串（保持 `"hidden": false`）。

4. **自由放入任意数量图片**：直接把 `.jpg`、`.jpeg`、`.png`、`.webp`、`.gif`、`.avif` 等图片复制到本目录即可，无需维护 `cover.webp` 或再次修改 `info.json`；解锁后将由服务端校验 5 分钟有效 HMAC 签名令牌并附带 `Cache-Control: private, no-store` 按需输出。
