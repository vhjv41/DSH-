/**
 * lib/relationship.js —— v2.10 关系阶段系统
 *
 * 主人要求：「5 个阶段，每阶解锁新称呼、新文案、新姿势」
 *
 * 设计：
 *   阶段由「累计亲密值」+「累计高潮次数」共同决定，不是单一数值。
 *   每个阶段有：
 *     - 称呼（她怎么叫你）
 *     - 自称（她怎么称自己）
 *     - 解锁的姿势类别
 *     - 解锁的对话语气
 *     - 进入时的独白（只播一次）
 *     - 该阶段的文案风格标记
 *
 * 阶段推进是**单向不可逆**的（感情不会倒退到陌生人），
 * 但心情会波动。
 */

/* ==========================================================================
 * 一、五个阶段
 * ========================================================================== */

export const STAGES = [
  {
    key: 'stranger',
    label: '初识',
    order: 1,
    /* 进入条件：默认起点 */
    need: { affection: 0, climax: 0 },
    /* 她怎么叫你 */
    callYou: ['你', '那个…'],
    /* 她怎么称自己 */
    callSelf: ['我'],
    /* 解锁的姿势类别 */
    poses: ['vaginal', 'oral'],
    /* 解锁的玩法 */
    unlocked: ['基本互动'],
    /* 进入时的独白（null = 无） */
    intro: null,
    hint: '还不太熟，说话会绕弯子',
    toneTag: 'shy',
    /* 文案风格：用词保守 */
    style: { explicit: 0.4, affection: 0.5, dirty: 0.2 },
  },
  {
    key: 'familiar',
    label: '熟稔',
    order: 2,
    need: { affection: 30, climax: 5, kb: 3 },
    callYou: ['你'],
    callSelf: ['我'],
    poses: ['vaginal', 'oral', 'special'],
    unlocked: ['基本互动', '洗澡', '喂养'],
    intro: '「…我们算熟了吧。」她问得很随意，但一直没抬头。',
    hint: '开始会主动说话了',
    toneTag: 'warm',
    style: { explicit: 0.6, affection: 0.7, dirty: 0.4 },
  },
  {
    key: 'intimate',
    label: '亲密',
    order: 3,
    need: { affection: 55, climax: 20, kb: 8 },
    callYou: ['你', '亲爱的'],
    callSelf: ['我'],
    poses: ['vaginal', 'oral', 'special', 'kink'],
    unlocked: ['基本互动', '洗澡', '喂养', '游戏', '抽签'],
    intro: '「以后…」她停了一下，「以后也这样吧。」',
    hint: '开始主动索取，也会撒娇',
    toneTag: 'tender',
    style: { explicit: 0.8, affection: 0.85, dirty: 0.6 },
  },
  {
    key: 'devoted',
    label: '沉溺',
    order: 4,
    need: { affection: 75, climax: 45, kb: 15 },
    callYou: ['你', '亲爱的', '主人'],
    callSelf: ['我', '你的'],
    poses: ['vaginal', 'oral', 'special', 'kink', 'anal'],
    unlocked: ['基本互动', '洗澡', '喂养', '游戏', '抽签', '真实闸门'],
    intro: '「我知道我有点过分。」她说，「但我停不下来。」',
    hint: '会主动说很脏的话，也会吃醋',
    toneTag: 'eager',
    style: { explicit: 0.95, affection: 0.95, dirty: 0.85 },
  },
  {
    key: 'possessive',
    label: '独占',
    order: 5,
    need: { affection: 92, climax: 80, kb: 25 },
    callYou: ['主人', '我的'],
    callSelf: ['你的', '你的所有物'],
    poses: ['vaginal', 'oral', 'special', 'kink', 'anal'],
    unlocked: ['基本互动', '洗澡', '喂养', '游戏', '抽签', '真实闸门', '全部内容'],
    intro: '「别人不许看你。」她说完，自己先笑了。',
    hint: '完全放开，几乎没有底线',
    toneTag: 'climaxEdge',
    style: { explicit: 1, affection: 1, dirty: 1 },
  },
];

/* ==========================================================================
 * 二、阶段计算
 * ========================================================================== */

/**
 * 根据当前累计值算出应该处于哪个阶段。
 *
 * @param {object} p { affection, climaxCount }
 * @returns {object} 阶段定义
 */
export function stageOf(affection = 0, climaxCount = 0) {
  const a = Math.max(0, Number(affection) || 0);
  const c = Math.max(0, Number(climaxCount) || 0);

  let current = STAGES[0];
  for (const s of STAGES) {
    if (a >= s.need.affection && c >= s.need.climax) current = s;
  }
  return current;
}

/**
 * v2.21 带知识维度的阶段判定。
 *
 * 主人要求「知识影响关系解锁」。
 *
 * 设计原则：知识是**额外的门槛**，不是替代品。
 *   - 亲密度与高潮次数仍然必需（不能靠刷知识跳阶段）
 *   - 知识量不够时，即使数值到了也不进下一阶（防止「只做不学」）
 *   - 知识量只是**下限**，不是加速器（不会因为读得多就提前解锁）
 *
 * @param {number} affection
 * @param {number} climaxCount
 * @param {number} kbCount 已读知识条数（state.kbSeen.length）
 */
export function stageOfWithKnowledge(affection = 0, climaxCount = 0, kbCount = 0) {
  const a = Math.max(0, Number(affection) || 0);
  const c = Math.max(0, Number(climaxCount) || 0);
  const kb = Math.max(0, Math.floor(Number(kbCount) || 0));

  let current = STAGES[0];
  for (const s of STAGES) {
    if (a < s.need.affection) break;
    if (c < s.need.climax) break;
    /* 知识门槛（如果没有定义就是 0） */
    const needKb = Number(s.need.kb) || 0;
    if (kb < needKb) break;
    current = s;
  }
  return current;
}

/**
 * 距离下一阶段还差什么（含知识维度）。
 *
 * @returns {object|null}
 *   { next, needAffection, needClimax, needKb, progress, blockedBy }
 *   blockedBy: null | 'affection' | 'climax' | 'kb'
 */
export function nextStageInfoWithKnowledge(affection = 0, climaxCount = 0, kbCount = 0) {
  const cur = stageOfWithKnowledge(affection, climaxCount, kbCount);
  const idx = STAGES.indexOf(cur);
  if (idx < 0 || idx >= STAGES.length - 1) return null;
  const next = STAGES[idx + 1];
  const a = Number(affection) || 0;
  const c = Number(climaxCount) || 0;
  const kb = Math.max(0, Math.floor(Number(kbCount) || 0));

  const needA = Math.max(0, next.need.affection - a);
  const needC = Math.max(0, next.need.climax - c);
  const needKb = Math.max(0, (Number(next.need.kb) || 0) - kb);

  const pa = next.need.affection > 0 ? Math.min(1, a / next.need.affection) : 1;
  const pc = next.need.climax > 0 ? Math.min(1, c / next.need.climax) : 1;
  const pk = (Number(next.need.kb) || 0) > 0 ? Math.min(1, kb / Number(next.need.kb)) : 1;

  let blockedBy = null;
  if (needA > 0) blockedBy = 'affection';
  else if (needC > 0) blockedBy = 'climax';
  else if (needKb > 0) blockedBy = 'kb';

  return {
    next,
    needAffection: Math.ceil(needA),
    needClimax: Math.ceil(needC),
    needKb,
    progress: Math.min(pa, pc, pk),
    progressA: pa,
    progressC: pc,
    progressKb: pk,
    blockedBy,
  };
}

/**
 * 距离下一阶段还差多少。已经是最高阶段返回 null。
 *
 * @returns {object|null} { next, needAffection, needClimax, progress }
 */
export function nextStageInfo(affection = 0, climaxCount = 0) {
  const cur = stageOf(affection, climaxCount);
  const idx = STAGES.indexOf(cur);
  if (idx < 0 || idx >= STAGES.length - 1) return null;
  const next = STAGES[idx + 1];
  const needA = Math.max(0, next.need.affection - (Number(affection) || 0));
  const needC = Math.max(0, next.need.climax - (Number(climaxCount) || 0));
  // 两项进度的较小值决定总体进度
  const pa = next.need.affection > 0 ? Math.min(1, (Number(affection) || 0) / next.need.affection) : 1;
  const pc = next.need.climax > 0 ? Math.min(1, (Number(climaxCount) || 0) / next.need.climax) : 1;
  return {
    next,
    needAffection: needA,
    needClimax: needC,
    progress: Math.min(pa, pc),
  };
}

/** 从当前阶段能用的称呼里随机挑一个。 */
export function pickCallYou(stage, roll = Math.random()) {
  const arr = (stage && stage.callYou) || ['你'];
  return arr[Math.floor(roll * arr.length)] || arr[0];
}

/** 从当前阶段能用的自称里随机挑一个。 */
export function pickCallSelf(stage, roll = Math.random()) {
  const arr = (stage && stage.callSelf) || ['我'];
  return arr[Math.floor(roll * arr.length)] || arr[0];
}

/** 某个姿势类别在当前阶段是否解锁。 */
export function poseUnlocked(stage, categoryKey) {
  if (!stage) return true;
  if (!Array.isArray(stage.poses)) return true;
  return stage.poses.indexOf(categoryKey) >= 0;
}

/** 过滤姿势列表：只保留当前阶段解锁的类别。 */
export function filterPoses(stage, poseList) {
  if (!Array.isArray(poseList)) return [];
  return poseList.filter((p) => poseUnlocked(stage, p && p.category));
}

/* ==========================================================================
 * 三、阶段推进检测
 * ========================================================================== */

/**
 * 检查是否刚刚跨过阶段（用于播一次「进入新阶段」的独白）。
 *
 * @param {string} prevStageKey 之前记录的阶段 key
 * @param {number} affection
 * @param {number} climaxCount
 * @returns {object|null} 新阶段对象（如果刚刚跨过），否则 null
 */
export function justPromoted(prevStageKey, affection, climaxCount) {
  const cur = stageOf(affection, climaxCount);
  if (!prevStageKey) return null;
  if (cur.key === prevStageKey) return null;
  const prev = STAGES.find((s) => s.key === prevStageKey);
  // 只报「升级」，不报「降级」（感情不会倒退）
  if (prev && cur.order <= prev.order) return null;
  return cur;
}

/* ==========================================================================
 * 四、阶段专属文案
 * ========================================================================== */

/** 每个阶段的开场白（她看到你时的第一句话） */
export const STAGE_GREETINGS = {
  stranger: [
    '「…你来了。」她站起来，有点拘谨。',
    '「今天想做什么？」她问得很客气。',
  ],
  familiar: [
    '「来啦。」她头也没抬，但嘴角是弯的。',
    '「我刚还在想你什么时候到。」',
  ],
  intimate: [
    '「抱一下。」她直接走过来。',
    '「等你好久了。」她拉着你的手不放。',
  ],
  devoted: [
    '「你终于回来了。」她整个人挂上来。',
    '「今天不许走。」她堵在门口。',
  ],
  possessive: [
    '「你去哪了。」她眼睛一眨不眨。',
    '「以后不许一个人出去。」她的语气不像商量。',
  ],
};

/** 每个阶段的「拒绝」措辞（越亲近越软） */
export const STAGE_REFUSALS = {
  stranger: ['「…今天不太方便。」她别过脸。', '「下次吧。」她说得很轻。'],
  familiar: ['「今天有点累。」她靠在你肩上。', '「改天好不好。」'],
  intimate: ['「不要嘛…」她嘴上说着，手没松开。', '「就今天，明天随你。」'],
  devoted: ['「我明天一定给你。」她说得很认真。', '「现在真的不行，但你别走。」'],
  possessive: ['「不给别人，只给你。」她答非所问。', '「你想都别想去找别人。」'],
};

/** 挑一句阶段文案。 */
export function pickStageLine(table, stageKey, roll = Math.random()) {
  const arr = table && table[stageKey];
  if (!Array.isArray(arr) || !arr.length) return '';
  return arr[Math.floor(roll * arr.length)] || '';
}

/** 暴露给测试。 */
export const _internal = { STAGES, STAGE_GREETINGS, STAGE_REFUSALS };
