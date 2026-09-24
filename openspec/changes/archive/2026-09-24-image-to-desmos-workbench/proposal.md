# Proposal

## Why

现有站点只能转换图片格式，无法把图片轮廓转为可检查和编辑的数学表达式。新增本地工作台，让用户从一张图片得到可复制到 Desmos 的分段曲线，并保留继续编辑的项目文件。

## What Changes

- 新增 `/other/image-curve/` 工作台与“其他”导航入口，使用独立功能开关。
- 在浏览器内完成图片解码、轮廓提取、曲线拟合、坐标展示和手绘重描。
- 支持逐条查看、复制及导出 Desmos 表达式，并以 JSON 完整备份和恢复项目。
- 补充路由、算法和浏览器交互测试及使用文档。

## Capabilities

### New Capabilities

- `image-to-desmos-workbench`: 图片轮廓的本地提取、拟合、交互编辑和可移植输出。

### Modified Capabilities

无。

## Impact

涉及 App Router 页面、站点导航与功能开关、客户端工作台、浏览器 Worker、OpenCV.js 和曲线数学依赖，以及 README、路由文档和测试。无需新增服务端图片 API。
