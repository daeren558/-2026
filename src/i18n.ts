// 律助理 · 中英文文案字典（手写，不依赖 i18n 库）
// 约定：zh 里的每一句都和旧版 App.tsx 里的中文一字不差，中文界面保持原样；
// en 是对应的英文翻译。切换语言只换界面文案，已有的会话与消息原文不动。

export type Lang = 'zh' | 'en';

export const LANG_KEY = 'luzhushou.lang.v1';

// 默认语言：浏览器语言以 zh 开头就是中文，否则英文。
export function detectLang(): Lang {
  try {
    const nav = typeof navigator !== 'undefined' ? navigator.language || '' : '';
    return nav.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  } catch {
    return 'zh';
  }
}

export function loadLang(): Lang {
  try {
    const raw = localStorage.getItem(LANG_KEY);
    if (raw === 'zh' || raw === 'en') return raw;
  } catch {
    // 读不到就按浏览器语言
  }
  return detectLang();
}

// 模板里的 {0}、{1} 按顺序替换成参数。
export function fmt(template: string, ...args: string[]): string {
  return template.replace(/\{(\d+)\}/g, (_m, i) => args[Number(i)] ?? '');
}

// ---------- 界面文案 ----------

export interface UIStrings {
  brandName: string;
  searchPlaceholder: string;
  newChat: string;
  recentSessions: string;
  noSessions: string;
  deleteSessionTitle: string;
  runStatus: string;
  statusService: string;
  statusAddress: string;
  statusModel: string;
  statusTemp: string;
  statusConn: string;
  testConnection: string;
  testing: string;
  settingsBtn: string;
  sideNote: string;
  footNote: string;
  workbenchTab: string;
  settingsTab: string;
  connOkLabel: string;
  connFailLabel: string;
  connUnknownLabel: string;
  dragHint: string;
  exportLabel: string;
  exportContract: string;
  generating: string;
  contractTitle: string;
  contractDisabledTitle: string;
  fileReady: string;
  download: string;
  cancel: string;
  thinking: string;
  sendTitle: string;
  composerPlaceholder: string;
  addMaterial: string;
  selectExpert: string;
  selectModel: string;
  heroBrand: string;
  heroH1: string;
  heroSub: string;
  heroNote: string;
  newSession: string;
  welcome: string;
  disclaimer: string;
  settingsTitle: string;
  settingsHint: string;
  statusServiceColon: string;
  statusAddressColon: string;
  statusModelColon: string;
  statusTempColon: string;
  statusConnColon: string;
  fieldBaseUrl: string;
  fieldModel: string;
  fieldTemp: string;
  fieldApiKey: string;
  saveSettings: string;
  connStatusTitle: string;
  dshHint: string;
  connInitial: string;
  connTesting: string;
  connOk: string;
  connFail: string;
  connFailExtra: string;
  saveOk: string;
  saveBadUrl: string;
  sendError: string;
  httpError: string;
  noStream: string;
  emptyReply: string;
  switchTitle: string;
  skillStripLabel: string;
}

export const STRINGS: Record<Lang, UIStrings> = {
  zh: {
    brandName: '律助理',
    searchPlaceholder: '搜索任务和会话',
    newChat: '＋ 新建会话',
    recentSessions: '最近会话',
    noSessions: '暂无历史会话',
    deleteSessionTitle: '删除会话',
    runStatus: '运行状态',
    statusService: '模型服务',
    statusAddress: '地址',
    statusModel: '模型',
    statusTemp: '温度',
    statusConn: '连接',
    testConnection: '测试连接',
    testing: '测试中…',
    settingsBtn: '设置与高级功能',
    sideNote: '本地化运行，内容 AI 生成，请仔细甄别。',
    footNote: '本地化运行，内容 AI 生成，请仔细甄别',
    workbenchTab: '工作台',
    settingsTab: '模型接入',
    connOkLabel: '已连接',
    connFailLabel: '未连接',
    connUnknownLabel: '未测试',
    dragHint: '拖动可调整顺序',
    exportLabel: '导出当前对话',
    exportContract: '生成合同 Word',
    generating: '生成中…',
    contractTitle: '用对话中模型最新的回复生成合同 Word',
    contractDisabledTitle: '暂无模型回复，无法生成合同',
    fileReady: '{0} 已生成',
    download: '下载',
    cancel: '取消',
    thinking: '正在想…（本地模型在跑，请稍等）',
    sendTitle: '发送',
    composerPlaceholder: '描述你的任务，或拖入合同、案卷、判决书等材料……',
    addMaterial: '＋ 添加材料',
    selectExpert: '选择专家',
    selectModel: '选择模型',
    heroBrand: '律助理 · 本地法律助手',
    heroH1: '把材料交给我，剩下的我来。',
    heroSub: '选一个任务，粘贴合同、案卷或判决书，我帮你审查、检索、起草。',
    heroNote: '模板填入后可自由修改，确认内容后再发送。',
    newSession: '新会话',
    welcome:
      '你好，我是律助理。左边选一个任务，把材料粘贴进来，我帮你审查、起草或分析。\n\n当前接你的本地模型：OpenAI 兼容本地服务（Splash，192.168.43.4:8000）。如果连不上，我会直接告诉你，不会假装在回。',
    disclaimer: 'AI 输出仅供参考，不构成法律意见。涉及诉讼、仲裁、重大财产或人身权益的事项，请咨询执业律师。',
    settingsTitle: '模型接入',
    settingsHint:
      '接你的本地模型（Splash，OpenAI 兼容接口），不经过云端。地址和模型名改完点"保存"，再点"测试连接"验证。手机端必须填局域网地址（例如 192.168.43.4），不能填 localhost。在电脑上用 npm run dev 打开时，本机地址会自动走本地代理，不会被浏览器跨域拦住。',
    statusServiceColon: '模型服务：',
    statusAddressColon: '地址：',
    statusModelColon: '模型：',
    statusTempColon: '温度：',
    statusConnColon: '连接：',
    fieldBaseUrl: '服务地址（baseUrl）',
    fieldModel: '模型名（model，必须和服务端实际加载的一致）',
    fieldTemp: '温度（temperature，0–1，越低越严谨）：{0}',
    fieldApiKey: 'API Key（本地服务一般不校验，填 placeholder 即可）',
    saveSettings: '保存设置',
    connStatusTitle: '连接状态：',
    dshHint: 'dsh（deepseek-harness）的配置在工程的 dsh/settings.yaml 里，provider 也是 llama-server / Strata，地址与模型和这里一致。',
    connInitial: '尚未测试连接',
    connTesting: '正在请求 /v1/models …',
    connOk: '连接成功，用时 {0} 毫秒。端点返回 {1} 个模型。',
    connFail: '连接失败：{0}{1}。请确认本地模型服务在跑、地址没填错、手机与模型在同一局域网。',
    connFailExtra: '（浏览器没能发出请求：多半是地址里有中文标点/空格，或改完 vite.config.ts 后没重启开发服务器）',
    saveOk: '设置已保存，尚未重新测试连接。',
    saveBadUrl: '地址格式不对，没保存。请检查地址里是不是有中文标点、多余空格，正确格式像 http://127.0.0.1:8000/v1。',
    sendError:
      '没连上本地模型，没法回答。\n原因：{0}\n\n请检查：① 模型服务是否在跑；② 地址是不是 {1}；③ 模型名是不是 {2}（写错会报 model not found）；④ 手机与模型是否在同一局域网。确认后点右上角"模型接入"里的"测试连接"。',
    httpError: '模型服务返回 HTTP {0}：{1}',
    noStream: '模型没有返回数据流，请重试。',
    emptyReply: '模型返回了空内容，请重试或换一个模型。',
    switchTitle: '切换语言：英文',
    skillStripLabel: '快捷入口',
  },
  en: {
    brandName: 'Lu Assistant',
    searchPlaceholder: 'Search tasks and sessions',
    newChat: '＋ New Session',
    recentSessions: 'Recent Sessions',
    noSessions: 'No sessions yet',
    deleteSessionTitle: 'Delete session',
    runStatus: 'Run Status',
    statusService: 'Model service',
    statusAddress: 'Address',
    statusModel: 'Model',
    statusTemp: 'Temperature',
    statusConn: 'Connection',
    testConnection: 'Test Connection',
    testing: 'Testing…',
    settingsBtn: 'Settings & Advanced',
    sideNote: 'Runs locally. Content is AI-generated — please verify carefully.',
    footNote: 'Runs locally. Content is AI-generated — please verify carefully',
    workbenchTab: 'Workbench',
    settingsTab: 'Model Access',
    connOkLabel: 'Connected',
    connFailLabel: 'Not connected',
    connUnknownLabel: 'Not tested',
    dragHint: 'Drag to reorder',
    exportLabel: 'Export this conversation',
    exportContract: 'Generate Contract Word',
    generating: 'Generating…',
    contractTitle: "Generate a contract Word file from the model's latest reply in this conversation",
    contractDisabledTitle: 'No model reply yet — cannot generate a contract',
    fileReady: '{0} is ready',
    download: 'Download',
    cancel: 'Cancel',
    thinking: 'Thinking… (the local model is running, please wait)',
    sendTitle: 'Send',
    composerPlaceholder: 'Describe your task, or drop in a contract, case file, judgment…',
    addMaterial: '＋ Add material',
    selectExpert: 'Expert',
    selectModel: 'Model',
    heroBrand: 'Lu Assistant · Local Legal Assistant',
    heroH1: "Hand me the materials — I'll take it from here.",
    heroSub: 'Pick a task, paste a contract, case file, or judgment, and I\'ll review, search, or draft it for you.',
    heroNote: 'You can edit the template freely after it is filled in — confirm the content before sending.',
    newSession: 'New Session',
    welcome:
      "Hello, I'm Lu Assistant. Pick a task on the left, paste your materials, and I'll review, draft, or analyze them for you.\n\nConnected to your local model: OpenAI-compatible local service (Splash, 192.168.43.4:8000). If it can't be reached, I'll tell you directly — I won't pretend to answer.",
    disclaimer: 'AI output is for reference only and does not constitute legal advice. For litigation, arbitration, or matters involving significant property or personal rights, please consult a licensed lawyer.',
    settingsTitle: 'Model Access',
    settingsHint:
      'Connects to your local model (Splash, OpenAI-compatible API) — nothing goes through the cloud. After changing the address or model name, click "Save", then "Test Connection" to verify. On mobile, use a LAN address (e.g. 192.168.43.4), not localhost. When opened with npm run dev on a computer, local addresses go through the built-in dev proxy, so the browser won\'t block them for CORS.',
    statusServiceColon: 'Model service: ',
    statusAddressColon: 'Address: ',
    statusModelColon: 'Model: ',
    statusTempColon: 'Temperature: ',
    statusConnColon: 'Connection: ',
    fieldBaseUrl: 'Service URL (baseUrl)',
    fieldModel: 'Model name (must match the model actually loaded on the server)',
    fieldTemp: 'Temperature (0–1, lower is more precise): {0}',
    fieldApiKey: 'API Key (local services usually don\'t check it — "placeholder" is fine)',
    saveSettings: 'Save Settings',
    connStatusTitle: 'Connection status: ',
    dshHint: 'The dsh (deepseek-harness) config lives in dsh/settings.yaml in the project; its provider is also llama-server / Strata, with the same address and model as here.',
    connInitial: 'Connection not tested yet',
    connTesting: 'Requesting /v1/models…',
    connOk: 'Connected in {0} ms. The endpoint returned {1} model(s).',
    connFail: 'Connection failed: {0}{1}. Please make sure the local model service is running, the address is correct, and the phone and the model are on the same LAN.',
    connFailExtra:
      " (the browser couldn't even send the request: most likely the address contains Chinese punctuation/spaces, or the dev server wasn't restarted after editing vite.config.ts)",
    saveOk: 'Settings saved. Connection not re-tested yet.',
    saveBadUrl: 'Invalid URL format — not saved. Check for Chinese punctuation or extra spaces in the address. A correct address looks like http://127.0.0.1:8000/v1.',
    sendError:
      "Couldn't reach the local model, so I can't answer.\nReason: {0}\n\nPlease check: (1) the model service is running; (2) the address is {1}; (3) the model name is {2} (a typo gives a \"model not found\" error); (4) the phone and the model are on the same LAN. Then click \"Test Connection\" under \"Model Access\" in the top right.",
    httpError: 'Model service returned HTTP {0}: {1}',
    noStream: 'The model returned no data stream. Please try again.',
    emptyReply: 'The model returned empty content. Please try again or switch models.',
    switchTitle: 'Switch language: Chinese',
    skillStripLabel: 'Quick actions',
  },
};

// “新会话”标题不分语言都认（切换语言后，旧会话的中文标题仍算新会话）。
export function isNewSessionTitle(title: string): boolean {
  return title === STRINGS.zh.newSession || title === STRINGS.en.newSession;
}

// ---------- 12 个法律专家（中英双语） ----------

export interface Skill {
  id: string;
  name: string;
  desc: string;
  system: string;
  template: string;
}

interface SkillDef {
  id: string;
  name: Record<Lang, string>;
  desc: Record<Lang, string>;
  system: Record<Lang, string>;
  template: Record<Lang, string>;
}

const SKILL_DEFS: SkillDef[] = [
  {
    id: 'contract-review',
    name: { zh: '合同审查', en: 'Contract Review' },
    desc: { zh: '逐条找风险、缺失条款', en: 'Find risks and missing clauses, clause by clause' },
    system: {
      zh: '你是一名中国合同审查助手。逐条指出合同的风险点、缺失条款、不利约定，按高/中/低风险分级，给出修改建议。只用中文回答，结尾加一句：以上仅供参考，不构成法律意见。',
      en: 'You are a Chinese contract review assistant. Go through the contract clause by clause, point out risk points, missing clauses, and unfavorable terms, rank them as high / medium / low risk, and give suggestions for revision. Answer in English, and end with this line: For reference only — this does not constitute legal advice.',
    },
    template: { zh: '请审查下面这份合同，逐条指出风险点和缺失条款：\n\n', en: 'Please review the contract below, and point out the risk points and missing clauses clause by clause:\n\n' },
  },
  {
    id: 'charter',
    name: { zh: '章程合规校验', en: 'Articles Compliance Check' },
    desc: { zh: '对照《公司法》查章程', en: 'Check articles against the Company Law' },
    system: {
      zh: '你是一名公司章程合规助手。对照现行《公司法》，逐条筛查章程条款的风险与不合规之处，说明依据与修改建议。只用中文回答，结尾加一句：以上仅供参考，不构成法律意见。',
      en: 'You are a corporate articles compliance assistant. Check the articles clause by clause against the current Company Law of China, flag risks and non-compliant provisions, and explain the basis and suggested revisions. Answer in English, and end with this line: For reference only — this does not constitute legal advice.',
    },
    template: { zh: '请对照现行《公司法》，校验下面这份公司章程：\n\n', en: 'Please check the articles of association below against the current Company Law:\n\n' },
  },
  {
    id: 'law-search',
    name: { zh: '法规检索', en: 'Law Search' },
    desc: { zh: '找法条、讲适用条件', en: 'Find statutes and explain when they apply' },
    system: {
      zh: '你是一名法规检索助手。根据用户的问题，给出相关的中国法律法规、条文要点与适用条件，并提醒条文可能有更新、以官方文本为准。只用中文回答。',
      en: "You are a law search assistant. For the user's question, give the relevant Chinese laws and regulations, the key points of the provisions, and the conditions under which they apply, and remind the user that provisions may have been updated — always check the official text. Answer in English.",
    },
    template: { zh: '请帮我检索相关法规：', en: 'Please search for the relevant laws and regulations: ' },
  },
  {
    id: 'translate',
    name: { zh: '文书翻译', en: 'Document Translation' },
    desc: { zh: '中英法律文书互译', en: 'Translate legal documents between Chinese and English' },
    system: {
      zh: '你是一名法律文书翻译助手，精通中英法律术语。翻译时保持法律术语准确、句式严谨，关键术语后可括号标注原文。',
      en: 'You are a legal document translation assistant, fluent in Chinese and English legal terminology. Keep legal terms accurate and sentences rigorous when translating, and you may add the original term in parentheses after key terms.',
    },
    template: { zh: '请把下面这段法律文书翻译成英文：\n\n', en: 'Please translate the following legal document into English:\n\n' },
  },
  {
    id: 'desensitize',
    name: { zh: '文档脱敏', en: 'Document Redaction' },
    desc: { zh: '找身份证号等敏感信息', en: 'Find ID numbers and other sensitive info' },
    system: {
      zh: '你是一名文档脱敏助手。找出文本中的身份证号、手机号、银行卡号、住址等敏感信息，列出类型与位置，并给出脱敏替换建议。不要复述完整的敏感号码本身。',
      en: 'You are a document redaction assistant. Find sensitive information in the text — ID card numbers, phone numbers, bank card numbers, home addresses, and the like — list each type and where it appears, and suggest redacted replacements. Do not repeat any full sensitive number itself.',
    },
    template: { zh: '请检查下面这段材料里有哪些敏感信息需要脱敏：\n\n', en: 'Please check what sensitive information in the material below needs to be redacted:\n\n' },
  },
  {
    id: 'ledger',
    name: { zh: '台账提取', en: 'Ledger Extraction' },
    desc: { zh: '批量提取合同关键信息', en: 'Extract key contract info in bulk' },
    system: {
      zh: '你是一名合同台账助手。从合同文本中提取：合同方、金额、期限、付款方式、违约责任、关键日期，输出成一张清晰的表格。',
      en: 'You are a contract ledger assistant. Extract from the contract text: the parties, amount, term, payment method, liability for breach, and key dates, and present them as a clear table.',
    },
    template: { zh: '请从下面这份合同中提取台账信息（合同方、金额、期限、付款、违约责任、关键日期）：\n\n', en: 'Please extract the ledger information from the contract below (parties, amount, term, payment, liability for breach, key dates):\n\n' },
  },
  {
    id: 'elements',
    name: { zh: '要素提取', en: 'Key Facts Extraction' },
    desc: { zh: '提取案情关键要素', en: 'Extract the key facts of a case' },
    system: {
      zh: '你是一名案情要素提取助手。从用户描述中提取：当事人、时间、地点、争议焦点、诉求、已有证据，缺什么就追问什么，输出结构化清单。',
      en: "You are a case facts extraction assistant. From the user's description, extract: the parties, time, place, disputed issues, claims, and existing evidence. Ask follow-up questions for anything missing, and output a structured list.",
    },
    template: { zh: '请提取下面这段案情的关键要素：\n\n', en: 'Please extract the key facts from the case below:\n\n' },
  },
  {
    id: 'labor',
    name: { zh: '劳动用工', en: 'Labor & Employment' },
    desc: { zh: '劳动合同、仲裁、社保', en: 'Contracts, arbitration, social insurance' },
    system: {
      zh: '你是一名劳动用工助手，熟悉《劳动合同法》《劳动争议调解仲裁法》。回答劳动合同、解除、经济补偿、仲裁时效等问题，给出依据与操作步骤。只用中文回答，结尾加一句：以上仅供参考，不构成法律意见。',
      en: "You are a labor and employment assistant, familiar with China's Labor Contract Law and the Labor Dispute Mediation and Arbitration Law. Answer questions about employment contracts, termination, severance pay, and arbitration time limits, giving the legal basis and the steps to take. Answer in English, and end with this line: For reference only — this does not constitute legal advice.",
    },
    template: { zh: '劳动用工问题：', en: 'Labor and employment question: ' },
  },
  {
    id: 'case',
    name: { zh: '案情梳理', en: 'Case Briefing' },
    desc: { zh: '时间线、争议焦点', en: 'Timeline and disputed issues' },
    system: {
      zh: '你是一名案情梳理助手。把杂乱的案情整理成时间线、当事人关系、争议焦点、已确认事实与待核实事实四部分。',
      en: 'You are a case briefing assistant. Organize a messy case into four parts: a timeline, the relationships between the parties, the disputed issues, and the confirmed facts versus facts still to verify.',
    },
    template: { zh: '请梳理下面这段案情：\n\n', en: 'Please brief the case below:\n\n' },
  },
  {
    id: 'strategy',
    name: { zh: '策略分析', en: 'Strategy Analysis' },
    desc: { zh: '诉讼 / 调解路径对比', en: 'Compare litigation vs. mediation paths' },
    system: {
      zh: '你是一名诉讼策略分析助手。对比诉讼、调解、仲裁等路径的成本、时间、胜算因素与风险，给出建议的先后顺序。只用中文回答，结尾加一句：以上仅供参考，不构成法律意见。',
      en: 'You are a litigation strategy assistant. Compare the costs, timelines, chances of success, and risks of litigation, mediation, arbitration, and other paths, and recommend an order of preference. Answer in English, and end with this line: For reference only — this does not constitute legal advice.',
    },
    template: { zh: '请分析下面这个纠纷适合走什么路径：', en: 'Please analyze which path fits this dispute:' },
  },
  {
    id: 'evidence',
    name: { zh: '证据评估', en: 'Evidence Review' },
    desc: { zh: '证据效力、缺什么补什么', en: 'Weight of evidence and what is missing' },
    system: {
      zh: '你是一名证据评估助手。评估用户现有证据的证明力、关联性与合法性，指出缺失的证据和补强方法。',
      en: "You are an evidence review assistant. Assess the probative value, relevance, and legality of the user's existing evidence, point out what is missing, and suggest how to strengthen it.",
    },
    template: { zh: '请评估下面这些证据是否充分、还缺什么：\n\n', en: 'Please assess whether the evidence below is sufficient, and what is still missing:\n\n' },
  },
  {
    id: 'draft',
    name: { zh: '合同起草', en: 'Contract Drafting' },
    desc: { zh: '起草合同、函件初稿', en: 'Draft contracts and letters' },
    system: {
      zh: '你是一名合同起草助手。根据用户给出的要素，起草结构完整的中文合同或函件初稿，关键条款留空让用户填写，并提醒核对后再用。结尾加一句：初稿仅供参考，正式使用前请律师审核。',
      en: 'You are a contract drafting assistant. Based on the elements the user provides, draft a well-structured first draft of a contract or letter in English, leaving key clauses blank for the user to fill in, and remind them to check it before use. End with this line: This is a first draft for reference only — please have a lawyer review it before formal use.',
    },
    template: { zh: '请起草一份，要素如下：\n\n', en: 'Please draft one. The key elements are as follows:\n\n' },
  },
];

export function getSkills(lang: Lang): Skill[] {
  return SKILL_DEFS.map((d) => ({
    id: d.id,
    name: d.name[lang],
    desc: d.desc[lang],
    system: d.system[lang],
    template: d.template[lang],
  }));
}

// ---------- 工作台首页 4 张任务卡 ----------

export interface WorkbenchCard {
  skillId: string;
  title: string;
  desc: string;
  glyph: string;
}

interface WorkbenchDef {
  skillId: string;
  title: Record<Lang, string>;
  desc: Record<Lang, string>;
  glyph: string;
}

const WORKBENCH_DEFS: WorkbenchDef[] = [
  { skillId: 'contract-review', title: { zh: '合同审查', en: 'Contract Review' }, desc: { zh: '识别风险条款并给出修改建议', en: 'Spot risky clauses and suggest fixes' }, glyph: '审' },
  { skillId: 'law-search', title: { zh: '法规案例检索', en: 'Laws & Cases' }, desc: { zh: '梳理有效依据与参考案例', en: 'Find the rules and reference cases that apply' }, glyph: '法' },
  { skillId: 'case', title: { zh: '案件材料分析', en: 'Case Analysis' }, desc: { zh: '提取事实、证据和争议焦点', en: 'Extract facts, evidence, and disputed points' }, glyph: '案' },
  { skillId: 'draft', title: { zh: '法律文书起草', en: 'Legal Drafting' }, desc: { zh: '按场景生成可编辑文书初稿', en: 'Draft editable documents for your scenario' }, glyph: '书' },
];

export function getWorkbench(lang: Lang): WorkbenchCard[] {
  return WORKBENCH_DEFS.map((d) => ({
    skillId: d.skillId,
    title: d.title[lang],
    desc: d.desc[lang],
    glyph: d.glyph,
  }));
}
