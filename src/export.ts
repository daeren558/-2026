import { Document, Packer, Paragraph, TextRun, HeadingLevel} from 'docx';
import * as XLSX from 'xlsx';

export interface ExportMsg {
role: string;
text: string;
skill?: string;
}

export interface ExportSession {
title: string;
messages: ExportMsg[];
}

export interface PendingFile {
blob: Blob;
filename: string;
}

function safeName(s: string): string {
const cleaned = s.replace(/[\\/:*?"<>|]/g, '').trim();
return cleaned || '未命名';
}

function paragraphsFromText(text: string): Paragraph[] {
return text.split('\n').map((line) => line? new Paragraph({ children: [new TextRun(line)]}): new Paragraph({}));
}

function roleLabel(m: ExportMsg): string {
return m.role === 'user'? `用户${m.skill? `（${m.skill}）`: ''}`: '律助理';
}

export async function buildConversationFile(session: ExportSession, kind: 'docx' | 'txt' | 'xlsx'): Promise<PendingFile> {
const title = safeName(session.title);
if (kind === 'txt') {
const lines: string[] = [session.title, '', '律助理 · 对话记录', ''];
for (const m of session.messages) {
lines.push(``, m.text, '');
}
lines.push('本文件由律助理导出，仅供参考，不构成法律意见。');
return { blob: new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8'}), filename: `律助理-对话记录-${title}.txt`};
}
if (kind === 'xlsx') {
const rows = session.messages.map((m, i) => ({ 序号: i + 1, 角色: roleLabel(m), 专家: m.skill?? '', 内容: m.text}));
const ws = XLSX.utils.json_to_sheet(rows);
ws['!cols'] = [{ wch: 6}, { wch: 12}, { wch: 14}, { wch: 100}];
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, '对话记录');
const arr = XLSX.write(wb, { bookType: 'xlsx', type: 'array'}) as ArrayBuffer;
return { blob: new Blob([arr], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), filename: `律助理-对话记录-${title}.xlsx`};
}
const children: Paragraph[] = [new Paragraph({ text: session.title, heading: HeadingLevel.TITLE})];
for (const m of session.messages) {
children.push(new Paragraph({ text: roleLabel(m), heading: HeadingLevel.HEADING_2}));
children.push(...paragraphsFromText(m.text));
}
children.push(new Paragraph({ text: '本文件由律助理导出，仅供参考，不构成法律意见。'}));
const doc = new Document({ sections: [{ children}]});
const blob = await Packer.toBlob(doc);
return { blob, filename: `律助理-对话记录-${title}.docx`};
}

export async function buildContractFile(session: ExportSession): Promise<PendingFile> {
const title = safeName(session.title);
const lastAssistant = [...session.messages].reverse().find((m) => m.role === 'assistant' && m.text.trim());
const body = lastAssistant? lastAssistant.text: '';
const children: Paragraph[] = [
new Paragraph({ text: title, heading: HeadingLevel.TITLE}),
...paragraphsFromText(body),
new Paragraph({ text: '—— 本文件由律助理根据对话内容生成，仅供参考，不构成法律意见。'}),
];
const doc = new Document({ sections: [{ children}]});
const blob = await Packer.toBlob(doc);
return { blob, filename: `合同-${title}.docx`};
}

interface SavePickerWindow {
showSaveFilePicker?: (options: {
suggestedName?: string;
types?: Array<{ description: string; accept: Record<string, string[]>}>;
}) => Promise<{
createWritable: () => Promise<{
write: (data: Blob) => Promise<void>;
close: () => Promise<void>;
}>;
}>;
}

export async function saveFileWithPicker(file: PendingFile): Promise<'saved' | 'cancelled' | 'unsupported'> {
const picker = (window as unknown as SavePickerWindow).showSaveFilePicker;
if (!picker) return 'unsupported';
const ext = file.filename.split('.').pop()?.toLowerCase()?? '';
const types: Array<{ description: string; accept: Record<string, string[]>}> = [];
if (ext === 'docx') types.push({ description: 'Word 文档', accept: { 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']}});
else if (ext === 'xlsx') types.push({ description: 'Excel 表格', accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx']}});
else if (ext === 'txt') types.push({ description: '文本文件', accept: { 'text/plain': ['.txt']}});
try {
const handle = await picker({ suggestedName: file.filename, types: types.length? types: undefined});
const writable = await handle.createWritable();
await writable.write(file.blob);
await writable.close();
return 'saved';
} catch (err) {
if ((err as Error)?.name === 'AbortError') return 'cancelled';
return 'unsupported';
}
}

export function triggerDownload(file: PendingFile): void {
const url = URL.createObjectURL(file.blob);
const a = document.createElement('a');
a.href = url;
a.download = file.filename;
document.body.appendChild(a);
a.click();
a.remove();
window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
