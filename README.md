# 律助理 · Lu Zhushou

[![License: MIT](https://img.shields.io/badge/License-MIT-orange.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/daeren558/-2026)](https://github.com/daeren558/-2026/releases)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Android-lightgrey)](https://github.com/daeren558/-2026/releases)
[![Stars](https://img.shields.io/github/stars/daeren558/-2026)](https://github.com/daeren558/-2026/stargazers)

[English](README_EN.md) | 中文

> 给普通人用的本地 AI 法律助手。**本地 AI 优先，数据不出本机。**
>
> A local-first AI legal assistant for everyone. Your documents never leave your computer.

## 这是什么

律助理是一个桌面 + 手机应用，帮你做三件事：

1. **问法律问题**：用大白话问，AI 用大白话答，并标出“这是参考、不是律师意见”。
2. **读合同 / 文书**：粘贴合同、起诉状、调解书等，AI 逐条指出风险点、缺失条款、要注意的日期。
3. **写文书草稿**：起诉状、答辩状、催款函、租赁合同、劳动仲裁申请书等，按模板生成草稿，你再改。

**核心原则：本地 AI 优先，数据不出本机。** 对话真正调你自己电脑上跑的模型（OpenAI 兼容接口），不经过任何云端中转。合同、身份证号、案件细节只在本机内存和磁盘里流转，不上传、不埋点、不做云端同步。

## 下载

去 [Releases](../../releases) 下载最新版：

| 平台 | 文件 |
|---|---|
| Windows 10 / 11（64 位） | `律助理_*_x64-setup.exe` |
| macOS（Apple 芯片） | `律助理_*_aarch64.dmg` |
| macOS（Intel 芯片） | `律助理_*_x64.dmg` |
| Android | `app-debug.apk` |

> 首次打开时系统会提示“未签名应用”警告（.exe / .dmg 均未签名），按提示放行即可。
> Android 安装前需要在手机设置里允许“安装未知来源应用”。

## 功能

- **12 个法律快捷入口**：合同审查、章程合规校验、法规检索、文书翻译、文档脱敏、台账提取、要素提取、劳动用工、案情梳理、策略分析、证据评估、合同起草。入口气泡可以自由拖动排序。
- **流式输出**：模型边生成边显示，不用干等。
- **导出文件**：把当前对话保存为 Word / TXT / Excel，或按对话内容生成合同 Word；点下载后自己选保存位置。
- **5 万字输入**：长合同、判决书、案卷材料可以直接粘贴。
- **中英文界面**：右上角一键切换中文 / English，切换后自动记住。
- **本地运行状态**：随时看到模型服务、地址、模型、连接状态，一键测试连接。
- **会话管理**：多会话、搜索、删除，记录只存在本机浏览器 / 应用存储里。

## 快速开始

1. 先在你自己的电脑上跑一个本地模型（四选一，先跑通一个即可）：
   - **Ollama**：`ollama pull qwen3`，`ollama serve`（默认 http://localhost:11434）
   - **LM Studio**：启动本地服务器（默认 http://localhost:1234）
   - **llama-server / Strata / Splash**：启动 OpenAI 兼容服务（例如 http://127.0.0.1:8000/v1）
   - **vLLM**：有显卡的服务器（例如 http://localhost:8000/v1）
2. 打开律助理 → 右上角「模型接入」，填你的服务地址和模型名，点「保存设置」→「测试连接」，显示已连接即可。
3. 选一个任务，粘贴材料，开始问。

> 应用自带的默认地址是作者本机局域网地址，仅作示例；你必须改成你自己的本地模型地址。
> 高级用法：也可以用 deepseek-harness（dsh）当本地 AI 的“总机”管理模型与插件，见 `dsh/README-dsh.md`。

## 界面

界面参考开源项目 LawClaw（`jurismind-dev/LawClaw`）的快捷入口与布局思路，引擎改用 deepseek-harness（dsh），本地优先。左栏是搜索、会话与运行状态，顶部是 12 个快捷入口气泡，中间是工作台与对话，底部是输入栏。

## 免责声明（必须保留在应用内显著位置）

> **AI 输出仅供参考，不构成法律意见。**
>
> 「律助理」由本地 AI 模型生成内容，仅用于法律信息查询、文书草稿与风险提示，不能替代执业律师的专业判断。涉及诉讼、仲裁、重大财产或人身权益的事项，请咨询执业律师或法律援助机构后再作决定。应用不对 AI 输出的准确性、完整性承担法律责任；用户上传的案件材料请自行脱敏，妥善保管。

## 给个 Star ⭐

如果律助理帮到了你，请点一下仓库右上角的 **Star**，这是对作者最大的鼓励，也能让更多人发现它。

## 打赏

如果你愿意支持这个项目继续做下去，可以打赏：

| 方式 | 信息 |
|---|---|
| 数字钱包（Solana） | `6TUoUvJv9B3Xv13tbKPk4T3HoQUAT2nLRNb1yAGNHFjo`（SOL） |
| 数字钱包（稳定币） | `GETD6zVWXBcNTFDyVVKL3JiNcypRHvkS7cAeFhQQ55uj`（Solana 链，USDC / USDT） |
| PayPal | 3440611990@qq.com |
| Wise | [wise.com/pay/me/jwhu5s8](https://wise.com/pay/me/jwhu5s8) |

> 你的支持会用在后续功能与打包上，感谢！

## 参与贡献

欢迎提 Issue（报 bug、提功能建议）与 Pull Request。改代码前请先读 `BUILD.md`（打包命令）与 `src/` 里的注释。提交前请跑通 `npm run build`。

## 开发者说明

- 前端：`src/`（Vite + React 19 单页应用，`npm run build` 生成 `dist/`）
- 桌面端：`src-tauri/`（Tauri 2，Win `.exe` / Mac `.dmg`）
- 手机端：`android/` + `capacitor.config.ts`（Capacitor，APK）
- AI 引擎：deepseek-harness（dsh），配置模板见 `dsh/settings.yaml`
- 打包：`.github/workflows/build.yml`（GitHub Actions 三端打包）；发版：`.github/workflows/release.yml`（手动触发，打包后自动发到 Releases）
- 架构、目录结构与打包命令详见 `BUILD.md`；为什么选 dsh 而不用 OpenClaw / LawClaw 当引擎，见下文。

### 为什么选 dsh，不选 OpenClaw / LawClaw 当引擎

LawClaw 确实做得漂亮（基于 OpenClaw + ClawX、Electron + React 19），但它默认走云端账号积分，本地模型入口难用；OpenClaw 是通用 agent 框架，配置重、概念多。dsh（deepseek-harness）正好反过来：轻量、万物皆插件、本地模型是一等公民，一个 `settings.yaml` 就能接任意 OpenAI 兼容服务。一句话：**LawClaw 学界面，dsh 当引擎。**

> dsh 目前是开发者预览（Developer Preview），配置字段可能随版本变化。工程里不确定的地方都写明“按 dsh 当前版本文档核对”。

## 许可证与致谢

- 本项目源码：[MIT 许可证](LICENSE)，欢迎使用、修改与分发。
- deepseek-harness（dsh）：MIT 开源，版权归其作者所有。
- 参考对象 LawClaw：开源项目 `jurismind-dev/LawClaw`，本项目仅参考其界面与交互思路，不复制其代码与品牌。
- 构建工具：Tauri、Capacitor、Vite、React。
