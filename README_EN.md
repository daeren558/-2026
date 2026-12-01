# Lu Zhushou · 律助理

[![License: MIT](https://img.shields.io/badge/License-MIT-orange.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/daeren558/-2026)](https://github.com/daeren558/-2026/releases)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Android-lightgrey)](https://github.com/daeren558/-2026/releases)
[![Stars](https://img.shields.io/github/stars/daeren558/-2026)](https://github.com/daeren558/-2026/stargazers)

[中文](README.md) | English

> A local-first AI legal assistant for everyone. **Your documents never leave your computer.**
>
> 给普通人用的本地 AI 法律助手。本地 AI 优先，数据不出本机。

## What is it

Lu Zhushou is a desktop + mobile app that helps you with three things:

1. **Ask legal questions**: ask in plain language, get plain-language answers, clearly marked as reference only — not a lawyer's opinion.
2. **Read contracts / documents**: paste a contract, complaint, or mediation agreement, and the AI flags risks clause by clause, missing terms, and dates to watch.
3. **Draft documents**: first drafts of complaints, replies, payment reminders, leases, labor arbitration applications, and more — generated from templates for you to edit.

**Core principle: local AI first, data never leaves your machine.** Chats call a model running on your own computer (OpenAI-compatible API) with no cloud in the middle. Contracts, ID numbers, and case details stay in local memory and local disk — no uploads, no tracking, no cloud sync.

## Download

Get the latest release from [Releases](../../releases):

| Platform | File |
|---|---|
| Windows 10 / 11 (64-bit) | `律助理_*_x64-setup.exe` |
| macOS (Apple Silicon) | `律助理_*_aarch64.dmg` |
| macOS (Intel) | `律助理_*_x64.dmg` |
| Android | `app-debug.apk` |

> On first launch, your OS will warn about an unsigned app (both .exe and .dmg are unsigned). Allow it to run when prompted.
> On Android, allow "install unknown apps" in your phone settings first.

## Features

- **12 legal shortcuts**: contract review, articles-of-association compliance, statute search, document translation, de-identification, ledger extraction, key-facts extraction, labor & employment, case organizing, strategy analysis, evidence evaluation, contract drafting. Shortcut pills can be freely dragged to reorder.
- **Streaming output**: the model answers word by word as it generates — no staring at a spinner.
- **Export files**: save the current conversation as Word / TXT / Excel, or generate a contract Word file from the conversation. You pick the save location.
- **50,000-character input**: paste long contracts, judgments, and case files directly.
- **Chinese / English UI**: switch languages with one click in the top right; your choice is remembered.
- **Local run status**: always see the model service, address, model, and connection status, with one-click connection testing.
- **Session management**: multiple sessions, search, delete. Records live only in local app storage.

## Quick start

1. Run a local model on your own computer first (pick one):
   - **Ollama**: `ollama pull qwen3`, `ollama serve` (default http://localhost:11434)
   - **LM Studio**: start the local server (default http://localhost:1234)
   - **llama-server / Strata / Splash**: start an OpenAI-compatible server (e.g. http://127.0.0.1:8000/v1)
   - **vLLM**: on a GPU server (e.g. http://localhost:8000/v1)
2. Open Lu Zhushou → "Model Access" (top right), enter your service address and model name, click "Save" → "Test connection". Once it shows connected, you're good.
3. Pick a task, paste your material, and start asking.

> The app's built-in default address is the author's own LAN address, shown as an example only — you must change it to your own local model address.
> Advanced use: deepseek-harness (dsh) can manage your local models and plugins as a local AI "switchboard". See `dsh/README-dsh.md`.

## Interface

The interface takes cues from the open-source project LawClaw (`jurismind-dev/LawClaw`) — its shortcuts and layout — while the engine is deepseek-harness (dsh), local-first. The left column holds search, sessions, and run status; the top holds the 12 shortcut pills; the center is the workbench and chat; the bottom is the composer.

## Disclaimer (keep visible in the app)

> **AI output is for reference only and does not constitute legal advice.**
>
> Lu Zhushou generates content with a local AI model for legal information lookup, document drafts, and risk pointers only. It cannot replace the professional judgment of a licensed attorney. For litigation, arbitration, or matters involving major property or personal rights, consult a licensed attorney or legal aid organization before acting. The app accepts no legal liability for the accuracy or completeness of AI output; please de-identify case materials you upload and keep them safe.

## Give it a Star ⭐

If Lu Zhushou helped you, please click **Star** at the top right of this repository. It is the biggest encouragement for the author — and helps more people discover the project.

## Donate

If you'd like to support this project, you can donate via:

| Method | Details |
|---|---|
| Crypto wallet (Solana) | `6TUoUvJv9B3Xv13tbKPk4T3HoQUAT2nLRNb1yAGNHFjo` (SOL) |
| Crypto wallet (stablecoin) | `GETD6zVWXBcNTFDyVVKL3JiNcypRHvkS7cAeFhQQ55uj` (USDC / USDT on Solana) |
| PayPal | 3440611990@qq.com |
| Wise | [wise.com/pay/me/jwhu5s8](https://wise.com/pay/me/jwhu5s8) |

> Your support goes into future features and packaging. Thank you!

## Contributing

Issues (bug reports, feature requests) and pull requests are welcome. Before changing code, read `BUILD.md` (build commands) and the comments in `src/`. Please make sure `npm run build` passes before submitting.

## For developers

- Frontend: `src/` (Vite + React 19 SPA; `npm run build` outputs `dist/`)
- Desktop: `src-tauri/` (Tauri 2, Win `.exe` / Mac `.dmg`)
- Mobile: `android/` + `capacitor.config.ts` (Capacitor, APK)
- AI engine: deepseek-harness (dsh); config template in `dsh/settings.yaml`
- Builds: `.github/workflows/build.yml` (GitHub Actions, all three platforms); releases: `.github/workflows/release.yml` (manual trigger, builds and publishes to Releases)
- Architecture, directory layout, and build commands: see `BUILD.md`.

### Why dsh instead of OpenClaw / LawClaw as the engine

LawClaw is well made (OpenClaw + ClawX, Electron + React 19), but it defaults to a cloud account with credits, and its local-model entry is hard to use; OpenClaw is a general agent framework — powerful, but heavy to configure. dsh (deepseek-harness) is the opposite: lightweight, everything-is-a-plugin, local models are first-class citizens, and one `settings.yaml` connects any OpenAI-compatible service. In short: **LawClaw for the interface, dsh for the engine.**

> dsh is currently a Developer Preview, and its config fields may change between versions. Anything uncertain is marked in the project as "check against the current dsh docs".

## License & acknowledgments

- This project's source code: [MIT License](LICENSE) — free to use, modify, and distribute.
- deepseek-harness (dsh): MIT open source, copyright its authors.
- LawClaw (`jurismind-dev/LawClaw`): the interface and interaction ideas are referenced only; no code or branding is copied.
- Built with Tauri, Capacitor, Vite, and React.
