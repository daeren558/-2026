# 律助理（Lu Zhushou）—— 打包工程源码

> 给中国普通人用的本地 AI 法律助手。
> 核心原则：**本地 AI 优先，数据不出本机。**

## 一、这是什么

「律助理」是一个桌面 + 手机应用，帮用户做三件事：

1. **问法律问题**：用大白话问，AI 用大白话答，并标出“这是参考、不是律师意见”。
2. **读合同 / 文书**：上传合同、起诉状、调解书等，AI 逐条指出风险点、缺失条款、要注意的日期。
3. **写文书草稿**：起诉状、答辩状、催款函、租赁合同、劳动仲裁申请书等，按模板生成草稿，用户再改。

前端界面就是本仓库里的 `src/`（Vite + React 单页应用，`npm run build`
生成 `dist/`），与网页版「律助理 lu-zhu-li」同一套布局与功能：
左侧 12 个法律快捷入口、中间对话区、右侧运行状态面板。
本工程负责把这套前端打包成 Win / Mac / Android APK 三个安装包，
并把 AI 引擎接在本地模型上。

## 二、架构图（文字版）

```
┌─────────────────────────────────────────────────────────┐
│  用户看到的界面：同一套前端 dist/（React 网页版）          │
│  Win：Tauri 壳   Mac：Tauri 壳   Android：Capacitor 壳     │
└──────────────────────┬──────────────────────────────────┘
                       │ 本地 HTTP 调用（不经过任何云端中转）
                       ▼
┌─────────────────────────────────────────────────────────┐
│  AI 引擎：deepseek-harness（dsh）                        │
│  角色：本地 AI 的“总机”——管理模型、插件、会话、多轮对话     │
│  启动：npx @deepseek-ai/dsh web → http://127.0.0.1:3080  │
│  配置：dsh/settings.yaml（本工程已给好模板）              │
└──────────────────────┬──────────────────────────────────┘
                       │ OpenAI 兼容协议（openai-completions）
                       ▼
┌─────────────────────────────────────────────────────────┐
│  本地模型（四选一或多选，按需切换）                        │
│  Ollama :11434 │ LM Studio :1234 │ llama-server/Strata 192.168.43.4:8000│
│  （Liu 实际在用：unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0，见 dsh/settings.yaml）│
│  vLLM :8000（有显卡的服务器）                             │
│  云端 DeepSeek 仅作可选 fallback，默认关闭，不填 key 不启用 │
└─────────────────────────────────────────────────────────┘

数据流向：用户输入 → 本机 dsh → 本机模型 → 本机返回。
除非用户主动打开云端 fallback，否则没有任何内容离开本机。
```

## 三、为什么选 deepseek-harness（dsh），不选 OpenClaw / LawClaw

参考对象 LawClaw（`jurismind-dev/LawClaw`）确实做得漂亮：
基于 OpenClaw + ClawX、Electron + React 19、有 Win `.exe` / Mac `.dmg`、
界面和快捷入口值得学。但它有一条和本项目目标相反的设计：

- LawClaw 默认走 Jurismind 云端账号积分，本地模型入口难用、藏得深；
- OpenClaw 本身是通用 agent 框架，能力很强，但配置重、概念多，
  对“只想在自己电脑上跑一个法律助手”的用户来说太重了。

dsh（deepseek-harness）正好反过来：

| 对比项 | LawClaw / OpenClaw | dsh（本项目选用） |
|---|---|---|
| 定位 | 通用 agent + 云端账号 | 轻量 harness，万物皆插件 |
| 本地模型 | 入口难用 | 一等公民：任意 OpenAI 兼容服务 |
| 配置方式 | 多处配置、概念多 | 一个 `settings.yaml` 加 provider |
| 启动 | 需配云端账号 | `npx @deepseek-ai/dsh web` 即开 |
| 开源协议 | 开源 | MIT 开源 |
| 体积 / 上手 | 重 | 轻，适合打包进 Tauri / Capacitor |

一句话：**LawClaw 学界面，dsh 当引擎。**
界面参考 LawClaw 的快捷入口和选项布局（见网页版），
引擎用 dsh，本地优先。

> 提醒：dsh 目前是开发者预览（Developer Preview），
> 配置字段可能随版本变化。本工程里不确定的地方都写明
> “按 dsh 当前版本文档核对”，不要把某版的字段当成永久约定。

## 四、本地优先原则（写死在产品里的三条）

1. **默认只连本机**：`settings.yaml` 里的 4 个 provider 全是本地地址，
   云端 fallback 默认关闭。
2. **数据不出本机**：合同、身份证号、案件细节只在本机内存和本机磁盘里流转，
   不上传、不埋点、不做云端同步（除非用户自己打开云端 fallback）。
3. **可换模型、可离线**：换模型只改 `settings.yaml` 里的 `baseUrl` 和 `model`，
   不用重装应用；本机模型跑起来后，断网也能问答（云端 fallback 除外）。

## 五、目录结构

```
lu-zhushou/
├── README.md                  # 本文件：项目说明
├── BUILD.md                   # 三端打包命令清单（Win / Mac / APK）
├── PUSH_TO_GITHUB.md          # 推到 GitHub、拿三个安装包的三步操作
├── design-tokens.css          # 配色 token（墨青 + 宣纸白 + 朱砂红点缀）
├── package.json               # 前端依赖 + Tauri / Capacitor 脚本
├── vite.config.ts             # Vite 配置（构建出 dist/）
├── index.html                 # 前端入口
├── src/                       # 前端源码（React：12 个快捷入口 + 对话 + 设置）
│   ├── App.tsx                # 主界面：调本地模型 /v1/chat/completions 与 /v1/models
│   ├── main.tsx
│   └── styles.css
├── scripts/make-icons.py      # 生成占位图标（墨青底“律”字）
├── capacitor.config.ts        # Capacitor 配置（Android APK）
├── android/                   # Capacitor Android 原生工程（cap add 生成）
├── src-tauri/                 # Tauri 2 配置与后端（Win .exe / Mac .dmg）
│   ├── tauri.conf.json
│   ├── Cargo.toml
│   ├── src/main.rs            # 后端入口（只开窗口，不跑模型）
│   ├── src/lib.rs
│   ├── build.rs
│   ├── capabilities/default.json
│   └── icons/                 # 占位图标（正式图标待替换）
├── dsh/
│   ├── settings.yaml          # dsh 配置模板：4 个本地 provider + 云端 fallback
│   └── README-dsh.md          # 三步启动 dsh + 接本地模型
└── .github/workflows/
    └── build.yml              # GitHub Actions 三端打包（Win / Mac / APK）
```

前端 `dist/` 由 `npm run build` 生成，不进仓库；打包前先构建一次即可。
详见 `BUILD.md`。

## 六、快速开始（开发机上先跑通）

```bash
# 1. 先有本地模型（四选一，先跑通一个即可）
ollama pull qwen3.5        # 或 qwen3，见 dsh/settings.yaml 注释
ollama serve               # 默认 http://localhost:11434

# 2. 启动 dsh（用本工程的配置模板）
export DSH_HOME=~/workspace/lu-zhushou/dsh   # 按 dsh 当前版本文档核对
npx @deepseek-ai/dsh web                      # 默认 http://127.0.0.1:3080

# 3. 构建前端并打包桌面端（见 BUILD.md）
npm install
npm run build                 # 生成 dist/
npm run tauri build           # Win .exe / Mac .dmg
```

手机端见 `android/README.md` 与 `BUILD.md` 的 APK 一节。

## 七、免责声明（必须保留在应用内显著位置）

> **AI 输出仅供参考，不构成法律意见。**
>
> 「律助理」由本地 AI 模型生成内容，仅用于法律信息查询、
> 文书草稿与风险提示，不能替代执业律师的专业判断。
> 涉及诉讼、仲裁、重大财产或人身权益的事项，
> 请咨询执业律师或法律援助机构后再作决定。
> 应用不对 AI 输出的准确性、完整性承担法律责任；
> 用户上传的案件材料请自行脱敏，妥善保管。

## 八、许可证与致谢

- 本工程源码：按仓库根目录 LICENSE（如有）执行；未标明时视为保留所有权利，
  仅供 Liu 本人及授权方使用。
- deepseek-harness（dsh）：MIT 开源，版权归其作者所有。
- 参考对象 LawClaw：开源项目 `jurismind-dev/LawClaw`，
  本项目仅参考其界面与交互思路，不复制其代码与品牌。
