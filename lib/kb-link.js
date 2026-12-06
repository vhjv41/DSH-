/**
 * lib/kb-link.js —— v2.20 知识贯通层
 *
 * 主人要求：「将这里所有的知识运用到其他功能里，使其融会贯通，相互交融，交叉互补。
 *          每个功能都是相互影响的」
 *
 * 之前的问题：知识库是一个孤立页面，读了只加个计数，对别的功能零影响。
 *
 * 这一层做的事：
 *   1. 把知识按「场景」重新索引（不是按分类，而是按「什么时候用得上」）
 *   2. 给游戏结算提供「相关知识推荐」
 *   3. 给任务系统提供「知识驱动的任务」
 *   4. 给她的主动事件提供「知识背景」
 *   5. 给聊天提示提供「当前情境下的知识片段」
 *   6. 读知识会影响她的状态（不是只加计数）
 *
 * 核心设计：SCENE 映射。每条知识都属于若干「场景」，
 * 而游戏的玩法、任务的类型、事件的主题，都能映射到场景。
 */

import { KB_ITEMS, KB_CATS } from './kb-index-data.js';

/* ==========================================================================
 * 一、场景定义
 *
 * 场景不是分类。分类是「这条知识讲什么」，场景是「什么时候需要它」。
 * 一条知识可以属于多个场景。
 * ========================================================================== */

/**
 * 场景 → 触发条件
 *   cats: 该场景包含哪些分类
 *   keywords: 标题/摘要里命中这些词也算
 *   games: 哪些游戏结束后推荐
 *   quests: 哪些任务类型相关
 *   moods: 心情状态相关
 */
export const SCENES = {
  /* 开始之前 */
  warmup: {
    label: '热身',
    desc: '还没开始，先把气氛做起来',
    cats: ['foreplay', 'communication', 'psychology'],
    keywords: ['前戏', '沟通', '气氛', '节奏', '热身', '唤起'],
    icon: '🔥',
  },
  /* 关于身体 */
  body: {
    label: '身体',
    desc: '想知道身体到底怎么运作',
    cats: ['anatomy'],
    keywords: ['解剖', '生理', '构造', '神经', '血管', '激素'],
    icon: '🫀',
  },
  /* 深度技巧 */
  technique: {
    label: '技巧',
    desc: '想要更具体的方法',
    cats: ['positions', 'foreplay'],
    keywords: ['角度', '深度', '节奏', '体位', '技巧', '手法'],
    icon: '🎯',
  },
  /* 高潮 */
  peak: {
    label: '高潮',
    desc: '关于顶点的一切',
    cats: ['orgasm'],
    keywords: ['高潮', '顶点', '临界', '多重', '不应期'],
    icon: '💫',
  },
  /* 关系与心理 */
  bond: {
    label: '关系',
    desc: '比技巧更重要的东西',
    cats: ['psychology', 'communication', 'aftercare'],
    keywords: ['亲密', '信任', '依恋', '创伤', '羞耻', '安全感', '事后'],
    icon: '💞',
  },
  /* 边界与支配 */
  power: {
    label: '权力',
    desc: '支配、臣服、边界',
    cats: ['bdsm', 'pose-kink'],
    keywords: ['支配', '臣服', '束缚', '边界', '同意', '安全词', '权力'],
    icon: '⛓',
  },
  /* 安全 */
  safety: {
    label: '安全',
    desc: '不出事才有一切',
    cats: ['safety'],
    keywords: ['避孕', '感染', '检测', '润滑', '疼痛', '就医', '风险'],
    icon: '🛡',
  },
  /* 打假 */
  truth: {
    label: '辨伪',
    desc: '哪些说法是假的',
    cats: ['myths'],
    keywords: ['误区', '谣言', '真相', '谬误', '话术', '不成立'],
    icon: '❌',
  },
  /* 文献与历史 */
  lore: {
    label: '典故',
    desc: '这些说法从哪来',
    cats: ['cn-classic', 'world-classic', 'modern-science', 'society'],
    keywords: ['文献', '历史', '典籍', '研究', '古代', '社会'],
    icon: '📜',
  },
};

/* ==========================================================================
 * 二、给每条知识打场景标签（运行时算，不落盘）
 * ========================================================================== */

const SCENE_OF_CAT = {};
for (const [key, sc] of Object.entries(SCENES)) {
  for (const cat of sc.cats) {
    if (!SCENE_OF_CAT[cat]) SCENE_OF_CAT[cat] = [];
    SCENE_OF_CAT[cat].push(key);
  }
}

/** 命中关键词的场景 */
function scenesByKeyword(text) {
  const hits = [];
  for (const [key, sc] of Object.entries(SCENES)) {
    for (const kw of (sc.keywords || [])) {
      if (text.indexOf(kw) >= 0) { hits.push(key); break; }
    }
  }
  return hits;
}

/** 一条知识的全部场景 */
export function scenesOf(item) {
  if (!item) return [];
  const byCat = SCENE_OF_CAT[item.c] || [];
  const byKw = scenesByKeyword(`${item.t} ${item.s}`);
  return Array.from(new Set([...byCat, ...byKw]));
}

/* 预计算一次，别每次都算 */
const ITEM_SCENES = new Map();
for (const it of KB_ITEMS) ITEM_SCENES.set(it.i, scenesOf(it));

/* 场景 → 条目 id 列表 */
const SCENE_INDEX = {};
for (const [id, scenes] of ITEM_SCENES) {
  for (const s of scenes) {
    if (!SCENE_INDEX[s]) SCENE_INDEX[s] = [];
    SCENE_INDEX[s].push(id);
  }
}

const ITEM_BY_ID = new Map();
for (const it of KB_ITEMS) ITEM_BY_ID.set(it.i, it);

/* ==========================================================================
 * 三、核心 API
 * ========================================================================== */

/** 取一条知识（含场景） */
export function getItem(id) {
  const it = ITEM_BY_ID.get(id);
  if (!it) return null;
  return { ...it, scenes: ITEM_SCENES.get(id) || [] };
}

/** 取某个场景下的全部条目 */
export function itemsOfScene(scene) {
  const ids = SCENE_INDEX[scene] || [];
  return ids.map((id) => getItem(id)).filter(Boolean);
}

/** 随机取 n 条某场景的知识（带种子可选，保证可复现） */
export function pickScene(scene, n = 1, seed = 0) {
  const list = itemsOfScene(scene);
  if (!list.length) return [];
  let st = (Number(seed) || 1) >>> 0;
  const rng = () => {
    st ^= st << 13; st >>>= 0;
    st ^= st >> 17;
    st ^= st << 5; st >>>= 0;
    return st / 4294967296;
  };
  const pool = list.slice();
  const out = [];
  for (let i = 0; i < n && pool.length; i += 1) {
    const idx = Math.floor(rng() * pool.length);
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}

/**
 * 按关键词搜索（标题 + 摘要）。
 * 支持多词，全部命中才算。
 */
export function search(keywords, limit = 20) {
  const kws = String(keywords || '').trim().split(/\s+/).filter(Boolean);
  if (!kws.length) return [];
  const out = [];
  for (const it of KB_ITEMS) {
    const hay = `${it.t} ${it.s}`;
    if (kws.every((k) => hay.indexOf(k) >= 0)) out.push(getItem(it.i));
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * 按「当前情境」推荐知识。
 *
 * @param {object} ctx {
 *   game: 游戏名（'抽签'|'斗地主'|...）
 *   questKind: 任务类型
 *   mood: { valence, arousal }
 *   stage: 关系阶段
 *   tension: 张力比
 *   count: 要几条
 *   seed: 随机种子
 * }
 */
export function recommendFor(ctx = {}) {
  const count = Math.max(1, Math.min(5, Number(ctx.count) || 1));
  const seed = Number(ctx.seed) || Date.now();

  /* 收集候选场景（按优先级） */
  const wanted = [];

  /* 游戏 → 场景 */
  const GAME_SCENE = {
    抽签: ['lore'],
    比大小: ['truth'],
    '21点': ['technique'],
    转盘: ['lore'],
    骰子: ['lore'],
    猜拳: ['technique'],
    斗地主: ['power'],
    五子棋: ['bond'],
    翻牌: ['body'],
    猜数字: ['technique'],
    四子棋: ['bond'],
    '24点': ['technique'],
    恶魔轮盘: ['power'],
    猜牌: ['body'],
    博弈论: ['bond'],
  };
  if (ctx.game && GAME_SCENE[ctx.game]) wanted.push(...GAME_SCENE[ctx.game]);

  /* 心情低 → 关系与照顾 */
  const valence = Number(ctx.mood && ctx.mood.valence);
  if (Number.isFinite(valence)) {
    if (valence < 30) wanted.push('bond', 'safety');
    else if (valence < 55) wanted.push('warmup');
    else if (valence > 80) wanted.push('peak');
  }

  /* 张力高 → 高潮与权力 */
  const tension = Number(ctx.tension);
  if (Number.isFinite(tension)) {
    if (tension > 0.75) wanted.push('peak', 'power');
    else if (tension < 0.3) wanted.push('warmup', 'bond');
  }

  /* 阶段 */
  const stage = String(ctx.stage || '');
  if (stage === 'stranger' || stage === 'familiar') wanted.push('warmup', 'safety');
  else if (stage === 'intimate') wanted.push('bond', 'technique');
  else if (stage === 'devoted' || stage === 'possessive') wanted.push('power', 'peak');

  /* 任务类型 */
  const QUEST_SCENE = {
    normal: ['warmup'],
    noRealRelease: ['technique'],
    minValence: ['bond'],
    maxFullness: ['safety'],
  };
  if (ctx.questKind && QUEST_SCENE[ctx.questKind]) wanted.push(...QUEST_SCENE[ctx.questKind]);

  /* 去重保序 */
  const sceneOrder = Array.from(new Set(wanted));
  if (!sceneOrder.length) sceneOrder.push('warmup', 'body', 'bond');

  /* 按场景轮取 */
  const picked = [];
  const seen = new Set();
  let si = 0;
  let guard = 0;
  while (picked.length < count && guard < 60) {
    guard += 1;
    const sc = sceneOrder[si % sceneOrder.length];
    si += 1;
    const pool = (SCENE_INDEX[sc] || []).filter((id) => !seen.has(id));
    if (!pool.length) continue;
    const id = pool[Math.floor((Math.abs(seed) + guard * 7919) % pool.length)];
    seen.add(id);
    picked.push(getItem(id));
  }

  return picked;
}

/** 场景统计（给前端展示「知识地图」） */
export function sceneStats() {
  return Object.entries(SCENES).map(([key, sc]) => ({
    key,
    label: sc.label,
    desc: sc.desc,
    icon: sc.icon,
    count: (SCENE_INDEX[key] || []).length,
  }));
}

/** 某条知识被哪些场景用到 */
export function scenesOfId(id) {
  return ITEM_SCENES.get(id) || [];
}

/** 总数 */
export function kbTotal() {
  return KB_ITEMS.length;
}

/** 分类统计 */
export function catStats() {
  const out = {};
  for (const it of KB_ITEMS) out[it.c] = (out[it.c] || 0) + 1;
  return out;
}

/* ==========================================================================
 * 四、读知识的「效应」—— 让知识真的影响她
 * ========================================================================== */

/**
 * 读一条知识会带来什么。
 *
 * 不是无脑加好感：不同类型的知识给不同的东西。
 *   - anatomy / technique / orgasm → 提升「技巧熟练度」（影响游戏表现与文案质量）
 *   - bond / psychology / aftercare → 提升亲密
 *   - safety / myths → 降低风险（溢出惩罚减免）
 *   - power / bdsm → 提升张力上限
 *   - lore → 解锁对话素材
 */
export function readEffect(item) {
  if (!item) return { affection: 0, tension: 0, valence: 0, skill: 0, safety: 0, tag: '' };
  const c = item.c || '';

  const TECH_CATS = ['anatomy', 'foreplay', 'positions', 'orgasm'];
  const BOND_CATS = ['psychology', 'communication', 'aftercare'];
  const SAFE_CATS = ['safety', 'myths'];
  const POWER_CATS = ['bdsm', 'pose-kink', 'pose-special'];
  const LORE_CATS = ['cn-classic', 'world-classic', 'modern-science', 'society'];

  if (TECH_CATS.indexOf(c) >= 0) {
    return { affection: 0.6, tension: 0.8, valence: 0.5, skill: 1.2, safety: 0, tag: '技巧+1' };
  }
  if (BOND_CATS.indexOf(c) >= 0) {
    return { affection: 1.4, tension: 0.2, valence: 1.0, skill: 0.3, safety: 0, tag: '亲密+1' };
  }
  if (SAFE_CATS.indexOf(c) >= 0) {
    return { affection: 0.5, tension: 0, valence: 0.6, skill: 0, safety: 1.0, tag: '安全+1' };
  }
  if (POWER_CATS.indexOf(c) >= 0) {
    return { affection: 0.4, tension: 1.4, valence: 0.4, skill: 0.6, safety: 0, tag: '张力+1' };
  }
  if (LORE_CATS.indexOf(c) >= 0) {
    return { affection: 0.7, tension: 0.4, valence: 0.8, skill: 0.2, safety: 0, tag: '见闻+1' };
  }
  return { affection: 0.4, tension: 0.2, valence: 0.3, skill: 0.2, safety: 0, tag: '' };
}

/**
 * 给聊天提示词用的知识片段。
 * 当她在对话中提到某主题时，把相关知识塞进 prompt，让她「知道」这些。
 */
export function promptHints(text, max = 2) {
  const kws = String(text || '');
  if (!kws.trim()) return [];
  const hits = search(kws, max * 3);
  return hits.slice(0, max).map((it) => `（她隐约记得：${it.t}——${it.s}）`);
}

/* ==========================================================================
 * v2.22 可讲述性判断
 *
 * 有些知识适合被她说出来，有些不适合：
 *   - 伪科学（还精补脑、采阴补阳）—— 说了会像在传谣
 *   - 药物与临床（抗抑郁药影响高潮、DSM 诊断）—— 亲密场景里出戏
 *   - 纯诊断与统计（患病率、发病率）—— 像在念报告
 *
 * 这些在「推荐」时应该被降权，而不是被删（它们在知识库里仍有阅读价值）。
 * ========================================================================== */

/** 不适合「被她随口说出来」的分类 */
const UNSPEAKABLE_PATTERNS = [
  /还精补脑/, /采阴补阳/, /锁精/, /固精/, /缩阴/, /壮阳/, /补精/,
  /DSM/, /诊断/, /患病率/, /发病率/, /临床/, /药物/, /治疗/,
  /不成立/, /没有证据/, /统计学/,
  /勃起/, /早泄/, /阳痿/, /性功能障碍/, /阴道痉挛/,
  /* v2.22 英文缩写与临床断言（「ED 常早于心血管症状」这类） */
  /\bED\b/, /心血管/, /症状/, /数年/, /常早于/,
  /HSDD/, /PDE5/, /SSRI/, /睾酮/,
  /* v2.22 解剖学描述：出现在亲密场景里像在念课本 */
  /龟头/, /乳晕/, /象限/, /海绵体/, /括约肌/, /黏膜/, /腺体/,
  /神经支配/, /上内侧/, /阴蒂脚/, /前庭球/, /盆腔/,
  /* v2.22 从句开头 / 结论短句 */
  /^可见/, /^只是/, /^其中/, /^包括/,
  /没有统一/, /并不少见/, /其实不/,
];

/**
 * 判断这条知识能不能被她自然地讲出来。
 *
 * @param {object} item 知识条目
 * @returns {boolean}
 */
export function isSpeakable(item) {
  if (!item) return false;
  const hay = `${item.t || ''} ${item.s || ''}`;
  for (const re of UNSPEAKABLE_PATTERNS) {
    if (re.test(hay)) return false;
  }
  return true;
}

/**
 * 可讲述的知识池（推荐时优先从这里取）。
 */
export function speakableItems(scene) {
  const pool = scene ? itemsOfScene(scene) : KB_ITEMS.map((x) => getItem(x.i));
  return pool.filter((x) => x && isSpeakable(x));
}

/**
 * 推荐（只取可讲述的）。
 *
 * 与 recommendFor 的区别：这个会自动排除「不适合说出口」的条目。
 * 生成文案 / 她的台词时用这个；展示知识库列表时仍用 recommendFor。
 */
export function recommendSpeakable(ctx = {}) {
  const count = Math.max(1, Math.min(5, Number(ctx.count) || 1));
  const seed = Number(ctx.seed) || Date.now();

  /* 先按常规推荐拿一批，筛掉不可讲述的 */
  const raw = recommendFor({ ...ctx, count: count * 4 });
  const good = raw.filter((x) => isSpeakable(x));
  if (good.length >= count) return good.slice(0, count);

  /* 不够就从全局可讲述池里补 */
  const pool = speakableItems().filter((x) => good.every((g) => g.i !== x.i));
  let st = (Math.abs(seed) || 1) >>> 0;
  const rng = () => {
    st ^= st << 13; st >>>= 0;
    st ^= st >> 17;
    st ^= st << 5; st >>>= 0;
    return st / 4294967296;
  };
  const out = good.slice();
  while (out.length < count && pool.length) {
    out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return out;
}

/* ==========================================================================
 * 五、追加导出（v2.21）—— 给别的模块引用的「规范引用形状」
 *
 * 事件系统 / 任务系统 / 前端都要「一条知识的引用」，但内部字段是压缩过的
 * （i/k/c/t/s）。这里统一成一个稳定形状，外部模块不必知道内部字段名。
 * 只做追加，不动上面任何已有函数。
 * ========================================================================== */

/**
 * 把一条知识（id 或条目对象）规范成对外引用形状。
 *
 * @param {string|object} idOrItem 知识 id，或已经取到的条目对象
 * @returns {{id:string,title:string,summary:string,cat:string,scenes:string[]}|null}
 */
export function kbRefOf(idOrItem) {
  let it = null;
  if (typeof idOrItem === 'string') it = getItem(idOrItem);
  else if (idOrItem && typeof idOrItem === 'object') it = idOrItem;
  if (!it) return null;
  const id = it.i || it.id;
  const title = it.t || it.title;
  if (!id || !title) return null;
  return {
    id,
    title,
    summary: it.s || it.summary || '',
    cat: it.c || it.cat || '',
    scenes: Array.isArray(it.scenes) ? it.scenes.slice() : (ITEM_SCENES.get(id) || []).slice(),
  };
}
