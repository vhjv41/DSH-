/**
 * lib/model-providers.js —— v2.43 自定义模型 / 网关配置
 *
 * 主人的原话：「将对话的模型改成自定义配置，我可以是任何的模型，
 *              就是其他的网关云端模型也行」。
 *
 * 之前的问题：
 *   ① 模型配置只有 currentModel 一个字段，且必须是本地 .gguf 文件路径
 *   ② 指向的 ~/.dsh/llm-models/xxx.gguf 根本不存在 → 聊天必挂
 *   ③ 换云端/中转站只能手改 JSON，没有 UI，也没法测连通
 *
 * 这一层的设计：
 *   - providers: 一组「供应商」，每个是 OpenAI 兼容接口的一条配置
 *   - 支持三种 kind：
 *       local   本地 llama.cpp / Ollama（会自动拉起进程）
 *       api     任意 OpenAI 兼容云端（OpenAI / DeepSeek / 优云智算 / 中转站…）
 *       custom  完全自定义（自己填 URL / headers / 模型名）
 *   - active 指向当前用哪一个
 *   - 兼容旧字段：currentModel / lora 仍然可读，自动迁移成一条 local provider
 *
 * 为什么用 OpenAI 兼容格式而不是各家的原生 SDK：
 *   所有主流网关（含中转站、Ollama、llama.cpp、vLLM、LM Studio）都实现了
 *   /v1/chat/completions。只认这一种，就能接住「任何模型」。
 */

/** 内置供应商模板（UI 一键填） */
export const PROVIDER_TEMPLATES = [
  {
    id: 'local-llama',
    label: '本地 llama.cpp',
    kind: 'local',
    baseUrl: 'http://127.0.0.1:9931/v1',
    modelHint: 'models/xxx.gguf',
    needsKey: false,
    note: '本地跑，不需要 key。会自动按模型路径拉起 llama.exe。',
  },
  {
    id: 'ollama',
    label: 'Ollama',
    kind: 'local',
    baseUrl: 'http://127.0.0.1:11434/v1',
    modelHint: 'qwen2.5:7b',
    needsKey: false,
    note: '本地 Ollama。模型名填 ollama list 里看到的那个。',
  },
  {
    id: 'lmstudio',
    label: 'LM Studio',
    kind: 'local',
    baseUrl: 'http://127.0.0.1:1234/v1',
    modelHint: 'local-model',
    needsKey: false,
    note: 'LM Studio 开 Local Server 后的默认地址。',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    kind: 'api',
    baseUrl: 'https://api.openai.com/v1',
    modelHint: 'gpt-4o-mini',
    needsKey: true,
    note: '官方 key。',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    kind: 'api',
    baseUrl: 'https://api.deepseek.com/v1',
    modelHint: 'deepseek-chat',
    needsKey: true,
    note: 'DeepSeek 官方。',
  },
  {
    id: 'custom-gateway',
    label: '自定义网关 / 中转站',
    kind: 'custom',
    baseUrl: 'https://your-gateway.example.com/v1',
    modelHint: '任意模型名',
    needsKey: true,
    note: '任何 OpenAI 兼容接口。中转站、OneAPI、NewAPI 都填这里。',
  },
];

/** 默认供应商（首次使用时的安全值：本地 Ollama，不会因为没 key 直接报错） */
export const DEFAULT_PROVIDER = {
  id: 'default',
  label: '默认（本地 llama.cpp）',
  kind: 'local',
  baseUrl: 'http://127.0.0.1:9931/v1',
  model: '',
  apiKey: '',
  headers: {},
  /* 本地进程拉起用 */
  modelPath: '',
  temperature: 0.85,
  maxTokens: 0,
  extraBody: {},
  enabled: true,
};

/**
 * 规范化一个供应商配置。缺字段补默认，非法值丢掉。
 *
 * @param {object} raw
 * @param {object} fallback 用于补缺的基准
 * @returns {object}
 */
export function normalizeProvider(raw, fallback = DEFAULT_PROVIDER) {
  const base = { ...DEFAULT_PROVIDER, ...(fallback || {}) };
  const src = raw && typeof raw === 'object' ? raw : {};
  const str = (v, d) => (typeof v === 'string' ? v.trim() : d);
  const num = (v, d, lo, hi) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return d;
    return Math.max(lo, Math.min(hi, n));
  };

  const kindRaw = str(src.kind, base.kind);
  const kind = ['local', 'api', 'custom'].includes(kindRaw) ? kindRaw : base.kind;

  /* headers 只保留字符串键值，避免把函数/对象塞进去 */
  const headersIn = src.headers && typeof src.headers === 'object' && !Array.isArray(src.headers)
    ? src.headers : {};
  const headers = {};
  for (const [k, v] of Object.entries(headersIn)) {
    if (typeof k === 'string' && k && typeof v === 'string') headers[k] = v;
  }

  return {
    id: str(src.id, base.id) || 'default',
    label: str(src.label, base.label) || '未命名',
    kind,
    baseUrl: str(src.baseUrl, base.baseUrl) || base.baseUrl,
    model: str(src.model, base.model || ''),
    apiKey: str(src.apiKey, base.apiKey || ''),
    headers,
    modelPath: str(src.modelPath, base.modelPath || ''),
    temperature: num(src.temperature, base.temperature, 0, 2),
    maxTokens: Math.floor(num(src.maxTokens, base.maxTokens || 0, 0, 32768)),
    extraBody: src.extraBody && typeof src.extraBody === 'object' && !Array.isArray(src.extraBody)
      ? { ...src.extraBody } : { ...(base.extraBody || {}) },
    enabled: src.enabled === undefined ? base.enabled !== false : Boolean(src.enabled),
  };
}

/**
 * 把 baseUrl 补成完整的 chat/completions 地址。
 * 用户可能填 "https://api.x.com" / ".../v1" / ".../v1/chat/completions" 三种。
 */
export function completionsUrl(baseUrl) {
  let u = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!u) return '';
  if (/\/chat\/completions$/.test(u)) return u;
  if (/\/v1$/.test(u)) return `${u}/chat/completions`;
  return `${u}/v1/chat/completions`;
}

/**
 * 构造请求头。apiKey 有就用 Bearer，自定义 headers 叠加在上。
 * 注意：custom headers 里显式给了 Authorization 就以它为准（中转站常要自定义）。
 */
export function buildHeaders(provider) {
  const p = normalizeProvider(provider);
  const h = { 'Content-Type': 'application/json' };
  if (p.apiKey) h.Authorization = `Bearer ${p.apiKey}`;
  for (const [k, v] of Object.entries(p.headers || {})) {
    if (k && v) h[k] = v;
  }
  return h;
}

/**
 * 构造请求体。OpenAI 兼容格式，多余的字段透传。
 */
export function buildRequestBody(provider, messages, overrides = {}) {
  const p = normalizeProvider(provider);
  const body = {
    model: p.model || 'local-model',
    messages: Array.isArray(messages) ? messages : [],
    stream: overrides.stream === true,
  };
  const temp = Number.isFinite(Number(overrides.temperature))
    ? Number(overrides.temperature) : p.temperature;
  body.temperature = Math.max(0, Math.min(2, temp));
  const mt = Number(overrides.maxTokens);
  if (Number.isFinite(mt) && mt > 0) body.max_tokens = Math.floor(mt);
  else if (p.maxTokens > 0) body.max_tokens = p.maxTokens;
  for (const [k, v] of Object.entries(p.extraBody || {})) {
    if (k && !(k in body)) body[k] = v;
  }
  return body;
}

/**
 * 从响应里取文本。兼容 OpenAI / 一些网关的变体。
 */
export function extractReply(json) {
  try {
    const ch = json && json.choices;
    if (!Array.isArray(ch) || !ch.length) return '';
    const first = ch[0] || {};
    const msg = first.message || {};
    let text = typeof msg.content === 'string' ? msg.content : '';
    /* 有些网关把 content 做成数组（多模态格式） */
    if (!text && Array.isArray(msg.content)) {
      text = msg.content.map((x) => (x && typeof x.text === 'string' ? x.text : '')).join('');
    }
    if (!text && typeof first.text === 'string') text = first.text;
    return String(text || '').trim();
  } catch {
    return '';
  }
}

/**
 * 从 models.json 的原始内容解析出「供应商列表 + 当前选中」。
 * 兼容旧结构：只有 currentModel / lora 时，迁移成一条 local provider。
 *
 * @param {object} raw models.json 内容
 * @returns {{ providers: object[], activeId: string, migrated: boolean }}
 */
export function parseProviders(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const list = Array.isArray(src.providers) ? src.providers : [];
  const providers = list
    .map((p) => normalizeProvider(p))
    .filter((p, i, arr) => arr.findIndex((x) => x.id === p.id) === i);   // 去重 id

  let activeId = typeof src.activeId === 'string' ? src.activeId : '';
  let migrated = false;

  /* 旧结构迁移：有 currentModel 但没有任何 provider */
  if (!providers.length && typeof src.currentModel === 'string' && src.currentModel.trim()) {
    const cm = src.currentModel.trim();
    providers.push(normalizeProvider({
      id: 'legacy-local',
      label: '本地模型（旧配置迁移）',
      kind: 'local',
      baseUrl: 'http://127.0.0.1:9931/v1',
      model: cm,
      modelPath: cm,
    }));
    activeId = 'legacy-local';
    migrated = true;
  }

  if (!providers.length) {
    providers.push({ ...DEFAULT_PROVIDER });
    activeId = 'default';
    migrated = true;
  }
  if (!activeId || !providers.some((p) => p.id === activeId)) {
    activeId = providers[0].id;
    migrated = true;
  }
  return { providers, activeId, migrated };
}

/** 取当前生效的供应商 */
export function activeProvider(config) {
  const { providers, activeId } = parseProviders(config);
  return providers.find((p) => p.id === activeId) || providers[0] || { ...DEFAULT_PROVIDER };
}

/**
 * 判断这个供应商是不是「本地进程」（需要确保服务起着）。
 * 只有 local 且 host 是回环地址才算——api/custom 永远不拉本地进程。
 */
export function isLocalProvider(provider) {
  const p = normalizeProvider(provider);
  if (p.kind !== 'local') return false;
  try {
    const u = new URL(completionsUrl(p.baseUrl));
    return /^(127\.0\.0\.1|localhost|::1|0\.0\.0\.0)$/.test(u.hostname);
  } catch {
    return false;
  }
}

/**
 * 从供应商配置生成一份「诊断摘要」，给前端显示当前到底在用什么。
 */
export function describeProvider(provider) {
  const p = normalizeProvider(provider);
  let host = '';
  try { host = new URL(completionsUrl(p.baseUrl)).host; } catch { host = p.baseUrl; }
  return {
    id: p.id,
    label: p.label,
    kind: p.kind,
    host,
    model: p.model || '(未填)',
    hasKey: !!p.apiKey,
    isLocal: isLocalProvider(p),
    enabled: p.enabled,
  };
}
