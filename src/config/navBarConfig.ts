import I18nKey from "../i18n/i18nKey";
import { i18n } from "../i18n/translation";
import type { NavBarConfig } from "../types/config";
import { LinkPreset } from "../types/config";

/**
 * 导航栏菜单配置
 *
 * ══════════════════════════════════════════════════════════════
 * 配置教程
 * ══════════════════════════════════════════════════════════════
 *
 * links 数组中的每一项可以是以下两种类型之一：
 *
 * 【类型一】预设链接（LinkPreset）
 *   直接使用 LinkPreset 枚举，自动生成对应的名称、URL 和图标。
 *   可用的预设值：
 *     LinkPreset.Home       → 首页
 *     LinkPreset.Archive    → 归档
 *     LinkPreset.About      → 关于
 *     LinkPreset.Friends    → 友链
 *     LinkPreset.Anime      → 番剧
 *     LinkPreset.Diary      → 日记
 *     LinkPreset.Albums     → 相册
 *     LinkPreset.Projects   → 项目
 *     LinkPreset.Skills     → 技能
 *     LinkPreset.Timeline   → 时间线
 *     LinkPreset.AITools    → AI 工具
 *     LinkPreset.Devices    → 我的设备
 *
 *   示例：
 *     links: [LinkPreset.Home, LinkPreset.Archive]
 *
 * 【类型二】自定义链接对象
 *   {
 *     name: "显示名称",           // 必填，菜单项显示的文字 (支持 i18n 函数，如 i18n(I18nKey.navMy))
 *     url: "/your-page/",        // 必填，链接地址
 *     icon: "icon-set:icon",     // 可选，Iconify 图标，格式为 "集合名:图标名"
 *     external: true,            // 可选，是否为外部链接（默认 false）
 *     children: [...]            // 可选，子菜单数组（支持多级嵌套）
 *   }
 *
 * ══════════════════════════════════════════════════════════════
 * 多级菜单配置
 * ══════════════════════════════════════════════════════════════
 *
 * 通过 children 字段实现下拉子菜单。children 中的每一项同样支持
 * LinkPreset 枚举或自定义链接对象，可以自由混合使用。
 *
 * 【单级菜单】（无 children，直接作为导航项显示）
 *   LinkPreset.About
 *
 * 【一级下拉菜单】（一个父级 + 多个子项）
 *   {
 *     name: i18n(I18nKey.navLinks),
 *     url: "/links/",
 *     icon: "material-symbols:link",
 *     children: [
 *       { name: "GitHub",   url: "https://github.com", external: true, icon: "fa7-brands:github" },
 *       { name: "Bilibili", url: "https://bilibili.com", external: true, icon: "fa7-brands:bilibili" },
 *     ]
 *   }
 *
 * 【混合使用预设和自定义链接】
 *   children 中可以同时包含 LinkPreset 枚举和自定义对象：
 *   {
 *     name: i18n(I18nKey.navOthers),
 *     url: "#",
 *     icon: "material-symbols:more-horiz",
 *     children: [
 *       LinkPreset.Projects,
 *       LinkPreset.Skills,
 *       LinkPreset.AITools,
 *       LinkPreset.Timeline,
 *     ]
 *   }
 *
 * ══════════════════════════════════════════════════════════════
 * 图标说明
 * ══════════════════════════════════════════════════════════════
 *
 * icon 字段使用 Iconify 图标格式："集合名:图标名"
 * 常用图标集合：
 *   - material-symbols   → Google Material Symbols（推荐，图标丰富）
 *   - mdi                → Material Design Icons
 *   - fa7-brands         → Font Awesome 7 品牌图标（GitHub, Discord 等）
 *   - fa7-solid          → Font Awesome 7 实心图标
 *   - fa7-regular        → Font Awesome 7 线性图标
 *   - simple-icons       → Simple Icons（各种品牌 Logo）
 *
 * 浏览更多图标：https://icon-sets.iconify.design/
 *
 * ══════════════════════════════════════════════════════════════
 * external 字段说明
 * ══════════════════════════════════════════════════════════════
 *
 * - external: true  → 外部链接，点击后在新标签页打开，并显示外链图标标识
 * - external: false → 内部链接，在当前页面内导航（使用 Swup 无刷新跳转）
 * - 不设置        → 默认视为内部链接
 *
 * ══════════════════════════════════════════════════════════════
 * 注意事项
 * ══════════════════════════════════════════════════════════════
 *
 * 1. 关闭特色页面后（siteConfig.featurePages），导航栏会自动隐藏对应链接，无需手动移除。
 * 2. 内部链接 URL 格式为 "/page-name/"（以斜杠开头和结尾）。
 * 3. 外部链接 URL 必须包含完整协议前缀（如 "https://"）。
 * 4. 导航栏在移动端会自动收拢为汉堡菜单，子菜单以折叠面板形式展示。
 * 5. links 数组的顺序即为导航栏从左到右的显示顺序。
 * 6. 使用 i18n(I18nKey.*) 或 LinkPreset.* 可使导航菜单自动跟随多语言切换。
 */
export const navBarConfig: NavBarConfig = {
  links: [
    // 预设链接：首页
    LinkPreset.Home,
    // 预设链接：归档
    LinkPreset.Archive,

    // 一级下拉菜单：外部链接集合
    {
      name: i18n(I18nKey.navLinks),
      url: "/links/",
      icon: "material-symbols:link",
      children: [
        {
          name: "GitHub",
          url: "https://github.com/LyraVoid/Mizuki",
          external: true, // 外部链接，新标签页打开
          icon: "fa7-brands:github",
        },
        {
          name: "Bilibili",
          url: "https://space.bilibili.com/701864046",
          external: true,
          icon: "fa7-brands:bilibili",
        },
        {
          name: "Gitee",
          url: "https://gitee.com/matsuzakayuki/Mizuki",
          external: true,
          icon: "mdi:git",
        },
      ],
    },

    // 一级下拉菜单：个人内容页面
    {
      name: i18n(I18nKey.navMy),
      url: "/content/",
      icon: "material-symbols:person",
      children: [
        LinkPreset.Anime,
        LinkPreset.Diary,
        LinkPreset.Albums,
        LinkPreset.Devices,
      ],
    },

    // 一级下拉菜单：关于相关
    {
      name: i18n(I18nKey.navAbout),
      url: "/content/",
      icon: "material-symbols:info",
      children: [
        LinkPreset.About,
        LinkPreset.Friends,
      ],
    },

    // 一级下拉菜单：其他页面
    {
      name: i18n(I18nKey.navOthers),
      url: "#", // "#" 作为占位 URL，点击不会跳转
      icon: "material-symbols:more-horiz",
      children: [
        LinkPreset.Projects,
        LinkPreset.Skills,
        LinkPreset.AITools,
        LinkPreset.Timeline,
      ],
    },
  ],
};
