/**
 * lib/minigames.js —— v2.12 三个小游戏引擎（五子棋 / 记忆翻牌 / 数字猜谜）
 *
 * 设计原则（跟 lib/games.js 保持一致）：
 *   1. 全部本地判定，零 HTTP、零模型、零外部依赖
 *   2. 纯函数优先：棋盘判定 / AI 选点是纯函数，只有 session 是可变状态
 *   3. 状态全部显式挂在 session 对象上，方便存档 / 回放 / 前端渲染
 *   4. 失败一律返回 { ok:false, error:'...' }，不抛异常（前端好处理）
 *
 * 三局游戏：
 *   - 五子棋：15x15，玩家执黑先手，AI 执白（评分 + 贪心，不用 minimax）
 *   - 记忆翻牌：4x4，8 对，计步数
 *   - 数字猜谜：1~100，7 次机会，维护 low/high 区间
 */

/* ==========================================================================
 * 一、五子棋（Gomoku）
 * ========================================================================== */

/** 棋盘边长（15x15 标准棋盘） */
export const BOARD_SIZE = 15;
/** 格子状态：0 空 / 1 黑（玩家）/ 2 白（AI） */
export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;

/** 四个扫描方向：横 / 竖 / 撇(↘) / 捺(↙) */
const DIRECTIONS = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];

/* 评分档位。数值只用来比较大小，不参与任何外部计算。 */
const SC_FIVE = 100000;      // 成五
const SC_FOUR_OPEN = 10000;  // 活四（两端都空，堵不住）
const SC_FOUR = 4000;        // 冲四 / 眠四（再一手就成五，必须堵）
const SC_THREE_OPEN = 1000;  // 活三
const SC_THREE = 300;        // 眠三
const SC_TWO_OPEN = 100;     // 活二
const SC_TWO = 10;           // 眠二

function makeBoard(size = BOARD_SIZE) {
  const board = [];
  for (let y = 0; y < size; y += 1) {
    board.push(new Array(size).fill(EMPTY));
  }
  return board;
}

function inBoard(board, x, y) {
  if (!Array.isArray(board) || !board.length) return false;
  if (!Number.isInteger(x) || !Number.isInteger(y)) return false;
  if (y < 0 || y >= board.length) return false;
  const row = board[y];
  return Array.isArray(row) && x >= 0 && x < row.length;
}

/** 反色：1 ↔ 2 */
function otherPlayer(player) {
  return player === BLACK ? WHITE : BLACK;
}

/**
 * 判断「在 (x,y) 这个点落 player 子之后」是否连成 5 子（横 / 竖 / 两斜）。
 *
 * 注意：这里只看落子后的形态，**不校验** (x,y) 当前是不是空的 ——
 * 这样 AI 可以直接拿它当「这一手能不能赢」的探针用（空点也能问）。
 * 越界 / 非法入参一律返回 false，不抛异常。
 *
 * @param {number[][]} board 15x15 二维数组
 * @param {number} x 列
 * @param {number} y 行
 * @param {number} player 1 黑 / 2 白
 * @returns {boolean}
 */
export function checkWin(board, x, y, player) {
  if (!inBoard(board, x, y)) return false;
  if (player !== BLACK && player !== WHITE) return false;

  for (const [dx, dy] of DIRECTIONS) {
    let count = 1; // 落下的这一子本身
    // 正方向
    for (let k = 1; k <= 4; k += 1) {
      const nx = x + dx * k;
      const ny = y + dy * k;
      if (!inBoard(board, nx, ny) || board[ny][nx] !== player) break;
      count += 1;
    }
    // 反方向
    for (let k = 1; k <= 4; k += 1) {
      const nx = x - dx * k;
      const ny = y - dy * k;
      if (!inBoard(board, nx, ny) || board[ny][nx] !== player) break;
      count += 1;
    }
    if (count >= 5) return true;
  }
  return false;
}

/**
 * 把某个方向的 9 格（以候选点为中心，左右各 4 格）编码成字符串。
 * '1' = 己方（中心点按「己方」算，因为我们是假设自己落在这里）
 * '0' = 空位
 * '2' = 对方子 / 出界（都当成墙）
 *
 * 为什么取 9 格：任意一个跨过中心的 5 连窗口都落在 9 格之内，
 * 而 9 格里的每个 5 长窗口都必然包含中心格子 —— 正好够用且够快。
 */
function lineCode(board, x, y, dx, dy, player) {
  let s = '';
  for (let k = -4; k <= 4; k += 1) {
    if (k === 0) { s += '1'; continue; }
    const nx = x + dx * k;
    const ny = y + dy * k;
    if (!inBoard(board, nx, ny)) s += '2';
    else if (board[ny][nx] === player) s += '1';
    else if (board[ny][nx] === EMPTY) s += '0';
    else s += '2';
  }
  return s;
}

/**
 * 单方向评分。档位严格按「活三 > 眠三 > 活二」排序。
 * @param {string} line 9 字符的编码串
 * @returns {number}
 */
function dirScore(line) {
  let best = 0;
  let hasFour = false;
  let hasThree = false;
  let hasTwo = false;

  /* 逐个 5 长窗口扫。只认中心在窗口内的那些（i 取 0~4，中心固定是下标 4）——
   * 否则棋盘别处的成型棋型会被误算到这一个候选点头上。
   * 没有 '2'（没被堵）的窗口才算数。 */
  for (let i = 0; i <= 4; i += 1) {
    const w = line.slice(i, i + 5);
    if (w === '11111') return SC_FIVE;
    if (w.includes('2')) continue;
    let ones = 0;
    for (let j = 0; j < 5; j += 1) if (w[j] === '1') ones += 1;
    if (ones === 4) hasFour = true;
    else if (ones === 3) hasThree = true;
    else if (ones === 2) hasTwo = true;
  }

  // 活四：011110（两端都空，堵一边另一边还能成）
  if (line.includes('011110')) return SC_FOUR_OPEN;

  // 冲四 / 眠四：再一手就成五
  if (hasFour) best = Math.max(best, SC_FOUR);

  // 活三（含跳活三 010110 / 011010）
  if (
    line.includes('01110')
    || line.includes('010110')
    || line.includes('011010')
  ) {
    best = Math.max(best, SC_THREE_OPEN);
  }

  // 眠三：三子但两端被堵
  if (hasThree) best = Math.max(best, SC_THREE);

  // 活二：两子两边都有空
  if (
    line.includes('001100')
    || line.includes('00110')
    || line.includes('01100')
    || line.includes('0110')
  ) {
    best = Math.max(best, SC_TWO_OPEN);
  }

  // 眠二
  if (hasTwo) best = Math.max(best, SC_TWO);

  return best;
}

/**
 * 评估「player 落在 (x,y)」这一点的总分（四个方向求和）。
 * 多点同时形成威胁时会叠加 —— 双三 / 四三 天然比单威胁高分。
 * @returns {number}
 */
function scorePoint(board, x, y, player) {
  let total = 0;
  for (const [dx, dy] of DIRECTIONS) {
    total += dirScore(lineCode(board, x, y, dx, dy, player));
  }
  return total;
}

/**
 * AI 选点。
 *
 * 决策顺序（硬优先级，越前越先返回）：
 *   1. 自己这一手能成五   → 直接赢
 *   2. 玩家这一手能成五   → 必须堵（多个点里挑自己收益最高的那个）
 *   3. 评分贪心           → 进攻分 ×1.1 + 防守分 ×0.9 + 中心倾向
 *
 * 为什么用贪心不用 minimax：15x15 的分支太大，两三层 minimax 也下不过
 * 「评分 + 威胁优先级」这种结构化启发式，而且响应速度差一个数量级。
 *
 * @param {number[][]} board 棋盘
 * @param {number} aiPlayer AI 的子（默认白 2）
 * @param {number} humanPlayer 玩家的子（默认黑 1）
 * @returns {{x:number,y:number,p:number,reason:string,score:number}|null}
 */
export function aiPickMove(board, aiPlayer = WHITE, humanPlayer = BLACK) {
  if (!Array.isArray(board) || !board.length) return null;
  if (aiPlayer !== BLACK && aiPlayer !== WHITE) aiPlayer = WHITE;
  if (humanPlayer !== BLACK && humanPlayer !== WHITE) humanPlayer = otherPlayer(aiPlayer);
  if (humanPlayer === aiPlayer) humanPlayer = otherPlayer(aiPlayer);

  const size = board.length;
  const empties = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < board[y].length; x += 1) {
      if (board[y][x] === EMPTY) empties.push({ x, y });
    }
  }
  if (!empties.length) return null; // 棋盘满了

  // ---- 1. 能赢就赢 ----
  for (const pt of empties) {
    if (checkWin(board, pt.x, pt.y, aiPlayer)) {
      return { x: pt.x, y: pt.y, p: aiPlayer, reason: 'win', score: SC_FIVE };
    }
  }

  // ---- 2. 该堵就堵 ----
  let block = null;
  let blockScore = -1;
  for (const pt of empties) {
    if (!checkWin(board, pt.x, pt.y, humanPlayer)) continue;
    // 同样能堵的点里，挑自己顺手（进攻分更高）的那个
    const mine = scorePoint(board, pt.x, pt.y, aiPlayer);
    if (mine > blockScore) {
      blockScore = mine;
      block = pt;
    }
  }
  if (block) {
    return { x: block.x, y: block.y, p: aiPlayer, reason: 'block', score: blockScore };
  }

  // ---- 3. 评分贪心 ----
  const mid = (size - 1) / 2;
  let best = empties[0];
  let bestTotal = -Infinity;
  for (const pt of empties) {
    const atk = scorePoint(board, pt.x, pt.y, aiPlayer);
    const def = scorePoint(board, pt.x, pt.y, humanPlayer);
    // 中心倾向只做细微的平局偏置，量级远小于任何一档棋型分差
    const centerBias = (mid - Math.abs(pt.x - mid)) + (mid - Math.abs(pt.y - mid));
    const total = atk * 1.1 + def * 0.9 + centerBias * 0.5;
    if (total > bestTotal) {
      bestTotal = total;
      best = pt;
    }
  }
  return { x: best.x, y: best.y, p: aiPlayer, reason: 'score', score: bestTotal };
}

/** 棋盘是否已经下满（用于判平局） */
function isBoardFull(board) {
  for (let y = 0; y < board.length; y += 1) {
    for (let x = 0; x < board[y].length; x += 1) {
      if (board[y][x] === EMPTY) return false;
    }
  }
  return true;
}

/**
 * 开一局五子棋。玩家执黑先手。
 * @returns {object} session
 */
export function startGomoku() {
  return {
    id: `gmk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    board: makeBoard(BOARD_SIZE),
    turn: BLACK,
    finished: false,
    winner: null, // 0 = 平局，1 = 玩家，2 = AI
    moves: [],    // [{x,y,p}]
  };
}

/**
 * 玩家落子（黑），落完立刻让 AI 回一手（白）。
 *
 * 返回的 aiMove 是 AI 这一手，若玩家这一手已经结束对局则 aiMove = null。
 * 出错的几种情况都会返回 { ok:false, error }：
 *   no-session / already-finished / bad-input（非整数或越界）/ occupied / not-your-turn
 *
 * @param {object} session
 * @param {number} x 列
 * @param {number} y 行
 * @returns {{ok:boolean,error?:string,aiMove?:object|null,winner?:number|null}}
 */
export function placeStone(session, x, y) {
  if (!session || !Array.isArray(session.board)) return { ok: false, error: 'no-session' };
  if (session.finished) return { ok: false, error: 'already-finished' };
  if (session.turn !== BLACK) return { ok: false, error: 'not-your-turn' };
  if (!Number.isInteger(x) || !Number.isInteger(y)) return { ok: false, error: 'bad-input' };
  if (!inBoard(session.board, x, y)) return { ok: false, error: 'out-of-range' };
  if (session.board[y][x] !== EMPTY) return { ok: false, error: 'occupied' };

  // ---- 玩家落子 ----
  session.board[y][x] = BLACK;
  session.moves.push({ x, y, p: BLACK });

  if (checkWin(session.board, x, y, BLACK)) {
    session.finished = true;
    session.winner = BLACK;
    return { ok: true, aiMove: null, winner: BLACK };
  }
  if (isBoardFull(session.board)) {
    session.finished = true;
    session.winner = 0;
    return { ok: true, aiMove: null, winner: 0 };
  }

  // ---- AI 回一手 ----
  const pick = aiPickMove(session.board, WHITE, BLACK);
  let aiMove = null;
  if (pick) {
    session.board[pick.y][pick.x] = WHITE;
    session.moves.push({ x: pick.x, y: pick.y, p: WHITE });
    aiMove = { x: pick.x, y: pick.y, p: WHITE, reason: pick.reason };

    if (checkWin(session.board, pick.x, pick.y, WHITE)) {
      session.finished = true;
      session.winner = WHITE;
      return { ok: true, aiMove, winner: WHITE };
    }
  }

  if (isBoardFull(session.board)) {
    session.finished = true;
    session.winner = 0;
    return { ok: true, aiMove, winner: 0 };
  }

  session.turn = BLACK;
  return { ok: true, aiMove, winner: null };
}

/* ==========================================================================
 * 二、记忆翻牌（Memory）
 * ========================================================================== */

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * 开一局记忆翻牌。默认 8 对 = 16 张（4x4）。
 *
 * cards[i].value 是配对用的键：每一对两张牌 value 相同，
 * 前端拿 value 判断「是不是一对」，拿 id 判断「是不是同一张牌」。
 *
 * @param {number} pairs 对数（默认 8）
 * @returns {object} session
 */
export function startMemory(pairs = 8) {
  let totalPairs = Number.isInteger(pairs) && pairs > 0 ? pairs : 8;
  if (totalPairs > 36) totalPairs = 36; // 上限保护，别把前端撑爆

  const values = [];
  for (let i = 0; i < totalPairs; i += 1) {
    values.push(i + 1, i + 1); // 每个 value 恰好出现 2 次
  }
  shuffleInPlace(values);

  return {
    id: `mem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    cards: values.map((value, index) => ({
      id: index,
      value,
      revealed: false,
      matched: false,
    })),
    flipped: [],        // 当前翻开、尚未配对的下标（最多 2 个）
    moves: 0,           // 已完成的两张一对翻牌次数
    matchedPairs: 0,
    totalPairs,
    finished: false,
  };
}

/**
 * 翻一张牌。
 *
 * 第 1 张：翻开，等第二张。
 * 第 2 张：
 *   - 同 value → 两张都 matched，matchedPairs++，flipped 清空
 *   - 不同     → needReset = true，必须调 resetFlip 翻回去
 * 全部配对完成后 finished = true。
 *
 * @param {object} session
 * @param {number} index 牌的下标 0~(2*pairs-1)
 * @returns {{ok:boolean,error?:string,revealed?:number[],matched?:boolean,needReset?:boolean}}
 */
export function flipCard(session, index) {
  if (!session || !Array.isArray(session.cards)) return { ok: false, error: 'no-session' };
  if (session.finished) return { ok: false, error: 'already-finished' };
  if (!Number.isInteger(index)) return { ok: false, error: 'bad-input' };
  if (index < 0 || index >= session.cards.length) return { ok: false, error: 'out-of-range' };
  // 已经翻了两张还没翻回去，必须先 resetFlip —— 不让堆到三张
  if (session.flipped.length >= 2) return { ok: false, error: 'need-reset' };

  const card = session.cards[index];
  if (card.matched) return { ok: false, error: 'already-matched' };
  if (card.revealed) return { ok: false, error: 'already-revealed' };

  card.revealed = true;
  session.flipped.push(index);

  // ---- 只翻了第一张 ----
  if (session.flipped.length === 1) {
    return {
      ok: true,
      index,
      revealed: [...session.flipped],
      matched: false,
      needReset: false,
      moves: session.moves,
      finished: false,
    };
  }

  // ---- 翻满两张，开始判定 ----
  session.moves += 1;
  const [a, b] = session.flipped;
  const isPair = session.cards[a].value === session.cards[b].value;

  if (isPair) {
    session.cards[a].matched = true;
    session.cards[b].matched = true;
    session.matchedPairs += 1;
    session.flipped = [];
    if (session.matchedPairs >= session.totalPairs) session.finished = true;

    return {
      ok: true,
      index,
      revealed: [a, b],
      matched: true,
      needReset: false,
      moves: session.moves,
      matchedPairs: session.matchedPairs,
      finished: session.finished,
    };
  }

  // 不配对：两张先保持 revealed，等前端看完再 resetFlip
  return {
    ok: true,
    index,
    revealed: [a, b],
    matched: false,
    needReset: true,
    moves: session.moves,
    finished: false,
  };
}

/**
 * 把「翻开但没配对」的牌翻回去，并清空 flipped。
 * 已配对的牌永远不会被翻回去。
 * @param {object} session
 * @returns {{ok:boolean,error?:string,reset:number[]}}
 */
export function resetFlip(session) {
  if (!session || !Array.isArray(session.cards)) {
    return { ok: false, error: 'no-session', reset: [] };
  }

  const reset = [];
  for (const idx of session.flipped) {
    const card = session.cards[idx];
    if (!card || card.matched) continue; // 保险：配对的别动
    card.revealed = false;
    reset.push(idx);
  }
  session.flipped = [];

  return {
    ok: true,
    reset,
    moves: session.moves,
    matchedPairs: session.matchedPairs,
    finished: session.finished,
  };
}

/* ==========================================================================
 * 三、数字猜谜（1~100 猜大小）
 * ========================================================================== */

/**
 * 开一局数字猜谜。她心里想一个 1~100 的数，你最多猜 7 次。
 * @returns {object} session
 */
export function startGuess() {
  return {
    id: `gs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    target: 1 + Math.floor(Math.random() * 100), // 1~100 闭区间
    low: 1,
    high: 100,
    tries: 0,
    maxTries: 7,
    finished: false,
    win: null,
  };
}

/**
 * 猜一个数。
 *
 * result：
 *   'big'     你猜的数比她想的**大**（high 收窄到 n-1）
 *   'small'   你猜的数比她想的**小**（low 收窄到 n+1）
 *   'correct' 猜中，win = true
 *
 * left = 还剩几次机会。用完还没中 → finished = true, win = false。
 *
 * @param {object} session
 * @param {number} n 你猜的数 1~100
 * @returns {{ok:boolean,error?:string,result?:string,left?:number}}
 */
export function guessNumber(session, n) {
  if (!session || typeof session !== 'object') return { ok: false, error: 'no-session' };
  if (session.finished) return { ok: false, error: 'already-finished' };
  if (!Number.isInteger(n)) return { ok: false, error: 'bad-input' };
  if (n < 1 || n > 100) return { ok: false, error: 'out-of-range' };

  session.tries += 1;
  const left = Math.max(0, session.maxTries - session.tries);

  // ---- 猜中 ----
  if (n === session.target) {
    session.low = session.target;
    session.high = session.target;
    session.finished = true;
    session.win = true;
    return {
      ok: true,
      result: 'correct',
      guess: n,
      left,
      low: session.low,
      high: session.high,
      tries: session.tries,
      finished: true,
      win: true,
    };
  }

  // ---- 猜大了 / 猜小了，同时收窄区间 ----
  let result;
  if (n > session.target) {
    result = 'big';
    session.high = Math.min(session.high, n - 1);
  } else {
    result = 'small';
    session.low = Math.max(session.low, n + 1);
  }

  // ---- 次数用完 ----
  if (session.tries >= session.maxTries) {
    session.finished = true;
    session.win = false;
  }

  return {
    ok: true,
    result,
    guess: n,
    left,
    low: session.low,
    high: session.high,
    tries: session.tries,
    finished: session.finished,
    win: session.win,
  };
}


/* ==========================================================================
 * v2.13 五子棋强 AI —— 双威胁检测 + alpha-beta 搜索
 *
 * 老 aiPickMove 只做单层评分贪心，同水平人先手能赢它。
 * 这里补三件事：
 *   1. hasDoubleThreat  判断某点落下后是否形成双威胁（双活三 / 四三）
 *   2. 提前堵「对面下一手能做活四」
 *   3. alpha-beta 搜索深度 4（带时间预算）
 * ========================================================================== */

/** 方向偏移 */
const DIRS4 = [[1, 0], [0, 1], [1, 1], [1, -1]];

/**
 * 在 (x,y) 放 player 后，这个方向上的连子长度与两端是否开放。
 * @returns {object} { count, openEnds }
 */
function lineInfo(board, x, y, dx, dy, player) {
  const size = board.length;
  let count = 1;
  let openEnds = 0;

  for (const sign of [1, -1]) {
    let cx = x + dx * sign;
    let cy = y + dy * sign;
    let run = 0;
    while (cx >= 0 && cx < size && cy >= 0 && cy < size && board[cy][cx] === player) {
      run += 1;
      cx += dx * sign;
      cy += dy * sign;
    }
    count += run;
    if (cx >= 0 && cx < size && cy >= 0 && cy < size && board[cy][cx] === EMPTY) {
      openEnds += 1;
    }
  }
  return { count, openEnds };
}

/**
 * 判断在 (x,y) 落 player 后是否形成双威胁。
 * 双威胁 = 有两个方向同时达到「活三」或以上（活三/冲四/活四都算威胁）。
 */
export function hasDoubleThreat(board, x, y, player) {
  if (!Array.isArray(board) || !board.length) return false;
  if (x < 0 || y < 0 || y >= board.length || x >= board[y].length) return false;
  if (board[y][x] !== EMPTY) return false;

  let threats = 0;
  for (const [dx, dy] of DIRS4) {
    const info = lineInfo(board, x, y, dx, dy, player);
    /* 活三（3 连且两端开）算威胁；4 连（无论是否两端开）也算威胁 */
    if (info.count >= 4) threats += 1;
    else if (info.count === 3 && info.openEnds === 2) threats += 1;
    if (threats >= 2) return true;
  }
  return false;
}

/** 落子后是否恰好连成 5（exactFive 模式用） */
function makesExactlyFive(board, x, y, player) {
  const size = board.length;
  for (const [dx, dy] of DIRS4) {
    const info = lineInfo(board, x, y, dx, dy, player);
    if (info.count === 5) return true;
  }
  return false;
}

/** 临时落子 → 判断 → 撤销 */
function probePlace(board, x, y, player, fn) {
  if (board[y][x] !== EMPTY) return false;
  board[y][x] = player;
  let out;
  try {
    out = fn();
  } finally {
    board[y][x] = EMPTY;
  }
  return out;
}

/** 枚举候选点：只取已有棋子周围 radius 格内的空点 */
function candidateMoves(board, radius = 2) {
  const size = board.length;
  const seen = new Set();
  const out = [];
  let hasStone = false;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (board[y][x] === EMPTY) continue;
      hasStone = true;
      for (let dy = -radius; dy <= radius; dy += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
          if (board[ny][nx] !== EMPTY) continue;
          const key = ny * size + nx;
          if (seen.has(key)) continue;
          seen.add(key);
          out.push({ x: nx, y: ny });
        }
      }
    }
  }

  /* 空盘：下天元 */
  if (!hasStone) {
    const mid = Math.floor(size / 2);
    return [{ x: mid, y: mid }];
  }
  return out;
}

/**
 * 评估一个局面（正数利于 aiPlayer）。
 * 简单版：累加所有己方棋型的价值，减去对方棋型价值。
 */
function evalBoard(board, aiPlayer, humanPlayer) {
  const size = board.length;
  let score = 0;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const p = board[y][x];
      if (p === EMPTY) continue;
      for (const [dx, dy] of DIRS4) {
        /* 只从一个方向的起点算一次 */
        const px = x - dx;
        const py = y - dy;
        if (px >= 0 && px < size && py >= 0 && py < size && board[py][px] === p) continue;
        let run = 0;
        let cx = x;
        let cy = y;
        while (cx >= 0 && cx < size && cy >= 0 && cy < size && board[cy][cx] === p) {
          run += 1;
          cx += dx;
          cy += dy;
        }
        const endOpen = cx >= 0 && cx < size && cy >= 0 && cy < size && board[cy][cx] === EMPTY;
        const startOpen = px >= 0 && px < size && py >= 0 && py < size && board[py][px] === EMPTY;
        const openEnds = (endOpen ? 1 : 0) + (startOpen ? 1 : 0);

        let val = 0;
        if (run >= 5) val = 100000;
        else if (run === 4) val = openEnds === 2 ? 10000 : openEnds === 1 ? 4000 : 0;
        else if (run === 3) val = openEnds === 2 ? 1000 : openEnds === 1 ? 300 : 0;
        else if (run === 2) val = openEnds === 2 ? 100 : openEnds === 1 ? 10 : 0;
        else if (run === 1) val = openEnds === 2 ? 2 : 0;

        if (val) score += (p === aiPlayer ? val : -val * 1.25);
      }
    }
  }
  return score;
}

/**
 * 五子棋强 AI。
 *
 * @param {Array} board 棋盘
 * @param {number} aiPlayer
 * @param {number} humanPlayer
 * @param {object} opts { timeMs, depth, radius }
 * @returns {object|null} { x, y, p, reason, score }
 */
export function aiPickMoveStrong(board, aiPlayer = WHITE, humanPlayer = BLACK, opts = {}) {
  if (!Array.isArray(board) || !board.length) return null;
  if (aiPlayer !== BLACK && aiPlayer !== WHITE) aiPlayer = WHITE;
  if (humanPlayer !== BLACK && humanPlayer !== WHITE) humanPlayer = otherPlayer(aiPlayer);
  if (humanPlayer === aiPlayer) humanPlayer = otherPlayer(aiPlayer);

  const timeMs = Number.isFinite(opts.timeMs) ? Math.max(50, opts.timeMs) : 800;
  const maxDepth = Number.isFinite(opts.depth) ? Math.max(1, Math.min(6, opts.depth)) : 4;
  const radius = Number.isFinite(opts.radius) ? Math.max(1, Math.min(4, opts.radius)) : 2;
  const deadline = Date.now() + timeMs;

  const cands = candidateMoves(board, radius);
  if (!cands.length) return null;

  /* ---- 1. 我能赢就赢（最快路径，不走搜索） ---- */
  for (const pt of cands) {
    if (checkWin(board, pt.x, pt.y, aiPlayer)) {
      return { x: pt.x, y: pt.y, p: aiPlayer, reason: 'win', score: 100000 };
    }
  }

  /* ---- 2. 对面能赢必须堵 ---- */
  let mustBlock = null;
  for (const pt of cands) {
    if (checkWin(board, pt.x, pt.y, humanPlayer)) {
      /* 多个堵点里挑自己进攻分最高的 */
      if (!mustBlock || scorePoint(board, pt.x, pt.y, aiPlayer) > scorePoint(board, mustBlock.x, mustBlock.y, aiPlayer)) {
        mustBlock = pt;
      }
    }
  }
  if (mustBlock) {
    return { x: mustBlock.x, y: mustBlock.y, p: aiPlayer, reason: 'block-win', score: 100000 };
  }

  /* ---- 3. v2.13 新增：对面下一手能做活四 → 提前堵 ---- */
  let blockOpenFour = null;
  let bestO4Score = -Infinity;
  for (const pt of cands) {
    const threatens = probePlace(board, pt.x, pt.y, humanPlayer, () => {
      /* 这个点对玩家来说是不是活四（4 连且两端开） */
      for (const [dx, dy] of DIRS4) {
        const info = lineInfo(board, pt.x, pt.y, dx, dy, humanPlayer);
        if (info.count >= 4 && info.openEnds >= 1) return true;
      }
      return false;
    });
    if (!threatens) continue;
    const s = scorePoint(board, pt.x, pt.y, aiPlayer) + 5000;
    if (s > bestO4Score) { bestO4Score = s; blockOpenFour = pt; }
  }
  if (blockOpenFour) {
    return { x: blockOpenFour.x, y: blockOpenFour.y, p: aiPlayer, reason: 'block-open-four', score: bestO4Score };
  }

  /* ---- 4. 自己能做双威胁 → 直接做 ---- */
  for (const pt of cands) {
    if (hasDoubleThreat(board, pt.x, pt.y, aiPlayer)) {
      return { x: pt.x, y: pt.y, p: aiPlayer, reason: 'double-threat', score: 8000 };
    }
  }

  /* ---- 5. alpha-beta 搜索 ---- */
  /* 候选排序：按评分降序，取前 N 个（剪枝关键） */
  const ordered = cands
    .map((pt) => ({
      ...pt,
      order: scorePoint(board, pt.x, pt.y, aiPlayer) * 1.1
        + scorePoint(board, pt.x, pt.y, humanPlayer) * 0.9,
    }))
    .sort((a, b) => b.order - a.order)
    .slice(0, 12);

  let best = ordered[0];
  let bestScore = -Infinity;

  for (const pt of ordered) {
    if (Date.now() > deadline) break;
    board[pt.y][pt.x] = aiPlayer;
    const res = minimax(board, maxDepth - 1, -Infinity, Infinity, humanPlayer, aiPlayer, humanPlayer, deadline);
    board[pt.y][pt.x] = EMPTY;
    if (res.score > bestScore) {
      bestScore = res.score;
      best = pt;
    }
  }

  return {
    x: best.x,
    y: best.y,
    p: aiPlayer,
    reason: 'search',
    score: Number.isFinite(bestScore) ? bestScore : 0,
  };
}

/**
 * negamax + alpha-beta。
 * 返回当前玩家视角的分数。
 */
/**
 * minimax + alpha-beta（不走 negamax 的符号把戏，避免正负搞反）。
 * 返回 { score, move }，score 从 ai 视角（正=ai 好）。
 *
 * @param {Array} board
 * @param {number} depth 剩余深度
 * @param {number} alpha
 * @param {number} beta
 * @param {number} turn 该谁走
 * @param {number} aiPlayer
 * @param {number} humanPlayer
 * @param {number} deadline
 */
function minimax(board, depth, alpha, beta, turn, aiPlayer, humanPlayer, deadline) {
  const me = turn;
  const opp = me === aiPlayer ? humanPlayer : aiPlayer;

  /* 超时或到底 → 静态评估 */
  if (depth <= 0 || Date.now() > deadline) {
    return { score: evalBoard(board, aiPlayer, humanPlayer), move: null };
  }

  const cands = candidateMoves(board, 2);
  if (!cands.length) return { score: evalBoard(board, aiPlayer, humanPlayer), move: null };

  /* 当前走子方能直接赢 → 立刻返回极值 */
  for (const pt of cands) {
    if (checkWin(board, pt.x, pt.y, me)) {
      /* 我方赢给大分，对方赢给小分 */
      const s = me === aiPlayer ? (100000 + depth * 100) : -(100000 + depth * 100);
      return { score: s, move: pt };
    }
  }

  /* 候选排序（剪枝关键） */
  const ordered = cands
    .map((pt) => ({
      ...pt,
      order: scorePoint(board, pt.x, pt.y, me) * 1.1 + scorePoint(board, pt.x, pt.y, opp) * 0.9,
    }))
    .sort((a, b) => b.order - a.order)
    .slice(0, 10);

  const isMax = me === aiPlayer;
  let bestScore = isMax ? -Infinity : Infinity;
  let bestMove = ordered[0];
  let a = alpha;
  let b2 = beta;

  for (const pt of ordered) {
    if (Date.now() > deadline) break;

    board[pt.y][pt.x] = me;
    const res = minimax(board, depth - 1, a, b2, opp, aiPlayer, humanPlayer, deadline);
    board[pt.y][pt.x] = EMPTY;

    const s = res.score;

    if (isMax) {
      if (s > bestScore) { bestScore = s; bestMove = pt; }
      if (bestScore > a) a = bestScore;
    } else {
      if (s < bestScore) { bestScore = s; bestMove = pt; }
      if (bestScore < b2) b2 = bestScore;
    }

    /* 剪枝 */
    if (a >= b2) break;
  }

  return {
    score: Number.isFinite(bestScore) ? bestScore : evalBoard(board, aiPlayer, humanPlayer),
    move: bestMove,
  };
}
