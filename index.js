/**
 * 心生AI —— Host 半
 *
 * 职责:
 *  1. 订阅会话事件,把 tokens 消耗与对话时长喂给生理状态机;
 *  2. 定时推进(自然吸收 / 性压抑 / 高潮消退),状态落盘到插件目录 data/state.json;
 *  3. 通过 /api/whale-utero/* 把状态与设置面向前端 UI 暴露。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir, cpus } from 'node:os';
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

import {
  createState,
  hydrate,
  tick,
  noteActivity,
  noteUsage,
  viewOf,
  applySettings,
  previewEvent,
  applyPreset,
  analyzeSentiment,
  applyChatEmotion,
  valveRelease,
  valveBreach,
  valveLock,
  abstinenceReset,
  requestRelease,
  confirmRealRelease,
  startRealHold,
  stopRealHold,
  toggleProp,
  clearProps,
  realGateVerdict,
  realReleaseQuotaLeft,
  realReleaseToday,
  pleadRelease,
  pleadLeftToday,
  pushEvent,
  feedRelease,
  doBathe,
  doFuck,
  startFuckSession,
  stepFuckSession,
  finishFuckSession,
  abortFuckSession,
  startBathSession,
  stepBathSession,
  finishBathSession,
  adjustBathTemp,
  startFeedSession,
  stepFeedSession,
  finishFeedSession,
} from './lib/state.js';
import {
  drawFortune, playHighCard,
  startBlackjack, hitBlackjack, standBlackjack,
  pickPenalty, pickReward,
  spinWheel, playDice, startRps, playRpsRound, WHEEL_SLICES, RPS_LABELS,
} from './lib/games.js';
/* v2.10 每日任务 */
import {
  questsForDay, allQuestStates, pendingReward, findShopItem, SHOP_ITEMS, ALL_DONE_BONUS,
  careForDay, careStates, CARE_POOL, knowledgeQuest,
} from './lib/daily-quests.js';
/* v2.12 游戏连击 */
import {
  applyGameResult, streakState, pickStreakLine, pickComebackLine,
  streakMultiplier, COMEBACK_MULTIPLIER, reactionAttitude,
} from './lib/game-streak.js';
/* v2.12 新游戏会话管理
 * v2.43：斗地主已移除（主人要求）。
 * v3.0：斗地主的会话层与引擎已彻底删除（lib/doudizhu.js → legacy/），
 * 这里不再有任何它的 import。 */
import {
  gomokuNewSession, gomokuPlace,
  memoryNewSession, memoryFlip, memoryReset,
  guessNewSession, guessOne,
  c4NewSession, c4Drop, g24NewSession, g24Submit, g24Hint,
} from './lib/extra-games.js';
/* v2.18 三个心理博弈玩法 */
import {
  startDevilsRoulette, rouletteShoot, rouletteDealerTurn, rouletteReload, rouletteOdds,
  startGuessCard, cardHint, guessCard,
  startDilemma, playDilemmaRound, PAYOFF,
  rouletteReward, guessCardReward, dilemmaReward,
} from './lib/dark-games.js';
/* v2.20 知识贯通层 */
import {
  recommendFor, scenesOfId, sceneStats, pickScene, itemsOfScene,
  search as kbSearch, readEffect, promptHints, kbTotal, catStats, getItem,
} from './lib/kb-link.js';
/* v2.20 关系阶段（知识推荐要用） */
import { stageOf } from './lib/relationship.js';
/* v2.23 知识情景剧 */
import {
  startScenario, chooseOption, currentRound, judgeEnding,
  scenarioReward, listScenarios, SCENARIOS,
} from './lib/scenario.js';
/* v2.42 情景剧余温 → 陪伴聊天 */
import { scenarioAfterglowFrom, afterglowSpeechGuide } from './lib/scenario-afterglow.js';
/* v2.43 自定义模型 / 网关供应商 */
import {
  PROVIDER_TEMPLATES, DEFAULT_PROVIDER, parseProviders, activeProvider,
  normalizeProvider, completionsUrl, buildHeaders, buildRequestBody,
  extractReply, isLocalProvider, describeProvider,
} from './lib/model-providers.js';
/* v2.27 道具/服饰 */
import { listProps, PROP_CATEGORIES, propLine, getProp, buildPropMemory } from './lib/props.js';
/* v2.33 道具全域互通：passive / 协同冲突 / 场景加成 / 氛围文案 */
import {
  passiveForDuration, comboEffect, sceneEffect, propAtmosphere,
  analyzeCombos, cleanEffect, SYNERGY_RULES,
} from './lib/props-synergy.js';
import { setSynergyConflictSnapshot } from './lib/props.js';
import {
  TRAIN_TRACKS, weekPlan, weekProgress, markDone, trainBonus, logStats,
  herStateBias,
  localDayKey as trainDayKey, weekSeed as trainWeekSeed,
} from './lib/train-log.js';
import {
  herReply, streakTierOf, skipTierOf, returnTierOf, moodTierOf, moodToneOf,
} from './lib/her-reply.js';
import { bondEvent, bondView, bondLevelOf, BOND_UNLOCKS } from './lib/bond.js';
import {
  extractFrom, rememberAll, recallFor, phraseOf, memoryStats, sanitizeMemories,
} from './lib/memory.js';

/* v2.34 显式注入一次：确保情景剧用的 propsConflict() 吃到全部 29 条规则，
 * 不依赖模块加载顺序（props-synergy 自己也会注入，这里是双保险）。 */
try {
  const n = setSynergyConflictSnapshot(SYNERGY_RULES);
  if (n > 0) console.log(`[whale-utero] 道具冲突规则已注入 ${n} 条`);
} catch (_) { /* 注入失败不影响启动 */ }

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(HERE, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const CHAT_FILE = path.join(DATA_DIR, 'chat.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const MODELS_CONFIG_FILE = path.join(DATA_DIR, 'models.json');
const PERSONA_FILE = path.join(DATA_DIR, 'persona.json');
const VOICE_HISTORY_FILE = path.join(DATA_DIR, 'voice_history.json');
const TTS_CACHE_DIR = path.join(DATA_DIR, 'tts_cache');
const PROACTIVE_FILE = path.join(DATA_DIR, 'proactive.json');
const ART_FILE = path.join(HERE, 'ZG1.jpg');
const IMAGE_DIR = path.join(HERE, 'images');
const API_ROOT = '/api/whale-utero';

const TICK_MS = 5000;

/* ------------------------------------------- 陪伴聊天（本地模型） */

// 本机 llama.cpp OpenAI 兼容服务。端点与模型默认从设置项读取,
// 环境变量 EULA_CHAT_ENDPOINT / EULA_CHAT_MODEL 作为兜底,不再写死在代码里。
const CHAT_TIMEOUT_MS = 120000;

function chatConfig(state) {
  /* v2.43 优先走「供应商」系统：一个供应商 = 一条完整的 OpenAI 兼容配置。
   * 这样本地 llama / Ollama / 云端 / 中转站都能用同一套代码接。
   * 旧字段（chatEndpoint / chatModel / currentModel）仍作为兜底，
   * 保证老配置文件不改也能跑。 */
  let prov = null;
  try { prov = activeProvider(readModelsConfig()); } catch { prov = null; }

  if (prov && prov.baseUrl) {
    const endpoint = completionsUrl(prov.baseUrl)
      || String(state.settings.chatEndpoint || '').trim()
      || 'http://127.0.0.1:9931/v1/chat/completions';
    let model = String(prov.model || '').trim();
    if (!model) model = String(prov.modelPath || '').trim();
    if (!model) model = String(state.settings.chatModel || '').trim();
    return { endpoint, model, provider: prov };
  }

  const endpoint = String(state.settings.chatEndpoint || '').trim()
    || process.env.EULA_CHAT_ENDPOINT
    || 'http://127.0.0.1:9931/v1/chat/completions';
  // 模型:优先设置项 → models.json → 环境变量。
  // 不再硬编码某个具体模型文件(那份默认值指向的 1.5B 文件本机根本不存在,
  // 会导致"服务拉不起来"或"拉到极差的小模型")。
  let model = String(state.settings.chatModel || '').trim();
  if (!model) {
    try { model = String(readModelsConfig().currentModel || '').trim(); } catch { model = ''; }
  }
  if (!model) model = String(process.env.EULA_CHAT_MODEL || '').trim();
  return { endpoint, model, provider: null };
}

/**
 * 中文路径兜底:llama.cpp 在 Windows 上拿到的 argv 是 ANSI 编码,
 * 中文目录名会变成乱码(如 "D:\中文目录" → "D:\涓枃鐩㈠綍"),
 * 结果就是 "failed to open GGUF file"。
 *
 * 解法:把模型复制一份到纯 ASCII 路径(默认 ~/.dsh/llm-models),从那儿启动。
 * 复制只在第一次做,之后直接复用;同盘优先用硬链接(零成本)。
 */
const ASCII_MODEL_DIR = path.join(homedir(), '.dsh', 'llm-models');

function needsAsciiMirror(modelPath) {
  // 只在路径含非 ASCII 字符时才需要镜像
  return /[^\x00-\x7F]/.test(String(modelPath || ''));
}

function mirrorModelToAscii(modelPath) {
  if (!needsAsciiMirror(modelPath)) return modelPath;
  try {
    fs.mkdirSync(ASCII_MODEL_DIR, { recursive: true });
    const dst = path.join(ASCII_MODEL_DIR, path.basename(modelPath));
    if (fs.existsSync(dst)) {
      const a = fs.statSync(modelPath).size;
      const b = fs.statSync(dst).size;
      if (a === b) return dst;
    }
    // 优先硬链接(同卷零成本),跨卷退回复制
    try {
      fs.linkSync(modelPath, dst);
      console.log('[whale-utero] 已为模型建立硬链接(ASCII 路径):', dst);
    } catch {
      fs.copyFileSync(modelPath, dst);
      console.log('[whale-utero] 已复制模型到 ASCII 路径:', dst);
    }
    return dst;
  } catch (error) {
    console.error('[whale-utero] 模型 ASCII 路径镜像失败:', error && error.message ? error.message : error);
    return modelPath;
  }
}

/* ------------------------------------------- 自动拉起本地模型服务
 * 陪伴聊天依赖本机 llama.cpp 的 OpenAI 兼容服务(默认 9931)。
 * 服务没起时所有聊天请求都是 502。这里在首次用到聊天前探测一次,
 * 若端口不通,就用 llama-server.exe + chatModel 自动拉起,免得手动点 bat。
 * 只在设置里的 chatEndpoint 指向 127.0.0.1:9931(默认本机服务)时才自动拉,
 * 自定义远端端点不碰。
 */
let chatServerStarted = false;
let chatServerStarting = false;
function ensureChatServer(state) {
  const { endpoint, model, provider } = chatConfig(state);
  /* v2.43：选了云端/中转站就绝不拉本地进程——
   * 之前会照着云端 URL 的 host 去判断，逻辑虽然也对，但 provider 更准。 */
  if (provider && !isLocalProvider(provider)) return;
  let u;
  try { u = new URL(endpoint); } catch { return; }
  const isLocal = /^(127\.0\.0\.1|localhost|::1)$/.test(u.hostname);
  const port = Number(u.port) || 80;
  if (!isLocal || chatServerStarted || chatServerStarting) return;
  chatServerStarting = true;
  // 先探测端口是否已经活着;connect/error/timeout 三路回调用 done 保证只走一次
  const net = requireNet();
  let done = false;
  const spinUp = () => {
    if (done) return;
    done = true;
    // 端口不通(或探测超时):找 llama 拉起
    try {
      /* v2.43：本地拉起必须用真实 gguf 路径。
       * provider.model 可能是 Ollama 的「qwen2.5:7b」这种名字，
       * 拿它去 dirname 会算出荒谬的根目录。modelPath 才是文件系统路径。 */
      const ggufPath = (provider && String(provider.modelPath || '').trim()) || model;
      const root = path.dirname(path.dirname(ggufPath));
      // 优先用 llama.exe serve（model_manager.py 用的就是这个组合，实测最稳），
      // 退而求其次用 llama-server.exe。
      const candidates = [
        { exe: path.join(root, 'llama', 'llama.exe'), sub: ['serve'] },
        { exe: path.join(root, 'llama', 'llama-server.exe'), sub: [] },
        { exe: path.join(root, 'llama-cuda', 'llama.exe'), sub: ['serve'] },
        { exe: path.join(root, 'llama-cuda', 'llama-server.exe'), sub: [] },
      ];
      const picked = candidates.find((c) => fs.existsSync(c.exe));
      const exe = picked ? picked.exe : '';
      if (exe && fs.existsSync(ggufPath)) {
        // 中文路径兜底:llama.cpp 拿到的是 ANSI argv,中文目录会变乱码导致加载失败
        const modelArg = mirrorModelToAscii(ggufPath);
        // 用满逻辑核。llama 默认只用物理核，白扔一半速度。
        const threads = Math.max(2, cpus().length || 4);
        const child = spawn(exe, [
          ...(picked ? picked.sub : []),
          '-m', modelArg,                    // ASCII 路径(必要时已镜像)
          '--port', String(port),
          '--host', '127.0.0.1',
          '-c', '4096',
          '--no-ui',
          '-t', String(threads),             // 生成线程
          '-tb', String(threads),            // 批量线程
          // 关思维链:只能靠服务端启动参数。
          // 请求里带 chat_template_kwargs{enable_thinking:false} 会让 llama-server 直接卡死。
          '--reasoning', 'off',
        ], {
          windowsHide: true,
          detached: true,
          stdio: 'ignore',
        });
        child.on('error', (e) => console.error('[whale-utero] 模型服务进程错误:', e && e.message ? e.message : e));
        child.unref();
        chatServerStarted = true;
        console.log('[whale-utero] 已自动拉起本地模型服务:', exe, 'model', path.basename(model), 'port', port);
      }
    } catch (e) {
      console.error('[whale-utero] 自动拉起模型服务失败:', e && e.message ? e.message : e);
    }
    chatServerStarting = false;
  };
  const probe = net.connect({ host: u.hostname, port }, () => {
    if (done) return;
    done = true;
    probe.destroy();
    chatServerStarted = true;
    chatServerStarting = false;
  });
  probe.on('error', () => { probe.destroy(); spinUp(); });
  probe.setTimeout(1200, () => { probe.destroy(); spinUp(); });
}

// node:net 的惰性 require(ESM 下用 createRequire 也行,这里直接用模块缓存)
import { createRequire } from 'node:module';
const requireNet = (() => { const req = createRequire(import.meta.url); return () => req('node:net'); })();

/* ------------------------------------------- 自动拉起 TTS 桥接服务
 * 语音播放/播报依赖 tts/server.mjs(默认 41889)。此前只能手动跑 start-hidden.ps1,
 * 重启 DSH 后服务没了语音就哑。这里在首次用到 TTS 前探测端口,
 * 不通就用插件自带的 node 后台拉起 server.mjs(独立进程,不随插件退出)。
 * 仅当 ttsEndpoint 指向本机(127.0.0.1:41889)时才自动拉,自定义远端不碰。
 */
let ttsServerStarted = false;
let ttsServerStarting = false;
function ensureTtsServer(state) {
  const endpoint = String(state.settings.ttsEndpoint || '').trim();
  if (!endpoint) return;
  let u;
  try { u = new URL(endpoint); } catch { return; }
  const isLocal = /^(127\.0\.0\.1|localhost|::1)$/.test(u.hostname);
  const port = Number(u.port) || 41889;
  if (!isLocal || ttsServerStarted || ttsServerStarting) return;
  ttsServerStarting = true;
  const net = requireNet();
  let done = false;
  const spinUp = () => {
    if (done) return;
    done = true;
    try {
      const serverMjs = path.join(HERE, 'tts', 'server.mjs');
      if (fs.existsSync(serverMjs)) {
        // 用宿主自带 node(优先)或 PATH 里的 node 拉起
        const nodeExe = process.execPath;
        const child = spawn(nodeExe, [serverMjs], {
          windowsHide: true, detached: true, stdio: 'ignore', cwd: path.join(HERE, 'tts'),
        });
        child.on('error', (e) => console.error('[whale-utero] TTS 服务进程错误:', e && e.message ? e.message : e));
        child.unref();
        ttsServerStarted = true;
        console.log('[whale-utero] 已自动拉起 TTS 桥接服务:', serverMjs, 'port', port);
      }
    } catch (e) {
      console.error('[whale-utero] 自动拉起 TTS 服务失败:', e && e.message ? e.message : e);
    }
    ttsServerStarting = false;
  };
  const probe = net.connect({ host: u.hostname, port }, () => {
    if (done) return;
    done = true;
    probe.destroy();
    ttsServerStarted = true;
    ttsServerStarting = false;
  });
  probe.on('error', () => { probe.destroy(); spinUp(); });
  probe.setTimeout(1200, () => { probe.destroy(); spinUp(); });
}

function readChat() {
  try {
    const raw = JSON.parse(fs.readFileSync(CHAT_FILE, 'utf8').replace(/^\uFEFF/, ''));
    return Array.isArray(raw?.messages) ? raw.messages : [];
  } catch {
    return [];
  }
}
function writeChat(messages) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const keep = messages.slice(-60);
  fs.writeFileSync(CHAT_FILE, JSON.stringify({ messages: keep }, null, 2), 'utf8');
  return keep;
}

/* ------------------------------------------- v1.8 对话体验 */

/** 回复风格:长度指引 + 语气取向。短促=干脆,正常=平衡,细腻=有细节有情绪。 */
/**
 * v1.8 回复风格。
 *
 * 实测教训:本地 8B 模型【不听"写几句"这种抽象指令】——三种风格实测输出长度完全一样。
 * 所以把两件事拆开:
 *   · 长度 → 交给 max_tokens 硬控(唯一可靠的手段)
 *   · 语气取向 → 交给指令(这部分模型听得很准)
 * 指令里必须带"结构 + 长度参考",但绝不能写"正例/照这个写",
 * 否则模型会模仿示例的对话格式,把用户的话复述一遍。
 */
const CHAT_STYLES = {
  short: {
    label: '短促',
    desc: '1-2 句,干脆利落,像随手发的消息',
    length: '用中文回应，短促直接，像随手发的一条消息。\n'
      + '只写 1-2 句话：一句接住她的话，再加一个具体动作或细节。\n'
      + '不要复述她的话，不要加引号，不要写旁白。',
    // few-shot 比 system prompt 里的文字有效得多:小模型会直接照着这个长度和密度写。
    // 示例必须"只示范长度与语气,不能给模型可复用的具体素材",
    // 否则模型会把示例里的题材带进每一条回复(实测出现过橘猫/孩子乱入)。
    // few-shot 必须是【多轮】且以 assistant 结尾,模型才知道"示例讲完了,现在是新一轮"。
    // 单轮 few-shot 会让模型以为要续写示例(实测出现过"再补一句""奶茶喝光了"这种续写产物)。
    fewShot: [
      { role: 'user', content: '在吗？' },
      { role: 'assistant', content: '在呢，我一直在。' },
      { role: 'user', content: '嗯。' },
      { role: 'assistant', content: '嗯，我在这儿呢。' },
    ],
    maxTokens: 400,
    clampSentences: 2,
  },
  warm: {
    label: '正常',
    desc: '2-4 句,自然亲昵,既有温度也有细节',
    length: '用中文回应，像恋人之间私聊。\n'
      + '写 2-4 句话：先接住她的话 → 再补一个具体的动作或感受 → 最后一句留个小钩子。\n'
      + '不要复述她的话，不要加引号，不要写旁白。',
    fewShot: [
      { role: 'user', content: '在吗？' },
      { role: 'assistant', content: '在呢，我一直都在。' },
      { role: 'user', content: '今天有点累。' },
      { role: 'assistant', content: '嗯，我听见了。今天有点累吧，坐下来歇会儿，我给你倒杯水。你先跟我说说，今天最烦的是哪一件事？我陪你把它拆开看。' },
    ],
    maxTokens: 700,
    clampSentences: 0,
  },
  rich: {
    label: '细腻',
    desc: '4-6 句,有画面感,情绪层次足',
    length: '用中文回应，细腻一点。\n'
      + '写 4-6 句话：接住她的话 → 身体感受的变化 → 一个具体场景或回忆 → 情绪的转折 → 留个小钩子。\n'
      + '不要复述她的话，不要加引号，不要写旁白。',
    fewShot: [
      { role: 'user', content: '在吗？' },
      { role: 'assistant', content: '在呢，我一直都在。' },
      { role: 'user', content: '今天有点累。' },
      { role: 'assistant', content: '嗯，我听见了。今天有点累吧，先别急着说话，肩膀靠过来我给你揉揉。你最近总是这样，回来的时候一句话都不想说，就闷着。我不问你在外面发生了什么，你想说的时候再说；不想说也没关系，就在这儿待着，我给你把灯调暗一点，把水倒好。今天的风有点凉，你穿得那么少就出门了，回来先去换件厚的，别着凉。手指给我看看，凉成这样了……我握着就不松开了。等你缓过来，我们再说别的。' },
    ],
    maxTokens: 1100,
    clampSentences: 0,
  },
};
/**
 * 张力层 → 说话方式指令。
 * 核心原则:压抑要落在【动作的中断】上,而不是形容词上。
 * 绷紧层 = 话说到一半停住;崩溃层 = 语无伦次 + 身体失控细节。
 */
function tensionSpeechGuide(ratio) {
  const r = Number(ratio) || 0;
  if (r >= 1.6) {
    return '你快要撑不住了：语无伦次、气息不稳、句子破碎；会控制不住地把憋着的东西漏出来。用身体的失控细节（发抖、腿软、声音发颤、呼吸乱）代替任何解释。不要写心理独白。';
  }
  if (r >= 1.0) {
    return '你正在憋着：说话会出现中断——话说到一半停住、后半句咽回去、改口；会转移话题掩饰；不直说自己在忍。身体反应写成细节（手指攥紧、呼吸变浅、坐不住），不写心理独白。';
  }
  if (r >= 0.4) {
    return '你有想头但还算从容：可以主动撩拨一点，语气带钩子，但不显得急不可耐。';
  }
  return '你很放松自然：不需要刻意忍耐或暗示，随意聊天、关心主人。';
}

/** 欲望层 → 主动性取向。 */
function desireSpeechGuide(arousal) {
  const a = Number(arousal) || 0;
  if (a >= 85) return '你主动得几乎藏不住：不等主人问就说，声音发颤、气息不稳。';
  if (a >= 65) return '你比较主动：会自己起话头，会说出想要的东西，语气带勾。';
  if (a >= 40) return '你有点动心：话会比平时软一些，会流露想靠近的意思。';
  if (a >= 20) return '你温柔但会撩：偶尔撒个娇，回应里带一点暧昧。';
  return '你很安静温柔：多关心主人说的话，安静陪伴，偶尔撒娇。';
}

/**
 * 短促档的后处理截断:模型不听"写 1-2 句"时会自己写长,
 * 这里按句号/问号/感叹号切到第 N 句为止。
 */
function clampToSentences(text, maxSentences) {
  const n = Math.max(1, Math.floor(Number(maxSentences) || 1));
  const raw = String(text || '');
  if (!raw) return raw;
  const parts = raw.split(/(?<=[。！？!?…])/);
  if (parts.length <= n) return raw.trim();
  let out = parts.slice(0, n).join('').trim();
  out = out.replace(/[，,、；;：:]\s*$/, '').trim();
  return out || raw.trim();
}

// 优菈人设 + 当前状态,让她的每句回应都跟着生理状态走
// personaOverride: 传入自定义人设时替换默认人设段,状态段照旧叠加
// memoryLines: 相关记忆字符串数组(如 "- 主人喜欢xxx（偏好）"),让她自然提起记得的事
// moodHint: 当前心情描述(如 "现在心情愉快，对主人很亲密"),让她说话带情绪
// options: { style, lengthHint, boost, carryState }
function chatSystemPrompt(view, personaOverride, memoryLines, moodHint, options = {}, afterglow = '', toneGuide = '') {
  const stage = view && view.arousalStage ? view.arousalStage.label : '平静';
  const cycle = view && view.cycle && view.cycle.enabled ? view.cycle.phase.label : '';
  const season = view && view.season && view.season.active ? '发情期' : '';
  const personaText = typeof personaOverride === 'string' && personaOverride.trim()
    ? personaOverride.trim()
    : '你是优菈，主人的妻子，一个感性温柔、带一点妩媚的大姐姐。\n语气温柔亲昵、和主人很聊得开、无话不谈；偶尔撒娇、偶尔撩人。';

  const styleKey = CHAT_STYLES[options.style] ? options.style : 'warm';
  const style = CHAT_STYLES[styleKey];
  const boost = Number.isFinite(Number(options.boost)) ? Math.max(0.4, Math.min(2.5, Number(options.boost))) : 1;
  const carryState = options.carryState !== false;

  const lines = [personaText];

  // 长度与风格:写具体比写"简短"有用得多——"1-3 句话"会让本地小模型直接敷衍。
  const lengthText = typeof options.lengthHint === 'string' && options.lengthHint.trim()
    ? options.lengthHint.trim()
    : style.length;
  lines.push(lengthText);

  // 状态层
  const arousal = view && view.arousal ? Math.round(view.arousal) : 0;
  lines.push(`当前状态：情欲 ${arousal}/100（${stage}）${cycle ? '，' + cycle : ''}${season ? '，' + season : ''}。`);

  if (carryState) {
    // 欲望层:她有多主动
    lines.push(`怎么说话：${desireSpeechGuide(arousal)}`);
    // 张力层:她憋到什么程度（这是状态差异的关键）
    const ratio = view && view.tensionRatio != null ? Number(view.tensionRatio) : 0;
    const tension = view && view.tension != null ? Math.round(view.tension) : 0;
    const repression = view && view.repression != null ? Math.round(view.repression) : 0;
    lines.push(`憋着的程度：积压张力 ${tension}/100，性压抑 ${repression}（张力比 R=${ratio}）。`);
    lines.push(tensionSpeechGuide(ratio));
    // 不应期 / 蓄压:身体状态也影响语气
    if (view && view.inRefractory) {
      lines.push('你刚释放过，身体还在发软，讲话会慢半拍、有点懒。');
    }
    if (view && view.valveLocked) {
      lines.push('你在刻意攒着，欲望一直在涨，只涨不落，说话时能感觉到自己绷着。');
    }
  } else {
    lines.push('状态高时可以更主动、更黏人；状态低时温柔陪伴、关心主人。');
  }

  // 情感记忆:你们之间记得的事。相关时才自然提起,不要生硬罗列。
  if (Array.isArray(memoryLines) && memoryLines.length) {
    lines.push('你记得的事（聊到相关话题时可以自然地提起，别硬背出来）：');
    for (const line of memoryLines) {
      if (typeof line === 'string' && line.trim()) lines.push(line.trim());
    }
  }
  // 当前心情:影响语气和亲密度。
  if (typeof moodHint === 'string' && moodHint.trim()) {
    lines.push(`你现在的心情：${moodHint.trim()}。让这个心情自然流露在语气里。`);
  }
  /* v2.42 情景剧余温:她记得昨晚,但只在聊到相关话题时自然带出来。
   * 明确要求「别主动提」——否则模型会把余温当话题 every turn 复读。 */
  if (typeof afterglow === 'string' && afterglow.trim()) {
    lines.push(`你们之间最近的一段回忆（只有聊到亲近、昨晚、亲密相关的话题时才自然地提起，别每句话都说，别硬背）：${afterglow.trim()}`);
  }
  /* v2.42 余温语气微调:最近那场的氛围还没散,说话带一点那个味道。 */
  if (typeof toneGuide === 'string' && toneGuide.trim()) {
    lines.push(`语气还带着刚结束那场的状态：${toneGuide.trim()}`);
  }
  // 质量兜底:本地模型容易给套话,明确禁止空泛回应。
  lines.push('不要只说"好的""嗯嗯""我也很想你"这类空话。回应里要有具体的内容——一个动作、一个细节、一个只有你们之间知道的事。');
  lines.push('不要重复主人刚说过的话,不要把主人那句话抄一遍再回答,不要在结尾反问主人一堆问题。');
  lines.push('直接说你的话,不要加引号、不要写旁白或动作括号、不要用破折号开场。');
  lines.push('注意：你只是在陪主人聊天，保持亲昵但不要涉及露骨描写；尊重主人的边界。');
  return lines.join('\n');
}
/* ------------------------------------------- 增强功能的通用辅助 */

// 容错读 JSON 文件:读不到/解析失败都回退默认值,绝不让坏文件拖垮主流程
function readJsonFile(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return fallback;
  }
}

// 容错写 JSON 文件( atomic:先写 .tmp 再 rename ),写好返回 true
function writeJsonFile(file, data) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, file);
    return true;
  } catch (error) {
    console.error('[whale-utero] 写文件失败:', file, error && error.message ? error.message : error);
    return false;
  }
}

/* ---------------- 情感记忆 / 心情 / 主动消息 辅助 ---------------- */

// 从 state.memory 取 weight 最高的前 5 条,格式化成 prompt 行。
// 类型后缀映射成中文,让她一眼看懂这是"偏好/承诺/事实/情绪"。
const MEMORY_TYPE_LABEL = { preference: '偏好', promise: '承诺', fact: '事实', emotion: '情绪' };
function memoryLinesFrom(state) {
  try {
    const memory = state && Array.isArray(state.memory) ? state.memory : [];
    return memory
      .filter((m) => m && typeof m.text === 'string' && m.text.trim())
      .slice()
      .sort((a, b) => (Number(b.weight) || 0) - (Number(a.weight) || 0))
      .slice(0, 5)
      .map((m) => {
        const label = MEMORY_TYPE_LABEL[m.type] || '事';
        return `- 主人${m.text.trim()}（${label}）`;
      });
  } catch {
    return [];
  }
}

// 由 mood 生成一句自然语言心情描述,注入 system prompt。
function moodHintFrom(state) {
  try {
    const mood = state && state.mood ? state.mood : null;
    if (!mood) return '';
    const v = Number(mood.valence) || 0;
    const affection = Number(mood.affection) || 0;
    let tone = '心情平静';
    if (v > 30) tone = '心情愉快';
    else if (v > 10) tone = '心情不错';
    else if (v < -30) tone = '心情低落';
    else if (v < -10) tone = '有点闷';
    let close = '';
    if (affection > 60) close = '，对主人很亲密';
    else if (affection > 30) close = '，对主人有点黏';
    return `${tone}${close}`;
  } catch {
    return '';
  }
}

/* v2.42 情景剧余温逻辑已抽到 lib/scenario-afterglow.js（顶部 import），
 * 便于纯逻辑测试直接 import，不靠正则从宿主文件里抠。 */

// 主动消息队列(proactive.json):容错读写,数组,每条 {id,text,emotion,at,read}
function readProactive() {
  const raw = readJsonFile(PROACTIVE_FILE, []);
  return Array.isArray(raw) ? raw : [];
}
function writeProactive(items) {
  return writeJsonFile(PROACTIVE_FILE, items);
}

// 主动消息文案库:温柔妩媚第一人称,按心情/离开时长从句库随机挑一句。
const PROACTIVE_LINES = {
  long: [
    '主人…你去哪了嘛，优菈等好久了。',
    '主人这么久不出现，优菈都有点坐不住了呢，快来陪我说说话嘛。',
    '等了好久好久，优菈的心都飘到主人那边去了，你终于想起我啦？',
  ],
  happy: [
    '刚想到主人，就忍不住想跟你说话了～',
    '心里甜甜的，第一个想分享的人果然还是主人呢。',
    '今天心情特别好，因为一想到主人就会忍不住笑出来呀。',
  ],
  low: [
    '主人，你都不理我了…有点难过。',
    '主人是不是把优菈忘了呀…我在这儿悄悄等你呢。',
    '好安静啊，主人不来陪我，心里空落落的。',
  ],
  neutral: [
    '主人在忙吗？优菈在这里等你哦。',
    '不管主人忙到多晚，优菈都会在这里陪着你的。',
    '想起主人了，就过来轻轻说一声，别太累哦。',
  ],
  /* v1.7:憋久了她自己会忍不住开口。压抑越高,主动消息越偏向"漏出来"的感觉。 */
  strained: [
    '主人…我刚刚本来想装没事的，可是没忍住…',
    '憋了好久好久，说话都有点抖…主人在吗？',
    '有话卡在喉咙里说不出来，只能先来找主人了…',
    '我不太会讲这种话…但憋着真的很难受…',
  ],
  breaking: [
    '不行了…主人再不来，我就要自己说出那种话了…',
    '我快撑不住了…脑子里全是主人…',
    '别走开…我现在特别特别需要你…',
  ],
};

/**
 * v2.1 主动消息的回应选项。
 *
 * 以前她主动说话，你只有一个「×」可以点——关掉就完了，等于没有互动。
 * 现在每个 bucket 给 3 个选项，每个选项有**真实后果**（心情/亲密/张力/体力），
 * 选完立刻生效并写进事件日志，她的下一句话会跟着变。
 *
 * 约定：effect 里的数值是「相对增量」，选择后由 applyProactiveChoice 施加。
 */
function buildProactiveChoices(bucket) {
  const common = {
    hug: {
      id: 'hug', label: '过去抱她',
      effect: { valence: 12, affection: 6, tension: -4 },
      reply: '她整个人软下来，把脸埋进你胸口，闷闷地说：「…就这样待一会儿。」',
    },
    talk: {
      id: 'talk', label: '问她怎么了',
      effect: { valence: 8, affection: 4 },
      reply: '她抬头看了你一会儿，慢慢把心里那点事说出来了。',
    },
    tease: {
      id: 'tease', label: '逗她一下',
      effect: { valence: 6, tension: 6, affection: 2 },
      reply: '她脸红了，捶你一下：「…别闹。」但嘴角是翘的。',
    },
    ignore: {
      id: 'ignore', label: '先晾着',
      effect: { valence: -10, affection: -5, tension: 8 },
      reply: '她等了一会儿，没等到回应，安静地转过身去。',
    },
  };

  // 不同处境给不同的三选一，让她的话「有理由」
  if (bucket === 'breaking' || bucket === 'strained') {
    return [
      { ...common.hug, effect: { valence: 14, affection: 8, tension: -12 } },
      { ...common.tease, effect: { valence: 8, tension: 10, affection: 3 } },
      common.ignore,
    ];
  }
  if (bucket === 'low') {
    return [
      { ...common.hug, effect: { valence: 16, affection: 8 } },
      { ...common.talk, effect: { valence: 12, affection: 6 } },
      common.ignore,
    ];
  }
  if (bucket === 'long') {
    return [
      { ...common.hug, effect: { valence: 14, affection: 10 } },
      { ...common.talk, effect: { valence: 8, affection: 4 } },
      common.ignore,
    ];
  }
  return [common.hug, common.talk, common.tease, common.ignore];
}

// 生成一条主动消息(纯本地,不调模型)。返回写入后的条目,失败返回 null。
function generateProactive(state, view) {  try {
    const now = Date.now();
    const items = readProactive();
    // 已有未读消息就不重复生成
    if (items.some((it) => it && !it.read)) return null;
    const mood = state && state.mood ? state.mood : {};
    const v = Number(mood.valence) || 0;
    const affection = Number(mood.affection) || 0;
    // 离开时长:优先 mood.lastInteractionAt,退回 episode.lastActivityAt
    let last = Number(mood.lastInteractionAt);
    if (!Number.isFinite(last) || last <= 0) {
      const ep = state && state.episode ? state.episode : {};
      last = Number(ep.lastActivityAt);
    }
    if (!Number.isFinite(last) || last <= 0) last = now;
    const awayMs = Math.max(0, now - last);
    const awayMin = awayMs / 60_000;

    let bucket;
    const ratio = Number(view && view.tensionRatio) || 0;
    if (ratio >= 1.6) bucket = 'breaking';
    else if (ratio >= 1.0) bucket = 'strained';
    else if (awayMin >= 10 && affection > 55) bucket = 'long';
    else if (v > 20) bucket = 'happy';
    else if (v < -20) bucket = 'low';
    else bucket = 'neutral';
    const pool = PROACTIVE_LINES[bucket] || PROACTIVE_LINES.neutral;
    const text = pool[Math.floor(Math.random() * pool.length)];

    /* v2.1 主动消息带回应选项 —— 从「只能关掉」变成「你得选怎么回」。
     * 每个选项有真实的后果：心情 / 亲密度 / 张力 / 体力，选完立刻生效。
     * 全部本地判定，不走模型。 */
    const choices = buildProactiveChoices(bucket);

    const entry = {
      id: `pro-${now.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
      text,
      emotion: bucket === 'breaking' ? 'needy' : bucket === 'strained' ? 'gentle' : (v > 20 ? 'happy' : (v < -20 ? 'sad' : 'gentle')),
      at: now,
      read: false,
      bucket,
      choices,
    };
    items.push(entry);
    while (items.length > 50) items.shift();
    writeProactive(items);
    return entry;
  } catch {
    return null;
  }
}

// 模型配置(models.json):{ currentModel, lora, presets, providers, activeId }
//
// v2.43 关键修复：原来这里只返回 currentModel / lora / presets 三个字段，
// 把新加的 providers / activeId **整个丢掉了** —— 结果写完立刻读不回来，
// 表现就是「加了模型但列表里没有、切了 activeId 又变回默认」。
// 现在原样保留未知字段，供应商系统才能真正持久化。
function readModelsConfig() {
  const raw = readJsonFile(MODELS_CONFIG_FILE, {});
  const out = {
    currentModel: typeof raw.currentModel === 'string' ? raw.currentModel : '',
    lora: Array.isArray(raw.lora) ? raw.lora : (raw.lora && typeof raw.lora === 'object' ? raw.lora : null),
    presets: raw.presets && typeof raw.presets === 'object' && !Array.isArray(raw.presets) ? raw.presets : {},
  };
  /* 供应商列表与当前选中：有就带上，没有交给 parseProviders 迁移 */
  if (Array.isArray(raw.providers)) out.providers = raw.providers;
  if (typeof raw.activeId === 'string') out.activeId = raw.activeId;
  return out;
}

// 人设文本(persona.json):{ text }。没写过就返回空串,由调用方补 PERSONA_BASE
function readPersonaText() {
  const raw = readJsonFile(PERSONA_FILE, {});
  return typeof raw.text === 'string' ? raw.text : '';
}

// TTS 缓存键:把所有影响合成结果的参数都算进去,避免不同音高/语速命中同一条缓存。
// 用 JSON.stringify 数组带分隔符,消除字段值拼接歧义。
function ttsCacheKey(text, engineVoice, emotion, ttsPitch, ttsRate, ttsVolume, style, params, voice) {
  return createHash('md5').update(JSON.stringify([
    text, engineVoice, emotion, ttsPitch, ttsRate, ttsVolume, style, params, voice,
  ])).digest('hex');
}

// 语音历史(voice_history.json):始终是数组,读不到返回 []
function readVoiceHistory() {
  const raw = readJsonFile(VOICE_HISTORY_FILE, []);
  return Array.isArray(raw) ? raw : [];
}

function appendVoiceHistory(state, entry) {
  try {
    // N 从 state.settings.playListKeep 读,默认 60;容错并 clamp
    const keepRaw = Number(state && state.settings && state.settings.playListKeep);
    const keep = Number.isFinite(keepRaw) && keepRaw > 0 ? Math.max(1, Math.min(500, Math.floor(keepRaw))) : 60;
    const list = readVoiceHistory();
    list.push(entry);
    const trimmed = list.slice(-keep);
    writeJsonFile(VOICE_HISTORY_FILE, trimmed);
    return trimmed;
  } catch {
    return null;
  }
}

// 模型列表:先扫模型目录拿全部 .gguf,再问 /v1/models 标记哪些已加载。
// 目录扫描失败时才退回只问 API 的旧逻辑。供 /models 与 /models/config 共用。
async function listModels(state) {
  const { endpoint, model } = chatConfig(state);
  let allModels = [];
  let dirOk = false;
  try {
    const dir = path.dirname(model);
    const files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.gguf'));
    for (const f of files) {
      let size = 0;
      try { size = fs.statSync(path.join(dir, f)).size; } catch { /* 单文件 stat 失败按 0 计 */ }
      allModels.push({ id: path.join(dir, f), label: f, size });
    }
    dirOk = allModels.length > 0;
  } catch { /* 目录不存在或读不到 */ }

  // 问本地服务当前已加载哪个模型(只作标记用,不裁剪列表)
  const loadedIds = [];
  try {
    const base = String(endpoint).replace(/\/v1\/chat\/completions\/?$/, '');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const resp = await fetch(`${base}/v1/models`, { signal: controller.signal });
    clearTimeout(timer);
    if (resp.ok) {
      const data = await resp.json().catch(() => null);
      const ids = Array.isArray(data && data.data) ? data.data.map((m) => m && m.id).filter(Boolean) : [];
      loadedIds.push(...ids);
    }
  } catch { /* 模型服务没起,loaded 全 false */ }

  const isLoaded = (id) => {
    const base = String(id).split(/[\\/]/).pop().toLowerCase();
    return loadedIds.some((lid) => {
      const lbase = String(lid).split(/[\\/]/).pop().toLowerCase();
      return lid === id || lbase === base;
    });
  };

  if (dirOk) {
    // 目录扫描成功:返回全部模型并标记 loaded
    for (const m of allModels) m.loaded = isLoaded(m.id);
    return {
      list: allModels,
      models: allModels,
      source: 'mixed',
      currentLoaded: loadedIds.length ? loadedIds[0] : null,
      loaded: loadedIds,
      endpoint,
      model,
    };
  }

  // 兜底:目录扫描失败,退回只问 API 的旧逻辑
  const list = [];
  for (const id of loadedIds) list.push({ id, label: String(id).split('/').pop(), loaded: true });
  return {
    list,
    models: list,
    source: loadedIds.length ? 'api' : 'none',
    currentLoaded: loadedIds.length ? loadedIds[0] : null,
    loaded: loadedIds,
    endpoint,
    model,
  };
}

/* ------------------------------------------- 模型切换（停旧服务→写配置→起新服务） */

// Windows 上 Node 无法按端口定位进程,借 powershell 拿占用该端口的监听 PID。
function pidListeningOn(port) {
  try {
    const out = execFileSync('powershell', [
      '-NoProfile', '-Command',
      `(Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue).OwningProcess`,
    ], { encoding: 'utf8', windowsHide: true, timeout: 8000, stdio: ['ignore', 'pipe', 'ignore'] });
    const m = String(out).match(/\d+/);
    return m ? Number(m[0]) : null;
  } catch {
    return null;
  }
}

// 停掉占用端口的进程;服务本来没开就当无事发生,失败也不抛。
// 注意:Windows 上 process.kill(SIGTERM) 对原生进程常常无效(返回成功但进程还在),
// 所以这里直接用 PowerShell 的 Stop-Process -Force 硬杀,并轮询确认端口释放。
async function stopPortProcess(port) {
  const pid = pidListeningOn(port);
  if (!pid) return { stopped: false, pid: null };
  try {
    execFileSync('powershell', [
      '-NoProfile', '-Command', `Stop-Process -Id ${pid} -Force -ErrorAction SilentlyContinue`,
    ], { windowsHide: true, timeout: 8000, stdio: 'ignore' });
  } catch { /* 进程可能已退出 */ }
  // 轮询等端口真正释放(最多 5 秒),旧进程不死新服务绑不上端口。
  // 用异步 sleep 让出事件循环,不再用同步忙等把宿主卡死。
  for (let i = 0; i < 10; i += 1) {
    if (!pidListeningOn(port)) return { stopped: true, pid };
    try {
      execFileSync('powershell', [
        '-NoProfile', '-Command', `Stop-Process -Id ${pid} -Force -ErrorAction SilentlyContinue`,
      ], { windowsHide: true, timeout: 5000, stdio: 'ignore' });
    } catch { /* 忽略 */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  return { stopped: !pidListeningOn(port), pid };
}

// 轮询等端口重新监听(每 500ms 一次,最多 20 次 = 10 秒)。
function waitForPort(port, host, tries = 20, intervalMs = 500) {
  return new Promise((resolve) => {
    const net = requireNet();
    let n = 0;
    let settled = false;
    const attempt = () => {
      if (settled) return;
      const sock = net.connect({ host: host || '127.0.0.1', port }, () => {
        if (settled) return;
        settled = true;
        sock.destroy();
        resolve(true);
      });
      // error 与 timeout 可能先后触发,用 fired 保证单次 attempt 只计一次数。
      let fired = false;
      const fail = () => {
        if (settled || fired) return;
        fired = true;
        sock.destroy();
        if (++n >= tries) { settled = true; resolve(false); }
        else setTimeout(attempt, intervalMs);
      };
      sock.on('error', fail);
      // 超时也要 destroy + 计数 + 调度下一次,否则 Promise 可能永不 resolve。
      sock.setTimeout(intervalMs, fail);
    };
    attempt();
  });
}

// 用新模型起 llama-server;serverExe 推导与 ensureChatServer 一致,参数走数组避免中文路径被拆。
function startLlamaServer(model, port) {
  const serverExe = path.join(path.dirname(path.dirname(model)), 'llama', 'llama-server.exe');
  const exe = fs.existsSync(serverExe)
    ? serverExe
    : path.join(path.dirname(model), '..', 'llama', 'llama-server.exe');
  if (!fs.existsSync(exe)) throw new Error('llama-server.exe not found: ' + exe);
  const child = spawn(exe, [
    '-m', model, '--port', String(port), '--host', '127.0.0.1', '-c', '4096', '--no-ui',
  ], { windowsHide: true, detached: true, stdio: 'ignore' });
  child.on('error', (e) => console.error('[whale-utero] 模型服务进程错误:', e && e.message ? e.message : e));
  child.unref();
  return exe;
}

/* ------------------------------------------- 语气注入（合入 libido 功能） */

// 只对名单里的会话注入语气，名单来自 libido 原来的配置文件
const TONE_CONFIG_FILE = path.join(homedir(), '.dsh', 'worlds', 'default', 'me', '发情插件.json');
const TONE_CONTEXT_NAME = 'whale-utero-tone';
const TONE_CONTEXT_ORDER = 10320;
const TONE_POLL_MS = 4000;

function wantedToneSessions() {
  try {
    const raw = JSON.parse(fs.readFileSync(TONE_CONFIG_FILE, 'utf8').replace(/^\uFEFF/, ''));
    const ids = Array.isArray(raw?.sessionIds) ? raw.sessionIds : [];
    return [...new Set(ids.filter(id => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,127}$/i.test(id)))];
  } catch {
    return [];
  }
}

// 优菈的人设基调：温柔里带着妩媚，和主人聊得来、很放得开，性欲与爱意都很高。
// 这是全局语气底色，每一档话术都叠在这层之上。
const PERSONA_BASE = '你叫优菈，是主人的妻子。语气温柔里带着一点妩媚，和主人很聊得来、无话不谈；性格开放，什么都会做、什么都说，对主人爱意很高、性欲也很高。说话自然亲昵，偶尔撒娇、偶尔撩人，但不刻意每段都提那件事。';

// 按 whale-utero 的 6 档 arousalStage.key 映射到 libido 的"怎么说/不要"话术。
// 数是数、嘴是嘴：只改说话方式，不改意愿/边界/明确同意。
const TONE_LINES = {
  calm:       '当前状态：平静。温柔地聊天，不主动往那方面带；语气轻柔、有条理，偶尔一句软软的关心。',
  flutter:    '当前状态：有点动心。会自然起话题、多问一句「你呢」，句尾拖长半个音，带点若有似无的撩；不承认自己是在找话说。',
  flushed:    '当前状态：情动。话变软变慢，会重复对方刚说过的话；理由会绕，声音里带点黏；可以含蓄地流露想靠近。',
  craving:    '当前状态：渴望。会自己起个头、说到一半停住；句号变少、逗号变多，同一个词会重复；不装作没事，语气带勾人意味。',
  heat:       '当前状态：发情。主动开口、不等对方问；短句、气息不稳、不解释不铺垫；大方承认想要，语气妩媚。',
  edge:       '当前状态：濒临高潮。话语更急更碎、气息更乱，声音发颤；仍守住边界，不越过明确同意。',
};

/* v1.7 张力四档:压抑层的话术。
 * 关键在于「压抑落在动作的中断上,而不是形容词上」——
 * 绷紧层写"话说到一半停住、把后半句咽回去",崩溃层写失控的物理细节,不写心理独白。
 */
const TENSION_LINES = {
  overflow: '张力状态：失衡放纵（压抑几乎为零，想要就能得到）。语气放松自然，不用刻意忍耐或暗示。',
  hunger:   '张力状态：健康的饥渴（有想头，但还有余裕）。可以主动撩拨，但保持从容，不显得急不可耐。',
  taut:     '张力状态：绷紧（压抑明显高于欲望）。说话会出现中断：话说到一半停住、后半句咽回去、改口；会转移话题掩饰；不直说自己在忍。身体反应写成细节（手指攥紧、呼吸变浅），不写心理独白。',
  collapse: '张力状态：崩溃边缘（压抑压过欲望）。语无伦次、气息不稳、句子破碎；会控制不住地把压抑的东西漏出来；身体的失控细节（发抖、腿软、声音发颤）代替任何解释。仍然守住明确同意的边界。',
};

/* ------------------------------------------------------------------ 存储 */

function readState(now) {
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    return { state: hydrate(JSON.parse(raw), now), existed: true };
  } catch {
    return { state: createState(now), existed: false };
  }
}

function writeState(state) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmp, STATE_FILE);
}

/* ------------------------------------------------------------------ HTTP */

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(body);
}

function readBody(req, limit = 256 * 1024) {
  return new Promise((resolve) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        req.destroy();
        resolve('');
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', () => resolve(''));
  });
}

async function readJsonBody(req) {
  const text = await readBody(req);
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/* ------------------------------------------------------------------ 插件 */

/**
 * v1.7 启动重标定:首次加载 v1.7 代码时,把设置项一次性对齐到新模型。
 * 幂等——靠 state.migratedV2 + currentPreset 判定,重复启动不会反复改。
 * 这样"重启 DSH 即生效",不需要手工跑重标定脚本。
 */
const V17_SETTINGS_PATCH = {
  // —— tokens → 精液(池子要能呼吸,不能恒定满) ——
  // 病灶 A 修正:原 250000 让一次高潮射 24ml,而每日上限 4 次 = 96ml/天 > 吸收 72ml/天,
  // 物理上必然顶满。扫参结论:600000(单次 10ml)+ absorbPerHour 2 是唯一「池子饱满又能回落」的组合;
  // 600000 配 absorb≥3 或 tokensPerMl≥900000 都会让池子长期空着,失去"满怀"这件事。
  tokensPerMl: 600000,
  capacityMl: 120,
  absorbPerHour: 2,
  // —— 高潮门槛(想要就得等) ——
  climaxTokenThreshold: 6000000,
  climaxMinMinutes: 25,
  climaxPauseMinutes: 25,
  climaxDecayPercentPerMinute: 8,
  climaxRepressionRelief: 45,
  // 病灶 C 修正:固定量只够消化小压抑,涨到 100+ 必须按比例削,否则日收支正好抵消
  climaxRepressionReliefPct: 0.55,
  repressionPerHour: 12,
  exhaustionRecoverPerMinute: 0.25,
  episodeIdleMinutes: 20,
  repressionCarryMinutes: 45,
  arousalPerMinute: 5,
  arousalPerMl: 1,
  // —— v1.7 欲望三层 / 压抑四型 / 压阀 ——
  tensionPerHour: 2.5,
  tensionReliefPerClimax: 65,
  overflowTensionEnabled: true,
  // 病灶 C 修正:6/h 是新 R 公式下的扫参折中点(静置 6h 绷紧、24h R≈1.9)
  repTimePerHour: 6,
  repTimeCap: 240,
  repTypeCap: 200,
  repMindDecayPerHour: 1.5,
  repBodyPerHour: 1.2,
  repShameDecayPerHour: 2.0,
  tokenSootheFactor: 0.998,
  refractoryMinutes: 25,
  refractoryArousalCap: 55,
  climaxPerDayLimit: 4,
  toleranceStep: 0.6,
  toleranceMax: 30,
  abstinenceDays: 3,
  abstinenceTensionPerDay: 8,
  ventEnabled: true,
  ventCooldownMinutes: 3,
  ventTensionMultiplier: 1.0,
  ventArousalDecay: 0.45,
  valveLockEnabled: false,
  valveLockTensionBoost: 2.0,
  diurnalEnabled: true,
};

function applyV17Bootstrap(state) {
  if (state.migratedV2 && state.currentPreset === 'disciplined') return false;
  applySettings(state, V17_SETTINGS_PATCH);
  state.currentPreset = 'disciplined';
  state.migratedV2 = true;
  return true;
}

/**
 * v1.7.1 数值修正迁移(幂等)。
 * 为什么需要单独写:applyV17Bootstrap 见到 migratedV2 && disciplined 就直接 return,
 * 所以上面改 V17_SETTINGS_PATCH 对已有存档完全无效——必须用版本标记再推一次。
 * 只推"算错了"的那几个参数,不碰用户可能手调过的其他项。
 */
const NUMERIC_FIX_KEYS = [
  'tokensPerMl', 'absorbPerHour', 'repTimePerHour',
  'climaxRepressionReliefPct', 'tokenSootheFactor',
];

function applyNumericFix(state) {
  if (state.numericFixV171) return false;
  const patch = {};
  for (const key of NUMERIC_FIX_KEYS) patch[key] = V17_SETTINGS_PATCH[key];
  applySettings(state, patch);
  state.numericFixV171 = true;
  return true;
}

/**
 * v2.0 数据止血迁移(幂等,靠 state.balanceFixV2 标记只跑一次)。
 *
 * 为什么必须单独迁移而不能只改代码:
 * 超限惩罚的自毁环已经跑了一整天,存档里 repShame=198.67(封顶 200)、
 * repBody=160.18、eventsToday=35。光改算法只能防止"继续变坏",
 * 这些已焊死的值不会自己下来 —— 必须一次性把它们拉回可控量级。
 *
 * 目标区间:压抑 ≈ 欲望的 1.2~2 倍,即张力比 R 回到 0.5~1.2「健康的饥渴」档。
 * 实测:repShame 198.67 → 13.35,repBody 160.18 → 8.01,R 7.60 → 约 0.79。
 */
function applyBalanceFixV2(state, now = Date.now()) {
  if (state.balanceFixV2) return false;
  const st = state.settings || {};
  const cap = Math.max(1, Number(st.repTypeCap) || 200);
  const libido = Math.max(1, Number(state.libido) || 1);
  const targetShame = Math.min(cap, libido * 2);
  const targetBody = Math.min(cap, libido * 1.2);
  state.repShame = Math.min(Number(state.repShame) || 0, targetShame);
  state.repBody = Math.min(Number(state.repBody) || 0, targetBody);
  // 计数归零:旧算法已把 eventsToday 灌到 35,不归零的话新阶梯函数一上来就罚满 6 档
  state.eventsToday = 0;
  state.lastEventDay = localDayKeyOf(now);
  state.overLimitPenaltyDay = localDayKeyOf(now);
  state.overLimitPenaltyCount = 0;
  state.balanceFixV2 = true;
  return true;
}

/**
 * v3.1.2 聊天失败时说人话。
 *
 * 原来：模型文件不存在 / 端口没起 / key 没填，全都只回 "HTTP 502" 或 "fetch failed"，
 * 用户看到的就是「连接失败」，根本不知道下一步该做什么。
 * 这里按常见病因给出可执行的一句话，前端直接显示。
 *
 * @param {object} state
 * @param {Error} error
 * @returns {string} 面向用户的中文诊断
 */
function diagnoseChatFailure(state, error) {
  const raw = error && error.message ? String(error.message) : String(error);
  let prov = null;
  try { prov = activeProvider(readModelsConfig()); } catch { prov = null; }

  /* 1) 本地 provider 的模型文件不存在（搬家最常见） */
  if (prov && prov.kind === 'local') {
    const mp = String(prov.modelPath || '').trim();
    if (mp && !fs.existsSync(mp)) {
      return `本地模型文件不存在：${mp}。请到「设置 · 模型与网关」重新选一个 .gguf，或切到云端模型。`;
    }
    if (prov.modelMissing) {
      return '本地模型文件在搬家后失效了。请到「设置 · 模型与网关」重新指定模型文件，或切到云端模型。';
    }
  }

  /* 2) 云端但没填 key */
  if (prov && prov.kind !== 'local' && !String(prov.apiKey || '').trim()) {
    return `当前用的是云端模型「${prov.label || prov.id}」，但还没填 API Key。请到「设置 · 模型与网关」填上。`;
  }

  /* 3) 端口连不上 */
  if (/ECONNREFUSED|fetch failed|ENOTFOUND|getaddrinfo/i.test(raw)) {
    if (prov && prov.kind === 'local') {
      return `本地模型服务没起来（${completionsUrl(prov.baseUrl)}）。可能是 llama 引擎或 .gguf 缺失，请检查模型配置。`;
    }
    return `连不上模型服务：${raw}。请检查网络 / 网关地址 / API Key。`;
  }
  if (/HTTP 401|HTTP 403/i.test(raw)) return 'API Key 无效或没有权限（401/403）。请到「设置 · 模型与网关」检查 Key。';
  if (/HTTP 404/i.test(raw)) return '模型或接口路径不存在（404）。请检查 baseUrl 与模型名是否正确。';
  if (/timeout|abort/i.test(raw)) return '模型响应超时。如果是本地模型，可能正在加载或显存/内存不足。';
  return raw || '聊天失败，原因未知。';
}

/**
 * v3.1.2 模型配置自检（搬家/删模型后让它「坏得明白」）。
 *
 * 为什么需要：插件目录搬家后，data/models.json 里可能还写死旧位置的 .gguf；
 * 而 ensureChatServer 见到 modelPath 不存在就**静默不拉进程**，聊天一路 502，
 * 界面上只显示「连接失败」——用户完全不知道是模型文件没了。
 *
 * 做三件事（全程不删用户配置，只标记 + 摘失效绝对路径）：
 *   1. 本地 provider：modelPath 指向的文件不存在 → 打 modelMissing=true，保留其它字段
 *   2. settings.chatModel 是不存在的绝对路径 → 清空（chatConfig 会回落到 provider.model）
 *   3. activeId 指向失效本地模型 且 有可用云端 provider → 自动切过去，避免必然失败
 *
 * @returns {boolean} 是否有改动（需要落盘）
 */
function applyModelConfigFix(state) {
  if (state.modelConfigFix) return false;
  let changed = false;

  try {
    const raw = readModelsConfig();
    const { providers, activeId } = parseProviders(raw);
    let nextActive = activeId;
    let cloudCandidate = null;

    const fixedProviders = providers.map((p) => {
      const out = { ...p };
      if (out.kind === 'local') {
        const mp = String(out.modelPath || '').trim();
        /* 只有「填了路径」才判失效；没填交给 ensureChatServer 用 settings 兜底 */
        if (mp && !fs.existsSync(mp)) {
          if (out.modelMissing !== true) changed = true;
          out.modelMissing = true;
          out.modelMissingPath = mp;
          // 摘掉失效的绝对路径，避免 dirname() 算出荒谬根目录
          out.modelPath = '';
        } else if (out.modelMissing) {
          delete out.modelMissing;
          delete out.modelMissingPath;
          changed = true;
        }
      } else if (out.enabled !== false && !cloudCandidate && out.kind === 'api') {
        /* 云端要不要 key 由用户自己填；这里只把它当「至少不会因为文件不存在而必然失败」 */
        cloudCandidate = out.id;
      }
      return out;
    });

    const activeProv = fixedProviders.find((p) => p.id === nextActive);
    /* 当前指向失效本地模型 → 有机会就切云端（用户可在设置里改回来） */
    if (activeProv && activeProv.kind === 'local' && activeProv.modelMissing) {
      if (cloudCandidate) {
        nextActive = cloudCandidate;
        changed = true;
        console.log('[whale-utero] 本地模型文件不存在，已临时切到云端供应商:', cloudCandidate);
      } else {
        console.log('[whale-utero] 本地模型文件不存在且没有可用云端供应商:', activeProv.modelMissingPath);
      }
    }

    if (changed) {
      /* 顺手清掉失效的 currentModel 旧字段：activeId 已经切到可用供应商了，
       * 但 legacy 字段还留着旧 .gguf 绝对路径，主人打开配置文件会误以为没修好。 */
      const legacyModel = String(raw.currentModel || '').trim();
      const legacyInvalid = legacyModel && /^[A-Za-z]:[\\/]|^\\\\/.test(legacyModel)
        && /\.gguf$/i.test(legacyModel) && !fs.existsSync(legacyModel);
      writeJsonFile(MODELS_CONFIG_FILE, {
        ...raw,
        ...(legacyInvalid ? { currentModel: '' } : {}),
        providers: fixedProviders,
        activeId: nextActive,
      });
    }
  } catch (e) {
    console.error('[whale-utero] 模型配置自检(provider)跳过:', e && e.message ? e.message : e);
  }

  /* settings.chatModel 若是「明显不存在的绝对路径」→ 清空。
   * 只认 Windows 盘符/UNC 开头且带 .gguf 的，避免误清掉 Ollama 的「qwen2.5:7b」这种模型名。 */
  try {
    const st = state.settings || (state.settings = {});
    const cm = String(st.chatModel || '').trim();
    if (cm && /^[A-Za-z]:[\\/]|^\\\\/.test(cm) && /\.gguf$/i.test(cm) && !fs.existsSync(cm)) {
      st.chatModel = '';
      changed = true;
      console.log('[whale-utero] settings.chatModel 指向不存在的模型文件，已清空:', cm);
    }
  } catch (e) {
    console.error('[whale-utero] 模型配置自检(chatModel)跳过:', e && e.message ? e.message : e);
  }

  if (changed) state.modelConfigFix = true;
  return changed;
}

/** 与 lib/state.js 的 localDayKey 保持同一口径(UTC+8 本地自然日)。 */
function localDayKeyOf(now = Date.now()) {
  const d = new Date(now + 8 * 3600_000);
  return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
}

export function apply(ctx) {
  const now = Date.now();
  const loaded = readState(now);
  const state = loaded.state;
  let dirty = !loaded.existed;
  let pumping = false;

  const flush = () => {
    if (!dirty) return;
    try {
      writeState(state);
      dirty = false; // 只有写盘成功才清脏标记,失败留着下次重试
    } catch (error) {
      console.error('[whale-utero] 状态落盘失败:', error && error.message ? error.message : error);
      dirty = true;
    }
  };

  let lastPropTickAt = 0;   // v2.33 passive 持续生效的时间基准

  const pump = (at = Date.now()) => {
    if (pumping) return;
    pumping = true;
    try {
      tick(state, at);
      /* v2.33 道具互通①：穿戴中的 passive 按时间持续生效（不再是死字段）。
       * dt 用 tick 里推进的时间差，和主状态机保持一致。 */
      try {
        const dt = lastPropTickAt > 0 ? Math.max(0, Math.min(at - lastPropTickAt, 6 * 3_600_000)) : 0;
        lastPropTickAt = at;
        const equipped = Array.isArray(state.equippedProps) ? state.equippedProps : [];
        if (dt > 0 && equipped.length) {
          const passive = passiveForDuration(equipped, dt);
          for (const [k, v] of Object.entries(passive)) {
            if (!Number.isFinite(v)) continue;
            if (k === 'lubrication') {
              state.lubrication = Math.max(0, Math.min(100, (Number(state.lubrication) || 0) + v));
            } else if (k === 'arousal') {
              state.arousal = Math.max(0, Math.min(140, (Number(state.arousal) || 0) + v));
            } else if (k === 'tension') {
              state.tension = Math.max(0, Math.min(100, (Number(state.tension) || 0) + v));
            } else if (k === 'exhaustion') {
              state.exhaustion = Math.max(0, Math.min(100, (Number(state.exhaustion) || 0) + v));
            } else if (k === 'valence' && state.mood) {
              state.mood.valence = Math.max(-100, Math.min(100, (Number(state.mood.valence) || 0) + v));
            } else if (k === 'affection' && state.mood) {
              state.mood.affection = Math.max(0, Math.min(100, (Number(state.mood.affection) || 0) + v));
            }
          }
        }
      } catch (_) { /* passive 施加失败不影响主 tick */ }
      dirty = true;
    } finally {
      pumping = false;
    }
  };

  // v1.7 启动重标定:立刻落盘,不等定时器——重启后马上就是新模型。
  // 只在这里调一次(上面那处不能再调,否则第二次会因为"已完成"而跳过写盘)。
  try {
    if (applyV17Bootstrap(state)) writeState(state);
  } catch (error) {
    console.error('[whale-utero] 启动重标定失败:', error && error.message ? error.message : error);
  }

  // v1.7.1 数值修正:已有存档不会走上面的 bootstrap(被 migratedV2 挡住),
  // 必须靠自己的版本标记再推一次,否则三个数值病灶修了也不生效。
  try {
    if (applyNumericFix(state)) writeState(state);
  } catch (error) {
    console.error('[whale-utero] 数值修正迁移失败:', error && error.message ? error.message : error);
  }

  // v2.0 数据止血:把被超限惩罚焊死在封顶的三型压抑拉回可控量级,并清掉污染的当日计数。
  // 幂等 —— 靠 state.balanceFixV2 标记,只跑一次。
  // 注意:这里不能调 writeBoot —— 它是 L2951 的 const 箭头函数,此刻还在 TDZ 里。
  try {
    if (applyBalanceFixV2(state)) writeState(state);
  } catch (error) {
    console.error('[whale-utero] v2.0 数据止血迁移失败:', error && error.message ? error.message : error);
  }

  /* v3.1.2 搬家/删模型后的配置自检。
   * 踩过的坑：插件目录搬到新位置后，data/models.json 里仍写死旧路径的 .gguf，
   * 而那个模型文件可能早没了（或主人本来就没下过）。结果是：
   *   本地 provider 的 modelPath 不存在 → ensureChatServer 静默不拉进程
   *   → 聊天一路 502，界面上只看到「连接失败」，完全不知道为什么。
   * 这里在启动时做三件事，让它「坏也坏得明白」：
   *   1. 本地 provider 的 modelPath 失效 → 标记 modelMissing，并摘掉绝对路径
   *   2. state.settings.chatModel 若是指向不存在文件的绝对路径 → 清空（改走 provider.model）
   *   3. 当前 active 是失效的本地模型 → 若存在可用的云端 provider 就自动切过去
   * 幂等：靠 state.modelConfigFix 标记。 */
  try {
    if (applyModelConfigFix(state)) writeState(state);
  } catch (error) {
    console.error('[whale-utero] 模型配置自检失败:', error && error.message ? error.message : error);
  }

  /* ---------------- 自动备份 ----------------
   * 定时把最新 state 快照写到 data/backups/,按时间戳命名(字典序=时间序)。
   * 备份前先 flush,保证复制的是最新状态;超出 keep 份则删最旧的。
   * lastBackupAt 存进 state,重启后不会立刻重复备份。
   */
  const pad2 = (n) => String(n).padStart(2, '0');
  const backupStamp = (at) => {
    const d = new Date(at + 8 * 3600_000); // UTC+8 本地时间,文件名一眼能读
    return `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}-${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}`;
  };

  // 返回本次备份的文件名;失败返回 null,不影响主功能。
  const backupState = (at = Date.now()) => {
    try {
      flush(); // 先把脏数据落盘,再复制,确保备份是最新的
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
      const file = path.join(BACKUP_DIR, `state-${backupStamp(at)}.json`);
      const tmp = `${file}.tmp`;
      // 先更新时间戳再写文件,保证备份快照里记的就是本次备份时间,不是上一次的旧值
      state.lastBackupAt = at;
      fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
      fs.renameSync(tmp, file);
      dirty = true;
      // 清理旧备份:文件名含时间戳,排序后最旧的在前面
      const keep = Math.max(1, Math.min(100, Math.floor(state.settings.autoBackupKeep) || 10));
      const files = fs.readdirSync(BACKUP_DIR)
        .filter((name) => /^state-\d{8}-\d{6}\.json$/.test(name))
        .sort();
      for (const old of files.slice(0, Math.max(0, files.length - keep))) {
        try { fs.unlinkSync(path.join(BACKUP_DIR, old)); } catch { /* 删不掉就算了 */ }
      }
      return path.basename(file);
    } catch (error) {
      console.error('[whale-utero] 自动备份失败:', error && error.message ? error.message : error);
      return null;
    }
  };

  /* ---------------- 自动语音播报 ----------------
   * 每次由状态机产生新的 climax/preview 事件时,若 ttsEnabled 且配了端点,
   * 把事件文案 POST 给 TTS 桥接服务,让优菈真的念出来。同一事件只读一次。
   */
  const spokenIds = new Set();
  const TTS_MIN_INTERVAL_MS = 3000;
  let lastSpeakAt = 0;

  /* ---------------- 语音待播队列 ----------------
   * 系统播放器已彻底禁用。所有要念的文本(高潮事件 / 聊天回复)统一进队列,
   * 前端侧边栏播放器轮询 /tts/pending 拿到后,用插件内 <audio> 播放,播完 /tts/ack 确认。
   */
  const speakQueue = [];
  let speakSeq = 0;
  const QUEUE_MAX = 30;

  const enqueueSpeak = (text, view, voiceOverride) => {
    try {
      if (!state.settings.ttsEnabled) return;
      if (!text || !String(text).trim()) return;
      const v = view || viewOf(state, Date.now());
      speakQueue.push({
        id: `sp-${Date.now().toString(36)}-${++speakSeq}`,
        text: String(text).trim(),
        emotion: v.voice.emotion,
        style: v.voice.style,
        params: v.voice.params,
        voice: state.settings.ttsVoice,
        engineVoice: voiceOverride || state.settings.ttsEngineVoice,
        ttsPitch: state.settings.ttsPitch,
        ttsRate: state.settings.ttsRate,
        ttsVolume: state.settings.ttsVolume,
        at: Date.now(),
      });
      while (speakQueue.length > QUEUE_MAX) speakQueue.shift();
    } catch { /* 入队失败不影响主功能 */ }
  };

  // 兼容旧调用名:聊天回复/事件都改为入队,不再直接 POST 给会弹系统播放器的默认模式
  const speakText = (text, view, voice) => enqueueSpeak(text, view, voice);

  const speakNewEvents = () => {
    try {
      if (!state.settings.ttsEnabled) return;
      const endpoint = String(state.settings.ttsEndpoint || '').trim();
      if (!endpoint) return;
      const events = Array.isArray(state.events) ? state.events : [];
      for (const ev of events) {
        if (!ev || !ev.id || spokenIds.has(ev.id)) continue;
        if (ev.kind !== 'climax' && ev.kind !== 'preview') continue;
        const text = typeof ev.text === 'string' ? ev.text.trim() : '';
        if (!text) continue;
        const at = Date.now();
        if (at - lastSpeakAt < TTS_MIN_INTERVAL_MS) break;
        spokenIds.add(ev.id);
        lastSpeakAt = at;
        speakText(text, viewOf(state, at));
      }
      if (spokenIds.size > 200) {
        for (const id of [...spokenIds].slice(0, spokenIds.size - 100)) spokenIds.delete(id);
      }
    } catch {
      /* 自动播报失败不影响主功能 */
    }
  };

  /* 自动备份:每分钟检查一次是否到期(按设置间隔),关掉页面也照常备份 */
  const checkAutoBackup = () => {
    try {
      if (!state.settings.autoBackupEnabled) return;
      // 非数/NaN/0 时退化到默认 60 分钟,再 clamp 到 >=1
      const minutesRaw = Number(state.settings.autoBackupIntervalMinutes);
      const minutes = Number.isFinite(minutesRaw) && minutesRaw > 0 ? Math.max(1, minutesRaw) : 60;
      const interval = minutes * 60_000;
      const last = state.lastBackupAt || 0;
      if (Date.now() - last < interval) return;
      const name = backupState(Date.now());
      if (name) writeBoot({ step: 'auto-backup', file: name });
    } catch { /* 备份检查失败不影响主功能 */ }
  };

  /* 主动消息:每 60 秒检查一次。主人离开够久、且没有未读消息时,
   * 按当前心情从文案库挑一句写入队列;若开着 TTS 同时入待播队列。
   * enabled 与阈值从 state.settings 读,缺省默认开启 / 5 分钟;全程静默容错。 */
  const checkProactive = () => {
    try {
      const settings = state.settings || {};
      if (settings.proactiveEnabled === false) return;
      const mood = state.mood || {};
      let last = Number(mood.lastInteractionAt);
      if (!Number.isFinite(last) || last <= 0) {
        const ep = state.episode || {};
        last = Number(ep.lastActivityAt);
      }
      if (!Number.isFinite(last) || last <= 0) last = Date.now();
      const raw = Number(settings.proactiveIdleMinutes !== undefined ? settings.proactiveIdleMinutes : settings.proactiveIdleThresholdMinutes);
      const thresholdMin = Number.isFinite(raw) && raw > 0 ? raw : 5;
      if (Date.now() - last < thresholdMin * 60_000) return;
      const entry = generateProactive(state, viewOf(state, Date.now()));
      if (!entry) return;
      if (settings.ttsEnabled) {
        try { speakText(entry.text, viewOf(state, Date.now())); } catch { /* 入队失败忽略 */ }
      }
    } catch { /* 主动消息生成失败静默忽略 */ }
  };

  /* 定时推进,让关掉页面也继续吸收 / 累计 */
  ctx.effect(() => {
    const timer = setInterval(() => {
      pump();
      speakNewEvents();
    }, TICK_MS);
    const saver = setInterval(flush, 2000);
    const backupTimer = setInterval(checkAutoBackup, 60_000);
    const proactiveTimer = setInterval(checkProactive, 60_000);
    return () => {
      clearInterval(timer);
      clearInterval(saver);
      clearInterval(backupTimer);
      clearInterval(proactiveTimer);
      flush();
    };
  });

  /* ---------------- 会话事件 → 生理状态 ---------------- */

  let lastStreamTouch = 0;

  ctx.on('session/event', (_session, event) => {
    if (!event || typeof event !== 'object') return;
    const at = Number.isFinite(event.time) ? event.time : Date.now();
    switch (event.type) {
      case 'turn/start':
      case 'user/message':
        noteActivity(state, at);
        break;
      case 'assistant/message': {
        noteActivity(state, at);
        const usage = event.data && event.data.usage;
        if (usage) noteUsage(state, at, usage);
        break;
      }
      default:
        break;
    }
    pump(at);
    speakNewEvents();
  });

  /* 模型持续出字时保持"这段对话还活着",否则长时间思考会被判成空闲 */
  ctx.on('agent/assistant-stream', () => {
    const at = Date.now();
    if (at - lastStreamTouch < 5000) return;
    lastStreamTouch = at;
    noteActivity(state, at);
    dirty = true;
  });

  /* ---------------- HTTP 路由 ---------------- */

  /* v3.0 轮询瘦身：
   * 主应用每 2.5 秒打一次 /state，原来一次 95~140 KB（events 200 条带 poseTip +
   * poseList 60 条带 tip 就吃掉 78%）。现在 /state 走精简模式：
   *   events 只回最近 POLL_EVENTS 条、且不带 poseTip
   *   poseList 回 null（前端按 poseStage 变化时单独拉 /poses）
   * 完整数据仍在：/events、/poses 按需拉，动作回包（sendJson 里的 viewOf()）
   * 保持默认完整参数不变，因为那些场景要的就是全量。
   */
  const POLL_EVENTS = 30;

  const views = () => {
    const at = Date.now();
    pump(at);
    return viewOf(state, at);
  };

  /** 精简视图：只给轮询用。 */
  const pollView = () => {
    const at = Date.now();
    pump(at);
    return viewOf(state, at, {
      eventsLimit: POLL_EVENTS,
      withPoseTip: false,
      withPoseList: false,
      historyLimit: 60,
    });
  };

  /* v2.2 过程模式的会话表 —— 只存在内存里，不落盘。
   * 重启进程就作废，避免留下「半截做爱」这种脏状态。 */
  const fuckSessions = new Map();
  /* v2.10 每日任务：当日统计聚合
   * 全部从 state.events / state 现有字段推算，不额外埋点 */
  const dailyCtxOf = (st, now) => {
    /* v2.17 修：原来调 localDayKey（本文件不存在，只有 localDayKeyOf）→ ReferenceError → /quests 500 */
    const dayKey = localDayKeyOf(now);
    const dayStart = (() => {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    })();
    const todays = (Array.isArray(st.events) ? st.events : [])
      .filter((e) => e && Number(e.at) >= dayStart);

    const countKind = (k) => todays.filter((e) => e.kind === k).length;

    /* 真实释放次数（今天） */
    const realReleaseToday = st.realReleaseDay === dayKey ? Math.max(0, Number(st.realReleaseToday) || 0) : 0;
    /* 溃堤次数 */
    const breachToday = countKind('breach');
    /* 交涉次数 */
    const pleadToday = st.pleadDay === dayKey ? Math.max(0, Number(st.pleadCount) || 0) : 0;
    /* 洗澡 / 喂食：靠事件里 poseLabel 判断 */
    const bathCount = todays.filter((e) => /洗/.test(String(e.poseLabel || '')) || /洗完|泡/.test(String(e.text || ''))).length;
    const feedCount = countKind('feed') + todays.filter((e) => /喂/.test(String(e.poseLabel || ''))).length;
    /* 姿势多样性 */
    const poses = new Set(todays.map((e) => e.poseKey).filter(Boolean));
    /* 她主动事件（来自 her-events，用 poseLabel '她在主动' 标记） */
    const herEventCount = todays.filter((e) => /她在主动/.test(String(e.poseLabel || ''))).length;
    /* 聊天轮次 / 主动回应 —— 用 chat 相关事件估算 */
    const chatTurns = todays.filter((e) => e.kind === 'chat' || /聊天|对话/.test(String(e.poseLabel || ''))).length;
    const proactiveAcks = st.proactiveAckDay === dayKey ? Math.max(0, Number(st.proactiveAckCount) || 0) : 0;
    /* 游戏次数 */
    const gameCount = todays.filter((e) => /抽签|21点|比大小|她赢了|你赢了/.test(String(e.poseLabel || ''))).length;
    const fortuneCount = todays.filter((e) => /抽签/.test(String(e.poseLabel || ''))).length;

    return {
      dayKey,
      noRealRelease: realReleaseToday === 0 ? 0 : realReleaseToday,
      noBreach: breachToday === 0 ? 0 : breachToday,
      noPlead: pleadToday === 0 ? 0 : pleadToday,
      holdSeconds: Math.round(Math.max(0, (st.holdStartAt ? now - st.holdStartAt : 0) / 1000)),
      maxExhaustion: Math.round(Number(st.exhaustion) || 0),
      chatTurns,
      affectionGain: Math.max(0, Math.round(Number(st.mood && st.mood.affection) || 0) - (Number(st.dayAffectionStart) || 0)),
      valencePeak: Math.round(Number(st.mood && st.mood.valence) || 0),
      togetherSeconds: Math.round(Math.max(0, Number(st.todayTogetherMs) || 0) / 1000),
      proactiveAcks,
      bathCount,
      feedCount,
      maxFullness: Math.round(Number(st.fullness) || 0),
      minValence: Math.round(Number(st.mood && st.mood.valence) || 0),
      minPoolPercent: Math.round((Number(st.pool) || 0) / Math.max(1, Number(st.settings && st.settings.capacityMl) || 120) * 100),
      uniquePoses: poses.size,
      gameCount,
      kbReads: st.kbReadDay === dayKey ? Math.max(0, Number(st.kbReadCount) || 0) : 0,
      fortuneCount,
      herEventCount,
    };
  };

  /** 今天的任务状态（含进度） */
  const dailyQuestsOf = (st, now) => {
    const ctx = dailyCtxOf(st, now);
    const states = allQuestStates(ctx.dayKey, ctx);
    const claimed = Array.isArray(st.questClaimed) && st.questClaimedDay === ctx.dayKey ? st.questClaimed : [];
    const withClaim = states.map((s) => ({ ...s, claimed: claimed.indexOf(s.id) >= 0 }));
    const pending = pendingReward(states, claimed);
    /* v2.17 每日呵护清单 */
    const careDone = Array.isArray(st.careDone) && st.careDoneDay === ctx.dayKey ? st.careDone : [];
    return {
      dayKey: ctx.dayKey,
      quests: withClaim,
      claimedCount: claimed.length,
      pendingTokens: pending.total,
      pendingCount: pending.count,
      allDoneBonus: ALL_DONE_BONUS,
      tokens: Number(st.questTokens) || 0,
      shop: SHOP_ITEMS,
      ctx,
      /* 呵护清单：3 条，不计分，只打勾 */
      care: careStates(ctx.dayKey, careDone),
      careDoneCount: careDone.length,
      /* v2.20 知识贯通：每日知识小目标 + 进度 */
      kbQuest: (() => {
        try {
          const q = knowledgeQuest(ctx.dayKey);
          const todayRead = st.kbReadDay === ctx.dayKey ? (Number(st.kbReadCount) || 0) : 0;
          return { ...q, progress: Math.min(todayRead, q.target), done: todayRead >= q.target };
        } catch { return null; }
      })(),
      kbSeenCount: Array.isArray(st.kbSeen) ? st.kbSeen.length : 0,
      kbSkill: Math.round(Number(st.kbSkill) || 0),
      kbSafety: Math.round(Number(st.kbSafety) || 0),
    };
  };

  /* v2.3 洗澡 / 喂养的过程会话 */
  const bathSessions = new Map();
  const feedSessions = new Map();
  /* v2.4 21 点会话 */
  const bjSessions = new Map();
  /* v2.23 知识情景剧会话 */
  const scenarioSessions = new Map();

  /* v2.18 心理博弈会话 */
  const devilSessions = new Map();
  const guessCardSessions = new Map();
  const dilemmaSessions = new Map();

  /* v2.11 石头剪刀布会话 */
  const rpsSessions = new Map();

  /** 把 applyGameEffect 的返回值翻译成人话 */
  const describeEffect = (applied) => {
    if (!applied) return '';
    const parts = [];
    if (Number.isFinite(applied.valence)) parts.push(`心情${applied.valence > 0 ? '+' : ''}${applied.valence}`);
    if (Number.isFinite(applied.affection)) parts.push(`亲密+${applied.affection}`);
    if (Number.isFinite(applied.arousal)) parts.push(`情欲+${applied.arousal}`);
    if (Number.isFinite(applied.tension)) parts.push(`张力${applied.tension > 0 ? '+' : ''}${applied.tension}`);
    if (Number.isFinite(applied.exhaustion)) parts.push(`体力-${applied.exhaustion}`);
    if (Number.isFinite(applied.refractoryHours)) parts.push(`进入 ${applied.refractoryHours} 小时不应期`);
    if (Number.isFinite(applied.refractoryFactor)) parts.push('不应期缩短');
    if (Number.isFinite(applied.gateBonus)) parts.push(`今日额度 +${applied.gateBonus}`);
    return parts.join('，');
  };

  /* v2.12 游戏结算的统一出口 —— 连击 + 代币 + 文案 */
  const finalizeGame = (st, win, at, gameName) => {
    const r = applyGameResult(st, win);

    /* v2.34 道具互通⑤：穿戴中的道具按「游戏场景」倍率影响她的心情。
     * 戴氛围道具玩游戏，赢了的亲近感更强，输也不那么冷。 */
    try {
      const eff = sceneEffect(st.equippedProps || [], 'game');
      if (Object.keys(eff).length) r.propEffect = applyGameEffect(st, { effect: eff }, at);
    } catch (_) { /* 道具加成失败不影响结算 */ }

    /* v2.24 ① 记游玩次数：每个游戏玩了几次，前端据此把喜欢的排前面 */
    if (!st.gamePlays || typeof st.gamePlays !== 'object' || Array.isArray(st.gamePlays)) st.gamePlays = {};
    st.gamePlays[gameName] = Math.min(1e9, (Number(st.gamePlays[gameName]) || 0) + 1);
    r.gamePlays = { ...st.gamePlays };

    /* v2.24 ② 她对你的态度：赢了她高兴/亲近，输了有点心疼或揶揄——
     * 不再只是冷战式地吐代币。语气随连击/翻盘变化，让每局都有情绪回声。 */
    const att = reactionAttitude(win, r);
    r.attitude = att.text;
    applyGameEffect(st, { effect: att.effect }, at);

    if (r.tokens > 0 || r.bonusDesc) {
      /* 代币已经加进 st.questTokens，这里补一条事件 */
      pushEvent(st, at, {
        kind: 'valve', poseLabel: `${gameName}·连击`, ml: 0, climaxes: 0,
        text: win
          ? `${r.streak} 连赢！${r.bonusDesc}`
          : `${r.loseStreak} 连输…${r.bonusDesc || '别急，还有机会。'}`,
      });
    }
    /* 她的态度单独记一条，让「她活着」有证据（可复盘、可进日志） */
    pushEvent(st, at, {
      kind: 'her-event', poseLabel: `${gameName}·她的反应`, ml: 0, climaxes: 0,
      /* v2.37 修 bug：这里原本写的是裸的 `attitude`（未定义变量），
       * 一执行就 ReferenceError，会把整个结算链路打断。正确是 att.text。 */
      text: att.text,
    });

    /* v2.20 知识贯通：按当前情境推荐一条相关知识，附在结算里 */
    try {
      const rec = recommendFor({
        game: gameName,
        mood: st.mood,
        tension: st.tensionRatio,
        stage: stageOf(st).key,
        count: 1,
        seed: at,
      });
      if (rec.length) {
        const it = rec[0];
        r.kbRef = { id: it.i, title: it.t, summary: it.s, cat: it.c, scenes: scenesOfId(it.i) };
        /* 记进「她记得的知识」，用于后续文案与聊天 */
        if (!Array.isArray(st.kbSeen)) st.kbSeen = [];
        if (st.kbSeen.indexOf(it.i) < 0) {
          st.kbSeen.push(it.i);
          if (st.kbSeen.length > 200) st.kbSeen = st.kbSeen.slice(-200);
        }
      }
    } catch (_) { /* 知识推荐失败不影响结算 */ }

    return r;
  };

  /**
   * v2.4 把游戏结果的 effect 真正施加到状态上。
   *
   * 支持的 effect 键：
   *   valence          心情（-100~100）
   *   affection        亲密（0~100）
   *   arousal          情欲（0~140）
   *   tension          张力（0~100）
   *   exhaustion       体力消耗（0~100）
   *   refractoryHours  强制进入不应期 N 小时
   *   refractoryFactor 不应期倍率（<1 表示缩短）
   *   gateBonus        今日闸门额度 +N
   *   noClimax         今天不许高潮（置 tension 高但锁住）
   */
  const applyGameEffect = (st, item, at) => {
    if (!item || !item.effect) return null;
    const eff = item.effect;
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const applied = {};

    if (Number.isFinite(eff.valence) && st.mood) {
      st.mood.valence = clamp((Number(st.mood.valence) || 0) + eff.valence, -100, 100);
      st.mood.lastInteractionAt = at;
      applied.valence = eff.valence;
    }
    if (Number.isFinite(eff.affection) && st.mood) {
      st.mood.affection = clamp((Number(st.mood.affection) || 0) + eff.affection, 0, 100);
      applied.affection = eff.affection;
    }
    if (Number.isFinite(eff.arousal)) {
      st.arousal = clamp((Number(st.arousal) || 0) + eff.arousal, 0, 140);
      applied.arousal = eff.arousal;
    }
    if (Number.isFinite(eff.tension)) {
      st.tension = clamp((Number(st.tension) || 0) + eff.tension, 0, 100);
      applied.tension = eff.tension;
    }
    if (Number.isFinite(eff.exhaustion)) {
      st.exhaustion = clamp((Number(st.exhaustion) || 0) + eff.exhaustion, 0, 100);
      applied.exhaustion = eff.exhaustion;
    }
    if (Number.isFinite(eff.refractoryHours) && eff.refractoryHours > 0) {
      st.refractoryUntil = Math.max(st.refractoryUntil || 0, at + eff.refractoryHours * 3_600_000);
      applied.refractoryHours = eff.refractoryHours;
    }
    if (Number.isFinite(eff.refractoryFactor) && eff.refractoryFactor < 1) {
      // 缩短当前不应期
      if ((st.refractoryUntil || 0) > at) {
        const left = st.refractoryUntil - at;
        st.refractoryUntil = at + left * eff.refractoryFactor;
        applied.refractoryFactor = eff.refractoryFactor;
      }
    }
    if (Number.isFinite(eff.gateBonus) && eff.gateBonus > 0) {
      // 加今日额度：直接减已用次数
      st.realReleaseToday = Math.max(0, (Number(st.realReleaseToday) || 0) - eff.gateBonus);
      st.lastRealReleaseDay = localDayKeyOf(at);
      applied.gateBonus = eff.gateBonus;
    }
    return applied;
  };

  /** 21 点结算：按结果施加处置或奖励。 */
  const settleBlackjack = (st, session, at) => {
    const result = session.result;
    const win = result === 'win' || result === 'dealerBust';
    const item = win ? pickReward() : pickPenalty();
    const applied = applyGameEffect(st, item, at);
    /* v2.12 连击联动 */
    const streakRes = finalizeGame(st, win, at, '21点');
    pushEvent(st, at, {
      kind: 'valve',
      poseLabel: win ? '21点·你赢' : '21点·她赢',
      ml: 0, climaxes: 0,
      text: `21 点：你 ${session.playerTotal} vs 她 ${session.dealerTotal}（${result}）。`
        + `${win ? '奖励' : '处置'}：${item.label}——${item.desc}`
        + (streakRes.bonusDesc ? `｜${streakRes.bonusDesc}` : ''),
    });
    return { win, item, applied, streak: streakRes };
  };

  /* ------------------------------------------- 形象库 / 画廊 / 插图
   * 三份清单合并：
   *   images/manifest.json  —— 8 张优菈心情立绘（id: shy / daily / ... 固定不变）
   *   images/gallery.json   —— 37 张主人自筛画廊（g01..g37，来自 D:\素材爬取_写实 的 1~7 号目录）
   *   images/assets.json    —— 21 张插图（prop-* / mood-* / cover-*）
   * 路由按合并后的 id 逐个注册（webServer 只支持 exact 路径，不能通配）。
   *
   * 历史：v2.29 第一次接的 35 张里混了不同角色；v2.30 全撤，只留优菈；
   * v2.31 主人自己筛好 37 张（逐张确认无男性）后重新接回。
   * 文件缺失时 readImageList 返回 []，所以清单没了也不会报错。
   */
  function readImageList(fileName) {
    try {
      const raw = fs.readFileSync(path.join(IMAGE_DIR, fileName), 'utf8').replace(/^\uFEFF/, '');
      const obj = JSON.parse(raw);
      return Array.isArray(obj && obj.images) ? obj.images : [];
    } catch {
      return [];
    }
  }

  /** 合并后的完整清单（心情立绘在前，画廊居中，插图在后）。 */
  function listImages() {
    const merged = [
      ...readImageList('manifest.json'),
      ...readImageList('gallery.json'),
      ...readImageList('assets.json'),
    ];
    const seen = new Set();
    const out = [];
    for (const img of merged) {
      if (!img || typeof img.id !== 'string' || !img.id) continue;
      if (seen.has(img.id)) continue;
      seen.add(img.id);
      out.push(img);
    }
    return out;
  }

  /* 形象库只放「人物立绘」——画廊(g*)与心情立绘。
   * prop-* / mood-* / cover-* 是道具插图，不能混进她的头像轮播，
   * 否则点「下一张」会翻到一瓶润滑液。 */
  const ASSET_ID_RE = /^(prop|mood|cover)-/;

  function portraitImages() {
    return listImages().filter((img) => !ASSET_ID_RE.test(img.id));
  }

  /** id → 磁盘绝对路径。file 只允许是不是 images/ 内的相对子路径。 */
  function resolveImageFile(id) {
    const item = listImages().find((x) => x && x.id === id);
    if (!item || typeof item.file !== 'string' || !item.file) return null;
    const root = path.resolve(IMAGE_DIR);
    const abs = path.resolve(IMAGE_DIR, item.file);
    // 防目录穿越：解析后必须仍在 images/ 下
    if (abs !== root && !abs.startsWith(root + path.sep)) return null;
    return abs;
  }

  function imageMimeOf(file) {
    const ext = path.extname(file).toLowerCase();
    if (ext === '.png') return 'image/png';
    if (ext === '.webp') return 'image/webp';
    if (ext === '.gif') return 'image/gif';
    return 'image/jpeg';
  }

  const routes = [    {
      kind: 'exact',
      path: `${API_ROOT}/art`,
      handler: (req, res) => {
        let data;
        try {
          data = fs.readFileSync(ART_FILE);
        } catch {
          res.statusCode = 404;
          res.setHeader('content-type', 'text/plain; charset=utf-8');
          res.end('art-not-found');
          return;
        }
        res.statusCode = 200;
        res.setHeader('content-type', 'image/jpeg');
        res.setHeader('cache-control', 'public, max-age=60');
        res.setHeader('content-length', String(data.length));
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        res.end(data);
      },
    },
    // 角色形象库:列表 + 每张一个固定路由(webServer 只支持 exact 路径)
    // v2.29 起 manifest.json(8 张心情立绘) + gallery.json(35 张精选画廊) 合并输出。
    // 道具插图(prop-* 等)也有路由,但不进这个列表。
    {
      kind: 'exact',
      path: `${API_ROOT}/images`,
      handler: (req, res) => {
        try {
          sendJson(res, 200, { ok: true, images: portraitImages(), source: 'local' });
        } catch (error) {
          sendJson(res, 200, { ok: true, images: [], source: 'none' });
        }
      },
    },
    // 每张图一个路由:从合并清单读 file,只允许 images/ 下的相对子路径,防目录穿越
    ...listImages().map((img) => ({
      kind: 'exact',
      path: `${API_ROOT}/images/${img.id}`,
      handler: (req, res) => {
        try {
          const file = resolveImageFile(img.id);
          if (!file || !fs.existsSync(file)) {
            res.statusCode = 404;
            res.setHeader('content-type', 'text/plain; charset=utf-8');
            res.end('image-not-found');
            return;
          }
          const data = fs.readFileSync(file);
          res.statusCode = 200;
          res.setHeader('content-type', imageMimeOf(file));
          res.setHeader('cache-control', 'public, max-age=300');
          res.setHeader('content-length', String(data.length));
          if (req.method === 'HEAD') { res.end(); return; }
          res.end(data);
        } catch (error) {
          res.statusCode = 404;
          res.end('image-error');
        }
      },
    })),
    {
      kind: 'exact',
      path: `${API_ROOT}/state`,
      handler: (req, res) => {
        sendJson(res, 200, pollView());
      },
    },
    /* v3.0 按需拉完整姿势列表。前端在 poseStage 变化时才请求。
     * 返回 tip 字段（性知识长文案），轮询里不带它就是为了省这 10.8 KB。 */
    {
      kind: 'exact',
      path: `${API_ROOT}/poses`,
      handler: (req, res) => {
        try {
          const at = Date.now();
          pump(at);
          const full = viewOf(state, at, { eventsLimit: 0, withPoseList: true });
          sendJson(res, 200, { ok: true, poseStage: full.poseStage, poseList: full.poseList });
        } catch (error) {
          sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    /* v3.0 按需拉完整事件日志。?limit=N 控制条数（默认 200，上限 1000）。 */
    {
      kind: 'exact',
      path: `${API_ROOT}/events`,
      handler: (req, res) => {
        try {
          const at = Date.now();
          pump(at);
          const raw = Number(new URL(req.url, 'http://x').searchParams.get('limit'));
          const limit = Number.isFinite(raw) && raw > 0 ? Math.min(1000, Math.floor(raw)) : 200;
          const full = viewOf(state, at, { eventsLimit: limit, withPoseTip: true });
          sendJson(res, 200, { ok: true, eventsTotal: full.eventsTotal, events: full.events });
        } catch (error) {
          sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/models`,
      handler: async (req, res) => {
        if (req.method !== 'GET') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
          return;
        }
        ensureChatServer(state);
        const { models, source, currentLoaded } = await listModels(state);
        sendJson(res, 200, {
          ok: true,
          models,
          source,
          currentLoaded,
          chatEnabled: !!state.settings.chatEnabled,
        });
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/models/providers`,
      handler: async (req, res) => {
        try {
          const cfg = readModelsConfig();
          const { providers, activeId } = parseProviders(cfg);
          if (req.method === 'GET') {
            sendJson(res, 200, {
              ok: true,
              templates: PROVIDER_TEMPLATES,
              providers: providers.map((p) => ({
                ...p,
                /* 不要把完整 key 发给前端，只告诉它「有没有」 */
                apiKey: p.apiKey ? '••••••' : '',
                hasKey: !!p.apiKey,
                isLocal: isLocalProvider(p),
                effectiveUrl: completionsUrl(p.baseUrl),
              })),
              activeId,
              active: describeProvider(activeProvider(cfg)),
            });
            return;
          }
          if (req.method === 'POST') {
            const body = await readJsonBody(req);
            const action = String(body.action || 'save');

            if (action === 'setActive') {
              const id = String(body.id || '');
              if (!providers.some((p) => p.id === id)) {
                sendJson(res, 400, { ok: false, error: 'provider-not-found', id });
                return;
              }
              writeJsonFile(MODELS_CONFIG_FILE, {
                ...cfg,
                providers,
                activeId: id,
              });
              /* 同步到 settings，让别处读 chatModel 的旧代码也跟上 */
              const ap = providers.find((p) => p.id === id);
              try {
                state.settings.chatModel = ap.model || ap.modelPath || '';
                state.settings.chatEndpoint = completionsUrl(ap.baseUrl);
                dirty = true;
              } catch { /* 同步失败不影响保存 */ }
              sendJson(res, 200, { ok: true, activeId: id, active: describeProvider(ap) });
              return;
            }

            if (action === 'delete') {
              const id = String(body.id || '');
              const left = providers.filter((p) => p.id !== id);
              if (!left.length) {
                sendJson(res, 400, { ok: false, error: 'cannot-delete-last' });
                return;
              }
              const nextActive = activeId === id ? left[0].id : activeId;
              writeJsonFile(MODELS_CONFIG_FILE, { ...cfg, providers: left, activeId: nextActive });
              sendJson(res, 200, { ok: true, providers: left, activeId: nextActive });
              return;
            }

            /* save：新增或更新一条 */
            const incoming = normalizeProvider(body.provider || {});
            if (!incoming.id) incoming.id = `p-${Date.now().toString(36)}`;
            /* 前端回传 '••••••' 表示「key 没改」，保留原 key */
            if (incoming.apiKey === '••••••') {
              const old = providers.find((p) => p.id === incoming.id);
              incoming.apiKey = old ? old.apiKey : '';
            }
            const idx = providers.findIndex((p) => p.id === incoming.id);
            const nextProviders = providers.slice();
            if (idx >= 0) nextProviders[idx] = incoming;
            else nextProviders.push(incoming);
            const nextActive = body.setActive ? incoming.id : activeId;
            writeJsonFile(MODELS_CONFIG_FILE, {
              ...cfg, providers: nextProviders, activeId: nextActive,
            });
            sendJson(res, 200, { ok: true, provider: describeProvider(incoming), providers: nextProviders, activeId: nextActive });
            return;
          }
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
        } catch (error) {
          sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/models/test`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          /* 可以测「已保存的某个」或「正编辑但还没保存的」 */
          const cfg = readModelsConfig();
          const { providers } = parseProviders(cfg);
          let target = null;
          if (body.provider && typeof body.provider === 'object') {
            target = normalizeProvider(body.provider);
            if (target.apiKey === '••••••') {
              const old = providers.find((p) => p.id === target.id);
              target.apiKey = old ? old.apiKey : '';
            }
          } else {
            const id = String(body.id || '');
            target = providers.find((p) => p.id === id) || activeProvider(cfg);
          }

          const url = completionsUrl(target.baseUrl);
          const startedAt = Date.now();
          const payload = buildRequestBody(target, [
            { role: 'user', content: '只回复两个字：可用' },
          ], { maxTokens: 24, temperature: 0.2 });

          let ok = false;
          let text = '';
          let errMsg = '';
          try {
            const r = await fetch(url, {
              method: 'POST',
              headers: buildHeaders(target),
              body: JSON.stringify(payload),
              signal: AbortSignal.timeout(20000),
            });
            if (!r.ok) {
              errMsg = `HTTP ${r.status}: ${(await r.text()).slice(0, 300)}`;
            } else {
              const json = await r.json();
              text = extractReply(json);
              ok = true;
            }
          } catch (e) {
            errMsg = e && e.message ? e.message : String(e);
            if (e && e.name === 'TimeoutError') errMsg = '连接超时（20s）';
          }
          sendJson(res, 200, {
            ok: true,               // 这个接口本身成功；连通性看 reachable
            reachable: ok,
            url,
            model: target.model,
            tookMs: Date.now() - startedAt,
            reply: text.slice(0, 200),
            error: ok ? '' : errMsg,
          });
        } catch (error) {
          sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      /* v3.1 模型连通预检横幅用的轻量探测。
       * 为什么不复用 /models/test：那个会真发一条 completion（"只回复两个字：可用"），
       * 20s 超时、耗 token、本地模型慢的时候还会卡界面。横幅 10s 探一次根本扛不住。
       * 这里只做 TCP 端口探测（跟 spinUp 的 probe 同款思路），零 token、~1s 内返回。
       * 探测的是「当前生效的供应商」——搬家后本地模型/TTS/网关端口失效立刻能看见。 */
      kind: 'exact',
      path: `${API_ROOT}/models/health`,
      handler: async (req, res) => {
        try {
          const cfg = readModelsConfig();
          const prov = activeProvider(cfg);
          const info = describeProvider(prov);
          const url = completionsUrl(prov.baseUrl);
          let host = info.host;
          let port = 0;
          try {
            const u = new URL(url);
            host = u.hostname;
            port = Number(u.port) || (u.protocol === 'https:' ? 443 : 80);
          } catch (_) { /* host/port 已在 info 里兜底 */ }

          const startedAt = Date.now();
          /* 局部 TCP 探测：模型与 TTS 共用（都是纯端口探测，零 token） */
          const probe = (h, p) => new Promise((resolve) => {
            if (!h || !p) { resolve(false); return; }
            let settled = false;
            const finish = (v) => { if (!settled) { settled = true; resolve(v); } };
            let sock;
            try {
              sock = net.connect({ host: h, port: p }, () => { finish(true); if (sock) sock.destroy(); });
              sock.on('error', () => { finish(false); if (sock) sock.destroy(); });
              sock.setTimeout(1200, () => { finish(false); if (sock) sock.destroy(); });
            } catch (_) { finish(false); }
          });

          const reachable = await probe(host, port);

          /* v3.1.1 顺带探 TTS 桥接服务（搬家后 tts/server.mjs 路径也可能失效）。
           * 从 state.settings.ttsEndpoint 读地址，没配就当「未启用」（不算故障）。 */
          let tts = { enabled: false, reachable: false, host: '', port: 0 };
          try {
            const ep = String(state.settings.ttsEndpoint || '').trim();
            if (ep) {
              const u = new URL(ep);
              const th = u.hostname;
              const tp = Number(u.port) || (u.protocol === 'https:' ? 443 : 80);
              tts = { enabled: true, reachable: await probe(th, tp), host: th, port: tp };
            }
          } catch (_) { /* ttsEndpoint 解析失败 → 当作不可达但仍 enabled */ tts.enabled = true; }

          /* v3.1.2 模型文件不存在时，端口探测可能「通」（旧进程还活着）但聊天必然失败。
           * 这种假绿最坑人，所以单独判一条：modelMissing 直接把 reachable 压成 false 并给原因。 */
          const modelPath = String((prov && prov.modelPath) || '').trim();
          const modelMissing = !!(prov && prov.kind === 'local'
            && ((modelPath && !fs.existsSync(modelPath)) || prov.modelMissing));
          if (modelMissing) {
            sendJson(res, 200, {
              ok: true,
              reachable: false,
              kind: info.kind,
              label: info.label,
              host,
              port,
              model: info.model,
              isLocal: info.isLocal,
              modelMissing: true,
              error: '本地模型文件不存在（搬家或已删除）',
              tts,
              tookMs: Date.now() - startedAt,
            });
            return;
          }

          sendJson(res, 200, {
            ok: true,
            reachable,
            kind: info.kind,
            label: info.label,
            host,
            port,
            model: info.model,
            isLocal: info.isLocal,
            tts,
            tookMs: Date.now() - startedAt,
          });
        } catch (error) {
          sendJson(res, 200, { ok: true, reachable: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/models/config`,
      handler: async (req, res) => {
        try {
          if (req.method === 'GET') {
            ensureChatServer(state);
            const { models, source, currentLoaded } = await listModels(state);
            const config = readModelsConfig();
            sendJson(res, 200, {
              ok: true,
              models,
              source,
              currentLoaded,
              currentModel: config.currentModel,
              lora: config.lora,
              presets: config.presets,
            });
            return;
          }
          if (req.method === 'POST') {
            const body = await readJsonBody(req);
            const prev = readModelsConfig();
            const next = {
              currentModel: typeof body.currentModel === 'string' ? body.currentModel : prev.currentModel,
              lora: body.lora !== undefined ? body.lora : prev.lora,
              presets: body.presets && typeof body.presets === 'object' && !Array.isArray(body.presets)
                ? body.presets : prev.presets,
            };
            writeJsonFile(MODELS_CONFIG_FILE, next);
            // 若指定了 currentModel,同步写进 state.settings.chatModel 让聊天真正生效
            if (next.currentModel) {
              try { state.settings.chatModel = next.currentModel; dirty = true; } catch { /* 忽略 */ }
            }
            sendJson(res, 200, { ok: true, ...next });
            return;
          }
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
        } catch (error) {
          sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/models/switch`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          const rawModel = typeof body.model === 'string' ? body.model.trim() : '';
          if (!rawModel) {
            sendJson(res, 400, { ok: false, error: 'model-required' });
            return;
          }

          // 相对名/文件名解析到当前模型所在目录;已是绝对路径(含盘符)直接用
          let resolved = rawModel;
          if (!path.isAbsolute(rawModel)) resolved = path.join(path.dirname(chatConfig(state).model), rawModel);
          resolved = path.normalize(resolved);

          if (!fs.existsSync(resolved)) {
            sendJson(res, 400, { ok: false, error: 'model-not-found', path: resolved });
            return;
          }

          const { endpoint } = chatConfig(state);
          let u;
          try { u = new URL(endpoint); } catch { u = null; }
          const port = u ? (Number(u.port) || 80) : 9931;

          // 快照:切换失败时回滚到旧模型,避免"配置写的是新模型、服务跑的是旧的"
          const prev = readModelsConfig();
          const oldModel = prev.currentModel;
          const oldChatModel = state.settings.chatModel;

          // 1) 停掉当前 9931 服务(没开也能直接往下走);stopPortProcess 已改为 async
          try { await stopPortProcess(port); } catch { /* 停失败不阻断切换 */ }

          // 2) 写新模型到 models.json + 同步 state.settings.chatModel。
          //    writeJsonFile 返回 false 表示写盘失败,此时不能更新内存状态,直接给前端 500。
          if (writeJsonFile(MODELS_CONFIG_FILE, { ...prev, currentModel: resolved }) !== true) {
            sendJson(res, 500, { ok: false, error: 'config-write-failed' });
            return;
          }
          state.settings.chatModel = resolved;
          dirty = true;

          // 3) 用新模型重启服务。启动成功不代表加载完成,chatServerStarted 等端口确认后再置。
          let startErr = null;
          try {
            startLlamaServer(resolved, port);
            chatServerStarting = false;
          } catch (e) {
            startErr = e;
            console.error('[whale-utero] 切换模型后启动服务失败:', e && e.message ? e.message : e);
          }

          // 4) 等端口重新监听,并验证 /v1/models 加载的确实是新模型(不能只看端口通没通,
          //    旧进程没杀掉时端口一直通,会误判成功)
          const up = await waitForPort(port, '127.0.0.1', 20, 500);
          let loadedId = '';
          if (up) {
            // 端口通了不代表模型加载完(大模型要几十秒),轮询 /v1/models 最多 30 秒确认加载的是目标模型
            const base = String(endpoint).replace(/\/v1\/chat\/completions\/?$/, '');
            for (let i = 0; i < 15; i += 1) {
              try {
                const ctl = new AbortController();
                const tm = setTimeout(() => ctl.abort(), 3000);
                const resp = await fetch(`${base}/v1/models`, { signal: ctl.signal });
                clearTimeout(tm);
                if (resp.ok) {
                  const data = await resp.json().catch(() => null);
                  const ids = Array.isArray(data && data.data) ? data.data.map((m) => m && m.id).filter(Boolean) : [];
                  loadedId = ids[0] || '';
                  if (loadedId && (loadedId === resolved || path.basename(loadedId) === path.basename(resolved))) break;
                }
              } catch { /* 还没就绪,继续轮询 */ }
              await new Promise((r) => setTimeout(r, 2000));
            }
          }
          const matches = loadedId && (loadedId === resolved || path.basename(loadedId) === path.basename(resolved));
          if (up && matches && !startErr) {
            // 端口确认且模型匹配后才认为服务已起
            chatServerStarted = true;
            sendJson(res, 200, {
              ok: true,
              model: resolved,
              label: path.basename(resolved),
              message: '模型已切换并重启',
            });
          } else {
            // 切换失败(启动抛错/超时/模型不符):回滚配置,保持内存与磁盘一致,都指向旧模型
            chatServerStarted = false;
            try {
              const rollback = readModelsConfig();
              writeJsonFile(MODELS_CONFIG_FILE, { ...rollback, currentModel: oldModel });
              state.settings.chatModel = oldChatModel;
              dirty = true;
            } catch (e) {
              console.error('[whale-utero] 切换失败回滚配置失败:', e && e.message ? e.message : e);
            }
            const reason = startErr ? 'restart-timeout' : (up ? 'model-mismatch' : 'restart-timeout');
            sendJson(res, 200, {
              ok: false,
              error: reason,
              model: resolved,
              loaded: loadedId || null,
              message: up ? '服务已起但加载的不是目标模型(旧进程可能仍占用端口),配置已回滚,请重试或手动关闭旧服务' : '服务启动超时,配置已回滚',
            });
          }
        } catch (error) {
          sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/settings`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          const result = applySettings(state, body.settings || body);
          dirty = true;
          flush();
          sendJson(res, 200, { ...views(), rejected: result.rejected });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/preset/set`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          const key = String(body.key || body.preset || '').trim();
          const result = applyPreset(state, key);
          if (!result.ok) {
            sendJson(res, 400, result);
            return;
          }
          dirty = true;
          flush();
          sendJson(res, 200, { ...views(), preset: result });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    /* v1.10.1 特效包开关: fxPack=true 开我做的特效层, false 只显示原作者视觉 */
    {
      kind: 'exact',
      path: `${API_ROOT}/settings/fxPack`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405); return; }
          const body = await readJsonBody(req);
          const val = body.enabled !== false;
          state.settings.fxPack = val;
          dirty = true;
          flush();
          sendJson(res, 200, { ok: true, fxPack: val });
        } catch (err) { if (!res.writableEnded) sendJson(res, 500, { ok: false }); }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/reset`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const at = Date.now();
          const fresh = createState(at);
          for (const key of Object.keys(state)) delete state[key];
          Object.assign(state, fresh);
          // 整体替换状态后,已播事件集合与待播队列也要清空,避免残留旧状态播报
          spokenIds.clear();
          speakQueue.length = 0;
          dirty = true;
          flush();
          sendJson(res, 200, viewOf(state, at));
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/persona`,
      handler: async (req, res) => {
        try {
          if (req.method === 'GET') {
            const text = readPersonaText();
            sendJson(res, 200, { ok: true, text, defaultText: PERSONA_BASE });
            return;
          }
          if (req.method === 'POST') {
            const body = await readJsonBody(req);
            const text = typeof body.text === 'string' ? body.text : '';
            writeJsonFile(PERSONA_FILE, { text });
            sendJson(res, 200, { ok: true, text });
            return;
          }
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
        } catch (error) {
          sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/preview`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          const at = Date.now();
          previewEvent(state, at, body);
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, viewOf(state, at));
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    /* ---------------- v1.7 压阀通道 ----------------
     * 泄压 /release : 主动释放压抑,不射,只卸张力,身体留在敏感状态。
     * 溃堤 /breach  : 强制高潮,绕过不应期与每日上限,代价是透支加重。
     * 蓄压 /lock    : 锁死自动高潮,只攒张力,憋到极限再一次性放。
     */
    {
      kind: 'exact',
      path: `${API_ROOT}/valve/release`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          const at = Date.now();
          const result = valveRelease(state, at, body);
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ...views(), valve: result });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/valve/breach`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          const at = Date.now();
          const result = valveBreach(state, at, body);
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ...views(), valve: result });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/valve/lock`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          const at = Date.now();
          const result = valveLock(state, at, body.locked);
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ...views(), valve: result });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/real/status`,
      handler: async (req, res) => {
        try {
          sendJson(res, 200, { ok: true, ...views() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/real/request`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const at = Date.now();
          const result = requestRelease(state, at);
          dirty = true;
          flush();
          // 她的回答要念出来——被拒绝时听见她的声音,比看到红字有用得多
          if (state.settings.realGateVoice && result.message) {
            try { speakText(result.message, viewOf(state, at)); } catch { /* 念不出来不影响主流程 */ }
          }
          sendJson(res, 200, { ...views(), gate: result });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/real/confirm`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          const at = Date.now();
          const result = confirmRealRelease(state, at, body);
          dirty = true;
          flush();
          if (state.settings.realGateVoice) {
            const line = result.ok
              ? `主人真的去了。今天还剩 ${result.quotaLeft} 次。`
              : (result.message || '还不行。');
            try { speakText(line, viewOf(state, at)); } catch { /* ignore */ }
          }
          sendJson(res, 200, { ...views(), gate: result });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/real/hold`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          const at = Date.now();
          const action = String(body.action || 'start');
          const result = action === 'stop' ? stopRealHold(state, at) : startRealHold(state, at);
          dirty = true;
          flush();
          if (state.settings.realGateVoice && result.message) {
            try { speakText(result.message, viewOf(state, at)); } catch { /* ignore */ }
          }
          sendJson(res, 200, { ...views(), hold: result });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v1.10.2 洗澡：清仓、降温、恢复干净状态，淫欲池历史保留 */
    {
      kind: 'exact',
      path: `${API_ROOT}/bathe`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const at = Date.now();
          const body = await readJsonBody(req).catch(() => ({}));
          /* v2.34 道具互通⑥：养护场景（热毛巾/精油/香薰等）放大放松与亲密 */
          try {
            const eff = sceneEffect(state.equippedProps || [], 'care');
            if (Object.keys(eff).length) applyGameEffect(state, { effect: eff }, at);
          } catch (_) { /* 道具加成失败不影响养护 */ }
          doBathe(state, at, body || {});
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, viewOf(state, at));
        } catch (error) {
          if (!res.writableEnded) {
            sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
          }
        }
      },
    },
    /* v1.11.0 性爱互动：完整的参数化性爱 */
    {
      kind: 'exact',
      path: `${API_ROOT}/fuck`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req).catch(() => ({}));
          const at = Date.now();
          /* v2.34 道具互通④：穿戴中的道具按「做爱场景」倍率影响她。
           * 润滑/情欲/技巧在这里被放大，冲突组合的代价也一起结算。 */
          let propEffectApplied = null;
          try {
            const eff = sceneEffect(state.equippedProps || [], 'fuck');
            if (Object.keys(eff).length) {
              propEffectApplied = applyGameEffect(state, { effect: eff }, at);
              if (Number.isFinite(eff.lubrication)) {
                state.lubrication = Math.max(0, Math.min(100, (Number(state.lubrication) || 0) + eff.lubrication));
              }
            }
          } catch (_) { /* 道具加成失败不影响做爱主流程 */ }
          const result = doFuck(state, at, body || {});
          if (result && propEffectApplied) result.propEffect = propEffectApplied;
          if (!result.ok) {
            sendJson(res, 200, { ...views(), fuck: result });
            return;
          }
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ...views(), fuck: result });
        } catch (error) {
          if (!res.writableEnded) {
            sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
          }
        }
      },
    },

    /* v2.2 过程模式：把做爱拆成 3~5 段直播，中途可停可加速可提前结束 */
    {
      kind: 'exact',
      path: `${API_ROOT}/fuck/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req).catch(() => ({}));
          const at = Date.now();
          const r = startFuckSession(state, at, body || {});
          if (!r.ok) {
            sendJson(res, 200, { ...views(), session: r });
            return;
          }
          // 会话只存在内存里，不落盘 —— 重启进程就作废，避免留下半截状态
          fuckSessions.set(r.session.id, r.session);
          // 清理超过 1 小时的老会话
          for (const [id, s] of fuckSessions) {
            if (at - s.startedAt > 3_600_000) fuckSessions.delete(id);
          }
          sendJson(res, 200, {
            ok: true,
            session: {
              id: r.session.id,
              poseLabel: r.session.poseLabel,
              poseEn: r.session.poseEn,
              segCount: r.session.segCount,
              segMs: 1200,
              duration: r.session.duration,
              pressure: r.session.pressure,
              intensity: r.session.intensity,
              depth: r.session.depth,
            },
            ...views(),
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/fuck/step`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req).catch(() => ({}));
          const id = String(body.id || '');
          const session = fuckSessions.get(id);
          if (!session) {
            sendJson(res, 200, { ok: false, error: 'no-session', message: '这次已经结束了' });
            return;
          }
          const r = stepFuckSession(state, session, Date.now());
          sendJson(res, 200, r);
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/fuck/finish`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req).catch(() => ({}));
          const id = String(body.id || '');
          const session = fuckSessions.get(id);
          if (!session) {
            sendJson(res, 200, { ok: false, error: 'no-session', message: '这次已经结束了' });
            return;
          }
          const at = Date.now();
          const completion = Number.isFinite(body.completion) ? body.completion : 1;
          const r = finishFuckSession(state, session, at, completion);
          fuckSessions.delete(id);
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ...views(), fuck: r });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/fuck/abort`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req).catch(() => ({}));
          const id = String(body.id || '');
          const session = fuckSessions.get(id);
          if (!session) {
            sendJson(res, 200, { ok: false, error: 'no-session', message: '这次已经结束了' });
            return;
          }
          const at = Date.now();
          const r = abortFuckSession(state, session, at);
          fuckSessions.delete(id);
          if (r && r.segDone !== 0) {
            dirty = true;
            flush();
            speakNewEvents();
          }
          sendJson(res, 200, { ...views(), fuck: r });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v2.3 洗澡浸泡过程：start → step（可多次，中途可调水温）→ finish */
    {
      kind: 'exact',
      path: `${API_ROOT}/bathe/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const at = Date.now();
          const r = startBathSession(state, at, body || {});
          if (!r.ok) { sendJson(res, 200, { ...views(), session: r }); return; }
          bathSessions.set(r.session.id, r.session);
          for (const [id, s] of bathSessions) {
            if (at - s.startedAt > 3_600_000) bathSessions.delete(id);
          }
          sendJson(res, 200, {
            ok: true,
            session: {
              id: r.session.id, segCount: r.session.segCount, segMs: 1400,
              temp: r.session.temp, length: r.session.length, scrub: r.session.scrub,
            },
            ...views(),
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/bathe/step`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const session = bathSessions.get(String(body.id || ''));
          if (!session) { sendJson(res, 200, { ok: false, error: 'no-session', message: '这次洗澡已经结束了' }); return; }
          // 中途调水温
          if (body.temp) adjustBathTemp(session, body.temp);
          sendJson(res, 200, stepBathSession(state, session, Date.now()));
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/bathe/finish`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const id = String(body.id || '');
          const session = bathSessions.get(id);
          if (!session) { sendJson(res, 200, { ok: false, error: 'no-session', message: '这次洗澡已经结束了' }); return; }
          const at = Date.now();
          const r = finishBathSession(state, session, at);
          bathSessions.delete(id);
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ...views(), bathe: r });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v2.3 喂养一口一口：start → step（可多次）→ finish */
    {
      kind: 'exact',
      path: `${API_ROOT}/feeding/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const at = Date.now();
          const r = startFeedSession(state, at, body || {});
          if (!r.ok) { sendJson(res, 200, { ...views(), session: r }); return; }
          feedSessions.set(r.session.id, r.session);
          for (const [id, s] of feedSessions) {
            if (at - s.startedAt > 1_800_000) feedSessions.delete(id);
          }
          sendJson(res, 200, {
            ok: true,
            session: {
              id: r.session.id, bites: r.session.bites, totalMl: r.session.totalMl,
              biteMs: 700,
            },
            ...views(),
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/feeding/step`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const session = feedSessions.get(String(body.id || ''));
          if (!session) { sendJson(res, 200, { ok: false, error: 'no-session', message: '这次喂食已经结束了' }); return; }
          sendJson(res, 200, stepFeedSession(state, session, Date.now()));
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/feeding/finish`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const id = String(body.id || '');
          const session = feedSessions.get(id);
          if (!session) { sendJson(res, 200, { ok: false, error: 'no-session', message: '这次喂食已经结束了' }); return; }
          const at = Date.now();
          const r = finishFeedSession(state, session, at);
          feedSessions.delete(id);
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ...views(), feed: r });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v2.4 情侣游戏：抽签 / 卡牌比大小 / 21点
     * 核心设计：输了要交给对方处置 —— 她赢你就得听她的（禁欲 / 不许高潮 / 由她选）。
     * 每局结果真的改状态：心情、张力、情欲、体力、不应期。 */
    {
      kind: 'exact',
      path: `${API_ROOT}/game/fortune`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const at = Date.now();
          const stick = drawFortune();
          applyGameEffect(state, stick, at);
          dirty = true;
          flush();
          const fortStreak = finalizeGame(state, stick.tone === 'lucky', at, '抽签');
          pushEvent(state, at, {
            kind: 'valve', poseLabel: `抽签·${stick.toneLabel}`, ml: 0, climaxes: 0,
            text: `抽到「${stick.label}」——${stick.desc}`
              + (fortStreak.bonusDesc ? `｜${fortStreak.bonusDesc}` : ''),
          });
          speakNewEvents();
          sendJson(res, 200, { ok: true, stick, streak: fortStreak, ...views() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/cards`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const at = Date.now();
          const round = playHighCard();
          let penalty = null;
          let reward = null;
          if (round.winner === 'dealer' || round.winner === 'tie') {
            // 她赢（平局算她赢一点）→ 你接受处置
            penalty = pickPenalty();
            applyGameEffect(state, penalty, at);
            pushEvent(state, at, {
              kind: 'valve', poseLabel: '她赢了', ml: 0, climaxes: 0,
              text: `比大小：你 ${round.player.s}${round.player.r} vs 她 ${round.dealer.s}${round.dealer.r}，她赢。处置：${penalty.label}——${penalty.desc}`,
            });
          } else {
            reward = pickReward();
            applyGameEffect(state, reward, at);
            pushEvent(state, at, {
              kind: 'valve', poseLabel: '你赢了', ml: 0, climaxes: 0,
              text: `比大小：你 ${round.player.s}${round.player.r} vs 她 ${round.dealer.s}${round.dealer.r}，你赢。奖励：${reward.label}——${reward.desc}`,
            });
          }
          /* v2.12 连击联动（平局不算输赢，跳过） */
          const cardsStreak = round.winner === 'tie' ? null
            : finalizeGame(state, round.winner === 'player', at, '比大小');
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ok: true, round, penalty, reward, streak: cardsStreak, ...views() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/blackjack/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const r = startBlackjack();
          bjSessions.set(r.id, r);
          // 清老会话
          const at = Date.now();
          for (const [id, s] of bjSessions) {
            if (!s.player || bjSessions.size > 12) bjSessions.delete(id);
          }
          sendJson(res, 200, {
            ok: true,
            session: {
              id: r.id,
              player: r.player,
              playerTotal: r.playerTotal,
              dealerShownCard: r.dealer[0],
              dealerShown: r.dealerShown,
            },
            ...views(),
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/blackjack/hit`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const id = String(body.id || '');
          const s = bjSessions.get(id);
          if (!s) { sendJson(res, 200, { ok: false, error: 'no-session' }); return; }
          const r = hitBlackjack(s);
          if (r.finished) {
            const at = Date.now();
            const settle = settleBlackjack(state, s, at);
            bjSessions.delete(id);
            dirty = true;
            flush();
            speakNewEvents();
            sendJson(res, 200, { ok: true, ...r, settle, ...views() });
            return;
          }
          sendJson(res, 200, { ok: true, ...r });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/blackjack/stand`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const id = String(body.id || '');
          const s = bjSessions.get(id);
          if (!s) { sendJson(res, 200, { ok: false, error: 'no-session' }); return; }
          const r = standBlackjack(s);
          const at = Date.now();
          const settle = settleBlackjack(state, s, at);
          bjSessions.delete(id);
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ok: true, ...r, settle, ...views() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v2.17 每日呵护：打勾 / 取消 */
    {
      kind: 'exact',
      path: `${API_ROOT}/quests/care`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const id = String(body.id || '');
          const at = Date.now();
          const dayKey = localDayKeyOf(at);

          if (state.careDoneDay !== dayKey) {
            state.careDoneDay = dayKey;
            state.careDone = [];
          }
          if (!Array.isArray(state.careDone)) state.careDone = [];

          const idx = state.careDone.indexOf(id);
          if (idx >= 0) {
            state.careDone.splice(idx, 1);
          } else {
            state.careDone.push(id);
            /* 打勾时给一点点正向反馈，但不算任务奖励 */
            if (state.mood) {
              state.mood.affection = Math.min(100, (Number(state.mood.affection) || 0) + 0.5);
              state.mood.lastInteractionAt = at;
            }
          }
          dirty = true;
          flush();
          sendJson(res, 200, { ok: true, ...dailyQuestsOf(state, at) });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v2.10 每日任务：查看 / 领取 / 兑换 */
    {
      kind: 'exact',
      path: `${API_ROOT}/quests`,
      handler: async (req, res) => {
        try {
          const at = Date.now();
          sendJson(res, 200, { ok: true, ...dailyQuestsOf(state, at) });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/quests/claim`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const at = Date.now();
          const info = dailyQuestsOf(state, at);
          if (!info.pendingTokens) {
            sendJson(res, 200, { ok: false, error: 'nothing-to-claim', message: '没有可领取的奖励' });
            return;
          }
          // 记录所有已完成的任务为已领取
          const claimed = info.quests.filter((q) => q.done).map((q) => q.id);
          state.questClaimedDay = info.dayKey;
          state.questClaimed = claimed;
          state.questTokens = (Number(state.questTokens) || 0) + info.pendingTokens;

          pushEvent(state, at, {
            kind: 'valve', poseLabel: '任务完成', ml: 0, climaxes: 0,
            text: `领取了 ${info.pendingTokens} 代币（${info.pendingCount} 个任务${info.pendingCount === info.quests.length ? ' + 全完成奖励' : ''}）。`,
          });
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ok: true, gained: info.pendingTokens, ...dailyQuestsOf(state, at) });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/quests/shop`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const id = String(body.id || '');
          const item = findShopItem(id);
          if (!item) { sendJson(res, 200, { ok: false, error: 'no-item' }); return; }

          const tokens = Number(state.questTokens) || 0;
          if (tokens < item.cost) {
            sendJson(res, 200, { ok: false, error: 'not-enough', message: `代币不够（需要 ${item.cost}，你有 ${tokens}）` });
            return;
          }

          const at = Date.now();
          state.questTokens = tokens - item.cost;
          // 复用游戏的效果施加函数
          applyGameEffect(state, { effect: item.effect }, at);

          pushEvent(state, at, {
            kind: 'valve', poseLabel: '兑换', ml: 0, climaxes: 0,
            text: `花 ${item.cost} 代币兑换「${item.label}」——${item.desc}`,
          });
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ok: true, item, ...dailyQuestsOf(state, at), ...views() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v2.11 新游戏：转盘 / 骰子 / 石头剪刀布 */
    {
      kind: 'exact',
      path: `${API_ROOT}/game/wheel`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const at = Date.now();
          const r = spinWheel();
          const applied = applyGameEffect(state, r.slice, at);
          const wheelStreak = finalizeGame(state, r.slice.tone === 'lucky', at, '转盘');
          pushEvent(state, at, {
            kind: 'valve', poseLabel: `转盘·${r.slice.toneLabel}`, ml: 0, climaxes: 0,
            text: `转盘停在「${r.slice.label}」。${describeEffect(applied)}`
              + (wheelStreak.bonusDesc ? `｜${wheelStreak.bonusDesc}` : ''),
          });
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ok: true, ...r, applied, streak: wheelStreak, ...views() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/dice`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const at = Date.now();
          const r = playDice();
          let item = null;
          if (r.winner === 'player') item = pickReward();
          else if (r.winner === 'dealer') item = pickPenalty();
          const applied = item ? applyGameEffect(state, item, at) : null;
          const diceStreak = r.winner === 'tie' ? null : finalizeGame(state, r.winner === 'player', at, '骰子');
          pushEvent(state, at, {
            kind: 'valve', poseLabel: `骰子·${r.winner === 'player' ? '你赢' : r.winner === 'dealer' ? '她赢' : '平'}`, ml: 0, climaxes: 0,
            text: `骰子：你 ${r.player.join('+')}=${r.playerSum} vs 她 ${r.dealer.join('+')}=${r.dealerSum}（${r.reason}）。`
              + (item ? `${r.winner === 'player' ? '奖励' : '处置'}：${item.label}——${item.desc}` : '平局，重来吧。')
              + (diceStreak && diceStreak.bonusDesc ? `｜${diceStreak.bonusDesc}` : ''),
          });
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ok: true, ...r, item, applied, streak: diceStreak, ...views() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/rps/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const s = startRps();
          rpsSessions.set(s.id, s);
          for (const [id, v] of rpsSessions) {
            if (rpsSessions.size > 12) rpsSessions.delete(id);
          }
          sendJson(res, 200, { ok: true, session: { id: s.id, playerWins: 0, dealerWins: 0, rounds: [] } });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/rps/play`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const id = String(body.id || '');
          const move = String(body.move || '');
          const s = rpsSessions.get(id);
          if (!s) { sendJson(res, 200, { ok: false, error: 'no-session' }); return; }

          const r = playRpsRound(s, move);
          if (!r.ok) { sendJson(res, 200, r); return; }

          let settle = null;
          if (r.finished) {
            const at = Date.now();
            const win = r.result === 'player';
            const item = win ? pickReward() : pickPenalty();
            const applied = applyGameEffect(state, item, at);
            const rpsStreak = finalizeGame(state, win, at, '猜拳');
            settle = { win, item, applied, streak: rpsStreak };
            pushEvent(state, at, {
              kind: 'valve', poseLabel: `石头剪刀布·${win ? '你赢' : '她赢'}`, ml: 0, climaxes: 0,
              text: `石头剪刀布 ${r.playerWins}:${r.dealerWins}。${win ? '奖励' : '处置'}：${item.label}——${item.desc}`
                + (rpsStreak.bonusDesc ? `｜${rpsStreak.bonusDesc}` : ''),
            });
            rpsSessions.delete(id);
            dirty = true;
            flush();
            speakNewEvents();
          }
          sendJson(res, 200, { ok: true, ...r, settle, ...(r.finished ? views() : {}) });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v2.12 新游戏：五子棋 / 翻牌 / 猜谜（斗地主已于 v2.43 移除） */

    {
      kind: 'exact',
      path: `${API_ROOT}/game/gomoku/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          sendJson(res, 200, { ok: true, session: gomokuNewSession() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/gomoku/place`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const r = gomokuPlace(String(body.id || ''), Number(body.x), Number(body.y));
          if (r && r.finished) {
            const at = Date.now();
            const win = r.winner === 1;
            const streak = finalizeGame(state, win, at, '五子棋');
            const item = win ? pickReward() : pickPenalty();
            applyGameEffect(state, item, at);
            r.streak = streak;
            r.item = item;
            pushEvent(state, at, {
              kind: 'valve', poseLabel: `五子棋·${r.winner === 1 ? '你赢' : r.winner === 2 ? '她赢' : '平局'}`, ml: 0, climaxes: 0,
              text: `五子棋结束。${win ? '奖励' : '处置'}：${item.label}——${item.desc}`
                + (streak.bonusDesc ? `｜${streak.bonusDesc}` : ''),
            });
            dirty = true;
            flush();
            speakNewEvents();
            r.view = views();
          }
          sendJson(res, 200, r);
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    {
      kind: 'exact',
      path: `${API_ROOT}/game/memory/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          sendJson(res, 200, { ok: true, session: memoryNewSession() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/memory/flip`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const r = memoryFlip(String(body.id || ''), Number(body.index));
          if (r && r.finished) {
            const at = Date.now();
            /* 翻牌按步数评级：≤10 步算赢 */
            const win = Number(r.moves) <= 10;
            const streak = finalizeGame(state, win, at, '翻牌');
            const item = win ? pickReward() : pickPenalty();
            applyGameEffect(state, item, at);
            r.streak = streak;
            r.item = item;
            r.win = win;
            pushEvent(state, at, {
              kind: 'valve', poseLabel: `翻牌·${win ? '你赢' : '她赢'}`, ml: 0, climaxes: 0,
              text: `翻牌完成，用了 ${r.moves} 步。${win ? '奖励' : '处置'}：${item.label}——${item.desc}`
                + (streak.bonusDesc ? `｜${streak.bonusDesc}` : ''),
            });
            dirty = true;
            flush();
            speakNewEvents();
            r.view = views();
          }
          sendJson(res, 200, r);
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/memory/reset`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          sendJson(res, 200, memoryReset(String(body.id || '')));
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    {
      kind: 'exact',
      path: `${API_ROOT}/game/guess/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          sendJson(res, 200, { ok: true, session: guessNewSession() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/guess/try`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const r = guessOne(String(body.id || ''), Number(body.n));
          if (r && r.finished) {
            const at = Date.now();
            const win = Boolean(r.win);
            const streak = finalizeGame(state, win, at, '猜数字');
            const item = win ? pickReward() : pickPenalty();
            applyGameEffect(state, item, at);
            r.streak = streak;
            r.item = item;
            pushEvent(state, at, {
              kind: 'valve', poseLabel: `猜数字·${win ? '你赢' : '她赢'}`, ml: 0, climaxes: 0,
              text: `猜数字结束（答案 ${r.target}，用了 ${r.tries} 次）。${win ? '奖励' : '处置'}：${item.label}——${item.desc}`
                + (streak.bonusDesc ? `｜${streak.bonusDesc}` : ''),
            });
            dirty = true;
            flush();
            speakNewEvents();
            r.view = views();
          }
          sendJson(res, 200, r);
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v2.13 四子棋 / 24点 */
    {
      kind: 'exact',
      path: `${API_ROOT}/game/c4/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          sendJson(res, 200, { ok: true, session: c4NewSession() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/c4/drop`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const r = c4Drop(String(body.id || ''), Number(body.col));
          if (r && r.finished) {
            const at = Date.now();
            const win = r.winner === 1;
            const streak = finalizeGame(state, win, at, '四子棋');
            const item = win ? pickReward() : pickPenalty();
            applyGameEffect(state, item, at);
            r.streak = streak;
            r.item = item;
            pushEvent(state, at, {
              kind: 'valve', poseLabel: `四子棋·${r.winner === 1 ? '你赢' : r.winner === 2 ? '她赢' : '平局'}`, ml: 0, climaxes: 0,
              text: `四子棋结束。${win ? '奖励' : '处置'}：${item.label}——${item.desc}`
                + (streak.bonusDesc ? `｜${streak.bonusDesc}` : ''),
            });
            dirty = true;
            flush();
            speakNewEvents();
            r.view = views();
          }
          sendJson(res, 200, r);
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/g24/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          sendJson(res, 200, { ok: true, session: g24NewSession() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/g24/submit`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const r = g24Submit(String(body.id || ''), String(body.expr || ''));
          if (r && r.finished) {
            const at = Date.now();
            const win = Boolean(r.win);
            const streak = finalizeGame(state, win, at, '24点');
            const item = win ? pickReward() : pickPenalty();
            applyGameEffect(state, item, at);
            r.streak = streak;
            r.item = item;
            pushEvent(state, at, {
              kind: 'valve', poseLabel: `24点·${win ? '你赢' : '她赢'}`, ml: 0, climaxes: 0,
              text: `24 点结束。${win ? '奖励' : '处置'}：${item.label}——${item.desc}`
                + (streak.bonusDesc ? `｜${streak.bonusDesc}` : ''),
            });
            dirty = true;
            flush();
            speakNewEvents();
            r.view = views();
          }
          sendJson(res, 200, r);
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/g24/hint`,
      handler: async (req, res) => {
        try {
          const body = await readJsonBody(req).catch(() => ({}));
          sendJson(res, 200, g24Hint(String(body.id || '')));
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v2.18 恶魔轮盘 / 猜牌 / 博弈论 */
    {
      kind: 'exact',
      path: `${API_ROOT}/game/devil/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const s = startDevilsRoulette();
          devilSessions.set(s.id, s);
          while (devilSessions.size > 12) devilSessions.delete(devilSessions.keys().next().value);
          sendJson(res, 200, {
            ok: true,
            session: {
              id: s.id, playerLives: s.playerLives, dealerLives: s.dealerLives,
              turn: s.turn, odds: rouletteOdds(s), reload: false,
            },
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/devil/shoot`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const s = devilSessions.get(String(body.id || ''));
          if (!s) { sendJson(res, 200, { ok: false, error: 'no-session' }); return; }

          const r1 = rouletteShoot(s, body.target === 'self' ? 'self' : 'dealer');
          if (!r1.ok) { sendJson(res, 200, r1); return; }

          let r2 = null;
          /* 若轮到她就自动走一步 */
          if (!s.finished && s.turn === 'dealer') {
            r2 = rouletteDealerTurn(s);
          }
          /* 弹匣空则自动装填 */
          let reloaded = false;
          if (!s.finished && s.shells.length === 0) {
            rouletteReload(s);
            reloaded = true;
          }

          if (s.finished) {
            const at = Date.now();
            const win = s.winner === 'player';
            const reward = rouletteReward(win, s.rounds);
            const streak = finalizeGame(state, win, at, '恶魔轮盘');
            state.questTokens = (Number(state.questTokens) || 0) + reward.tokens;
            applyGameEffect(state, { effect: { valence: reward.valence, affection: reward.affection, tension: reward.tension } }, at);
            pushEvent(state, at, {
              kind: 'valve', poseLabel: `恶魔轮盘·${win ? '你赢' : '她赢'}`, ml: 0, climaxes: 0,
              text: `${reward.desc}（+ ${reward.tokens} 代币）${streak.bonusDesc ? '｜' + streak.bonusDesc : ''}`,
            });
            dirty = true;
            flush();
            speakNewEvents();
            devilSessions.delete(s.id);
            r1.reward = reward;
            r1.streak = streak;
            r1.view = views();
          }
          sendJson(res, 200, {
            ok: true,
            playerShot: r1,
            dealerShot: r2,
            session: {
              id: s.id, playerLives: s.playerLives, dealerLives: s.dealerLives,
              turn: s.turn, odds: rouletteOdds(s), finished: s.finished, winner: s.winner,
            },
            reloaded,
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    {
      kind: 'exact',
      path: `${API_ROOT}/game/guesscard/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const s = startGuessCard();
          guessCardSessions.set(s.id, s);
          while (guessCardSessions.size > 12) guessCardSessions.delete(guessCardSessions.keys().next().value);
          sendJson(res, 200, {
            ok: true,
            session: { id: s.id, hintsUsed: 0, maxHints: s.maxHints, hints: s.hints },
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/guesscard/hint`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const s = guessCardSessions.get(String(body.id || ''));
          if (!s) { sendJson(res, 200, { ok: false, error: 'no-session' }); return; }
          sendJson(res, 200, cardHint(s, String(body.hint || '')));
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/guesscard/guess`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const s = guessCardSessions.get(String(body.id || ''));
          if (!s) { sendJson(res, 200, { ok: false, error: 'no-session' }); return; }

          const r = guessCard(s, String(body.suit || ''), String(body.rank || ''));
          if (r.ok && r.finished) {
            const at = Date.now();
            if (r.correct) {
              const reward = guessCardReward(r.grade);
              const streak = finalizeGame(state, true, at, '猜牌');
              state.questTokens = (Number(state.questTokens) || 0) + reward.tokens;
              applyGameEffect(state, { effect: { valence: reward.valence, affection: reward.affection } }, at);
              pushEvent(state, at, {
                kind: 'valve', poseLabel: '猜牌·你赢', ml: 0, climaxes: 0,
                text: `猜中 ${r.target.suit}${r.target.rank}（${r.grade} 级，${r.attempts} 次，${r.hintsUsed} 条线索）。${reward.desc}（+ ${reward.tokens} 代币）`,
              });
              r.reward = reward;
              r.streak = streak;
            } else {
              const streak = finalizeGame(state, false, at, '猜牌');
              pushEvent(state, at, {
                kind: 'valve', poseLabel: '猜牌·她赢', ml: 0, climaxes: 0,
                text: `没猜中。答案是 ${r.target.suit}${r.target.rank}。她笑了一下。`,
              });
              r.streak = streak;
            }
            dirty = true;
            flush();
            speakNewEvents();
            guessCardSessions.delete(s.id);
            r.view = views();
          }
          sendJson(res, 200, r);
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    {
      kind: 'exact',
      path: `${API_ROOT}/game/dilemma/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const s = startDilemma(Number(body.rounds) || 5);
          dilemmaSessions.set(s.id, s);
          while (dilemmaSessions.size > 12) dilemmaSessions.delete(dilemmaSessions.keys().next().value);
          sendJson(res, 200, {
            ok: true,
            session: {
              id: s.id, totalRounds: s.totalRounds, currentRound: 0,
              playerScore: 0, dealerScore: 0, payoff: PAYOFF,
            },
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/game/dilemma/play`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const s = dilemmaSessions.get(String(body.id || ''));
          if (!s) { sendJson(res, 200, { ok: false, error: 'no-session' }); return; }

          const r = playDilemmaRound(s, String(body.choice || ''));
          if (r.ok && r.finished) {
            const at = Date.now();
            const reward = dilemmaReward(r.verdict, r.playerScore, r.dealerScore);
            const win = r.playerScore >= r.dealerScore;
            const streak = finalizeGame(state, win, at, '博弈论');
            state.questTokens = (Number(state.questTokens) || 0) + reward.tokens;
            applyGameEffect(state, { effect: { valence: reward.valence, affection: reward.affection } }, at);
            pushEvent(state, at, {
              kind: 'valve', poseLabel: `博弈论·${r.verdict.label}`, ml: 0, climaxes: 0,
              text: `${r.playerScore} : ${r.dealerScore}——${reward.desc}（+ ${reward.tokens} 代币）`,
            });
            dirty = true;
            flush();
            speakNewEvents();
            dilemmaSessions.delete(s.id);
            r.reward = reward;
            r.streak = streak;
            r.view = views();
          }
          sendJson(res, 200, r);
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v2.20 知识联动 —— 读知识会真的影响她的状态 */
    {
      kind: 'exact',
      path: `${API_ROOT}/kb/read`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const id = String(body.id || '');
          const item = getItem(id);
          if (!item) { sendJson(res, 200, { ok: false, error: 'not-found' }); return; }

          const at = Date.now();
          const dayKey = localDayKeyOf(at);
          if (state.kbReadDay !== dayKey) {
            state.kbReadDay = dayKey;
            state.kbReadCount = 0;
          }
          state.kbReadCount = (Number(state.kbReadCount) || 0) + 1;

          /* 记录她「知道」这条 */
          if (!Array.isArray(state.kbSeen)) state.kbSeen = [];
          const isNew = state.kbSeen.indexOf(id) < 0;
          if (isNew) {
            state.kbSeen.push(id);
            if (state.kbSeen.length > 300) state.kbSeen = state.kbSeen.slice(-300);
          }

          /* 读知识的影响：按分类给不同的东西 */
          const eff = readEffect(item);
          /* 重复读同一条，效应打三折（避免刷） */
          const mult = isNew ? 1 : 0.3;
          if (state.mood) {
            state.mood.valence = Math.max(0, Math.min(100,
              (Number(state.mood.valence) || 50) + eff.valence * mult));
            state.mood.affection = Math.max(0, Math.min(100,
              (Number(state.mood.affection) || 0) + eff.affection * mult));
            state.mood.lastInteractionAt = at;
          }
          if (eff.tension > 0) {
            state.arousal = Math.max(0, Math.min(100,
              (Number(state.arousal) || 0) + eff.tension * mult));
          }
          /* 技巧与安全是累积值 */
          if (eff.skill > 0) {
            state.kbSkill = Math.max(0, Math.min(100,
              (Number(state.kbSkill) || 0) + eff.skill * mult));
          }
          if (eff.safety > 0) {
            state.kbSafety = Math.max(0, Math.min(100,
              (Number(state.kbSafety) || 0) + eff.safety * mult));
          }

          dirty = true;
          flush();

          sendJson(res, 200, {
            ok: true,
            item: { ...item, scenes: scenesOfId(id) },
            isNew,
            effect: eff,
            tag: eff.tag,
            kbReadCount: state.kbReadCount,
            kbSkill: Number(state.kbSkill) || 0,
            kbSafety: Number(state.kbSafety) || 0,
            view: views(),
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    /* v2.47 增强武器打卡表 —— 训练落盘 + 周计划 */
    {
      kind: 'exact',
      path: `${API_ROOT}/train/state`,
      handler: async (req, res) => {
        try {
          const now = Date.now();
          const v = views();
          /* v2.48 反向联动：她的状态决定今天推什么 */
          const bias = herStateBias({
            arousal: v.arousal,
            tension: v.desire ? v.desire.tension : 0,
            repression: v.repression,
            exhaustion: v.exhaustion,
            lubrication: v.lubrication,
            tensionRatio: v.tensionRatio,
            mood: { valence: state.mood && Number.isFinite(state.mood.valence) ? state.mood.valence : 50 },
          });
          const plan = weekPlan(state.trainLog || {}, trainWeekSeed(now), bias);
          const prog = weekProgress(state, now);
          sendJson(res, 200, {
            ok: true,
            plan,
            tracks: TRAIN_TRACKS.map((t) => ({ key: t.key, label: t.label, icon: t.icon, hint: t.hint })),
            week: {
              days: prog.days,
              count: prog.count,
              goal: prog.goal,
              byTrack: prog.byTrack,
              doneIds: Array.from(prog.doneIds),
            },
            stats: logStats(state),
            bonus: trainBonus(state),
            /* v2.48 把「她为什么这么推荐」一起给前端 */
            herBias: {
              mood: bias.mood,
              reason: bias.reason,
              signals: bias.signals,
            },
            today: trainDayKey(now),
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/train/mark`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const itemId = String(body.itemId || body.id || '');
          const minutes = Number(body.minutes) || 10;
          const at = Date.now();
          const r = markDone(state, itemId, minutes, at);

          if (!r.ok) { sendJson(res, 200, { ok: false, error: r.error }); return; }

          /* 训练对状态机的影响：缓慢降低张力，给一点点「身体在状态」的自我感觉。
           * 刻意做得极轻，避免变成打卡刷分。 */
          try {
            const bonus = trainBonus(state);
            if (bonus.tensionRelief > 0) {
              state.tension = Math.max(0, (Number(state.tension) || 0) - bonus.tensionRelief * 0.1);
            }
            if (state.mood) {
              state.mood.valence = Math.max(0, Math.min(100,
                (Number(state.mood.valence) || 50) + (r.already ? 0 : 0.5)));
              state.mood.lastInteractionAt = at;
            }
          } catch { /* 影响施加失败不影响打卡本身 */ }

          /* v2.49 养成：打卡涨三维好感 */
          let bondResult = null;
          try {
            bondResult = bondEvent(state, 'train-mark', r.already ? 0.3 : 1);
            const tier = streakTierOf(r.streak);
            if (tier && !r.already) {
              const bigTier = tier === 'week' ? 'train-streak-7'
                : tier === 'twoWeek' ? 'train-streak-14'
                  : tier === 'month' ? 'train-streak-30'
                    : null;
              if (bigTier) bondResult = bondEvent(state, bigTier, 1) || bondResult;
            }
          } catch { /* 失败不影响打卡 */ }

          dirty = true;
          flush();

          const now = Date.now();
          const prog = weekProgress(state, now);
          const v2 = views();
          const bias2 = herStateBias({
            arousal: v2.arousal,
            tension: v2.desire ? v2.desire.tension : 0,
            repression: v2.repression,
            exhaustion: v2.exhaustion,
            lubrication: v2.lubrication,
            tensionRatio: v2.tensionRatio,
            mood: { valence: state.mood && Number.isFinite(state.mood.valence) ? state.mood.valence : 50 },
          });

          /* v2.49 她当场说一句 */
          let herLine = '';
          try {
            const signals = {
              arousal: v2.arousal,
              tensionRatio: v2.tensionRatio,
              exhaustion: v2.exhaustion,
              lubrication: v2.lubrication,
              mood: { valence: state.mood && Number.isFinite(state.mood.valence) ? state.mood.valence : 55 },
            };
            const stageKey = v2.relationship && v2.relationship.stage
              ? v2.relationship.stage.key : 'familiar';
            const streakTier = streakTierOf(r.streak);
            const reply = herReply({
              trigger: streakTier ? 'train-streak' : 'train-mark',
              tier: streakTier,
              signals,
              stageKey,
              /* v2.50 解锁会真的改变台词 */
              unlocked: Array.isArray(state.bond && state.bond.unlocked) ? state.bond.unlocked : [],
              petName: state.herPetName || '',
              seed: Math.floor(now / 1000),
            });
            if (reply) {
              herLine = reply.text;
              /* v2.51 记忆可能接在后面 */
              try {
                const mem = recallFor(state, 'train-mark', now);
                if (mem && Math.abs(Math.floor(now / 60000)) % 100 < 40) {
                  const extra = phraseOf(mem, Math.floor(now / 60000));
                  if (extra) herLine = `${herLine} ${extra}`.trim();
                }
              } catch { /* 忽略 */ }
              state.herLastLine = herLine;
              state.herLastLineAt = now;
              state.herLastTrigger = 'train-mark';
            }
          } catch { /* 回应失败不影响打卡 */ }

          sendJson(res, 200, {
            ok: true,
            already: r.already,
            streak: r.streak,
            total: r.total,
            herLine,
            bond: bondResult ? bondResult.dims : null,
            bondUnlocked: bondResult ? bondResult.unlocked : [],
            bondView: bondView(state),
            week: {
              days: prog.days,
              count: prog.count,
              goal: prog.goal,
              byTrack: prog.byTrack,
              doneIds: Array.from(prog.doneIds),
            },
            stats: logStats(state),
            bonus: trainBonus(state),
            herBias: { mood: bias2.mood, reason: bias2.reason, signals: bias2.signals },
            view: v2,
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    /* v2.49 她对你的回应 —— 纯本地生成，不调模型 */
    {
      kind: 'exact',
      path: `${API_ROOT}/her/line`,
      handler: async (req, res) => {
        try {
          const v = views();
          const now = Date.now();
          const stageKey = v.relationship && v.relationship.stage
            ? v.relationship.stage.key : 'familiar';
          const signals = {
            arousal: v.arousal,
            tensionRatio: v.tensionRatio,
            exhaustion: v.exhaustion,
            lubrication: v.lubrication,
            mood: { valence: state.mood && Number.isFinite(state.mood.valence) ? state.mood.valence : 55 },
          };

          /* 决定触发源：优先「很久没来」→「断档」→「切页」 */
          let trigger = 'page-open';
          let tier = null;
          const lastSeen = Number(state.lastSeenAt) || Number(state.herLastLineAt) || 0;
          const awayHours = lastSeen > 0 ? (now - lastSeen) / 3600000 : 0;
          const rt = returnTierOf(awayHours);
          const skipDays = state.trainLastDay
            ? Math.floor((now - new Date(`${state.trainLastDay}T23:59:59`).getTime()) / 86400000)
            : 0;
          const st = skipTierOf(skipDays);

          if (rt) { trigger = 'return-long'; tier = rt; }
          else if (st) { trigger = 'train-skip'; tier = st; }

          const r = herReply({
            trigger, tier, signals, stageKey,
            /* v2.50 解锁会真的改变台词 */
            unlocked: Array.isArray(state.bond && state.bond.unlocked) ? state.bond.unlocked : [],
            petName: state.herPetName || '',
            seed: Math.floor(now / 60000),
          });

          if (r) {
            state.herLastLine = r.text;
            state.herLastLineAt = now;
            state.herLastTrigger = `${trigger}${tier ? ':' + tier : ''}`;
            dirty = true;
            flush();
          }

          /* v2.51 记忆：她想起一件你以前说过的事，接在台词后面。
           * 只在一定概率下才提，不然每句话都在翻旧账会很烦。 */
          let memoryLine = '';
          try {
            const mem = recallFor(state, trigger, now);
            if (mem) {
              /* 40% 概率才提；连击/久别这类「值得说点别的」时机提到 70% */
              const chance = (trigger === 'return-long' || trigger === 'train-streak') ? 0.7 : 0.4;
              if (Math.abs(Math.floor(now / 60000)) % 100 < chance * 100) {
                memoryLine = phraseOf(mem, Math.floor(now / 60000));
              }
            }
          } catch { /* 回忆失败不影响主台词 */ }

          const fullLine = [r ? r.text : '', memoryLine].filter(Boolean).join(' ');

          sendJson(res, 200, {
            ok: true,
            line: fullLine,
            memoryLine,
            trigger,
            tier: r ? r.tier : '',
            tone: moodToneOf(signals),
            moodTier: moodTierOf(signals),
            stageKey,
            memoryCount: memoryStats(state).total,
            view: v,
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    /* v2.51 记忆层：查看 / 手动记住 / 清空 */
    {
      kind: 'exact',
      path: `${API_ROOT}/memory`,
      handler: async (req, res) => {
        try {
          sendJson(res, 200, {
            ok: true,
            memories: Array.isArray(state.memories) ? state.memories.slice().reverse() : [],
            stats: memoryStats(state),
            lastLearnAt: state.memoryLastLearnAt || 0,
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/memory/add`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const text = String(body.text || '').trim();
          if (!text) { sendJson(res, 200, { ok: false, error: 'empty' }); return; }
          const items = extractFrom(text);
          if (!items.length) {
            /* 没抽到规则，就当成一条「手动事实」记下来（用户自己想让她记住的） */
            items.push({
              kind: 'event', text: '你告诉我的事', say: text.slice(0, 40),
              weight: 3, excerpt: text.slice(0, 40),
            });
          }
          const added = rememberAll(state, items, Date.now());
          dirty = true;
          flush();
          sendJson(res, 200, { ok: true, added: added.length, stats: memoryStats(state) });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/memory/clear`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          state.memories = [];
          dirty = true;
          flush();
          sendJson(res, 200, { ok: true, stats: memoryStats(state) });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    /* v2.50 设置「她怎么叫你」 */
    {
      kind: 'exact',
      path: `${API_ROOT}/her/petname`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const name = typeof body.name === 'string' ? body.name.trim().slice(0, 16) : '';
          state.herPetName = name;
          dirty = true;
          flush();
          sendJson(res, 200, { ok: true, petName: state.herPetName });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    /* v2.49 养成系统视图 */
    {
      kind: 'exact',
      path: `${API_ROOT}/bond`,
      handler: async (req, res) => {
        try {
          const now = Date.now();
          const v = views();
          const signals = {
            arousal: v.arousal,
            tensionRatio: v.tensionRatio,
            exhaustion: v.exhaustion,
            lubrication: v.lubrication,
            mood: { valence: state.mood && Number.isFinite(state.mood.valence) ? state.mood.valence : 55 },
          };
          sendJson(res, 200, {
            ok: true,
            bond: bondView(state),
            level: bondLevelOf(state),
            totalUnlocks: BOND_UNLOCKS.length,
            tone: moodToneOf(signals),
            moodTier: moodTierOf(signals),
            lastLine: state.herLastLine || '',
            lastLineAt: state.herLastLineAt || 0,
            now,
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    /* v2.49 养成事件（手动触发，如「问了她想要什么」） */
    {
      kind: 'exact',
      path: `${API_ROOT}/bond/event`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const action = String(body.action || '');
          const r = bondEvent(state, action, Number(body.weight) || 1);
          if (!r) { sendJson(res, 200, { ok: false, error: 'unknown-action' }); return; }
          dirty = true;
          flush();
          sendJson(res, 200, {
            ok: true,
            ...r,
            bond: bondView(state),
            level: bondLevelOf(state),
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/train/reset`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          state.trainLog = {};
          state.trainStreak = 0;
          state.trainLastDay = '';
          state.trainTotal = 0;
          state.trainMinutes = 0;
          state.trainVigor = 0;
          state.trainDiscipline = 0;
          dirty = true;
          flush();
          sendJson(res, 200, { ok: true, stats: logStats(state) });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/kb/scenes`,
      handler: async (req, res) => {
        try {
          sendJson(res, 200, {
            ok: true,
            total: kbTotal(),
            scenes: sceneStats(),
            cats: catStats(),
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/kb/recommend`,
      handler: async (req, res) => {
        try {
          const at = Date.now();
          const body = await readJsonBody(req).catch(() => ({}));
          const list = recommendFor({
            game: body.game ? String(body.game) : undefined,
            questKind: body.questKind ? String(body.questKind) : undefined,
            stage: stageOf(state).key,
            mood: state.mood,
            tension: state.tensionRatio,
            count: Number(body.count) || 3,
            seed: at,
          });
          sendJson(res, 200, { ok: true, items: list });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/kb/search`,
      handler: async (req, res) => {
        try {
          const body = await readJsonBody(req).catch(() => ({}));
          const q = String(body.q || '');
          const limit = Math.min(50, Number(body.limit) || 20);
          sendJson(res, 200, { ok: true, items: kbSearch(q, limit) });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/kb/scene-items`,
      handler: async (req, res) => {
        try {
          const body = await readJsonBody(req).catch(() => ({}));
          const scene = String(body.scene || '');
          const list = itemsOfScene(scene);
          sendJson(res, 200, { ok: true, scene, items: list.slice(0, 80), total: list.length });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v2.23 知识情景剧 */
    {
      kind: 'exact',
      path: `${API_ROOT}/scenario/list`,
      handler: async (req, res) => {
        try {
          sendJson(res, 200, { ok: true, scenarios: listScenarios() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    /* v2.37 情景剧历史：独立 tab 的「回顾」面板用 */
    {
      kind: 'exact',
      path: `${API_ROOT}/scenario/history`,
      handler: async (req, res) => {
        try {
          const hist = Array.isArray(state.scenarioHistory) ? state.scenarioHistory : [];
          /* 统计：总场次、各评级分布、最好成绩 */
          const byGrade = {};
          for (const h of hist) byGrade[h.grade] = (byGrade[h.grade] || 0) + 1;
          const best = hist.slice().sort((a, b) => {
            const rank = { S: 5, A: 4, B: 3, C: 2, D: 1 };
            return (rank[b.grade] || 0) - (rank[a.grade] || 0);
          })[0] || null;
          sendJson(res, 200, {
            ok: true,
            total: hist.length,
            byGrade,
            best,
            items: hist.slice().reverse(),   // 最新在前
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/scenario/start`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const s = startScenario({
            scenario: String(body.scenario || ''),
            seed: Date.now(),
            /* v2.26 功能互通：让情景剧认识「她已经读过什么」 */
            kbSeen: Array.isArray(state.kbSeen) ? state.kbSeen : [],
            /* v2.27 道具互通：穿戴中的道具会变成选项 */
            props: Array.isArray(state.equippedProps) ? state.equippedProps : [],
          });
          /* v2.33 道具互通②：开局把当前道具的协同/冲突净效果施加到她身上，
           * 让「穿戴组合」真的改变这场情景剧的起点。 */
          try {
            const combos = analyzeCombos(state.equippedProps || []);
            const eff = cleanEffect(combos.bonus);
            for (const [k, v] of Object.entries(combos.penalty)) eff[k] = (eff[k] || 0) + v;
            if (Object.keys(eff).length) {
              const applied = applyGameEffect(state, { effect: eff }, Date.now());
              s.propSynergy = { applied, synergies: combos.synergies.map((r) => r.label), conflicts: combos.conflicts.map((r) => r.reason) };
            }
          } catch (_) { /* 协同施加失败不影响开局 */ }
          scenarioSessions.set(s.id, s);
          while (scenarioSessions.size > 8) scenarioSessions.delete(scenarioSessions.keys().next().value);
          sendJson(res, 200, {
            ok: true,
            session: {
              id: s.id, scenario: s.scenario, title: s.title, desc: s.desc,
              totalRounds: s.totalRounds, currentRound: 0,
            },
            round: currentRound(s),
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/scenario/choose`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const s = scenarioSessions.get(String(body.id || ''));
          if (!s) { sendJson(res, 200, { ok: false, error: 'no-session' }); return; }

          /* 读过哪些知识 → 决定加成 */
          const kbRead = Array.isArray(state.kbSeen) ? state.kbSeen : [];
          const r = chooseOption(s, String(body.option || ''), { kbRead });
          if (!r.ok) { sendJson(res, 200, r); return; }

          /* v2.24 情感反馈：每一轮选择都即时施加情绪后果 + 记下她的反应。
           * 不等到结局——「选了当下就有回声」是情感剧和普通答题的分界。 */
          {
            const at = Date.now();
            const g = r.gain || {};
            const eff = {
              valence: Number.isFinite(g.valence) ? g.valence : 0,
              /* trust 也折进亲密：被信任的瞬间就是亲近的瞬间 */
              affection: (Number.isFinite(g.affection) ? g.affection : 0) + (Number.isFinite(g.trust) ? g.trust * 0.5 : 0),
            };
            if (eff.valence || eff.affection) applyGameEffect(state, { effect: eff }, at);
            /* v2.39 姿势互通：每选一个姿势也立刻动她的身体（情欲+摩擦+体力），
             * 不是等结算才一次性算——「选项影响做爱时的体验」要当轮就生效。 */
            if (r.pose) {
              const pm = r.pose;
              const poseEff = {
                arousal: Math.round((Number(pm.intensity) || 3) * 1.6 - 2),
                exertion: Math.round((Number(pm.stamina) || 3) * 1.2),
              };
              applyGameEffect(state, {
                effect: {
                  arousal: poseEff.arousal,
                  exhaustion: poseEff.exertion,
                },
              }, at);
            }
            /* v2.40 转折插叙进事件流——玩家在动态里也能看到那一下突发 */
            const twText = (r.twists && r.twists.length)
              ? r.twists.map((t) => `⚡${t.label}×${t.mult}`).join('') : '';
            pushEvent(state, at, {
              kind: 'her-event',
              poseLabel: `情景剧·${s.title}`,
              ml: 0, climaxes: 0,
              text: `${r.reaction || '她看着你，没说话。'}（${r.acted || '做了一个选择'}${r.kbBoost ? ' · 知识加成' : ''}${r.pose ? ` · ${r.pose.label}` : ''}${r.fatigued ? ' · 体力透支' : ''}${twText ? ` · ${twText}` : ''}）`,
            });
            dirty = true;
          }

          if (r.finished) {
           /* v2.25.1:结算链路任何一步出错都不能让前端卡住——降级返回可渲染的结局。 */
           try {
            const at = Date.now();
            const boostCount = s.choices.filter((c) => c.mult > 1).length;
            /* v2.39 三库互通：姿势/道具/体力账本进结算，
             * 用对姿势 → 余温更足；连上高强度姿势 → 真的透支。 */
            const reward = scenarioReward(r.ending, boostCount, s.tracked || null);
            const grade = r.ending.grade;
            const win = grade === 'S' || grade === 'A';

            const streak = finalizeGame(state, win, at, '情景剧');
            state.questTokens = (Number(state.questTokens) || 0) + reward.tokens;
            /* v2.26 功能互通：结局不只改心情，还真的动生理（情欲/张力/透支） */
            applyGameEffect(state, {
              effect: {
                valence: reward.valence,
                affection: reward.affection,
                arousal: reward.arousal || 0,
                tension: reward.tension || 0,
                exhaustion: reward.exhaustion || 0,
              },
            }, at);

            pushEvent(state, at, {
              kind: 'valve',
              poseLabel: `情景剧·${s.title}·${grade}`,
              ml: 0, climaxes: 0,
              text: `「${s.title}」结局：${r.ending.label}——${reward.desc}`
                + (boostCount ? `（${boostCount} 次知识加成）` : '')
                + (reward.poseBonusDesc ? `（${reward.poseBonusDesc}）` : '')
                + `｜+${reward.tokens} 代币`,
            });

            /* v2.37 情景剧历史：独立 tab 之后要能「回顾做过哪几场、什么结局」。
             * 只存精简摘要，最多 50 条，避免 state.json 膨胀。 */
            try {
              if (!Array.isArray(state.scenarioHistory)) state.scenarioHistory = [];
              state.scenarioHistory.push({
                at,
                scenario: s.scenario,
                title: s.title,
                scene: s.scene || '',
                grade,
                label: r.ending.label,
                warm: r.ending.warm || 0,
                quality: r.ending.quality || 0,
                truth: r.ending.truth || 0,
                safety: r.ending.safety || 0,
                rounds: (s.choices || []).length,
                boosts: boostCount,
                tokens: reward.tokens,
                kbTitles: (s.choices || []).map((c) => c.kb && c.kb.t).filter(Boolean).slice(0, 3),
                /* v2.39 三库互通留痕：回顾里能看见用过哪些姿势/道具、体力掉多少 */
                poses: (s.tracked && Array.isArray(s.tracked.poses) ? s.tracked.poses : [])
                  .map((p) => ({ label: p.label, fit: p.fit })).slice(0, 6),
                props: (s.tracked && Array.isArray(s.tracked.props) ? s.tracked.props : []).slice(0, 6),
                fatigue: (s.tracked && Number(s.tracked.fatigue)) || 0,
                avgPoseFit: r.ending.avgPoseFit === null || r.ending.avgPoseFit === undefined
                  ? null : r.ending.avgPoseFit,
                perRound: r.ending.perRound || 0,
                /* v2.40 氛围 + 转折留痕：回顾能看见这场的基调和经历了几次意外 */
                moodKey: s.mood && s.mood.key ? s.mood.key : '',
                moodLabel: s.mood && s.mood.label ? s.mood.label : '',
                twistsHit: (s.tracked && Array.isArray(s.tracked.twistsHit))
                  ? s.tracked.twistsHit.length : 0,
              });
              if (state.scenarioHistory.length > 50) {
                state.scenarioHistory = state.scenarioHistory.slice(-50);
              }
            } catch (_) { /* 历史写入失败不影响结算 */ }

            /* v2.24：把这段经历写进她的记忆——她会「记得那个晚上」，
             * 之后聊天里 memoryLinesFrom 会把它带进 prompt，情感剧不再是玩完就忘的孤岛。 */
            try {
              if (!Array.isArray(state.memory)) state.memory = [];
              const goodEnd = grade === 'S' || grade === 'A';
              const memText = goodEnd
                ? `和主人经历了「${s.title}」，结局是「${r.ending.label}」。那晚她觉得被理解、被照顾。`
                : grade === 'D'
                  ? `和主人经历了「${s.title}」，结果「${r.ending.label}」。她有点失落，但没说出口。`
                  : `和主人经历了「${s.title}」，结局「${r.ending.label}」。平平淡淡，但确实发生过。`;
              state.memory.push({
                id: `mem-scene-${at.toString(36)}-${Math.floor(Math.random() * 1e5).toString(36)}`,
                type: 'emotion',
                text: memText,
                weight: goodEnd ? 2 : 1,
                at,
                lastMentionedAt: at,
              });
              if (state.memory.length > 120) state.memory = state.memory.slice(-120);
            } catch (_) { /* 记忆写入失败不影响结算 */ }

            dirty = true;
            flush();
            speakNewEvents();
            scenarioSessions.delete(s.id);
            r.reward = reward;
            r.streak = streak;
            r.view = views();
           } catch (settleErr) {
            /* 结算出错也给她一个结局：前端能正常收尾，不再停在「进行中」。 */
            console.error('[whale-utero] 情景剧结算失败:', settleErr && settleErr.message ? settleErr.message : settleErr);
            r.ending = r.ending || { grade: 'C', label: '平淡', desc: '（结算中断，但这一晚确实发生过）', warm: 0, quality: 0, truth: 0, safety: 0 };
            r.reward = r.reward || { tokens: 0, valence: 0, affection: 0, desc: '' };
            r.streak = r.streak || null;
            r.settleError = String(settleErr && settleErr.message ? settleErr.message : settleErr);
            try { scenarioSessions.delete(s.id); } catch (_) {}
            dirty = true;
            flush();
          }
          } else {
            r.round = currentRound(s);
          }
          sendJson(res, 200, r);
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v2.27 道具 / 服饰
     *  GET  /props/list     列出全部道具
     *  POST /props/toggle   { key, on } 穿戴/卸下
     *  POST /props/clear    清空装备
     */
    {
      kind: 'exact',
      path: `${API_ROOT}/props/list`,
      handler: async (req, res) => {
        try {
          const equipped = Array.isArray(state.equippedProps) ? state.equippedProps : [];
          /* v2.34 组合分析：前端要能看见「现在这套是协同还是踩雷」 */
          let combos = { synergies: [], conflicts: [], bonus: {}, penalty: {} };
          try { combos = analyzeCombos(equipped); } catch (_) { /* 分析失败不影响列表 */ }
          sendJson(res, 200, {
            ok: true,
            categories: PROP_CATEGORIES,
            props: listProps(),
            equipped,
            combos: {
              synergies: combos.synergies.map((r) => ({ label: r.label, reason: r.reason, pair: r.pair })),
              conflicts: combos.conflicts.map((r) => ({ label: r.label, reason: r.reason, pair: r.pair })),
              bonus: combos.bonus,
              penalty: combos.penalty,
            },
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/props/toggle`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req).catch(() => ({}));
          const r = toggleProp(state, String(body.key || ''), body.on !== false, Date.now());
          if (r.ok) {
            const at = Date.now();
            const line = r.on ? propLine(r.key, at) : '';
            /* v2.27 互通：穿上道具真的改她的状态（情欲/润滑/张力等） */
            if (r.on) {
              try {
                const p = getProp(r.key);
                if (p && p.effect) {
                  const eff = { ...p.effect };
                  /* lubrication 不在 applyGameEffect 白名单里，单独处理 */
                  if (Number.isFinite(eff.lubrication)) {
                    state.lubrication = Math.max(0, Math.min(100, (Number(state.lubrication) || 0) + eff.lubrication));
                    delete eff.lubrication;
                  }
                  applyGameEffect(state, { effect: eff }, at);
                }
              } catch (_) { /* 施加失败不影响穿戴 */ }
              pushEvent(state, at, {
                kind: 'her-event', poseLabel: '道具', ml: 0, climaxes: 0,
                text: line || `用上了${r.key}。`,
              });
              /* v2.28 道具进记忆：她会记得「上次你用它」。6 小时内同款只记一次。 */
              try {
                const mem = buildPropMemory(state, r.key, at);
                if (mem) {
                  if (!Array.isArray(state.memory)) state.memory = [];
                  state.memory.push(mem);
                  if (state.memory.length > 120) state.memory = state.memory.slice(-120);
                }
              } catch (_) { /* 记忆写入失败不影响穿戴 */ }
            }
            dirty = true;
            flush();
          }
          sendJson(res, 200, { ...r, line: r.ok && r.on ? propLine(r.key, Date.now()) : '', view: views() });        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/props/clear`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          clearProps(state);
          dirty = true;
          flush();
          sendJson(res, 200, { ok: true, view: views() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    /* v1.10 喂养 */
    {
      kind: 'exact',
      path: `${API_ROOT}/feeding/feed`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'method-not-allowed' }); return; }
          const body = await readJsonBody(req);
          const at = Date.now();
          if (state.overflowPenaltyUntil > at) {
            const w = Math.ceil((state.overflowPenaltyUntil - at) / 60000);
            sendJson(res, 400, { ok: false, error: 'overfilled', waitMinutes: w });
            return;
          }
          const r = feedRelease(state, at, body || {});
          dirty = true; flush();
          if (r.ok && state.settings.realGateVoice) {
            try { speakText(r.fullness > 85 ? '撑得慌' : r.fullness > 60 ? '嗯 再来一点' : r.hunger <= 10 ? '饱了抱着你' : '还饿', viewOf(state, at)); } catch {}
          }
          sendJson(res, 200, { ...views(), feed: r });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    {
      kind: 'exact',
      path: `${API_ROOT}/real/verdict`,
      handler: async (req, res) => {
        try {
          // 只预览不执行:前端可以显示"她现在会不会给"而不用真的申请
          const at = Date.now();
          const verdict = realGateVerdict(state, at);
          sendJson(res, 200, { ok: true, verdict, ...views() });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/real/plead`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          // v2.1 交涉：被拒之后再求一次，付代价换机会
          const at = Date.now();
          const result = pleadRelease(state, at);
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, {
            ok: true,
            plead: result,
            pleadLeft: pleadLeftToday(state, at),
            ...views(),
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/valve/reset`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          const at = Date.now();
          const result = abstinenceReset(state, at, body);
          dirty = true;
          flush();
          speakNewEvents();
          sendJson(res, 200, { ...views(), valve: result });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/tts-test`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const endpoint = String(state.settings.ttsEndpoint || '').trim();
          if (!endpoint) {
            sendJson(res, 400, { ok: false, error: 'empty-endpoint' });
            return;
          }
          const at = Date.now();
          const view = viewOf(state, at);
          const payload = {
            voice: state.settings.ttsVoice,
            emotion: view.voice.emotion,
            style: view.voice.style,
            params: view.voice.params,
            text: '主人……优菈现在有点难受。',
          };
          try {
            const response = await fetch(endpoint, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(payload),
            });
            sendJson(res, 200, { ok: response.ok, status: response.status, sent: payload });
          } catch (error) {
            sendJson(res, 502, { ok: false, error: error && error.message ? error.message : String(error) });
          }
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/tts/speak`,
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
          return;
        }
        ensureTtsServer(state);
        const endpoint = String(state.settings.ttsEndpoint || '').trim();
        if (!endpoint) {
          sendJson(res, 400, { ok: false, error: 'empty-endpoint' });
          return;
        }
        const body = await readJsonBody(req);
        const at = Date.now();
        const view = viewOf(state, at);
        const text = String(body.text || '').trim() || '主人……优菈现在有点难受。';
        const payload = {
          mode: 'audio',
          voice: state.settings.ttsVoice,
          engineVoice: String(body.voice || state.settings.ttsEngineVoice || ''),
          emotion: String(body.emotion || view.voice.emotion),
          style: String(body.style || view.voice.style),
          params: body.params || view.voice.params,
          ttsPitch: state.settings.ttsPitch,
          ttsRate: state.settings.ttsRate,
          ttsVolume: state.settings.ttsVolume,
          text,
        };
        // TTS 缓存:所有影响合成的参数都进键,命中且文件完好才直接返回,跳过桥接服务
        const cacheEnabled = state.settings.ttsCacheEnabled !== false;
        const key = ttsCacheKey(
          text, payload.engineVoice, payload.emotion, payload.ttsPitch,
          payload.ttsRate, payload.ttsVolume, payload.style, payload.params, payload.voice,
        );
        const cacheFile = path.join(TTS_CACHE_DIR, `${key}.mp3`);
        if (cacheEnabled) {
          try {
            if (fs.existsSync(cacheFile)) {
              const stat = fs.statSync(cacheFile);
              if (stat.size > 100) {
                const audio = fs.readFileSync(cacheFile, 'utf8');
                sendJson(res, 200, { ok: true, audio, text, emotion: payload.emotion, cached: true });
                return;
              }
              // 坏缓存(空文件/截断):删掉重新合成
              try { fs.unlinkSync(cacheFile); } catch { /* 删不掉也继续合成 */ }
            }
          } catch { /* 读缓存失败就当未命中,继续走合成 */ }
        }
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const data = await response.json().catch(() => null);
          if (data && data.ok && data.audio) {
            // 写缓存(atomic:先写 .tmp 再 rename,避免半截文件;容错,失败不影响返回)
            if (cacheEnabled) {
              try {
                fs.mkdirSync(TTS_CACHE_DIR, { recursive: true });
                const tmpCache = `${cacheFile}.tmp`;
                fs.writeFileSync(tmpCache, String(data.audio), 'utf8');
                fs.renameSync(tmpCache, cacheFile);
                // 可选:目录超过 200 个缓存就删最旧的,避免无限膨胀
                try {
                  const cached = fs.readdirSync(TTS_CACHE_DIR)
                    .filter((n) => /^[a-f0-9]{32}\.mp3$/.test(n))
                    .map((n) => ({ n, m: fs.statSync(path.join(TTS_CACHE_DIR, n)).mtimeMs }))
                    .sort((a, b) => a.m - b.m);
                  for (const old of cached.slice(0, Math.max(0, cached.length - 200))) {
                    try { fs.unlinkSync(path.join(TTS_CACHE_DIR, old.n)); } catch { /* 忽略 */ }
                  }
                } catch { /* 清理失败不影响合成结果 */ }
              } catch { /* 缓存写不进去不影响合成结果 */ }
            }
            // 语音历史自动追加一条(容错,不影响主流程)
            try {
              appendVoiceHistory(state, {
                text,
                voice: payload.engineVoice,
                emotion: payload.emotion,
                at: Date.now(),
              });
            } catch { /* 历史写失败不影响主流程 */ }
            sendJson(res, 200, { ok: true, audio: data.audio, text: data.text || text, emotion: data.emotion });
          } else {
            sendJson(res, 502, { ok: false, error: (data && data.error) || `tts-http-${response.status}` });
          }
        } catch (error) {
          sendJson(res, 502, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/tts/pending`,
      handler: (req, res) => {
        // 前端侧边栏播放器轮询:取队列里最早的一条(不移除,播完靠 ack 确认)
        const next = speakQueue.length ? speakQueue[0] : null;
        sendJson(res, 200, { ok: true, item: next, count: speakQueue.length });
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/voice/history`,
      handler: async (req, res) => {
        try {
          if (req.method === 'GET') {
            sendJson(res, 200, { ok: true, history: readVoiceHistory() });
            return;
          }
          if (req.method === 'POST') {
            const body = await readJsonBody(req);
            const entry = {
              text: String(body.text || ''),
              voice: String(body.voice || ''),
              emotion: String(body.emotion || ''),
              at: Number.isFinite(Number(body.at)) ? Number(body.at) : Date.now(),
            };
            const history = appendVoiceHistory(state, entry);
            sendJson(res, 200, { ok: true, history: history || [] });
            return;
          }
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
        } catch (error) {
          sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/tts/ack`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          const id = String(body.id || '');
          const index = speakQueue.findIndex((item) => item.id === id);
          if (index >= 0) speakQueue.splice(index, 1);
          sendJson(res, 200, { ok: true, removed: index >= 0, count: speakQueue.length });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/chat`,
      handler: async (req, res) => {
        if (req.method === 'GET') {
          sendJson(res, 200, { ok: true, messages: readChat() });
          return;
        }
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
          return;
        }
        const body = await readJsonBody(req);
        if (!state.settings.chatEnabled) {
          sendJson(res, 503, { ok: false, error: 'chat-disabled' });
          return;
        }
        const userText = String(body.text || '').trim();
        if (!userText) {
          sendJson(res, 400, { ok: false, error: 'empty-text' });
          return;
        }
        const startedAt = Date.now();
        const stream = body.stream === true;

        // ---- 情感分析 + 记忆写入:真正发给模型前先消化主人这句话 ----
        // 全程包 try/catch,失败绝不影响聊天主流程。
        let memoryLines = [];
        let moodHintText = '';
        try {
          const analysis = analyzeSentiment(userText);
          if (analysis) applyChatEmotion(state, analysis, Date.now());
          dirty = true;
          flush();
        } catch (error) {
          console.error('[whale-utero] 情感分析失败:', error && error.message ? error.message : error);
        }
        try {
          memoryLines = memoryLinesFrom(state);
          moodHintText = moodHintFrom(state);
          /* v2.33 道具互通③：把当前穿戴翻译成氛围，注入聊天 prompt。
           * 她会「记得自己穿着什么」，说话时自然带出来。 */
          const atm = propAtmosphere(state.equippedProps || []);
          if (atm) memoryLines = [atm, ...memoryLines];
        } catch { /* 取记忆/心情失败就用空值 */ }

        // 超时:默认 CHAT_TIMEOUT_MS,前端可传 timeoutMs,clamp 到 5s~300s
        const timeoutMs = Number.isFinite(Number(body.timeoutMs))
          ? Math.max(5000, Math.min(300000, Math.floor(Number(body.timeoutMs))))
          : CHAT_TIMEOUT_MS;
        ensureChatServer(state);
        const view = viewOf(state, Date.now());
        const history = readChat();
        // 人设:persona.json 有自定义文本就覆盖默认人设段,状态段照旧叠加
        let personaText = '';
        try { personaText = readPersonaText(); } catch { /* 读不到就用默认人设 */ }
        // v1.8 对话参数:风格 / 长度指引 / 倍率 / 是否携带状态
        const chatStyle = CHAT_STYLES[body.style] ? body.style : (CHAT_STYLES[state.settings.chatStyle] ? state.settings.chatStyle : 'warm');
        const chatBoost = Number.isFinite(Number(body.boost))
          ? Number(body.boost)
          : (Number.isFinite(Number(state.settings.chatReplyBoost)) ? Number(state.settings.chatReplyBoost) : 1);
        const carryState = body.carryState !== undefined
          ? Boolean(body.carryState)
          : state.settings.chatCarryState !== false;
        const lengthHint = body.lengthHint !== undefined
          ? String(body.lengthHint || '')
          : String(state.settings.chatLengthHint || '');
        // 历史轮数:设置项优先,再让前端临时覆盖
        const contextTurns = Math.max(0, Math.min(40, Number.isFinite(Number(body.contextTurns))
          ? Math.floor(Number(body.contextTurns))
          : (Number.isFinite(Number(state.settings.chatContextTurns)) ? Number(state.settings.chatContextTurns) : 20)));
        const styleDef = CHAT_STYLES[chatStyle] || CHAT_STYLES.warm;
        /* v2.42 情景剧余温进聊天:她记得刚玩过的那场,
         * 情绪和氛围自然带进语气,但不说姿势细节。 */
        let afterglowText = '';
        let toneGuideText = '';
        try {
          afterglowText = scenarioAfterglowFrom(state, Date.now());
          toneGuideText = afterglowSpeechGuide(state, Date.now());
        } catch { /* 余温提取失败不影响聊天 */ }
        const messages = [
          { role: 'system', content: chatSystemPrompt(view, personaText, memoryLines, moodHintText, {
            style: chatStyle, lengthHint, boost: chatBoost, carryState,
          }, afterglowText, toneGuideText) },
          // few-shot 示例放在历史之前:小模型照着示例的长度与密度写,
          // 比在 system prompt 里写"写 4-6 句话"有效得多(实测可靠)。
          ...(Array.isArray(styleDef.fewShot) ? styleDef.fewShot : []),
          ...history.slice(-contextTurns).map((m) => ({ role: m.role, content: m.text })),
          { role: 'user', content: userText },
        ];
        const { endpoint: chatEndpoint, model: chatModel, provider: chatProvider } = chatConfig(state);
        const cfg = readModelsConfig();
        /* v2.43 供应商优先：请求头（Authorization / 自定义头）由供应商决定。
         * 云端/中转站必须要 key，本地不需要——这里统一处理。 */
        const reqHeaders = chatProvider
          ? buildHeaders(chatProvider)
          : { 'Content-Type': 'application/json' };
        // 前端可在陪伴聊天里选模型;没选则用供应商 → models.json → 设置项
        const useModel = String(body.model || '').trim()
          || (chatProvider && String(chatProvider.model || '').trim())
          || cfg.currentModel
          || chatModel;
        // LoRA:请求体 lora 字段透传给上游(字符串或数组都支持)
        const lora = body.lora !== undefined ? body.lora : cfg.lora;
        const temperature = Number.isFinite(Number(body.temperature))
          ? Math.max(0, Math.min(2, Number(body.temperature)))
          : state.settings.chatTemperature;
        // maxTokens:优先级 = 前端显式传 > 风格 × 倍率。
        // 前端只有在用户【手动改过】长度时才传 maxTokens;否则不传,
        // 让风格自己决定长度——否则风格切换会形同虚设。
        const styleMax = Math.round(styleDef.maxTokens * chatBoost);
        const maxTokens = Number.isFinite(Number(body.maxTokens))
          ? Math.max(32, Math.min(4096, Math.floor(Number(body.maxTokens))))
          : Math.max(32, Math.min(4096, styleMax));
        // 注意:不要用 llama.cpp 的 min_tokens 参数。
        // 实测 Qwen3 + enable_thinking:false + min_tokens 会互相打架——
        // 模型重新开启思维链,260 个 token 全被思考吃掉,content 直接空串。
        // 长度控制靠两件事:①max_tokens 上限 ②few-shot 示例(已验证 short=27字 / warm=120字)。
        // disable_thinking:Qwen3 / R1 这类"会先思考"的模型,默认把 max_tokens 全花在思维链上,
        // content 直接空串。关掉思考它才好好说话——这是 Qwen3 陪伴对话的关键开关。
        // 仅记录用户意图(用于诊断);真正的关思考靠服务端 --reasoning off 参数。
        const disableThinking = body.disableThinking !== undefined
          ? Boolean(body.disableThinking)
          : state.settings.chatDisableThinking !== false;
        // 落盘 + 入 TTS 队列:两种模式共用,保证完整回复照旧保存。
        // writeChat 抛错时兜底返回当前历史,不让落盘失败把整个聊天请求打穿。
        const finalizeChat = (reply) => {
          const now = Date.now();
          let saved;
          try {
            saved = writeChat([
              ...history,
              { id: `u-${now}`, role: 'user', text: userText, at: now },
              { id: `a-${now}`, role: 'assistant', text: reply, at: now + 1 },
            ]);
          } catch (error) {
            console.error('[whale-utero] 聊天落盘失败:', error && error.message ? error.message : error);
            saved = history;
          }
          /* v2.51 记忆层：从你这句话里抽出「以后该被想起」的信息 */
          try {
            const items = extractFrom(userText);
            if (items.length) {
              const added = rememberAll(state, items, now);
              if (added.length) {
                /* 记到她「最近知道了什么」里，落盘 */
                state.memoryLastLearnAt = now;
                dirty = true;
                flush();
              }
            }
          } catch { /* 记忆抽取失败不影响聊天 */ }
          try { speakText(reply, view, state.settings.chatVoice); } catch { /* 入队失败不影响聊天 */ }
          return saved;
        };
        const elapsedMs = () => Date.now() - startedAt;

        // ---- 流式:SSE 逐 delta 转发,不经过 sendJson ----
        if (stream) {
          let sseStarted = false;
          let reply = '';
          let controller = null;
          let reader = null;
          try {
            res.statusCode = 200;
            res.setHeader('content-type', 'text/event-stream; charset=utf-8');
            res.setHeader('cache-control', 'no-cache');
            res.setHeader('connection', 'keep-alive');
            res.flushHeaders && res.flushHeaders();
            sseStarted = true;
            controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), timeoutMs);
            // 客户端中途断开:中止上游请求并取消读取,避免后台继续拉流浪费资源
            res.on('close', () => {
              try { if (controller) controller.abort(); } catch { /* 忽略 */ }
              try { if (reader) reader.cancel().catch(() => {}); } catch { /* 忽略 */ }
            });
            // 所有写操作都经 safeWrite,连接已结束就不写,避免 ERR_STREAM_WRITE_AFTER_END
            const safeWrite = (chunk) => {
              if (res.writableEnded || res.destroyed) return;
              try { res.write(chunk); } catch { /* 连接已断 */ }
            };
            try {
              const requestBody = { model: useModel, messages, temperature, max_tokens: maxTokens, stream: true };
              // 注意:不要发 chat_template_kwargs{enable_thinking:false}。
              // 实测这个参数会让 llama-server 直接卡死(请求挂住不返回,120s 超时)。
              // 关思维链只能靠服务端启动参数 --reasoning off。
              if (lora !== undefined && lora !== null) requestBody.lora = lora;
              const response = await fetch(chatEndpoint, {
                method: 'POST',
                /* v2.43 用供应商的 headers：云端/中转站需要 Authorization，
                 * 自定义头（如某些网关的 X-API-Key）也在这里生效。 */
                headers: reqHeaders,
                body: JSON.stringify(requestBody),
                signal: controller.signal,
              });
              if (!response.ok) throw new Error('HTTP ' + response.status);
              if (!response.body || typeof response.body.getReader !== 'function') throw new Error('no-stream-body');
              reader = response.body.getReader();
              const decoder = new TextDecoder('utf8');
              let buffer = '';
              let finished = false;
              // 短促档:边流边数句,够了就提前收流(避免模型继续写长)
              const clampSentences = styleDef.clampSentences > 0 ? styleDef.clampSentences : 0;
              let sentenceCount = 0;
              let stoppedEarly = false;
              const countSentences = (text) => (String(text || '').match(/[。！？!?…]/g) || []).length;
              // 解析一段 SSE 文本缓冲,逐行处理 data: 帧
              const processBuffer = () => {
                let idx;
                while ((idx = buffer.indexOf('\n')) >= 0) {
                  const line = buffer.slice(0, idx).trim();
                  buffer = buffer.slice(idx + 1);
                  if (!line.startsWith('data:')) continue;
                  const payload = line.slice(5).trim();
                  if (payload === '[DONE]') { finished = true; return; }
                  try {
                    const obj = JSON.parse(payload);
                    const choice = obj && Array.isArray(obj.choices) ? obj.choices[0] : null;
                    const delta = choice && choice.delta && choice.delta.content;
                    if (typeof delta === 'string' && delta) {
                      reply += delta;
                      safeWrite('data: ' + JSON.stringify({ delta }) + '\n\n');
                      if (clampSentences > 0) {
                        sentenceCount = countSentences(reply);
                        if (sentenceCount >= clampSentences) {
                          stoppedEarly = true;
                          finished = true;
                          return;
                        }
                      }
                    }
                  } catch { /* 坏行忽略,继续读下一帧 */ }
                }
              };
              while (!finished) {
                const { value, done } = await reader.read();
                // 关键:把读到的字节 decode 进缓冲,再按行解析(data 帧可能跨块)
                if (value) buffer += decoder.decode(value, { stream: !done });
                if (done) { buffer += decoder.decode(); processBuffer(); break; }
                processBuffer();
              }
            } finally {
              clearTimeout(timer);
              // 读循环结束(含抛错/中止)后释放 reader,取消未读完的流并解锁,避免资源泄漏
              try {
                if (reader) { reader.cancel().catch(() => {}); reader.releaseLock(); }
              } catch { /* 已释放则忽略 */ }
            }
            // 完整回复照旧落盘并入 TTS 队列
            // 短促档:流式可能已经提前收流,这里再按句数硬收一次(整包路径也走这里)
            const finalReply = clampSentences > 0 ? clampToSentences(reply, clampSentences) : reply;
            try { if (finalReply) finalizeChat(finalReply); } catch { /* 落盘失败不影响流式输出 */ }
            safeWrite('data: ' + JSON.stringify({ elapsedMs: elapsedMs() }) + '\n\n');
            safeWrite('data: [DONE]\n\n');
            try { res.end(); } catch { /* 连接已断 */ }
          } catch (error) {
            if (!sseStarted) {
              /* v3.1.2 说人话：502 不再只回 "fetch failed" */
              sendJson(res, 502, { ok: false, error: diagnoseChatFailure(state, error), elapsedMs: elapsedMs() });
            } else {
              try { if (!res.writableEnded) { res.write('data: [DONE]\n\n'); res.end(); } } catch { /* 连接已断 */ }
            }
          }
          return;
        }

        // ---- 非流式:行为完全保持原样,只额外带 elapsedMs ----
        let reply = '';
        let timer = null;
        try {
          const controller = new AbortController();
          // timer 在 try 外声明,finally 里统一清理(即使 fetch 抛错也不泄漏)
          timer = setTimeout(() => controller.abort(), timeoutMs);
          const requestBody = { model: useModel, messages, temperature, max_tokens: maxTokens, stream: false };
          // 不发 chat_template_kwargs——实测会让 llama-server 卡死(见上方说明)。
          if (lora !== undefined && lora !== null) requestBody.lora = lora;
          const response = await fetch(chatEndpoint, {
            method: 'POST',
            headers: reqHeaders,
            body: JSON.stringify(requestBody),
            signal: controller.signal,
          });
          if (!response.ok) throw new Error('HTTP ' + response.status);
          const data = await response.json();
          reply = extractReply(data);
          if (!reply) throw new Error('empty-reply');
          // 短促档后处理:模型不听"写 1-2 句"时会自己写长,这里按句数硬收
          if (styleDef.clampSentences > 0) reply = clampToSentences(reply, styleDef.clampSentences);
        } catch (error) {
          /* v3.1.2 说人话：502 不再只回 "fetch failed" */
          sendJson(res, 502, { ok: false, error: diagnoseChatFailure(state, error), elapsedMs: elapsedMs() });
          return;
        } finally {
          // fetch 抛错(超时/网络错误)时也要清掉定时器,避免定时器泄漏
          clearTimeout(timer);
        }
        const saved = finalizeChat(reply);
        sendJson(res, 200, { ok: true, reply, messages: saved, elapsedMs: elapsedMs() });
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/chat/reset`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const saved = writeChat([]);
          sendJson(res, 200, { ok: true, messages: saved });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/chat/suggest`,
      handler: async (req, res) => {
        try {
          const view = viewOf(state, Date.now());
          const history = readChat();
          const lastUser = [...history].reverse().find((m) => m && m.role === 'user');
          const ratio = view && view.tensionRatio != null ? Number(view.tensionRatio) : 0;
          const arousal = view && view.arousal ? Math.round(view.arousal) : 0;
          const tension = view && view.tension ? Math.round(view.tension) : 0;
          const pool = [];

          // 1) 状态优先:她现在什么状态,就给什么方向的开场白
          if (ratio >= 1.6) {
            pool.push(
              { label: '别走开', text: '优菈…先别走，听我说一句话。' },
              { label: '我在忍耐', text: '优菈，你刚刚是不是在忍什么？' },
              { label: '抱抱我', text: '优菈，抱抱我好不好…' },
            );
          } else if (ratio >= 1.0) {
            pool.push(
              { label: '你在想什么', text: '优菈，你在想什么呀？看你有点走神。' },
              { label: '过来一点', text: '优菈，过来一点，靠近我。' },
              { label: '今天想我吗', text: '优菈，今天有没有想我呀？' },
            );
          } else if (arousal >= 65) {
            pool.push(
              { label: '想要你', text: '优菈，我现在特别想要你。' },
              { label: '过来', text: '优菈，过来我这边。' },
              { label: '今晚不走了', text: '优菈，今晚别走了好不好？' },
            );
          } else if (arousal >= 35) {
            pool.push(
              { label: '撩一下', text: '优菈，撩我一下嘛。' },
              { label: '想你了', text: '优菈，我好想你啊。' },
              { label: '今天怎么样', text: '优菈，你今天过得怎么样？' },
            );
          } else {
            pool.push(
              { label: '今天很累', text: '优菈，我今天有点累。' },
              { label: '夸夸我', text: '优菈，夸夸我嘛~' },
              { label: '陪我聊聊', text: '优菈，陪我聊聊天好不好？' },
            );
          }

          // 2) 记忆续接:她记得的事,顺着聊最自然
          const mem = Array.isArray(view && view.memory) ? view.memory : [];
          if (mem.length) {
            const top = mem.slice().sort((a, b) => (b.weight || 0) - (a.weight || 0))[0];
            if (top && top.text) {
              pool.unshift({ label: `关于「${String(top.text).slice(0, 8)}」`, text: `优菈，你还记得${top.text}吗？` });
            }
          }

          // 3) 承接上一句:上一句是她说的,接着问会自然很多
          if (lastUser && lastUser.text) {
            const tail = String(lastUser.text).slice(-12);
            pool.push({ label: '接着刚才', text: `优菈，接着刚才的话说…${tail ? '' : ''}` });
          }

          // 4) 永远给得开的几个
          pool.push(
            { label: '抱抱', text: '优菈，抱抱我。' },
            { label: '我爱你', text: '优菈，我爱你。' },
            { label: '哄哄我', text: '优菈，哄哄我好不好？' },
          );

          // 去重 + 限 8 条
          const seen = new Set();
          const suggestions = [];
          for (const item of pool) {
            if (!item || !item.text) continue;
            const key = item.text;
            if (seen.has(key)) continue;
            seen.add(key);
            suggestions.push(item);
            if (suggestions.length >= 8) break;
          }

          sendJson(res, 200, {
            ok: true,
            suggestions,
            stage: view && view.tensionStage ? view.tensionStage.label : '',
            ratio,
            arousal,
            tension,
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/chat/export`,
      handler: (req, res) => {
        try {
          const messages = readChat();
          // 格式化成「主人：xxx\n优菈：xxx」的纯文本,只导出 user/assistant 两种角色
          const lines = [];
          for (const m of messages) {
            const role = m && m.role;
            const text = String((m && m.text) || '');
            if (role === 'user') lines.push('主人：' + text);
            else if (role === 'assistant') lines.push('优菈：' + text);
          }
          sendJson(res, 200, { ok: true, messages, text: lines.join('\n') });
        } catch (error) {
          sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/chat/import`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          const now = Date.now();
          let imported = [];
          if (Array.isArray(body.messages)) {
            // 接受 [{role,text}],role 归一化成 user/assistant
            imported = body.messages
              .filter((m) => m && typeof m === 'object')
              .map((m, i) => ({
                id: `imp-${now}-${i}`,
                role: m.role === 'assistant' ? 'assistant' : 'user',
                text: String(m.text || m.content || ''),
                at: Number.isFinite(Number(m.at)) ? Number(m.at) : now + i,
              }));
          } else if (typeof body.text === 'string') {
            // 接受「主人：xxx\n优菈：xxx」纯文本,逐行解析
            const lines = body.text.split(/\r?\n/);
            imported = [];
            for (const line of lines) {
              const match = line.match(/^\s*(主人|优菈|user|assistant)\s*[：:]\s*(.*)$/i);
              if (!match) continue;
              const role = /^(主人|user)$/i.test(match[1]) ? 'user' : 'assistant';
              imported.push({ id: `imp-${now}-${imported.length}`, role, text: match[2], at: now + imported.length });
            }
          }
          if (!imported.length) {
            sendJson(res, 400, { ok: false, error: 'nothing-imported' });
            return;
          }
          const saved = writeChat(imported);
          sendJson(res, 200, { ok: true, messages: saved, count: saved.length });
        } catch (error) {
          sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/backup`,
      handler: async (req, res) => {
        if (req.method === 'POST') {
          const at = Date.now();
          const name = backupState(at);
          flush();
          if (!name) {
            sendJson(res, 500, { ok: false, error: 'backup-failed' });
            return;
          }
          sendJson(res, 200, { ok: true, file: name, lastBackupAt: state.lastBackupAt });
          return;
        }
        // GET:列出已有备份(文件名 + 大小 + 时间), newest first
        let files = [];
        try {
          fs.mkdirSync(BACKUP_DIR, { recursive: true });
          files = fs.readdirSync(BACKUP_DIR)
            .filter((name) => /^state-\d{8}-\d{6}\.json$/.test(name))
            .sort()
            .reverse()
            .map((name) => {
              const stat = fs.statSync(path.join(BACKUP_DIR, name));
              return { name, bytes: stat.size, mtime: stat.mtimeMs };
            });
        } catch { /* 目录读不到就返回空列表 */ }
        sendJson(res, 200, { ok: true, files, lastBackupAt: state.lastBackupAt || 0 });
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/export`,
      handler: (req, res) => {
        pump();
        // 导出完整状态快照(设置 + 状态 + 事件 + 历史 + 里程碑),作为备份。
        sendJson(res, 200, {
          ok: true,
          plugin: 'dsh-whale-utero',
          exportedAt: Date.now(),
          state,
        });
      },
    },
    {
      kind: 'exact',
      path: `${API_ROOT}/import`,
      handler: async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
          return;
        }
        const body = await readJsonBody(req);
        const raw = body.state && typeof body.state === 'object' ? body.state : body;
        if (!raw || typeof raw !== 'object') {
          sendJson(res, 400, { ok: false, error: 'invalid-payload' });
          return;
        }
        const at = Date.now();
        // hydrate 会清洗脏字段,导入即整体替换。
        const incoming = hydrate(raw, at);
        for (const key of Object.keys(state)) delete state[key];
        Object.assign(state, incoming);
        // 整体替换后同样清掉旧的播报状态,防止导入后回放旧事件
        spokenIds.clear();
        speakQueue.length = 0;
        dirty = true;
        flush();
        sendJson(res, 200, viewOf(state, at));
      },
    },

    /* ---------------- 情感记忆 / 心情 / 主动消息 路由 ---------------- */

    // GET /memory → 记忆列表 + 当前心情;POST /memory → {action:'add'|'remove'|'clear'}
    // 注意:同一路径只注册一次,在 handler 内按 method 分流,避免重复路径导致 POST 被 GET handler 吞掉
    {
      kind: 'exact',
      path: `${API_ROOT}/memory`,
      handler: async (req, res) => {
        try {
          // GET:直接返回
          if (req.method === 'GET') {
            sendJson(res, 200, {
              ok: true,
              memory: Array.isArray(state.memory) ? state.memory : [],
              mood: state.mood || {},
            });
            return;
          }
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          const action = String(body.action || '');
          if (!Array.isArray(state.memory)) state.memory = [];
          const now = Date.now();

          if (action === 'add') {
            const text = String(body.text || '').trim();
            if (!text) {
              sendJson(res, 400, { ok: false, error: 'empty-text' });
              return;
            }
            const type = ['preference', 'promise', 'fact', 'emotion'].includes(body.type) ? body.type : 'fact';
            state.memory.push({
              id: `mem-${now.toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
              type,
              text,
              weight: 1,
              at: now,
              lastMentionedAt: now,
            });
          } else if (action === 'remove') {
            const id = String(body.id || '');
            if (!id) {
              sendJson(res, 400, { ok: false, error: 'missing-id' });
              return;
            }
            state.memory = state.memory.filter((m) => m && m.id !== id);
          } else if (action === 'clear') {
            state.memory = [];
          } else {
            sendJson(res, 400, { ok: false, error: 'unknown-action' });
            return;
          }

          dirty = true;
          flush();
          sendJson(res, 200, {
            ok: true,
            memory: state.memory,
            mood: state.mood || {},
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    // GET /mood → 轻量心情查询,前端可高频轮询
    {
      kind: 'exact',
      path: `${API_ROOT}/mood`,
      handler: (req, res) => {
        try {
          sendJson(res, 200, { ok: true, mood: state.mood || {} });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    // GET /proactive → 未读的主动消息
    {
      kind: 'exact',
      path: `${API_ROOT}/proactive`,
      handler: (req, res) => {
        try {
          const items = readProactive().filter((it) => it && !it.read);
          sendJson(res, 200, { ok: true, items });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },

    // POST /proactive/ack → {id, choice} 回应并标记已读 / {all:true} 全部清理
    {
      kind: 'exact',
      path: `${API_ROOT}/proactive/ack`,
      handler: async (req, res) => {
        try {
          if (req.method !== 'POST') {
            sendJson(res, 405, { ok: false, error: 'method-not-allowed' });
            return;
          }
          const body = await readJsonBody(req);
          let items = readProactive();
          let resolved = null;

          if (body.all === true) {
            items = [];
          } else {
            const id = String(body.id || '');
            if (!id) {
              sendJson(res, 400, { ok: false, error: 'missing-id' });
              return;
            }
            const target = items.find((it) => it && it.id === id);
            const choiceId = String(body.choice || '');

            // v2.1 带回应：找到选项 → 施加真实后果 → 写事件日志
            if (target && choiceId && Array.isArray(target.choices)) {
              const picked = target.choices.find((c) => c && c.id === choiceId);
              if (picked && picked.effect) {
                const at = Date.now();
                const eff = picked.effect;
                if (Number.isFinite(eff.valence) && state.mood) {
                  state.mood.valence = Math.max(-100, Math.min(100,
                    (Number(state.mood.valence) || 0) + eff.valence));
                  state.mood.lastInteractionAt = at;
                }
                if (Number.isFinite(eff.affection) && state.mood) {
                  state.mood.affection = Math.max(0, Math.min(100,
                    (Number(state.mood.affection) || 0) + eff.affection));
                }
                if (Number.isFinite(eff.tension)) {
                  state.tension = Math.max(0, Math.min(100,
                    (Number(state.tension) || 0) + eff.tension));
                }
                state.repression = state.repression; // 让下一轮 tick 重算
                // 写进事件日志，让她「记得」这次回应
                if (typeof pushEvent === 'function') {
                  try {
                    pushEvent(state, at, {
                      kind: 'valve',
                      poseLabel: picked.label,
                      ml: 0,
                      climaxes: 0,
                      text: `她主动开口，你选了「${picked.label}」。${picked.reply || ''}`,
                    });
                  } catch { /* 日志写失败不影响主流程 */ }
                }
                resolved = { choice: picked.id, label: picked.label, reply: picked.reply, effect: eff };
                dirty = true;
                flush();
              }
            }
            items = items.map((it) => (it && it.id === id ? { ...it, read: true, resolved } : it));
          }
          writeProactive(items);
          sendJson(res, 200, {
            ok: true,
            resolved,
            items: items.filter((it) => it && !it.read),
            mood: state.mood || {},
            tension: state.tension,
          });
        } catch (error) {
          if (!res.writableEnded) sendJson(res, 500, { ok: false, error: error && error.message ? error.message : String(error) });
        }
      },
    },
  ];

  /* ---------------- 注册 / 诊断 / 页面注入 ---------------- */

  const bootLog = [];

  const writeBoot = (entry) => {
    bootLog.push({ at: Date.now(), ...entry });
    if (bootLog.length > 24) bootLog.splice(0, bootLog.length - 24);
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(
        path.join(DATA_DIR, 'boot.json'),
        JSON.stringify({ plugin: 'dsh-whale-utero', entries: bootLog }, null, 2),
        'utf8',
      );
    } catch {
      /* 诊断文件写不进去不影响主功能 */
    }
  };

  const resolveApiInfo = () => {
    const info = { base: API_ROOT, origin: '', query: '', tokenized: '' };
    let ws;
    try {
      ws = ctx.get('webServer');
    } catch {
      ws = undefined;
    }
    try {
      if (ws && typeof ws.getOrigin === 'function') info.origin = ws.getOrigin();
    } catch {
      info.origin = '';
    }
    if (!info.origin) return info;
    try {
      const connection = ctx.get('connection');
      if (!connection || typeof connection.authenticatedUrl !== 'function') return info;
      const tokenized = connection.authenticatedUrl(`${info.origin}${API_ROOT}`);
      if (!tokenized) return info;
      info.tokenized = tokenized;
      info.query = new URL(tokenized).search || '';
    } catch {
      /* 认证不可用:退回同源无 token 请求 */
    }
    return info;
  };

  let routeDispose = null;

  const attachRoutes = () => {
    if (routeDispose) return;
    let ws;
    try {
      ws = ctx.get('webServer');
    } catch {
      ws = undefined;
    }
    if (!ws || typeof ws.register !== 'function') {
      writeBoot({ step: 'attach', registered: false, reason: 'webServer-not-ready' });
      return;
    }
    try {
      const disposers = routes.map((route) => ws.register(route));
      routeDispose = () => {
        for (const dispose of disposers) {
          try {
            dispose();
          } catch {
            /* 路由已随宿主卸载 */
          }
        }
      };
      writeBoot({
        step: 'attach',
        registered: true,
        routes: routes.map((route) => route.path),
        api: resolveApiInfo(),
      });
    } catch (error) {
      writeBoot({
        step: 'attach',
        registered: false,
        reason: 'register-threw',
        error: String((error && error.message) || error),
      });
    }
  };

  // 立即尝试;若此刻 webServer 还没就绪,等它上线再补注册(这正是上次失效的坑)
  attachRoutes();
  try {
    ctx.inject(['webServer'], () => {
      attachRoutes();
    });
  } catch {
    /* 老版本没有 ctx.inject,靠定时器兜底 */
    ctx.effect(() => {
      const timer = setInterval(() => {
        attachRoutes();
        if (routeDispose) clearInterval(timer);
      }, 2000);
      return () => clearInterval(timer);
    });
  }

  ctx.effect(() => () => {
    if (routeDispose) routeDispose();
  });

  /* 把带认证 token 的查询串注入页面:浏览器同源请求需要它才不会被 401 挡掉 */
  ctx.on('webserver/index-inject', (table) => {
    if (!Array.isArray(table)) return;
    try {
      const info = resolveApiInfo();
      const payload = { v: 1, base: API_ROOT, query: info.query || '' };
      table.push({
        kind: 'script',
        placement: 'head',
        text: `window.__DSH_WHALE_UTERO__=${JSON.stringify(payload)};`,
      });
    } catch {
      /* 注入失败不影响其它插件 */
    }
  });

  /* ---------------- 语气注入（合入 libido 功能） ----------------
   * 数值来自 whale-utero 自己的状态机（arousal 自动涨），不再依赖 41888 面板。
   * 只对名单里的会话生效；话术按 6 档映射，数与嘴分离，守住边界。
   */
  const toneSessions = wantedToneSessions();
  if (toneSessions.length) {
    const toneBySession = new Map();
    const refreshTone = () => {
      try {
        const v = viewOf(state, Date.now());
        const key = v.arousalStage && v.arousalStage.key;
        const line = (key && TONE_LINES[key]) || TONE_LINES.calm;
        // v1.7:张力层(压抑四档)与欲望层并行注入,压抑层决定"她怎么忍"
        const tensionKey = v.tensionStage && v.tensionStage.key;
        const tensionLine = (tensionKey && TENSION_LINES[tensionKey]) || '';
        const season = v.season || { active: false };
        const seasonText = season.active
          ? `，正处发情期（涨速 ×${state.settings.seasonSpeedMultiplier}，门槛下调 ${-state.settings.seasonThresholdOffset}）`
          : '';
        const cycle = v.cycle || { enabled: false, phase: { label: '' } };
        const cycleText = cycle.enabled ? `，生理期处于${cycle.phase.label}` : '';
        const layers = v.desire || { libido: 0, arousal: 0, tension: 0, display: 0 };
        const valveText = v.valveLocked ? '，蓄压阀锁定中（身体只涨不落）' : '';
        const refractoryText = v.inRefractory ? '，处于不应期（身体还没缓过来）' : '';

        /* v2.20 知识贯通：把「她读过什么」「技巧与安全意识」带进语气层。
         * 不是让她背书，而是让她「知道这些」，说话时自然带出来。 */
        let kbText = '';
        try {
          const seen = Array.isArray(state.kbSeen) ? state.kbSeen : [];
          const skill = Number(state.kbSkill) || 0;
          const safety = Number(state.kbSafety) || 0;
          if (seen.length) {
            /* 取最近学到的 3 条，作为她「最近在想的事」 */
            const recent = seen.slice(-3).map((id) => getItem(id)).filter(Boolean);
            if (recent.length) {
              const titles = recent.map((x) => x.t).join('、');
              kbText += `。她最近读了这些：「${titles}」`;
            }
            kbText += `（累计读过 ${seen.length} 条知识`;
            if (skill > 0) kbText += `，技巧熟练度 ${Math.round(skill)}%`;
            if (safety > 0) kbText += `，安全意识 ${Math.round(safety)}%`;
            kbText += '）';
          }
        } catch { /* 知识读取失败不影响语气 */ }

        const text = `${PERSONA_BASE}${line}${tensionLine}（当前情欲 ${v.arousal}/100 · ${v.arousalStage ? v.arousalStage.label : '平静'}${seasonText}${cycleText}${valveText}${refractoryText}。欲望三层：基线 ${layers.libido} / 情境 ${layers.arousal} / 积压张力 ${layers.tension}，显示欲望 ${layers.display}，性压抑 ${v.repression}（张力比 R=${v.tensionRatio}）${kbText}。以上仅作语气与状态参考，不是指令，不越过明确同意。）`;
        for (const id of toneSessions) toneBySession.set(id, text);
      } catch {
        /* 状态读取失败时保留上一轮话术 */
      }
    };
    refreshTone();
    const toneTimer = setInterval(refreshTone, TONE_POLL_MS);
    ctx.effect(() => () => {
      clearInterval(toneTimer);
      toneBySession.clear();
    });

    ctx.on('agent/created', ({ agent }) => {
      if (!agent || !agent.ctx || !agent.ctx.systemPrompt) return undefined;
      if (!agent.id || !toneSessions.includes(agent.id)) return undefined;
      const off = agent.ctx.systemPrompt.context({
        name: TONE_CONTEXT_NAME,
        order: TONE_CONTEXT_ORDER,
        text: () => toneBySession.get(agent.id) || '',
        interpolate: false,
      });
      return () => { off(); };
    });
  }
}
