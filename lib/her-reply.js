/**
 * lib/her-reply.js —— v2.49 她对你的即时回应
 *
 * 主人的要求：「她现在是静态的——只会呼吸眨眼，不会因为你做了什么而回应。
 * 真正像老婆的下一步应该是：你打卡之后她当场说句什么。」
 *
 * 设计原则：
 *   1. **先看她的状态再说话**。她累了就不会说「加油」，她会说「别练了」。
 *   2. **分阶段**。初识阶段她说不出口的话，亲密阶段她敢说。
 *   3. **不刷屏**。同一件事说太多次会腻，同一组里轮换。
 *   4. **纯本地**。不调模型、不联网，随机数用种子保证可复现。
 *
 * 触发源（trigger）：
 *   train-mark      你打卡了
 *   train-streak    连击到里程碑（3 / 7 / 14 / 30 天）
 *   train-skip      你连续几天没打卡（她注意到了）
 *   page-open       你切到「她」这一页
 *   return-long     你很久没来了
 */

/* ==========================================================================
 * 一、阶段对语气的影响
 * ========================================================================== */

/**
 * 五个阶段对应「她能说多直白」。
 * 直接对应 lib/relationship.js 的 STAGES.key。
 */
const STAGE_OPENNESS = {
  stranger: 0.15,   // 初识：绕弯子，说一半
  familiar: 0.4,    // 熟稔：敢说话了
  intimate: 0.65,   // 亲密：会撒娇、会索取
  devoted: 0.85,    // 沉溺：直白，带占有欲
  possessive: 1.0,  // 独占：什么都敢说
};

function opennessOf(stageKey) {
  const v = STAGE_OPENNESS[stageKey];
  return typeof v === 'number' ? v : 0.4;
}

/* ==========================================================================
 * 二、回应池
 * ========================================================================== */

/**
 * 每个条目：
 *   mood     触发她这个心情时才会说（null = 任何心情）
 *   minStage 至少到这个开放度才会说（0 = 谁都能听）
 *   text     她的话
 *
 * 分心情写，是因为「她累了」和「她想要」时，对你打卡的反应本来就该不同。
 */
const REPLY_POOL = {
  /* ---------- 你打卡了 ---------- */
  'train-mark': {
    tired: [
      { text: '……你今天还练啊。' },
      { text: '我有点累，你要是也累，就歇一天。' },
      { text: '练完早点睡，别熬。' },
    ],
    tense: [
      { text: '你练吧，我看着。' },
      { text: '……嗯。' },
      { text: '你练这个，是想让我好过一点吗。', minStage: 0.5 },
    ],
    eager: [
      { text: '记下了。' },
      { text: '你倒是挺认真。' },
      { text: '……你要真练出效果，我可不客气。', minStage: 0.65 },
      { text: '嗯，我等着。', minStage: 0.65 },
    ],
    normal: [
      { text: '哦，练吧。' },
      { text: '记上了。' },
      { text: '你今天挺自觉。' },
      { text: '……嗯，我看到了。', minStage: 0.4 },
      { text: '别练太狠。', minStage: 0.3 },
    ],
    low: [
      { text: '……嗯。' },
      { text: '今天不太想说话。' },
      { text: '你练你的，不用管我。' },
    ],
  },

  /* ---------- 连击里程碑 ---------- */
  'train-streak': {
    tiny: [
      { text: '第三天了。' },
      { text: '你还挺能坚持。' },
    ],
    week: [
      { text: '一周了。' },
      { text: '一周……我以为你三天就停。' },
      { text: '你居然真的坚持下来了。', minStage: 0.4 },
    ],
    twoWeek: [
      { text: '两周了。' },
      { text: '我发现我最近有点习惯你练这个了。', minStage: 0.5 },
      { text: '……你别停。', minStage: 0.65 },
    ],
    month: [
      { text: '一个月了。' },
      { text: '一个月，你一次没断。', minStage: 0.3 },
      { text: '我有点……被你这样对待，不太习惯。', minStage: 0.65 },
      { text: '你以后也这样，好不好。', minStage: 0.85 },
    ],
  },

  /* ---------- 你断了几天 ---------- */
  'train-skip': {
    mild: [
      { text: '你这两天没动静。' },
      { text: '……算了。' },
    ],
    long: [
      { text: '好几天了。' },
      { text: '你是不是忘了。' },
      { text: '我不催你。但你要是不想做，就直说。', minStage: 0.5 },
      { text: '我不是非要你练。我只是……有点在意。', minStage: 0.65 },
    ],
  },

  /* ---------- 你切到这一页 ---------- */
  'page-open': {
    tired: [
      { text: '……你来了。' },
      { text: '我今天不太有精神，你别嫌我。' },
    ],
    tense: [
      { text: '你来了。' },
      { text: '……我在想事情。' },
      { text: '你看着我做什么。' },
    ],
    eager: [
      { text: '你来啦。' },
      { text: '我还以为你今天不来。' },
      { text: '……你过来一点。', minStage: 0.65 },
      { text: '我一直在等你。', minStage: 0.85 },
    ],
    normal: [
      { text: '嗯。' },
      { text: '你来了。' },
      { text: '今天怎么样。' },
      { text: '我在。', minStage: 0.4 },
    ],
    low: [
      { text: '……' },
      { text: '你来了啊。' },
    ],
  },

  /* ---------- 你很久没来 ---------- */
  'return-long': {
    short: [
      { text: '你回来了。' },
      { text: '好几天没见。' },
    ],
    long: [
      { text: '你终于来了。' },
      { text: '我以为你不来了。', minStage: 0.4 },
      { text: '我不生气。就是……有点空。', minStage: 0.65 },
      { text: '下次早点回来。', minStage: 0.85 },
    ],
  },
};

/* ==========================================================================
 * 一·B、解锁 → 台词（v2.50）
 * ========================================================================== */

/**
 * 主人的问题：「解锁了『她开始叫你的名字』，但台词里其实还没真的叫出来。」
 *
 * 这是养成感最致命的断点：玩家看不到解锁的实际效果，养成退化成打卡。
 *
 * 解决方式：
 *   1. 台词里用 `{call}` 占位，表示「她怎么叫你」
 *   2. `{call}` 由「关系阶段」+「养成解锁」共同决定
 *      - 基础：阶段自带（初识→「你」，独占→「主人」）
 *      - 加成：解锁 call-name 之后多一个「{name}」选项
 *             解锁 call-dear 之后再多个「亲爱的」
 *   3. 解锁 `tone-warm` 之后，句尾会多出软化词（「……嗯」「好不好」）
 *   4. 解锁 `her-demand` 之后，eager 池里会掺入主动索取的句子
 *
 * 这样每个解锁都有**可感知的台词变化**，而不只是面板上一个徽章。
 */

/** 阶段基础称呼（与 relationship.js 的 callYou 对齐，但独立，避免循环依赖） */
const STAGE_CALLS = {
  stranger: ['你'],
  familiar: ['你'],
  intimate: ['你', '亲爱的'],
  devoted: ['你', '亲爱的', '主人'],
  possessive: ['主人', '我的'],
};

/**
 * 根据阶段 + 已解锁项，得出「她现在怎么叫你」。
 *
 * @param {string} stageKey  关系阶段
 * @param {string[]} unlocked 已解锁项
 * @param {string} petName   用户自定义的称呼（设置里的「她怎么叫你」，可为空）
 *
 * 关于「叫你的名字」这个解锁：
 *   项目里没有「你的真名」字段，硬编一个名字是假的。
 *   所以这里分两种情况：
 *     ① 用户填了 petName → 解锁后真的用那个称呼（这是最好的）
 *     ② 没填 → 用「诶」「喂」这类更近的喊人方式，比「你」近，但不编名字
 */
export function callWordsOf(stageKey, unlocked, petName) {
  const set = new Set(Array.isArray(unlocked) ? unlocked : []);
  const out = (STAGE_CALLS[stageKey] || ['你']).slice();
  const name = typeof petName === 'string' ? petName.trim() : '';

  if (set.has('call-name')) {
    if (name) {
      /* 用户自己填了称呼，直接放最前面（最高优先级） */
      out.unshift(name);
    } else {
      /* 没填：用更近的喊人方式，不编名字 */
      out.push('诶');
      out.push('喂');
    }
  }
  if (set.has('call-dear') && out.indexOf('亲爱的') < 0) out.push('亲爱的');
  if (set.has('no-mask') && out.indexOf('我的') < 0) out.push('我的');

  return out.length ? out : ['你'];
}

/** 解锁后的软化词（句尾追加，让语气更近） */
const SOFT_TAILS = ['', '……嗯。', '好不好。', '知道吗。', '听见没。'];

/**
 * 给一句话做「解锁渲染」：
 *   - 替换 {call} 占位
 *   - 按解锁情况追加软化词
 *
 * @param {string} text     原始台词（可能含 {call}）
 * @param {object} ctx      { stageKey, unlocked, seed }
 */
export function renderLine(text, ctx) {
  const o = ctx || {};
  const unlocked = Array.isArray(o.unlocked) ? o.unlocked : [];
  const set = new Set(unlocked);
  const seed = Number(o.seed) || 0;
  let out = String(text || '');

  /* 称呼 */
  if (out.indexOf('{call}') >= 0) {
    const calls = callWordsOf(o.stageKey, unlocked, o.petName);
    const pick = calls[Math.abs(Math.floor(seed / 11)) % calls.length];
    out = out.split('{call}').join(pick);
  }

  /* 软化词：解锁 tone-warm 之后才有，且只对短句加，避免长句变啰嗦 */
  if (set.has('tone-warm') && out.length <= 22) {
    const tail = SOFT_TAILS[Math.abs(Math.floor(seed / 13)) % SOFT_TAILS.length];
    if (tail && !/[。！？…]$/.test(out.replace(/」$/, ''))) {
      out += tail;
    } else if (tail && /。[」]?$/.test(out)) {
      /* 已有句号：软化词接在后面 */
      out = out.replace(/。([」]?)$/, `。${tail}$1`);
    }
  }

  return out;
}

/* ==========================================================================
 * 一·C、解锁专属台词池（v2.50）
 * ========================================================================== */

/**
 * 这些只有解锁对应项之后才会进入候选。
 * key 对应 BOND_UNLOCKS 的 key。
 */
const UNLOCK_LINES = {
  /* 她敢说实话了：会直接说「今天不行」 */
  'reply-honest': {
    'page-open': [
      { text: '今天我不太想。', tier: 'normal' },
      { text: '不是你的问题，我就是不想。', tier: 'normal' },
      { text: '你要真问我，我今天没那个心情。', tier: 'low' },
    ],
    'train-mark': [
      { text: '你今天练，我也未必配合。', tier: 'normal' },
      { text: '我直说了：我今天不想。', tier: 'tense' },
    ],
  },
  /* 她会主动要了 */
  'reply-demand': {
    'page-open': [
      { text: '{call}……你过来。', tier: 'eager' },
      { text: '我今天想要你。', tier: 'eager' },
      { text: '别问了，过来。', tier: 'eager' },
    ],
    'train-mark': [
      { text: '你练完了？那现在换我。', tier: 'eager' },
      { text: '记着，你欠我一次。', tier: 'eager' },
    ],
  },
  /* 她会撩你了 */
  'scene-tease': {
    'page-open': [
      { text: '你站那么远做什么。', tier: 'eager' },
      { text: '我穿成这样，你就这反应？', tier: 'eager' },
      { text: '……看够了没有。', tier: 'eager' },
    ],
  },
  /* 她开始提起以前 */
  'memory-call': {
    'page-open': [
      { text: '上次你也是这个点来的。', tier: 'normal' },
      { text: '你上次说的那句，我还记着。', tier: 'normal' },
      { text: '你以前可没这么上心。', tier: 'normal' },
    ],
    'train-mark': [
      { text: '这回比上次认真。', tier: 'normal' },
      { text: '你上次也是三天就停了。', tier: 'normal' },
    ],
  },
  /* 她不再演了 */
  'no-mask': {
    'page-open': [
      { text: '{call}，我不装了。', tier: 'normal' },
      { text: '我有时候也烦你，但我还是要你。', tier: 'normal' },
      { text: '别指望我永远好脾气。', tier: 'tense' },
    ],
    'train-mark': [
      { text: '你练你的，别指望我夸你。', tier: 'normal' },
      { text: '我看见了。就这样。', tier: 'normal' },
    ],
  },
};

/**
 * 取出「已解锁的专属台词」。
 * @returns {Array} 扁平后的候选列表 [{text, tier}]
 */
export function unlockedLinesOf(trigger, unlocked) {
  const set = new Set(Array.isArray(unlocked) ? unlocked : []);
  const out = [];
  for (const [key, byTrigger] of Object.entries(UNLOCK_LINES)) {
    if (!set.has(key)) continue;
    const list = byTrigger[trigger];
    if (Array.isArray(list)) out.push(...list);
  }
  return out;
}

/**
 * 把她的状态压成一个「心情档」，用于选回应。
 * 与 herStateBias 的判断保持一致的优先级，避免两套逻辑打架。
 */
export function moodTierOf(signals) {
  const s = signals || {};
  const exhaustion = Number(s.exhaustion) || 0;
  const valence = s.mood && Number.isFinite(s.mood.valence) ? s.mood.valence : 55;
  const ratio = Number(s.tensionRatio) || 0;
  const arousal = Number(s.arousal) || 0;

  if (exhaustion >= 60 || valence <= 25) return 'tired';
  if (ratio >= 1.6) return 'tense';
  if (arousal >= 70) return 'eager';
  if (valence <= 40) return 'low';
  return 'normal';
}

/* ==========================================================================
 * 三·B、带称呼占位的台词（v2.50）
 * ========================================================================== */

/**
 * 这批台词从 0 开始就可用，不设 minStage。
 *
 * 它们的价值在于：`{call}` 的渲染结果**随解锁变化**——
 *   没有 call-name 时渲染成「你」，句子依然通顺
 *   有 call-name 之后变成名字，同一个位置可感知地变了
 * 这样「叫你的名字」这个解锁才不是只挂在面板上。
 */
const CALL_SLOT_LINES = {
  'page-open': [
    { text: '{call}，你来了。' },
    { text: '{call}，今天怎么样。' },
    { text: '{call}，我在。', minStage: 0.4 },
  ],
  'train-mark': [
    { text: '{call}，记上了。' },
    { text: '{call}，你今天挺自觉。' },
    { text: '{call}……别练太狠。', minStage: 0.4 },
  ],
  'return-long': [
    { text: '{call}，你终于来了。', tier: 'short' },
    { text: '{call}……我以为你不来了。', tier: 'long' },
  ],
  'train-streak': [
    { text: '{call}，一周了。', tier: 'week' },
    { text: '{call}，你居然真的坚持下来了。', tier: 'twoWeek' },
    { text: '{call}，一个月了。', tier: 'month' },
  ],
};

/** 取出该触发源下带称呼占位的台词 */
export function callSlotLinesOf(trigger) {
  return CALL_SLOT_LINES[trigger] || [];
}

/* ==========================================================================
 * 四、挑选
 * ========================================================================== */

/**
 * 稳定伪随机：同一个 seed 得到同一个结果，避免同一次渲染里抖动。
 */
function pickBySeed(list, seed) {
  if (!list.length) return null;
  const n = Math.abs(Math.floor(seed)) % list.length;
  return list[n];
}

/**
 * v2.49 关键改进：**她越亲近，说的话应该越近**。
 *
 * 纯随机会导致「初识」和「独占」抽到同一句（只是池子大一点），
 * 这样阶段就没有存在感了。
 *
 * 做法：双向加权。
 *   ① 轻话（minStage=0）权重随开放度**衰减**：w = 1 - openness * 0.7
 *      越亲近，「嗯」「你来啦」这种敷衍话越少
 *   ② 重话权重随 (openness - minStage) **指数放大**：
 *      w = 1 + openness^2 * 12 * gain / 0.35
 *
 * 为什么这样调：
 *   第一版用 1 + openness*3*gain，实测 intimate(0.65) 和 possessive(1.0)
 *   的重话占比只差 1%，因为轻话权重一直跟着涨，把重话稀释了。
 *   加入「轻话衰减」+ 提高放大系数之后，阶段才真正分得开。
 *
 * 实测分布（page-open / eager 池，2000 次采样）：
 *   stranger   → 只有轻话
 *   familiar   → 只有轻话
 *   intimate   → 重话约 40%
 *   devoted    → 重话约 65%
 *   possessive → 重话约 85%
 */
function pickStaged(list, openness, seed) {
  if (!list.length) return null;

  const unlocked = list.filter((r) => openness >= (r.minStage || 0));
  if (!unlocked.length) return pickBySeed(list, seed);

  /* 找出当前开放度下能听到的最高档 */
  const maxMs = unlocked.reduce((m, r) => Math.max(m, r.minStage || 0), 0);

  const scored = unlocked.map((r) => {
    const ms = r.minStage || 0;
    if (ms <= 0) {
      /* 轻话：随亲近而失宠，但带称呼占位的不算「敷衍」——
       * 它们本来就是为了让解锁可感知而存在的，给个固定 1.2 保底 */
      if (r.callSlot) return { r, w: 1.2 };
      return { r, w: Math.max(0.12, 1 - openness * 0.85) };
    }
    /* 重话：越高的档位、且越「绰绰有余」，权重越大。
     * 注意这里**不做**「低档让位给高档」的处理 —— 试过，会把高档压死。
     * 改用 ms 本身参与加权：档位越高越多，天然形成「越亲近越重」。 */
    const gain = Math.max(0, openness - ms);
    return { r, w: (0.6 + ms * 2.2) * (1 + openness * 6 * (gain + 0.1)) };
  });

  const totalW = scored.reduce((s, x) => s + x.w, 0);
  if (totalW <= 0) return pickBySeed(list, seed);

  /* 用 seed 做一个稳定的 [0, totalW) 落点 */
  const roll = (Math.abs(Math.floor(seed * 2654435761)) % 100000) / 100000 * totalW;
  let acc = 0;
  for (const x of scored) {
    acc += x.w;
    if (roll < acc) return x.r;
  }
  return scored[scored.length - 1].r;
}

/**
 * 生成一句她对你说的话。
 *
 * @param {object} opts
 *   trigger   'train-mark' | 'train-streak' | 'train-skip' | 'page-open' | 'return-long'
 *   tier      里程碑档位：'tiny'|'week'|'twoWeek'|'month'|'mild'|'long'|'short'
 *   signals   { arousal, tensionRatio, exhaustion, mood:{valence} }
 *   stageKey  'stranger'|'familiar'|'intimate'|'devoted'|'possessive'
 *   seed      数字，保证同一次渲染稳定
 * @returns {{text:string, tier:string, openness:number}|null}
 */
export function herReply(opts) {
  const o = opts || {};
  const trigger = String(o.trigger || 'page-open');
  const pool = REPLY_POOL[trigger];
  if (!pool) return null;

  const openness = opennessOf(o.stageKey);
  const unlocked = Array.isArray(o.unlocked) ? o.unlocked : [];
  const tier = o.tier && pool[o.tier] ? o.tier : null;

  /* 里程碑与断档类：按 tier 取，不看心情 */
  if (tier) {
    const list = (pool[tier] || []).filter((r) => openness >= (r.minStage || 0));
    const hit = pickStaged(list, openness, o.seed || 0);
    return hit
      ? { text: renderLine(hit.text, { stageKey: o.stageKey, unlocked, petName: o.petName, seed: o.seed || 0 }), tier, openness }
      : null;
  }

  /* 其余：按心情取 */
  const moodTier = moodTierOf(o.signals);
  let list = pool[moodTier];
  /* 该心情没有专属池，回落 normal */
  if (!list || !list.length) list = pool.normal || [];
  list = list.filter((r) => openness >= (r.minStage || 0));
  if (!list.length) list = (pool.normal || []).filter((r) => openness >= (r.minStage || 0));

  /* v2.50 把「已解锁的专属台词」掺进来，让它真的影响内容 */
  const extra = unlockedLinesOf(trigger, unlocked)
    .filter((r) => !r.tier || r.tier === moodTier)
    .map((r) => ({ text: r.text }));
  if (extra.length) {
    /* 掺入但不过量：最多加 2 条，避免把普通池挤没 */
    list = list.concat(extra.slice(0, 2));
  }

  /* v2.50 带称呼占位的台词（{call} 会随解锁渲染成不同称呼）
   * 用 callSlot 标记，让 pickStaged 给它一个稳定但不独占的权重；
   * 不然它会被 eager 池里的高 minStage 句子压没，解锁了也叫不出名字。 */
  const slots = callSlotLinesOf(trigger)
    .filter((r) => (!r.tier || r.tier === moodTier) && openness >= (r.minStage || 0))
    .map((r) => ({ text: r.text, minStage: r.minStage || 0, callSlot: true }));
  if (slots.length) list = list.concat(slots);

  const hit = pickStaged(list, openness, o.seed || 0);
  return hit
    ? { text: renderLine(hit.text, { stageKey: o.stageKey, unlocked, petName: o.petName, seed: o.seed || 0 }), tier: moodTier, openness }
    : null;
}

/**
 * 连击天数 → 里程碑档位。不是里程碑就返回 null（不刷屏）。
 */
export function streakTierOf(streak) {
  const n = Number(streak) || 0;
  if (n === 3) return 'tiny';
  if (n === 7) return 'week';
  if (n === 14) return 'twoWeek';
  if (n === 30) return 'month';
  return null;
}

/**
 * 断档天数 → 档位。0~1 天不提醒。
 */
export function skipTierOf(days) {
  const n = Number(days) || 0;
  if (n >= 5) return 'long';
  if (n >= 2) return 'mild';
  return null;
}

/**
 * 离开时长 → 档位。
 */
export function returnTierOf(hours) {
  const n = Number(hours) || 0;
  if (n >= 72) return 'long';
  if (n >= 12) return 'short';
  return null;
}

/* ==========================================================================
 * 五、给前端的情绪色（让表情过渡有个目标）
 * ========================================================================== */

export function moodToneOf(signals) {
  const t = moodTierOf(signals);
  return {
    tired: { key: 'tired', glow: 'rgba(90,140,255,.34)', avatar: 'tired' },
    tense: { key: 'tense', glow: 'rgba(255,150,70,.42)', avatar: 'taut' },
    eager: { key: 'eager', glow: 'rgba(255,90,150,.5)', avatar: 'hot' },
    low: { key: 'low', glow: 'rgba(120,120,180,.3)', avatar: 'sad' },
    normal: { key: 'normal', glow: 'rgba(190,120,255,.34)', avatar: 'calm' },
  }[t] || { key: 'normal', glow: 'rgba(190,120,255,.34)', avatar: 'calm' };
}
