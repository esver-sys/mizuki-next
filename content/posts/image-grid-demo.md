---
title: "图片画廊网格：语法与完整实例指南"
published: 2026-07-13
description: "图片画廊网格（Image Grid）语法的完整参考手册，包含参数配置、裁剪适配、响应式排版、图片标题及灯箱放大预览说明。"
tags: [Markdown, 画廊, 图片网格, 演示]
category: "示例"
draft: false
---

`:::grid` 是本博客专门用于渲染图片画廊的容器指令。它能够将普通的 Markdown 图片排列为宽高比统一、响应式自适应的优雅图片网格，并自动开启大图灯箱预览（Lightbox）。非常适合用于文章插图展示、屏幕截图集锦、作品集或小型相册展示。

同一个画廊网格内的所有图片共享统一的卡片比例。默认采用居中裁剪方式填满卡片，让每行排版显得整齐划一；点击任意图片即可在弹出层灯箱中查看完整无损的大图。每个画廊网格均为独立的灯箱组，不会与其他画廊网格混淆。

> 本文既是画廊指令的功能使用说明书，也是视觉效果测试页。您可以在桌面端、平板端和移动端切换查看响应式布局，点击任意图片验证灯箱分组效果。

## 最简基础语法

只需在 `:::grid` 和闭合 `:::` 之间直接编写标准的 Markdown 图片语法即可：

```markdown
:::grid
![图片描述](./image-1.webp)

![图片描述](./image-2.webp)
:::
```

注意事项：每张图片必须单独占一行，且图片之间需留有空行。画廊容器内请仅包含图片元素，段落、列表或代码块等请写在容器外部。

以下是最简语法的实际渲染效果。在未指定参数时，网格默认采用 3 列排版、`16/10` 宽高比以及 `cover` 居中裁剪填充：

:::grid
![最简语法效果：第一张图](/images/demos/image-grid-demo/landscape-1.webp)

![最简语法效果：第二张图](/images/demos/image-grid-demo/landscape-2.webp)
:::

## 参数配置一览

所有参数均以属性键值对的形式写在开始指令后的花括号中：`:::grid{parameter="value"}`。

| 参数名    | 允许可选值                          | 默认值  | 作用说明                                                                             |
| --------- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------ |
| `columns` | `1` 到 `6` 的整数                   | `3`     | 桌面端每行显示的列数。超出范围或无效值自动回退为 `3`。                               |
| `aspect`  | 正数比例，例如 `16/9`、`3/4`、`1/1` | `16/10` | 展现在页面上的卡片比例（非图片原图比例）。                                           |
| `fit`     | `cover`、`contain`                  | `cover` | 图片填充缩放模式。`cover` 裁剪填满；`contain` 保持原图比例完整展示（两侧可能留白）。 |

完整配置示例：

```markdown
:::grid{columns="3" aspect="16/9" fit="cover"}
![第一张图片](./image-1.webp "可选说明标题")

![第二张图片](./image-2.webp "可选说明标题")

![第三张图片](./image-3.webp "Optional caption")
:::
```

下方实际效果应用了上方的 3 列横屏参数配置。注意观察卡片宽高比例、列数排布，以及 title 属性如何优先作为下方展示标题：

:::grid{columns="3" aspect="16/9" fit="cover"}
![参数示例：第一张横屏图片](/images/demos/image-grid-demo/landscape-1.webp "横屏风景图片说明 1")

![参数示例：第二张横屏图片](/images/demos/image-grid-demo/landscape-2.webp "横屏风景图片说明 2")

![参数示例：第三张横屏图片](/images/demos/image-grid-demo/landscape-3.webp "横屏风景图片说明 3")
:::

## 图片标题与 Alt 无障碍文本

图片语法中的 `alt` 文本既用作无障碍阅读替代文本，也用作默认的下方展示标题。当您显式指定了 title 时，title 文本将优先作为下方展示标题：

```markdown
![无障碍替代文本](./image.webp "显示在图片下方的标题说明")
```

在同一行中，所有标题均在卡片底部自动对齐。换行的较长标题不会导致相邻卡片的底边产生落差。诸如 `3:4` 与 `16:9` 这类的比例文本可在正文和标题中直接书写，无需特殊转义。

:::grid{columns="3" aspect="1/1"}
![此图片没有指定 title，因此 alt 文本直接作为标题说明](/images/demos/image-grid-demo/square-1.webp)

![带无障碍 alt 文本的方形图片 2](/images/demos/image-grid-demo/square-2.webp "该 title 文本优先显示为底部标题")

![3:4 海报图无障碍描述](/images/demos/image-grid-demo/square-3.webp "这是一个比较长的多行标题，用于验证标题折行时每张卡片的底部依然保持平齐")
:::

## 布局与裁剪细节

桌面端排版将严格遵循 `columns` 设置的列数；屏幕宽度小于 `768px` 时，网格自动降级为最多 2 列；小于 `480px` 时降级为 1 列。卡片外壳固定 `aspect` 比例并应用圆角剪裁，图片自动充满卡片。

- 选择 `cover`：推荐的默认方式。图片从中心裁切充满卡片，使画廊保持整洁一致的视觉美感。
- Choose `contain`：完整显示原图不裁切。当图片比例与卡片不一致时，会露出主题背景色；适合展示不能被裁切细节的图片。

下面展示将相同的竖屏图片分别置于 `cover` 和 `contain` 模式下的 16:9 卡片中：

:::grid{columns="3" aspect="16/9" fit="cover"}
![第一张 cover 结果](/images/demos/image-grid-demo/default-portrait-1.webp "Cover：居中裁切填满")

![第二张 cover 结果](/images/demos/image-grid-demo/default-portrait-2.webp "Cover：充满卡片")

![第三张 cover 结果](/images/demos/image-grid-demo/default-portrait-3.webp "Cover：整洁统一的视觉效果")
:::

:::grid{columns="3" aspect="16/9" fit="contain"}
![第一张 contain 结果](/images/demos/image-grid-demo/default-portrait-1.webp "Contain：保留完整原图")

![第二张 contain 结果](/images/demos/image-grid-demo/default-portrait-2.webp "Contain：两侧出现背景留白")

![第三张 contain 结果](/images/demos/image-grid-demo/default-portrait-3.webp "Contain：适合边缘有重要细节的图片")
:::

## 默认缺省配置示例

如果不提供属性参数，默认效果为 3 列、`16/10` 比例以及 `cover` 裁切。

:::grid
![默认缺省配置：竖屏图片 1](/images/demos/image-grid-demo/default-portrait-1.webp)

![默认缺省配置：竖屏图片 2](/images/demos/image-grid-demo/default-portrait-2.webp)

![默认缺省配置：竖屏图片 3](/images/demos/image-grid-demo/default-portrait-3.webp)
:::

## 三列竖屏展示：3:4 比例

设置 `aspect="3/4"` 时，竖屏图片填充在纵向卡片中，非常适合用于展示人物海报或移动端截图。

:::grid{columns="3" aspect="3/4"}
![3:4 测试图片一](/images/demos/image-grid-demo/default-portrait-1.webp "竖屏海报 1")

![3:4 测试图片二](/images/demos/image-grid-demo/default-portrait-2.webp "竖屏海报 2")

![3:4 测试图片三](/images/demos/image-grid-demo/default-portrait-3.webp "竖屏海报 3")
:::

## 三列横屏展示：16:9 比例

标准的视频封面比例，适合展示横版风景或桌面截图。

:::grid{columns="3" aspect="16/9"}
![16:9 测试图片一](/images/demos/image-grid-demo/feature-landscape-1.webp)

![16:9 测试图片二](/images/demos/image-grid-demo/feature-landscape-2.webp)

![16:9 测试图片三](/images/demos/image-grid-demo/feature-landscape-3.webp)
:::

## 两列正方形网格：1:1 比例

当需要更大的预览大图时，2 列网格是不二之选。末尾多出的图片会自动换行并保持原列宽，不会被强制拉伸。

:::grid{columns="2" aspect="1/1"}
![1:1 测试图片一](/images/demos/image-grid-demo/mixed-square-1.webp)

![1:1 测试图片二](/images/demos/image-grid-demo/mixed-square-2.webp)

![1:1 测试图片三](/images/demos/image-grid-demo/mixed-square-3.webp)
:::

## 单列大图展示

1 列适合需要大图阅读体验的场合，在电脑端、平板和手机端均保持单列全宽展示。

:::grid{columns="1" aspect="16/9"}
![单列高清大图测试](/images/demos/image-grid-demo/feature-landscape-1.webp)
:::

## 四列正方形网格：1:1

四张正方形图片排布为标准的 4 列画廊。桌面端一排四图，平板降级为 2 列，手机端自动降级为 1 列。

:::grid{columns="4" aspect="1/1"}
![方形图片一](/images/demos/image-grid-demo/square-1.webp)

![方形图片二](/images/demos/image-grid-demo/square-2.webp)

![方形图片三](/images/demos/image-grid-demo/square-3.webp)

![方形图片四](/images/demos/image-grid-demo/square-4.webp)
:::

## 灯箱联动与交互

点击网格中的任意图片均可触发 Fancybox 弹出层大图灯箱。在灯箱中，您可以自由放大、旋转、进入全屏、切换缩略图，或通过键盘方向键进行无缝上下张翻页。翻页浏览仅在当前 `:::grid` 画廊组内生效，不会与页面上的其他画廊或独立 Markdown 图片混淆。
