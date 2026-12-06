/**
 * lib/game-streak.js —— v2.12 游戏联动系统
 *
 * 主人要求：「游戏联动：连续赢有连击奖励，连续输有翻盘机会」
 *
 * 设计：
 *   1. 连击（streak）：连续赢次数累积，每次赢的奖励倍率递增
 *   2. 翻盘（comeback）：连输到一定次数，下一次赢的奖励翻倍
 *   3. 代币互通：赢游戏也给代币（与每日任务共用同一个池）
 *
 * 状态存放在 state 里：
 *   gameWinStreak    当前连赢次数
 *   gameLoseStreak   当前连输次数
 *   gameBestStreak   历史最高连赢
 *   gameTotalWins    累计赢
 *   gameTotalLosses  累计输
 *   gameCombackUsed  本次翻盘是否已触发
 */

/* ==========================================================================
 * 一、连击规则
 * ========================================================================== */

/** 连赢达到几场开始加成 */
export const STREAK_THRESHOLD = 2;

/**
 * 连赢的奖励倍率。
 * 2 连 → 1.2x，3 连 → 1.5x，4 连 → 1.8x，5 连以上 → 2x
 */
export function streakMultiplier(streak) {
  const n = Math.max(0, Number(streak) || 0);
  if (n < STREAK_THRESHOLD) return 1;
  if (n >= 5) return 2;
  if (n === 4) return 1.8;
  if (n === 3) return 1.5;
  return 1.2;
}

/** 连输几场后获得翻盘机会 */
export const COMEBACK_THRESHOLD = 3;

/** 翻盘奖励倍率 */
export const COMEBACK_MULTIPLIER = 2.5;

/**
 * 算一次游戏的结果对状态的影响。
 *
 * @param {object} st   state（会被原地修改）
 * @param {boolean} win 这次赢了没有
 * @returns {object} { streak, multiplier, comeback, tokens, bonusDesc }
 */
export function applyGameResult(st, win) {
  if (!st || typeof st !== 'object') return { streak: 0, multiplier: 1, comeback: false, tokens: 0, bonusDesc: '' };

  const prevWin = Math.max(0, Number(st.gameWinStreak) || 0);
  const prevLose = Math.max(0, Number(st.gameLoseStreak) || 0);

  /* ---------- 输了 ---------- */
  if (!win) {
    st.gameWinStreak = 0;
    st.gameLoseStreak = prevLose + 1;
    st.gameTotalLosses = (Number(st.gameTotalLosses) || 0) + 1;

    const next = st.gameLoseStreak;
    return {
      streak: 0,
      loseStreak: next,
      multiplier: 1,
      comeback: next >= COMEBACK_THRESHOLD,
      tokens: 0,
      bonusDesc: next >= COMEBACK_THRESHOLD
        ? `连输 ${next} 场，下次赢的奖励 ×${COMEBACK_MULTIPLIER}`
        : '',
    };
  }

  /* ---------- 赢了 ---------- */
  st.gameWinStreak = prevWin + 1;
  st.gameLoseStreak = 0;
  st.gameTotalWins = (Number(st.gameTotalWins) || 0) + 1;
  st.gameBestStreak = Math.max(Number(st.gameBestStreak) || 0, st.gameWinStreak);

  const streak = st.gameWinStreak;
  const streakMul = streakMultiplier(streak);

  /* 翻盘：连输够了之后的第一次赢 */
  const isComeback = prevLose >= COMEBACK_THRESHOLD;
  const mul = isComeback ? streakMul * COMEBACK_MULTIPLIER : streakMul;

  /* 基础代币：赢一次给 12，再乘倍率 */
  const baseTokens = 12;
  const tokens = Math.round(baseTokens * mul);

  st.questTokens = (Number(st.questTokens) || 0) + tokens;

  const parts = [];
  if (streak >= STREAK_THRESHOLD) parts.push(`${streak} 连赢 ×${streakMul}`);
  if (isComeback) parts.push(`翻盘 ×${COMEBACK_MULTIPLIER}`);

  return {
    streak,
    loseStreak: 0,
    multiplier: mul,
    comeback: isComeback,
    tokens,
    bonusDesc: parts.length
      ? `${parts.join('，')} → +${tokens} 代币`
      : `+${tokens} 代币`,
  };
}

/* ==========================================================================
 * 二、给 UI 的状态摘要
 * ========================================================================== */

/** 生成给前端的连击状态 */
export function streakState(st) {
  const win = Math.max(0, Number(st && st.gameWinStreak) || 0);
  const lose = Math.max(0, Number(st && st.gameLoseStreak) || 0);
  const best = Math.max(0, Number(st && st.gameBestStreak) || 0);

  return {
    winStreak: win,
    loseStreak: lose,
    bestStreak: best,
    totalWins: Math.max(0, Number(st && st.gameTotalWins) || 0),
    totalLosses: Math.max(0, Number(st && st.gameTotalLosses) || 0),
    /* 当前如果赢，能拿多少倍 */
    currentMultiplier: streakMultiplier(win),
    /* 是否处于翻盘状态 */
    comebackReady: lose >= COMEBACK_THRESHOLD,
    comebackMultiplier: COMEBACK_MULTIPLIER,
    /* 距离下一次加成还差几场 */
    toNextBonus: win < STREAK_THRESHOLD ? STREAK_THRESHOLD - win : 0,
  };
}

/* ==========================================================================
 * 三、连击文案（赢了之后她说什么）
 * ========================================================================== */

export const STREAK_LINES = {
  1: ['「运气好而已。」她撇了撇嘴。', '「再来一局。」她不服气。'],
  2: ['「你运气真好。」她盯着牌面看了很久。', '「…不算，再来。」'],
  3: ['「你是不是作弊了。」她凑近了看你的手。', '「三局了。我不信。」'],
  4: ['「…我认输。」她把牌一推，但嘴角在笑。', '「你今天有点不对劲。」'],
  5: ['「算了，」她叹了口气，「你厉害。」', '「我服了。真的。」'],
};

export const COMEBACK_LINES = [
  '「连输这么多把了？」她语气软下来，「这把算我让你。」',
  '「…要不我们换个游戏。」她有点不好意思。',
  '「你这把赢了我就答应你一件事。」她说得很认真。',
];

/** 挑一句连击文案 */
export function pickStreakLine(streak, roll = Math.random()) {
  const n = Math.min(5, Math.max(1, Number(streak) || 1));
  const arr = STREAK_LINES[n] || STREAK_LINES[1];
  return arr[Math.floor(roll * arr.length)] || arr[0];
}

/** 挑一句翻盘文案 */
export function pickComebackLine(roll = Math.random()) {
  return COMEBACK_LINES[Math.floor(roll * COMEBACK_LINES.length)] || COMEBACK_LINES[0];
}

/* ==========================================================================
 * 四、v2.24 游戏反馈：她的态度 + 按游玩次数排序
 * ========================================================================== */

/**
 * 一局游戏结束后「她的态度」——赢输不再只吐代币，她会有反应。
 * 返回 { text, effect:{valence,affection} }，text 写进事件与结算卡，effect 施加到心情。
 *
 * @param {boolean} win 赢了吗
 * @param {object} r finalizeGame 的结果 { streak, comeback, loseStreak }
 */
export function reactionAttitude(win, r = {}) {
  const streak = Math.max(0, Number(r.streak) || 0);
  const loseStreak = Math.max(0, Number(r.loseStreak) || 0);
  const comeback = !!r.comeback;

  if (win) {
    if (comeback) {
      return { text: '「居然翻盘了…」她眼睛一亮，主动凑近了些。', effect: { valence: 10, affection: 6 } };
    }
    if (streak >= 3) {
      return { text: '「又是你赢。」她把脸埋进手臂里，耳朵却红了。', effect: { valence: 8, affection: 5 } };
    }
    if (streak === 2) {
      return { text: '「有点意思。」她盯着你，嘴角压不下去。', effect: { valence: 6, affection: 3 } };
    }
    return { text: '她笑了一下，把赢来的代币推到你面前。', effect: { valence: 4, affection: 2 } };
  }
  if (loseStreak >= 3) {
    return { text: '「连输这么多…」她有点不忍心，声音软了下来。', effect: { valence: -2, affection: 4 } };
  }
  return { text: '「这局算我的。」她挑了下眉，没真得意。', effect: { valence: -3, affection: 1 } };
}

/**
 * 按游玩次数给游戏排序：玩得多的排前面，喜欢的更好找。
 * 次数相同保持原顺序（稳定排序）；没玩过（0 次）的沉到后面。
 *
 * @param {Array<[string, any]>} games [[key, label], ...] 原始顺序
 * @param {object} plays { key: 次数 }
 * @returns {Array} 排序后的数组，元素带 { key, label, plays }
 */
export function sortGamesByPlays(games = [], plays = {}) {
  const p = plays && typeof plays === 'object' && !Array.isArray(plays) ? plays : {};
  return games
    .map((g, i) => ({ key: g[0], label: g[1], plays: Math.max(0, Number(p[g[0]]) || 0), _i: i }))
    .sort((a, b) => (b.plays - a.plays) || (a._i - b._i))
    .map(({ key, label, plays: n }) => ({ key, label, plays: n }));
}
