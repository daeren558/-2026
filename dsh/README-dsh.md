# dsh（deepseek-harness）三步启动 + 接本地模型

> 引擎：deepseek-harness（dsh），MIT 开源，开发者预览。
> 定位：本地 AI 的“总机”，万物皆插件，支持任意 OpenAI 兼容本地服务。
> 配置文件：`settings.yaml`（本目录），放到 `$DSH_HOME/settings.yaml`。
> 若 dsh 新版改了配置目录或字段名，以 **dsh 当前版本文档**为准。

## 第一步：先跑通一个本地模型（四选一）

只先跑通一个即可，推荐新手从 Ollama 开始。

### 选项 A：Ollama（推荐）

```bash
# 安装：https://ollama.com/download ，按系统装好
ollama pull qwen3.5     # 优先；若没有这个名字，改用 ollama pull qwen3
ollama list             # 确认模型名，和 settings.yaml 里的 model 对上
ollama serve            # 默认监听 http://localhost:11434
```

检查：浏览器或终端打开 `http://localhost:11434/v1/models`，
能返回 JSON 列表即表示服务已起来。

### 选项 B：LM Studio（图形界面）

1. 安装 LM Studio：https://lmstudio.ai
2. 在里面搜索并下载模型（如 Qwen3.5 / Qwen3）。
3. 点 Load Model 加载，点 Start Server，默认 `http://localhost:1234/v1`。
4. 把 `settings.yaml` 里 `lm-studio` 的 `model` 改成 LM Studio 显示的
   模型 identifier（不是文件名）。

### 选项 C：llama-server / Strata（Liu 现有路线，已跑通）

> Liu 2026-11-29 已确认的实际服务：`http://192.168.43.4:8000/v1`，
> 模型 `unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0`，`settings.yaml` 里默认就是这个，
> 不用再改。下面命令只是“如果重装/换机器”的参考，不是现在的地址。

```bash
# llama-server 示例（按 llama.cpp / Strata 当前文档核对）：
llama-server -m <模型文件路径> --port 8000
# Strata：按 Strata 界面启动服务，确认监听端口是 8000
```

检查：`http://192.168.43.4:8000/v1/models` 能返回 JSON 即正常。

### 选项 D：vLLM（有显卡的服务器）

```bash
# 按 vLLM 当前文档核对启动命令，示例：
vllm serve <模型名> --port 8000
```

检查：`http://localhost:8000/v1/models` 能返回 JSON 即正常。

## 第二步：放好配置，启动 dsh

```bash
# 1. 复制本目录的模板为 dsh 的正式配置
#    DSH_HOME 是 dsh 的配置目录，按 dsh 当前版本文档核对。
#    下面以 Linux / Mac 为例，Windows 用对应的用户目录路径。
mkdir -p "$DSH_HOME"
cp ~/workspace/lu-zhushou/dsh/settings.yaml "$DSH_HOME/settings.yaml"

# 2. 按第一步的实际情况改 $DSH_HOME/settings.yaml：
#    - defaultProvider 改成你跑通的那个 id（ollama / lm-studio / llama-server / vllm）
#    - 对应 provider 的 baseUrl、model、contextWindow 改成实际值

# 3. 启动 dsh（需要 Node.js，见 BUILD.md 的前置要求）
npx @deepseek-ai/dsh web
# 默认打开 http://127.0.0.1:3080 ，在里面选 provider、开始对话
```

> 注意：`npx @deepseek-ai/dsh web` 的包名与启动参数以 dsh 当前版本文档为准；
> 若新版改了命令，先按官方文档核对再运行。

## 第三步：在 dsh 里验证一次

1. 打开 http://127.0.0.1:3080。
2. 确认当前 provider 是你跑通的本地服务。
3. 问一句：“你好，请用一句话介绍你自己。”
4. 能正常回话 = 接通。回话慢是正常的（本地模型首次加载、CPU 推理都慢）。

之后律助理前端（Tauri / Capacitor 壳）就是连这个 dsh 地址来问答的，
前端本身不直连模型，统一走 dsh。

## 常见报错：连不上本地服务时怎么查

按顺序查，不要跳步：

### 1. 连不上 11434（Ollama）

```bash
# 先看 Ollama 在不在跑：
curl http://localhost:11434/v1/models
# 有返回 = 服务正常，问题在 dsh 配置（baseUrl / model 名）
# 报错 connection refused = Ollama 没启动，先跑 ollama serve
# 报错 model not found / 404 = settings.yaml 的 model 名写错了，
#   用 ollama list 的实际名字改过来
ollama list
ollama ps        # 看当前加载了哪个模型、占了多少显存/内存
```

### 2. 连不上 1234（LM Studio）

- 先看 LM Studio 里 Server 是不是绿灯 Running，模型是不是 Loaded。
- 再看端口：LM Studio 设置里改过端口的话，
  `settings.yaml` 的 `baseUrl` 要跟着改。
- 再看模型名：`model` 要填 LM Studio 的 identifier，
  填文件名会报 model not found。

```bash
curl http://localhost:1234/v1/models
```

### 3. 连不上 192.168.43.4:8000（llama-server / Strata，Liu 实际在用的地址）

- 先确认 Strata / llama-server 真的在跑，地址是 `http://192.168.43.4:8000/v1`、
  模型是 `unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0`（不是旧的 localhost:8080）。
  注意 192.168.43.4 是局域网地址，路由器/热点重启后可能变，变了要按新 IP 改
  `settings.yaml` 里的 baseUrl。
- 再确认模型已加载完成：刚启动时加载大模型要几分钟，
  没加载完也会连不上或超时。

```bash
curl http://192.168.43.4:8000/v1/models
```

### 4. 连不上 8000（vLLM）

- 看 `vllm serve` 的终端日志：有没有报错、有没有显示
  `Uvicorn running on http://0.0.0.0:8000` 之类。
- 模型名要和 `vllm serve` 后面的模型名完全一致。

```bash
curl http://localhost:8000/v1/models
```

### 5. 通用排查（四个端口都适用）

```bash
# （1）服务在不在监听？（Linux / Mac）
lsof -i :11434    # 把 11434 换成 1234 / 8080 / 8000 逐个查
# Windows：netstat -ano | findstr 11434

# （2）dsh 的日志怎么说？
# 看启动 dsh 的那个终端，有没有报错行（connection refused / timeout / 404），
# 按报错行反查上面对应的端口。

# （3）是不是防火墙 / 代理？
# 本机 localhost 一般不受防火墙影响；
# 若开了系统代理，先确认 localhost / 127.0.0.1 已在代理 bypass（不走代理）名单里。

# （4）换个最简单的办法验证模型本身：
curl http://localhost:11434/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model":"qwen3.5","messages":[{"role":"user","content":"你好"}]}'
# 把端口和 model 换成你实际的，能返回回答 = 模型服务本身没问题。
```

### 6. 手机端连不上本地模型

手机上的 `localhost` 指的是手机自己，不是电脑。
见 `android/README.md`：把 baseUrl 里的 `localhost`
改成电脑的局域网地址，例如 `http://192.168.1.x:11434/v1`，
并确认手机和电脑在同一个 Wi-Fi 下。
