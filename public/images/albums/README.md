# 相册内容说明

相册由服务端 `src/lib/albums.ts` 自动扫描 `public/images/albums/`。每个子目录的名称就是相册 ID；只有存在有效 `info.json` 和封面时才会进入相册集合。

## 快速开始

创建本地相册：

1. 在 `public/images/albums/` 下创建相册目录，例如 `my-travel-2024/`。
2. 放入 `info.json`、`cover.webp` 或 `cover.jpg`，以及其他图片。
3. 在 `info.json` 中填写标题、日期等可选信息。
4. 确认 `siteConfig.featurePages.albums` 为 `true`，访问 `/albums/`。

目录示例：

```text
public/images/albums/
└── my-travel-2024/
    ├── info.json
    ├── cover.webp
    ├── photo-01.jpg
    └── photo-02.webp
```

## 本地图片相册

最小配置：

```json
{
  "title": "我的旅行相册",
  "description": "2024 年夏天的旅行记录。",
  "date": "2024-08-01",
  "location": "东京",
  "tags": ["旅行", "风景"],
  "hidden": false
}
```

实际读取的字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `title` | string | 标题；缺省时使用目录名。 |
| `description` | string | 相册描述；缺省为空。 |
| `date` | string | 相册日期；缺省为 `1970-01-01`，相册按日期倒序排列。 |
| `location` | string | 拍摄地点；缺省为空。 |
| `tags` | string[] | 标签；缺省为空数组。 |
| `hidden` | boolean | `true` 时忽略该目录，不出现在列表、静态参数或 sitemap 中。 |
| `passwordHash` | string | 仅在 `content/albums/<id>/info.json` 使用；由 `pnpm password:hash <password>` 生成。 |
| `mode` | `external` | 设置为 `external` 后使用外链相册模式。 |

本地模式会扫描目录中的图片文件，支持 `.jpg`、`.jpeg`、`.png`、`.gif`、`.webp`、`.svg`、`.avif`、`.bmp`、`.tiff` 和 `.tif`。`cover.webp` 或 `cover.jpg` 只作为封面，不会再次列入画廊。其他图片的文件名会作为默认 `alt` 和标题。

## 外链图片相册

设置 `mode: "external"`，并提供封面 URL 和至少一个带 `src` 的 `photos` 项：

```json
{
  "mode": "external",
  "title": "外链相册示例",
  "date": "2024-08-28",
  "cover": "https://example.com/cover.jpg",
  "photos": [
    {
      "id": "photo-1",
      "src": "https://example.com/photo-1.jpg",
      "thumbnail": "https://example.com/photo-1-small.jpg",
      "alt": "海边日落",
      "title": "日落"
    }
  ]
}
```

外链模式会忽略没有 `cover` 的相册，并过滤掉 `src` 为空的照片。每张照片支持以下字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | string | 可选的照片标识；缺省时前端使用 `src` 作为 key。 |
| `src` | string | 必填的原图 URL。 |
| `thumbnail` | string | 可选的缩略图 URL；不提供时使用 `src`。 |
| `alt`、`title` | string | 可选的无障碍文本和标题。 |
| `description`、`tags`、`date`、`location` | string 或数组 | 可附加的照片元数据；展示行为由相册组件决定。 |
| `width`、`height` | number | 可选的尺寸元数据。 |

## 隐藏与密码保护

- `hidden: true` 的相册会被 `getAlbums()` 完全过滤，不会生成 `/albums/{id}/` 的静态参数。
- 需要保护的相册必须移到 `content/albums/<id>/`，并在 `info.json` 中设置 `passwordHash`（本地加密相册无需额外准备 `cover.webp`/`cover.jpg`，可直接放入任意数量的图片文件，仓库中已提供 `content/albums/PrivateVault/` 模板目录且图片文件默认加入 `.gitignore`）。浏览器将密码发给服务端校验，成功后才取得五分钟有效的签名媒体 URL；原图、密码哈希和密码提示不会传给页面。
- 密码保护的是画廊页面中的 HTML，不是访问控制系统。外链图片仍由外部服务直接提供；本地图片位于 `public/` 下，知道 URL 的访问者仍可能直接请求原图。不要把真正的私密照片放在 `public/`。
- 示例密码和真实隐私数据不要提交到仓库。

## 图片建议

- 封面优先使用 `cover.webp`，也兼容 `cover.jpg`；建议准备稳定的宽高比和压缩后的文件。
- 画廊支持 JPG、JPEG、PNG、WebP、GIF、SVG、AVIF、BMP、TIFF 和 TIF。
- 建议将大图压缩到适合网页访问的大小，并为外链相册提供 `thumbnail`。
- `layout` 和 `columns` 等字段目前不会被 `src/lib/albums.ts` 用于生成数据；不要把它们当作当前布局契约。

## 排查清单

- 相册不显示：检查目录是否位于 `public/images/albums/`，是否有合法 `info.json` 和 `cover.webp`/`cover.jpg`。
- 相册被隐藏：检查 `hidden` 是否为 `true`，以及 `siteConfig.featurePages.albums` 是否开启。
- 外链相册为空：检查 `mode`、`cover` 和 `photos[].src` 是否存在且为非空字符串。
- 密码解锁失败：确认 `passwordHash` 由当前密码重新生成，并检查部署环境是否设置 `CONTENT_MEDIA_SIGNING_SECRET`。
