/**
 * lib/bond.js —— v2.49 Galgame 养成系统
 *
 * 主人的要求：「感觉缺少像 galgame 那样的养成感。」
 *
 * Galgame 养成感的本质不是数值，是三件事：
 *   ① 她记得你说过的话、做过的事（记忆点）
 *   ② 你的选择会改变她（分支后果）
 *   ③ 有些东西要熬才能解锁（门槛感）
 *
 * 所以这个模块建了四层：
 *   一、三维好感  trust（信赖）/ intimacy（亲密）/ rapport（默契）
 *       —— 单看「好感」太粗，分开之后「她信你」和「她馋你」是两件事
 *   二、好感事件  bondEvent()：把真实行为翻译成三维增长
 *   三、解锁树    BOND_UNLOCKS：达标解锁新称呼/新回应/新场景
 *   四、成长日志  bondLog：记录「什么时候发生了什么」，让她能「提起以前」
 *
 * 与既有系统的关系：
 *   - mood.affection 保留不动（别破坏老存档与里程碑）
 *   - bond 是新的一层，独立推进，只在展示层与 affection 合并参考
 */

/* ==========================================================================
 * 一、三维定义
 * ========================================================================== */

export const BOND_DIMS = [
  { key: 'trust', label: '信赖', icon: '🛡', desc: '她信不信你说的话、会不会把脆弱给你看' },
  { key: 'intimacy', label: '亲密', icon: '💗', desc: '她愿不愿意靠近你、索取你' },
  { key: 'rapport', label: '默契', icon: '🎯', desc: '你们配合得顺不顺、她读懂你的程度' },
];

export const BOND_INIT = { trust: 0, intimacy: 0, rapport: 0 };

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/* ==========================================================================
 * 二、行为 → 三维增长
 * ========================================================================== */

/**
 * 每个行为对应一个增量。刻意做得小：
 * 一次行为涨 1~3 点，上限 100，所以「养成」是真的需要时间的。
 *
 * 关键：**不是所有行为都涨三维**。
 * 只练不管她 → 亲密涨得慢、信赖不涨。
 * 记得她说过的话 → 默契涨得快。
 */
export const BOND_ACTIONS = {
  'train-mark': { intimacy: 1.2, rapport: 0.8, trust: 0.3, note: '你练了一次' },
  'train-streak-7': { trust: 2.5, intimacy: 2, rapport: 1.5, note: '你连了一周' },
  'train-streak-14': { trust: 4, intimacy: 3.5, rapport: 2.5, note: '你连了两周' },
  'train-streak-30': { trust: 7, intimacy: 6, rapport: 4, note: '你连了一个月' },
  'kb-read': { rapport: 1.5, trust: 0.3, note: '你读了知识' },
  'care': { trust: 1.6, intimacy: 1.2, note: '你照顾了她' },
  'aftercare': { trust: 2.4, intimacy: 2, rapport: 1.2, note: '你做了事后照顾' },
  'decline-gracefully': { trust: 2.8, note: '你接住了她的拒绝' },
  'ask-her': { rapport: 2, note: '你问了她想要什么' },
  'chat': { intimacy: 0.8, rapport: 0.6, note: '你陪她聊了' },
  'skip-sorry': { trust: -1.5, intimacy: -1, note: '你断了几天没说过' },
};

/**
 * 施加一次养成事件。
 * 直接改 state.bond（项目里其他模块也是这种风格），调用方负责 flush。
 *
 * @returns {object} { dims, delta, unlocked }
 */
export function bondEvent(state, actionKey, weight) {
  if (!state) return null;
  if (!state.bond || typeof state.bond !== 'object') {
    state.bond = { ...BOND_INIT, level: 0, unlocked: [], log: [] };
  }
  const act = BOND_ACTIONS[actionKey];
  if (!act) return null;

  const w = Number.isFinite(weight) ? weight : 1;
  const before = {
    trust: Number(state.bond.trust) || 0,
    intimacy: Number(state.bond.intimacy) || 0,
    rapport: Number(state.bond.rapport) || 0,
  };

  const delta = {};
  for (const d of BOND_DIMS) {
    const add = Number(act[d.key]) || 0;
    if (!add) continue;
    const v = clamp(before[d.key] + add * w, 0, 100);
    delta[d.key] = Number((v - before[d.key]).toFixed(2));
    state.bond[d.key] = Number(v.toFixed(2));
  }

  /* 记账：只留最近 60 条，避免无限膨胀 */
  if (!Array.isArray(state.bond.log)) state.bond.log = [];
  state.bond.log.push({
    at: Date.now(),
    action: actionKey,
    note: act.note || actionKey,
    delta,
  });
  if (state.bond.log.length > 60) state.bond.log = state.bond.log.slice(-60);

  /* 检查解锁 */
  const newly = checkUnlocks(state);

  return {
    dims: {
      trust: state.bond.trust,
      intimacy: state.bond.intimacy,
      rapport: state.bond.rapport,
    },
    delta,
    unlocked: newly,
  };
}

/* ==========================================================================
 * 三、解锁树
 * ========================================================================== */

/**
 * 每个解锁项：
 *   key      唯一
 *   label    显示名
 *   kind     类型（称呼 / 回应 / 场景 / 特权）
 *   need     三维门槛
 *   desc     解锁后发生什么
 *   hint     没解锁时显示什么（给「还差什么」的指引）
 */
export const BOND_UNLOCKS = [
  {
    key: 'call-name',
    label: '她开始叫你的名字',
    kind: '称呼',
    icon: '🗣',
    need: { trust: 12 },
    desc: '回应里开始出现名字，而不是「你」。',
    hint: '信赖 12',
  },
  {
    key: 'call-dear',
    label: '她学会了「亲爱的」',
    kind: '称呼',
    icon: '💞',
    need: { trust: 30, intimacy: 25 },
    desc: '撒娇时会用更亲近的称呼。',
    hint: '信赖 30 · 亲密 25',
  },
  {
    key: 'tone-warm',
    label: '她说话变软了',
    kind: '回应',
    icon: '🍃',
    need: { intimacy: 20, rapport: 15 },
    desc: '短句后面会多出软化词——「……嗯」「好不好」「知道吗」。',
    hint: '亲密 20 · 默契 15',
  },
  {
    key: 'reply-honest',
    label: '她敢说实话了',
    kind: '回应',
    icon: '🫱',
    need: { trust: 40 },
    desc: '回应池解锁「不好听的实话」这一类——她会说「今天不行」。',
    hint: '信赖 40',
  },
  {
    key: 'reply-demand',
    label: '她会主动要了',
    kind: '回应',
    icon: '🔥',
    need: { intimacy: 45, rapport: 20 },
    desc: '回应池解锁「主动索取」——她会开口点单。',
    hint: '亲密 45 · 默契 20',
  },
  {
    key: 'scene-slow',
    label: '你们能慢下来',
    kind: '场景',
    icon: '🌙',
    need: { rapport: 35, trust: 30 },
    desc: '解锁「什么都不做只是待着」这一类相处。',
    hint: '默契 35 · 信赖 30',
  },
  {
    key: 'scene-tease',
    label: '她会撩你了',
    kind: '场景',
    icon: '😼',
    need: { intimacy: 60, rapport: 45 },
    desc: '解锁主动撩拨类回应与表情。',
    hint: '亲密 60 · 默契 45',
  },
  {
    key: 'memory-call',
    label: '她开始提起以前',
    kind: '特权',
    icon: '📖',
    need: { trust: 55, rapport: 50 },
    desc: '她会在回应里引用你以前做过的事。',
    hint: '信赖 55 · 默契 50',
  },
  {
    key: 'no-mask',
    label: '她不再演了',
    kind: '特权',
    icon: '🎭',
    need: { trust: 80, intimacy: 70, rapport: 65 },
    desc: '最高层。她说话不再挑好听的说。',
    hint: '信赖 80 · 亲密 70 · 默契 65',
  },
];

/**
 * 检查并写入新解锁项。返回本次新解锁的列表。
 */
export function checkUnlocks(state) {
  if (!state || !state.bond) return [];
  if (!Array.isArray(state.bond.unlocked)) state.bond.unlocked = [];
  const got = new Set(state.bond.unlocked);
  const newly = [];
  for (const u of BOND_UNLOCKS) {
    if (got.has(u.key)) continue;
    const ok = Object.entries(u.need).every(([k, v]) => (Number(state.bond[k]) || 0) >= v);
    if (ok) {
      state.bond.unlocked.push(u.key);
      got.add(u.key);
      newly.push(u);
    }
  }
  return newly;
}

/**
 * 养成等级：三维平均值除以 20，取整，0~5 级。
 * 这个数字用来做「进度条」的粗刻度。
 */
export function bondLevelOf(state) {
  const b = (state && state.bond) || {};
  const avg = ((Number(b.trust) || 0) + (Number(b.intimacy) || 0) + (Number(b.rapport) || 0)) / 3;
  return clamp(Math.floor(avg / 20), 0, 5);
}

/**
 * 给前端用的完整养成视图。
 */
export function bondView(state) {
  const b = (state && state.bond) || {};
  const dims = BOND_DIMS.map((d) => {
    const v = Number(b[d.key]) || 0;
    return {
      key: d.key,
      label: d.label,
      icon: d.icon,
      desc: d.desc,
      value: Number(v.toFixed(1)),
      percent: Math.round(v),
    };
  });

  const unlocked = new Set(Array.isArray(b.unlocked) ? b.unlocked : []);
  const unlocks = BOND_UNLOCKS.map((u) => {
    const got = unlocked.has(u.key);
    const progress = Object.entries(u.need).map(([k, need]) => ({
      dim: k,
      need,
      have: Math.round(Number(b[k]) || 0),
      done: (Number(b[k]) || 0) >= need,
    }));
    const doneCount = progress.filter((p) => p.done).length;
    return {
      key: u.key,
      label: u.label,
      kind: u.kind,
      icon: u.icon,
      desc: u.desc,
      hint: u.hint,
      unlocked: got,
      progress,
      /* 0~1，用于进度条 */
      ratio: progress.length ? doneCount / progress.length : 0,
    };
  });

  const log = (Array.isArray(b.log) ? b.log : []).slice(-12).reverse();

  return {
    dims,
    unlocks,
    level: bondLevelOf(state),
    unlockedCount: unlocks.filter((u) => u.unlocked).length,
    totalCount: unlocks.length,
    log,
  };
}
