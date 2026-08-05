import type { MusicPlayerConfig } from "../types/config";

// 音乐播放器配置
export const musicPlayerConfig: MusicPlayerConfig = {
  enable: true, // 启用音乐播放器功能
  showFloatingPlayer: true, // 显示悬浮播放器 UI
  floatingEntryMode: "fab", // 悬浮入口模式："default" 为独立悬浮播放器，"fab" 为集成到通用 FAB 组
  mode: "local", // 音乐播放器模式，可选 "local" 或 "meting"
  meting_api: "https://meting.mysqil.com/api?server=:server&type=:type&id=:id&auth=:auth&r=:r", // Meting API 地址
  id: "14164869977", // 歌单ID
  server: "netease", // 音乐源服务器。有的meting的api源支持更多平台,一般来说,netease=网易云音乐, tencent=QQ音乐, kugou=酷狗音乐, xiami=虾米音乐, baidu=百度音乐
  type: "playlist", // 播单类型
  tracks: [
    {
      title: "口笛で愛は歌えない",
      artist: "Dazbee",
      cover: "/assets/music/cover/dazbee.webp",
      url: "/assets/music/url/dazbee.mp3",
    },
    {
      title: "ひとり上手",
      artist: "Kaya",
      cover: "/assets/music/cover/hitori.webp",
      url: "/assets/music/url/hitori.mp3",
    },
    {
      title: "眩耀夜行",
      artist: "スリーズブーケ",
      cover: "/assets/music/cover/xryx.webp",
      url: "/assets/music/url/xryx.mp3",
    },
    {
      title: "春雷の頃",
      artist: "22/7",
      cover: "/assets/music/cover/cl.webp",
      url: "/assets/music/url/cl.mp3",
    },
  ],
};
