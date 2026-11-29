# Android 工程说明（APK 打包）

> 本目录是 `npx cap add android` 生成的真实 Capacitor Android 工程
> （2026-11-29 在本机生成并同步过一次），不是占位。
> 前端在 `android/app/src/main/assets/public/`（由 `npx cap sync android` 从 `dist/` 拷入）。

## 一、关键改动（相对 Capacitor 默认模板）

- `app/src/main/AndroidManifest.xml` 加了 `android:usesCleartextTraffic="true"`：
  律助理要调局域网 **http** 模型地址（默认 `http://192.168.43.4:8000/v1`），
  Android 默认禁明文流量，不开这个开关请求会被系统层直接拦掉。
  它只放行用户自己在设置里填的局域网地址，不经过云端。
- 图标是占位图：`app/src/main/res/mipmap-*/ic_launcher.png` 目前是
  `scripts/make-icons.py` 生成的墨青底“律”字图，正式图标待替换。

## 二、打包（首次与每次改完前端后）

```bash
# 前置：Node 22+、JDK 17、Android SDK（见 BUILD.md）
npm install
npm run build          # 生成 dist/
npx cap sync android   # 把 dist/ 同步进 android 工程（每次改完前端都要跑）
cd android && ./gradlew assembleDebug
# 产物：android/app/build/outputs/apk/debug/app-debug.apk
```

图形界面方式：Android Studio 打开本工程根目录（`lu-zhushou/`）→
菜单 Build → Build App Bundle(s) / APK(s) → Build APK(s)。

## 三、手机端连本地模型（必读）

- 必须填局域网地址，例如 `http://192.168.43.4:8000/v1`，**不能填 localhost**：
  在手机上 localhost 指的是手机自己，不是跑模型的那台电脑。
- 手机与跑模型的那台电脑必须在同一局域网（同一 Wi-Fi）。
- 查电脑局域网 IP：Windows 用 `ipconfig`，Mac/Linux 用 `ip addr` 或 `ifconfig`。
- 如果真机上点“测试连接”失败，先看：① 手机 Wi-Fi 与电脑同一网段；
  ② 模型服务在跑；③ 防火墙放行了 8000 端口。
