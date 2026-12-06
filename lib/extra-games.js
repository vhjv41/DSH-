/**
 * lib/extra-games.js —— v2.12 新游戏路由的处理器
 *
 * 把新游戏（五子棋 / 翻牌 / 猜谜 / 四子棋 / 24点）的会话管理 + 结算逻辑
 * 集中在这里，index.js 只负责挂路由。
 *
 * 这样做的理由：index.js 已经 3900 行，再塞几个游戏会失控。
 *
 * v3.0 清理：斗地主已于 v2.43 从游戏列表移除，本文件里残留的斗地主会话层
 * （ddz* 系列 + runDdzAi）随之删除，lib/doudizhu.js 一并移入 legacy/。
 * 留着它只会让「已删功能」的测试继续跑成假绿。
 */

import {
  startGomoku, placeStone,
  startMemory, flipCard, resetFlip,
  startGuess, guessNumber,
  aiPickMoveStrong,
  BOARD_SIZE,
} from './minigames.js';

import {
  startConnect4, dropPiece, C4_ROWS, C4_COLS,
  start24, submit24, solve24,
} from './new-games.js';

/* ==========================================================================
 * 会话容器（内存，进程重启即清空）
 * ========================================================================== */

const gomokuSessions = new Map();
const memorySessions = new Map();
const guessSessions = new Map();

const MAX_SESSIONS = 16;

function prune(map) {
  while (map.size > MAX_SESSIONS) {
    const first = map.keys().next().value;
    map.delete(first);
  }
}

/* ==========================================================================
 * 二、五子棋
 * ========================================================================== */

export function gomokuNewSession() {
  const s = startGomoku();
  gomokuSessions.set(s.id, s);
  prune(gomokuSessions);
  return { id: s.id, board: s.board, size: BOARD_SIZE, turn: s.turn };
}

export function gomokuPlace(id, x, y) {
  const s = gomokuSessions.get(id);
  if (!s) return { ok: false, error: 'no-session' };
  const r = placeStone(s, x, y);
  if (!r || r.ok === false) return r || { ok: false, error: 'bad-move' };
  if (s.finished) gomokuSessions.delete(id);
  return {
    ok: true,
    board: s.board,
    aiMove: r.aiMove || null,
    finished: s.finished,
    winner: s.winner,
  };
}

/* ==========================================================================
 * 三、记忆翻牌
 * ========================================================================== */

export function memoryNewSession() {
  const s = startMemory(8);
  memorySessions.set(s.id, s);
  prune(memorySessions);
  /* 前端只能看到 value 为 undefined 的牌（翻了才知道） */
  return {
    id: s.id,
    cards: s.cards.map((c, i) => ({ i, revealed: false, matched: false })),
    moves: 0,
    totalPairs: s.totalPairs,
    matchedPairs: 0,
  };
}

export function memoryFlip(id, index) {
  const s = memorySessions.get(id);
  if (!s) return { ok: false, error: 'no-session' };
  const r = flipCard(s, index);
  if (!r || r.ok === false) return r || { ok: false, error: 'bad-flip' };

  const snapshot = {
    ok: true,
    cards: s.cards.map((c, i) => ({
      i,
      revealed: Boolean(c.revealed),
      matched: Boolean(c.matched),
      value: c.revealed || c.matched ? c.value : null,
    })),
    moves: s.moves,
    matchedPairs: s.matchedPairs,
    totalPairs: s.totalPairs,
    needReset: Boolean(r.needReset),
    finished: Boolean(s.finished),
  };
  if (s.finished) memorySessions.delete(id);
  return snapshot;
}

export function memoryReset(id) {
  const s = memorySessions.get(id);
  if (!s) return { ok: false, error: 'no-session' };
  resetFlip(s);
  return {
    ok: true,
    cards: s.cards.map((c, i) => ({
      i,
      revealed: Boolean(c.revealed),
      matched: Boolean(c.matched),
      value: c.revealed || c.matched ? c.value : null,
    })),
    moves: s.moves,
    matchedPairs: s.matchedPairs,
    totalPairs: s.totalPairs,
    needReset: false,
    finished: Boolean(s.finished),
  };
}

/* ==========================================================================
 * 四、数字猜谜
 * ========================================================================== */

export function guessNewSession() {
  const s = startGuess();
  guessSessions.set(s.id, s);
  prune(guessSessions);
  /* 不把 target 给前端 */
  return { id: s.id, low: s.low, high: s.high, tries: 0, maxTries: s.maxTries };
}

export function guessOne(id, n) {
  const s = guessSessions.get(id);
  if (!s) return { ok: false, error: 'no-session' };
  const r = guessNumber(s, n);
  if (!r || r.ok === false) return r || { ok: false, error: 'bad-guess' };
  const out = {
    ok: true,
    result: r.result,
    low: s.low,
    high: s.high,
    tries: s.tries,
    maxTries: s.maxTries,
    finished: s.finished,
    win: s.win,
  };
  /* 结束后才揭示答案 */
  if (s.finished) {
    out.target = s.target;
    guessSessions.delete(id);
  }
  return out;
}

/* ==========================================================================
 * 五、v2.13 新游戏：四子棋 / 24点
 * ========================================================================== */

const c4Sessions = new Map();
const g24Sessions = new Map();

export function c4NewSession() {
  const s = startConnect4();
  c4Sessions.set(s.id, s);
  prune(c4Sessions);
  return {
    id: s.id, board: s.board, rows: C4_ROWS, cols: C4_COLS,
    turn: s.turn, finished: false, winner: null,
  };
}

export function c4Drop(id, col) {
  const s = c4Sessions.get(id);
  if (!s) return { ok: false, error: 'no-session' };
  const r = dropPiece(s, col);
  if (!r || r.ok === false) return r || { ok: false, error: 'bad-drop' };
  if (s.finished) c4Sessions.delete(id);
  return {
    ok: true,
    board: s.board,
    row: r.row,
    aiCol: r.aiCol,
    aiRow: r.aiRow,
    finished: s.finished,
    winner: s.winner,
  };
}

export function g24NewSession() {
  const s = start24();
  g24Sessions.set(s.id, s);
  prune(g24Sessions);
  /* 不能把答案给前端 */
  return {
    id: s.id, numbers: s.numbers, tries: 0, maxTries: s.maxTries,
    finished: false, hint: null,
  };
}

export function g24Submit(id, expr) {
  const s = g24Sessions.get(id);
  if (!s) return { ok: false, error: 'no-session' };
  const r = submit24(s, expr);
  if (!r || r.ok === false) return r || { ok: false, error: 'bad-expr' };
  const out = {
    ok: true,
    correct: Boolean(r.correct),
    reason: r.reason || '',
    tries: s.tries,
    maxTries: s.maxTries,
    finished: s.finished,
    win: s.win,
  };
  if (s.finished) {
    out.solution = r.solution || null;
    g24Sessions.delete(id);
  }
  return out;
}

export function g24Hint(id) {
  const s = g24Sessions.get(id);
  if (!s) return { ok: false, error: 'no-session' };
  const sol = solve24(s.numbers);
  return { ok: true, hint: sol || null };
}

/* ==========================================================================
 * 六、清理（进程退出时不需要，但给测试留接口）
 * ========================================================================== */

export function clearAllSessions() {
  gomokuSessions.clear();
  memorySessions.clear();
  guessSessions.clear();
  c4Sessions.clear();
  g24Sessions.clear();
}

export const _sessions = { gomokuSessions, memorySessions, guessSessions, c4Sessions, g24Sessions };
