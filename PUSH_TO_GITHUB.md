# 律助理 · 推到 GitHub，拿 Win / Mac / APK 安装包

> 只做三步：① 在 GitHub 上新建一个**空仓库**；② 把本机这份代码推上去；
> ③ 打一个 `v0.1.0` 标签，GitHub Actions 会自动打出三个安装包。
> 不要用任何脚本替你建仓库、也不要把你的 GitHub 账号密码给任何人。

## 第一步：在 GitHub 上新建空仓库（网页上点几下，约 2 分钟）

1. 打开 https://github.com/new （先登录你的 GitHub 账号）。
2. Repository name 填 `lu-zhushou`（名字可改，下面命令里的仓库地址要跟着改）。
3. 选 **Public** 还是 **Private** 都行；Private 别人看不到，Actions 照样能打。
4. **不要勾选** Add a README / .gitignore / license（保持空仓库，否则推送会冲突）。
5. 点 **Create repository**，记下页面上显示的仓库地址，例如：
   `https://github.com/你的用户名/lu-zhushou.git`

## 第二步：把本机代码推上去（在本机终端里执行）

```bash
cd ~/workspace/lu-zhushou

# 只需做一次：初始化并提交（如果已经提交过，跳过这两行）
git init
git add -A
git commit -m "律助理 v0.1.0：前端 + Tauri 桌面 + Capacitor 安卓 + GitHub Actions 三端打包"

# 只需做一次：关联你的空仓库（把“你的用户名”换成实际的）
git remote add origin https://github.com/你的用户名/lu-zhushou.git

# 推送（第一次会让浏览器确认登录，按提示走就行）
git branch -M main
git push -u origin main
```

## 第三步：打标签，自动出包（约 10–20 分钟）

```bash
cd ~/workspace/lu-zhushou
git tag v0.1.0
git push origin v0.1.0
```

然后打开仓库页面 → 顶部 **Actions** 标签 → 点正在跑的那次 **Build 律助理** →
等三个 job 都变绿 → 每个 job 页面底部 **Artifacts** 处下载：

| Artifacts 里的名字 | 里面是什么 | 装到哪里 |
|---|---|---|
| `luzhushou-windows` | `.exe`（NSIS 安装包） | Windows 10/11 |
| `luzhushou-macos` | 两个 `.dmg`（arm64 + x64） | Mac（M 系列用 arm64，Intel 用 x64） |
| `luzhushou-android-apk` | `app-debug.apk` | 安卓手机（Debug 包，可直接装机测试） |

也可以不打标签：Actions 页点 **Run workflow** 手动触发一次，同样能下载。

## 打包后验证（三个平台通用）

1. 安装后先确认应用能打开、界面正常、没有白屏。
2. 在应用里点“模型接入”→“测试连接”，确认能列出模型名
   （默认地址 `http://192.168.43.4:8000/v1`，模型
   `unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0`；那台跑模型的电脑要在同一个局域网）。
3. 传一份合同（测试用、无敏感信息），确认风险提示能正常显示。
4. 免责声明（AI 输出仅供参考，不构成法律意见）在应用内可见。

## 常见提醒

- 未签名 Mac `.dmg` 首次打开会提示“无法验证开发者”，用
  `xattr -cr /Applications/律助理.app` 去隔离后再打开（见 BUILD.md）。
- 未签名 Win `.exe` 首次安装时 SmartScreen 会弹警告，点“仍要运行”。
- Artifacts 下载有时效（GitHub 默认保留一段时间），下好后及时存到自己电脑。
- 以后每次改代码：改完 `git commit`，再打一个新标签（如 `v0.1.1`），
  就会自动打出新一版安装包。
