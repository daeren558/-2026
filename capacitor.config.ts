// 律助理 · Capacitor 配置（Android APK）
// 说明：前端仍是同一套 dist/（与桌面端共用），Capacitor 只负责把它装进 App 壳。
// 打包前先执行 npm run build 生成 dist/，再 npx cap sync android 同步进去。
// 细节见 android/README.md 与 BUILD.md 的 APK 一节。

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // 应用唯一标识：Android 包名，发布后不要改。
  appId: 'com.liu.luzhushou',
  // 应用名：手机桌面上显示的名字。
  appName: '律助理',
  // 前端构建产物目录：与 Tauri 的 frontendDist 保持一致，都是 ../dist。
  webDir: 'dist',
  // 是否把服务器地址写死：默认 false，走本地 dist，不依赖远程网页。
  // 手机端连本地模型时，改的是 dsh / 应用内设置的 baseUrl，不是这里。
  server: {
    androidScheme: 'https',
    // 注意：不要在这里填 cleartext 的 http 地址；
    // 局域网模型地址填在应用内设置 / dsh 配置里，见 android/README.md。
  },
  // 安卓专属：允许混合内容与否等，按 Capacitor 当前版本文档核对。
  android: {
    // allowMixedContent 在局域网 http 场景下可能需要开启，
    // 正式发布前按 Capacitor 当前版本文档核对安全影响。
  },
};

export default config;
