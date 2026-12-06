/**
 * lib/train-log.js —— v2.47 增强武器打卡表
 *
 * 主人要求：「一张能打卡的表。128 条讲清楚了『怎么做』，但没有『这周做哪几条、
 * 做到什么程度算完成』。」
 *
 * 设计原则：
 *   1. **只读推算是纯函数**：进度、周计划、连击都不改 state，只有 markDone 改。
 *   2. **不替人排死表**：每周给一个「建议清单」，用户自己勾，勾什么算什么。
 *   3. **数据落 state.json**：trainLog 按自然日存，前端按周聚合。
 *   4. **和状态机互影响**：打卡累积 → trainVigor / trainDiscipline → 影响张力与文案。
 *      这个影响是**缓慢累积**的，不是即时奖励，避免变成刷分游戏。
 *
 * 数据结构：
 *   state.trainLog = { '2026-12-04': { 'w002': 1, 'w011': 2 } }
 *   值是 1~3：1=做了，2=做够了，3=超额。简化：默认只记 1。
 */

/* ==========================================================================
 * 一、周计划：从条目里挑出「本周建议做的」
 * ========================================================================== */

/**
 * 训练条目按「维度」分组，每周从每个维度挑一条，组成 4~5 条的建议清单。
 * 这样不会天天做同一种，也不会一次做太多。
 */
export const TRAIN_TRACKS = [
  {
    key: 'length',
    label: '长度',
    icon: '📏',
    hint: '牵引类 + 拉伸类，每周 3~4 次',
    picks: ['w017', 'w002', 'w039', 'w040', 'w041', 'w044', 'w047'],
  },
  {
    key: 'girth',
    label: '围度',
    icon: '⭕',
    hint: '泵 + 手法，每周 2~3 次，与长度日错开',
    picks: ['w018', 'w001', 'w004', 'w049', 'w050', 'w051', 'w053'],
  },
  {
    key: 'endure',
    label: '持久',
    icon: '⏱',
    hint: '盆底 + 呼吸 + 阈值训练，几乎每天可做',
    picks: ['w013', 'w011', 'w012', 'w059', 'w060', 'w063', 'w009'],
  },
  {
    key: 'body',
    label: '养护',
    icon: '🫀',
    hint: '热身、冷却、睡眠、有氧 —— 不做这些，上面三类打折',
    picks: ['w144', 'w145', 'w146', 'w031', 'w157', 'w158'],
  },
];

/**
 * 从某个维度里，按「最近没做过的优先」挑一条。
 * 纯函数：输入 trainLog 与种子，输出一个条目 id。
 */
export function pickFromTrack(track, trainLog, seedValue, preferIds) {
  const picks = track.picks || [];
  if (!picks.length) return '';
  const done = {};
  for (const rec of Object.values(trainLog || {})) {
    for (const id of Object.keys(rec || {})) done[id] = (done[id] || 0) + 1;
  }

  /* v2.48 她状态优先：preferIds 里的条目在同等「没做过」条件下排前面 */
  const prefer = new Set(preferIds || []);
  const sorted = picks.slice().sort((a, b) => {
    const pa = prefer.has(a) ? 0 : 1;
    const pb = prefer.has(b) ? 0 : 1;
    if (pa !== pb) return pa - pb;
    const da = done[a] || 0;
    const db = done[b] || 0;
    if (da !== db) return da - db;
    return ((seedValue + picks.indexOf(a)) % picks.length) - ((seedValue + picks.indexOf(b)) % picks.length);
  });
  return sorted[0];
}

/* ==========================================================================
 * 一·B、她的状态 → 推哪条（v2.48 反向联动）
 * ========================================================================== */

/**
 * 她把「她现在怎么样」翻译成「今天你该练什么」。
 *
 * 输入的是 viewOf() 里的真实字段，不做任何假设：
 *   arousal(0-100) / tension(0-100) / repression(0-100)
 *   exhaustion(0-100) / lubrication(0-100) / tensionRatio
 *
 * 输出：
 *   trackBias   —— 四个维度各自的权重加成（0~3），影响周计划排序
 *   preferIds   —— 具体想推的条目（塞给 pickFromTrack）
 *   reason      —— 一句话解释「为什么今天推这个」，给用户看
 *   mood        —— 'need-care' | 'need-control' | 'need-girth' | 'need-length' | 'normal'
 *
 * 设计原则：
 *   1. **不是游戏化加成，是真实建议**。她累了就真的该练养护，不是给个 buff。
 *   2. 阈值保守：不因为一点波动就翻转推荐，避免天天变。
 *   3. 永远保留「用户自己选」的余地 —— 这只是「建议清单」，不是强制排期。
 */
export function herStateBias(state) {
  const arousal = clamp(Number(state && state.arousal) || 0, 0, 100);
  const tension = clamp(Number(state && state.tension) || 0, 0, 100);
  const repression = clamp(Number(state && state.repression) || 0, 0, 100);
  const exhaustion = clamp(Number(state && state.exhaustion) || 0, 0, 100);
  const lubrication = clamp(Number(state && state.lubrication) || 0, 0, 100);
  const ratio = Number(state && state.tensionRatio) || 0;

  const out = {
    trackBias: { length: 0, girth: 0, endure: 0, body: 0 },
    preferIds: [],
    reason: '',
    mood: 'normal',
    signals: { arousal, tension, repression, exhaustion, lubrication, ratio },
  };

  /* ---- 优先级 0：没有有效数据 → 不猜（缺字段不等于她偏干） ----
   * state 缺失、或者六项全是 0，说明根本没取到她的状态，
   * 这时候给任何推荐都是瞎编。直接回落 normal。 */
  const hasData = !!(state && typeof state === 'object'
    && (arousal || tension || repression || exhaustion || lubrication || ratio));
  if (!hasData) {
    out.reason = '状态数据还没取到，按「最久没做过的」轮转。';
    return out;
  }

  /* ---- 优先级 1：她透支了 / 心情低 —— 只推养护 ---- */
  if (exhaustion >= 60 || (state && state.mood && Number(state.mood.valence) <= 25)) {
    out.trackBias.body = 3;
    out.trackBias.length = -2;
    out.trackBias.girth = -2;
    out.preferIds = ['w145', 'w146', 'w031', 'w144', 'w157'];
    out.reason = exhaustion >= 60
      ? '她透支得厉害，今天别加负荷——先做养护，让她缓过来。'
      : '她心情低，今天推养护类，练身体也是练耐心。';
    out.mood = 'need-care';
    return out;
  }

  /* ---- 优先级 2：张力高 / 压抑重 —— 推持久（控制类） ---- */
  if (ratio >= 1.6 || repression >= 65) {
    out.trackBias.endure = 3;
    out.trackBias.body = 1;
    out.preferIds = ['w059', 'w060', 'w063', 'w012', 'w011'];
    out.reason = ratio >= 1.6
      ? `张力比 ${ratio.toFixed(2)} 已经绷紧了，今天推持久类——你要的是能停下来。`
      : '她的压抑积得重，今天推控制类，别急着冲。';
    out.mood = 'need-control';
    return out;
  }

  /* ---- 优先级 3：她很想要（高唤起 + 高润滑）—— 推围度（当下更敏感） ---- */
  if (arousal >= 70 && lubrication >= 50) {
    out.trackBias.girth = 3;
    out.trackBias.endure = 1;
    out.trackBias.body = 1;
    out.preferIds = ['w018', 'w004', 'w049', 'w001', 'w053'];
    out.reason = '她状态很好，今天推围度类——充血质量高的日子做扩张效率最高。';
    out.mood = 'need-girth';
    return out;
  }

  /* ---- 优先级 4：她偏干（润滑低）—— 推长度（不需要高强度充血） ---- */
  if (lubrication <= 20 && arousal <= 45) {
    out.trackBias.length = 3;
    out.trackBias.body = 2;
    out.preferIds = ['w002', 'w039', 'w040', 'w045', 'w047'];
    out.reason = '她今天偏干、兴致不高，推长度类——低负荷的拉伸最适合这种日子。';
    out.mood = 'need-length';
    return out;
  }

  /* ---- 兜底：一切正常，推最久没做的那个维度 ---- */
  out.reason = '状态平稳，按「最久没做过的」轮转。';
  return out;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * 生成本周建议清单（4 条，每个维度一条）。
 * 同一天多次调用结果稳定（种子用周序号）。
 * v2.48：接受 herBias，让她状态影响挑选。
 */
export function weekPlan(trainLog, weekSeed, herBias) {
  const bias = herBias || { trackBias: {}, preferIds: [] };
  const tracks = TRAIN_TRACKS.slice().sort((a, b) => {
    const ba = (bias.trackBias && bias.trackBias[a.key]) || 0;
    const bb = (bias.trackBias && bias.trackBias[b.key]) || 0;
    return bb - ba;
  });
  return tracks.map((t) => {
    const trackBias = (bias.trackBias && bias.trackBias[t.key]) || 0;
    /* 只有被正向加权的维度才拿 herBias 的偏好条目，其余走正常轮转 */
    const prefer = trackBias > 0 ? (bias.preferIds || []) : [];
    return {
      track: t.key,
      label: t.label,
      icon: t.icon,
      hint: t.hint,
      itemId: pickFromTrack(t, trainLog, weekSeed || 0, prefer),
      biased: trackBias > 0,
    };
  });
}

/* ==========================================================================
 * 二、自然日与周聚合
 * ========================================================================== */

export function localDayKey(ts) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 本周一 0 点的时间戳（周一为一周开始） */
export function weekStartOf(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  const dow = (d.getDay() + 6) % 7; // 周一=0
  d.setDate(d.getDate() - dow);
  return d.getTime();
}

/** 这一周的 7 个 dayKey（周一到周日） */
export function weekDays(ts) {
  const start = weekStartOf(ts);
  const out = [];
  for (let i = 0; i < 7; i += 1) {
    out.push(localDayKey(start + i * 86400000));
  }
  return out;
}

/** 本周序号，用于稳定挑选 */
export function weekSeed(ts) {
  return Math.floor(weekStartOf(ts) / (86400000 * 7));
}

/**
 * 本周完成了哪些（按 track 归类）。
 * 返回 { days, doneIds, byTrack, count, goal }
 */
export function weekProgress(state, ts) {
  const days = weekDays(ts);
  const log = state.trainLog || {};
  const doneIds = new Set();
  const byTrack = {};
  for (const t of TRAIN_TRACKS) byTrack[t.key] = 0;
  let count = 0;
  for (const day of days) {
    const rec = log[day];
    if (!rec) continue;
    for (const id of Object.keys(rec)) {
      doneIds.add(id);
      count += 1;
      for (const t of TRAIN_TRACKS) {
        if ((t.picks || []).includes(id)) byTrack[t.key] += 1;
      }
    }
  }
  return { days, doneIds, byTrack, count, goal: TRAIN_TRACKS.length * 2 };
}

/* ==========================================================================
 * 三、打卡写入
 * ========================================================================== */

/**
 * 打一次卡。返回被修改后的派生值（调用方负责 flush）。
 * 纯函数风格：直接改传入的 state 对象（项目里其他模块也这样）。
 */
export function markDone(state, itemId, minutes, ts) {
  if (!itemId || typeof itemId !== 'string') return { ok: false, error: 'bad-id' };
  const at = Number.isFinite(ts) ? ts : Date.now();
  const day = localDayKey(at);
  if (!state.trainLog || typeof state.trainLog !== 'object') state.trainLog = {};
  if (!state.trainLog[day]) state.trainLog[day] = {};

  const already = !!state.trainLog[day][itemId];
  state.trainLog[day][itemId] = Math.min(3, (Number(state.trainLog[day][itemId]) || 0) + 1);

  if (!already) {
    state.trainTotal = (Number(state.trainTotal) || 0) + 1;
    state.trainMinutes = (Number(state.trainMinutes) || 0) + Math.max(0, Math.min(180, Math.floor(Number(minutes) || 10)));
  }

  /* 连击：昨天做过就 +1，否则重置为 1 */
  const last = state.trainLastDay || '';
  if (last !== day) {
    const yst = localDayKey(at - 86400000);
    state.trainStreak = last === yst ? (Number(state.trainStreak) || 0) + 1 : 1;
    state.trainLastDay = day;
    state.trainBestStreak = Math.max(Number(state.trainBestStreak) || 0, state.trainStreak);
  }

  /* 缓慢累积加成：每次打卡 +0.5，上限 30。
   * 设计意图：一次打卡几乎没有可感知的影响，坚持两三周才看得出来。 */
  state.trainVigor = Math.min(30, (Number(state.trainVigor) || 0) + (already ? 0 : 0.5));
  state.trainDiscipline = Math.min(30, (Number(state.trainDiscipline) || 0) + (already ? 0 : 0.3));

  return {
    ok: true,
    day,
    already,
    streak: state.trainStreak,
    total: state.trainTotal,
    vigor: state.trainVigor,
    discipline: state.trainDiscipline,
  };
}

/* ==========================================================================
 * 四、加成换算：训练 -> 状态机
 * ========================================================================== */

/**
 * 训练带来的加成，换算成对状态机的影响。
 * 刻意做得「很轻微」：坚持 20 天后，约等于硬度相关文案变化 + 张力略降。
 * 不给用户「打卡换数值」的即时爽感，避免变成刷分。
 */
export function trainBonus(state) {
  const vigor = Math.max(0, Math.min(30, Number(state.trainVigor) || 0));
  const disc = Math.max(0, Math.min(30, Number(state.trainDiscipline) || 0));
  const streak = Math.max(0, Number(state.trainStreak) || 0);
  return {
    vigor,
    disc,
    /* 张力下降幅度：最多 -6，需要长期坚持才能拿到 */
    tensionRelief: vigor * 0.2,
    /* 自控加成：影响「忍住」类判定的容错，最多 +6 */
    controlBonus: disc * 0.2,
    /* 连击给的额外小奖励，封顶 3 */
    streakBonus: Math.min(3, streak * 0.1),
    /* 给前端的一句话描述 —— 打过一次卡就不再是「还没开始」 */
    label: vigor <= 0 ? '还没开始'
      : vigor >= 20 ? '身体在状态'
        : vigor >= 10 ? '练出底子了'
          : '刚起步',
  };
}

/* ==========================================================================
 * 五、统计
 * ========================================================================== */

export function logStats(state) {
  const log = state.trainLog || {};
  const days = Object.keys(log).sort();
  const last7 = new Set(weekDays(Date.now()));
  let weekCount = 0;
  let totalItems = 0;
  for (const d of days) {
    const n = Object.keys(log[d] || {}).length;
    totalItems += n;
    if (last7.has(d)) weekCount += n;
  }
  return {
    activeDays: days.length,
    totalItems,
    weekCount,
    streak: Number(state.trainStreak) || 0,
    best: Number(state.trainBestStreak) || 0,
    total: Number(state.trainTotal) || 0,
    minutes: Number(state.trainMinutes) || 0,
    lastDay: state.trainLastDay || '',
  };
}
