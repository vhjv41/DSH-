/**
 * lib/memory.js —— v2.51 记忆层
 *
 * 主人的问题：「现在 readChat() 存最近 60 条消息，但对话不会沉淀成任何东西。
 * 你说过『今天很累』，三天后她不记得。这是『像真人』和『像机器人』的分水岭。」
 *
 * 设计取舍（重要，先说清楚为什么这么做）：
 *
 *   本来想抽「事实三元组」（主体-关系-客体）。但实际看下来，这个做法在
 *   中文口语对话里准确率很差：「今天有点累」→ 主体是谁？累是状态还是事件？
 *   强行三元组会抽出大量垃圾，反而比不记更糟。
 *
 *   所以改成**按「什么时候需要想起来」来组织**，也就是：
 *   不问「这句话在讲什么」，而问「这句话以后什么时候该被想起」。
 *   一句话能被想起的场景是有限的：
 *
 *     person   关于他的人（名字、工作、作息、身体）
 *     feeling  他的状态（累、烦、开心、压力大）
 *     dislike  他讨厌的东西（不喜欢被叫某个称呼、讨厌某种做法）
 *     like     他喜欢的东西
 *     promise  他说要做但还没做的事
 *     event    发生过的事（今天加班、出差、吵架）
 *
 *   每条记忆带：
 *     key       分类
 *     text      原话摘录
 *     at        时间
 *     weight    重要度（1~3）
 *     hits      被引用次数（越引用越淡，避免复读）
 *
 *   纯规则 + 关键词，零模型依赖。
 */

/* ==========================================================================
 * 一、抽取规则
 * ========================================================================== */

/**
 * 每条规则：
 *   kind     类别
 *   pattern  正则（在用户消息里匹配）
 *   weight   重要度
 *   text     内部标签（去重用，不直接进句子）
 *   say      可以直接嵌进句子的短语（这才是她真正说的话里用的）
 *   sayAt    可选：用原话摘录代替（用于「被叫X」这类需要具体词的）
 *
 * 为什么把 text 和 say 分开：
 *   实测发现，直接把内部标签塞进句子会变成
 *     「你还最近很累吗」「你不喜欢被叫某个称呼」
 *   前者语病，后者含糊。标签是给程序去重的，说的话必须是能读的中文。
 */
const EXTRACTORS = [
  /* ---- 身体与状态 ---- */
  { kind: 'feeling', pattern: /(今天|最近|这几天)(很|有点|特别|超)?(累|困|疲|乏)/, weight: 2, text: '最近很累', say: '最近很累' },
  { kind: 'feeling', pattern: /(压力)(很|有点|特别)?大/, weight: 2, text: '压力很大', say: '最近压力很大' },
  { kind: 'feeling', pattern: /(心情)(不太好|很差|不好|低落)/, weight: 2, text: '心情不太好', say: '心情不太好' },
  { kind: 'feeling', pattern: /(睡不好|失眠|睡不着)/, weight: 2, text: '睡不好', say: '最近睡不好' },
  { kind: 'feeling', pattern: /(加班)/, weight: 2, text: '在加班', say: '在加班' },
  { kind: 'feeling', pattern: /(生病|感冒|发烧|不舒服)/, weight: 3, text: '身体不舒服', say: '身体不舒服' },

  /* ---- 明确的好恶（这个最重要，会直接影响她怎么说话） ---- */
  { kind: 'dislike', pattern: /(?:不喜欢|讨厌|烦)(?:被叫|别人叫我|叫我)([^\s，。！？]{1,8})/, weight: 3, text: '不喜欢被叫某个称呼', say: null, sayAt: 1 },
  /* like 的 pattern 用否定预查，否则「不喜欢被叫X」会同时命中 like。实测踩过的坑。 */
  { kind: 'like', pattern: /(?<!不)喜欢(?:被叫|别人叫我|叫我)([^\s，。！？]{1,8})/, weight: 3, text: '喜欢被叫某个称呼', say: null, sayAt: 1 },
  /* 下面两条「泛化的讨厌/喜欢」要放在最后，且加负向条件：
   * 已经匹配到「被叫X」的不要再重复抽一条（会产生「被叫被叫小名」）。 */
  { kind: 'dislike', pattern: /(?:不喜欢|讨厌|受不了)(?!被叫|别人叫我|叫我)([^\s，。！？]{2,12})/, weight: 2, text: '有讨厌的东西', say: null, sayAt: 1 },
  { kind: 'like', pattern: /(?:我喜欢|最爱|我超喜欢)(?!被叫|别人叫我|叫我)([^\s，。！？]{2,12})/, weight: 2, text: '有喜欢的东西', say: null, sayAt: 1 },

  /* ---- 作息与习惯 ---- */
  { kind: 'person', pattern: /(?:我|俺)(?:每天|通常|一般)([^\s，。！？]{2,10})(?:起床|睡|上班|下班|吃饭)/, weight: 1, text: '有固定作息', say: '有固定的作息' },
  { kind: 'person', pattern: /(?:我)(?:在|是做)([^\s，。！？]{2,10})(?:工作|上班|读书|上学)/, weight: 2, text: '有工作或学业', say: null, sayAt: 1 },
  { kind: 'person', pattern: /(?:周|星期)([一二三四五六日天])(?:比较|特别|会)(?:忙|闲)/, weight: 2, text: '某天特别忙或闲', say: null, sayAt: 0 },

  /* ---- 承诺与未完成 ---- */
  { kind: 'promise', pattern: /(?:明天|下次|回头|改天)(?:我)?(?:会|要|再)([^\s，。！？]{2,14})/, weight: 2, text: '说过要做的事', say: null, sayAt: 1 },
  { kind: 'promise', pattern: /(?:我答应|说好了|说好)([^\s，。！？]{2,14})/, weight: 2, text: '有过约定', say: null, sayAt: 1 },

  /* ---- 事件 ---- */
  { kind: 'event', pattern: /(出差)/, weight: 2, text: '要出差', say: '要去出差' },
  { kind: 'event', pattern: /(吵架|冷战|闹别扭)/, weight: 3, text: '有过冲突', say: '吵过一架' },
  { kind: 'event', pattern: /(生日)/, weight: 3, text: '提过生日', say: '提过生日' },
];

/**
 * 从一条用户消息里抽取记忆。
 * @returns {Array<{kind,text,weight,excerpt,say}>}
 */
export function extractFrom(text) {
  const s = String(text || '').trim();
  if (!s || s.length < 2 || s.length > 300) return [];
  const out = [];
  const seen = new Set();
  for (const r of EXTRACTORS) {
    const m = s.match(r.pattern);
    if (!m) continue;
    /* 同一 kind + text 只保留一条 */
    const dedupe = `${r.kind}|${r.text}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);

    /* 取具体的词：sayAt 指定用第几个捕获组 */
    let say = r.say;
    if (r.sayAt !== undefined && r.sayAt !== null) {
      const g = m[r.sayAt];
      if (g) say = g;
    }
    /* 清理：去掉句首的虚词，让短语能直接嵌进句子
     * 「过陪你去看海」→「陪你去看海」
     * 「被叫小名」→ 保留（模板里已经写了「被叫」）
     * 「去出差」→ 保留 */
    say = String(say || '').replace(/^(过|了|着|的)/, '').trim();

    out.push({
      kind: r.kind,
      text: r.text,
      weight: r.weight,
      say: say || '',
      excerpt: s.length > 40 ? `${s.slice(0, 40)}…` : s,
    });
  }
  return out;
}

/* ==========================================================================
 * 二、存储
 * ========================================================================== */

const MAX_MEMORIES = 60;
const MAX_PER_KIND = 20;

/**
 * 把抽取结果并入 state.memory。
 * 相同 kind + text 视为同一条，只更新时间和权重（不重复堆积）。
 *
 * @returns {Array} 本次新增（不含已存在的）
 */
export function rememberAll(state, items, ts) {
  if (!state || !Array.isArray(items) || !items.length) return [];
  const at = Number.isFinite(ts) ? ts : Date.now();
  if (!Array.isArray(state.memories)) state.memories = [];

  const added = [];
  for (const it of items) {
    const found = state.memories.find((m) => m && m.kind === it.kind && m.text === it.text);
    if (found) {
      /* 已经记过：刷新时间与权重，不新增 */
      found.at = at;
      found.weight = Math.max(Number(found.weight) || 1, it.weight || 1);
      found.excerpt = it.excerpt || found.excerpt;
      found.say = it.say || found.say;
      continue;
    }
    const rec = {
      kind: it.kind,
      text: it.text,
      say: it.say || '',
      excerpt: it.excerpt || '',
      weight: Math.max(1, Math.min(3, Number(it.weight) || 1)),
      at,
      hits: 0,
    };
    state.memories.push(rec);
    added.push(rec);
  }

  /* 按类别限量 + 总量限量：先按权重，再按时间 */
  const byKind = new Map();
  for (const m of state.memories) {
    if (!m || typeof m.kind !== 'string') continue;
    if (!byKind.has(m.kind)) byKind.set(m.kind, []);
    byKind.get(m.kind).push(m);
  }
  const kept = [];
  for (const list of byKind.values()) {
    list.sort((a, b) => (Number(b.weight) || 1) - (Number(a.weight) || 1)
      || (Number(b.at) || 0) - (Number(a.at) || 0));
    kept.push(...list.slice(0, MAX_PER_KIND));
  }
  kept.sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
  state.memories = kept.slice(0, MAX_MEMORIES);

  return added;
}

/* ==========================================================================
 * 三、回忆：她该在什么时候提起什么
 * ========================================================================== */

/**
 * 根据当前触发源，挑一条「该被想起来」的记忆。
 *
 * 这是整个模块最关键的函数：记忆不是展示品，是「她说话时可以用到的材料」。
 *
 * 规则：
 *   - 高权重的、没被引用过的、比较新的，优先
 *   - 同一类在一个时间段内不重复引用（hits 高的靠后）
 *   - 触发源决定「想起哪一类」：
 *       page-open   → feeling / event（她关心你今天怎么样）
 *       train-mark  → promise（你答应过的事）
 *       return-long → event（你不在的时候发生了什么）
 */
const TRIGGER_PREFERS = {
  'page-open': ['feeling', 'event', 'person'],
  'train-mark': ['promise', 'like', 'person'],
  'train-streak': ['promise', 'event'],
  'return-long': ['event', 'feeling'],
  'train-skip': ['promise', 'event'],
};

export function recallFor(state, trigger, ts) {
  if (!state || !Array.isArray(state.memories) || !state.memories.length) return null;
  const at = Number.isFinite(ts) ? ts : Date.now();
  const prefers = TRIGGER_PREFERS[trigger] || ['feeling', 'event'];

  const scored = state.memories
    .filter((m) => m && typeof m.text === 'string')
    .map((m) => {
      const prefIdx = prefers.indexOf(m.kind);
      const kindScore = prefIdx >= 0 ? (prefers.length - prefIdx) * 3 : 0;
      const weightScore = (Number(m.weight) || 1) * 2;
      const hitsPenalty = (Number(m.hits) || 0) * 1.5;
      /* 时间：越久越该被想起（她记得久一点更像真人），但太久会怪 */
      const ageDays = Math.max(0, (at - (Number(m.at) || 0)) / 86400000);
      const ageScore = ageDays >= 1 && ageDays <= 30 ? 1.5 : 0;
      return { m, score: kindScore + weightScore - hitsPenalty + ageScore };
    })
    .sort((a, b) => b.score - a.score);

  if (!scored.length) return null;
  const top = scored[0];
  if (top.score <= 0) return null;

  /* 引用计数 +1，让她别一直复读同一条 */
  top.m.hits = (Number(top.m.hits) || 0) + 1;
  top.m.lastUsedAt = at;
  return {
    kind: top.m.kind,
    text: top.m.text,
    say: top.m.say || '',
    excerpt: top.m.excerpt || '',
  };
}

/**
 * 把一条记忆变成她一句话里的引子。
 *
 * 关键：用 `say`（能读的短语），不用 `text`（内部标签）。
 * 没有 say 的条目直接不生成句子——宁可不说，也不要说出
 * 「你还最近很累吗」这种病句。
 */
const RECALL_PHRASES = {
  feeling: [
    (s) => `你上次说${s}，现在好点了吗。`,
    (s) => `你${s}，我记得。`,
  ],
  event: [
    (s) => `上次说的${s}，后来怎么样。`,
    (s) => `你提过${s}。`,
  ],
  person: [
    (s) => `你是${s}的人，我知道。`,
    (s) => `我记得你${s}。`,
  ],
  /* promise 的短语有两种来源：
   *   ① 捕获组拿到的是「动作」（陪你去看海 / 去出差）
   *   ② 也可能是自己答应的第一人称内容
   * 用「你说过要X」而不是「你答应过X」，避免「你答应过陪你」这种人称错乱。 */
  promise: [
    (s) => `你说过要${s}的。`,
    (s) => `你之前说过要${s}，还算数吗。`,
  ],
  like: [
    (s) => `你喜欢被叫${s}，我没忘。`,
  ],
  dislike: [
    (s) => `你不喜欢被叫${s}，我记着呢。`,
  ],
};

export function phraseOf(memory, seed) {
  if (!memory) return '';
  const say = String(memory.say || '').trim();
  if (!say) return '';
  const list = RECALL_PHRASES[memory.kind];
  if (!list || !list.length) return '';
  const pick = list[Math.abs(Math.floor(Number(seed) || 0)) % list.length];
  return pick(say);
}

/* ==========================================================================
 * 四、统计与清洗
 * ========================================================================== */

export function memoryStats(state) {
  const list = Array.isArray(state && state.memories) ? state.memories : [];
  const byKind = {};
  for (const m of list) {
    if (!m || typeof m.kind !== 'string') continue;
    byKind[m.kind] = (byKind[m.kind] || 0) + 1;
  }
  return { total: list.length, byKind };
}

export function sanitizeMemories(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((m) => m && typeof m === 'object'
      && typeof m.kind === 'string' && typeof m.text === 'string' && m.text.length <= 60)
    .map((m) => ({
      kind: m.kind.slice(0, 20),
      text: m.text.slice(0, 60),
      excerpt: typeof m.excerpt === 'string' ? m.excerpt.slice(0, 60) : '',
      weight: Math.max(1, Math.min(3, Number(m.weight) || 1)),
      at: Math.max(0, Number(m.at) || 0),
      hits: Math.max(0, Math.min(999, Number(m.hits) || 0)),
      lastUsedAt: Math.max(0, Number(m.lastUsedAt) || 0),
    }))
    .slice(-MAX_MEMORIES);
}
