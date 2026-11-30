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
import { LANG_KEY, STRINGS, fmt, getSkills, getWorkbench, isNewSessionTitle, loadLang } from './i18n';
import type { Lang, Skill } from './i18n';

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

const PRESETS: Array<{ id: string; name: string; baseUrl: string; model: string}> = [
{ id: 'openai', name: 'OpenAI 兼容（Splash）', baseUrl: 'http://192.168.43.4:8000/v1', model: 'unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0'},
{ id: 'llama-server', name: 'llama-server / Strata', baseUrl: 'http://192.168.43.4:8000/v1', model: 'unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0'},
{ id: 'ollama', name: 'Ollama', baseUrl: 'http://localhost:11434/v1', model: 'qwen3.5'},
{ id: 'lm-studio', name: 'LM Studio', baseUrl: 'http://localhost:1234/v1', model: 'qwen3.5'},
{ id: 'vllm', name: 'vLLM', baseUrl: 'http://localhost:8000/v1', model: 'qwen3.5'},
];

function welcomeMsg(lang: Lang): Msg {
return { id: 1, role: 'assistant', text: STRINGS[lang].welcome};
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

function loadSessions(lang: Lang): Session[] {
try {
const raw = localStorage.getItem(SESSIONS_KEY);
if (raw) {
const parsed = JSON.parse(raw) as Session[];
if (Array.isArray(parsed) && parsed.length) return parsed;
}
} catch {
// 损坏就回落到一个新会话
}
return [{ id: 1, title: STRINGS[lang].newSession, messages: [welcomeMsg(lang)]}];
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
const [lang, setLang] = useState<Lang>(loadLang);
const t = STRINGS[lang];
const SKILLS = useMemo(() => getSkills(lang), [lang]);
const WORKBENCH = useMemo(() => getWorkbench(lang), [lang]);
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
}, [skillOrder, SKILLS]);
const [sessions, setSessions] = useState<Session[]>(() => loadSessions(lang));
const [sessionId, setSessionId] = useState<number>(() => loadSessions(lang)[0].id);
const [input, setInput] = useState('');
const [sending, setSending] = useState(false);
const [conn, setConn] = useState<ConnStatus>('unknown');
const [connNote, setConnNote] = useState(() => STRINGS[lang].connInitial);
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
try {
localStorage.setItem(LANG_KEY, lang);
} catch {
// 记不住语言就下次再按浏览器语言
}
}, [lang]);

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
setSessions((prev) => [{ id, title: t.newSession, messages: [welcomeMsg(lang)]},...prev]);
setSessionId(id);
setView('chat');
}

function deleteSession(id: number): void {
const next = sessions.filter((s) => s.id!== id);
const finalNext = next.length? next: [{ id: Date.now(), title: t.newSession, messages: [welcomeMsg(lang)]}];
setSessions(finalNext);
if (id === sessionId) setSessionId(finalNext[0].id);
}

async function testConnection(): Promise<void> {
setTesting(true);
setConnNote(t.connTesting);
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
setConnNote(fmt(t.connOk, String(Date.now() - t0), String(all.length)));
} catch (e) {
setModels([]);
setConn('fail');
const raw = e instanceof Error? e.message: String(e);
const extra = /pattern|Load failed/i.test(raw)? t.connFailExtra: '';
setConnNote(fmt(t.connFail, raw, extra));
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
setSessions((prev) => prev.map((s) => (s.id === sessionId && isNewSessionTitle(s.title)? {...s, title: text.slice(0, 14)}: s)));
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
throw new Error(fmt(t.httpError, String(res.status), body.slice(0, 200) || res.statusText));
}
if (!res.body) throw new Error(t.noStream);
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
if (!reply.trim()) throw new Error(t.emptyReply);
} catch (e) {
// 连不上时只报错误，不编造回答、不假装是本地模型在回。
setConn('fail');
const msg = e instanceof Error? e.message: String(e);
patchMessages((prev) => [
...prev.filter((m) => m.id!== assistantId),
{
id: idRef.current++,
role: 'error',
text: fmt(t.sendError, msg, baseUrl, settings.model),
},
]);
} finally {
setSending(false);
}
}

function toggleLang(): void {
const next: Lang = lang === 'zh' ? 'en' : 'zh';
setLang(next);
// 选中的专家跟着换语言（同 id），输入框里已有的文字不动。
const same = getSkills(next).find((s) => s.id === skill.id);
if (same) setSkill(same);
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
const exportSession = { title: session?.title ?? t.newSession, messages };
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
setConnNote(t.saveBadUrl);
return;
}
setSettings({...draft, baseUrl: cleanBaseUrl(draft.baseUrl)});
setConn('unknown');
setConnNote(t.saveOk);
setView('chat');
}

const connLabel = conn === 'ok'? t.connOkLabel: conn === 'fail'? t.connFailLabel: t.connUnknownLabel;

return (
<div className="app">
<aside className="sidebar">
<div className="side-brand">
<span className="seal">律</span>
<div>
<div className="brand-name">{t.brandName}</div>
<div className="brand-ver">v0.1.0</div>
</div>
</div>
<input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPlaceholder} />
<button className="new-chat" onClick={newSession}>{t.newChat}</button>
<div className="side-title">{t.recentSessions} <span>{sessions.length}</span></div>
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
title={t.deleteSessionTitle}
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
{filteredSessions.length === 0? <div className="side-note">{t.noSessions}</div>: null}
</div>
<div className="side-foot">
<div className="side-status">
<div className="side-status-title">{t.runStatus}</div>
<dl>
<div><dt>{t.statusService}</dt><dd>{providerName}</dd></div>
<div><dt>{t.statusAddress}</dt><dd className="mono">{baseUrl.replace(/^https?:\/\//, '')}</dd></div>
<div><dt>{t.statusModel}</dt><dd className="mono">{settings.model}</dd></div>
<div><dt>{t.statusTemp}</dt><dd>{settings.temperature}</dd></div>
<div><dt>{t.statusConn}</dt><dd>{connLabel}</dd></div>
</dl>
<button className="side-test" onClick={() => void testConnection()} disabled={testing}>
{testing ? t.testing : t.testConnection}
</button>
</div>
<button className="side-settings" onClick={() => setView(view === 'settings'? 'chat': 'settings')}>
{t.settingsBtn}
</button>
<div className="side-note">{t.sideNote}</div>
</div>
</aside>

<main className="main">
<header className="topbar">
<nav className="topnav">
<button className={view === 'chat'? 'active': ''} onClick={() => setView('chat')}>
{t.workbenchTab}
</button>
<button className={view === 'settings'? 'active': ''} onClick={() => setView('settings')}>
{t.settingsTab}
</button>
</nav>
<span className={`conn conn-${conn}`} title={connNote}>
● {connLabel}
</span>
<button className="lang-toggle" type="button" title={t.switchTitle} onClick={toggleLang}>
{lang === 'zh' ? 'EN' : '中文'}
</button>
</header>

<div
className="skill-strip"
role="toolbar"
aria-label={t.skillStripLabel}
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
title={t.dragHint}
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
<span className="export-label">{t.exportLabel}</span>
<button type="button" disabled={!!generating} onClick={() => void handleExport('docx')}>
{generating === 'docx' ? t.generating : 'Word'}
</button>
<button type="button" disabled={!!generating} onClick={() => void handleExport('txt')}>
{generating === 'txt' ? t.generating : 'TXT'}
</button>
<button type="button" disabled={!!generating} onClick={() => void handleExport('xlsx')}>
{generating === 'xlsx' ? t.generating : 'Excel'}
</button>
<button type="button" disabled={!!generating || !hasAssistant} title={hasAssistant ? t.contractTitle : t.contractDisabledTitle} onClick={() => void handleExport('contract')}>
{generating === 'contract' ? t.generating : t.exportContract}
</button>
</div>
{pendingFile? (
<div className="download-bar">
<span className="download-name" title={pendingFile.filename}>{fmt(t.fileReady, pendingFile.filename)}</span>
<button type="button" className="download-btn" onClick={() => void handleDownload()}>
{t.download}
</button>
<button type="button" className="download-dismiss" onClick={() => setPendingFile(null)}>
{t.cancel}
</button>
</div>
): null}
<div className="messages">
{messages.map((m) => (
<div key={m.id} className={`msg msg-${m.role}`}>
{m.role === 'assistant'? <span className="avatar">律</span>: null}
<div className="msg-body">
{m.skill && m.role === 'user'? <div className="msg-tag">{m.skill}</div>: null}
<div className="msg-text">{m.role === 'assistant' && m.text === ''? t.thinking: m.text}</div>
</div>
</div>
))}
<div ref={bottomRef} />
</div>
</>
): (
<div className="hero">
<div className="hero-brand">
<span className="seal">律</span> {t.heroBrand}
</div>
<h1>{t.heroH1}</h1>
<p className="hero-sub">{t.heroSub}</p>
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
<p className="hero-note">{t.heroNote}</p>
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
placeholder={t.composerPlaceholder}
/>
<div className="toolbar">
<button
onClick={() => {
fileRef.current?.click();
}}
>
{t.addMaterial}
</button>
<label>
{t.selectExpert}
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
{t.selectModel}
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
<button className="send" onClick={() => void send()} disabled={sending ||!input.trim()} title={t.sendTitle}>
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
<div className="foot-note">{t.footNote}</div>
</>
): (
<div className="settings">
<h2>{t.settingsTitle}</h2>
<p className="hint">
{t.settingsHint}
</p>
<div className="status-line">
<span>{t.statusServiceColon}{providerName}</span>
<span>{t.statusAddressColon}{baseUrl}</span>
<span>{t.statusModelColon}{settings.model}</span>
<span>{t.statusTempColon}{settings.temperature}</span>
<span>{t.statusConnColon}{connLabel}</span>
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
{t.fieldBaseUrl}
<input value={draft.baseUrl} onChange={(e) => setDraft((d) => ({...d, baseUrl: e.target.value}))} placeholder="http://192.168.43.4:8000/v1" />
</label>
<label>
{t.fieldModel}
<input value={draft.model} onChange={(e) => setDraft((d) => ({...d, model: e.target.value}))} placeholder="unsloth/Qwen3.6-35B-A3B-GGUF:Q8_0" />
</label>
<label>
{fmt(t.fieldTemp, String(draft.temperature))}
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
{t.fieldApiKey}
<input value={draft.apiKey} onChange={(e) => setDraft((d) => ({...d, apiKey: e.target.value}))} />
</label>
<div className="settings-actions">
<button className="primary" onClick={saveDraft}>
{t.saveSettings}
</button>
<button onClick={() => void testConnection()} disabled={testing}>
{testing? t.testing: t.testConnection}
</button>
</div>
<div className={`conn-box conn-${conn}`}>
<strong>{t.connStatusTitle}{connLabel}</strong>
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
{t.dshHint}
</p>
</div>
)}
</main>

</div>
);
}
