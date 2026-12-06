/**
 * lib/new-games.js —— v2.13 两个新游戏引擎（四子棋 / 24 点）
 *
 * 设计原则（跟 lib/games.js、lib/minigames.js 完全一致）：
 *   1. 全部本地判定，零 HTTP、零模型、零外部依赖
 *   2. 纯函数优先：棋盘判定 / 求值 / 求解都是纯函数，只有 session 是可变状态
 *   3. 状态全部显式挂在 session 对象上，方便存档 / 回放 / 前端渲染
 *   4. 失败一律返回 { ok:false, error:'...' }，不抛异常（前端好处理）
 *
 * 两个游戏：
 *   - 四子棋（Connect Four）：6 行 × 7 列竖立棋盘，先连成 4 子者胜。
 *     玩家 = 1，AI = 2。AI 用「能赢 → 该堵 → 窗口评分」三段式，不用 minimax。
 *   - 24 点：4 张牌（1~13），用 + - × ÷ 与括号算出 24。
 *     求解器是「两两合并、递归到只剩一个数」的穷举；出题必然有解。
 *     判题用手写递归下降解析器，**不用 eval / Function**，只认数字、+-*\/ 和括号。
 */

/* ==========================================================================
 * 一、四子棋（Connect Four）
 * ========================================================================== */

/** 棋盘行数（竖立棋盘：row 0 在最上面，row 5 在最下面） */
export const C4_ROWS = 6;
/** 棋盘列数 */
export const C4_COLS = 7;
/** 格子状态：0 空 / 1 玩家 / 2 AI */
export const C4_EMPTY = 0;
export const C4_PLAYER = 1;
export const C4_AI = 2;

/** 四个扫描方向：横 / 竖 / 撇(↘) / 捺(↙) */
const C4_DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

/** 窗口评分档位。数值只用来比较大小，不参与任何外部计算。 */
const SC_C4_FOUR = 100000;
const SC_C4_THREE = 100;
const SC_C4_TWO = 10;
const SC_C4_ONE = 1;

/** 造一个空的 6x7 棋盘 */
function makeC4Board(rows = C4_ROWS, cols = C4_COLS) {
  const board = [];
  for (let r = 0; r < rows; r += 1) board.push(new Array(cols).fill(C4_EMPTY));
  return board;
}

/** 坐标是否在棋盘内（含类型校验，防止 undefined 下标读崩） */
function inC4Board(board, row, col) {
  if (!Array.isArray(board) || !board.length) return false;
  if (!Number.isInteger(row) || !Number.isInteger(col)) return false;
  if (row < 0 || row >= board.length) return false;
  const r = board[row];
  return Array.isArray(r) && col >= 0 && col < r.length;
}

/** 棋盘宽度（列数）。棋盘坏了就回落到 C4_COLS。 */
function c4Cols(board) {
  if (!Array.isArray(board) || !board.length) return C4_COLS;
  const first = board[0];
  return Array.isArray(first) && first.length ? first.length : C4_COLS;
}

/**
 * 某一列「下一颗子会落在哪一行」。
 * 从最下面往上找第一个空位 —— 四子棋是竖立棋盘，重力往下。
 * @returns {number} 行号；列已满或列非法返回 -1
 */
function lowestEmptyRow(board, col) {
  const cols = c4Cols(board);
  if (!Number.isInteger(col) || col < 0 || col >= cols) return -1;
  for (let r = board.length - 1; r >= 0; r -= 1) {
    const row = board[r];
    if (!Array.isArray(row)) continue;
    if (row[col] === C4_EMPTY) return r;
  }
  return -1;
}

/** 所有还能落子的列 */
function legalC4Columns(board) {
  const out = [];
  const cols = c4Cols(board);
  for (let c = 0; c < cols; c += 1) {
    if (lowestEmptyRow(board, c) >= 0) out.push(c);
  }
  return out;
}

/**
 * 判断「(row,col) 这一子属于 player 时」是否连成 4 子（横 / 竖 / 两斜）。
 *
 * 跟 minigames.js 的 checkWin 保持同一个约定：**不校验** (row,col) 当前是不是空的，
 * 中心格永远按「己方」算 —— 这样 AI 可以拿它当探针问「我落这里会不会赢」，
 * 也可以问「他落这里会不会赢」。越界 / 非法入参一律 false，不抛异常。
 *
 * @param {number[][]} board 6x7 二维数组
 * @param {number} row 行
 * @param {number} col 列
 * @param {number} player 1 玩家 / 2 AI
 * @returns {boolean}
 */
export function checkConnect4(board, row, col, player) {
  if (!inC4Board(board, row, col)) return false;
  if (player !== C4_PLAYER && player !== C4_AI) return false;

  for (const [dr, dc] of C4_DIRECTIONS) {
    let count = 1; // 落下的这一子本身
    // 正方向
    for (let k = 1; k <= 3; k += 1) {
      const r = row + dr * k;
      const c = col + dc * k;
      if (!inC4Board(board, r, c) || board[r][c] !== player) break;
      count += 1;
    }
    // 反方向
    for (let k = 1; k <= 3; k += 1) {
      const r = row - dr * k;
      const c = col - dc * k;
      if (!inC4Board(board, r, c) || board[r][c] !== player) break;
      count += 1;
    }
    if (count >= 4) return true;
  }
  return false;
}

/**
 * 全盘窗口评分：把所有 4 长窗口滚一遍，只统计「里面没有对方子」的窗口，
 * 按己方子数给分（4 = 已经赢了 / 3 = 再一手成四 / 2 = 有苗头 / 1 = 占位）。
 *
 * 为什么用窗口打分而不是逐点扫描：四子棋的威胁是全盘性的（斜线尤其），
 * 窗口法是 O(rows*cols*4*4) 的常数活儿，而且天然把「双三」这种叠威胁加了出来。
 */
function c4WindowScore(board, player) {
  if (!Array.isArray(board) || !board.length) return 0;
  const opp = player === C4_PLAYER ? C4_AI : C4_PLAYER;
  const rows = board.length;
  const cols = c4Cols(board);
  let total = 0;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      for (const [dr, dc] of C4_DIRECTIONS) {
        const endR = r + dr * 3;
        const endC = c + dc * 3;
        if (endR < 0 || endR >= rows || endC < 0 || endC >= cols) continue;

        let mine = 0;
        let blocked = false;
        for (let k = 0; k < 4; k += 1) {
          const v = board[r + dr * k][c + dc * k];
          if (v === player) mine += 1;
          else if (v === opp) { blocked = true; break; }
        }
        if (blocked) continue;

        if (mine === 4) total += SC_C4_FOUR;
        else if (mine === 3) total += SC_C4_THREE;
        else if (mine === 2) total += SC_C4_TWO;
        else if (mine === 1) total += SC_C4_ONE;
      }
    }
  }
  return total;
}

/**
 * 开一局四子棋。玩家先手（turn = 1）。
 * @returns {object} session
 */
export function startConnect4() {
  return {
    id: `c4-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    board: makeC4Board(C4_ROWS, C4_COLS),
    turn: C4_PLAYER,
    finished: false,
    winner: null, // 0 = 平局，1 = 玩家，2 = AI
    moves: [],    // [{col,row,p}]
  };
}

/**
 * AI 选列。
 *
 * 决策顺序（硬优先级，越前越先返回）：
 *   1. 自己这一手能连 4   → 直接赢
 *   2. 玩家这一手能连 4   → 必须堵（多个堵点里挑自己进攻分最高的）
 *   3. 窗口评分贪心       → 自己进攻分 ×1.0 + 堵玩家分 ×0.9 + 中心列倾向
 *
 * 为什么不用 minimax：7 列分支 + 42 步深度，两三层 search 也下不过
 * 「先赢 → 再堵 → 评分」这种结构化启发式，而且响应快一个数量级。
 *
 * @param {number[][]} board 棋盘
 * @param {number} aiPlayer AI 的子（默认 2）
 * @param {number} humanPlayer 玩家的子（默认 1）
 * @returns {number} 列号；无合法列返回 null
 */
export function aiPickColumn(board, aiPlayer = C4_AI, humanPlayer = C4_PLAYER) {
  if (!Array.isArray(board) || !board.length) return null;
  const ai = aiPlayer === C4_PLAYER || aiPlayer === C4_AI ? aiPlayer : C4_AI;
  let human = humanPlayer === C4_PLAYER || humanPlayer === C4_AI ? humanPlayer : C4_PLAYER;
  if (human === ai) human = ai === C4_PLAYER ? C4_AI : C4_PLAYER;

  const cols = legalC4Columns(board);
  if (!cols.length) return null; // 棋盘满了

  // ---- 1. 能赢就赢 ----
  for (const c of cols) {
    const r = lowestEmptyRow(board, c);
    board[r][c] = ai;
    const win = checkConnect4(board, r, c, ai);
    board[r][c] = C4_EMPTY;
    if (win) return c;
  }

  // ---- 2. 该堵就堵 ----
  // 同样能堵的点里，挑自己顺手（进攻分更高）的那个
  let blockCol = null;
  let blockScore = -Infinity;
  for (const c of cols) {
    const r = lowestEmptyRow(board, c);
    board[r][c] = human;
    const wouldWin = checkConnect4(board, r, c, human);
    if (wouldWin) {
      board[r][c] = ai;
      const mine = c4WindowScore(board, ai);
      board[r][c] = C4_EMPTY;
      if (mine > blockScore) { blockScore = mine; blockCol = c; }
    } else {
      board[r][c] = C4_EMPTY;
    }
  }
  if (blockCol !== null) return blockCol;

  // ---- 3. 窗口评分贪心 ----
  const mid = (cols - 1) / 2;
  let best = cols[0];
  let bestTotal = -Infinity;

  for (const c of cols) {
    const r = lowestEmptyRow(board, c);

    // 进攻：我落这里之后自己有多少成型窗口
    board[r][c] = ai;
    const atk = c4WindowScore(board, ai);
    board[r][c] = C4_EMPTY;

    // 防守：他落这里之后能起多少成型窗口（占住他的关键点）
    board[r][c] = human;
    const def = c4WindowScore(board, human);
    board[r][c] = C4_EMPTY;

    /* 中心倾向只做细微的平局偏置（最大 6 分）：
     * 必须小于「活二」的 10 分，否则 AI 会为了抢中间而放弃成型的两连。 */
    const centerBias = (mid - Math.abs(c - mid)) * 2;
    const total = atk * 1.0 + def * 0.9 + centerBias;

    if (total > bestTotal) {
      bestTotal = total;
      best = c;
    }
  }
  return best;
}

/**
 * 玩家在第 col 列丢一颗子，丢完立刻让 AI 回一手。
 *
 * 返回的 row 是玩家这一手落在哪一行；aiCol / aiRow 是 AI 这一手。
 * 若玩家这一手就结束了对局（赢 / 平），aiCol = aiRow = null。
 *
 * 出错情况一律 { ok:false, error }：
 *   no-session / already-finished / out-of-range（越界或非整数）/ column-full
 *
 * @param {object} session
 * @param {number} col 列号 0~6
 * @returns {{ok:boolean,error?:string,row?:number,aiCol?:number|null,aiRow?:number|null,board?:number[][],finished?:boolean,winner?:number|null}}
 */
export function dropPiece(session, col) {
  if (!session || !Array.isArray(session.board)) return { ok: false, error: 'no-session' };
  if (session.finished) return { ok: false, error: 'already-finished' };

  const board = session.board;
  const cols = c4Cols(board);
  if (!Number.isInteger(col) || col < 0 || col >= cols) {
    return { ok: false, error: 'out-of-range' };
  }

  const row = lowestEmptyRow(board, col);
  if (row < 0) return { ok: false, error: 'column-full' };

  // ---- 玩家落子 ----
  board[row][col] = C4_PLAYER;
  session.moves.push({ col, row, p: C4_PLAYER });

  let winner = null;
  if (checkConnect4(board, row, col, C4_PLAYER)) {
    session.finished = true;
    session.winner = C4_PLAYER;
    return {
      ok: true,
      col,
      row,
      aiCol: null,
      aiRow: null,
      board,
      finished: true,
      winner: C4_PLAYER,
    };
  }
  if (!legalC4Columns(board).length) {
    session.finished = true;
    session.winner = 0;
    return {
      ok: true,
      col,
      row,
      aiCol: null,
      aiRow: null,
      board,
      finished: true,
      winner: 0,
    };
  }

  // ---- AI 回一手 ----
  const aiCol = aiPickColumn(board, C4_AI, C4_PLAYER);
  let aiRow = null;
  if (Number.isInteger(aiCol) && aiCol >= 0) {
    aiRow = lowestEmptyRow(board, aiCol);
    if (aiRow >= 0) {
      board[aiRow][aiCol] = C4_AI;
      session.moves.push({ col: aiCol, row: aiRow, p: C4_AI });

      if (checkConnect4(board, aiRow, aiCol, C4_AI)) {
        session.finished = true;
        session.winner = C4_AI;
        return {
          ok: true,
          col,
          row,
          aiCol,
          aiRow,
          board,
          finished: true,
          winner: C4_AI,
        };
      }
    } else {
      aiRow = null;
    }
  }

  if (!legalC4Columns(board).length) {
    session.finished = true;
    session.winner = 0;
    return {
      ok: true,
      col,
      row,
      aiCol: Number.isInteger(aiCol) ? aiCol : null,
      aiRow,
      board,
      finished: true,
      winner: 0,
    };
  }

  session.turn = C4_PLAYER;
  return {
    ok: true,
    col,
    row,
    aiCol: Number.isInteger(aiCol) ? aiCol : null,
    aiRow,
    board,
    finished: false,
    winner,
  };
}

/* ==========================================================================
 * 二、24 点（算 24）
 * ========================================================================== */

/** 浮点容差。1/3 这种除不尽的算完必然带误差，得靠它兜。 */
const EPS24 = 1e-6;
/** 表达式长度上限，防有人塞一兆个字符进来 */
const MAX_EXPR_LEN = 200;

/**
 * 手写分词器：只认数字 / + - * / ( ) 和空格，出现别的一律报错。
 * 注意「12」要当一个整体 token，不能被拆成 1 和 2。
 */
function tokenize24(expr) {
  const tokens = [];
  for (let i = 0; i < expr.length; i += 1) {
    const ch = expr[i];
    if (ch === ' ' || ch === '\t') continue;
    if (ch >= '0' && ch <= '9') {
      let j = i;
      while (j < expr.length && expr[j] >= '0' && expr[j] <= '9') j += 1;
      tokens.push({ type: 'num', value: parseInt(expr.slice(i, j), 10) });
      i = j - 1;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '(' || ch === ')') {
      tokens.push({ type: ch });
      continue;
    }
    return { ok: false, error: 'bad-char' };
  }
  return { ok: true, tokens };
}

/**
 * 递归下降求值：expr → term (('+'|'-') term)*，term → factor (('*'|'/') factor)*，
 * factor → num | '(' expr ')'。
 *
 * 全程不用 eval / new Function —— 玩家提交的是任意字符串，走 JS 求值器等于把沙箱交出去。
 * @returns {{ok:boolean,value?:number,error?:string}}
 */
function evaluate24(tokens) {
  let pos = 0;

  const peek = () => (pos < tokens.length ? tokens[pos] : null);

  function parseExpr() {
    let left = parseTerm();
    if (!left.ok) return left;
    for (;;) {
      const tk = peek();
      if (!tk || (tk.type !== '+' && tk.type !== '-')) break;
      pos += 1;
      const right = parseTerm();
      if (!right.ok) return right;
      left = { ok: true, value: tk.type === '+' ? left.value + right.value : left.value - right.value };
    }
    return left;
  }

  function parseTerm() {
    let left = parseFactor();
    if (!left.ok) return left;
    for (;;) {
      const tk = peek();
      if (!tk || (tk.type !== '*' && tk.type !== '/')) break;
      pos += 1;
      const right = parseFactor();
      if (!right.ok) return right;
      if (tk.type === '/') {
        if (Math.abs(right.value) <= EPS24) return { ok: false, error: 'div-zero' };
        left = { ok: true, value: left.value / right.value };
      } else {
        left = { ok: true, value: left.value * right.value };
      }
    }
    return left;
  }

  function parseFactor() {
    const tk = peek();
    if (!tk) return { ok: false, error: 'unexpected-end' };
    if (tk.type === 'num') { pos += 1; return { ok: true, value: tk.value }; }
    if (tk.type === '(') {
      pos += 1;
      const inner = parseExpr();
      if (!inner.ok) return inner;
      const close = peek();
      if (!close || close.type !== ')') return { ok: false, error: 'unbalanced-paren' };
      pos += 1;
      return inner;
    }
    if (tk.type === ')') return { ok: false, error: 'unbalanced-paren' };
    return { ok: false, error: 'bad-token' };
  }

  const result = parseExpr();
  if (!result.ok) return result;
  if (pos !== tokens.length) return { ok: false, error: 'trailing-token' };
  if (!Number.isFinite(result.value)) return { ok: false, error: 'bad-value' };
  return { ok: true, value: result.value };
}

/**
 * 把表达式拆成 token 并求值（只给内部 / 判题用）。
 * @returns {{ok:boolean,value?:number,tokens?:object[],error?:string}}
 */
function parseExpr24(expr) {
  if (typeof expr !== 'string') return { ok: false, error: 'not-string' };
  const trimmed = expr.trim();
  if (!trimmed.length) return { ok: false, error: 'empty' };
  if (trimmed.length > MAX_EXPR_LEN) return { ok: false, error: 'too-long' };

  const tk = tokenize24(trimmed);
  if (!tk.ok) return tk;
  if (!tk.tokens.length) return { ok: false, error: 'empty' };

  const ev = evaluate24(tk.tokens);
  if (!ev.ok) return ev;
  return { ok: true, value: ev.value, tokens: tk.tokens };
}

/** 把 numbers 规整成升序整数数组；不是合法牌就返回 null */
function normalizeNumbers(numbers) {
  if (!Array.isArray(numbers) || !numbers.length) return null;
  const out = [];
  for (const n of numbers) {
    if (!Number.isInteger(n)) return null;
    out.push(n);
  }
  out.sort((a, b) => a - b);
  return out;
}

/**
 * 校验表达式：用到的数字必须**正好**是 numbers（每个用一次），
 * 并且语法合法（括号配对、没有非法字符、没有除零）。
 *
 * 注意这里**不**校验结果是不是 24 —— 那是 submit24 / solve24 的事，
 * 拆开是为了前端能分开提示「你数字用错了」和「你算出来不是 24」。
 *
 * @param {string} expr 玩家表达式
 * @param {number[]} numbers 本局发的 4 个数字
 * @returns {boolean}
 */
export function isValid24(expr, numbers) {
  const want = normalizeNumbers(numbers);
  if (!want) return false;

  const parsed = parseExpr24(expr);
  if (!parsed.ok) return false;

  const used = [];
  for (const tk of parsed.tokens) {
    if (tk.type === 'num') used.push(tk.value);
  }
  used.sort((a, b) => a - b);
  if (used.length !== want.length) return false;
  for (let i = 0; i < used.length; i += 1) {
    if (used[i] !== want[i]) return false;
  }
  return true;
}

/* --------------------------------------------------------------------------
 * 求解器
 * -------------------------------------------------------------------------- */

/**
 * 合并两个中间结果，返回所有可能的「值 + 表达式串」。
 * 减法 / 除法两个方向都要出 —— 否则会漏掉 (b-a) 这类解。
 */
function combine24(a, b) {
  const out = [];
  out.push({ v: a.v + b.v, e: `(${a.e}+${b.e})` });
  out.push({ v: a.v * b.v, e: `(${a.e}*${b.e})` });
  out.push({ v: a.v - b.v, e: `(${a.e}-${b.e})` });
  out.push({ v: b.v - a.v, e: `(${b.e}-${a.e})` });
  if (Math.abs(b.v) > EPS24) out.push({ v: a.v / b.v, e: `(${a.e}/${b.e})` });
  if (Math.abs(a.v) > EPS24) out.push({ v: b.v / a.v, e: `(${b.e}/${a.e})` });
  return out;
}

/** 剥掉最外层多余的括号："(((1+2)))" → "1+2"，但 "(1+2)*3" 不动 */
function unwrap24(expr) {
  if (expr.length < 2 || expr[0] !== '(' || expr[expr.length - 1] !== ')') return expr;
  let depth = 0;
  for (let i = 0; i < expr.length; i += 1) {
    if (expr[i] === '(') depth += 1;
    else if (expr[i] === ')') {
      depth -= 1;
      // 外层的左括号在中间就闭合了 → 说明它不是包住整个式子
      if (depth === 0) return i === expr.length - 1 ? unwrap24(expr.slice(1, -1)) : expr;
    }
  }
  return expr;
}

/**
 * 穷举求解：每次挑两个数合并成一个（4 个 op、两个方向都试），
 * 递归到只剩一个数，看是不是 24。
 *
 * @param {number[]} numbers
 * @param {number} limit 最多收集几个解
 * @returns {string[]} 去重后的表达式串
 */
function solve24List(numbers, limit = 1) {
  const nums = normalizeNumbers(numbers);
  if (!nums || nums.length < 1 || nums.length > 8) return [];

  const found = [];

  const rec = (list) => {
    if (found.length >= limit) return;
    if (list.length === 1) {
      if (Math.abs(list[0].v - 24) <= EPS24) {
        const e = unwrap24(list[0].e);
        if (!found.includes(e)) found.push(e);
      }
      return;
    }
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const rest = [];
        for (let k = 0; k < list.length; k += 1) {
          if (k !== i && k !== j) rest.push(list[k]);
        }
        const merged = combine24(list[i], list[j]);
        for (const m of merged) {
          rest.push({ v: m.v, e: m.e });
          rec(rest);
          rest.pop();
          if (found.length >= limit) return;
        }
      }
    }
  };

  rec(nums.map((n) => ({ v: n, e: String(n) })));
  return found;
}

/**
 * 求解 24 点，返回**第一个**解（表达式字符串），无解返回 null。
 * @param {number[]} numbers
 * @returns {string|null}
 */
export function solve24(numbers) {
  const list = solve24List(numbers, 1);
  return list.length ? list[0] : null;
}

/* --------------------------------------------------------------------------
 * 出题 / 判题
 * -------------------------------------------------------------------------- */

/**
 * 开一局 24 点。
 *
 * 出题必然有解：随机抽 4 张牌后立刻用求解器验证，无解就重抽（最多 500 轮）。
 * 万一撞上极端配置（比如 maxCard 被设成 2，几乎抽不出解），
 * 最后回落到一手验证过的经典题，保证 session.numbers 一定可解。
 *
 * @param {{maxCard?:number, maxTries?:number}} [options]
 * @returns {object} session
 */
export function start24(options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const maxCard = Number.isInteger(opts.maxCard) && opts.maxCard >= 1 && opts.maxCard <= 13
    ? opts.maxCard
    : 13;
  const maxTries = Number.isInteger(opts.maxTries) && opts.maxTries > 0 ? opts.maxTries : 5;

  let numbers = null;
  let solutions = [];

  for (let attempt = 0; attempt < 500; attempt += 1) {
    const cand = [];
    for (let i = 0; i < 4; i += 1) {
      cand.push(1 + Math.floor(Math.random() * maxCard));
    }
    const sols = solve24List(cand, 5);
    if (sols.length) { numbers = cand; solutions = sols; break; }
  }

  // 兜底：一手验证过有解的经典题
  if (!numbers) {
    numbers = [6, 1, 3, 4];
    solutions = solve24List(numbers, 5);
  }

  return {
    id: `g24-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    numbers,
    solutions,
    finished: false,
    tries: 0,
    maxTries,
    win: null,        // true 算出来了 / false 次数用完
    revealed: false,  // 是否已经亮过答案
  };
}

/**
 * 玩家提交一个表达式。
 *
 * 判定顺序（错在哪一步就返回哪一步的 reason）：
 *   1. 表达式本身能不能解析（bad-expression）
 *   2. 用到的数字是不是正好那 4 个（wrong-numbers）
 *   3. 结果是不是 24，容差 1e-6（wrong-value）
 *
 * 只有「语法合法 + 数字对」才算用掉一次机会（tries++），
 * 拼错字符 / 数字用错不扣次数 —— 那是手滑，不是算错。
 *
 * @param {object} session
 * @param {string} expr
 * @returns {{ok:boolean,correct:boolean,reason:string,error?:string,solution?:string,value?:number,tries?:number,left?:number,finished?:boolean,win?:boolean|null}}
 */
export function submit24(session, expr) {
  if (!session || typeof session !== 'object' || !Array.isArray(session.numbers)) {
    return { ok: false, correct: false, reason: 'no-session', error: 'no-session' };
  }
  if (session.finished) {
    return { ok: false, correct: false, reason: 'already-finished', error: 'already-finished' };
  }

  const solution = solve24(session.numbers);
  const maxTries = Number.isInteger(session.maxTries) && session.maxTries > 0 ? session.maxTries : 5;

  // ---- 1. 表达式解析 ----
  const parsed = parseExpr24(expr);
  if (!parsed.ok) {
    return {
      ok: false,
      correct: false,
      reason: 'bad-expression',
      error: parsed.error || 'bad-expression',
      solution,
      tries: session.tries,
      left: Math.max(0, maxTries - session.tries),
      finished: false,
      win: null,
    };
  }

  // ---- 2. 数字校验 ----
  if (!isValid24(expr, session.numbers)) {
    return {
      ok: false,
      correct: false,
      reason: 'wrong-numbers',
      error: 'wrong-numbers',
      solution,
      tries: session.tries,
      left: Math.max(0, maxTries - session.tries),
      finished: false,
      win: null,
    };
  }

  // ---- 3. 结果校验 ----
  // 走到这里说明语法合法、数字也对，无论对错都用掉一次机会
  session.tries += 1;
  const left = Math.max(0, maxTries - session.tries);

  if (Math.abs(parsed.value - 24) <= EPS24) {
    session.finished = true;
    session.win = true;
    session.revealed = true;
    return {
      ok: true,
      correct: true,
      reason: 'correct',
      solution,
      expr,
      value: parsed.value,
      tries: session.tries,
      left,
      finished: true,
      win: true,
    };
  }

  if (session.tries >= maxTries) {
    session.finished = true;
    session.win = false;
    session.revealed = true;
  }

  return {
    ok: true,
    correct: false,
    reason: 'wrong-value',
    solution,
    expr,
    value: parsed.value,
    tries: session.tries,
    left,
    finished: session.finished,
    win: session.win,
  };
}
