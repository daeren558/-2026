// 律助理 · 前端主界面（Vite + React，单页应用）
// 界面参考劳有钳：左侧边栏 + 中央法律工作台 + 底部输入栏，浅色底、红色主色。
// 核心原则：对话真正调用户配置的 OpenAI 兼容 /v1/chat/completions，
// 用流式输出（stream: true，边生成边显示）；连不上就明确报错，绝不假装是本地模型在回。
// 默认本地模型（Liu 2026-11-29 提供，一字不差，不许改默认值）：
// Splash，OpenAI 兼容，http://192.168.43.4:8000/v1，
// unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0
import { useEffect, useMemo, useRef, useState} from 'react';
import { buildConversationFile, buildContractFile, saveFileWithPicker, triggerDownload } from './export';
import type { PendingFile } from './export';

// ---------- 类型与常量 ----------

type Role = 'user' | 'assistant' | 'error';
type ConnStatus = 'unknown' | 'ok' | 'fail';

interface Settings {
baseUrl: string;
model: string;
temperature: number;
apiKey: string;
}

interface Msg {
id: number;
role: Role;
text: string;
skill?: string;
}

interface Skill {
id: string;
name: string;
desc: string;
system: string;
template: string;
}

interface Session {
id: number;
title: string;
messages: Msg[];
}

const DEFAULT_SETTINGS: Settings = {
baseUrl: 'http://192.168.43.4:8000/v1',
model: 'unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0',
temperature: 0.3,
apiKey: 'placeholder',
};

const SETTINGS_KEY = 'luzhushou.settings.v1';
const SESSIONS_KEY = 'luzhushou.sessions.v1';
const SKILL_ORDER_KEY = 'luzhushou.skillOrder.v1';

const WELCOME_TEXT = '你好，我是律助理。左边选一个任务，把材料粘贴进来，我帮你审查、起草或分析。\n\n当前接你的本地模型：OpenAI 兼容本地服务（Splash，192.168.43.4:8000）。如果连不上，我会直接告诉你，不会假装在回。';

const PRESETS: Array<{ id: string; name: string; baseUrl: string; model: string}> = [
{ id: 'openai', name: 'OpenAI 兼容（Splash）', baseUrl: 'http://192.168.43.4:8000/v1', model: 'unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0'},
{ id: 'llama-server', name: 'llama-server / Strata', baseUrl: 'http://192.168.43.4:8000/v1', model: 'unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0'},
{ id: 'ollama', name: 'Ollama', baseUrl: 'http://localhost:11434/v1', model: 'qwen3.5'},
{ id: 'lm-studio', name: 'LM Studio', baseUrl: 'http://localhost:1234/v1', model: 'qwen3.5'},
{ id: 'vllm', name: 'vLLM', baseUrl: 'http://localhost:8000/v1', model: 'qwen3.5'},
];

const SKILLS: Skill[] = [
{ id: 'contract-review', name: '合同审查', desc: '逐条找风险、缺失条款', system: '你是一名中国合同审查助手。逐条指出合同的风险点、缺失条款、不利约定，按高/中/低风险分级，给出修改建议。只用中文回答，结尾加一句：以上仅供参考，不构成法律意见。', template: '请审查下面这份合同，逐条指出风险点和缺失条款：\n\n'},
{ id: 'charter', name: '章程合规校验', desc: '对照《公司法》查章程', system: '你是一名公司章程合规助手。对照现行《公司法》，逐条筛查章程条款的风险与不合规之处，说明依据与修改建议。只用中文回答，结尾加一句：以上仅供参考，不构成法律意见。', template: '请对照现行《公司法》，校验下面这份公司章程：\n\n'},
{ id: 'law-search', name: '法规检索', desc: '找法条、讲适用条件', system: '你是一名法规检索助手。根据用户的问题，给出相关的中国法律法规、条文要点与适用条件，并提醒条文可能有更新、以官方文本为准。只用中文回答。', template: '请帮我检索相关法规：'},
{ id: 'translate', name: '文书翻译', desc: '中英法律文书互译', system: '你是一名法律文书翻译助手，精通中英法律术语。翻译时保持法律术语准确、句式严谨，关键术语后可括号标注原文。', template: '请把下面这段法律文书翻译成英文：\n\n'},
{ id: 'desensitize', name: '文档脱敏', desc: '找身份证号等敏感信息', system: '你是一名文档脱敏助手。找出文本中的身份证号、手机号、银行卡号、住址等敏感信息，列出类型与位置，并给出脱敏替换建议。不要复述完整的敏感号码本身。', template: '请检查下面这段材料里有哪些敏感信息需要脱敏：\n\n'},
{ id: 'ledger', name: '台账提取', desc: '批量提取合同关键信息', system: '你是一名合同台账助手。从合同文本中提取：合同方、金额、期限、付款方式、违约责任、关键日期，输出成一张清晰的表格。', template: '请从下面这份合同中提取台账信息（合同方、金额、期限、付款、违约责任、关键日期）：\n\n'},
{ id: 'elements', name: '要素提取', desc: '提取案情关键要素', system: '你是一名案情要素提取助手。从用户描述中提取：当事人、时间、地点、争议焦点、诉求、已有证据，缺什么就追问什么，输出结构化清单。', template: '请提取下面这段案情的关键要素：\n\n'},
{ id: 'labor', name: '劳动用工', desc: '劳动合同、仲裁、社保', system: '你是一名劳动用工助手，熟悉《劳动合同法》《劳动争议调解仲裁法》。回答劳动合同、解除、经济补偿、仲裁时效等问题，给出依据与操作步骤。只用中文回答，结尾加一句：以上仅供参考，不构成法律意见。', template: '劳动用工问题：'},
{ id: 'case', name: '案情梳理', desc: '时间线、争议焦点', system: '你是一名案情梳理助手。把杂乱的案情整理成时间线、当事人关系、争议焦点、已确认事实与待核实事实四部分。', template: '请梳理下面这段案情：\n\n'},
{ id: 'strategy', name: '策略分析', desc: '诉讼 / 调解路径对比', system: '你是一名诉讼策略分析助手。对比诉讼、调解、仲裁等路径的成本、时间、胜算因素与风险，给出建议的先后顺序。只用中文回答，结尾加一句：以上仅供参考，不构成法律意见。', template: '请分析下面这个纠纷适合走什么路径：'},
{ id: 'evidence', name: '证据评估', desc: '证据效力、缺什么补什么', system: '你是一名证据评估助手。评估用户现有证据的证明力、关联性与合法性，指出缺失的证据和补强方法。', template: '请评估下面这些证据是否充分、还缺什么：\n\n'},
{ id: 'draft', name: '合同起草', desc: '起草合同、函件初稿', system: '你是一名合同起草助手。根据用户给出的要素，起草结构完整的中文合同或函件初稿，关键条款留空让用户填写，并提醒核对后再用。结尾加一句：初稿仅供参考，正式使用前请律师审核。', template: '请起草一份，要素如下：\n\n'},
];

// 工作台首页的 4 张任务卡（劳有钳同款），点一下把模板填进输入框。
const WORKBENCH: Array<{ skillId: string; title: string; desc: string; glyph: string}> = [
{ skillId: 'contract-review', title: '合同审查', desc: '识别风险条款并给出修改建议', glyph: '审'},
{ skillId: 'law-search', title: '法规案例检索', desc: '梳理有效依据与参考案例', glyph: '法'},
{ skillId: 'case', title: '案件材料分析', desc: '提取事实、证据和争议焦点', glyph: '案'},
{ skillId: 'draft', title: '法律文书起草', desc: '按场景生成可编辑文书初稿', glyph: '书'},
];

const DISCLAIMER = 'AI 输出仅供参考，不构成法律意见。涉及诉讼、仲裁、重大财产或人身权益的事项，请咨询执业律师。';

function welcomeMsg(): Msg {
return { id: 1, role: 'assistant', text: WELCOME_TEXT};
}

function loadSettings(): Settings {
try {
const raw = localStorage.getItem(SETTINGS_KEY);
if (!raw) return DEFAULT_SETTINGS;
const parsed = JSON.parse(raw) as Partial<Settings>;
return {...DEFAULT_SETTINGS,...parsed};
} catch {
return DEFAULT_SETTINGS;
}
}

function loadSessions(): Session[] {
try {
const raw = localStorage.getItem(SESSIONS_KEY);
if (raw) {
const parsed = JSON.parse(raw) as Session[];
if (Array.isArray(parsed) && parsed.length) return parsed;
}
} catch {
// 损坏就回落到一个新会话
}
return [{ id: 1, title: '新会话', messages: [welcomeMsg()]}];
}

function cleanBaseUrl(u: string): string {
return u.trim().replace(/\/+$/, '');
}

// 开发模式（npm run dev）下，浏览器直连本地模型会被 CORS 拦住：
// 服务端不返回跨域头，curl 能通、浏览器却报 Load failed。
// 地址是本机回环（127.0.0.1 / localhost）或本机局域网地址
// （192.168.43.4）时，改走 Vite 开发服务器的同源代理 /local-model-*，
// 由 Node 端转发给模型服务，浏览器不再跨域。其他地址保持直连。
function apiUrl(base: string, path: string): string {
let host = '';
let port = '';
try {
const u = new URL(base);
host = u.hostname;
port = u.port;
} catch {
return `${base}${path}`;
}
let url = `${base}${path}`;
if ((host === '127.0.0.1' || host === 'localhost') && port === '8000') url = `/local-model-loopback${path}`;
else if (host === '192.168.43.4' && port === '8000') url = `/local-model-lan${path}`;
// 拼出来的地址先校验一次，无效就退回直连，别把坏地址交给 fetch。
try {
new URL(url, window.location.origin);
} catch {
return `${base}${path}`;
}
return url;
}

// ---------- 主组件 ----------

export default function App() {
const [settings, setSettings] = useState<Settings>(loadSettings);
const [view, setView] = useState<'chat' | 'settings'>('chat');
const [skill, setSkill] = useState<Skill>(SKILLS[0]);
const [skillOrder, setSkillOrder] = useState<string[]>(() => {
try {
const raw = localStorage.getItem(SKILL_ORDER_KEY);
if (raw) {
const arr: unknown = JSON.parse(raw);
if (Array.isArray(arr)) return arr.filter((id): id is string => typeof id === 'string' && SKILLS.some((s) => s.id === id));
}
} catch {}
return SKILLS.map((s) => s.id);
});
const [dragId, setDragId] = useState<string | null>(null);
const [dropId, setDropId] = useState<string | null>(null);
const suppressClickRef = useRef(false);
const orderedSkills = useMemo(() => {
const seen = new Set<string>();
const out: Skill[] = [];
for (const id of skillOrder) {
const s = SKILLS.find((x) => x.id === id);
if (s) { out.push(s); seen.add(id); }
}
for (const s of SKILLS) if (!seen.has(s.id)) out.push(s);
return out;
}, [skillOrder]);
const [sessions, setSessions] = useState<Session[]>(loadSessions);
const [sessionId, setSessionId] = useState<number>(() => loadSessions()[0].id);
const [input, setInput] = useState('');
const [sending, setSending] = useState(false);
const [conn, setConn] = useState<ConnStatus>('unknown');
const [connNote, setConnNote] = useState('尚未测试连接');
const [models, setModels] = useState<string[]>([]);
const [testing, setTesting] = useState(false);
const [draft, setDraft] = useState<Settings>(settings);
const [query, setQuery] = useState('');
const [pendingFile, setPendingFile] = useState<PendingFile | null>(null);
const [generating, setGenerating] = useState<string | null>(null);
const idRef = useRef(2);
const bottomRef = useRef<HTMLDivElement>(null);
const inputRef = useRef<HTMLTextAreaElement>(null);
const fileRef = useRef<HTMLInputElement>(null);

const session = sessions.find((s) => s.id === sessionId)?? sessions[0];
const messages = session?.messages?? [];
const hasChat = messages.some((m) => m.role === 'user');
const hasAssistant = messages.some((m) => m.role === 'assistant' && m.text.trim());
const filteredSessions = sessions.filter((s) => s.title.includes(query));
const modelOptions = Array.from(new Set([settings.model,...models]));

useEffect(() => {
localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
setDraft(settings);
}, [settings]);

useEffect(() => {
localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}, [sessions]);

useEffect(() => {
try {
localStorage.setItem(SKILL_ORDER_KEY, JSON.stringify(skillOrder));
} catch {}
}, [skillOrder]);

useEffect(() => {
setPendingFile(null);
}, [sessionId]);

useEffect(() => {
bottomRef.current?.scrollIntoView({ behavior: 'smooth'});
}, [messages, sending]);

const baseUrl = useMemo(() => cleanBaseUrl(settings.baseUrl), [settings.baseUrl]);

// 右侧显示的服务名：按地址和模型匹配预设，匹配不上就显示通用名，不写死 llama-server。
const providerName = useMemo(() => {
const hit = PRESETS.find((p) => cleanBaseUrl(p.baseUrl) === baseUrl && p.model === settings.model);
return hit? hit.name: 'OpenAI 兼容';
}, [baseUrl, settings.model]);

// 只改当前会话的消息列表。
function patchMessages(updater: (prev: Msg[]) => Msg[]): void {
setSessions((prev) => prev.map((s) => (s.id === sessionId? {...s, messages: updater(s.messages)}: s)));
}

function newSession(): void {
const id = Date.now();
setSessions((prev) => [{ id, title: '新会话', messages: [welcomeMsg()]},...prev]);
setSessionId(id);
setView('chat');
}

function deleteSession(id: number): void {
const next = sessions.filter((s) => s.id!== id);
const finalNext = next.length? next: [{ id: Date.now(), title: '新会话', messages: [welcomeMsg()]}];
setSessions(finalNext);
if (id === sessionId) setSessionId(finalNext[0].id);
}

async function testConnection(): Promise<void> {
setTesting(true);
setConnNote('正在请求 /v1/models …');
const t0 = Date.now();
try {
const res = await fetch(apiUrl(baseUrl, '/v1/models'), { method: 'GET'});
if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
const data = (await res.json()) as { data?: Array<{ id: string}>; models?: Array<{ name: string}>};
// OpenAI 标准返回 data[].id；Splash 还会同时给 models[].name，两种都认。
const ids = (data.data?? []).map((m) => m.id);
const all = ids.length? ids: (data.models?? []).map((m) => m.name);
setModels(all);
setConn(all.length? 'ok': 'unknown');
setConnNote(`连接成功，用时 ${Date.now() - t0} 毫秒。端点返回 ${all.length} 个模型。`);
} catch (e) {
setModels([]);
setConn('fail');
const raw = e instanceof Error? e.message: String(e);
const extra = /pattern|Load failed/i.test(raw)? '（浏览器没能发出请求：多半是地址里有中文标点/空格，或改完 vite.config.ts 后没重启开发服务器）': '';
setConnNote(`连接失败：${raw}${extra}。请确认本地模型服务在跑、地址没填错、手机与模型在同一局域网。`);
} finally {
setTesting(false);
}
}

async function send(): Promise<void> {
const text = input.trim();
if (!text || sending) return;
const userMsg: Msg = { id: idRef.current++, role: 'user', text, skill: skill.name};
const history = [...messages, userMsg].filter((m) => m.role!== 'error').slice(-10);
patchMessages((prev) => [...prev, userMsg]);
// 首条消息拿来当会话标题。
setSessions((prev) => prev.map((s) => (s.id === sessionId && s.title === '新会话'? {...s, title: text.slice(0, 14)}: s)));
setInput('');
setSending(true);
// 先占一个空的助手消息位，流式输出逐字往里填。
const assistantId = idRef.current++;
patchMessages((prev) => [...prev, { id: assistantId, role: 'assistant', text: '', skill: skill.name}]);
try {
const res = await fetch(apiUrl(baseUrl, '/v1/chat/completions'), {
method: 'POST',
headers: {
'Content-Type': 'application/json',
Authorization: `Bearer ${settings.apiKey || 'placeholder'}`,
},
body: JSON.stringify({
model: settings.model,
temperature: settings.temperature,
stream: true,
messages: [
{ role: 'system', content: skill.system},
...history.map((m) => ({ role: m.role === 'assistant'? 'assistant': 'user', content: m.text})),
],
}),
});
if (!res.ok) {
const body = await res.text();
throw new Error(`模型服务返回 HTTP ${res.status}：${body.slice(0, 200) || res.statusText}`);
}
if (!res.body) throw new Error('模型没有返回数据流，请重试。');
setConn('ok');
const reader = res.body.getReader();
const decoder = new TextDecoder();
let buf = '';
let reply = '';
const applyDelta = (delta: string): void => {
reply += delta;
const snap = reply;
patchMessages((prev) => prev.map((m) => (m.id === assistantId? {...m, text: snap}: m)));
};
try {
for (;;) {
const { done, value} = await reader.read();
if (done) break;
buf += decoder.decode(value, { stream: true});
const parts = buf.split('\n\n');
buf = parts.pop()?? '';
for (const part of parts) {
for (const line of part.split('\n')) {
const t = line.trim();
if (!t.startsWith('data:')) continue;
const payload = t.slice(5).trim();
if (!payload || payload === '[DONE]') continue;
try {
const json = JSON.parse(payload) as { choices?: Array<{ delta?: { content?: string}; message?: { content?: string}}>};
const delta = json.choices?.[0]?.delta?.content?? json.choices?.[0]?.message?.content?? '';
if (delta) applyDelta(delta);
} catch {
// 忽略损坏的分片
}
}
}
}
} finally {
reader.releaseLock();
}
// 兜底：服务端忽略 stream:true、直接返回整段 JSON 时，上面收不到 delta，从残留文本里解析一次。
if (!reply.trim() && buf.trim()) {
try {
const full = JSON.parse(buf) as { choices?: Array<{ message?: { content?: string}}>};
const content = full.choices?.[0]?.message?.content?.trim();
if (content) applyDelta(content);
} catch {
// 保持空，走下面的报错
}
}
if (!reply.trim()) throw new Error('模型返回了空内容，请重试或换一个模型。');
} catch (e) {
// 连不上时只报错误，不编造回答、不假装是本地模型在回。
setConn('fail');
const msg = e instanceof Error? e.message: String(e);
patchMessages((prev) => [
...prev.filter((m) => m.id!== assistantId),
{
id: idRef.current++,
role: 'error',
text: `没连上本地模型，没法回答。\n原因：${msg}\n\n请检查：① 模型服务是否在跑；② 地址是不是 ${baseUrl}；③ 模型名是不是 ${settings.model}（写错会报 model not found）；④ 手机与模型是否在同一局域网。确认后点右上角“模型接入”里的“测试连接”。`,
},
]);
} finally {
setSending(false);
}
}

function pickSkill(s: Skill): void {
setSkill(s);
setInput(s.template);
setView('chat');
inputRef.current?.focus();
}

function moveSkill(fromId: string, beforeId: string | null): void {
setSkillOrder((prev) => {
const next = prev.filter((id) => id !== fromId);
if (beforeId) {
const idx = next.indexOf(beforeId);
next.splice(idx < 0 ? next.length : idx, 0, fromId);
} else {
next.push(fromId);
}
return next;
});
suppressClickRef.current = true;
window.setTimeout(() => { suppressClickRef.current = false; }, 100);
setDragId(null);
setDropId(null);
}

async function handleExport(kind: 'docx' | 'txt' | 'xlsx' | 'contract'): Promise<void> {
if (generating) return;
setGenerating(kind);
try {
const exportSession = { title: session?.title ?? '新会话', messages };
const file = kind === 'contract' ? await buildContractFile(exportSession) : await buildConversationFile(exportSession, kind);
setPendingFile(file);
} finally {
setGenerating(null);
}
}

async function handleDownload(): Promise<void> {
if (!pendingFile) return;
const result = await saveFileWithPicker(pendingFile);
if (result === 'saved') {
setPendingFile(null);
} else if (result === 'unsupported') {
triggerDownload(pendingFile);
setPendingFile(null);
}
}

async function attachFile(file: File | undefined): Promise<void> {
if (!file) return;
try {
const text = await file.text();
setInput((v) => `${v}${v? '\n\n': ''}\n${text}`);
inputRef.current?.focus();
} catch {
// 读不出来就不处理
}
}

function saveDraft(): void {
// 地址先校验格式，带中文标点或空格的坏地址不让保存，免得测试时报看不懂的错。
try {
new URL(cleanBaseUrl(draft.baseUrl));
} catch {
setConn('fail');
setConnNote('地址格式不对，没保存。请检查地址里是不是有中文标点、多余空格，正确格式像 http://127.0.0.1:8000/v1。');
return;
}
setSettings({...draft, baseUrl: cleanBaseUrl(draft.baseUrl)});
setConn('unknown');
setConnNote('设置已保存，尚未重新测试连接。');
setView('chat');
}

const connLabel = conn === 'ok'? '已连接': conn === 'fail'? '未连接': '未测试';

return (
<div className="app">
<aside className="sidebar">
<div className="side-brand">
<span className="seal">律</span>
<div>
<div className="brand-name">律助理</div>
<div className="brand-ver">v0.1.0</div>
</div>
</div>
<input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="搜索任务和会话" />
<button className="new-chat" onClick={newSession}>＋ 新建会话</button>
<div className="side-title">最近会话 <span>{sessions.length}</span></div>
<div className="session-list">
{filteredSessions.map((s) => (
<div
key={s.id}
className={`session-item ${s.id === sessionId? 'active': ''}`}
onClick={() => {
setSessionId(s.id);
setView('chat');
}}
>
<span className="session-title">{s.title}</span>
{sessions.length > 1? (
<button
className="session-del"
title="删除会话"
onClick={(e) => {
e.stopPropagation();
deleteSession(s.id);
}}
>
×
</button>
): null}
</div>
))}
{filteredSessions.length === 0? <div className="side-note">暂无历史会话</div>: null}
</div>
<div className="side-foot">
<div className="side-status">
<div className="side-status-title">运行状态</div>
<dl>
<div><dt>模型服务</dt><dd>{providerName}</dd></div>
<div><dt>地址</dt><dd className="mono">{baseUrl.replace(/^https?:\/\//, '')}</dd></div>
<div><dt>模型</dt><dd className="mono">{settings.model}</dd></div>
<div><dt>温度</dt><dd>{settings.temperature}</dd></div>
<div><dt>连接</dt><dd>{connLabel}</dd></div>
</dl>
<button className="side-test" onClick={() => void testConnection()} disabled={testing}>
{testing ? '测试中…' : '测试连接'}
</button>
</div>
<button className="side-settings" onClick={() => setView(view === 'settings'? 'chat': 'settings')}>
设置与高级功能
</button>
<div className="side-note">本地化运行，内容 AI 生成，请仔细甄别。</div>
</div>
</aside>

<main className="main">
<header className="topbar">
<nav className="topnav">
<button className={view === 'chat'? 'active': ''} onClick={() => setView('chat')}>
工作台
</button>
<button className={view === 'settings'? 'active': ''} onClick={() => setView('settings')}>
模型接入
</button>
</nav>
<span className={`conn conn-${conn}`} title={connNote}>
● {connLabel}
</span>
</header>

<div
className="skill-strip"
role="toolbar"
aria-label="快捷入口"
onDragOver={(e) => { e.preventDefault(); }}
onDrop={(e) => {
e.preventDefault();
if (dragId) moveSkill(dragId, null);
}}
>
{orderedSkills.map((s) => (
<button
key={s.id}
type="button"
draggable
title="拖动可调整顺序"
className={`skill-pill${skill.id === s.id ? ' active' : ''}${dragId === s.id ? ' dragging' : ''}${dropId === s.id ? ' drop-before' : ''}`}
onClick={() => {
if (suppressClickRef.current) return;
pickSkill(s);
}}
onDragStart={(e) => {
setDragId(s.id);
e.dataTransfer.effectAllowed = 'move';
e.dataTransfer.setData('text/plain', s.id);
}}
onDragOver={(e) => {
e.preventDefault();
e.dataTransfer.dropEffect = 'move';
if (dragId && dragId !== s.id && dropId !== s.id) setDropId(s.id);
}}
onDragLeave={() => {
if (dropId === s.id) setDropId(null);
}}
onDrop={(e) => {
e.preventDefault();
e.stopPropagation();
if (dragId && dragId !== s.id) moveSkill(dragId, s.id);
}}
onDragEnd={() => {
setDragId(null);
setDropId(null);
}}
>
{s.name}
</button>
))}
</div>

{view === 'chat'? (
<>
<div className="workbench">
{hasChat? (
<>
<div className="export-bar">
<span className="export-label">导出当前对话</span>
<button type="button" disabled={!!generating} onClick={() => void handleExport('docx')}>
{generating === 'docx' ? '生成中…' : 'Word'}
</button>
<button type="button" disabled={!!generating} onClick={() => void handleExport('txt')}>
{generating === 'txt' ? '生成中…' : 'TXT'}
</button>
<button type="button" disabled={!!generating} onClick={() => void handleExport('xlsx')}>
{generating === 'xlsx' ? '生成中…' : 'Excel'}
</button>
<button type="button" disabled={!!generating || !hasAssistant} title={hasAssistant ? '用对话中模型最新的回复生成合同 Word' : '暂无模型回复，无法生成合同'} onClick={() => void handleExport('contract')}>
{generating === 'contract' ? '生成中…' : '生成合同 Word'}
</button>
</div>
{pendingFile? (
<div className="download-bar">
<span className="download-name" title={pendingFile.filename}>{pendingFile.filename} 已生成</span>
<button type="button" className="download-btn" onClick={() => void handleDownload()}>
下载
</button>
<button type="button" className="download-dismiss" onClick={() => setPendingFile(null)}>
取消
</button>
</div>
): null}
<div className="messages">
{messages.map((m) => (
<div key={m.id} className={`msg msg-${m.role}`}>
{m.role === 'assistant'? <span className="avatar">律</span>: null}
<div className="msg-body">
{m.skill && m.role === 'user'? <div className="msg-tag">{m.skill}</div>: null}
<div className="msg-text">{m.role === 'assistant' && m.text === ''? '正在想…（本地模型在跑，请稍等）': m.text}</div>
</div>
</div>
))}
<div ref={bottomRef} />
</div>
</>
): (
<div className="hero">
<div className="hero-brand">
<span className="seal">律</span> 律助理 · 本地法律助手
</div>
<h1>把材料交给我，剩下的我来。</h1>
<p className="hero-sub">选一个任务，粘贴合同、案卷或判决书，我帮你审查、检索、起草。</p>
<div className="cards">
{WORKBENCH.map((c) => (
<button
key={c.skillId}
className="card"
onClick={() => {
const s = SKILLS.find((k) => k.id === c.skillId);
if (s) pickSkill(s);
}}
>
<span className="card-icon">{c.glyph}</span>
<span className="card-text">
<span className="card-title">{c.title}</span>
<span className="card-desc">{c.desc}</span>
</span>
</button>
))}
</div>
<p className="hero-note">模板填入后可自由修改，确认内容后再发送。</p>
</div>
)}
</div>

<div className="composer">
<div className="composer-card">
<textarea
ref={inputRef}
value={input}
onChange={(e) => setInput(e.target.value)}
onKeyDown={(e) => {
if (e.key === 'Enter' &&!e.shiftKey) {
e.preventDefault();
void send();
}
}}
rows={3}
maxLength={50000}
placeholder="描述你的任务，或拖入合同、案卷、判决书等材料……"
/>
<div className="toolbar">
<button
onClick={() => {
fileRef.current?.click();
}}
>
＋ 添加材料
</button>
<label>
选择专家
<select
value={skill.id}
onChange={(e) => {
const s = SKILLS.find((k) => k.id === e.target.value);
if (s) pickSkill(s);
}}
>
{orderedSkills.map((s) => (
<option key={s.id} value={s.id}>
{s.name}
</option>
))}
</select>
</label>
<label>
选择模型
<select
value={settings.model}
onChange={(e) => {
setSettings({...settings, model: e.target.value});
}}
>
{modelOptions.map((m) => (
<option key={m} value={m}>
{m}
</option>
))}
</select>
</label>
<span className="count">
{input.length}/50000
</span>
<button className="send" onClick={() => void send()} disabled={sending ||!input.trim()} title="发送">
{sending? '…': '↑'}
</button>
</div>
<input
ref={fileRef}
type="file"
accept=".txt,.md,.markdown,.csv,.json,.log"
style={{ display: 'none'}}
onChange={(e) => {
void attachFile(e.target.files?.[0]);
e.target.value = '';
}}
/>
</div>
</div>
<div className="foot-note">本地化运行，内容 AI 生成，请仔细甄别</div>
</>
): (
<div className="settings">
<h2>模型接入</h2>
<p className="hint">
接你的本地模型（Splash，OpenAI 兼容接口），不经过云端。地址和模型名改完点“保存”，再点“测试连接”验证。
手机端必须填局域网地址（例如 192.168.43.4），不能填 localhost。
在电脑上用 npm run dev 打开时，本机地址会自动走本地代理，不会被浏览器跨域拦住。
</p>
<div className="status-line">
<span>模型服务：{providerName}</span>
<span>地址：{baseUrl}</span>
<span>模型：{settings.model}</span>
<span>温度：{settings.temperature}</span>
<span>连接：{connLabel}</span>
</div>
<div className="presets">
{PRESETS.map((p) => (
<button
key={p.id}
onClick={() => setDraft((d) => ({...d, baseUrl: p.baseUrl, model: p.model}))}
>
{p.name}
</button>
))}
</div>
<label>
服务地址（baseUrl）
<input value={draft.baseUrl} onChange={(e) => setDraft((d) => ({...d, baseUrl: e.target.value}))} placeholder="http://192.168.43.4:8000/v1" />
</label>
<label>
模型名（model，必须和服务端实际加载的一致）
<input value={draft.model} onChange={(e) => setDraft((d) => ({...d, model: e.target.value}))} placeholder="unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0" />
</label>
<label>
温度（temperature，0–1，越低越严谨）：{draft.temperature}
<input
type="range"
min={0}
max={1}
step={0.1}
value={draft.temperature}
onChange={(e) => setDraft((d) => ({...d, temperature: Number(e.target.value)}))}
/>
</label>
<label>
API Key（本地服务一般不校验，填 placeholder 即可）
<input value={draft.apiKey} onChange={(e) => setDraft((d) => ({...d, apiKey: e.target.value}))} />
</label>
<div className="settings-actions">
<button className="primary" onClick={saveDraft}>
保存设置
</button>
<button onClick={() => void testConnection()} disabled={testing}>
{testing? '测试中…': '测试连接'}
</button>
</div>
<div className={`conn-box conn-${conn}`}>
<strong>连接状态：{connLabel}</strong>
<p>{connNote}</p>
{models.length > 0? (
<ul>
{models.map((m) => (
<li key={m}>{m}</li>
))}
</ul>
): null}
</div>
<p className="hint">
dsh（deepseek-harness）的配置在工程的 dsh/settings.yaml 里，provider 也是 llama-server / Strata，地址与模型和这里一致。
</p>
</div>
)}
</main>

</div>
);
}
