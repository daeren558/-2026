# 律助理 · 三端打包说明（BUILD.md）

> 前端已在仓库里（`src/`，Vite + React），`npm run build` 生成 `dist/`，
> Tauri 桌面与 Capacitor 安卓共用这一套 `dist/`。

## 一、实测结果（2026-11-29，在本机上真实跑过，照实写）

| 项目 | 结果 | 证据 |
|---|---|---|
| `npm install` | ✅ 通过 | 162 个包，38 秒 |
| `npm run build` | ✅ 通过 | 1.56 秒，`dist/` 248K（`index.html` + `assets/`），内含默认地址 `http://192.168.43.4:8000/v1` 与模型 `unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0` |
| `npx tsc --noEmit` | ✅ 通过 | 无类型错误 |
| `npx tauri info` | ✅ 通过 | 配置、图标、前端路径都认得出；缺 `webkit2gtk-4.1` 与 `rsvg2`（只影响本机 Linux 打包） |
| Rust 代码 | ⚠️ 语法通过，未完整编译 | `rustfmt --check` 通过；`cargo metadata` 解析出 tauri 2.13.0；`cargo check` 卡在系统库 `gdk-3.0` 缺失（见下） |
| Win `.exe` / Mac `.dmg` | ❌ 本机没有 | 只能走 GitHub Actions（见 PUSH_TO_GITHUB.md） |
| Android APK | ❌ 本机没有 | Gradle daemon 握手失败（见下），CI 是出路 |
| GitHub Actions workflow | ✅ 已就绪 | `.github/workflows/build.yml`，3 个 job，YAML 校验通过 |

### 本机没打出来的原因（都核实过，不是猜的）

1. **Win / Mac 包**：本机是 Linux，Tauri 打 Win `.exe` / Mac `.dmg`
   必须去 `windows-latest` / `macos-latest` 跑道，没别的办法。
   另外本机 `cargo check` 也没跑通：缺 Linux 系统开发库 `gdk-3.0`，
   `apt-get update` 在本机沙箱里卡住 10 分钟以上没动静，已终止，
   没装上 webkit2gtk 等依赖。CI 的跑道自带这些依赖，不受影响。
2. **APK**：JDK 17（Temurin 17.0.21.1）与 Android SDK 是在本机手动装好的
   （`/home/hatch/.lz-android/`，在仓库外，不提交）：
   `platform-tools`、`platforms/android-35`、`build-tools/35.0.0` 都齐了，
   `aapt2` 能跑。但两处被沙箱环境挡住：
   - `sdkmanager` 不能用：Java 的 `HttpURLConnection` 在本机代理下
     做 CONNECT 隧道时抛 `NoSuchElementException`（curl 直连代理是通的，
     是 Java 自身实现与代理不兼容）；SDK 组件是改用 curl 直接下载 zip
     手动解压装好的。
   - `gradlew assembleDebug` 跑不起来：Gradle daemon 进程能启动、
     能监听 `127.0.0.1`，但客户端始终收不到它的握手消息
     （`Could not receive a message from the daemon`），换 384M/512M
     堆内存都一样；本机 loopback 自测是通的（`curl 127.0.0.1` 返回 200），
     是 daemon 握手环节被沙箱环境挡住，不是内存不够。
   结论：APK 也只能走 GitHub Actions 的 `ubuntu-latest` 跑道。

## 二、前置要求总表

| 要求 | Win | Mac | APK | 说明 |
|---|---|---|---|---|
| Node.js 22+ | 需要 | 需要 | 需要 | `node -v` 确认 ≥ 22；npm 随 Node 自带 |
| Rust（stable） | 需要 | 需要 | 不需要 | 桌面端 Tauri 需要；安装 https://rustup.rs |
| Tauri CLI | 需要 | 需要 | 不需要 | `npm install` 后自带 `@tauri-apps/cli` |
| Android Studio + SDK | 不需要 | 不需要 | 需要 | 含 JDK 17、Gradle；见 APK 一节 |
| 本地模型（dsh） | 建议 | 建议 | 建议 | 打包本身不需要，但打包后验证要用到，见 `dsh/README-dsh.md` |

```bash
# 通用第一步（三个平台都一样）：
npm install
npm run build        # 生成 dist/
```

---

## 三、Win：一条命令出 .exe（NSIS）

```bash
npm run tauri build
# 产物：src-tauri/target/release/bundle/nsis/*.exe
```

- 前置：Windows 10/11、Node 22+、Rust stable。
- `tauri.conf.json` 里 `bundle.targets` 已含 `nsis`，窗口标题“律助理”。
- 首次构建会下载 WiX / NSIS 相关工具，耐心等一次。

### Win 签名说明

- 未签名也可以安装，但首次打开时 Windows SmartScreen 会弹警告，
  点 **“仍要运行”** 即可继续安装（不要点成取消）。
- 正式发布建议做代码签名（需购买代码签名证书），
  签名后 SmartScreen 警告会大幅减少；签名步骤按 Tauri 2 当前文档核对。

---

## 四、Mac：一条命令出 .dmg（arm64 + x64）

```bash
# Apple Silicon（M1/M2/M3/M4）：
npm run tauri build -- --target aarch64-apple-darwin
# 产物：src-tauri/target/aarch64-apple-darwin/release/bundle/dmg/*.dmg

# Intel Mac：
npm run tauri build -- --target x86_64-apple-darwin
# 产物：src-tauri/target/x86_64-apple-darwin/release/bundle/dmg/*.dmg
```

- 前置：macOS 10.15+、Node 22+、Rust stable、Xcode Command Line Tools
  （`xcode-select --install`）。
- `tauri.conf.json` 里 `bundle.targets` 已含 `dmg`。

### Mac 签名说明（未签名必看）

- 未签名、未公证的 .dmg，首次打开会提示“无法验证开发者”或“已损坏”，
  不是真的损坏，是 macOS 的隔离（Gatekeeper）机制。
- 去隔离方法（终端里执行，把路径换成实际的 .app 路径）：

```bash
xattr -cr /Applications/律助理.app
# 然后再双击打开；或右键 .app → 打开 → 仍要打开
```

- 正式发布建议做 Apple Developer 签名 + 公证（需 Apple Developer 账号，
  年费 99 美元），签名后用户可直接打开，无需 `xattr`。
  签名与公证步骤按 Tauri 2 当前文档核对。

---

## 五、APK：一条命令出安装包

```bash
npm run cap:build:apk
# 等价于：npm run build && npx cap sync android
# 然后再由 Android Studio 或 Gradle 打出 APK（见下）
```

完整流程（首次，Android 原生工程已在仓库里，不用再 `cap add`）：

```bash
npm install
npm run build
npx cap sync android    # 每次改完前端都要同步一次
cd android && ./gradlew assembleDebug
# 产物：android/app/build/outputs/apk/debug/app-debug.apk
```

图形界面方式：Android Studio 打开本工程根目录 →
菜单 Build → Build App Bundle(s) / APK(s) → Build APK(s)。

- 前置：Android Studio（含 Android SDK、JDK 17、Gradle）。
- 手机端连本地模型要填局域网地址（如 `http://192.168.43.4:8000/v1`），
  不能填 `localhost`，详见 `android/README.md`。
- `AndroidManifest.xml` 已加 `usesCleartextTraffic="true"`，
  否则局域网 http 模型地址会被 Android 系统层直接拦掉。

### APK 签名说明

- `assembleDebug` 打出的是 Debug APK，可直接装到自己手机上测试，
  但不能上架应用商店。
- 发布版（release APK / AAB）需要签名 keystore：

```bash
cd android && ./gradlew bundleRelease
# 产物：android/app/build/outputs/bundle/release/app-release.aab
```

  keystore 的生成与配置（`key.properties`）按 Capacitor / Android
  当前官方文档核对；**keystore 文件与密码务必备份好，丢了无法更新应用。**

---

## 六、最省事的路：GitHub Actions 自动打三个包

本机打不出的三个包，走 GitHub Actions，一次全出。步骤见
`PUSH_TO_GITHUB.md`：新建空仓库 → 推代码 → 打 `v0.1.0` 标签 →
去 Actions 页下载 `luzhushou-windows`（.exe）、`luzhushou-macos`
（两个 .dmg）、`luzhushou-android-apk`（app-debug.apk）。

## 七、打包后验证清单（三个平台通用）

1. 安装后先不急着问问题：确认应用能打开、界面正常、没有白屏。
2. 按 `dsh/README-dsh.md` 启动 dsh 与本地模型（Ollama / LM Studio / Strata）。
3. 在应用里点“模型接入”→“测试连接”，确认能列出模型名
   （默认 `http://192.168.43.4:8000/v1`，模型
   `unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0`）。
4. 传一份合同（测试用、无敏感信息），确认风险提示能正常显示。
5. 确认免责声明（AI 输出仅供参考，不构成法律意见）在应用内可见。
