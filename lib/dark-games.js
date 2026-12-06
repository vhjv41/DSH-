/**
 * lib/dark-games.js —— v2.18 心情层面的三个新玩法
 *
 * 主人要求：「恶魔轮盘、猜牌游戏、博弈论，让心情层面更开放」
 *
 * 设计思路：这三个游戏的共同点是**心理博弈**，不是纯运气。
 * 它们制造的不是「输赢」，而是「不确定性带来的紧张」——
 * 这正是「心情层面更开放」的意思：让她在不确定中暴露真实反应。
 */

/* ==========================================================================
 * 一、恶魔轮盘（Devil's Roulette）
 *
 * 参考《恶魔轮盘》的设计：一把左轮，装若干空包弹与实弹，
 * 双方轮流对自己或对方开枪。中了实弹掉一条命。
 *
 * 关键：**抽到哪里是随机的，但「对谁开」是决策**。
 * 玩家可以根据已知信息推断剩余弹药，做出风险决策。
 * ========================================================================== */

/**
 * 开一局恶魔轮盘。
 * @param {object} opt { lives, live, blank }
 */
export function startDevilsRoulette(opt = {}) {
  const lives = Math.max(1, Math.min(6, Number(opt.lives) || 3));
  const liveCount = Math.max(1, Math.min(6, Number(opt.live) || 2));
  const blankCount = Math.max(1, Math.min(6, Number(opt.blank) || 3));

  /* 装弹：实弹 + 空包弹，洗牌
   *
   * v2.22 新增 opt.shells：直接指定弹匣顺序（测试用，或做「剧情模式」）。
   * 传了就完全按给定顺序，不再洗牌——确定性是测试可靠性的前提。
   * 校验：只接受 'live' / 'blank'，其它一律丢弃；空数组退回随机装弹。 */
  let shells;
  if (Array.isArray(opt.shells) && opt.shells.length) {
    shells = opt.shells.filter((s) => s === 'live' || s === 'blank');
    if (!shells.length) shells = null;
  }
  if (!shells) {
    shells = [];
    for (let i = 0; i < liveCount; i += 1) shells.push('live');
    for (let i = 0; i < blankCount; i += 1) shells.push('blank');
    for (let i = shells.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shells[i], shells[j]] = [shells[j], shells[i]];
    }
  }

  return {
    id: 'dr-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
    shells,
    /* 当前已知的弹药统计（玩家可见） */
    knownLive: liveCount,
    knownBlank: blankCount,
    playerLives: lives,
    dealerLives: lives,
    turn: 'player',          // player | dealer
    finished: false,
    winner: null,
    log: [],
    /* 回合数 */
    rounds: 0,
  };
}

/**
 * 当前剩余弹药的概率（给 UI 显示「下一发是实弹的概率」）。
 */
export function rouletteOdds(session) {
  if (!session || !session.shells || !session.shells.length) {
    return { live: 0, blank: 0, liveChance: 0, blankChance: 0, remaining: 0 };
  }
  const live = session.shells.filter((s) => s === 'live').length;
  const blank = session.shells.filter((s) => s === 'blank').length;
  const total = live + blank;
  return {
    live, blank, remaining: total,
    liveChance: total ? Math.round((live / total) * 100) : 0,
    blankChance: total ? Math.round((blank / total) * 100) : 0,
  };
}

/**
 * 玩家开枪。
 * @param {object} session
 * @param {string} target 'self' | 'dealer'
 */
export function rouletteShoot(session, target) {
  if (!session || session.finished) return { ok: false, error: 'already-finished' };
  if (session.turn !== 'player') return { ok: false, error: 'not-your-turn' };
  if (!session.shells.length) return { ok: false, error: 'no-shells' };

  const shot = session.shells.shift();
  const isLive = shot === 'live';
  const hitSelf = target === 'self';
  const victim = hitSelf ? 'player' : 'dealer';

  let damage = 0;
  if (isLive) {
    damage = 1;
    if (victim === 'player') session.playerLives -= 1;
    else session.dealerLives -= 1;
  }

  session.rounds += 1;
  session.log.push({ by: 'player', target, shot, damage });

  /* 判定结束 */
  if (session.playerLives <= 0) {
    session.finished = true;
    session.winner = 'dealer';
  } else if (session.dealerLives <= 0) {
    session.finished = true;
    session.winner = 'player';
  }

  /* 空包弹打自己 → 额外一回合（恶魔轮盘的经典规则） */
  let extraTurn = false;
  if (!session.finished) {
    if (isLive) {
      session.turn = 'dealer';
    } else if (hitSelf) {
      extraTurn = true;   // 空包打自己，继续自己的回合
      session.turn = 'player';
    } else {
      session.turn = 'dealer';
    }
  }

  return {
    ok: true,
    shot,
    isLive,
    target,
    damage,
    playerLives: session.playerLives,
    dealerLives: session.dealerLives,
    extraTurn,
    finished: session.finished,
    winner: session.winner,
    odds: rouletteOdds(session),
    reload: session.shells.length === 0,
  };
}

/**
 * 庄家（她）开枪。AI 决策：
 *   - 实弹概率高 → 打玩家
 *   - 空包概率高 → 打自己（争取额外回合）
 *   - 濒死时更保守
 */
export function rouletteDealerTurn(session) {
  if (!session || session.finished) return { ok: false, error: 'already-finished' };
  if (session.turn !== 'dealer') return { ok: false, error: 'not-dealer-turn' };
  if (!session.shells.length) return { ok: false, error: 'no-shells' };

  const odds = rouletteOdds(session);
  let target;
  /* 实弹概率 > 55% → 打玩家（大概率造成伤害） */
  if (odds.liveChance > 55) target = 'player';
  /* 空包概率 > 55% → 打自己（争取额外回合） */
  else if (odds.blankChance > 55) target = 'self';
  /* 五五开时看她自己的血量：血少就更保守（打自己赌空包） */
  else target = session.dealerLives <= 1 ? 'self' : 'player';

  const shot = session.shells.shift();
  const isLive = shot === 'live';
  const hitSelf = target === 'self';
  const victim = hitSelf ? 'dealer' : 'player';

  let damage = 0;
  if (isLive) {
    damage = 1;
    if (victim === 'player') session.playerLives -= 1;
    else session.dealerLives -= 1;
  }

  session.rounds += 1;
  session.log.push({ by: 'dealer', target, shot, damage });

  if (session.playerLives <= 0) {
    session.finished = true;
    session.winner = 'dealer';
  } else if (session.dealerLives <= 0) {
    session.finished = true;
    session.winner = 'player';
  }

  let extraTurn = false;
  if (!session.finished) {
    if (isLive) session.turn = 'player';
    else if (hitSelf) { extraTurn = true; session.turn = 'dealer'; }
    else session.turn = 'player';
  }

  return {
    ok: true,
    shot,
    isLive,
    target,
    damage,
    playerLives: session.playerLives,
    dealerLives: session.dealerLives,
    extraTurn,
    finished: session.finished,
    winner: session.winner,
    odds: rouletteOdds(session),
    reload: session.shells.length === 0,
  };
}

/** 重新装弹（弹匣打空时） */
export function rouletteReload(session) {
  if (!session) return { ok: false, error: 'no-session' };
  const liveCount = 1 + Math.floor(Math.random() * 3);
  const blankCount = 1 + Math.floor(Math.random() * 3);
  const shells = [];
  for (let i = 0; i < liveCount; i += 1) shells.push('live');
  for (let i = 0; i < blankCount; i += 1) shells.push('blank');
  for (let i = shells.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shells[i], shells[j]] = [shells[j], shells[i]];
  }
  session.shells = shells;
  return { ok: true, odds: rouletteOdds(session) };
}

/* ==========================================================================
 * 二、猜牌（Guess the Card）
 *
 * 她心里想一张牌，你给几个线索，越少线索猜中奖励越高。
 * 关键：这是「信息博弈」——你在用有限的提问换取信息，
 * 但每次提问都让她暴露更多。
 * ========================================================================== */

/** 四种花色 + 13 个点数 */
const SUITS = ['♠', '♥', '♣', '♦'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function startGuessCard() {
  const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
  const rank = RANKS[Math.floor(Math.random() * RANKS.length)];
  return {
    id: 'gc-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
    target: { suit, rank },
    guesses: [],
    hintsUsed: 0,
    maxHints: 3,
    finished: false,
    win: null,
    /* 可用的线索类型 */
    hints: ['颜色', '大小', '花色', '奇偶'],
    usedHints: [],
  };
}

/**
 * 请求一个线索。
 * @param {object} session
 * @param {string} type 颜色|大小|花色|奇偶
 */
export function cardHint(session, type) {
  if (!session || session.finished) return { ok: false, error: 'already-finished' };
  if (session.hintsUsed >= session.maxHints) return { ok: false, error: 'no-hints-left' };
  if (session.usedHints.indexOf(type) >= 0) return { ok: false, error: 'hint-used' };

  const { suit, rank } = session.target;
  const isRed = suit === '♥' || suit === '♦';
  const rankIdx = RANKS.indexOf(rank);
  let text = '';

  if (type === '颜色') {
    text = isRed ? '这张牌是红色的' : '这张牌是黑色的';
  } else if (type === '大小') {
    text = rankIdx >= RANKS.indexOf('7') ? '这张牌是 7 或更大' : '这张牌比 7 小';
  } else if (type === '花色') {
    text = `这张牌的花色是 ${suit}`;
  } else if (type === '奇偶') {
    /* A=1, J=11, Q=12, K=13 */
    const num = rank === 'A' ? 1 : rank === 'J' ? 11 : rank === 'Q' ? 12 : rank === 'K' ? 13 : parseInt(rank, 10);
    text = num % 2 === 0 ? '这张牌的点数是偶数' : '这张牌的点数是奇数';
  } else {
    return { ok: false, error: 'bad-hint' };
  }

  session.hintsUsed += 1;
  session.usedHints.push(type);

  return {
    ok: true,
    hint: text,
    hintsUsed: session.hintsUsed,
    hintsLeft: session.maxHints - session.hintsUsed,
  };
}

/**
 * 提交猜测。
 * @param {object} session
 * @param {string} suit
 * @param {string} rank
 */
export function guessCard(session, suit, rank) {
  if (!session || session.finished) return { ok: false, error: 'already-finished' };
  if (SUITS.indexOf(suit) < 0 || RANKS.indexOf(rank) < 0) {
    return { ok: false, error: 'bad-card' };
  }

  session.guesses.push({ suit, rank });
  const correct = session.target.suit === suit && session.target.rank === rank;

  if (correct) {
    session.finished = true;
    session.win = true;
    return {
      ok: true,
      correct: true,
      target: session.target,
      attempts: session.guesses.length,
      hintsUsed: session.hintsUsed,
      /* 奖励等级：线索越少、次数越少越高 */
      grade: session.hintsUsed === 0 && session.guesses.length === 1 ? 'S'
        : session.hintsUsed <= 1 && session.guesses.length <= 2 ? 'A'
          : session.hintsUsed <= 2 ? 'B' : 'C',
      finished: true,
    };
  }

  /* 猜错 5 次结束 */
  if (session.guesses.length >= 5) {
    session.finished = true;
    session.win = false;
    return {
      ok: true,
      correct: false,
      target: session.target,
      attempts: session.guesses.length,
      finished: true,
    };
  }

  return {
    ok: true,
    correct: false,
    attempts: session.guesses.length,
    guessesLeft: 5 - session.guesses.length,
    finished: false,
  };
}

/* ==========================================================================
 * 三、博弈论（Prisoner's Dilemma 变体）
 *
 * 双方各选「信任」或「背叛」，按矩阵结算。
 * 关键：这里没有运气，只有**你对她的判断**。
 * 累计多局，看能否建立「互信」。
 * ========================================================================== */

/**
 * 支付矩阵（player 得分, dealer 得分）
 *            她信任      她背叛
 * 你 信任     +3, +3     -2, +5
 * 你 背叛     +5, -2     +0, +0
 */
export const PAYOFF = {
  trust_trust: { p: 3, d: 3 },      // 都信任：双赢
  trust_betray: { p: -2, d: 5 },    // 我信她叛：我亏
  betray_trust: { p: 5, d: -2 },    // 我叛她信：我赚
  betray_betray: { p: 0, d: 0 },    // 都背叛：双输
};

export function startDilemma(rounds = 5) {
  return {
    id: 'gt-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
    totalRounds: Math.max(3, Math.min(10, Number(rounds) || 5)),
    currentRound: 0,
    history: [],          // [{ player, dealer, payoff }]
    playerScore: 0,
    dealerScore: 0,
    finished: false,
    /* 她的「性格」：影响她的策略 */
    personality: Math.random() < 0.5 ? 'kind' : 'cautious',
    /* 她是否记住你上局的选择 */
    memory: null,
  };
}

/**
 * 她（AI）的决策。
 * kind：倾向于信任，但被骗过之后会报复
 * cautious：先信任一次，之后模仿你的上一次选择
 */
function dealerDecide(session) {
  const last = session.history.length ? session.history[session.history.length - 1] : null;

  if (session.personality === 'kind') {
    /* 善良型：70% 信任；被骗过之后降到 30% */
    const betrayed = last && last.player === 'betray';
    const trustChance = betrayed ? 0.3 : 0.7;
    return Math.random() < trustChance ? 'trust' : 'betray';
  }

  /* 谨慎型：第一局信任，之后模仿你上局 */
  if (!last) return 'trust';
  return last.player;
}

/**
 * 玩家选择。
 * @param {object} session
 * @param {string} choice 'trust' | 'betray'
 */
export function playDilemmaRound(session, choice) {
  if (!session || session.finished) return { ok: false, error: 'already-finished' };
  if (choice !== 'trust' && choice !== 'betray') return { ok: false, error: 'bad-choice' };

  const dealerChoice = dealerDecide(session);
  const key = `${choice}_${dealerChoice}`;
  const payoff = PAYOFF[key] || { p: 0, d: 0 };

  session.playerScore += payoff.p;
  session.dealerScore += payoff.d;
  session.currentRound += 1;
  session.history.push({
    player: choice,
    dealer: dealerChoice,
    payoff,
    round: session.currentRound,
  });

  if (session.currentRound >= session.totalRounds) {
    session.finished = true;
  }

  return {
    ok: true,
    player: choice,
    dealer: dealerChoice,
    payoff,
    playerScore: session.playerScore,
    dealerScore: session.dealerScore,
    round: session.currentRound,
    totalRounds: session.totalRounds,
    finished: session.finished,
    /* 终局评价 */
    verdict: session.finished ? judgeDilemma(session) : null,
  };
}

/** 终局评价：看整局的合作率与最终分数 */
function judgeDilemma(session) {
  const h = session.history;
  const playerTrust = h.filter((x) => x.player === 'trust').length;
  const dealerTrust = h.filter((x) => x.dealer === 'trust').length;
  const bothTrust = h.filter((x) => x.player === 'trust' && x.dealer === 'trust').length;

  const total = h.length || 1;
  const coopRate = bothTrust / total;

  if (coopRate >= 0.8) return { key: 'harmony', label: '默契', desc: '你们几乎全程互信。' };
  if (coopRate >= 0.5) return { key: 'balanced', label: '试探', desc: '互相试探过，但没散。' };
  if (playerTrust / total > 0.7 && dealerTrust / total < 0.4) {
    return { key: 'exploited', label: '你被辜负', desc: '你一直在信她，她一直在算计。' };
  }
  if (playerTrust / total < 0.4 && dealerTrust / total > 0.7) {
    return { key: 'guilt', label: '她一直在等你', desc: '她信了你很多次，你没接住。' };
  }
  return { key: 'cold', label: '冷淡', desc: '你们两个都在防着对方。' };
}

/* ==========================================================================
 * 四、结算奖励（三个游戏的共用接口）
 * ========================================================================== */

/** 恶魔轮盘赢了给什么 */
export function rouletteReward(win, rounds) {
  if (win) {
    return {
      tokens: 15 + Math.max(0, 10 - rounds) * 2,   // 越快赢越多
      valence: 14, affection: 6, tension: -6,
      desc: '她输了。她把枪放下：「…你运气真好。」',
    };
  }
  return {
    tokens: 4,
    valence: -4, tension: 8,
    desc: '她赢了。她笑了：「恶魔站我这边。」',
  };
}

/** 猜牌按等级给奖励 */
export function guessCardReward(grade) {
  const MAP = {
    S: { tokens: 30, valence: 18, affection: 10, desc: '一次猜中，还是零线索。她瞪大眼睛。' },
    A: { tokens: 20, valence: 14, affection: 7, desc: '几乎没费什么力气，她有点不服。' },
    B: { tokens: 12, valence: 10, affection: 5, desc: '猜到了，她松了口气。' },
    C: { tokens: 6, valence: 6, affection: 3, desc: '总算猜到了，线索用光了。' },
  };
  return MAP[grade] || MAP.C;
}

/** 博弈论按评价给奖励 */
export function dilemmaReward(verdict, playerScore, dealerScore) {
  const base = Math.max(0, playerScore) * 2;
  const V = {
    harmony: { tokens: base + 15, valence: 16, affection: 14, desc: '你们全程互信。这种默契比赢更值钱。' },
    balanced: { tokens: base + 8, valence: 10, affection: 7, desc: '互相试探过，但关系没散。' },
    exploited: { tokens: base, valence: -8, affection: -6, desc: '你一直在信她，她一直在算计。她不敢看你。' },
    guilt: { tokens: base + 5, valence: -10, affection: -10, desc: '她信了你很多次，你没接住。' },
    cold: { tokens: base, valence: -6, affection: -8, desc: '你们两个都在防着对方。房间里很安静。' },
  };
  return V[verdict && verdict.key] || V.cold;
}
