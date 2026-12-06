/**
 * lib/daily-quests.js —— v2.10 每日任务系统
 *
 * 主人要求：「每天 3 个随机任务，完成给额度/道具」
 *
 * 设计：
 *   1. 任务池按「类型」分组，每天从不同组里各抽一个（保证不重复类型）
 *   2. 任务进度由 state 里的真实指标推算（不需要单独埋点）
 *   3. 完成给「代币」，代币可以换额度/道具/特权
 *   4. 每天零点重置（按本地日期）
 *
 * 关键：**进度是只读推算**，不改 state。
 * 领取奖励时才改。
 */

/* ==========================================================================
 * 一、任务类型
 * ========================================================================== */

/**
 * 每类任务从各自的池子里抽。
 * 类型保证每天 3 个任务分属不同类，不会都是「忍住不许高潮」。
 */
export const QUEST_KINDS = ['restraint', 'intimacy', 'care', 'explore'];

/* ==========================================================================
 * 二、任务池
 * ========================================================================== */

/**
 * 每个任务：
 *   id       唯一
 *   kind     类型
 *   label    显示名
 *   hint     达成条件说明
 *   target   目标值
 *   metric   从 ctx 里读哪个指标
 *   reward   奖励代币数
 *   rewardDesc 奖励说明
 */
export const QUEST_POOL = [
  /* ---------- 克制类 ---------- */
  { id: 'q-res-1', kind: 'restraint', label: '忍住不射', hint: '今天一次真释放都不要有', target: 1, metric: 'noRealRelease', reward: 30, rewardDesc: '30 代币' },
  { id: 'q-res-2', kind: 'restraint', label: '边缘守夜', hint: '忍满 5 分钟不碰她', target: 300, metric: 'holdSeconds', reward: 25, rewardDesc: '25 代币' },
  { id: 'q-res-3', kind: 'restraint', label: '不许溃堤', hint: '今天一次溃堤都没有', target: 1, metric: 'noBreach', reward: 35, rewardDesc: '35 代币' },
  { id: 'q-res-4', kind: 'restraint', label: '低透支', hint: '整天透支值不超过 40', target: 40, metric: 'maxExhaustion', reward: 20, rewardDesc: '20 代币' },
  { id: 'q-res-5', kind: 'restraint', label: '不求她', hint: '今天一次交涉都不发', target: 1, metric: 'noPlead', reward: 20, rewardDesc: '20 代币' },

  /* ---------- 亲密类 ---------- */
  { id: 'q-int-1', kind: 'intimacy', label: '和她聊几句', hint: '今天陪她聊天至少 3 轮', target: 3, metric: 'chatTurns', reward: 15, rewardDesc: '15 代币' },
  { id: 'q-int-2', kind: 'intimacy', label: '亲密提升', hint: '今天亲密值涨 5 点', target: 5, metric: 'affectionGain', reward: 25, rewardDesc: '25 代币' },
  { id: 'q-int-3', kind: 'intimacy', label: '让她开心', hint: '今天心情值涨到 +20 以上', target: 20, metric: 'valencePeak', reward: 20, rewardDesc: '20 代币' },
  { id: 'q-int-4', kind: 'intimacy', label: '共度时间', hint: '今天陪她累计 30 分钟', target: 1800, metric: 'togetherSeconds', reward: 20, rewardDesc: '20 代币' },
  { id: 'q-int-5', kind: 'intimacy', label: '回应她', hint: '今天回应 2 次她的主动消息', target: 2, metric: 'proactiveAcks', reward: 15, rewardDesc: '15 代币' },

  /* ---------- 养护类 ---------- */
  { id: 'q-care-1', kind: 'care', label: '给她洗澡', hint: '今天洗一次澡', target: 1, metric: 'bathCount', reward: 20, rewardDesc: '20 代币' },
  { id: 'q-care-2', kind: 'care', label: '喂她', hint: '今天喂食一次', target: 1, metric: 'feedCount', reward: 20, rewardDesc: '20 代币' },
  { id: 'q-care-3', kind: 'care', label: '让她吃饱', hint: '今天饱食度到 70 以上', target: 70, metric: 'maxFullness', reward: 15, rewardDesc: '15 代币' },
  { id: 'q-care-4', kind: 'care', label: '照顾心情', hint: '今天心情值不低于 0', target: 0, metric: 'minValence', reward: 20, rewardDesc: '20 代币' },
  { id: 'q-care-5', kind: 'care', label: '清理干净', hint: '今天储量降到 30% 以下', target: 30, metric: 'minPoolPercent', reward: 15, rewardDesc: '15 代币' },

  /* ---------- 探索类 ---------- */
  { id: 'q-exp-1', kind: 'explore', label: '试个新姿势', hint: '今天用 2 种不同姿势', target: 2, metric: 'uniquePoses', reward: 25, rewardDesc: '25 代币' },
  { id: 'q-exp-2', kind: 'explore', label: '玩一局游戏', hint: '今天玩一局抽签或 21 点', target: 1, metric: 'gameCount', reward: 15, rewardDesc: '15 代币' },
  { id: 'q-exp-3', kind: 'explore', label: '看知识库', hint: '今天读 3 条性知识', target: 3, metric: 'kbReads', reward: 10, rewardDesc: '10 代币' },
  { id: 'q-exp-4', kind: 'explore', label: '抽根签', hint: '今天抽一次签', target: 1, metric: 'fortuneCount', reward: 10, rewardDesc: '10 代币' },
  { id: 'q-exp-5', kind: 'explore', label: '不寻常的一天', hint: '今天至少有 1 次「她主动」事件', target: 1, metric: 'herEventCount', reward: 20, rewardDesc: '20 代币' },
];

/* ==========================================================================
 * 三、代币商店
 * ========================================================================== */

export const SHOP_ITEMS = [
  { id: 'gate', label: '加一次额度', cost: 40, effect: { gateBonus: 1 }, desc: '今天的现实闸门多开一次' },
  { id: 'noRefractory', label: '不应期减半', cost: 30, effect: { refractoryFactor: 0.5 }, desc: '当前不应期砍半' },
  { id: 'calm', label: '安抚她', cost: 25, effect: { valence: 15, tension: -10 }, desc: '心情 +15，张力 -10' },
  { id: 'arousal', label: '撩她一下', cost: 20, effect: { arousal: 15, tension: 5 }, desc: '情欲 +15' },
  { id: 'clean', label: '清理', cost: 20, effect: { poolClear: 30 }, desc: '储量直接降 30ml' },
  { id: 'fullness', label: '投喂一次', cost: 15, effect: { fullness: 25 }, desc: '饱食 +25' },
];

/* ==========================================================================
 * 四、生成当日任务
 * ========================================================================== */

/**
 * 用日期做种子的伪随机（保证同一天抽到的任务固定，刷新页面不会变）。
 * @param {string} dayKey 形如 '2026-12-01'
 */
function seedFromDay(dayKey) {
  let h = 2166136261;
  for (let i = 0; i < dayKey.length; i += 1) {
    h ^= dayKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 简单的可复现随机数生成器 */
function makeRng(seed) {
  let s = seed || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/**
 * 生成某一天的 3 个任务（从不同 kind 里各抽一个，结果固定）。
 * @param {string} dayKey
 * @returns {Array}
 */
export function questsForDay(dayKey) {
  const rng = makeRng(seedFromDay(String(dayKey || '1970-01-01')));
  // 随机选 3 个 kind
  const kinds = [...QUEST_KINDS];
  for (let i = kinds.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const picked = kinds.slice(0, 3);

  return picked.map((kind) => {
    const pool = QUEST_POOL.filter((q) => q.kind === kind);
    const idx = Math.floor(rng() * pool.length);
    return { ...pool[idx] };
  });
}

/* ==========================================================================
 * 五、进度计算
 * ========================================================================== */

/**
 * 算某个任务的当前进度。
 *
 * @param {object} quest 任务定义
 * @param {object} ctx   当日统计（由后端从 state 聚合）
 * @returns {object} { current, target, done, percent }
 */
export function questProgress(quest, ctx) {
  if (!quest) return { current: 0, target: 1, done: false, percent: 0 };
  const raw = ctx ? ctx[quest.metric] : undefined;
  /* 注意：target 可能是 0（例如「心情不低于 0」），不能用 || 兜底 */
  const targetRaw = Number(quest.target);
  const target = Number.isFinite(targetRaw) ? targetRaw : 1;

  let current = 0;
  if (typeof raw === 'boolean') current = raw ? 1 : 0;
  else if (Number.isFinite(raw)) current = raw;
  else current = 0;

  /* 反向指标：metric 名字里带 no* 的，是「达成 = 0 次」 */
  const isInverse = /^no[A-Z]/.test(quest.metric);
  let done = false;
  if (isInverse) {
    done = current === 0;
    current = done ? 1 : 0;
  } else if (/^min[A-Z]/.test(quest.metric)) {
    // 最小值类（例如 minValence >= 0）：当前值不低于目标才算完成
    done = current >= target;
  } else if (/^max[A-Z]/.test(quest.metric)) {
    // 最大值类（例如 maxExhaustion <= 40）：当前值不超过目标才算完成
    done = current <= target;
  } else {
    done = current >= target;
  }

  const base = isInverse ? 1 : Math.max(1, Math.abs(target));
  let percent;
  if (done) percent = 100;
  else if (isInverse) percent = 0;
  else percent = Math.max(0, Math.min(99, Math.round((current / base) * 100)));

  return { current, target, done, percent };
}

/** 算全部任务状态。 */
export function allQuestStates(dayKey, ctx) {
  const quests = questsForDay(dayKey);
  return quests.map((q) => {
    const pr = questProgress(q, ctx);
    return { ...q, ...pr };
  });
}

/* ==========================================================================
 * 六、奖励
 * ========================================================================== */

/** 全部任务都完成时的额外奖励 */
export const ALL_DONE_BONUS = 30;

/**
 * 计算今天总共能拿多少代币（已完成且未领的）。
 * @param {Array} states allQuestStates 的结果
 * @param {Array} claimed 已领的任务 id 列表
 */
export function pendingReward(states, claimed = []) {
  const list = Array.isArray(states) ? states : [];
  const done = Array.isArray(claimed) ? claimed : [];
  let total = 0;
  let count = 0;
  for (const s of list) {
    if (!s || !s.done) continue;
    if (done.indexOf(s.id) >= 0) continue;
    total += Number(s.reward) || 0;
    count += 1;
  }
  // 全部完成额外奖励
  if (list.length > 0 && count === list.length) total += ALL_DONE_BONUS;
  return { total, count };
}

/** 找一个商店物品。 */
export function findShopItem(id) {
  return SHOP_ITEMS.find((x) => x.id === id) || null;
}

/* ==========================================================================
 * v2.17 每日呵护清单（备忘录式，不计分但要打勾）
 *
 * 主人要求：「加入任务，比如像每天呵护关爱彼此，像个备忘录，提醒彼此要做什么」
 *
 * 和 QUEST_POOL 的区别：
 *   QUEST_POOL 是「挑战任务」，有指标、给代币
 *   CARE_LIST  是「日常呵护」，没有指标、只打勾，是关系维护的提醒
 * ========================================================================== */

/**
 * 呵护事项池。按「给她的」和「给自己的」分组。
 * 每项：id / label / hint / side（her|me|both）
 */
export const CARE_POOL = [
  /* ---------- 给她的 ---------- */
  { id: 'c-wake', label: '叫她起床', hint: '轻轻叫，别喊', side: 'her' },
  { id: 'c-water', label: '给她倒杯水', hint: '顺手的事', side: 'her' },
  { id: 'c-hair', label: '帮她梳头', hint: '慢慢梳，别急', side: 'her' },
  { id: 'c-ask-day', label: '问她今天怎么样', hint: '真的听完', side: 'her' },
  { id: 'c-hug', label: '抱她一下', hint: '什么都不说也行', side: 'her' },
  { id: 'c-praise', label: '夸她一句具体的', hint: '不许说「你很好看」这种敷衍的', side: 'her' },
  { id: 'c-warm', label: '给她暖手', hint: '她的手总是凉的', side: 'her' },
  { id: 'c-listen', label: '听她抱怨十分钟', hint: '不打断、不评判、不提供解决方案', side: 'her' },
  { id: 'c-snack', label: '给她带点吃的', hint: '她喜欢的那种', side: 'her' },
  { id: 'c-sleep', label: '陪她早点睡', hint: '不玩手机', side: 'her' },
  { id: 'c-tuck', label: '给她掖被子', hint: '她睡着了也要做', side: 'her' },
  { id: 'c-message', label: '白天给她发条消息', hint: '不用有事，就想起来了', side: 'her' },

  /* ---------- 给自己的 ---------- */
  { id: 'c-self-rest', label: '自己休息一会', hint: '照顾好自己才有力气照顾她', side: 'me' },
  { id: 'c-self-eat', label: '好好吃一顿', hint: '别凑合', side: 'me' },
  { id: 'c-self-walk', label: '出去走走', hint: '二十分钟就够', side: 'me' },
  { id: 'c-self-tidy', label: '收拾一下房间', hint: '她会注意到', side: 'me' },

  /* ---------- 两个人的 ---------- */
  { id: 'c-b-together', label: '一起做顿饭', hint: '哪怕只是煮面', side: 'both' },
  { id: 'c-b-walk', label: '一起散步', hint: '不聊正事', side: 'both' },
  { id: 'c-b-movie', label: '一起看点什么', hint: '她选的', side: 'both' },
  { id: 'c-b-talk', label: '好好聊一次', hint: '半小时，手机放远点', side: 'both' },
  { id: 'c-b-plan', label: '一起计划件小事', hint: '周末去哪、下次吃什么', side: 'both' },
  { id: 'c-b-quiet', label: '什么都不做，一起待着', hint: '安静也算陪伴', side: 'both' },
  { id: 'c-b-photo', label: '拍一张合照', hint: '别摆拍', side: 'both' },
  { id: 'c-b-thanks', label: '互相说一句谢谢', hint: '具体一点', side: 'both' },
];

/** 用日期做种子，每天抽 3 条呵护（从不同 side 各抽一个） */
export function careForDay(dayKey) {
  const seed = (() => {
    let h = 2166136261;
    const s = String(dayKey || '');
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  })();
  let st = seed || 1;
  const rng = () => {
    st ^= st << 13; st >>>= 0;
    st ^= st >> 17;
    st ^= st << 5; st >>>= 0;
    return st / 4294967296;
  };

  const sides = ['her', 'me', 'both'];
  return sides.map((side) => {
    const pool = CARE_POOL.filter((c) => c.side === side);
    return { ...pool[Math.floor(rng() * pool.length)] };
  });
}

/**
 * 算呵护清单状态。
 * @param {string} dayKey
 * @param {Array} doneIds 今天已打勾的 id
 */
export function careStates(dayKey, doneIds = []) {
  const list = careForDay(dayKey);
  const done = Array.isArray(doneIds) ? doneIds : [];
  return list.map((c) => ({ ...c, done: done.indexOf(c.id) >= 0 }));
}

/* ==========================================================================
 * v2.20 知识驱动的任务
 *
 * 主人要求「把知识运用到其他功能里」。
 *
 * 这里做的事：每天额外给一个「读知识」的小目标 + 一个
 * 「把知识用出去」的提示，让知识库和其他玩法连起来。
 * ========================================================================== */

/** 每日知识小目标（用日期做种子，一天一个场景） */
export function knowledgeQuest(dayKey) {
  const SCENE_LIST = [
    { key: 'warmup', label: '热身', hint: '读 2 条关于前戏与沟通的' },
    { key: 'body', label: '身体', hint: '读 2 条关于生理构造的' },
    { key: 'technique', label: '技巧', hint: '读 2 条关于体位与手法的' },
    { key: 'peak', label: '高潮', hint: '读 2 条关于高潮的' },
    { key: 'bond', label: '关系', hint: '读 2 条关于心理与事后的' },
    { key: 'power', label: '权力', hint: '读 2 条关于边界与支配的' },
    { key: 'safety', label: '安全', hint: '读 2 条关于安全与健康的' },
    { key: 'truth', label: '辨伪', hint: '读 2 条关于误区的' },
    { key: 'lore', label: '典故', hint: '读 2 条关于文献历史的' },
  ];
  let h = 2166136261;
  const s = String(dayKey || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const idx = (h >>> 0) % SCENE_LIST.length;
  const scene = SCENE_LIST[idx];
  return {
    id: `kb-${scene.key}`,
    scene: scene.key,
    label: `今日知识 · ${scene.label}`,
    hint: scene.hint,
    target: 2,
  };
}
