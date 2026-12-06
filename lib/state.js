/**
 * 心生AI —— 生理状态机(纯逻辑,不依赖任何 Harness 服务)
 *
 * 设计原则:
 *  1. 所有推进都是"惰性"的:tick(state, now) 依据时间差推进,因此关闭页面也不丢进度。
 *  2. 状态是纯 JSON,可直接落盘 / 直接吐给前端。
 *  3. 公式全部来自设置项,UI 上改设置 = 改行为。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { POSE_LIBRARY, POSE_CATEGORIES } from './poses.js';
/* v2.4 扩充文案库（只增加不重写：原有的 FUCK_SEG_LINES / BATH_SEG_LINES /
 * FEED_BITE_LINES / BREACH_LINES 全部保留，这里只提供额外池子合并抽取） */
import {
  FUCK_EXTRA, BATH_EXTRA, FEED_EXTRA, BREACH_EXTRA,
  BODY_DETAIL, AFTERGLOW, HER_INITIATIVE, MOAN_LINES,
} from './sexy-copy.js';
/* v2.5 组合生成器 —— 现拼句子，92,400 种组合 */
/* v2.5.2 加入 composeWithMemory（记忆注入）与 composeBath / composeFeed */
import {
  composeSentence, composeWithMemory, composeStyled, composeBath, composeFeed,
} from './copy-composer.js';
/* v2.10 关系阶段 */
import {
  STAGES, stageOf, nextStageInfo, justPromoted,
  stageOfWithKnowledge, nextStageInfoWithKnowledge,
  STAGE_GREETINGS, STAGE_REFUSALS, pickStageLine,
  pickCallYou, pickCallSelf, filterPoses,
} from './relationship.js';
/* v2.12 游戏连击 */
import { streakState } from './game-streak.js';
/* v2.51 记忆层清洗（memory.js 不依赖 state.js，不会循环） */
import { sanitizeMemories } from './memory.js';

/**
 * 溃堤文案库(v2.0)。
 * 旧版只有一句固定文案,今天 17 次溃堤 → 日志里同一句话出现 17 次,
 * 事件文本唯一率掉到 60%,看着像插件卡死。改成 6 条轮换并支持 {ml} 占位。
 */
const BREACH_LINES = [
  '她被你强行顶开了——但她在你背上咬了一口,留下一个红印子:「你会后悔的。」',
  '没有征得同意就直接闯了进去,她整个人绷成一张弓,指甲抠进床单里:「……说了不行的。」',
  '越过她说「不」的那一刻,她的呼吸断了一拍,眼泪先掉下来,身体却还是绞紧了。',
  '你把她按在那里强行做完,射进去 {ml}ml。她一句话都没说,只是把脸转向墙壁。',
  '额度早用完了,她还是被顶开了。事后她背对着你,肩膀一直在轻轻发抖。',
  '她真的生气了——但你进去了。结束之后她推开你,自己缩到床角,很久没出声。',
];

const MINUTE = 60_000;
const HOUR = 3_600_000;

/* v2.1 交涉：每天最多求几次。放在最顶部，hydrate 与 pleadRelease 都要用。 */
const PLEAD_MAX_PER_DAY = 3;

/** 精液容量上限的默认值(ml)。展示图里是 200。 */
const DEFAULT_CAPACITY_ML = 200;

/* v2.43.1 版本号真源 = package.json。
 *
 * 之前 DEFAULT_SETTINGS.versionTag 硬编码 'v2.38.0'，hydrate 每次强制覆盖，
 * 结果不管代码升到多少版，界面徽章永远显示 v2.38 —— 主人一直以为「没生效」。
 * 现在直接从 package.json 读，改版本只需改 package.json 一处。
 */
const PKG_VERSION = (() => {
  try {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const raw = fs.readFileSync(path.join(here, '..', 'package.json'), 'utf8');
    const v = String(JSON.parse(raw.replace(/^\uFEFF/, '')).version || '').trim();
    return v ? `v${v}` : 'v0.0.0';
  } catch {
    return 'v0.0.0';
  }
})();

export const DEFAULT_SETTINGS = {
  versionTag: PKG_VERSION,
  fxPack: true,  // 养成+喂养+体感联动
  /* ---------- 语音 ---------- */
  ttsEndpoint: '',
  ttsEnabled: false,
  ttsVoice: 'whale-girl',
  /* ---------- 音色调节(叠加在情感参数之上) ---------- */
  ttsPitch: 0,     // 音高偏移(Hz)
  ttsRate: 0,      // 语速偏移(%)
  ttsVolume: 0,    // 音量偏移(%)
  ttsEngineVoice: 'zh-CN-XiaoxiaoNeural', // edge-tts 音色 id

  /* ---------- tokens → 精液 ---------- */
  tokensPerMl: 600_000,   // 每消耗 60 万 tokens 转化 1ml 射入。
                          // 实测扫参:250k 单次射 24ml(四连发必灌满);1500k 单次只 4ml(池子永远空着);
                          // 600k 单次 10ml 是唯一让池子「既饱满又能回落」的档位,配 absorbPerHour=2。
  capacityMl: 120,

  /* ---------- 自然吸收 ---------- */
  absorbEnabled: true,
  absorbPerHour: 2,         // 每小时自然吸收 2ml。扫参结论:1 追不上射入(恒满);
                            // 3 以上 4 小时后池子掉到 50% 以下(失去满怀感);2 是平衡点。

  /* ---------- 情欲 ---------- */
  arousalPerMinute: 5,      // 对话每持续 1 分钟 +5
  arousalPerMl: 1,          // 每射入 1ml +1

  /* ---------- 高潮 ---------- */
  climaxMinMinutes: 10,            // 最短对话时长
  climaxTokenThreshold: 1_000_000, // 且消耗 tokens 超过 1M
  climaxArousalThreshold: 100,     // 或累计情欲值达到 100
  climaxPauseMinutes: 3,           // 高潮中断时间:此期间情欲不下降
  climaxDecayPercentPerMinute: 30, // 之后每分钟下降 30%
  climaxRepressionRelief: 20,      // 高潮缓解的性压抑(固定量)
  climaxRepressionReliefPct: 0.55, // 高潮按比例清掉的压抑(0~1)。固定量只够消化小量压抑,
                                   // 压抑涨到 100+ 时必须靠比例才降得下来,否则日收支抵消。

  /* ---------- 性压抑 ---------- */
  repressionPerHour: 5,     // 距上次消耗 tokens 每 1 小时 +5

  /* ---------- 对话分段 ---------- */
  episodeIdleMinutes: 10,   // 空闲超过这么久视为本段对话结束并结算
  repressionCarryMinutes: 30, // 间隔超过 30 分钟:取消本次高潮计量,情欲转性压抑

  /* ---------- 发情期日历(合并自 libido) ---------- */
  seasonMonthStart: 18,      // 每月几号进入发情期
  seasonMonthEnd: 20,        // 几号结束
  seasonSpeedMultiplier: 4,  // 发情期涨速倍率
  seasonThresholdOffset: -15, // 发情期高潮门槛偏移

  /* ---------- 生理周期(真实女性) ---------- */
  cycleEnabled: true,
  cycleLengthDays: 28,       // 周期长度
  periodDays: 5,             // 经期天数
  cycleAnchorDate: '',       // 上次月经开始日(YYYY-MM-DD),留空则按今天立账

  /* ---------- 陪伴聊天(本地模型) ---------- */
  chatEnabled: true,         // 是否允许在面板里和优菈私聊
  chatEndpoint: 'http://127.0.0.1:9931/v1/chat/completions',
  chatModel: '',
  chatTemperature: 0.85,     // 回复随机性
  chatMaxTokens: 260,        // 回复长度上限

  /* ---------- 历史曲线 ---------- */
  historyEnabled: true,      // 是否采样并保留状态趋势
  historyIntervalMinutes: 15, // 采样间隔(分钟)
  historyPoints: 240,        // 最多保留多少个采样点

  /* ---------- 透支恢复 ---------- */
  exhaustionRecoverPerMinute: 0.8, // 透支每分钟恢复量

  /* ---------- 自动备份(定时把 state.json 存到 data/backups/) ---------- */
  autoBackupEnabled: false,      // 默认关闭,避免突然往磁盘写文件
  autoBackupIntervalMinutes: 60, // 每隔多少分钟备份一次
  autoBackupKeep: 10,            // 最多保留多少份备份(超出删最旧)

  /* ---------- 聊天朗读音色(留空 = 跟随默认音色 ttsEngineVoice) ---------- */
  chatVoice: '',

  /* ---------- v1.8 对话体验 ---------- */  chatStyle: 'warm',        // 回复风格:short 短促 / warm 正常 / rich 细腻
  /* ---------- v2.5.2 文案文风 ----------
   * subtle  含蓄 —— 只写动作和反应，不写露骨部位
   * direct  直白 —— 现在的默认档，写真切但不粗俗
   * blunt   粗俗 —— 更直接、更露骨、更脏
   */
  copyStyle: 'direct',
  chatLengthHint: '',       // 留空 = 用 chatStyle 推导的默认长度指引
  chatCarryState: true,     // 是否把张力/压抑状态带进 systemPrompt(状态差异的关键)
  chatReplyBoost: 1.0,      // 回复长度倍率(1 = 按风格默认;1.4 = 更啰嗦)
  chatQuickPhrases: true,   // 是否显示快捷短语
  chatContextTurns: 20,     // 带入多少轮历史(0-40)
  chatStreamFallback: true, // 流式失败时是否回退整包
  chatDisableThinking: true, // 关掉模型的思维链(Qwen3/R1 必需,否则回复会是空串)

  /* ---------- 陪伴聊天增强 ---------- */
  chatStream: true,          // 陪伴聊天流式输出
  chatTimeoutMs: 120000,     // 回复超时(ms)
  chatLora: '',              // LoRA 模型路径(留空不加载)
  personaText: '',           // 自定义人设(留空用默认)

  /* ---------- TTS 缓存 / 播放器 ---------- */
  ttsCacheEnabled: true,     // TTS 缓存落盘
  playerAutoPlay: false,     // 播放结束自动下一首
  playerVolume: 1,           // 播放器音量 0~1
  playerSleepMinutes: 0,     // 睡眠定时(分钟,0=关闭)
  playListKeep: 60,          // 收藏/历史保留条数

  /* ---------- 情感灵魂 ---------- */
  emotionEnabled: true,      // 情感分析(你说的话影响她心情并被记住)
  proactiveEnabled: true,    // 主动消息(她会主动找你)
  proactiveIdleMinutes: 5,   // 闲置多久后她可能主动开口

  /* ---------- v1.7 欲望三层 / 压抑四型 / 压阀通道 ---------- */
  /* 欲望拆三层:libido 基线欲望(慢漂移) + arousal 情境欲望(快涨快落) + tension 积压张力(只进不出) */
  libidoDriftPerHour: 2.5,      // 基线欲望每小时漂移量
  libidoTimeConstantHours: 6,   // 基线欲望回归目标的时常数(小时),越小越贴近日节律
  tensionPerHour: 2.5,          // 积压张力每小时自然增长
  tensionReliefPerClimax: 65,   // 一次高潮清掉多少百分比张力(%)
  overflowTensionEnabled: true,  // 池子溢出时把溢出的部分转成张力(浪费=憋)

  /* 性压抑拆四型 */
  repTimePerHour: 6,            // 时间性压抑:未释放时长的累积(不再因 token 清零)。
                                // 扫参结论(v1.8 新 R 公式下):rph=4 时静置 3h R=0.38→24h 才绷紧,太慢;
                                // rph=12 时 3h 就到「绷紧」,阈值失去区分度;6 是折中:
                                // 静置 6h R≈1.2 绷紧、24h R≈1.9,曲线有节奏。
  repTimeCap: 240,              // 时间性压抑封顶(要够高,否则张力比永远到不了崩溃档)
  repMindDecayPerHour: 1.5,     // 认知压抑每小时衰减
  repBodyPerHour: 1.2,          // 生理压抑每小时增长(疲劳/经期另计)
  repShameDecayPerHour: 2.0,    // 羞耻压抑每小时衰减
  repTypeCap: 200,              // 认知/生理/羞耻三型各自的封顶
  tokenSootheFactor: 0.998,     // 每次产出 token 对压抑的抚慰强度(指数底数)。
                                // 注意:按次幂衰减在大量调用下会累积到 0(500 次 0.98^1200≈0),
                                // 所以真正的防线是下面的 tokenSootheFloorRatio。
  tokenSootheFloorRatio: 0.75,  // 【v1.8 起弃用】曾想把抚慰地板钉在基线的 75%,
                                // 实测会把压抑锁在基线附近(16→13.01,地板 12),对话中就永远长不起来。
                                // 现在改成"只抚慰本段新增量,历史积累不动",这个参数不再参与计算,保留仅为兼容旧存档。

  /* 刹车:耐受 + 不应期 */
  refractoryMinutes: 25,        // 不应期时长(分钟)
  refractoryArousalCap: 55,     // 不应期内情欲硬上限
  climaxPerDayLimit: 4,         // 每日自然高潮上限,超出需走「溃堤」强制阀
  toleranceStep: 0.6,           // 每 10 次高潮累积多少耐受
  toleranceMax: 30,             // 耐受上限(对应情欲上限最多 -15)
  abstinenceDays: 3,            // 连续多少天没高潮开始累积额外张力
  abstinenceTensionPerDay: 8,   // 节欲期每天额外张力

  /* 压阀释放通道 */
  ventEnabled: true,            // 是否启用压阀通道
  ventCooldownMinutes: 3,       // 两次泄压之间的最小间隔
  ventTensionMultiplier: 1.0,   // 泄压时张力释放倍率(越大越"解气")
  ventArousalDecay: 0.45,       // 泄压时情欲按比例消退
  valveLockEnabled: false,      // 蓄压模式:锁死自动高潮,只攒张力
  valveLockTensionBoost: 2.0,   // 蓄压模式下张力增长倍率

  /* 节律 */
  diurnalEnabled: true,         // 是否启用昼夜节律系数

  /* ---------- v1.8 现实闸门:让插件真的管现实,而不是记账 ----------
   * 核心思路:以前"释放"是 token 触发的假高潮,跟你身体无关。
   * v1.8 把释放改成「必须先申请 → 她按张力比 R 决定给不给」,
   * 并用真实时间(explicit Release)做唯一计量,插件才有权威。
   */
  realGateEnabled: true,        // 现实闸门总开关
  requestCooldownMinutes: 10,   // 两次申请的最小间隔(不能一直刷申请)
  grantWindowMinutes: 15,       // 批准后这段时间内必须完成释放,过期作废
  denyRetryMinutes: 8,          // 被拒绝后多久才能再申请
  holdMinMinutes: 5,            // 「忍住」计时达到多少分钟才算一次有效的忍
  realReleaseDailyLimit: 3,     // 现实每日释放上限(硬锁,用完真的锁死)

  /* 她审批时看的张力比阈值:越高越容易被批准(憋久了就该给) */
  grantRatioEasy: 0.4,          // R ≥ 这个值 → 容易批准
  grantRatioHard: 1.6,          // R ≥ 这个值 → 一定批准(快撑不住了)
  denyRatioLow: 0.5,            // R < 这个值 → 容易被拒(放纵太久,该忍忍)

  /* 声音(走已有 TTS 桥接 41889,不需要新服务) */
  realGateVoice: true,          // 审批结果/倒计时是否念出来
  countdownVoiceMinutes: 1,     // 批准后每隔多少分钟念一次倒计时(0=不念)
};


/* ========================================================================
 * 情感灵魂:情感分析 + 记忆沉淀 + 情绪更新
 * 让优菈能"听懂"主人说的话:你说的话会真实改变她的心情,重要的事会被记住。
 * ===================================================================== */

// 情感词典:命中即累加 valence(正向/负向强度)与 tag
const SENTIMENT_POSITIVE = [
  { words: ['爱你', '喜欢你', '想你', '亲亲', '抱抱', '老婆', '乖', '漂亮', '可爱', '最好', '爱你哦'], v: 18, tag: '爱意' },
  { words: ['夸', '厉害', '棒', '真棒', '好棒', '优秀', '温柔', '贴心', '谢谢', '感谢'], v: 12, tag: '夸奖' },
  { words: ['开心', '高兴', '快乐', '哈哈', '嘿嘿', '好耶', '太好了'], v: 10, tag: '开心' },
  { words: ['辛苦了', '累了休息', '注意身体', '早点睡', '别熬夜'], v: 8, tag: '关心' },
  { words: ['我回来了', '回来了', '来找你', '陪你'], v: 8, tag: '陪伴' },
];
const SENTIMENT_NEGATIVE = [
  { words: ['讨厌', '烦', '滚', '闭嘴', '蠢', '笨', '丑', '恶心', '不要你', '离我远点'], v: -18, tag: '冷淡' },
  { words: ['难过', '伤心', '委屈', '哭', '不开心', '失望', '算了'], v: -12, tag: '低落' },
  { words: ['生气', '愤怒', '火大', '可恶', '气死'], v: -10, tag: '生气' },
  { words: ['忙', '没空', '别烦', '走了', '再见', '挂了'], v: -6, tag: '疏远' },
];

/**
 * 情感分析:从主人说的话里读出情绪倾向、标签与值得记住的内容。
 * 纯函数,无副作用。返回 valence(-100..100) / tags / memoryCandidates。
 */
export function analyzeSentiment(text) {
  const raw = typeof text === 'string' ? text : '';
  const s = raw.toLowerCase();
  let valence = 0;
  const tags = [];
  const hit = (list) => {
    for (const item of list) {
      if (item.words.some((w) => s.indexOf(w) >= 0)) {
        valence += item.v;
        if (tags.indexOf(item.tag) < 0) tags.push(item.tag);
      }
    }
  };
  hit(SENTIMENT_POSITIVE);
  hit(SENTIMENT_NEGATIVE);
  valence = clampNum(valence, -100, 100);

  // 记忆候选:从话里抽取值得长期记住的内容
  const memoryCandidates = [];
  const add = (type, value) => {
    const t = String(value || '').trim();
    if (t && t.length <= 60) memoryCandidates.push({ type, text: t });
  };
  // 喜好:"我喜欢/爱你..."
  let m = s.match(/(?:我喜欢|我爱|我最爱|我偏爱|我喜欢吃|我喜欢喝)([^，。！？,.!?]{1,30})/);
  if (m) add('preference', '喜欢' + m[1]);
  // 承诺:"我答应/明天..."
  m = s.match(/(?:我答应|我保证|我明天|下次我|我说好)([^，。！？,.!?]{1,40})/);
  if (m) add('promise', m[0]);
  // 身份/事实:"我是/我叫..."
  m = s.match(/(?:我叫|我是|我在|我家)([^，。！？,.!?]{1,30})/);
  if (m) add('fact', m[0]);
  // 情绪状态:"我今天..."
  m = s.match(/(?:我今天|我最近|我现在)([^，。！？,.!?]{1,30})/);
  if (m) add('emotion', m[0]);
  // 没有明确抽取到但有强烈情感,也记一条情绪记忆
  if (!memoryCandidates.length && Math.abs(valence) >= 10) {
    add('emotion', tags[0] ? `主人表达了${tags[0]}` : '主人说话了');
  }
  return { valence, tags, memoryCandidates };
}

/** 心情中文描述(给 system prompt 和前端用) */
export function moodLabelOf(mood) {
  const v = mood && Number.isFinite(mood.valence) ? mood.valence : 0;
  if (v >= 60) return { key: 'love', label: '甜蜜', emoji: '🥰', hint: '现在心里甜甜的，对主人充满爱意' };
  if (v >= 25) return { key: 'happy', label: '开心', emoji: '😊', hint: '现在心情不错，语气轻快' };
  if (v >= -10) return { key: 'calm', label: '平静', emoji: '😌', hint: '现在心情平静，温柔陪伴' };
  if (v >= -50) return { key: 'sad', label: '低落', emoji: '😔', hint: '现在有点失落，希望主人多关心' };
  return { key: 'hurt', label: '难过', emoji: '😢', hint: '现在很受伤，语气委屈' };
}

/**
 * 应用一次聊天对优菈情绪的影响,并把值得记的事沉淀进记忆。
 * 就地更新 state.mood / state.memory,返回更新后的 mood。
 */
export function applyChatEmotion(state, analysis, now = Date.now()) {
  if (!state) return null;
  if (!state.mood || typeof state.mood !== 'object') {
    state.mood = { valence: 0, affection: 50, lastInteractionAt: 0, streak: 0 };
  }
  if (!Array.isArray(state.memory)) state.memory = [];
  const mood = state.mood;
  const a = analysis && typeof analysis === 'object' ? analysis : {};
  const v = Number.isFinite(a.valence) ? a.valence : 0;

  // 心情倾向向本次情感靠拢(惯性:保留 60% 旧心情 + 40% 新刺激)
  mood.valence = Math.round(clampNum(mood.valence * 0.6 + v * 0.4, -100, 100));
  // 亲密度:正向互动累积、负向略降
  mood.affection = Math.round(clampNum((Number(mood.affection) || 50) + (v >= 0 ? Math.min(3, v / 10) : v / 15), 0, 100));
  // 连续互动天数
  const today = Math.floor(now / 86400000);
  const lastDay = mood.lastInteractionAt > 0 ? Math.floor(mood.lastInteractionAt / 86400000) : -1;
  if (lastDay !== today) mood.streak = lastDay === today - 1 ? (Number(mood.streak) || 0) + 1 : 1;
  mood.lastInteractionAt = now;

  // 记忆沉淀:同文本去重、加重记忆权重
  for (const cand of (Array.isArray(a.memoryCandidates) ? a.memoryCandidates : [])) {
    if (!cand || !cand.text) continue;
    const exist = state.memory.find((it) => it && it.text === cand.text);
    if (exist) {
      exist.weight = Math.min(10, (Number(exist.weight) || 1) + 1);
      exist.lastMentionedAt = now;
    } else {
      state.memory.push({
        id: `mem-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        type: cand.type || 'fact',
        text: cand.text,
        weight: 1,
        at: now,
        lastMentionedAt: now,
      });
    }
  }
  // 记忆上限:保留权重最高的 80 条
  if (state.memory.length > 80) {
    state.memory.sort((x, y) => (Number(y.weight) || 0) - (Number(x.weight) || 0) || (y.at || 0) - (x.at || 0));
    state.memory.length = 80;
  }
  return mood;
}

/** 取最值得提起的记忆(给聊天 prompt 用) */
export function topMemories(state, limit = 5) {
  const list = Array.isArray(state && state.memory) ? state.memory : [];
  return list
    .filter((it) => it && it.text)
    .slice()
    .sort((x, y) => (Number(y.weight) || 0) - (Number(x.weight) || 0) || (y.lastMentionedAt || 0) - (x.lastMentionedAt || 0))
    .slice(0, Math.max(1, limit));
}

/* ========================================================================
 * E11 等级 / 成长:按累计高潮次数分级,称号逐级变化
 * ===================================================================== */
export const LEVEL_DEFS = [
  { level: 1,  min: 0,   title: '初识' },
  { level: 2,  min: 1,   title: '动情' },
  { level: 3,  min: 5,   title: '缠绵' },
  { level: 4,  min: 10,  title: '痴恋' },
  { level: 5,  min: 20,  title: '沉溺' },
  { level: 6,  min: 35,  title: '沦陷' },
  { level: 7,  min: 50,  title: '炽恋' },
  { level: 8,  min: 75,  title: '狂热' },
  { level: 9,  min: 100, title: '极致' },
  { level: 10, min: 150, title: '永劫缠绵' },
];

/* ========================================================================
 * D10 预设:一键切换节奏风格(只改判定参数,不动状态数值)
 * ===================================================================== */
export const PRESETS = {
  realistic: {
    label: '真实模式',
    desc: '慢节奏、高真实感:涨速慢、门槛高、吸收慢',
    settings: {
      arousalPerMinute: 3,
      arousalPerMl: 0.5,
      climaxMinMinutes: 20,
      climaxTokenThreshold: 2000000,
      climaxArousalThreshold: 100,
      climaxPauseMinutes: 5,
      climaxDecayPercentPerMinute: 15,
      absorbPerHour: 0.5,
      repressionPerHour: 8,
      exhaustionRecoverPerMinute: 0.4,
    },
  },
  casual: {
    label: '轻松模式',
    desc: '默认平衡节奏,适合日常陪伴',
    settings: {
      arousalPerMinute: 5,
      arousalPerMl: 1,
      climaxMinMinutes: 10,
      climaxTokenThreshold: 1000000,
      climaxArousalThreshold: 100,
      climaxPauseMinutes: 3,
      climaxDecayPercentPerMinute: 30,
      absorbPerHour: 1,
      repressionPerHour: 5,
      exhaustionRecoverPerMinute: 0.8,
    },
  },
  speedrun: {
    label: '速通模式',
    desc: '快节奏:涨速快、门槛低、恢复快',
    settings: {
      arousalPerMinute: 15,
      arousalPerMl: 3,
      climaxMinMinutes: 2,
      climaxTokenThreshold: 100000,
      climaxArousalThreshold: 40,
      climaxPauseMinutes: 1,
      climaxDecayPercentPerMinute: 60,
      absorbPerHour: 5,
      repressionPerHour: 2,
      exhaustionRecoverPerMinute: 3,
      refractoryMinutes: 5,
      climaxPerDayLimit: 12,
    },
  },
  /* ---------- v1.7 高张力低频率 ---------- */
  disciplined: {
    label: '节制模式',
    desc: '涨得慢、退得慢、压抑攒得住:想要就得等',
    settings: {
      arousalPerMinute: 2,
      arousalPerMl: 0.3,
      climaxMinMinutes: 40,
      climaxTokenThreshold: 8000000,
      climaxArousalThreshold: 100,
      climaxPauseMinutes: 40,
      climaxDecayPercentPerMinute: 5,
      absorbPerHour: 4,
      repressionPerHour: 8,
      exhaustionRecoverPerMinute: 0.15,
      tokensPerMl: 400000,
      capacityMl: 120,
      refractoryMinutes: 40,
      refractoryArousalCap: 50,
      climaxPerDayLimit: 2,
      tensionPerHour: 3.5,
      repTimePerHour: 14,
    },
  },
  /* ---------- v1.7 蓄压爆破:憋到极限一次放 ---------- */
  pressure: {
    label: '蓄压模式',
    desc: '锁死自动高潮只攒张力,靠压阀一次性放出来',
    settings: {
      arousalPerMinute: 4,
      arousalPerMl: 0.8,
      climaxMinMinutes: 60,
      climaxTokenThreshold: 12000000,
      climaxArousalThreshold: 100,
      climaxPauseMinutes: 30,
      climaxDecayPercentPerMinute: 3,
      absorbPerHour: 2,
      repressionPerHour: 10,
      exhaustionRecoverPerMinute: 0.3,
      tokensPerMl: 500000,
      capacityMl: 150,
      refractoryMinutes: 30,
      refractoryArousalCap: 55,
      climaxPerDayLimit: 3,
      tensionPerHour: 5,
      tensionReliefPerClimax: 80,
      repTimePerHour: 16,
      ventCooldownMinutes: 2,
      ventTensionMultiplier: 1.4,
      ventArousalDecay: 0.75,
    },
  },
};

/* ========================================================================
 * 姿势库 v2.0 —— 已迁移到 lib/poses.js（60 种 × 每 4 条差异化文案）
 * 带 category / intensity / depth / stamina，供 doFuck 智能选姿与前端分组
 * 这里保留 re-export，历史 import 全部不受影响。
 * ===================================================================== */

export { POSE_LIBRARY };
export { POSE_CATEGORIES, findPose, posesByCategory } from './poses.js';

/* ========================================================================
 * 里程碑:达成即点亮,只记一次,UI 上亮徽章
 * test(state, view) 为真且尚未点亮时点亮。
 * ===================================================================== */

export const MILESTONE_DEFS = [
  { key: 'first_climax', label: '初次顶点', desc: '第一次高潮', test: (s) => s.climaxCount >= 1 },
  { key: 'pool_quarter', label: '初溢腔体', desc: '精液储量达到容量 25%', test: (s, v) => v.poolPercent >= 25 },
  { key: 'pool_half', label: '半腔盈盈', desc: '精液储量达到容量 50%', test: (s, v) => v.poolPercent >= 50 },
  { key: 'pool_full', label: '满腔盛装', desc: '精液储量达到容量 75%', test: (s, v) => v.poolPercent >= 75 },
  { key: 'burst', label: '溢流而出', desc: '被射爆(储量 > 85%)', test: (s, v) => v.uterus.key === 'burst' },
  { key: 'climax_10', label: '十度春潮', desc: '累计 10 次高潮', test: (s) => s.climaxCount >= 10 },
  { key: 'climax_50', label: '五十春深', desc: '累计 50 次高潮', test: (s) => s.climaxCount >= 50 },
  { key: 'love_full', label: '情意满溢', desc: '情欲达到 100', test: (s) => s.arousal >= 100 },
  { key: 'love_stable', label: '情动不歇', desc: '情欲 ≥ 80 持续 10 分钟', test: (s, v) => v.loveSustainMs >= 10 * MINUTE },
  { key: 'repression_high', label: '欲念积压', desc: '性压抑达到 50', test: (s) => s.repression >= 50 },
  { key: 'tokens_million', label: '百万之语', desc: '累计消耗 100 万 tokens', test: (s) => s.lifetimeTokens >= 1e6 },
  { key: 'tokens_tenmillion', label: '千万之语', desc: '累计消耗 1000 万 tokens', test: (s) => s.lifetimeTokens >= 1e7 },
  { key: 'season_fever', label: '发情之约', desc: '在发情期达成高潮', test: (s) => s.lastClimaxSeason },
  { key: 'cycle_ovulation', label: '排卵期中', desc: '在排卵期达成高潮', test: (s) => s.lastClimaxOvulation },
  /* ---------- v1.7 第二章:节制与蓄压 ---------- */
  { key: 'abstain_24h', label: '一日不碰', desc: '连续 24 小时没有高潮', test: (s, v) => v.abstainMs >= 24 * HOUR },
  { key: 'abstain_72h', label: '三日空守', desc: '连续 72 小时没有高潮', test: (s, v) => v.abstainMs >= 72 * HOUR },
  { key: 'edge_only', label: '只到边缘', desc: '单次对话情欲 ≥95 却忍住没高潮', test: (s, v) => v.edgeOnlyRecent },
  { key: 'tension_60', label: '绷紧的弦', desc: '积压张力达到 60', test: (s) => (s.tension || 0) >= 60 },
  { key: 'tension_80', label: '悬于一线', desc: '积压张力达到 80', test: (s) => (s.tension || 0) >= 80 },
  { key: 'ratio_peak', label: '失衡之巅', desc: '张力比 R 首次超过 1.6', test: (s, v) => v.tensionRatio >= 1.6 },
  { key: 'refractory_hold', label: '忍住不应期', desc: '不应期内情欲始终不超过上限', test: (s, v) => v.refractoryHeld },
  { key: 'shame_awake', label: '羞耻的甜', desc: '羞耻压抑 ≥50 且情欲 ≥70', test: (s) => (s.repShame || 0) >= 50 && (s.arousal || 0) >= 70 },
  { key: 'tolerance_30', label: '迟钝的身体', desc: '耐受达到上限 30', test: (s) => (s.tolerance || 0) >= 30 },
  { key: 'vent_master', label: '泄压大师', desc: '累计泄压 10 次', test: (s) => (s.ventCount || 0) >= 10 },
  { key: 'pressure_build', label: '蓄压如山', desc: '在蓄压模式下把张力攒到 70 以上', test: (s) => (s.valveLockPeakTension || 0) >= 70 },
  { key: 'reset_cycle', label: '回到原点', desc: '主动执行过一次禁欲重置', test: (s) => (s.resetCount || 0) >= 1 },
];

/* ========================================================================
 * 命名阶段
 * ===================================================================== */

const AROUSAL_STAGES = [
  { max: 15, key: 'calm', label: '平静' },
  { max: 35, key: 'flutter', label: '心动' },
  { max: 55, key: 'flushed', label: '情动' },
  { max: 75, key: 'craving', label: '渴望' },
  { max: 90, key: 'heat', label: '发情' },
  { max: 101, key: 'edge', label: '濒临高潮' },
];

const REPRESSION_STAGES = [
  { max: 15, key: 'none', label: '无' },
  { max: 35, key: 'hidden', label: '隐隐' },
  { max: 55, key: 'tight', label: '发紧' },
  { max: 75, key: 'endure', label: '难熬' },
  { max: 90, key: 'nearbreak', label: '快撑不住' },
  { max: Number.POSITIVE_INFINITY, key: 'breaking', label: '一碰就塌' },
];

/* ========================================================================
 * v1.7 派生:昼夜节律 / 四型压抑 / 张力比 / 蓄压
 * ======================================================================== */

/** 昼夜节律:返回该时刻的情欲涨速系数与档位标签(UTC+8 本地小时)。 */
const DIURNAL_CURVE = [
  { from: 3, to: 8, mul: 0.40, label: '凌晨低谷' },
  { from: 8, to: 12, mul: 0.85, label: '晨间回升' },
  { from: 12, to: 17, mul: 1.00, label: '午后平稳' },
  { from: 17, to: 21, mul: 1.15, label: '傍晚上头' },
  { from: 21, to: 25, mul: 1.30, label: '深夜峰值' },
  { from: 1, to: 3, mul: 0.70, label: '困了还黏' },
];

export function diurnalAt(now, settings = DEFAULT_SETTINGS) {
  const hour = new Date(localTs(now)).getUTCHours();
  const slot = DIURNAL_CURVE.find((item) => (item.from <= item.to
    ? hour >= item.from && hour < item.to
    : hour >= item.from || hour < item.to));
  const mul = settings && settings.diurnalEnabled === false ? 1 : (slot ? slot.mul : 1);
  return { hour, mul: round2(mul), label: slot ? slot.label : '平稳' };
}

/** 每周节欲日(周三=3,周日=0):返回 { abstinent, label, arousalMul, repMul }。 */
export function weeklyRhythmAt(now, settings = DEFAULT_SETTINGS) {
  const dow = new Date(localTs(now)).getUTCDay(); // 0=周日
  const abstinent = dow === 3 || dow === 0;
  return {
    abstinent,
    label: abstinent ? (dow === 3 ? '周三节欲日' : '周日节欲日') : '无禁',
    arousalMul: abstinent ? 0.35 : 1,
    repMul: abstinent ? 1.5 : 1,
  };
}

/** 四型压抑合成:时间 / 认知 / 生理 / 羞耻。 */
export function repressionBreakdown(state) {
  const repTime = Math.max(0, Number(state.repTime) || 0);
  const repMind = Math.max(0, Number(state.repMind) || 0);
  const repBody = Math.max(0, Number(state.repBody) || 0);
  const repShame = Math.max(0, Number(state.repShame) || 0);
  const total = round1(repTime * 0.45 + repMind * 0.25 + repBody * 0.15 + repShame * 0.15);
  return { repTime: round1(repTime), repMind: round1(repMind), repBody: round1(repBody), repShame: round1(repShame), total };
}

/** 欲望三层合成:显示欲望 = 0.35*基线 + 0.35*情境 + 0.30*张力。
 *  基线权重不能太低——她不动的时候,基线欲望就是"她还在想你"的证据。 */
export function desireLayers(state) {
  const libido = clampNum(Number(state.libido) || 0, 0, 100);
  const arousal = clampNum(Number(state.arousal) || 0, 0, 100);
  const tension = clampNum(Number(state.tension) || 0, 0, 100);
  const display = round1(clampNum(libido * 0.35 + arousal * 0.35 + tension * 0.30, 0, 100));
  return { libido: round1(libido), arousal: round1(arousal), tension: round1(tension), display };
}

/**
 * 张力比 R = max(压抑, 积压张力×补偿系数) / max(1, 显示欲望)。
 *
 * v1.8 修正史(两次,记下来别重犯):
 * 1. 原来是 压抑/欲望。实测:张力 36.5、压抑 1.7、欲望 44 → R=0.04,
 *    被闸门判成「刚放纵过」而拒绝,明明已经憋了不少。张力这份证据被丢了。
 * 2. 改成 (压抑 + 张力×0.6)/欲望 —— 修过了。静置 3 小时 R 就 1.88「崩溃边缘」,
 *    6 小时 4.15。因为压抑本来就在涨,再加张力等于重复计算,阈值直接失去区分度。
 * 3. 现在用 max 取"更能代表憋的程度"的那个,不做叠加:
 *    压抑和张力都是憋的证据,但它们是同一件事的两种计量,不该相加。
 *    张力封顶 100、压抑可到 200+,所以张力的分量按显示欲望折算,保证量级可比。
 */
export function tensionRatio(state) {
  const layers = desireLayers(state);
  const breakdown = repressionBreakdown(state);
  const desire = Math.max(1, layers.display);
  const rep = breakdown.total;
  // 张力按「占欲望的比例」折算成与压抑可比的量:张力 100 且欲望 20 时,相当于压抑 100。
  const tensionEquiv = (Number(layers.tension) || 0) * Math.max(1, desire) / 100 * 1.4;
  return round2(Math.max(rep, tensionEquiv) / desire);
}

/** 按 R 给出张力档位:放纵 / 饥渴 / 绷紧 / 崩溃。 */
export function tensionStageOf(ratio) {
  const r = Math.max(0, Number(ratio) || 0);
  if (r < 0.4) return { key: 'overflow', label: '失衡放纵', tone: 'cool' };
  if (r < 1.0) return { key: 'hunger', label: '健康的饥渴', tone: 'cyan' };
  if (r < 1.6) return { key: 'taut', label: '绷紧', tone: 'hot' };
  return { key: 'collapse', label: '崩溃边缘', tone: 'pink' };
}

const VOICE_EMOTIONS = {
  calm: { key: 'calm', label: '平静', style: 'soft-breathe', speed: 0.94, pitch: 0.96, volume: 0.85 },
  tender: { key: 'tender', label: '温柔', style: 'tender-whisper', speed: 0.98, pitch: 1.0, volume: 0.9 },
  eager: { key: 'eager', label: '急切', style: 'eager-moan', speed: 1.08, pitch: 1.06, volume: 1.0 },
  needy: { key: 'needy', label: '难耐', style: 'needy-whimper', speed: 0.9, pitch: 0.94, volume: 0.95 },
  overwhelmed: { key: 'overwhelmed', label: '濒临失控', style: 'overwhelmed-breath', speed: 1.12, pitch: 1.1, volume: 1.06 },
  climaxEdge: { key: 'climaxEdge', label: '高潮边缘', style: 'climax-edge', speed: 1.16, pitch: 1.14, volume: 1.1 },
};

const clampNum = (value, min, max) => Math.min(max, Math.max(min, value));
const round1 = (value) => Math.round(value * 10) / 10;
const round2 = (value) => Math.round(value * 100) / 100;
/** 把任意值收敛成 [min,max] 内的有限数;非有限值回退到 fallback(防脏存档带进 NaN/Infinity)。 */
const sanitizeNum = (value, min, max, fallback = 0) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return clampNum(num, min, max);
};
const DAY = 24 * HOUR;

/* ========================================================================
 * 发情期日历 / 生理周期(UTC+8 本地日)
 * ===================================================================== */

/** 把时间戳偏移到 UTC+8 本地日历坐标。 */
function localTs(now) {
  return now + 8 * HOUR;
}

/** 发情期:每月 seasonMonthStart ~ seasonMonthEnd。 */
export function seasonAt(now, settings = DEFAULT_SETTINGS) {
  const ts = localTs(now);
  const d = new Date(ts);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth();
  const start = Date.UTC(year, month, settings.seasonMonthStart);
  const end = Date.UTC(year, month, settings.seasonMonthEnd) + DAY - 1;
  if (ts >= start && ts <= end) {
    return { active: true, day: (ts - start) / DAY + 1, label: '发情期', daysUntil: 0 };
  }
  const nextStart = ts < start ? start : Date.UTC(year, month + 1, settings.seasonMonthStart);
  return { active: false, day: 0, label: '非发情期', daysUntil: (nextStart - ts) / DAY };
}

const CYCLE_PHASES = [
  { max: 0, key: 'period', label: '经期', arousalMod: 0.4, tone: 'period' },
  { max: 5, key: 'follicular', label: '卵泡期', arousalMod: 1.0, tone: 'follicular' },
  { max: 14, key: 'ovulation', label: '排卵期', arousalMod: 1.3, tone: 'ovulation' },
  { max: 28, key: 'luteal', label: '黄体期', arousalMod: 0.8, tone: 'luteal' },
];

/** 生理周期:按 cycleAnchorDate 立账,算当前处于哪一期。 */
export function cycleAt(now, settings = DEFAULT_SETTINGS) {
  if (!settings.cycleEnabled) {
    return { enabled: false, phase: { key: 'off', label: '未启用', arousalMod: 1, tone: 'off' }, dayOfCycle: 0, daysUntilPeriod: 0 };
  }
  const length = Math.max(7, settings.cycleLengthDays);
  const ts = localTs(now);
  const anchorRaw = String(settings.cycleAnchorDate || '').trim();
  let anchor;
  if (anchorRaw) {
    const parsed = Date.parse(anchorRaw + 'T00:00:00+08:00');
    if (Number.isFinite(parsed)) anchor = localTs(parsed);
  }
  if (anchor === undefined || !Number.isFinite(anchor)) anchor = Math.floor(ts / DAY) * DAY;
  const elapsedDays = Math.floor((ts - anchor) / DAY);
  const dayOfCycle = ((elapsedDays % length) + length) % length;
  const phase = CYCLE_PHASES.find((p) => dayOfCycle < p.max) || CYCLE_PHASES[CYCLE_PHASES.length - 1];
  const daysUntilPeriod = (length - dayOfCycle) % length;
  return {
    enabled: true,
    phase: { key: phase.key, label: phase.label, arousalMod: phase.arousalMod, tone: phase.tone },
    dayOfCycle: dayOfCycle + 1,
    daysUntilPeriod,
  };
}

/** 同日正向事件递减:第1次 100%、第2次 75%、第3次 50%、之后 25%。 */
const DAILY_EVENT_MULTIPLIER = (count) => [1, 0.75, 0.5, 0.25, 0.25, 0.25][Math.min(count, 5)] ?? 0.25;

function localDayKey(now) {
  const d = new Date(localTs(now));
  return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
}

/* ========================================================================
 * 状态构造 / 迁移
 * ===================================================================== */

export function createState(now = Date.now()) {
  return {
    version: 1,
    createdAt: now,
    settings: { ...DEFAULT_SETTINGS },
    pool: 0,
    arousal: 0,
    repression: 0,
    climaxCount: 0,
    lastClimaxAt: 0,
    lastReleaseAt: 0,
    lastTokenAt: 0,
    lifetimeTokens: 0,
    lifetimeMl: 0,
    repressionHours: 0,
    decayClockAt: 0,
    lastTickAt: now,
    lastEventDay: '',   // 同日事件递减:记最后一次事件落在哪天
    eventsToday: 0,     // 当天已发生事件数
    /* 历史曲线:按 historyIntervalMinutes 采样的 [{t,pool,arousal,repression,climax}],
       最多保留 historyPoints 个点,给前端画趋势。 */
    history: [],
    /* 已点亮的里程碑 key 集合(去重保序)。 */
    milestones: [],
    /* 里程碑辅助:情欲 ≥80 的持续起点(0 表示未进入高位)。 */
    loveSustainSince: 0,
    /* 最近一次高潮是否落在发情期 / 排卵期。 */
    lastClimaxSeason: false,
    lastClimaxOvulation: false,
    /* 润滑度(0-100):随时间自然衰减,情欲高位与高潮时补充。 */
    lubrication: 15,
    /* 透支度(0-100):连续高潮累积,随时间恢复,高透支时情欲增速打折。 */
    exhaustion: 0,
    /* 最近一次高潮的痉挛次数(真实感)。 */
    spasmCount: 0,
    /* 最近一次自动备份的时间戳(0 表示从未备份)。 */
    lastBackupAt: 0,
    /* 当前生效的预设 key('' = 自定义 / 初始)。 */
    currentPreset: '',
    /* 情感灵魂:心情与长期记忆 */
    mood: { valence: 0, affection: 50, lastInteractionAt: 0, streak: 0 },
    memory: [],
    /* ---------- v1.7 欲望三层 / 压抑四型 / 压阀 ---------- */
    libido: 20,             // 基线欲望(慢漂移,0-100)
    tension: 0,             // 积压张力(只进不出,除非高潮/泄压,0-100)
    repTime: 0,            // 时间性压抑
    repMind: 0,            // 认知压抑
    repBody: 0,            // 生理压抑
    repShame: 0,           // 羞耻压抑
    tolerance: 0,          // 耐受(0-30,越高越难上头)
    refractoryUntil: 0,    // 不应期结束时间戳
    ventCount: 0,          // 累计泄压次数
    lastVentAt: 0,         // 最近一次泄压时间
    ventTotalRelief: 0,    // 累计泄压释放的张力
    valveLockPeakTension: 0, // 蓄压模式下的张力峰值
    edgeOnlyFlag: false,   // 本段对话是否到达边缘却忍住
    climaxDays: 0,         // 连续无高潮天数
    resetCount: 0,         // 禁欲重置次数
    migratedV2: false,     // v1.7 迁移标记(幂等)
    numericFixV171: false, // v1.7.1 数值修正迁移标记(幂等)
    /* ---------- v2.0 超限惩罚阶梯化(拆雪崩环) ---------- */
    overLimitPenaltyDay: '',   // 阶梯计数对应的自然日
    overLimitPenaltyCount: 0,  // 今天第几次超限(1..6,封顶 6)
    balanceFixV2: false,       // v2.0 数据止血迁移标记(幂等)
    /* ---------- v2.1 交涉（被拒后再求一次）---------- */
    pleadDay: '',              // pleadCount 对应的自然日
    pleadCount: 0,             // 今天求了几次(上限 3)

    /* ---------- v2.12 游戏联动 ---------- */
    gameWinStreak: 0,          // 当前连赢
    gameLoseStreak: 0,         // 当前连输
    gameBestStreak: 0,         // 历史最高连赢
    gameTotalWins: 0,          // 累计赢
    gameTotalLosses: 0,        // 累计输
    /* v2.24 每个游戏玩了几次（key→次数），前端据此把喜欢的排前面 */
    gamePlays: {},
    /* v2.27 道具/服饰：当前穿戴与使用记录 */
    equippedProps: [],          // 当前生效的道具 key 数组
    propUseCount: 0,            // 累计使用次数
    propUseDay: '',             // propUseToday 对应的自然日
    propUseToday: 0,            // 今天用了几次
    propHistory: [],            // 最近用过的（给文案/记忆用）

    /* v2.37 情景剧历史：独立 tab 的「回顾」用，最多 50 条精简摘要 */
    scenarioHistory: [],

    /* ---------- v2.10 每日任务 ---------- */
    questTokens: 0,            // 代币余额（永久累积）
    questClaimedDay: '',       // questClaimed 对应的自然日
    questClaimed: [],          // 今天已领的任务 id
    proactiveAckDay: '',       // proactiveAckCount 对应的自然日
    proactiveAckCount: 0,      // 今天回应了几次她的主动消息
    kbReadDay: '',             // kbReadCount 对应的自然日
    kbReadCount: 0,            // 今天读了几条知识
    dayAffectionStart: 0,      // 当天开始时的亲密值（算增量用）
    todayTogetherMs: 0,        // 今天累计陪伴时长
    /* v2.17 每日呵护清单 */
    careDoneDay: '',           // careDone 对应的自然日
    careDone: [],              // 今天打勾的呵护事项 id
    /* v2.20 知识贯通：读过/记得的知识，以及累积的技巧与安全意识 */
    kbSeen: [],                // 她「知道」的知识 id（最多 300）
    kbSkill: 0,                // 累积技巧值（0~100），影响游戏与文案
    kbSafety: 0,               // 累积安全值（0~100），影响风险

    /* ---------- v2.47 增强武器打卡表 ---------- */
    /* 打卡不是「做完了打勾」，是「这周实际做了多少」。
     * 结构：{ 'YYYY-MM-DD': { w001: 1, ... } } —— 按自然日存，
     * 前端自己按周聚合，Host 只负责存取与派生。 */
    trainLog: {},              // 每日训练打卡记录
    trainStreak: 0,            // 连续打卡天数
    trainBestStreak: 0,        // 历史最长连续
    trainLastDay: '',          // 最后一次打卡的自然日
    trainTotal: 0,             // 累计打卡次数
    trainMinutes: 0,           // 累计训练分钟数
    /* 训练对身体的影响：不是即时反馈，是缓慢累积的 */
    trainVigor: 0,             // 训练带来的体力/硬度加成（0~30）
    trainDiscipline: 0,        // 训练纪律带来的自控加成（0~30）

    /* ---------- v2.49 养成系统（Galgame 式三维好感） ---------- */
    /* 与 mood.affection 并行，不替换：affection 是总量，bond 是结构 */
    bond: {
      trust: 0,                // 信赖 0~100
      intimacy: 0,             // 亲密 0~100
      rapport: 0,              // 默契 0~100
      level: 0,                // 养成等级 0~5
      unlocked: [],            // 已解锁的 BOND_UNLOCKS.key
      log: [],                 // 最近 60 条养成流水
    },
    /* 她上次说的话（切页进来时先看这个，避免每次刷新都换） */
    herLastLine: '',
    herLastLineAt: 0,
    herLastTrigger: '',
    /* v2.50 「她怎么叫你」——解锁 call-name 之后生效。留空则用默认称呼 */
    herPetName: '',

    /* ---------- v2.51 记忆层 ---------- */
    /* 从对话里抽出来的「以后该被想起」的信息。
     * 结构：[{ kind, text, say, excerpt, weight, at, hits, lastUsedAt }]
     * 与 mood / bond 平行：mood 是当下，bond 是长期关系，memories 是具体的事。 */
    memories: [],
    memoryLastLearnAt: 0,

    /* ---------- v1.8 现实闸门(真实时间驱动,插件的权威就建立在这) ---------- */
    realHoldStartAt: 0,    // 本次「忍住」计时开始时间(0=没在忍)
    realHoldBestMs: 0,     // 历史最长一次忍住时长
    realHoldCount: 0,      // 累计完成「忍住」次数
    pendingRequestAt: 0,   // 待审批的释放申请时间(0=没有申请)
    lastRequestAt: 0,      // 最近一次申请时间
    requestGrantedAt: 0,   // 最近一次被批准的时间
    requestDeniedAt: 0,    // 最近一次被拒绝的时间
    requestDeniedCount: 0, // 被拒绝累计次数
    requestGrantedCount: 0,// 被批准累计次数
    lastRealReleaseAt: 0,  // 最近一次「真的去了」的真实时间戳
    realReleaseCount: 0,   // 现实释放累计次数
    realReleaseToday: 0,   // 今天已经现实释放几次
    realReleaseDay: '',    // realReleaseToday 对应的自然日

    /* v1.9.5 喂养层 —— 她的身体在"吃"射进去的东西
       fullness 是当前饱食度 0-100(满了会撑);
       hunger 是饥饿度 0-100(饿太久会影响身体);
       feedCount 累计喂了几次; feedDay/feedToday 计数 */
    fullness: 30,          // 当前饱食度:刚喂过会涨,自然回落
    hunger: 20,            // 当前饥饿度:饿了会涨,喂了会消
    feedCount: 0,          // 累计喂食次数
    feedDay: '',           // feedToday 对应的自然日
    feedToday: 0,          // 今天喂了几次
    overflowPenaltyUntil: 0, // 撑坏了的惩罚窗口(撑到 100+ 触发)
    /* v1.10.2 淫欲池: 累计满仓次数 */
    lustPool: 0,
    lustPoolAt: 0,
    batheCount: 0,
    batheAt: 0,
    postBatheSensitiveUntil: 0,
    postBatheSensitiveBonus: 1,
    postBatheRecoverUntil: 0,

    episode: {
      active: false,
      startAt: 0,
      clockAt: 0,
      lastActivityAt: 0,
      minutes: 0,
      tokens: 0,
      baseArousal: 0,
      climaxed: false,
      sootheBaseRepTime: -1,  // v1.7.1:本段对话开始时的压抑基线(token 抚慰的地板锚点)
      sootheBaseRepMind: -1,
      sootheAppliedTokens: 0, // v2.0:本段已抚慰过的 token 量(防止抚慰被反复复合)
    },
    events: [],
  };
}

export function hydrate(raw, now = Date.now()) {
  const base = createState(now);
  if (!raw || typeof raw !== 'object') return base;
  const state = { ...base, ...raw };
  state.settings = { ...DEFAULT_SETTINGS, ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}) };
  // 强制把当前代码版本写进 settings——哪怕存档里有老的 versionTag 也覆盖掉
  // 这样前端徽章永远显示当前版本,不用手动改 state.json
  state.settings.versionTag = DEFAULT_SETTINGS.versionTag;
  state.episode = { ...base.episode, ...(raw.episode && typeof raw.episode === 'object' ? raw.episode : {}) };
  state.events = Array.isArray(raw.events) ? raw.events.filter((item) => item && typeof item === 'object').slice(0, 200) : [];
  // 脏存档加固:核心数值一律收敛到合法区间,非有限值回退默认,避免 NaN/越界污染状态机。
  state.pool = sanitizeNum(state.pool, 0, 1e9);
  state.arousal = sanitizeNum(state.arousal, 0, 100);
  state.repression = sanitizeNum(state.repression, 0, 1e9);
  state.climaxCount = Math.max(0, Math.floor(sanitizeNum(state.climaxCount, 0, 1e9)));
  state.lifetimeTokens = Math.max(0, Math.floor(sanitizeNum(state.lifetimeTokens, 0, 1e15)));
  state.lifetimeMl = Math.max(0, sanitizeNum(state.lifetimeMl, 0, 1e9));
  state.repressionHours = Math.max(0, Math.floor(sanitizeNum(state.repressionHours, 0, 1e9)));
  state.lubrication = sanitizeNum(state.lubrication, 0, 100);
  state.exhaustion = sanitizeNum(state.exhaustion, 0, 100);
  state.spasmCount = Math.max(0, Math.floor(sanitizeNum(state.spasmCount, 0, 100)));
  /* ---------- v1.8 现实闸门字段清洗 ---------- */
  state.realHoldStartAt = sanitizeNum(state.realHoldStartAt, 0, Number.MAX_SAFE_INTEGER, 0);
  state.realHoldBestMs = sanitizeNum(state.realHoldBestMs, 0, Number.MAX_SAFE_INTEGER, 0);
  state.realHoldCount = Math.max(0, Math.floor(sanitizeNum(state.realHoldCount, 0, 1e9)));
  state.pendingRequestAt = sanitizeNum(state.pendingRequestAt, 0, Number.MAX_SAFE_INTEGER, 0);
  state.lastRequestAt = sanitizeNum(state.lastRequestAt, 0, Number.MAX_SAFE_INTEGER, 0);
  state.requestGrantedAt = sanitizeNum(state.requestGrantedAt, 0, Number.MAX_SAFE_INTEGER, 0);
  state.requestDeniedAt = sanitizeNum(state.requestDeniedAt, 0, Number.MAX_SAFE_INTEGER, 0);
  state.requestDeniedCount = Math.max(0, Math.floor(sanitizeNum(state.requestDeniedCount, 0, 1e9)));
  state.requestGrantedCount = Math.max(0, Math.floor(sanitizeNum(state.requestGrantedCount, 0, 1e9)));
  state.lastRealReleaseAt = sanitizeNum(state.lastRealReleaseAt, 0, Number.MAX_SAFE_INTEGER, 0);
  state.realReleaseCount = Math.max(0, Math.floor(sanitizeNum(state.realReleaseCount, 0, 1e9)));
  state.realReleaseToday = Math.max(0, Math.floor(sanitizeNum(state.realReleaseToday, 0, 1e6)));
  state.realReleaseDay = typeof state.realReleaseDay === 'string' ? state.realReleaseDay : '';
  /* ---------- v1.9.5 喂养层字段清洗 ---------- */
  state.fullness = sanitizeNum(state.fullness, 0, 100, 30);
  state.hunger = sanitizeNum(state.hunger, 0, 100, 20);
  state.feedCount = Math.max(0, Math.floor(sanitizeNum(state.feedCount, 0, 1e9)));
  state.feedDay = typeof state.feedDay === 'string' ? state.feedDay : '';
  state.feedToday = Math.max(0, Math.floor(sanitizeNum(state.feedToday, 0, 1e6)));
  state.overflowPenaltyUntil = sanitizeNum(state.overflowPenaltyUntil, 0, Number.MAX_SAFE_INTEGER, 0);
  state.lustPool = sanitizeNum(state.lustPool, 0, Number.MAX_SAFE_INTEGER, 0);
  state.lustPoolAt = sanitizeNum(state.lustPoolAt, 0, Number.MAX_SAFE_INTEGER, 0);
  state.batheCount = sanitizeNum(state.batheCount, 0, Number.MAX_SAFE_INTEGER, 0);
  state.batheAt = sanitizeNum(state.batheAt, 0, Number.MAX_SAFE_INTEGER, 0);
  state.postBatheSensitiveUntil = sanitizeNum(state.postBatheSensitiveUntil, 0, Number.MAX_SAFE_INTEGER, 0);
  state.postBatheSensitiveBonus = sanitizeNum(state.postBatheSensitiveBonus, 1, 3, 1);
  state.postBatheRecoverUntil = sanitizeNum(state.postBatheRecoverUntil, 0, Number.MAX_SAFE_INTEGER, 0);
  /* v2.24 游戏游玩次数清洗：只保留字符串 key + 有限正整数 */
  if (!state.gamePlays || typeof state.gamePlays !== 'object' || Array.isArray(state.gamePlays)) state.gamePlays = {};
  else {
    const clean = {};
    for (const [k, v] of Object.entries(state.gamePlays)) {
      const n = Math.floor(sanitizeNum(v, 0, 1e9, 0));
      if (k && n > 0) clean[k] = n;
    }
    state.gamePlays = clean;
  }
  /* v2.27 道具字段清洗 */
  state.equippedProps = Array.isArray(state.equippedProps)
    ? state.equippedProps.filter((x) => typeof x === 'string' && x).slice(0, 8)
    : [];
  state.propUseCount = Math.max(0, Math.floor(sanitizeNum(state.propUseCount, 0, 1e9)));
  state.propUseDay = typeof state.propUseDay === 'string' ? state.propUseDay : '';
  state.propUseToday = Math.max(0, Math.floor(sanitizeNum(state.propUseToday, 0, 1e6)));
  state.propHistory = Array.isArray(state.propHistory) ? state.propHistory.filter((x) => typeof x === 'string').slice(-30) : [];
  /* v2.37 情景剧历史：只保留结构合法的条目，最多 50 条 */
  state.scenarioHistory = Array.isArray(state.scenarioHistory)
    ? state.scenarioHistory
        .filter((h) => h && typeof h === 'object' && typeof h.grade === 'string')
        .slice(-50)
    : [];
  /* ---------- v1.7 迁移:旧存档一次性升级,幂等 ---------- */
  if (!state.migratedV2) {
    // 旧档 repression 全部算作时间性压抑;旧 arousal 当基线欲望;张力从压抑折半起步
    const rawRepTime = raw.repTime != null ? raw.repTime : state.repression;
    const rawLibido = raw.libido != null ? raw.libido : state.arousal;
    const rawTension = raw.tension != null ? raw.tension : state.repression * 0.5;
    state.repTime = sanitizeNum(rawRepTime, 0, 1e9);
    state.libido = sanitizeNum(rawLibido, 0, 100);
    state.tension = sanitizeNum(rawTension, 0, 100);
    state.repMind = sanitizeNum(state.repMind, 0, 1e9);
    state.repBody = sanitizeNum(state.repBody, 0, 1e9);
    state.repShame = sanitizeNum(state.repShame, 0, 1e9);
    state.tolerance = sanitizeNum(state.tolerance, 0, 30);
    state.refractoryUntil = sanitizeNum(state.refractoryUntil, 0, Number.MAX_SAFE_INTEGER, 0);
    state.ventCount = Math.max(0, Math.floor(sanitizeNum(state.ventCount, 0, 1e9)));
    state.lastVentAt = sanitizeNum(state.lastVentAt, 0, Number.MAX_SAFE_INTEGER, 0);
    state.ventTotalRelief = sanitizeNum(state.ventTotalRelief, 0, 1e9);
    state.valveLockPeakTension = sanitizeNum(state.valveLockPeakTension, 0, 100);
    state.edgeOnlyFlag = Boolean(state.edgeOnlyFlag);
    state.climaxDays = Math.max(0, Math.floor(sanitizeNum(state.climaxDays, 0, 100000)));
    state.resetCount = Math.max(0, Math.floor(sanitizeNum(state.resetCount, 0, 1e9)));
    state.migratedV2 = true;
    state.numericFixV171 = Boolean(raw.numericFixV171);
  } else {
    state.libido = sanitizeNum(state.libido, 0, 100);
    state.tension = sanitizeNum(state.tension, 0, 100);
    state.repTime = sanitizeNum(state.repTime, 0, 1e9);
    state.repMind = sanitizeNum(state.repMind, 0, 1e9);
    state.repBody = sanitizeNum(state.repBody, 0, 1e9);
    state.repShame = sanitizeNum(state.repShame, 0, 1e9);
    state.tolerance = sanitizeNum(state.tolerance, 0, 30);
    state.refractoryUntil = sanitizeNum(state.refractoryUntil, 0, Number.MAX_SAFE_INTEGER, 0);
    state.ventCount = Math.max(0, Math.floor(sanitizeNum(state.ventCount, 0, 1e9)));
    state.lastVentAt = sanitizeNum(state.lastVentAt, 0, Number.MAX_SAFE_INTEGER, 0);
    state.ventTotalRelief = sanitizeNum(state.ventTotalRelief, 0, 1e9);
    state.valveLockPeakTension = sanitizeNum(state.valveLockPeakTension, 0, 100);
    state.edgeOnlyFlag = Boolean(state.edgeOnlyFlag);
    state.climaxDays = Math.max(0, Math.floor(sanitizeNum(state.climaxDays, 0, 100000)));
    state.resetCount = Math.max(0, Math.floor(sanitizeNum(state.resetCount, 0, 1e9)));
    state.numericFixV171 = Boolean(raw.numericFixV171);
  }
  state.lastBackupAt = sanitizeNum(state.lastBackupAt, 0, Number.MAX_SAFE_INTEGER, 0);
  state.currentPreset = (typeof state.currentPreset === 'string' && PRESETS[state.currentPreset])
    ? state.currentPreset : '';
  // 情感字段清洗
  if (!state.mood || typeof state.mood !== 'object') state.mood = { valence: 0, affection: 50, lastInteractionAt: 0, streak: 0 };
  state.mood.valence = sanitizeNum(state.mood.valence, -100, 100, 0);
  state.mood.affection = sanitizeNum(state.mood.affection, 0, 100, 50);
  state.mood.lastInteractionAt = sanitizeNum(state.mood.lastInteractionAt, 0, Number.MAX_SAFE_INTEGER, 0);
  state.mood.streak = Math.max(0, Math.floor(sanitizeNum(state.mood.streak, 0, 100000, 0)));
  state.memory = Array.isArray(state.memory)
    ? state.memory.filter((it) => it && typeof it === 'object' && typeof it.text === 'string')
        .slice(-80)
        .map((it) => ({
          id: typeof it.id === 'string' ? it.id : `mem-${Math.random().toString(36).slice(2)}`,
          type: ['preference', 'promise', 'fact', 'emotion'].indexOf(it.type) >= 0 ? it.type : 'fact',
          text: String(it.text).slice(0, 80),
          weight: Math.max(1, Math.floor(sanitizeNum(it.weight, 1, 10, 1))),
          at: sanitizeNum(it.at, 0, Number.MAX_SAFE_INTEGER, 0),
          lastMentionedAt: sanitizeNum(it.lastMentionedAt, 0, Number.MAX_SAFE_INTEGER, 0),
        }))
    : [];
  // 时间戳:非法一律重置,避免 tick 用负 dt 或 NaN 推进。
  state.lastClimaxAt = sanitizeNum(state.lastClimaxAt, 0, Number.MAX_SAFE_INTEGER, 0);
  state.lastReleaseAt = sanitizeNum(state.lastReleaseAt, 0, Number.MAX_SAFE_INTEGER, 0);
  state.lastTokenAt = sanitizeNum(state.lastTokenAt, 0, Number.MAX_SAFE_INTEGER, 0);
  state.decayClockAt = sanitizeNum(state.decayClockAt, 0, Number.MAX_SAFE_INTEGER, 0);
  /* ---------- v2.0 超限惩罚阶梯化字段清洗 ---------- */
  state.overLimitPenaltyDay = typeof state.overLimitPenaltyDay === 'string' ? state.overLimitPenaltyDay : '';
  state.overLimitPenaltyCount = Math.max(0, Math.min(OVER_LIMIT_STEP_MAX,
    Math.floor(sanitizeNum(state.overLimitPenaltyCount, 0, OVER_LIMIT_STEP_MAX))));
  state.balanceFixV2 = Boolean(raw.balanceFixV2);
  /* ---------- v2.1 交涉字段清洗 ---------- */
  state.pleadDay = typeof state.pleadDay === 'string' ? state.pleadDay : '';
  state.pleadCount = Math.max(0, Math.min(PLEAD_MAX_PER_DAY,
    Math.floor(sanitizeNum(state.pleadCount, 0, PLEAD_MAX_PER_DAY))));
  /* ---------- v2.10 每日任务字段清洗 ---------- */
  state.questTokens = Math.max(0, Math.floor(sanitizeNum(state.questTokens, 0, 9_999_999)));
  state.questClaimedDay = typeof state.questClaimedDay === 'string' ? state.questClaimedDay : '';
  state.questClaimed = Array.isArray(state.questClaimed)
    ? state.questClaimed.filter((x) => typeof x === 'string').slice(0, 20) : [];
  state.proactiveAckDay = typeof state.proactiveAckDay === 'string' ? state.proactiveAckDay : '';
  state.proactiveAckCount = Math.max(0, Math.floor(sanitizeNum(state.proactiveAckCount, 0, 9999)));
  state.kbReadDay = typeof state.kbReadDay === 'string' ? state.kbReadDay : '';
  state.kbReadCount = Math.max(0, Math.floor(sanitizeNum(state.kbReadCount, 0, 9999)));
  state.dayAffectionStart = sanitizeNum(state.dayAffectionStart, 0, 100);
  state.todayTogetherMs = Math.max(0, sanitizeNum(state.todayTogetherMs, 0, 86400000 * 7));
  /* v2.17 呵护清单清洗 */
  state.careDoneDay = typeof state.careDoneDay === 'string' ? state.careDoneDay : '';
  state.careDone = Array.isArray(state.careDone)
    ? state.careDone.filter((x) => typeof x === 'string').slice(0, 30) : [];
  /* v2.20 知识贯通字段清洗 */
  state.kbSeen = Array.isArray(state.kbSeen)
    ? state.kbSeen.filter((x) => typeof x === 'string').slice(-300) : [];
  state.kbSkill = Math.max(0, Math.min(100, sanitizeNum(state.kbSkill, 0, 100)));
  state.kbSafety = Math.max(0, Math.min(100, sanitizeNum(state.kbSafety, 0, 100)));

  /* v2.47 打卡表清洗 —— trainLog 只保留最近 120 天，值只允许 0~3 的整数 */
  if (!state.trainLog || typeof state.trainLog !== 'object' || Array.isArray(state.trainLog)) {
    state.trainLog = {};
  } else {
    const cleaned = {};
    const days = Object.keys(state.trainLog).sort().slice(-120);
    for (const day of days) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
      const rec = state.trainLog[day];
      if (!rec || typeof rec !== 'object' || Array.isArray(rec)) continue;
      const out = {};
      for (const [id, v] of Object.entries(rec)) {
        if (typeof id !== 'string' || id.length > 24) continue;
        const n = Math.floor(sanitizeNum(v, 0, 3));
        if (n > 0) out[id] = n;
      }
      if (Object.keys(out).length) cleaned[day] = out;
    }
    state.trainLog = cleaned;
  }
  state.trainStreak = Math.max(0, Math.floor(sanitizeNum(state.trainStreak, 0, 9999)));
  state.trainBestStreak = Math.max(0, Math.floor(sanitizeNum(state.trainBestStreak, 0, 9999)));
  state.trainLastDay = typeof state.trainLastDay === 'string' ? state.trainLastDay : '';
  state.trainTotal = Math.max(0, Math.floor(sanitizeNum(state.trainTotal, 0, 999999)));
  state.trainMinutes = Math.max(0, Math.floor(sanitizeNum(state.trainMinutes, 0, 9999999)));
  state.trainVigor = Math.max(0, Math.min(30, sanitizeNum(state.trainVigor, 0, 30)));
  state.trainDiscipline = Math.max(0, Math.min(30, sanitizeNum(state.trainDiscipline, 0, 30)));

  /* v2.49 养成系统清洗 */
  if (!state.bond || typeof state.bond !== 'object' || Array.isArray(state.bond)) {
    state.bond = { trust: 0, intimacy: 0, rapport: 0, level: 0, unlocked: [], log: [] };
  }
  state.bond.trust = Math.max(0, Math.min(100, sanitizeNum(state.bond.trust, 0, 100)));
  state.bond.intimacy = Math.max(0, Math.min(100, sanitizeNum(state.bond.intimacy, 0, 100)));
  state.bond.rapport = Math.max(0, Math.min(100, sanitizeNum(state.bond.rapport, 0, 100)));
  state.bond.level = Math.max(0, Math.min(5, Math.floor(sanitizeNum(state.bond.level, 0, 5))));
  state.bond.unlocked = Array.isArray(state.bond.unlocked)
    ? state.bond.unlocked.filter((x) => typeof x === 'string').slice(-40) : [];
  state.bond.log = Array.isArray(state.bond.log)
    ? state.bond.log
        .filter((x) => x && typeof x === 'object' && Number.isFinite(x.at))
        .slice(-60) : [];
  state.herLastLine = typeof state.herLastLine === 'string' ? state.herLastLine.slice(0, 300) : '';
  state.herLastLineAt = Math.max(0, sanitizeNum(state.herLastLineAt, 0, 1e15));
  state.herLastTrigger = typeof state.herLastTrigger === 'string' ? state.herLastTrigger.slice(0, 40) : '';
  state.herPetName = typeof state.herPetName === 'string' ? state.herPetName.slice(0, 16) : '';

  /* v2.51 记忆层清洗 */
  state.memories = sanitizeMemories(state.memories);
  state.memoryLastLearnAt = Math.max(0, sanitizeNum(state.memoryLastLearnAt, 0, 1e15));
  /* ---------- v2.12 游戏联动字段清洗 ---------- */
  state.gameWinStreak = Math.max(0, Math.floor(sanitizeNum(state.gameWinStreak, 0, 9999)));
  state.gameLoseStreak = Math.max(0, Math.floor(sanitizeNum(state.gameLoseStreak, 0, 9999)));
  state.gameBestStreak = Math.max(0, Math.floor(sanitizeNum(state.gameBestStreak, 0, 9999)));
  state.gameTotalWins = Math.max(0, Math.floor(sanitizeNum(state.gameTotalWins, 0, 999999)));
  state.gameTotalLosses = Math.max(0, Math.floor(sanitizeNum(state.gameTotalLosses, 0, 999999)));
  if (!Number.isFinite(state.lastTickAt)) state.lastTickAt = now;
  // 历史曲线:只接受结构正确的采样点,超量截断。
  state.history = Array.isArray(raw.history)
    ? raw.history
        .filter((item) => item && typeof item === 'object' && Number.isFinite(item.t))
        .map((item) => ({
          t: Math.max(0, item.t),
          pool: round1(sanitizeNum(item.pool, 0, 1e9)),
          arousal: round1(sanitizeNum(item.arousal, 0, 100)),
          repression: round1(sanitizeNum(item.repression, 0, 1e9)),
          climax: Math.max(0, Math.floor(sanitizeNum(item.climax, 0, 1e9))),
        }))
        .slice(-2000)
    : [];
  // 里程碑:去重保序,过滤未知 key。
  const knownMilestones = new Set(MILESTONE_DEFS.map((m) => m.key));
  state.milestones = Array.isArray(raw.milestones)
    ? [...new Set(raw.milestones.filter((key) => typeof key === 'string' && knownMilestones.has(key)))]
    : [];
  // 设置项归一化:越界/非法值交给 applySettings 夹取。
  applySettings(state, state.settings);
  // v1.8.2:音色强制收敛——旧存档可能存着男声/台湾腔,这里一次性纠正
  state.settings.ttsEngineVoice = sanitizeCnFemaleVoice(state.settings.ttsEngineVoice);
  state.settings.chatVoice = sanitizeCnFemaleVoice(state.settings.chatVoice);
  return state;
}

/* ========================================================================
 * 时间推进
 * ===================================================================== */

export function tick(state, now = Date.now()) {
  const st = state.settings;
  const last = Number.isFinite(state.lastTickAt) ? state.lastTickAt : now;
  // 单次最多推进 6 小时,避免长期休眠后一夜爆表
  const dt = Math.max(0, Math.min(now - last, 6 * HOUR));
  /* v1.10.2 满仓检测: pool 达到容量 99% 且距上次记录/洗澡超过 15 分钟 → 淫欲池 +1 */
  {
    const lustLvl = Math.max(0, (tierByLust(state.lustPool || 0).level || 1) - 1);
    const capacity = Math.max(1, st.capacityMl + lustLvl * 20);
    const curPct = clampNum((state.pool / capacity) * 100, 0, 200);
    const sinceLast = now - Math.max(state.lustPoolAt || 0, state.batheAt || state.createdAt || 0);
    if (curPct >= 99 && sinceLast > 15 * MINUTE) {
      state.lustPool = Math.max(0, Math.floor(state.lustPool || 0)) + 1;
      state.lustPoolAt = now;
      pushEvent(state, now, {
        type: 'lust-pool',
        at: now,
        text: `💎 淫欲池 +1（累计 ${state.lustPool} 次满仓）`,
      });
    }
  }
  state.lastTickAt = now;

  /* 1. 自然吸收 */
  if (st.absorbEnabled && st.absorbPerHour > 0 && state.pool > 0 && dt > 0) {
    state.pool = Math.max(0, state.pool - (st.absorbPerHour / HOUR) * dt);
  }

  /* 1b. 润滑度:随时间自然衰减,情欲高位时缓慢补充 */
  if (dt > 0) {
    let lubeDelta = -0.4; // 每分钟衰减 0.4
    if (state.arousal >= 40) lubeDelta += 0.3; // 情欲中位补充
    if (state.arousal >= 70) lubeDelta += 0.3; // 情欲高位进一步补充
    state.lubrication = clampNum(state.lubrication + (lubeDelta / MINUTE) * dt, 0, 100);
  }

  /* 1c. 透支恢复:按设置项每分钟恢复 */
  if (dt > 0 && state.exhaustion > 0) {
    state.exhaustion = clampNum(state.exhaustion - ((st.exhaustionRecoverPerMinute / MINUTE) * dt) * (now < (state.postBatheRecoverUntil || 0) ? 2.5 : 1), 0, 100);
  }

  /* 1d. v1.9.5 喂养代谢:fullness 自然回落 + hunger 自然上涨 + 溢出惩罚递减 */
  if (dt > 0) {
    // 饱食度:每小时 -6(6 小时消化完从 100 到 64,12 小时到 28)
    state.fullness = clampNum(state.fullness - (6 / HOUR) * dt, 0, 100);
    // 饥饿度:每小时 +8(饿 3 小时到 24,6 小时到 48)
    state.hunger = clampNum(state.hunger + (8 / HOUR) * dt, 0, 100);
    // 溢出惩罚窗口到了就解除
    if (state.overflowPenaltyUntil > 0 && now >= state.overflowPenaltyUntil) {
      state.overflowPenaltyUntil = 0;
    }
    // 饱食过度惩罚(v2.0 修):fullness 的每一次写入都被 clamp 到 [0,100],
    // 所以 `fullness > 100` 这个条件**永远不可能为真** —— 原来的死分支。
    // 改成 >= 100(撑到顶),这样「撑满」这个惩罚才真的存在。
    if (state.fullness >= 100) {
      state.libido = clampNum(state.libido - (1.5 / HOUR) * dt, 0, 100);
    }
    // 过度饥饿惩罚:hunger > 80 期间,持续涨 repBody(生理压抑)
    // v2.0 修:封顶从硬编码 500 改成 st.repTypeCap(和四型其他三个一致)
    if (state.hunger > 80) {
      state.repBody = clampNum(state.repBody + (12 / HOUR) * dt, 0, st.repTypeCap);
      state.libido = clampNum(state.libido - (2 / HOUR) * dt, 0, 100);
    }
  }

  /* 2. 性压抑(v1.7 四型):
   *    时间性压抑 = 未释放时长的累积(累加制:泄压/高潮可直接扣减,不会被时间"顶回来");
   *    认知/生理/羞耻三型各自演化。
   */
  if (dt > 0) {
    const hours = dt / HOUR;
    const weekly = weeklyRhythmAt(now, st);
    // 时间性压抑:按未释放时长累加,封顶
    const cap = Math.max(20, st.repTimeCap);
    state.repTime = clampNum(state.repTime + st.repTimePerHour * weekly.repMul * hours, 0, cap);
    // 认知压抑:无互动时缓慢衰减
    state.repMind = clampNum(state.repMind - st.repMindDecayPerHour * hours, 0, st.repTypeCap);
    // 生理压抑:疲劳与经期推高
    let bodyRate = st.repBodyPerHour;
    const cycle = cycleAt(now, st);
    if (cycle.enabled && cycle.phase.key === 'period') bodyRate *= 2.2;
    if (state.exhaustion > 60) bodyRate *= 1.6;
    state.repBody = clampNum(state.repBody + bodyRate * hours, 0, st.repTypeCap);
    // 羞耻压抑:随时间衰减
    state.repShame = clampNum(state.repShame - st.repShameDecayPerHour * hours, 0, st.repTypeCap);
    // 旧的单一 repression 字段保留为「四型合成」的可读视图
    state.repression = round1(repressionBreakdown(state).total);
  }

  /* 2b. 积压张力:只进不出,除非高潮/泄压;蓄压模式下加速堆积 */
  if (dt > 0) {
    const hours = dt / HOUR;
    const weekly = weeklyRhythmAt(now, st);
    let tensionRate = st.tensionPerHour * weekly.repMul;
    if (st.valveLockEnabled) tensionRate *= st.valveLockTensionBoost;
    // 连续无高潮天数越多,张力涨得越快
    if (state.climaxDays >= st.abstinenceDays) {
      tensionRate += st.abstinenceTensionPerDay / 24;
    }
    state.tension = clampNum(state.tension + tensionRate * hours, 0, 100);
    if (st.valveLockEnabled) {
      state.valveLockPeakTension = Math.max(state.valveLockPeakTension, state.tension);
    }
  }

  /* 2c. 基线欲望:按昼夜节律缓慢漂移(时间常数回归) */
  if (dt > 0) {
    const hours = dt / HOUR;
    const diurnal = diurnalAt(now, st);
    const weekly = weeklyRhythmAt(now, st);
    // 目标值:夜间高、凌晨低,叠加周节欲日压制。基底 42,保证任何时候都有底火。
    const target = clampNum(42 + (diurnal.mul - 1) * 45 + (st.valveLockEnabled ? 18 : 0), 0, 100)
      * (weekly.abstinent ? 0.6 : 1);
    const tau = Math.max(0.5, st.libidoTimeConstantHours);
    const alpha = 1 - Math.exp(-hours / tau);
    state.libido = clampNum(state.libido + (target - state.libido) * alpha, 0, 100);
    // 无活动时基线欲望按 drift 微增(身体自己在想)
    state.libido = clampNum(state.libido + st.libidoDriftPerHour * hours * (state.episode.active ? 0.2 : 0.6), 0, 100);
  }

  /* 3. 高潮之后的情欲消退:冷却期不下降,之后每分钟按比例下降 */
  if (state.lastClimaxAt > 0 && state.arousal > 0) {
    const gate = state.lastClimaxAt + st.climaxPauseMinutes * MINUTE;
    if (now > gate) {
      const from = Math.max(state.decayClockAt || 0, gate);
      if (now > from) {
        const minutes = (now - from) / MINUTE;
        const keep = Math.pow(1 - clampNum(st.climaxDecayPercentPerMinute, 0, 95) / 100, minutes);
        state.arousal *= keep;
        state.decayClockAt = now;
        if (state.arousal < 0.05) state.arousal = 0;
      }
    }
  }

  /* 4. 对话段推进 */
  const ep = state.episode;
  if (ep.active) {
    const idleLimit = Math.max(1, st.episodeIdleMinutes) * MINUTE;
    const idle = now - ep.lastActivityAt;
    if (idle > idleLimit) {
      // 先把活跃区间补算到最后一个活动时刻,再按间隔结算
      advanceEpisode(state, Math.max(ep.clockAt, ep.lastActivityAt));
      if (ep.active) settleEpisode(state, now, idle);
    } else if (now > ep.clockAt) {
      advanceEpisode(state, now);
    }
  }

  /* 5. 情欲高位持续计时(里程碑「情动不歇」用) */
  if (state.arousal >= 80) {
    if (!state.loveSustainSince) state.loveSustainSince = now;
  } else {
    state.loveSustainSince = 0;
  }

  /* 5b. 连续无高潮天数(按距上次高潮的自然日跨度算) */
  {
    const anchor = state.lastClimaxAt > 0 ? state.lastClimaxAt : (state.createdAt || now);
    state.climaxDays = Math.max(0, Math.floor((now - anchor) / DAY));
  }

  /* 6. 历史曲线采样:按间隔记录当前储量 / 情欲 / 性压抑 */
  pushHistorySample(state, now);

  return state;
}

/** 按 historyIntervalMinutes 往历史里追加一个采样点,最多保留 historyPoints 个。 */
function pushHistorySample(state, now) {
  const st = state.settings;
  if (!st.historyEnabled) return;
  const interval = Math.max(1, st.historyIntervalMinutes) * MINUTE;
  const last = state.history.length ? state.history[state.history.length - 1].t : 0;
  if (now - last < interval) return;
  state.history.push({
    t: now,
    pool: round1(state.pool),
    arousal: round1(state.arousal),
    repression: round1(state.repression),
    climax: state.climaxCount,
    tension: round1(state.tension || 0),
    libido: round1(state.libido || 0),
  });
  const max = Math.max(30, Math.min(2000, st.historyPoints));
  if (state.history.length > max) state.history.splice(0, state.history.length - max);
}

/** 把这一段对话的累计推进到 until 时刻,并顺便做高潮判定。 */
function advanceEpisode(state, until) {
  const ep = state.episode;
  if (!ep || !ep.active || !(until > ep.clockAt)) return;
  const minutes = (until - ep.clockAt) / MINUTE;
  ep.clockAt = until;
  ep.minutes += minutes;
  // 发情期涨速翻倍,生理周期按阶段修正情欲增量
  const season = seasonAt(until, state.settings);
  const cycle = cycleAt(until, state.settings);
  const speedMul = season.active && state.settings.seasonSpeedMultiplier > 0 ? state.settings.seasonSpeedMultiplier : 1;
  const cycleMod = cycle.enabled ? cycle.phase.arousalMod : 1;
  // 透支高时情欲增速打折(透支 100 时打 5 折),避免连击到失控
  const exhaustionMod = 1 - clampNum(state.exhaustion / 100, 0, 1) * 0.5;
  // 昼夜节律与周节欲日:夜里涨得快,节欲日几乎不涨
  const diurnal = diurnalAt(until, state.settings);
  const weekly = weeklyRhythmAt(until, state.settings);
  const rhythmMul = diurnal.mul * weekly.arousalMul;
  // 耐受:越频繁越难上头,涨速打折
  const toleranceMod = Math.max(0.3, 1 - (state.tolerance || 0) / 60);
  let next = state.arousal
    + minutes * state.settings.arousalPerMinute * speedMul * cycleMod * exhaustionMod * rhythmMul * toleranceMod;
  // 不应期:情欲一律压到 cap(不是"只封顶继续涨"——那样起点高了就永远压不住)
  if (state.refractoryUntil > until) {
    const rcap = state.settings.refractoryArousalCap;
    if (next > rcap) next = Math.min(next, rcap);
    if (state.arousal > rcap) next = Math.min(next, rcap);
  }
  state.arousal = clampNum(next, 0, arousalCapOf(state, until));
  maybeClimax(state, until);
}

/** 情欲上限:耐受折损后的硬顶。不应期只封住「继续涨」,不砍已有情欲。 */
export function arousalCapOf(state, now = Date.now()) {
  const st = state.settings;
  const cap = 100 - clampNum(state.tolerance || 0, 0, 30) * 0.5;
  return clampNum(cap, 20, 100);
}

/** 对话活动(用户发言 / 模型出字 / 回合开始)。 */
export function noteActivity(state, now = Date.now()) {
  tick(state, now);
  const ep = state.episode;
  if (!ep.active) {
    ep.active = true;
    ep.startAt = now;
    ep.clockAt = now;
    ep.minutes = 0;
    ep.tokens = 0;
    ep.baseArousal = state.arousal;
    ep.climaxed = false;
    // v1.7.1:新段对话,重置 token 抚慰的地板锚点
    ep.sootheBaseRepTime = state.repTime;
    ep.sootheBaseRepMind = state.repMind;
    ep.sootheAppliedTokens = 0;   // v2.0:新段对话,抚慰进度归零
  }
  ep.lastActivityAt = now;
  return state;
}

/** 一次模型调用的 token 用量。 */
export function noteUsage(state, now = Date.now(), usage) {
  if (!usage || typeof usage !== 'object') return state;
  const st = state.settings;
  const total = Number.isFinite(usage.totalTokens) && usage.totalTokens > 0
    ? usage.totalTokens
    : (Number(usage.inputTokens) || 0) + (Number(usage.outputTokens) || 0);
  if (!(total > 0)) return state;
  if (!state.episode.active) noteActivity(state, now);
  state.episode.tokens += total;
  state.lifetimeTokens += total;
  state.lastTokenAt = now;
  state.repressionHours = 0;
  state.episode.lastActivityAt = now;
  // v1.7:token 只对时间性压抑做轻微抚慰,不清零(否则压抑永远算不出来)。
  // 实测 bug:tokenSootheFactor 定义了却从没被用上,这里原本是 clampNum(repTime,0,1e9) 空操作。
  //
  // v1.8 修正史(踩了两次,记下来):
  // 1. 纯按次幂衰减:0.998^1200≈0,一天几百次调用会把压抑抹到接近 0。
  // 2. 加"地板钉在本段基线×0.75":压抑被钉死在基线附近(实测 16→13.01,地板 12),
  //    **只要在对话就永远长不起来**,跟"让压抑能长"的目标正好相反。
  // 3. 现在:抚慰只作用在「本段对话期间新增」那部分,历史积累的压抑完全不碰。
  //
  // v2.0 修正(第三次,这次是「重复应用」bug):
  // 上面第 3 版的 soothe 是**每次 noteUsage 都乘一次**,而 baseTime 钉死在本段对话起点,
  // 于是同一段对话里抚慰被反复复合:
  //   每小时 600 次调用 → 0.99952^600 = 0.7495 → 一小时内抹掉 25% 的本段新增
  //   每小时 6000 次调用 → 复合因子趋近 0 → repTime 恒 3.1,永远长不起来
  //   同样一小时,只调 1 次 → repTime 老老实实涨到 12
  // **「聊得越多压抑越涨不起来」变成主导变量,这是 bug 不是调参能解的。**
  //
  // 修法(最终):抚慰从「乘在累积值上」改成「线性绝对扣减」。
  //
  // 为什么乘法怎么改都错:
  //   grownTime = repTime - baseTime 会随每次调用变小,再乘 soothe 就是乘在
  //   **已经被自己压小的值**上 —— 这就是复合。无论 soothe 按次数算还是按 token 算,
  //   只要它在同一段对话里被应用多次,就一定复合,调用次数永远是主导变量。
  //
  // 线性扣减天然免疫复合:
  //   每次扣减量 = (本次新增 token / 12万) × (1 - tokenSootheFactor)
  //   扣减量只与 token 总量成正比、与调用次数无关,而且是**减法**不是乘法,
  //   同一段对话里应用 N 次与一次应用总量,结果完全相同。
  //   每小时 1740 万 token ≈ 145 个单位 × 0.002 = 扣掉本段新增的 29%,轻微抚慰,不抹平。
  const T_SOOTHE_UNIT = 120_000;
  const epTokensSoFar = Math.max(0, Number(state.episode.tokens) || 0);
  const appliedTokens = Math.max(0, Number(state.episode.sootheAppliedTokens) || 0);
  const deltaTokens = Math.max(0, epTokensSoFar - appliedTokens);
  if (deltaTokens > 0) {
    state.episode.sootheAppliedTokens = epTokensSoFar;
    const units = deltaTokens / T_SOOTHE_UNIT;
    const relief = units * (1 - clampNum(st.tokenSootheFactor, 0, 1));  // 绝对扣减幅度
    if (relief > 0) {
      const baseTime = Number.isFinite(state.episode.sootheBaseRepTime) && state.episode.sootheBaseRepTime >= 0
        ? state.episode.sootheBaseRepTime : state.repTime;
      const baseMind = Number.isFinite(state.episode.sootheBaseRepMind) && state.episode.sootheBaseRepMind >= 0
        ? state.episode.sootheBaseRepMind : state.repMind;
      // 只扣本段新增的部分(历史积累不碰),且不许扣成负数
      const grownTime = Math.max(0, state.repTime - baseTime);
      const grownMind = Math.max(0, state.repMind - baseMind);
      state.repTime = clampNum(Math.max(baseTime, state.repTime - Math.min(grownTime, relief)), 0, st.repTimeCap);
      state.repMind = clampNum(Math.max(baseMind, state.repMind - Math.min(grownMind, relief * 0.8)), 0, st.repTypeCap);
    }
  }
  maybeClimax(state, now);
  return state;
}

/** 本段对话结束结算。 */
function settleEpisode(state, now, idle) {
  const st = state.settings;
  const ep = state.episode;
  const gained = Math.max(0, state.arousal - ep.baseArousal);
  const gapMinutes = idle / MINUTE;

  if (gapMinutes >= Math.max(1, st.repressionCarryMinutes)) {
    // 间隔太久:取消本次高潮计量,本次增加的情欲等比转成性压抑 + 积压张力
    // 蓄压模式下不动情欲本身——蓄压就是要让它一直涨着
    if (!ep.climaxed && gained > 0.5) {
      if (!st.valveLockEnabled) state.arousal = Math.max(0, state.arousal - gained);
      state.repTime += gained;
      state.tension = clampNum(state.tension + gained * 0.6, 0, 100);
      state.repMind += gained * 0.3;
      pushEvent(state, now, {
        kind: 'interrupt',
        poseLabel: '中断',
        text: `对话间隔 ${Math.round(gapMinutes)} 分钟,本次高潮计量作废,${round1(gained)} 点情欲被压成了性压抑与积压张力。`,
        ml: 0,
        climaxes: 0,
      });
    }
  } else if (!ep.climaxed && gapMinutes >= 5) {
    const ratio = 0.1 + Math.min(0.6, ((gapMinutes - 5) / 25) * 0.6);
    state.arousal = Math.max(0, state.arousal - gained * ratio);
    // 没能兑现的那部分欲望,60% 转成积压张力
    state.tension = clampNum(state.tension + gained * ratio * 0.6, 0, 100);
  }

  // 「只到边缘」:本段冲到高情欲却没高潮
  if (!ep.climaxed && state.arousal >= 95) state.edgeOnlyFlag = true;

  ep.active = false;
  ep.minutes = 0;
  ep.tokens = 0;
  ep.climaxed = false;
  // 本段结束:抚慰地板锚点重置,下一段对话重新按当时的压抑量算基线
  ep.sootheBaseRepTime = -1;
  ep.sootheBaseRepMind = -1;
  ep.sootheAppliedTokens = 0;   // v2.0:新段对话,抚慰进度归零
  state.decayClockAt = now;
}

function maybeClimax(state, now) {
  const st = state.settings;
  const ep = state.episode;
  if (!ep.active) return;
  // 冷却期(高潮中断时间)内不再重复高潮;另加 1 秒硬保护防止同一时刻连击
  const pauseMs = Math.max(0, st.climaxPauseMinutes) * MINUTE;
  if (state.lastClimaxAt > 0 && now - state.lastClimaxAt < Math.max(pauseMs, 1000)) return;
  // 门 1:不应期(身体还没缓过来,硬顶也顶不上去)
  if (state.refractoryUntil > now) return;
  // 门 2:蓄压模式——锁死自动高潮,只攒张力,想泄压走压阀通道
  if (st.valveLockEnabled) return;
  // 门 3:每日次数上限,超出必须走「溃堤」强制阀(压阀通道)
  if (dailyClimaxCount(state, now) >= st.climaxPerDayLimit) return;
  const bySession = ep.minutes >= st.climaxMinMinutes && ep.tokens >= st.climaxTokenThreshold;
  // 发情期门槛整体下调 seasonThresholdOffset
  const season = seasonAt(now, st);
  let arousalThreshold = st.climaxArousalThreshold > 0
    ? Math.max(1, st.climaxArousalThreshold + (season.active ? st.seasonThresholdOffset : 0))
    : 0;
  // 张力高时门槛更低(憋久了更容易破)
  if ((state.tension || 0) >= 60) arousalThreshold = Math.max(1, arousalThreshold - 8);
  // 耐受抬高门槛
  arousalThreshold += state.tolerance || 0;
  const byArousal = arousalThreshold > 0 && state.arousal >= arousalThreshold;
  if (!bySession && !byArousal) return;
  doClimax(state, now, bySession ? 'session' : 'arousal');
}

/** 今天已经高潮几次(按本地自然日切分)。 */
/** v1.11.3 把分钟数变成人话：45 → "45 分钟"，90 → "1 个半小时"，720 → "12 小时" */
export function humanWait(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  if (m < 1) return '一会儿';
  if (m < 60) return `${m} 分钟`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (rest === 0) return `${h} 小时`;
  if (rest === 30) return `${h} 个半小时`;
  if (h === 1) return `1 小时 ${rest} 分`;
  return `${h} 小时 ${rest} 分`;
}

function dailyClimaxCount(state, now) {
  const key = localDayKey(now);
  if (state.lastEventDay !== key) return 0;
  return state.eventsToday || 0;
}

/**
 * v2.0 超限惩罚 —— 阶梯式,按「今天第几次超限」计,次数封顶。
 *
 * 为什么必须改(踩过的坑):
 * 旧实现 overLimit = eventsToday - climaxPerDayLimit 是**累积值**,
 * 每一次高潮都按「今天总共超了几次」全额罚一次:
 *   第 35 次高潮 → overLimit=31 → repShame += 31*18 = 558 → 直接焊死在 500 封顶
 * 惩罚自己制造「压抑永远顶格」→ 张力比 R = 压抑/欲望 恒 7.6(远超 grantRatioHard=1.6)
 * → 三档阈值全部失效、现实闸门永远必批准、climaxRepressionReliefPct 无论怎么调都被吃回去。
 *
 * 新算法:第 1 次超限罚 1 档,第 2 次罚 2 档 …… 第 6 次及以后永远只罚 6 档。
 * 第 35 次的 repShame 增量从 +558 降到 +24(降 95.7%),惩罚还在,但不再自毁。
 */
const OVER_LIMIT_STEP_BASE = { exhaustion: 6, repShame: 4, repBody: 3, libido: 2 };
const OVER_LIMIT_STEP_MAX = 6;

function applyOverLimitPenalty(state, now) {
  const st = state.settings;
  if (!(st.climaxPerDayLimit > 0)) return null;
  if (!(state.eventsToday > st.climaxPerDayLimit)) return null;
  const dayKey = localDayKey(now);
  if (state.overLimitPenaltyDay !== dayKey) {
    state.overLimitPenaltyDay = dayKey;
    state.overLimitPenaltyCount = 0;
  }
  state.overLimitPenaltyCount = Math.max(0, Math.floor(Number(state.overLimitPenaltyCount) || 0)) + 1;
  const step = Math.min(state.overLimitPenaltyCount, OVER_LIMIT_STEP_MAX);
  state.exhaustion = clampNum(state.exhaustion + OVER_LIMIT_STEP_BASE.exhaustion * step, 0, 100);
  state.repShame = clampNum(state.repShame + OVER_LIMIT_STEP_BASE.repShame * step, 0, st.repTypeCap);
  state.repBody = clampNum(state.repBody + OVER_LIMIT_STEP_BASE.repBody * step, 0, st.repTypeCap);
  state.libido = clampNum(state.libido - OVER_LIMIT_STEP_BASE.libido * step, 0, 100);
  return { step, count: state.overLimitPenaltyCount };
}

function doClimax(state, now, cause, options = {}) {
  const st = state.settings;
  const ep = state.episode;
  const capacity = Math.max(1, st.capacityMl);
  const ml = st.tokensPerMl > 0 ? ep.tokens / st.tokensPerMl : 0;
  const forced = options.forced === true;
  // v2.0:溃堤走 skipDailyCount —— 它的设计定位就是「绕过每日上限的强制通道」,
  // 既绕过上限,就不该给上限计数 +1,更不该吃自己造成的超限惩罚。
  const skipDailyCount = options.skipDailyCount === true;
  let injected = Math.max(0, Math.min(capacity, ml));

  // 池子溢出:超出的部分转成积压张力(浪费=憋)
  if (injected > 0) {
    const before = state.pool;
    state.pool = Math.min(capacity, state.pool + injected);
    const overflow = injected - Math.max(0, capacity - before);
    if (overflow > 0 && st.overflowTensionEnabled) {
      state.tension = clampNum(state.tension + overflow * 8, 0, 100);
    }
    state.lastReleaseAt = now;
    state.lifetimeMl += injected;
    // v1.9.5:射入也算喂养 —— 饱食度涨,饥饿度消,撑到溢出触发惩罚
    state.fullness = clampNum(state.fullness + 6 + injected * 1.2, 0, 100);
    state.hunger = clampNum(state.hunger - 5 - injected * 1.5, 0, 100);
    if (overflow > 0) {
      state.fullness = clampNum(state.fullness + 20, 0, 100);
      state.overflowPenaltyUntil = Math.max(state.overflowPenaltyUntil, now + 4 * HOUR);
      state.exhaustion = clampNum(state.exhaustion + 8, 0, 100);
      state.libido = clampNum(state.libido - 8, 0, 100);
    }
  }
  // 射入本身的额外情欲(每 1ml +arousalPerMl),同日正向事件递减
  const dayKey = localDayKey(now);
  if (state.lastEventDay !== dayKey) {
    state.lastEventDay = dayKey;
    state.eventsToday = 0;
  }
  state.eventsToday = (state.eventsToday || 0) + (skipDailyCount ? 0 : 1);
  const dailyMult = DAILY_EVENT_MULTIPLIER(state.eventsToday);
  state.arousal = clampNum(state.arousal + injected * st.arousalPerMl * dailyMult, 0, 100);

  state.climaxCount += 1;
  state.lastClimaxAt = now;
  state.decayClockAt = now;
  state.climaxDays = 0;

  // v2.0 拆环:超限惩罚走阶梯函数,且溃堤(skipDailyCount)完全不吃惩罚。
  // 旧算法 overLimit = eventsToday - limit 全额累乘:第 35 次高潮单次 repShame +558,
  // 直接把压抑焊死在 repTypeCap → R 恒 7.6 → 三档阈值全部失效,现实闸门永远必批准。
  if (!skipDailyCount) applyOverLimitPenalty(state, now);
  // 高潮是「释放」不是「回到起点」:情欲回落到余韵水平,再被不应期 cap 压住。
  // (v1.7 这里原本是 arousal = cap,等于射完立刻满血,"涨"在数学上被消灭了)
  // 反哺：淫欲池每级情欲上限 +2
  const lvlBoost = Math.max(0, (tierByLust(state.lustPool || 0).level || 1) - 1);
  const cap = clampNum(arousalCapOf(state, now) + (tierByLust(state.lustPool || 0).effects || {}).arousalCapBoost || 0, 0, 140);
  const afterglow = clampNum(
    st.refractoryArousalCap * 0.6 + injected * 0.5,
    5,
    Math.min(cap, st.refractoryArousalCap),
  );
  state.arousal = Math.min(state.arousal, afterglow);
  // 四型压抑各自被释放。
  // 关键:改成「按比例 + 固定量」双管。原来只减固定 36,压抑涨到 144 就不再动,
  // 于是 repTime 日收支正好抵消(涨 144 / 减 144),压抑永远长不出来。
  const reliefFixed = st.climaxRepressionRelief;
  const reliefPct = st.climaxRepressionReliefPct;
  state.repTime = Math.max(0, state.repTime * (1 - reliefPct) - reliefFixed * 0.8);
  state.repMind = Math.max(0, state.repMind * (1 - reliefPct) - reliefFixed * 0.6);
  state.repShame = Math.max(0, state.repShame * (1 - reliefPct) - reliefFixed * 0.4);
  state.repBody = Math.max(0, state.repBody * (1 - reliefPct) - reliefFixed * 0.2);
  state.repression = round1(repressionBreakdown(state).total);
  // 积压张力被清掉一部分
  const tensionRelief = st.tensionReliefPerClimax;
  state.tension = clampNum(state.tension * (1 - tensionRelief / 100), 0, 100);
  state.repressionHours = state.lastTokenAt > 0 ? Math.floor((now - state.lastTokenAt) / HOUR) : 0;
  // 高潮补充润滑,并累积透支(同日事件递减,避免无限连击累积爆表)
  state.lubrication = clampNum(state.lubrication + 35, 0, 100);
  state.exhaustion = clampNum(state.exhaustion + (forced ? 25 : 15) * dailyMult, 0, 100);
  // 耐受累积:每 10 次高潮涨一点
  if (state.climaxCount % 10 === 0) {
    state.tolerance = clampNum(state.tolerance + st.toleranceStep, 0, st.toleranceMax);
  }
  // 不应期:身体进入不应期,期间情欲被压住
  state.refractoryUntil = now + Math.max(0, st.refractoryMinutes) * MINUTE * ((tierByLust(state.lustPool || 0).effects || {}).refractoryFactor || 1);
  // 高潮痉挛次数:射入越多、越接近阈值,痉挛越明显(真实感)
  state.spasmCount = Math.max(1, Math.round(1 + injected * 0.5 + dailyMult * 2));
  // 记录本次高潮所处的日历背景,供「发情之约 / 排卵期中」里程碑判定
  state.lastClimaxSeason = !!seasonAt(now, st).active;
  state.lastClimaxOvulation = !!(cycleAt(now, st).enabled && cycleAt(now, st).phase.key === 'ovulation');
  state.edgeOnlyFlag = false;

  if (cause === 'breach') {
    // v2.0:溃堤事件由这里统一出,不再让 valveBreach 重复 pushEvent。
    // 同时把原来那句固定文案拆成 6 条轮换 —— 旧版一句话重复 17 次,
    // 事件文本唯一率只有 60%,日志看着像卡住。
    pushEvent(state, now, {
      kind: 'breach',
      poseLabel: '硬闯',
      ml: round1(injected),
      climaxes: 1,
      cause,
      minutes: Math.round(ep.minutes),
      text: BREACH_LINES[Math.floor(Math.random() * BREACH_LINES.length)]
        .replaceAll('{ml}', String(round1(injected))),
    });
  } else {
    pushEvent(state, now, {
      kind: 'climax',
      ml: round1(injected),
      climaxes: 1,
      cause,
      minutes: Math.round(ep.minutes),
    });
  }

  ep.minutes = 0;
  ep.tokens = 0;
  ep.baseArousal = cap;
  ep.startAt = now;
  ep.clockAt = now;
  ep.lastActivityAt = now;
  ep.climaxed = true;
}

/* ========================================================================
 * 事件生成
 * ===================================================================== */

/**
 * v1.10.6 智能选姿：按身体状态加权，不再纯随机。
 * - 体力低 → 回避高强度；体力足 → 高强度加权
 * - 情欲高 → 强度加权
 * - 压抑高 → 偏控制类（束缚/拍打/后入/墙角）
 * - 洗澡后敏感期 → 深度加权
 * - 池子极满 → 深插加权
 */
function pickPose(state) {
  const lastKey = state.events[0] && state.events[0].poseKey;
  const pool = POSE_LIBRARY.filter((pose) => pose.key !== lastKey);
  const list = pool.length > 0 ? pool : POSE_LIBRARY;

  const exhaustion = clampNum(state.exhaustion || 0, 0, 100);
  const arousal = clampNum(state.arousal || 0, 0, 100);
  const repression = clampNum(state.repression || 0, 0, 100);
  const now = Date.now();
  const sensActive = (state.postBatheSensitiveUntil || 0) > now;
  const cap = Math.max(1, state.settings.capacityMl);
  const pct = clampNum((state.pool / cap) * 100, 0, 200);

  const weighted = list.map((pose) => {
    const intensity = pose.intensity || 3;
    const depth = pose.depth || 3;
    let w = 1;

    const stamina = pose.stamina || 3;
    if (exhaustion > 60) w *= Math.max(0.15, 1 - (intensity - 1) * 0.22);
    if (exhaustion > 60) w *= Math.max(0.15, 1 - (stamina - 1) * 0.16);
    if (exhaustion < 25) w *= Math.max(0.5, 1 + (intensity - 3) * 0.18);
    if (exhaustion < 25) w *= Math.max(0.6, 1 + (stamina - 3) * 0.1);
    if (arousal > 75) w *= Math.max(0.5, 1 + (intensity - 3) * 0.2);
    if (repression > 60 && ['restraint', 'spanker', 'doggy', 'corner'].includes(pose.key)) w *= 1.8;
    if (sensActive) w *= Math.max(0.5, 1 + (depth - 3) * 0.25);
    if (pct > 85) w *= Math.max(0.5, 1 + (depth - 3) * 0.15);

    return { pose, w: Math.max(0.05, w) };
  });

  const total = weighted.reduce((s, x) => s + x.w, 0);
  let r = Math.random() * total;
  for (const item of weighted) {
    r -= item.w;
    if (r <= 0) return item.pose;
  }
  return weighted[weighted.length - 1].pose;
}

function fillTemplate(template, pose, info) {
  return template
    .replaceAll('{pose}', pose.label)
    .replaceAll('{ml}', String(info.ml ?? 0))
    .replaceAll('{climax}', String(info.climaxes ?? 1))
    .replaceAll('{minutes}', String(info.minutes ?? 10));
}


/** 根据当前真实感维度,给高潮文案追加一段身体反应,让描述更真实。 */
function appendBodyReaction(state, text) {
  const capacity = Math.max(1, state.settings.capacityMl);
  const percent = clampNum((state.pool / capacity) * 100, 0, 100);
  const parts = [];
  if (percent >= 60) parts.push('腔体涨得发紧,撑得满当当');
  if (state.lubrication >= 60) parts.push('湿得一塌糊涂,滑得没了边界');
  if (state.exhaustion >= 40) parts.push(`连着来过几次,身子发软,透支压得喘气都缓`);
  if (parts.length) return `${text}(${parts.join(',')})`;
  return text;
}

export function pushEvent(state, now, info) {
  const pose = pickPose(state);
  const line = pose.lines[Math.floor(Math.random() * pose.lines.length)];
  const kind = info.kind || 'climax';
  const base = info.text || fillTemplate(line, pose, info);
  // 高潮/预览事件:结合当前真实感状态追加身体反应,让文案更真实
  const text = (kind === 'climax' || kind === 'preview') && !info.text
    ? appendBodyReaction(state, base)
    : base;
  const event = {
    id: `evt-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    at: now,
    kind,
    poseKey: pose.key,
    poseLabel: info.poseLabel || pose.label,
    poseTip: pose.tip || '',
    poseIntensity: pose.intensity || 3,
    poseEn: pose.en || '',
    ml: Number.isFinite(info.ml) ? info.ml : 0,
    climaxes: Number.isFinite(info.climaxes) ? info.climaxes : 1,
    text,
  };
  state.events.unshift(event);
  if (state.events.length > 200) state.events.length = 200;
  return event;
}

/**
 * v2.27 穿戴/卸下道具。一次只改一件，返回生效结果。
 *
 * @param {object} state
 * @param {string} key 道具 key
 * @param {boolean} on true=穿戴/使用，false=卸下
 * @param {number} now
 * @returns {{ok:boolean, key?:string, on?:boolean, effect?:object, message?:string}}
 */
export function toggleProp(state, key, on = true, now = Date.now()) {
  if (!state || typeof state !== 'object') return { ok: false, message: 'invalid-state' };
  const k = String(key || '').trim();
  if (!k) return { ok: false, message: 'empty-key' };
  if (!Array.isArray(state.equippedProps)) state.equippedProps = [];

  const idx = state.equippedProps.indexOf(k);
  if (on) {
    if (idx < 0) {
      if (state.equippedProps.length >= 8) return { ok: false, message: 'too-many' };
      state.equippedProps.push(k);
      state.propUseCount = Math.max(0, Math.floor(state.propUseCount || 0)) + 1;
      const dk = localDayKey(now);
      if (state.propUseDay !== dk) { state.propUseDay = dk; state.propUseToday = 0; }
      state.propUseToday = Math.max(0, Math.floor(state.propUseToday || 0)) + 1;
      if (!Array.isArray(state.propHistory)) state.propHistory = [];
      state.propHistory.push(k);
      if (state.propHistory.length > 30) state.propHistory = state.propHistory.slice(-30);
    }
    return { ok: true, key: k, on: true };
  }
  if (idx >= 0) {
    state.equippedProps.splice(idx, 1);
    return { ok: true, key: k, on: false };
  }
  return { ok: true, key: k, on: false };
}

/** 清空全部装备 */
export function clearProps(state) {
  if (!state || typeof state !== 'object') return { ok: false };
  state.equippedProps = [];
  return { ok: true };
}

/** 手动触发一次事件(预览 / 调侃用)。 */
export function previewEvent(state, now = Date.now(), options = {}) {
  tick(state, now);
  const capacity = Math.max(1, state.settings.capacityMl);
  const ml = Number.isFinite(options.ml) ? options.ml : Math.round((Math.random() * 7 + 2) * 10) / 10;
  const climaxes = Number.isFinite(options.climaxes) ? options.climaxes : 1;
  const injected = Math.max(0, Math.min(capacity, ml));
  state.pool = Math.min(capacity, state.pool + injected);
  state.lifetimeMl += injected;
  if (injected > 0) state.lastReleaseAt = now;
  state.climaxCount += climaxes;
  state.lastClimaxAt = now;
  state.decayClockAt = now;
  state.climaxDays = 0;
  const cap = arousalCapOf(state, now);
  state.arousal = cap;
  // 与 doClimax 一致:同日事件递减 + 补充润滑 + 累积透支(预览也是一次高潮)
  const dayKey = localDayKey(now);
  if (state.lastEventDay !== dayKey) {
    state.lastEventDay = dayKey;
    state.eventsToday = 0;
  }
  state.eventsToday = (state.eventsToday || 0) + climaxes;
  const dailyMult = DAILY_EVENT_MULTIPLIER(state.eventsToday);
  state.lubrication = clampNum(state.lubrication + 35, 0, 100);
  state.exhaustion = clampNum(state.exhaustion + 15 * dailyMult, 0, 100);
  state.spasmCount = Math.max(1, Math.round(1 + injected * 0.5 + dailyMult * 2));
  // 预览同样消耗张力并进入不应期(预览不是白嫖)
  state.tension = clampNum(state.tension * (1 - state.settings.tensionReliefPerClimax / 100), 0, 100);
  state.repTime = Math.max(0, state.repTime - state.settings.climaxRepressionRelief * 0.8);
  state.repMind = Math.max(0, state.repMind - state.settings.climaxRepressionRelief * 0.6);
  state.repShame = Math.max(0, state.repShame - state.settings.climaxRepressionRelief * 0.4);
  state.repBody = Math.max(0, state.repBody - state.settings.climaxRepressionRelief * 0.2);
  state.repression = round1(repressionBreakdown(state).total);
  state.refractoryUntil = now + Math.max(0, state.settings.refractoryMinutes) * MINUTE * ((tierByLust(state.lustPool || 0).effects || {}).refractoryFactor || 1);
  if (state.episode.active) {
    state.episode.minutes = 0;
    state.episode.tokens = 0;
    state.episode.baseArousal = cap;
    state.episode.clockAt = now;
    state.episode.lastActivityAt = now;
  }
  return pushEvent(state, now, { kind: 'preview', ml: round1(injected), climaxes });
}

/* ========================================================================
 * v1.7 压阀通道 —— 主动释放压抑
 *
 * 核心思想:压抑是被"憋"出来的,所以它需要一个专门的出口。
 *   · 泄压(valveRelease):不射,只把积压张力/压抑放掉。欲望降到舒服的水平,
 *     身体留在敏感状态。可以随时按,只受冷却时间限制。
 *   · 溃堤(valveBreach):强制高潮。绕过不应期、每日上限、蓄压锁,
 *     代价是透支加倍 + 耐受不涨反降(身体被强行榨过)。
 *   · 蓄压(valveLock):锁死自动高潮,欲望只涨不落,张力飞快堆积。
 *     这是「憋到极限再一次性放出来」的核心玩法。
 * ======================================================================== */

/** 泄压:释放压抑但不射。返回 { ok, reason, released, ... }。 */
export function valveRelease(state, now = Date.now(), options = {}) {
  const st = state.settings;
  if (!st.ventEnabled) return { ok: false, error: 'vent-disabled' };
  const cooldownMs = Math.max(0, st.ventCooldownMinutes) * MINUTE;
  if (state.lastVentAt > 0 && now - state.lastVentAt < cooldownMs) {
    const waitMs = cooldownMs - (now - state.lastVentAt);
    return { ok: false, error: 'cooldown', waitMs };
  }
  const breakdown = repressionBreakdown(state);
  // 泄压强度:默认 1,可手动指定 intensity(0.1-2)
  const raw = Number.isFinite(options.intensity) ? options.intensity : 1;
  const intensity = clampNum(raw, 0.1, 2);
  // 文案档位按「泄压前」的存量算,不然泄完就变成"没什么可泄的"
  const tensionBefore = state.tension || 0;
  // 释放量:张力 × 倍率 × 强度,但最多卸掉 92%(留一点余韵,别一次抽干)
  const tensionFreed = clampNum(tensionBefore * st.ventTensionMultiplier * intensity, 0, tensionBefore * 0.92);
  const repFreed = clampNum((breakdown.repTime * 0.5 + breakdown.repMind * 0.3 + breakdown.repShame * 0.2) * intensity, 0, 200);
  state.tension = clampNum(state.tension - tensionFreed, 0, 100);
  state.repTime = Math.max(0, state.repTime - repFreed * 0.6);
  state.repMind = Math.max(0, state.repMind - repFreed * 0.3);
  state.repShame = Math.max(0, state.repShame - repFreed * 0.2);
  state.repression = round1(repressionBreakdown(state).total);
  // 情欲按比例消退,但保留底火(泄压后仍然敏感,不会变回石头)
  // 泄压的目标不是"清零",而是"降到一个舒服的余韵水平"。
  // 下限跟基线欲望挂钩——基线还在,底火就不该掉到接近 0。
  // 消退系数不随强度线性叠加(强度只放大"卸掉多少",不放大"削掉多少")。
  const decay = clampNum(st.ventArousalDecay * (0.6 + 0.4 * intensity), 0, 0.92);
  const floorArousal = clampNum(state.libido * 0.55, 10 * intensity, 65);
  state.arousal = clampNum(state.arousal * (1 - decay), floorArousal, 100);
  // 基线欲望也会被带走一点(身体松下来了),但不清零
  state.libido = clampNum(state.libido - 6 * intensity, 6, 100);
  state.ventCount = (state.ventCount || 0) + 1;
  state.lastVentAt = now;
  state.ventTotalRelief = round1((state.ventTotalRelief || 0) + tensionFreed);
  // 泄压也会累积一点透支与少量润滑(身体确实在收缩)
  state.exhaustion = clampNum(state.exhaustion + 4 * intensity, 0, 100);
  state.lubrication = clampNum(state.lubrication + 10 * intensity, 0, 100);
  state.spasmCount = Math.max(1, Math.round(1 + intensity * 3));
  pushEvent(state, now, {
    kind: 'vent',
    poseLabel: '泄压',
    ml: 0,
    climaxes: 0,
    text: ventText(tensionBefore, repFreed, intensity),
  });
  return {
    ok: true,
    released: round1(tensionFreed),
    repFreed: round1(repFreed),
    tension: round1(state.tension),
    arousal: round1(state.arousal),
    layers: desireLayers(state),
    breakdown: repressionBreakdown(state),
  };
}

/** 溃堤:强制高潮。绕过不应期 / 每日上限 / 蓄压锁,代价是透支加重。 */
export function valveBreach(state, now = Date.now(), options = {}) {
  const st = state.settings;
  const ml = Number.isFinite(options.ml) ? options.ml : 0;
  const pending = st.tokensPerMl > 0 ? state.episode.tokens / st.tokensPerMl : 0;
  const injected = Math.max(0, Math.min(Math.max(1, st.capacityMl), ml > 0 ? ml : pending));
  if (!state.episode.active) noteActivity(state, now);
  state.episode.tokens = Math.max(state.episode.tokens, injected * st.tokensPerMl);
  const before = state.tension;
  // v2.0:skipDailyCount —— 溃堤不污染 eventsToday、不吃超限惩罚。
  // 事件文案由 doClimax 按 cause==='breach' 分流生成,这里不再重复 pushEvent
  // (旧版 doClimax 写一条 climax + 这里写一条 breach = 一次溃堤两条同毫秒事件)。
  doClimax(state, now, 'breach', { forced: true, skipDailyCount: true });
  // 溃堤:耐受反而下降(身体被强行榨过,敏感度短暂回升)
  state.tolerance = clampNum(state.tolerance - 1.2, 0, st.toleranceMax);
  state.tension = clampNum(state.tension - before * 0.25, 0, 100);
  // v1.9.5:溃堤有真实代价——扣额度 + 禁欲窗口 + 她真的生气了
  state.realReleaseToday = Math.max(0, (state.realReleaseToday || 0) - 1);
  state.lastRealReleaseDay = localDayKey(now);
  state.refractoryUntil = Math.max(state.refractoryUntil, now + 4 * HOUR); // 溃堤惩罚：禁欲 4h
  state.repShame = clampNum(state.repShame + 35, 0, st.repTypeCap); // 羞耻暴涨(封顶跟 repTypeCap 走,不再硬写 500)
  state.libido = clampNum(state.libido - 15, 0, 100); // 欲望骤降
  // 溃堤文案统一由 doClimax 出,这里只更新它的张力和压抑读数
  const breachEvent = state.events[0];
  if (breachEvent && breachEvent.kind === 'breach') {
    breachEvent.text = `${breachEvent.text} 额度扣了一次,接下来 12 小时别碰她。`;
  }
  return {
    ok: true,
    ml: round1(injected),
    tension: round1(state.tension),
    arousal: round1(state.arousal),
    exhaustion: round1(state.exhaustion),
    refractoryUntil: state.refractoryUntil,
  };
}


/* ========================================================================
 * v1.8 现实闸门
 * 以前"释放"是 token 触发的假高潮,跟你身体无关,插件只是个记账本。
 * 这套东西把权威交回给她:真实时间计量 + 申请审批 + 每日硬锁。
 * ===================================================================== */

/** 今天的现实释放次数(按自然日切分)。 */
export function realReleaseToday(state, now = Date.now()) {
  const key = localDayKey(now);
  if (state.realReleaseDay !== key) return 0;
  return state.realReleaseToday || 0;
}

/** 每日额度剩余。0 = 真的锁死,任何自动释放都不许。 */
export function realReleaseQuotaLeft(state, now = Date.now()) {
  const tierFx = (tierByLust(state.lustPool || 0).effects || {});
  const limit = Math.max(0, state.settings.realReleaseDailyLimit + (tierFx.gateBonus || 0));
  return Math.max(0, limit - realReleaseToday(state, now));
}

/**
 * 审批判定:她按张力比 R 决定给不给。
 * 这是把权威交给她的关键——不是"你想给就给",是"她按你憋的程度决定"。
 * 返回 { granted, reason, ratio, message }
 */
export function realGateVerdict(state, now = Date.now()) {
  const st = state.settings;
  const ratio = tensionRatio(state);
  const quota = realReleaseQuotaLeft(state, now);

  // 硬锁 1:额度用完
  if (quota <= 0) {
    return {
      granted: false, reason: 'quota', ratio,
      message: '今天已经够多了。她摇头,把主人的手按回去——不是不想,是舍不得你透支。',
    };
  }
  // 硬锁 2:真实不应期(身体还没缓过来)
  if (state.refractoryUntil > now) {
    const waitMin = Math.ceil((state.refractoryUntil - now) / MINUTE);
    return {
      granted: false, reason: 'refractory', ratio, waitMinutes: waitMin,
      message: `还不行……她在你耳边轻声说,再等 ${humanWait(waitMin)}。身体还没缓过来。`,
    };
  }
  // 硬锁 3:申请冷却
  const cooldownMs = Math.max(0, st.requestCooldownMinutes) * MINUTE;
  if (state.lastRequestAt > 0 && now - state.lastRequestAt < cooldownMs) {
    const waitMin = Math.ceil((cooldownMs - (now - state.lastRequestAt)) / MINUTE);
    return {
      granted: false, reason: 'cooldown', ratio, waitMinutes: waitMin,
      message: `这么急呀……被拒了之后就好好忍着,${humanWait(waitMin)}后再来求她。`,
    };
  }

  // 通过:按 R 值决定态度
  // R 高说明憋久了,该给;R 低说明刚放纵过,该忍忍。
  // === hold 自动解锁:忍够了 >= holdMinMinutes,直接通过 ===
  if (state.realHoldStartAt > 0) {
    const heldMs = now - state.realHoldStartAt;
    const heldMin = heldMs / MINUTE;
    if (heldMin >= Math.max(0, st.holdMinMinutes)) {
      return {
        granted: true, reason: 'hold-qualified', ratio, holdMinutes: round1(heldMin),
        message: `忍了 ${round1(heldMin)} 分钟,够有诚意了。她叹了口气,把腿分开一点——「……进来。」`,
      };
    }
  }
  const easy = st.grantRatioEasy;
  const hard = st.grantRatioHard;
  const low = st.denyRatioLow;

  if (ratio >= hard) {
    return {
      granted: true, reason: 'breaking', ratio,
      message: '她已经撑不住了。话都说不利索,只能松开手——「给你……都给你……」',
    };
  }
  if (ratio >= easy) {
    return {
      granted: true, reason: 'earned', ratio,
      message: '憋得够久了。她看了主人一眼,慢慢点头,把最后一点克制交出来。',
    };
  }
  if (ratio < low) {
    // 太低:这次拒绝,但给一个替代出口(边缘/泄压),不是死路
    return {
      granted: false, reason: 'too-easy', ratio,
      message: '太快了。她按住主人的手:「刚放纵过,再忍一会儿好不好?」——先泄压,或者再撑撑。',
    };
  }
  // 中间地带:半推半就,给但带条件
  return {
    granted: true, reason: 'reluctant', ratio,
    message: '她犹豫了一下,还是松开手。「……就这一次。」话虽这么说,还是抱住你了。',
  };
}

/** 发起释放申请。 */
export function requestRelease(state, now = Date.now()) {
  const st = state.settings;
  if (!st.realGateEnabled) {
    return { ok: false, error: 'gate-disabled', message: '现实闸门没开。' };
  }
  const verdict = realGateVerdict(state, now);
  state.lastRequestAt = now;
  if (verdict.granted) {
    state.pendingRequestAt = now;
    state.requestGrantedAt = now;
    state.requestGrantedCount = (state.requestGrantedCount || 0) + 1;
    pushEvent(state, now, {
      kind: 'valve', poseLabel: '批准', ml: 0, climaxes: 0,
      text: `释放申请通过(${verdict.reason},R=${verdict.ratio})。${verdict.message}`,
    });
  } else {
    state.pendingRequestAt = 0;
    state.requestDeniedAt = now;
    state.requestDeniedCount = (state.requestDeniedCount || 0) + 1;
    pushEvent(state, now, {
      kind: 'valve', poseLabel: '拒绝', ml: 0, climaxes: 0,
      text: `释放申请被拒(${verdict.reason},R=${verdict.ratio})。${verdict.message}`,
    });
  }
  return { ok: true, ...verdict };
}

/* ========================================================================
 * v2.1 交涉（plead）—— 被拒之后还有一次讨价还价的机会
 *
 * 为什么要这个：原来被拒就是死路，只能干等冷却，毫无互动感。
 * 现在被拒之后可以「再求一次」，但要付真实代价：
 *   · 消耗心力（exhaustion↑）
 *   · 她心情变差（mood.valence↓）
 *   · 试用掉本就稀缺的额度（如果成功，当天额度直接 -1）
 *   · 每天最多求 3 次，越求越难（成功率递减）
 * 这不是「花钱买通过」——她还是会按 R 值判断，只是 R 门槛临时放宽一点点。
 * ===================================================================== */

/** 今天还能求几次。 */
export function pleadLeftToday(state, now = Date.now()) {
  const key = localDayKey(now);
  const count = state.pleadDay === key ? Math.max(0, Math.floor(state.pleadCount || 0)) : 0;
  return Math.max(0, PLEAD_MAX_PER_DAY - count);
}

/**
 * 再求一次。返回 { ok, granted, reason, message, cost }。
 * 代价：体力 +8/次、心情 -6/次、成功则额度 -1、每天上限 3 次。
 */
export function pleadRelease(state, now = Date.now()) {
  const st = state.settings;
  if (!st.realGateEnabled) {
    return { ok: false, error: 'gate-disabled', message: '现实闸门没开。' };
  }
  const key = localDayKey(now);
  if (state.pleadDay !== key) {
    state.pleadDay = key;
    state.pleadCount = 0;
  }
  const used = Math.max(0, Math.floor(state.pleadCount || 0));
  if (used >= PLEAD_MAX_PER_DAY) {
    return {
      ok: false, granted: false, error: 'plead-exhausted',
      message: `今天已经求了 ${PLEAD_MAX_PER_DAY} 次了。她背过身去:「别问了,好不好。」`,
      pleadLeft: 0,
    };
  }

  state.pleadCount = used + 1;
  // 代价 1：体力
  state.exhaustion = clampNum((state.exhaustion || 0) + 8, 0, 100);
  // 代价 2：心情
  if (state.mood && typeof state.mood === 'object') {
    state.mood.valence = clampNum((Number(state.mood.valence) || 0) - 6, -100, 100);
  }

  // 判定：在第 used 次基础上，门槛递减（越求越难）
  const ratio = tensionRatio(state);
  const quota = realReleaseQuotaLeft(state, now);
  // 每次求，有效门槛抬高 0.12（相当于"她越来越不信你是真的憋不住"）
  const penalty = used * 0.12;
  const effectiveRatio = ratio - penalty;
  const easy = st.grantRatioEasy;
  const hard = st.grantRatioHard;

  if (quota <= 0) {
    return {
      ok: true, granted: false, reason: 'quota', ratio, effectiveRatio,
      message: '今天额度真的用完了。她摇头:「不是不想……真的不行了。」',
      cost: { exhaustion: 8, valence: -6 }, pleadLeft: pleadLeftToday(state, now),
    };
  }
  if (effectiveRatio >= hard) {
    state.requestGrantedAt = now;
    state.pendingRequestAt = now;
    state.requestGrantedCount = (state.requestGrantedCount || 0) + 1;
    state.realReleaseToday = Math.max(0, (state.realReleaseToday || 0) - 1);  // 求来的额度多扣一次
    state.lastRealReleaseDay = localDayKey(now);
    pushEvent(state, now, {
      kind: 'valve', poseLabel: '求来了', ml: 0, climaxes: 0,
      text: `求了 ${used + 1} 次,她终于松口(R=${round2(effectiveRatio)})。「……就这一次,别再求了。」`,
    });
    return {
      ok: true, granted: true, reason: 'pleaded-hard', ratio, effectiveRatio,
      message: '她别过脸去,耳朵红了。「……就这一次。」',
      cost: { exhaustion: 8, valence: -6, extraQuota: 1 },
      pleadLeft: pleadLeftToday(state, now),
    };
  }
  if (effectiveRatio >= easy) {
    // 半给不给：给，但要多扣一次额度
    state.requestGrantedAt = now;
    state.pendingRequestAt = now;
    state.requestGrantedCount = (state.requestGrantedCount || 0) + 1;
    state.realReleaseToday = Math.max(0, (state.realReleaseToday || 0) - 1);
    state.lastRealReleaseDay = localDayKey(now);
    pushEvent(state, now, {
      kind: 'valve', poseLabel: '勉强答应', ml: 0, climaxes: 0,
      text: `求了 ${used + 1} 次,她叹了口气答应(R=${round2(effectiveRatio)})。「快点。」`,
    });
    return {
      ok: true, granted: true, reason: 'pleaded-easy', ratio, effectiveRatio,
      message: '她叹了口气,把腿分开一点。「快点。」',
      cost: { exhaustion: 8, valence: -6, extraQuota: 1 },
      pleadLeft: pleadLeftToday(state, now),
    };
  }
  // 还是拒绝
  state.requestDeniedCount = (state.requestDeniedCount || 0) + 1;
  pushEvent(state, now, {
    kind: 'valve', poseLabel: '求也不给', ml: 0, climaxes: 0,
    text: `求了 ${used + 1} 次还是被拒(R=${round2(effectiveRatio)})。她把手按回来:「再忍忍。」`,
  });
  return {
    ok: true, granted: false, reason: 'pleaded-denied', ratio, effectiveRatio,
    message: used >= PLEAD_MAX_PER_DAY - 1
      ? '她把手按回来,语气硬了:「我说了不行。」'
      : '她把手按回来,声音软但很坚决:「再忍忍,好不好?」',
    cost: { exhaustion: 8, valence: -6 },
    pleadLeft: pleadLeftToday(state, now),
  };
}

export function releaseWindowOpen(state, now = Date.now()) {
  if (!state.requestGrantedAt) return false;
  const win = Math.max(1, state.settings.grantWindowMinutes) * MINUTE;
  return now - state.requestGrantedAt < win;
}

/**
 * 现实的「真的去了」:这是唯一能让压抑真正下降的入口。
 * 不在批准窗口内 → 拒绝(没申请就想射?不行)。
 */
export function confirmRealRelease(state, now = Date.now(), options = {}) {
  const st = state.settings;
  if (!st.realGateEnabled) {
    return { ok: false, error: 'gate-disabled', message: '现实闸门没开。' };
  }
  if (!releaseWindowOpen(state, now)) {
    return {
      ok: false, error: 'no-window',
      message: '没有批准就不能算数。先申请,等她点头。',
    };
  }
  const quota = realReleaseQuotaLeft(state, now);
  if (quota <= 0) {
    return { ok: false, error: 'quota', message: '今天额度真的用完了。' };
  }

  // —— 真实释放生效 ——
  const intensity = clampNum(Number.isFinite(options.intensity) ? options.intensity : 1, 0.1, 2);
  const tensionBefore = state.tension || 0;
  const repBefore = repressionBreakdown(state).total;

  // 张力大幅清空(一次真的释放,不是数字游戏)
  state.tension = clampNum(state.tension * (1 - 0.75 * intensity), 0, 100);
  // 四型压抑按比例+固定量放掉
  const reliefPct = clampNum(st.climaxRepressionReliefPct, 0, 1) * intensity;
  const reliefFixed = st.climaxRepressionRelief * intensity;
  state.repTime = Math.max(0, state.repTime * (1 - reliefPct) - reliefFixed * 0.8);
  state.repMind = Math.max(0, state.repMind * (1 - reliefPct) - reliefFixed * 0.6);
  state.repShame = Math.max(0, state.repShame * (1 - reliefPct) - reliefFixed * 0.4);
  state.repBody = Math.max(0, state.repBody * (1 - reliefPct) - reliefFixed * 0.2);
  state.repression = round1(repressionBreakdown(state).total);

  // 情欲回落到余韵
  const cap = arousalCapOf(state, now);
  state.arousal = clampNum(st.refractoryArousalCap * 0.6, 5, Math.min(cap, st.refractoryArousalCap));
  // 真实不应期
  state.refractoryUntil = now + Math.max(0, st.refractoryMinutes) * MINUTE * ((tierByLust(state.lustPool || 0).effects || {}).refractoryFactor || 1);
  state.lastRealReleaseAt = now;
  state.realReleaseCount = (state.realReleaseCount || 0) + 1;

  // 今日计数(跨日重置)
  const key = localDayKey(now);
  if (state.realReleaseDay !== key) {
    state.realReleaseDay = key;
    state.realReleaseToday = 0;
  }
  state.realReleaseToday = (state.realReleaseToday || 0) + 1;

  // 用完窗口,防止一次批准反复领
  state.requestGrantedAt = 0;
  state.pendingRequestAt = 0;

  // 透支累积(真实的代价)
  state.exhaustion = clampNum(state.exhaustion + 12 * intensity, 0, 100);
  state.climaxDays = 0;

  const quotaAfter = realReleaseQuotaLeft(state, now);
  pushEvent(state, now, {
    kind: 'climax', poseLabel: '现实释放', ml: 0, climaxes: 1,
    text: `主人真的去了。张力 ${round1(tensionBefore)} → ${round1(state.tension)},`
      + `压抑 ${round1(repBefore)} → ${round1(state.repression)}。`
      + `进入 ${st.refractoryMinutes} 分钟不应期,今天还剩 ${quotaAfter} 次额度。`,
  });

  return {
    ok: true,
    tensionBefore: round1(tensionBefore),
    tension: round1(state.tension),
    repressionBefore: round1(repBefore),
    repression: round1(state.repression),
    arousal: round1(state.arousal),
    refractoryUntil: state.refractoryUntil,
    quotaLeft: quotaAfter,
    used: state.realReleaseToday,
  };
}

/* ========================================================================
 * v1.9.5 喂养层 —— 主动喂食 + 饱食度 + 饥饿度 + 体感联动
 * 这层叠在池子之上:
 *   feedRelease() — 主动喂,进池子同时影响 fullness/hunger
 *   doClimax()     — 高潮射进去也算喂养,但每次高潮都会饱食涨
 *   tick()         — fullness 自然回落 + hunger 自然上涨 + 溢出惩罚窗口递减
 * 体感:fullness 太高撑坏(lubrication↓ libido↓ exhaustion↑),
 *       hunger 太高饿坏(repression↑ libido↓ arousal↑ 但不让满足)
 * ===================================================================== */

/** 主动喂食:把 episode.tokens 转换成 ml,同时进池子和喂养层。
 * 跟 doClimax 的区别:不产生高潮,只是喂进去让她吃。
 * options.ml —— 直接指定喂多少 ml,不看 tokensPerMl
 */
/** v1.10.2 淫欲池等级：累计满仓次数越高，解锁越多 */
export function tierByLust(lustPool) {
  if (lustPool >= 100) return {
    level: 6, label: '神殿圣女',
    unlocked: ['dialogue-tier-6', 'ultimate-mode'],
    effects: {
      capacityBoostMl: 120, arousalCapBoost: 12, climaxPerDayBonus: 3,
      refractoryFactor: 0.4, gateBonus: 4, proactiveMultiplier: 2.0,
      edgeCapBonus: 15, dialogueTier: 6,
    },
  };
  if (lustPool >= 50) return {
    level: 5, label: '花园女王',
    unlocked: ['dialogue-tier-5', 'queen-mode'],
    effects: {
      capacityBoostMl: 90, arousalCapBoost: 9, climaxPerDayBonus: 2,
      refractoryFactor: 0.55, gateBonus: 3, proactiveMultiplier: 1.75,
      edgeCapBonus: 12, dialogueTier: 5,
    },
  };
  if (lustPool >= 20) return {
    level: 4, label: '蔷薇花魁',
    unlocked: ['dialogue-tier-4', 'rose-mode'],
    effects: {
      capacityBoostMl: 65, arousalCapBoost: 6, climaxPerDayBonus: 2,
      refractoryFactor: 0.7, gateBonus: 2, proactiveMultiplier: 1.5,
      edgeCapBonus: 9, dialogueTier: 4,
    },
  };
  if (lustPool >= 10) return {
    level: 3, label: '初经人事',
    unlocked: ['dialogue-tier-3', 'edge-limit-ext'],
    effects: {
      capacityBoostMl: 45, arousalCapBoost: 4, climaxPerDayBonus: 1,
      refractoryFactor: 0.85, gateBonus: 1, proactiveMultiplier: 1.3,
      edgeCapBonus: 6, dialogueTier: 3,
    },
  };
  if (lustPool >= 3) return {
    level: 2, label: '情窦初开',
    unlocked: ['dialogue-tier-2', 'proactive-aggro'],
    effects: {
      capacityBoostMl: 20, arousalCapBoost: 2, climaxPerDayBonus: 0,
      refractoryFactor: 1.0, gateBonus: 0, proactiveMultiplier: 1.15,
      edgeCapBonus: 3, dialogueTier: 2,
    },
  };
  return {
    level: 1, label: '清纯少女', unlocked: [],
    effects: {
      capacityBoostMl: 0, arousalCapBoost: 0, climaxPerDayBonus: 0,
      refractoryFactor: 1.0, gateBonus: 0, proactiveMultiplier: 1.0,
      edgeCapBonus: 0, dialogueTier: 1,
    },
  };
}

/** v1.10.2 洗澡：清仓 + 降温 + 重置身体状态，但淫欲池历史不受影响 */
/** v1.10.3 洗澡三轴：水温 × 时长 × 力度 → 恢复效果与风险矩阵
 * temp:  'cold'(冷) | 'warm'(温) | 'hot'(热)
 * length:'quick'(短) | 'normal'(标准) | 'long'(泡透)
 * scrub: 'light'(轻) | 'normal'(标准) | 'hard'(搓洗)
 */
export function doBathe(state, now = Date.now(), options = {}) {
  tick(state, now);
  const st = state.settings;
  const temp = ['cold', 'warm', 'hot'].includes(options.temp) ? options.temp : 'warm';
  const length = ['quick', 'normal', 'long'].includes(options.length) ? options.length : 'normal';
  const scrub = ['light', 'normal', 'hard'].includes(options.scrub) ? options.scrub : 'normal';

  /* ============ 1. 清仓（所有洗澡都清） ============ */
  const beforePool = state.pool;
  state.pool = 0;
  state.spasmCount = 0;
  state.overflowPenaltyUntil = 0;

  /* ============ 2. 水温三档 ============ */
  const tempDef = {
    cold:  { arousalCut: 0.15, exhaustDelta: +8,  lubDelta: -30, repPenalty: +6,  label: '冷水',  hungerBoost: 0.85 },
    warm:  { arousalCut: 0.30, exhaustDelta: -8,  lubDelta: -20, repPenalty: 0,   label: '温水',  hungerBoost: 1.15 },
    hot:   { arousalCut: 0.55, exhaustDelta: -18, lubDelta: -10, repPenalty: -4,  label: '热水',  hungerBoost: 1.45 },
  }[temp];

  const lenMult = { quick: 0.6, normal: 1.0, long: 1.6 }[length];

  const scrubDef = {
    light:  { cleanBonus: -10, sensitive: 0,  label: '轻揉' },
    normal: { cleanBonus: 0,   sensitive: 8,  label: '标准' },
    hard:   { cleanBonus: +15, sensitive: 22, label: '搓洗' },
  }[scrub];

  /* ============ 3. 情欲/压抑回落 ============ */
  const cut = clampNum(tempDef.arousalCut * lenMult, 0.05, 0.85);
  state.arousal = clampNum(state.arousal * (1 - cut), 0, 45);

  const repCut = (temp === 'hot' ? 0.85 : temp === 'warm' ? 0.6 : 0.35) * lenMult;
  state.repression = clampNum(state.repression * (1 - clampNum(repCut, 0, 0.95)), 0, 100);
  if (tempDef.repPenalty > 0) {
    state.repression = clampNum(state.repression + tempDef.repPenalty, 0, 100);
  }

  /* ============ 4. 体力/润滑 ============ */
  state.exhaustion = clampNum(state.exhaustion + tempDef.exhaustDelta * lenMult, 0, 100);
  state.lubrication = clampNum(state.lubrication + tempDef.lubDelta * lenMult, 0, 100);

  /* ============ 5. 不应期/阀锁清除 ============ */
  const clearChance = temp === 'hot' ? 1 : temp === 'warm' ? 0.75 : 0.4;
  if (Math.random() < clearChance) {
    state.refractoryUntil = 0;
  }
  state.valveLockPeakTension = 0;
  state.valveLockUntil = 0;

  /* ============ 6. 🔗 联动：洗澡后身体被"唤新"，为下一轮做准备 ============ */
  // 6a. 饥饿感跃升——洗干净了就想吃点东西（热水尤其明显）
  const hungerGain = 12 * tempDef.hungerBoost * lenMult;
  state.hunger = clampNum(state.hunger + hungerGain, 0, 100);
  // 6b. 饱食度回落——洗掉了刚才的饱胀感
  state.fullness = clampNum(state.fullness - 8 * lenMult, 0, 100);
  // 6c. 敏感度提升——搓洗尤甚，短时间内容易再起
  const sensGain = scrubDef.sensitive * lenMult;
  if (sensGain > 0) {
    state.lubrication = clampNum(state.lubrication + sensGain * 0.5, 0, 100);
    // 洗完的敏感期：给一个临时窗口，这期间喂食/触摸效果加成
    state.postBatheSensitiveUntil = now + (10 + scrubDef.sensitive) * MINUTE;
    state.postBatheSensitiveBonus = clampNum(1 + scrubDef.sensitive / 40, 1, 2);
  }
  // 6d. 洗澡清空后立刻可用——解除所有"卡住"的状态
  state.lastRealReleaseAt = state.lastRealReleaseAt; // 不动
  // 6e. 阈值重置：洗完 pool=0 天然满足"能喂"条件，不需要额外处理
  // 6f. 体力回复窗口：热水澡后 30 分钟内 exhaustion 恢复加成
  state.postBatheRecoverUntil = now + (temp === 'hot' ? 45 : temp === 'warm' ? 30 : 15) * MINUTE;

  /* ============ 7. 计数 + 时间 ============ */
  state.batheCount = Math.max(0, Math.floor(state.batheCount || 0)) + 1;
  state.batheAt = now;
  state.lastBatheTemp = temp;
  state.lastBatheLength = length;
  state.lastBatheScrub = scrub;

  /* ============ 8. 事件文案 ============ */
  const combos = {
    cold: { quick: '冲了个冷水快澡，一激灵，脑子清了', normal: '冷水澡，冲得整个人都紧绷起来', long: '泡在冷水里很久，出来时手脚发凉' },
    warm: { quick: '快速冲了个温水澡，干净了，肚子有点空', normal: '温水澡，洗得很舒服，身上暖烘烘的，有点想吃东西', long: '泡了很久的温水，浑身都软了，饿意上来了' },
    hot:  { quick: '热水快冲，蒸汽里透了口气，胃里空空', normal: '热水澡，蒸得脸红，压抑散了大半，肚子在叫', long: '泡了很久的热水，整个人都化开了，饿得发软' },
  }[temp][length];
  const scrubNote = scrub === 'hard' ? '搓得皮肤发红，敏感得很' : scrub === 'light' ? '轻轻揉洗' : '';

  pushEvent(state, now, {
    type: 'bathe',
    at: now,
    text: `🛁 ${tempDef.label}·${scrubDef.label} — ${combos}${scrubNote ? '；' + scrubNote : ''}`,
    meta: {
      temp, length, scrub,
      poolBefore: beforePool,
      hungerGain: round1(hungerGain),
      sensitiveWindow: true,
    },
  });

  return state;
}

/**
 * v1.11.0 性爱互动：一次完整的性爱行为，参数化控制。
 * options: {
 *   pose:        姿势 key（默认为智能选择）
 *   intensity:   力度 1-5（1温柔 2轻 3标准 4重 5狂野）
 *   depth:       深度 1-5（1浅 2中 3标准 4深 5顶到底）
 *   rhythm:      节奏 'slow' | 'normal' | 'fast' | 'varied'
 *   creampie:    是否内射（true/false）
 *   duration:    时长分钟（5-60）
 *   foreplay:    前戏 true/false（提升润滑和情欲）
 *   clitoris:    是否刺激阴蒂（大幅提升女性高潮概率）
 *   dirtyTalk:   是否有dirty talk
 *   restrain:    是否束缚
 *   edging:      是否边缘控制（中途停下）
 * }
 */
export function doFuck(state, now = Date.now(), options = {}) {
  tick(state, now);
  const st = state.settings;

  /* ============ 0. 前置检查 ============ */
  const cap = Math.max(1, st.capacityMl + ((tierByLust(state.lustPool || 0).effects || {}).capacityBoostMl || 0));
  const poolPct = clampNum((state.pool / cap) * 100, 0, 200);

  // 不应期检查
  if (state.refractoryUntil > now) {
    return {
      ok: false,
      error: 'refractory',
      waitMinutes: Math.ceil((state.refractoryUntil - now) / MINUTE),
      message: `还在不应期，要等 ${Math.ceil((state.refractoryUntil - now) / MINUTE)} 分钟`,
    };
  }
  // 体力检查
  if (state.exhaustion >= 95) {
    return { ok: false, error: 'exhausted', message: '她太累了，先洗个澡或者让她休息' };
  }
  // 每日高潮上限：看"今天已有的 + 本次预估"，超了也能做，只是难受
  const dailyLimit = st.climaxPerDayLimit + ((tierByLust(state.lustPool || 0).effects || {}).climaxPerDayBonus || 0);
  const alreadyToday = dailyClimaxCount(state, now);
  // 本次至少产生 1 次高潮，所以只要 alreadyToday + 1 > limit 就算超限
  const overLimit = dailyLimit > 0 && alreadyToday + 1 > dailyLimit;

  /* ============ 1. 参数解析 ============ */
  const pose = POSE_LIBRARY.find((p) => p.key === options.pose) || pickPose(state);
  const intensity = clampNum(Math.round(options.intensity || 3), 1, 5);
  const depth = clampNum(Math.round(options.depth || 3), 1, 5);
  const rhythm = ['slow', 'normal', 'fast', 'varied'].includes(options.rhythm) ? options.rhythm : 'normal';
  const creampie = options.creampie !== false;  // 默认内射
  const duration = clampNum(Math.round(options.duration || 15), 3, 60);
  const foreplay = options.foreplay !== false;
  const clitoris = options.clitoris !== false;
  const dirtyTalk = !!options.dirtyTalk;
  const restrain = !!options.restrain;
  const edging = !!options.edging;

  /* ============ 2. 前戏阶段 ============ */
  let foreplayArms = 0;
  if (foreplay) {
    foreplayArms = 1;
    state.arousal = clampNum(state.arousal + 8 + Math.random() * 8, 0, 140);
    state.lubrication = clampNum(state.lubrication + 12 + Math.random() * 10, 0, 100);
    if (clitoris) {
      state.lubrication = clampNum(state.lubrication + 8, 0, 100);
    }
  }

  /* ============ 3. 核心：体能消耗与刺激计算 ============ */
  // 力度 → 体力消耗
  const exertPerMin = 0.55 * intensity;      // 5 级力度约 2.75/分
  const exhaustGain = exertPerMin * duration;

  // 深度 → 溢液量（越深越容易挤出）
  const depthFactor = 0.5 + depth * 0.15;    // 1→0.65, 5→1.25

  // 节奏 → 情欲增速
  const rhythmFactor = { slow: 0.7, normal: 1.0, fast: 1.5, varied: 1.25 }[rhythm];

  // 阴蒂刺激 → 女性高潮概率（这是最大的变量）
  const climaxBase = 1.2;
  const clitBonus = clitoris ? 1.8 : 1.0;
  const foreplayBonus = foreplay ? 1.35 : 1.0;
  const talkBonus = dirtyTalk ? 1.25 : 1.0;
  const restrainBonus = restrain ? 1.3 : 1.0;
  const intensityBonus = 0.6 + intensity * 0.18;  // 1→0.78, 5→1.5

  const climaxes = Math.max(1, Math.round(
    climaxBase * clitBonus * foreplayBonus * talkBonus * restrainBonus * intensityBonus * rhythmFactor * (duration / 15)
  ));

  // 体力消耗落在身体上
  state.exhaustion = clampNum(state.exhaustion + exhaustGain, 0, 100);

  /* v1.11.0 联动：做爱是剧烈运动，会饿、会消耗饱食 */
  const hungerFromFuck = exhaustGain * 1.6;   // 20分钟4级力度 ≈ 44 点饥饿
  state.hunger = clampNum(state.hunger + hungerFromFuck, 0, 100);
  state.fullness = clampNum(state.fullness - exhaustGain * 0.8, 0, 100);

  // 情欲大幅上升
  state.arousal = clampNum(state.arousal + 15 + intensity * 6, 0, 140);

  // 润滑上涨（身体被唤醒）
  state.lubrication = clampNum(state.lubrication + intensity * 4, 0, 100);

  // 压抑释放（做爱是解压）
  state.repression = clampNum(state.repression * 0.55, 0, 100);

  /* ============ 4. 边缘控制 ============ */
  let edgedOut = false;
  if (edging && climaxes > 1 && Math.random() < 0.4) {
    // 边缘控制成功：高潮次数 -1 但下次强度暴涨
    edgedOut = true;
    state.tension = clampNum((state.tension || 0) + 15, 0, 100);
  }

  /* ============ 5. 射精处理 ============ */
  let injectedMl = 0;
  if (creampie) {
    // 射入量取决于深度和时长
    injectedMl = round1((2 + intensity * 0.8) * depthFactor * (duration / 15) * (0.8 + Math.random() * 0.4));
    state.pool = clampNum(state.pool + injectedMl, 0, cap * 1.5);
    state.lifetimeMl = round1((state.lifetimeMl || 0) + injectedMl);
    // 内射的心理冲击
    state.lubrication = clampNum(state.lubrication + 6, 0, 100);
  }

  /* ============ 6. 撑满溢出检测 ============ */
  const newPct = clampNum((state.pool / cap) * 100, 0, 200);
  let overflowed = false;
  if (newPct >= 100) {
    overflowed = true;
    // 满了会撑，但不是立刻惩罚，只是提示
    state.fullness = clampNum(state.fullness + 8, 0, 100);
  }

  /* ============ 7. 状态落账 ============ */
  state.climaxCount = (state.climaxCount || 0) + climaxes;
  state.lastClimaxAt = now;

  /* v1.11.0 修：doFuck 也要累计今日高潮数，否则每日上限失效 */
  {
    const dayKey = localDayKey(now);
    if (state.lastEventDay !== dayKey) {
      state.lastEventDay = dayKey;
      state.eventsToday = 0;
    }
    state.eventsToday = (state.eventsToday || 0) + climaxes;
  }
  state.spasmCount = (state.spasmCount || 0) + climaxes;
  state.loveIntimacy = clampNum((state.loveIntimacy || 0) + duration * 0.5, 0, 1000);
  state.lastPose = pose.key;
  state.lastIntensity = intensity;
  state.lastDepth = depth;

  // 不应期（受 tier 影响）
  const refractoryFactor = (tierByLust(state.lustPool || 0).effects || {}).refractoryFactor || 1;
  state.refractoryUntil = now + Math.max(0, st.refractoryMinutes) * MINUTE * refractoryFactor * (overLimit ? 2 : 1);

  // 超限惩罚(v2.0 统一走阶梯函数,和 doClimax 同一套口径,不再这里单写一份)
  if (overLimit) applyOverLimitPenalty(state, now);

  /* ============ 8. 生成事件文案 ============ */
  const info = { ml: injectedMl, climaxes, minutes: duration };
  const rawPool = pose.lines && pose.lines.length ? pose.lines : ['和优菈做了爱'];
  // v2.0：60 姿势 × 4 条文案，先剔掉和上一条事件重复的那句，保证每次都有新鲜感
  const lastText = (state.events[0] && state.events[0].text) || '';
  const fresh = rawPool.filter((t) => fillTemplate(t, pose, info) !== lastText);
  const linePool = fresh.length ? fresh : rawPool;
  const template = linePool[Math.floor(Math.random() * linePool.length)];
  let text = fillTemplate(template, pose, info);

  // 追加细节描写
  const extras = [];
  if (foreplay) extras.push('前戏做足了');
  if (clitoris) extras.push('阴蒂被照顾得彻底');
  if (dirtyTalk) extras.push('耳边的话让她更软');
  if (restrain) extras.push('被按住动不了反而更兴奋');
  if (edgeOnlyOrEdged(edging, edgedOut)) extras.push('在临界点被反复停下，最后几乎是崩开的');
  if (rhythm === 'fast') extras.push('节奏快得她跟不上');
  if (rhythm === 'slow') extras.push('慢慢地磨，磨得她发慌');
  if (depth >= 4) extras.push('顶得太深，她缩着躲');
  if (overflowed) extras.push('腔体被灌满了，往外渗');
  if (extras.length) text += ' ' + extras.join('，') + '。';

  pushEvent(state, now, {
    kind: 'climax',
    at: now,
    poseKey: pose.key,
    poseLabel: pose.label,
    poseEn: pose.en || '',
    poseTip: pose.tip || '',
    poseIntensity: intensity,
    ml: injectedMl,
    climaxes,
    minutes: duration,
    text,
    meta: {
      intensity, depth, rhythm, creampie, duration, foreplay,
      clitoris, dirtyTalk, restrain, edging, overflowed, edgedOut,
    },
  });

  return {
    ok: true,
    pose: pose.key,
    poseLabel: pose.label,
    climaxes,
    ml: injectedMl,
    pool: round1(state.pool),
    poolPercent: round1(newPct),
    overflowed,
    exhaustion: round1(state.exhaustion),
    refractoryMinutes: Math.ceil((state.refractoryUntil - now) / MINUTE),
    overLimit,
  };
}

/**
 * v2.3 洗澡「浸泡过程」—— 把 15~45 分钟的洗澡拆成 3~4 段直播。
 *
 * 为什么：原来选好水温/时长/力度，点一下「洗澡」，0.02 秒出结果。
 * 但洗澡本质是一段沉浸过程 —— 水慢慢变热、皮肤一点点放松、她开始犯困。
 * 现在拆成段：每段推送水温变化 + 她的反应，中途可以加冷水/加热水/搓背。
 *
 * 与做爱过程模式同一套设计：
 *   start → step（可多次）→ finish
 *   过程里不写 state，只累积到 session；finish 时才真调 doBathe。
 */
const BATH_STEP_MIN = 3;
const BATH_STEP_MAX = 4;

/** 按洗澡时长决定分几段。 */
function bathSegmentCount(length) {
  return length === 'long' ? BATH_STEP_MAX : length === 'quick' ? BATH_STEP_MIN : 3;
}

/** 建一次洗澡会话。 */
export function startBathSession(state, now = Date.now(), options = {}) {
  const temp = ['cold', 'warm', 'hot'].includes(options.temp) ? options.temp : 'warm';
  const length = ['quick', 'normal', 'long'].includes(options.length) ? options.length : 'normal';
  const scrub = ['light', 'normal', 'hard'].includes(options.scrub) ? options.scrub : 'normal';
  const segCount = bathSegmentCount(length);

  return {
    ok: true,
    session: {
      v: 1,
      id: `bt-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      startedAt: now,
      temp,
      length,
      scrub,
      // 中途可以调水温（加冷水/加热水），记录调了几次
      tempAdjust: [],
      segCount,
      segIndex: 0,
      lines: [],
      finished: false,
    },
  };
}

/** 洗澡过程中的水温档文案。 */
const BATH_SEG_LINES = {
  cold: [
    ['水一放出来就是凉的，她打了个激灵，肩膀缩起来。', '冷得她牙关都在轻轻打颤。', '她深吸一口气，慢慢把身子沉下去。'],
    ['皮肤被冷水激得收紧，泛起细小的颗粒。', '她抱着膝盖，水声哗哗的。', '脑子倒是清醒了，就是有点发抖。'],
    ['渐渐适应了，凉意反而让人清醒。', '她靠着浴缸壁，眼睛半闭。', '冷过之后，身体有种奇怪的轻快。'],
    ['她站起来的时候还带点颤，但整个人是清爽的。', '水珠顺着背滑下去。', '擦干的时候皮肤泛着淡淡的粉。'],
  ],
  warm: [
    ['温水漫过腰的时候，她轻轻叹了口气。', '水汽慢慢升起来，镜子上起了雾。', '她把手浸进去试了试，然后坐下去。'],
    ['肩膀一点点松开了，头往后靠在浴缸边上。', '「…舒服。」她小声说了一句。', '水温刚好，整个人都软下来。'],
    ['她泡得有点犯困，眼睛闭上了。', '水声很轻，只有偶尔的晃动。', '脸颊被热气蒸得红红的。'],
    ['她慢慢站起来，身上还挂着水。', '走出来的时候脚步很轻。', '擦干之后，皮肤摸起来滑烫的。'],
  ],
  hot: [
    ['热水一碰到皮肤，她倒抽一口气，然后整个人沉了下去。', '热气蒸得她脸颊马上就红了。', '「好烫…」她呼出来的气都是热的。'],
    ['全身都泡进热水里，僵着的腰终于松开了。', '她闭着眼，呼吸变得又深又慢。', '骨头都像化在水里了。'],
    ['泡久了有点晕，她扶着浴缸边缓了一会儿。', '整个人软得像没骨头，只有胸口在起伏。', '额头渗出汗，分不清是水还是汗。'],
    ['她撑着边慢慢起身，腿有点软。', '走出来的时候脚步发飘。', '擦干之后整个人都是烫的、软的、困的。'],
  ],
};

/** 一步：推进一段。不写 state。 */
export function stepBathSession(state, session, now = Date.now()) {
  if (!session || session.finished) {
    return { ok: false, error: 'no-session', message: '这次洗澡已经结束了' };
  }
  if (session.segIndex >= session.segCount) {
    return { ok: false, error: 'already-done', message: '已经洗完了' };
  }
  const segIdx = session.segIndex;
  // v2.5.1：洗澡也走组合生成（7,200 种），固定池兜底
  let text;
  try {
    const composed = composeBath(session.temp);
    if (composed && composed.length > 4) text = composed;
  } catch (_) { /* 走兜底 */ }
  if (!text) {
    const table = BATH_SEG_LINES[session.temp] || BATH_SEG_LINES.warm;
    const extraTable = BATH_EXTRA[session.temp] || [];
    const baseRow = table[Math.min(segIdx, table.length - 1)];
    const extraRow = extraTable.length
      ? (extraTable[Math.min(segIdx, extraTable.length - 1)] || extraTable[extraTable.length - 1])
      : [];
    const pool = [...(baseRow || []), ...(extraRow || [])];
    text = pool.length ? pool[Math.floor(Math.random() * pool.length)] : '水声哗哗的。';
  }

  session.lines.push({ seg: segIdx, text, at: now });
  session.segIndex = segIdx + 1;
  const done = session.segIndex >= session.segCount;

  // 实时快照（预估洗完会怎样）
  const tempDef = {
    cold: { exhaustDelta: +8, lubDelta: -30, repPenalty: +6 },
    warm: { exhaustDelta: -8, lubDelta: -20, repPenalty: 0 },
    hot: { exhaustDelta: -18, lubDelta: -10, repPenalty: -4 },
  }[session.temp];
  const lenMult = { quick: 0.6, normal: 1.0, long: 1.6 }[session.length];
  const progress = session.segIndex / session.segCount;

  return {
    ok: true,
    seg: segIdx,
    segTotal: session.segCount,
    progress: round2(progress),
    done,
    line: { text, tone: session.temp },
    live: {
      poolAfter: 0,
      exhaustAfter: round1(clampNum((state.exhaustion || 0) + tempDef.exhaustDelta * lenMult * progress, 0, 100)),
      lubAfter: round1(clampNum((state.lubrication || 0) + tempDef.lubDelta * lenMult * progress, 0, 100)),
    },
  };
}

/** 中途调水温：只记一笔，finish 时按最终水温结算。 */
export function adjustBathTemp(session, newTemp) {
  if (!session || session.finished) return { ok: false, error: 'no-session' };
  if (!['cold', 'warm', 'hot'].includes(newTemp)) return { ok: false, error: 'bad-temp' };
  if (newTemp === session.temp) return { ok: true, temp: session.temp, changed: false };
  session.tempAdjust.push({ from: session.temp, to: newTemp, at: Date.now() });
  session.temp = newTemp;
  return { ok: true, temp: newTemp, changed: true };
}

/** 结算：这里才真调 doBathe。 */
export function finishBathSession(state, session, now = Date.now()) {
  if (!session || session.finished) {
    return { ok: false, error: 'no-session', message: '这次洗澡已经结束了' };
  }
  session.finished = true;
  const result = doBathe(state, now, {
    temp: session.temp,
    length: session.length,
    scrub: session.scrub,
  });
  return {
    ok: true,
    bathe: result && typeof result === 'object' ? { ...result } : result,
    session: {
      id: session.id,
      segDone: session.segIndex,
      segTotal: session.segCount,
      temp: session.temp,
      tempAdjustCount: session.tempAdjust.length,
      lines: session.lines,
      startedAt: session.startedAt,
      endedAt: now,
    },
  };
}

/**
 * v2.3 喂养「一口一口」—— 把一次 5ml 拆成 5 口，每口 0.6 秒。
 *
 * 原来点一次「喂 5ml」直接 +5。现在一口一口来，你能看到饱食度一点点涨、
 * 她的状态从「有点饿」变成「舒服」再变成「撑得慌」，中途可以停。
 */
const FEED_BITE_ML = 1;   // 每口 1ml

export function startFeedSession(state, now = Date.now(), options = {}) {
  const total = clampNum(Number(options.ml) || 5, 1, 20);
  const bites = Math.max(1, Math.round(total / FEED_BITE_ML));
  return {
    ok: true,
    session: {
      v: 1,
      id: `fd-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      startedAt: now,
      totalMl: total,
      bites,
      biteDone: 0,
      fedMl: 0,
      lines: [],
      finished: false,
    },
  };
}

const FEED_BITE_LINES = [
  ['她含住了，慢慢咽下去。', '她抬眼看你，喉咙动了一下。', '一口，她舔了下嘴唇。'],
  ['她配合得很好，没有洒出来。', '她抓着你的手臂，把你拉近了些。', '「还要…」她小声说。'],
  ['她已经有点撑了，但还是咽下去了。', '她皱了下眉，又松开。', '肚子鼓起来一点。'],
  ['她吃得很慢，每口都要歇一下。', '「有点多了…」但她没停下。', '她的呼吸变沉了。'],
  ['她摇头了，但嘴还张着。', '最后一口，她咽得很费劲。', '她把手放在肚子上。'],
];

export function stepFeedSession(state, session, now = Date.now()) {
  if (!session || session.finished) {
    return { ok: false, error: 'no-session', message: '这次喂食已经结束了' };
  }
  if (session.biteDone >= session.bites) {
    return { ok: false, error: 'already-done', message: '已经喂完了' };
  }
  const idx = session.biteDone;
  session.biteDone += 1;
  session.fedMl += FEED_BITE_ML;

  // v2.5.1：喂养也走组合生成（2,880 种），固定池兜底
  let text;
  try {
    const composed = composeFeed();
    if (composed && composed.length > 4) text = composed;
  } catch (_) { /* 走兜底 */ }
  if (!text) {
    const baseRow = FEED_BITE_LINES[Math.min(idx, FEED_BITE_LINES.length - 1)];
    const pool = [...(baseRow || []), ...FEED_EXTRA];
    text = pool[Math.floor(Math.random() * pool.length)];
  }
  session.lines.push({ bite: idx, ml: FEED_BITE_ML, text, at: now });
  const done = session.biteDone >= session.bites;

  // 按比例预估（真值以 finish 的 feedRelease 为准）
  const cap = Math.max(1, state.settings.capacityMl);
  const targetFullness = clampNum((Number(state.fullness) || 0) + session.fedMl * 1.5, 0, 100);

  return {
    ok: true,
    bite: idx,
    bites: session.bites,
    progress: round2(session.biteDone / session.bites),
    done,
    fedMl: session.fedMl,
    line: { text },
    live: {
      fullnessAfter: round1(targetFullness),
      hungerAfter: round1(clampNum((Number(state.hunger) || 0) - session.fedMl * 1.2, 0, 100)),
      poolAfter: round1(clampNum((Number(state.pool) || 0) + session.fedMl, 0, cap)),
    },
  };
}

/** 结算喂养：一次性把 fedMl 交给 feedRelease。 */
export function finishFeedSession(state, session, now = Date.now()) {
  if (!session || session.finished) {
    return { ok: false, error: 'no-session', message: '这次喂食已经结束了' };
  }
  session.finished = true;
  if (session.fedMl <= 0) {
    return { ok: true, feed: { ok: false, message: '一口都没喂' }, session: { id: session.id, fedMl: 0 } };
  }
  const result = feedRelease(state, now, { ml: session.fedMl });
  return {
    ok: true,
    feed: result,
    session: {
      id: session.id,
      fedMl: session.fedMl,
      biteDone: session.biteDone,
      bites: session.bites,
      lines: session.lines,
      startedAt: session.startedAt,
      endedAt: now,
    },
  };
}

function edgeOnlyOrEdged(edging, edgedOut) {
  return edging && edgedOut;
}

/* ========================================================================
 * v2.2 做爱「过程模式」—— 把 60 分钟压缩成 3~5 分钟的过程直播
 *
 * 为什么需要：
 *   doFuck 是同步函数，60 分钟的过程在 0.02 秒里算完，中间死寂一片。
 *   你能选 11 个参数，但按下「开始」之后什么感觉都没有，直接给你一张结算单。
 *
 * 设计：
 *   start()   → 建会话，返回 sessionId + 总段数 + 每段时长（压缩后）
 *   step()    → 推进一段，返回这一段发生了什么（她的状态 + 文案 + 数值快照）
 *   finish()  → 收尾，按完成度打折结算，真正写状态
 *   abort()   → 中途叫停，同样按进度结算（但不进入不应期）
 *
 * 关键取舍：**过程里不写 state**，只累积到 session；只有 finish/abort 时才结算。
 * 这样你刷新页面 / 关掉插件也不会把状态搞成半截。
 *
 * 时间压缩：duration 分钟 → 段数 segCount（3~5 段）→ 每段真实等待 ~1.2 秒。
 * 也就是「60 分钟」在界面上是 5 段 × 1.2 秒 ≈ 6 秒，但有完整的节奏感。
 * ===================================================================== */

const FUCK_SEG_MIN = 3;      // 最少几段
const FUCK_SEG_MAX = 5;      // 最多几段
const FUCK_SEG_MS = 1200;    // 每段真实等待（仅前端用，后端不 sleep）

/** 按总时长决定分几段。越长分得越细。 */
function fuckSegmentCount(durationMin) {
  if (durationMin <= 10) return FUCK_SEG_MIN;
  if (durationMin <= 30) return 4;
  return FUCK_SEG_MAX;
}

/**
 * 建立一次过程会话。前置检查与 doFuck 一致，但不落任何状态。
 * 返回 { ok, session } 或 { ok:false, error, message }
 */
export function startFuckSession(state, now = Date.now(), options = {}) {
  const st = state.settings;

  // —— 前置检查（与 doFuck 同一套，提前挡掉无效操作）——
  if (state.refractoryUntil > now) {
    return {
      ok: false, error: 'refractory',
      waitMinutes: Math.ceil((state.refractoryUntil - now) / MINUTE),
      message: `还在不应期，要等 ${Math.ceil((state.refractoryUntil - now) / MINUTE)} 分钟`,
    };
  }
  if (state.exhaustion >= 95) {
    return { ok: false, error: 'exhausted', message: '她太累了，先洗个澡或者让她休息' };
  }

  const pose = POSE_LIBRARY.find((p) => p.key === options.pose) || pickPose(state);
  const intensity = clampNum(Math.round(options.intensity || 3), 1, 5);
  const depth = clampNum(Math.round(options.depth || 3), 1, 5);
  const rhythm = ['slow', 'normal', 'fast', 'varied'].includes(options.rhythm) ? options.rhythm : 'normal';
  const duration = clampNum(Math.round(options.duration || 15), 3, 60);
  const segCount = fuckSegmentCount(duration);

  // 压力档：决定每一段她的状态强度，也决定文案走向
  const pressure = intensity * 0.28 + (duration / 60) * 0.5 + (depth - 1) * 0.06
    + (options.restrain ? 0.18 : 0) + (options.dirtyTalk ? 0.1 : 0) + (options.edging ? 0.12 : 0);

  const session = {
    v: 1,
    id: `fk-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    startedAt: now,
    poseKey: pose.key,
    poseLabel: pose.label,
    poseEn: pose.en || '',
    intensity, depth, rhythm, duration,
    creampie: options.creampie !== false,
    foreplay: options.foreplay !== false,
    clitoris: options.clitoris !== false,
    dirtyTalk: !!options.dirtyTalk,
    restrain: !!options.restrain,
    edging: !!options.edging,
    segCount,
    segIndex: 0,          // 已完成几段
    pressure: round2(pressure),
    // 过程里累积的瞬时状态（不写进 state，只在 finish 时结算）
    arousalGain: 0,
    exhaustGain: 0,
    poolGain: 0,
    climaxesSoFar: 0,
    lines: [],            // 每段的文案
    paused: false,        // 用户按了「停一下」
    speed: 1,             // 用户按了「加速」后 = 1.6
    finished: false,
    aborted: false,
  };

  return { ok: true, session };
}

/** 一段的过程文案 —— 按段序号 + 压力档挑，保证不会重复。 */
const FUCK_SEG_LINES = {
  // 段序号由 0 开始，按压力档分三组
  low: [
    ['她慢慢放松下来，呼吸开始变长。', '你贴着她的耳边，她轻轻缩了一下脖子。', '润滑上来了，她小声哼了一下。'],
    ['她开始主动迎合，腰轻轻抬起来。', '「…嗯。」她把脸埋进枕头里。', '节奏稳下来了，她的呼吸跟着你的频率走。'],
    ['她的声音变得黏黏的，眼神有点散。', '手在你背上收紧又松开。', '「再来…就这样…」'],
    ['她整个人软下来，声音发颤。', '床单被她攥出了褶子。', '她抬头看你，眼睛里全是水光。'],
    ['她终于松开了，长长地吐出一口气。', '身体一抽一抽的，还没缓过来。', '「…抱一会儿。」'],
  ],
  mid: [
    ['她一开始就抓紧了你的手臂。', '「慢一点…」声音比平时低。', '她的呼吸有点乱，耳根发红。'],
    ['她开始说不出完整的句子了。', '腰不知不觉跟着动起来。', '「还要…」她把腿缠得更紧。'],
    ['她的声音开始发抖，断断续续的。', '「不、不行了…」嘴上这么说，手却抱得更紧。', '腰已经软了，全靠你托着。'],
    ['她叫出了声，自己吓了一跳，赶紧咬住嘴唇。', '「太深了…真的…」', '整个身子在抖。'],
    ['她撑不住了，软成一滩。', '眼睛湿的，说不出话。', '「…给你…都给你…」'],
  ],
  high: [
    ['一开始就太猛，她倒抽一口气。', '「等等——」话没说完就被顶散了。', '指甲掐进你后背。'],
    ['她整个人绷紧，眼睛睁大了。', '「太快了…」她的话被撞碎了。', '呼吸变得又急又浅。'],
    ['她叫出了声，掩不住。', '「不行了不行了…」', '眼泪从眼角滑下去。'],
    ['她已经说不出完整的话，只剩气声。', '身体弓起来，又塌下去。', '手指死死抓着什么。'],
    ['她彻底软了，连抬手的力气都没有。', '喘息慢慢平下来。', '「…不要走。」'],
  ],
};

/** 按压力档 + 段序号挑一句过程文案。 */
/** 按压力档 + 段序号挑一句过程文案。
 *
 * v2.4：合并「原有池 + sexy-copy 扩充池」一起抽（只增加不重写）。
 * v2.5：**优先用组合生成器现拼**，固定池只在生成器不可用时兜底。
 * v2.5.2：18% 概率追加一句「她记得的事」的引用。
 */
function pickSegLine(session, segIdx, state) {
  const p = session.pressure;
  const bucket = p >= 1.35 ? 'high' : p >= 1.0 ? 'mid' : 'low';

  // v2.5 主路径：组合生成（+ 可选的记忆注入 + 文风过滤）
  try {
    const memory = state && Array.isArray(state.memory) ? state.memory : [];
    const style = (state && state.settings && state.settings.copyStyle) || 'direct';
    const composed = composeStyled(bucket, { memory, style });
    if (composed && composed.length > 4) {
      return { text: composed, tone: bucket };
    }
  } catch (_) { /* 生成器失败则走下面的兜底 */ }

  // 兜底：原有池 + 扩充池（只增加不重写）
  const baseTable = FUCK_SEG_LINES[bucket] || FUCK_SEG_LINES.low;
  const extraTable = FUCK_EXTRA[bucket] || [];
  const baseRow = baseTable[Math.min(segIdx, baseTable.length - 1)] || baseTable[baseTable.length - 1];
  const extraRow = extraTable.length
    ? (extraTable[Math.min(segIdx, extraTable.length - 1)] || extraTable[extraTable.length - 1])
    : [];

  const pool = [...(baseRow || []), ...(extraRow || [])];
  if (!pool.length) return { text: '…', tone: bucket };

  const text = pool[Math.floor(Math.random() * pool.length)];
  const withDetail = Math.random() < 0.15
    ? `${text}${BODY_DETAIL[Math.floor(Math.random() * BODY_DETAIL.length)]}`
    : text;

  return { text: withDetail, tone: bucket };
}

/**
 * 推进一段。返回这一段发生了什么。
 * **不写 state**，只更新 session 里的累积量。
 */
export function stepFuckSession(state, session, now = Date.now()) {
  if (!session || session.finished) {
    return { ok: false, error: 'no-session', message: '这次已经结束了' };
  }
  if (session.segIndex >= session.segCount) {
    return { ok: false, error: 'already-done', message: '已经到最后一段了' };
  }

  const segIdx = session.segIndex;
  const segShare = 1 / session.segCount;    // 这一段占总量的比例

  // —— 数值累积（按比例）——
  const exhaustPerSeg = 0.55 * session.intensity * session.duration * segShare;
  session.exhaustGain += exhaustPerSeg;

  const depthFactor = 0.5 + session.depth * 0.15;
  const rhythmFactor = { slow: 0.7, normal: 1.0, fast: 1.5, varied: 1.25 }[session.rhythm] || 1;
  const climaxesTotal = Math.max(1, Math.round(
    1.2 * (session.clitoris ? 1.8 : 1) * (session.foreplay ? 1.35 : 1)
    * (session.dirtyTalk ? 1.25 : 1) * (session.restrain ? 1.3 : 1)
    * (0.6 + session.intensity * 0.18) * rhythmFactor * (session.duration / 15),
  ));
  // 高潮集中在后半段爆发
  const beforeRatio = segIdx / session.segCount;
  const afterRatio = (segIdx + 1) / session.segCount;
  const climaxAtSeg = Math.max(0, Math.round(climaxesTotal * afterRatio)
    - Math.round(climaxesTotal * beforeRatio));
  session.climaxesSoFar += climaxAtSeg;

  if (session.creampie) {
    const injectedTotal = (2 + session.intensity * 0.8) * depthFactor * (session.duration / 15);
    session.poolGain += injectedTotal * segShare;
  }

  session.arousalGain += (15 + session.intensity * 6) * segShare;

  // —— 这一段她说了什么 ——
  const line = pickSegLine(session, segIdx, state);
  session.lines.push({ seg: segIdx, text: line.text, tone: line.tone, at: now });
  session.segIndex = segIdx + 1;

  const done = session.segIndex >= session.segCount;

  return {
    ok: true,
    seg: segIdx,
    segTotal: session.segCount,
    progress: round2(session.segIndex / session.segCount),
    done,
    line,
    // 实时快照（前端显示用，都是「如果现在结束会怎样」的预估）
    live: {
      climaxesSoFar: session.climaxesSoFar,
      exhaustAfter: round1(clampNum((state.exhaustion || 0) + session.exhaustGain, 0, 100)),
      poolGain: round1(session.poolGain),
      arousalAfter: round1(clampNum((state.arousal || 0) + session.arousalGain, 0, 140)),
    },
  };
}

/**
 * 收尾结算。**这里才真正调 doFuck 写状态。**
 *
 * @param {number} completion 0~1，完成度（中途叫停时 <1）
 * 完成度直接折算成所有效果：40% 完成 = 只拿到 40% 的高潮与射入。
 */
export function finishFuckSession(state, session, now = Date.now(), completion = 1) {
  if (!session || session.finished) {
    return { ok: false, error: 'no-session', message: '这次已经结束了' };
  }
  session.finished = true;
  const c = clampNum(Number(completion) || 0, 0, 1);
  session.aborted = c < 0.999;

  // 完成度折算：时长按比例缩，其他开关照原样
  const effectiveDuration = Math.max(3, Math.round(session.duration * c));
  const result = doFuck(state, now, {
    pose: session.poseKey,
    intensity: session.intensity,
    depth: session.depth,
    rhythm: session.rhythm,
    duration: effectiveDuration,
    creampie: session.creampie,
    foreplay: session.foreplay,
    clitoris: session.clitoris,
    dirtyTalk: session.dirtyTalk,
    restrain: session.restrain,
    edging: session.edging,
  });

  return {
    ...result,
    session: {
      id: session.id,
      segDone: session.segIndex,
      segTotal: session.segCount,
      completion: round2(c),
      aborted: session.aborted,
      lines: session.lines,
      startedAt: session.startedAt,
      endedAt: now,
    },
  };
}

/** 中途叫停 —— 实际就等价于「按当前进度 finish」。 */
export function abortFuckSession(state, session, now = Date.now()) {
  if (!session || session.finished) {
    return { ok: false, error: 'no-session', message: '这次已经结束了' };
  }
  const completion = session.segCount > 0
    ? clampNum(session.segIndex / session.segCount, 0, 1)
    : 0;
  if (completion <= 0) {
    // 一段都没走，等于什么都没发生
    session.finished = true;
    session.aborted = true;
    return {
      ok: true, aborted: true, completion: 0,
      message: '还没开始就停下了。她看着你，有点疑惑。',
      session: { id: session.id, segDone: 0, segTotal: session.segCount, completion: 0, aborted: true, lines: [] },
    };
  }
  return finishFuckSession(state, session, now, completion);
}


export function feedRelease(state, now = Date.now(), options = {}) {
  const st = state.settings;
  /* v1.10.6 联动：洗澡后的敏感窗口，喂食效果加成 */
  const sensActive = (state.postBatheSensitiveUntil || 0) > now;
  const sensBonus = sensActive ? Math.max(1, state.postBatheSensitiveBonus || 1) : 1;
  const capacity = Math.max(1, st.capacityMl);
  // 喂的量:优先用 ml 参数,否则从 episode.tokens 算
  let ml;
  if (Number.isFinite(options.ml) && options.ml > 0) {
    ml = options.ml;
  } else {
    const pending = st.tokensPerMl > 0 ? state.episode.tokens / st.tokensPerMl : 0;
    ml = pending > 0 ? pending : 5; // 默认 5ml
  }
  ml = Math.round(Math.max(0.5, ml) * 10) / 10;
  const injected = Math.min(capacity, ml);

  // 进池子
  const before = state.pool;
  state.pool = Math.min(capacity, state.pool + injected);
  const overflow = injected - Math.max(0, capacity - before);
  if (overflow > 0) {
    // 溢出:浪费的部分算张力(憋)
    if (st.overflowTensionEnabled) state.tension = clampNum(state.tension + overflow * 8, 0, 100);
    // 撑到溢出:饱食暴涨,触发撑坏惩罚
    state.fullness = clampNum(state.fullness + (25) * sensBonus, 0, 100);
    state.overflowPenaltyUntil = Math.max(state.overflowPenaltyUntil, now + 6 * HOUR);
    state.exhaustion = clampNum(state.exhaustion + 12, 0, 100);
    state.repShame = clampNum(state.repShame + 20, 0, st.repTypeCap);
    state.libido = clampNum(state.libido - 10, 0, 100);
    state.lubrication = clampNum(state.lubrication + 15, 0, 100);
    pushEvent(state, now, {
      kind: 'overflow',
      ml: round1(ml),
      climaxes: 0,
      text: `喂了 ${ml}ml,但她池子满了又不肯接——都流出来了。6 小时内别再喂了,她撑坏了。`,
    });
  } else {
    // 正常喂:饱食度涨,饥饿度消,润滑涨一点
    state.fullness = clampNum(state.fullness + 10 + ml * 1.5, 0, 100);
    state.hunger = clampNum(state.hunger - 8 - ml * 2, 0, 100);
    state.lubrication = clampNum(state.lubrication + Math.round(5 + ml * 2), 0, 100);
    state.feedCount = (state.feedCount || 0) + 1;
    const dayKey = localDayKey(now);
    if (state.feedDay !== dayKey) { state.feedDay = dayKey; state.feedToday = 0; }
    state.feedToday = (state.feedToday || 0) + 1;
    state.lastReleaseAt = now;
    state.lifetimeMl += injected;
    pushEvent(state, now, {
      kind: 'feed',
      ml: round1(ml),
      climaxes: 0,
      text: feedText(state.fullness, state.hunger, ml),
    });
  }
  return { ok: true, ml: round1(ml), fullness: round1(state.fullness), hunger: round1(state.hunger) };
}

function feedText(full, hung, ml) {
  const parts = [];
  if (full >= 85) parts.push('撑得慌');
  else if (full >= 65) parts.push('小肚子鼓了一点');
  else if (full >= 40) parts.push('抿嘴咽了咽');
  else parts.push('眼睛亮了');

  if (hung <= 10) parts.push('脸上泛着红晕');
  else if (hung <= 30) parts.push('满足地呼了口气');

  return parts.join('。') + `。一共喂了 ${ml}ml,她抱着你,不想让你再动了。`;
}

/** 开始「忍住」计时。 */
export function startRealHold(state, now = Date.now()) {
  if (state.realHoldStartAt > 0) {
    return { ok: false, error: 'already-holding', holdingMs: now - state.realHoldStartAt };
  }
  state.realHoldStartAt = now;
  return { ok: true, startedAt: now };
}

/**
 * 结束「忍住」计时。
 * 够时长才算一次有效忍耐,并转换成张力与压抑(忍下来的东西不会白忍)。
 */
export function stopRealHold(state, now = Date.now()) {
  if (!(state.realHoldStartAt > 0)) {
    return { ok: false, error: 'not-holding' };
  }
  const st = state.settings;
  const heldMs = Math.max(0, now - state.realHoldStartAt);
  const heldMin = heldMs / MINUTE;
  state.realHoldStartAt = 0;

  const qualified = heldMin >= Math.max(0, st.holdMinMinutes);
  if (!qualified) {
    return {
      ok: true, qualified: false, heldMinutes: round1(heldMin),
      message: `只忍了 ${round1(heldMin)} 分钟,还不到 ${st.holdMinMinutes} 分钟,这次不算数。`,
    };
  }

  // 忍住了:张力与压抑都往上走——忍下来的欲望不会消失,只会积着
  const gain = clampNum(heldMin * 0.8, 0, 40);
  state.tension = clampNum(state.tension + gain, 0, 100);
  state.repTime = clampNum(state.repTime + gain * 0.6, 0, st.repTimeCap);
  state.repMind = clampNum(state.repMind + gain * 0.4, 0, st.repTypeCap);
  state.repression = round1(repressionBreakdown(state).total);
  state.realHoldCount = (state.realHoldCount || 0) + 1;
  state.realHoldBestMs = Math.max(state.realHoldBestMs || 0, heldMs);

  pushEvent(state, now, {
    kind: 'valve', poseLabel: '忍住', ml: 0, climaxes: 0,
    text: `忍住 ${round1(heldMin)} 分钟。张力 +${round1(gain)},压抑 +${round1(gain * 0.6)}。`
      + `忍下来的东西不会消失,只会积着。`,
  });

  const isRecord = heldMs >= (state.realHoldBestMs || 0);
  return {
    ok: true, qualified: true, heldMinutes: round1(heldMin),
    gain: round1(gain), tension: round1(state.tension),
    repression: round1(state.repression),
    isRecord, bestMinutes: round1((state.realHoldBestMs || 0) / MINUTE),
    message: isRecord
      ? `忍了 ${round1(heldMin)} 分钟,新纪录。她贴在耳边:「好乖……忍得这么辛苦。」`
      : `忍了 ${round1(heldMin)} 分钟。她轻轻抱了一下:「再撑撑,好不好?」`,
  };
}

/** 禁欲重置:清空耐受(身体重新变得敏感),并顺带清一点张力。 */
export function abstinenceReset(state, now = Date.now(), options = {}) {
  const st = state.settings;
  const before = state.tolerance || 0;
  state.tolerance = 0;
  state.resetCount = (state.resetCount || 0) + 1;
  // 顺带把压着的张力卸一部分(身体重新活过来)
  const release = Number.isFinite(options.release) ? options.release : 15;
  state.tension = clampNum(state.tension - release, 0, 100);
  state.arousal = clampNum(state.arousal + 8, 0, arousalCapOf(state, now));
  state.repTime = Math.max(0, state.repTime - 10);
  state.repression = round1(repressionBreakdown(state).total);
  state.refractoryUntil = 0;
  pushEvent(state, now, {
    kind: 'valve',
    poseLabel: '禁欲重置',
    ml: 0,
    climaxes: 0,
    text: `禁欲重置:耐受从 ${round1(before)} 清零,身体重新变得敏感,压抑卸掉一部分,余下张力 ${Math.round(state.tension)}。`,
  });
  return {
    ok: true,
    toleranceBefore: round1(before),
    tolerance: 0,
    tension: round1(state.tension),
    arousal: round1(state.arousal),
    repression: round1(state.repression),
  };
}

/** 蓄压开关:开 = 锁死自动高潮只攒张力;关 = 恢复自动高潮。 */
export function valveLock(state, now = Date.now(), locked) {
  const st = state.settings;
  const on = locked === undefined ? !st.valveLockEnabled : Boolean(locked);
  st.valveLockEnabled = on;
  state.valveLockPeakTension = on ? Math.max(state.valveLockPeakTension || 0, state.tension || 0) : 0;
  pushEvent(state, now, {
    kind: 'valve',
    poseLabel: on ? '蓄压' : '解锁',
    ml: 0,
    climaxes: 0,
    text: on
      ? `蓄压阀锁上了,身体只涨不落,张力会以 ${st.valveLockTensionBoost} 倍速度堆积,想放的时候走泄压或溃堤。`
      : '蓄压阀解锁,自动高潮恢复,欲望可以自己走到尽头了。',
  });
  return { ok: true, locked: on, tension: round1(state.tension || 0) };
}

/** 泄压文案:按张力档位写,压抑落在动作的中断上,而不是形容词。 */
function ventText(tensionBefore, repFreed, intensity) {
  const tension = Math.max(0, Number(tensionBefore) || 0);
  const level = tension >= 80 ? 'deep' : tension >= 55 ? 'mid' : tension >= 25 ? 'light' : 'tiny';
  const parts = {
    deep: [
      '她整个人绷在原地,呼吸卡在喉咙里,肩膀抖了两下才把声音放出来——积压的东西一层层往外卸,最后瘫在主人手心里喘。',
      '憋到极限的劲被一口气放掉,她话说到一半停住,后面的字全咽回去了,只剩手指攥着主人的袖口不放。',
    ],
    mid: [
      '她把积着的劲一点一点交出来,腰先塌下去,再是膝盖,最后连站着的力气都要靠主人扶着。',
      '压住的东西松开一道口子,她闭着眼喘,声音断断续续,像终于能好好呼吸了。',
    ],
    light: [
      '她轻轻哼了一声,把肩膀上那点紧绷卸掉,身体往主人这边靠了靠。',
      '只是小小地泄了一口,她反而更黏人了,手指勾着不肯放。',
    ],
    tiny: [
      '身体里没什么可泄的,她只是把气吐出来,像伸了个懒腰一样贴过来。',
      '她眨了眨眼,似乎没找到该泄掉的东西,于是更靠近了一点。',
    ],
  };
  const base = parts[level][Math.floor(Math.random() * parts[level].length)];
  const extra = intensity > 1.2 ? '(泄得很猛,整个人都软了)' : '';
  const num = `卸掉约 ${Math.round(tensionBefore)} 点积压`;
  return `${base}${extra}(${num})`;
}

/* ========================================================================
 * 派生视图
 * ===================================================================== */

export function uterusStateOf(percent) {
  if (percent <= 0.5) return { key: 'clean', label: '干净', tone: 'clean' };
  if (percent <= 25) return { key: 'trace', label: '少量内射', tone: 'trace' };
  if (percent <= 50) return { key: 'half', label: '半满', tone: 'half' };
  if (percent <= 85) return { key: 'full', label: '射满精液', tone: 'full' };
  return { key: 'burst', label: '被射爆', tone: 'burst' };
}

export function arousalStageOf(arousal) {
  const value = Math.max(0, Math.min(100, arousal));
  const stage = AROUSAL_STAGES.find((item) => value < item.max) || AROUSAL_STAGES[AROUSAL_STAGES.length - 1];
  return { key: stage.key, label: stage.label, index: AROUSAL_STAGES.indexOf(stage) + 1, total: AROUSAL_STAGES.length };
}

export function repressionStageOf(repression) {
  const value = Math.max(0, repression);
  const stage = REPRESSION_STAGES.find((item) => value < item.max) || REPRESSION_STAGES[REPRESSION_STAGES.length - 1];
  return { key: stage.key, label: stage.label };
}

/** 按情欲与性压抑推导语音模型的情感参数。 */
export function voiceOf(arousal, repression) {
  const a = clampNum(arousal / 100, 0, 1);
  const r = clampNum(repression / 100, 0, 1.2);
  let base;
  if (a >= 0.9) base = VOICE_EMOTIONS.climaxEdge;
  else if (a >= 0.7) base = VOICE_EMOTIONS.eager;
  else if (r >= 0.7) base = VOICE_EMOTIONS.needy;
  else if (a >= 0.4) base = VOICE_EMOTIONS.tender;
  else if (r >= 0.4) base = VOICE_EMOTIONS.overwhelmed;
  else base = VOICE_EMOTIONS.calm;

  return {
    emotion: base.key,
    emotionLabel: base.label,
    style: base.style,
    params: {
      pitch: round2(clampNum(base.pitch + (a - 0.5) * 0.12 - (r - 0.5) * 0.05, 0.8, 1.28)),
      speed: round2(clampNum(base.speed + (a - 0.5) * 0.1, 0.8, 1.32)),
      volume: round2(clampNum(base.volume + (a - 0.5) * 0.08, 0.7, 1.16)),
      intensity: round2(clampNum(a * 0.7 + r * 0.3, 0, 1)),
      arousal: round2(a),
      repression: round2(r),
    },
  };
}

/** 取最近采样点(给前端趋势图),最多 max 个,字段已清洗。 */
export function historySeries(state, max = 120) {
  const points = Array.isArray(state.history) ? state.history : [];
  return points.slice(-Math.max(1, max)).map((point) => ({
    t: Math.max(0, Number(point.t) || 0),
    pool: round1(Number(point.pool) || 0),
    arousal: round1(Number(point.arousal) || 0),
    repression: round1(Number(point.repression) || 0),
    climax: Math.max(0, Math.floor(Number(point.climax) || 0)),
    tension: round1(Number(point.tension) || 0),
    libido: round1(Number(point.libido) || 0),
  }));
}

/** 点亮尚未达成的里程碑;返回全部里程碑状态(含 lit 标记)。 */
export function evaluateMilestones(state, derived) {
  const known = new Set(Array.isArray(state.milestones) ? state.milestones : []);
  for (const def of MILESTONE_DEFS) {
    if (known.has(def.key)) continue;
    let ok = false;
    try { ok = !!def.test(state, derived); } catch { ok = false; }
    if (ok) known.add(def.key);
  }
  state.milestones = [...known];
  return MILESTONE_DEFS.map((def) => ({
    key: def.key,
    label: def.label,
    desc: def.desc,
    lit: known.has(def.key),
  }));
}

/** 取亲密值（缺省 0）。抽出来是因为 poseList 和 poseStage 必须用同一个来源。 */
function poseAffectionOf(state) {
  return state.mood && Number.isFinite(state.mood.affection) ? state.mood.affection : 0;
}

/**
 * 姿势列表的缓存键。
 * ⚠️ 必须是「阶段 key + 亲密档」两段，不能只有 stage：
 * 同一阶段内亲密值仍在涨，档位跨过阈值时开放列表会变。
 * 前端拿这个值和本地缓存比，没变就不重拉 /poses。
 */
export function poseStageKeyOf(state) {
  const affection = poseAffectionOf(state);
  const stage = stageOf(affection, state.climaxCount);
  const band = Math.floor(affection / 5);   // 5 点一档
  return `${stage.key}:${band}`;
}

/**
 * 生成给前端的视图。
 *
 * v3.0 性能：原来的 view 每次 95~140 KB，其中 events(200 条×带 poseTip) 占 65%。
 * 现在接受 options：
 *   eventsLimit  —— 只回最近 N 条（默认 200，轮询时传 30）
 *   withPoseTip  —— 事件里是否带 poseTip 长文案（默认 true，轮询时传 false，
 *                   前端按 poseKey 从姿势库查，文案本来就和 pose.tip 一模一样）
 *   withPoseList —— 是否带完整姿势列表（默认 true，轮询时传 false，
 *                   前端改为按 poseStage 变化时单独拉 /poses）
 *
 * 为什么不全砍掉：viewOf 还被 chatSystemPrompt、各种动作回包复用，
 * 那些场景需要完整数据；只有 2.5 秒一次的空转轮询才需要精简。
 */
export function viewOf(state, now = Date.now(), options = {}) {
  const eventsLimit = Number.isFinite(options.eventsLimit) ? options.eventsLimit : 200;
  const withPoseTip = options.withPoseTip !== false;
  const withPoseList = options.withPoseList !== false;

  tick(state, now);
  const st = state.settings;
  const lustTierInfo = tierByLust(state.lustPool || 0);
  const lvl = Math.max(0, (lustTierInfo.level || 1) - 1);
  const fx = lustTierInfo.effects || {};
  // 反哺：淫欲池 tier 决定容量加成
  const capacity = Math.max(1, st.capacityMl + (fx.capacityBoostMl || 0));
  const percent = clampNum((state.pool / capacity) * 100, 0, 100);
  const arousal = clampNum(state.arousal, 0, 100);
  const ep = state.episode;
  const loveSustainMs = state.loveSustainSince > 0 && state.arousal >= 80
    ? Math.max(0, now - state.loveSustainSince)
    : 0;
  // 真实感派生量:肿胀度(储量+情欲+压抑综合)、体感温度(情欲驱动)、高潮余韵(高潮后衰减)
  const swelling = round1(clampNum(percent * 0.45 + arousal * 0.45 + state.repression * 0.1, 0, 100));
  const temperature = round1(clampNum(arousal * 0.9 + percent * 0.15, 0, 100));
  const afterglow = state.lastClimaxAt > 0
    ? round1(clampNum(100 - Math.max(0, (now - state.lastClimaxAt - st.climaxPauseMinutes * MINUTE) / MINUTE) * 25, 0, 100))
    : 0;
  // 紧致度:由肿胀度与储量综合,越充盈越紧致
  const tightness = round1(clampNum(swelling * 0.6 + percent * 0.4, 0, 100));
  // 心跳与呼吸:情欲越高越快,高潮余韵与透支会影响;静息 62 bpm / 14 次每分
  const heartbeat = round1(clampNum(62 + arousal * 0.62 + (state.exhaustion * 0.18) + afterglow * 0.15, 40, 190));
  const breathRate = round1(clampNum(14 + arousal * 0.26 + afterglow * 0.1, 8, 60));
  // 分泌量:润滑度换算成 ml(1% ≈ 0.02ml)
  const secretionMl = round1(state.lubrication * 0.02);
  /* ---------- v1.7 派生:三层欲望 / 四型压抑 / 张力比 / 不应期 ---------- */
  const layers = desireLayers(state);
  const breakdown = repressionBreakdown(state);
  const ratio = tensionRatio(state);
  const stage = tensionStageOf(ratio);
  const refractoryRemainingMs = state.refractoryUntil > now ? state.refractoryUntil - now : 0;
  const cap = arousalCapOf(state, now);
  const abstainMs = state.lastClimaxAt > 0 ? now - state.lastClimaxAt : (now - (state.createdAt || now));
  const diurnal = diurnalAt(now, st);
  const weekly = weeklyRhythmAt(now, st);
  const ventCooldownMs = Math.max(0, st.ventCooldownMinutes) * MINUTE;
  const ventWaitMs = state.lastVentAt > 0 ? Math.max(0, ventCooldownMs - (now - state.lastVentAt)) : 0;
  const milestones = evaluateMilestones(state, {
    capacity,
    poolPercent: percent,
    arousal,
    repression: state.repression,
    uterus: uterusStateOf(percent),
    loveSustainMs,
    tensionRatio: ratio,
    abstainMs,
    refractoryHeld: refractoryRemainingMs > 0 && arousal <= st.refractoryArousalCap + 0.5,
    edgeOnlyRecent: !!state.edgeOnlyFlag,
  });

  return {
    ok: true,
    now,
    createdAt: state.createdAt,
    settings: { ...st },
    fxPack: st.fxPack !== false,
    pool: round1(state.pool),
    capacity,
    poolPercent: round1(percent),
    uterus: uterusStateOf(percent),
    arousal: round1(arousal),
    arousalStage: arousalStageOf(arousal),
    swelling,
    temperature,
    afterglow,
    lubrication: round1(state.lubrication),
    exhaustion: round1(state.exhaustion),
    tightness,
    heartbeat,
    breathRate,
    secretionMl,
    spasmCount: Math.max(0, Math.floor(state.spasmCount || 0)),
    lastBackupAt: state.lastBackupAt || 0,
    backup: {
      enabled: !!st.autoBackupEnabled,
      intervalMinutes: st.autoBackupIntervalMinutes,
      keep: st.autoBackupKeep,
      lastAt: state.lastBackupAt || 0,
      dueInMs: st.autoBackupEnabled
        ? Math.max(0, (st.autoBackupIntervalMinutes * MINUTE) - (now - (state.lastBackupAt || 0)))
        : 0,
    },
    repression: round1(state.repression),
    repressionStage: repressionStageOf(state.repression),
    /* ---------- v1.7 新增输出 ---------- */
    desire: layers,
    libido: layers.libido,
    tension: layers.tension,
    displayDesire: layers.display,
    repressionBreakdown: breakdown,
    tensionRatio: ratio,
    tensionStage: stage,
    tolerance: round1(state.tolerance || 0),
    arousalCap: round1(cap),
    refractoryRemainingMs,
    inRefractory: refractoryRemainingMs > 0,
    ventCount: Math.max(0, Math.floor(state.ventCount || 0)),
    ventTotalRelief: round1(state.ventTotalRelief || 0),
    ventCooldownMs,
    ventReady: ventWaitMs === 0,
    ventWaitMs,
    valveLocked: !!st.valveLockEnabled,
    valveLockPeakTension: round1(state.valveLockPeakTension || 0),
    resetCount: Math.max(0, Math.floor(state.resetCount || 0)),
    climaxToday: dailyClimaxCount(state, now),
    climaxPerDayLimit: st.climaxPerDayLimit + (fx.climaxPerDayBonus || 0),

    /* ---------- v1.9.5 喂养层 ---------- */
    fullness: round1(state.fullness),
    hunger: round1(state.hunger),
    feedCount: state.feedCount || 0,
    feedToday: state.feedToday || 0,
    overflowPenaltyActive: state.overflowPenaltyUntil > now,
    overflowPenaltyRemainingMs: state.overflowPenaltyUntil > now
      ? state.overflowPenaltyUntil - now : 0,
    /* ---------- v1.10.2 淫欲池 ---------- */
    lustPool: Math.max(0, Math.floor(state.lustPool || 0)),
    lustPoolAt: state.lustPoolAt || 0,
    batheCount: Math.max(0, Math.floor(state.batheCount || 0)),
    batheAt: state.batheAt || 0,
    // v1.10.6 联动状态
    postBatheSensitive: (state.postBatheSensitiveUntil || 0) > now,
    postBatheSensitiveMs: Math.max(0, (state.postBatheSensitiveUntil || 0) - now),
    postBatheSensitiveBonus: state.postBatheSensitiveBonus || 1,
    postBatheRecover: (state.postBatheRecoverUntil || 0) > now,
    postBatheRecoverMs: Math.max(0, (state.postBatheRecoverUntil || 0) - now),
    // v1.10.6 姿势库信息
    poseCount: POSE_LIBRARY.length,
    poseCategories: POSE_CATEGORIES.map((c) => ({
      key: c.key,
      label: c.label,
      icon: c.icon || '',
      count: POSE_LIBRARY.filter((p) => p.category === c.key).length,
    })),
    /* v3.0：阶段 key 单独给前端，用来判断「姿势列表要不要重拉」。
     * 缓存的 key 必须是 阶段 + 亲密档，光 stage 不够（初识开常规/口交，沉溺全开）。 */
    poseStage: poseStageKeyOf(state),
    poseList: withPoseList ? (() => {
      /* v2.10 按关系阶段过滤 —— 初识只能常规/口交，沉溺之后才全开 */
      const stage = stageOf(poseAffectionOf(state), state.climaxCount);
      const all = POSE_LIBRARY.map((p) => ({
        key: p.key,
        label: p.label,
        en: p.en || '',
        category: p.category || 'vaginal',
        tip: p.tip || '',
        intensity: p.intensity || 3,
        depth: p.depth || 3,
        stamina: p.stamina || 3,
      }));
      /* 兜底：如果过滤后少于 8 个（说明阶段配置有问题），就用全部 */
      const filtered = filterPoses(stage, all);
      return filtered.length >= 8 ? filtered : all;
    })() : null,
    lustTier: lustTierInfo,
    lustEffects: fx,
    // 反哺：tier 每升一级容量 +20ml
    capacityBoostMl: fx.capacityBoostMl || 0,
    // 饱食度衍生标签:喂得好不好的体感文字
    feedingStage: (() => {
      const f = state.fullness, h = state.hunger;
      if (state.overflowPenaltyUntil > now) return 'overfilled';
      if (f > 85) return 'stuffed';
      if (f > 60) return 'satisfied';
      if (f > 30) return 'comfortable';
      if (h > 80) return 'starving';
      if (h > 50) return 'hungry';
      return 'okay';
    })(),

    /* ---------- v1.8 现实闸门 ---------- */
    realGate: {
      enabled: !!st.realGateEnabled,
      // 每日额度(硬锁:0 就真的锁死)
      quotaLeft: realReleaseQuotaLeft(state, now),
      quotaLimit: st.realReleaseDailyLimit,
      usedToday: realReleaseToday(state, now),
      // 申请状态
      pending: state.pendingRequestAt > 0,
      granted: releaseWindowOpen(state, now),
      grantExpiresInMs: state.requestGrantedAt > 0
        ? Math.max(0, st.grantWindowMinutes * MINUTE - (now - state.requestGrantedAt))
        : 0,
      lastRequestAt: state.lastRequestAt || 0,
      deniedCount: state.requestDeniedCount || 0,
      grantedCount: state.requestGrantedCount || 0,
      canRequestInMs: state.lastRequestAt > 0
        ? Math.max(0, st.requestCooldownMinutes * MINUTE - (now - state.lastRequestAt))
        : 0,
      // 忍住计时
      holding: state.realHoldStartAt > 0,
      holdMs: state.realHoldStartAt > 0 ? now - state.realHoldStartAt : 0,
      holdMinutes: state.realHoldStartAt > 0 ? round1((now - state.realHoldStartAt) / MINUTE) : 0,
      holdBestMinutes: round1((state.realHoldBestMs || 0) / MINUTE),
      holdCount: state.realHoldCount || 0,
      holdQualifyMinutes: st.holdMinMinutes,
      // 现实释放统计
      realReleaseCount: state.realReleaseCount || 0,
      sinceRealReleaseMs: state.lastRealReleaseAt > 0 ? now - state.lastRealReleaseAt : null,
      // 她的态度预览(前端不用点申请也能看到她会怎么判)
      verdictPreview: realGateVerdict(state, now).granted,
      // v2.1 交涉：被拒之后还能再求几次
      pleadLeft: pleadLeftToday(state, now),
      pleadMax: PLEAD_MAX_PER_DAY,
      pleadUsedToday: state.pleadDay === localDayKey(now) ? Math.max(0, Math.floor(state.pleadCount || 0)) : 0,
    },
    abstainMs,
    diurnal,
    weekly,
    edgeOnlyFlag: !!state.edgeOnlyFlag,
    climaxCount: state.climaxCount,
    /* v2.12 游戏连击状态 */
    gameStreak: streakState(state),
    /* v2.24 每个游戏玩过几次（前端按此把喜欢的排前面） */
    gamePlays: { ...(state.gamePlays || {}) },
    /* v2.27 道具/服饰 */
    equippedProps: Array.isArray(state.equippedProps) ? state.equippedProps.slice() : [],
    propUseCount: Math.max(0, Math.floor(state.propUseCount || 0)),
    propUseToday: state.propUseDay === localDayKey(now) ? Math.max(0, Math.floor(state.propUseToday || 0)) : 0,
    /* v2.37 情景剧历史摘要（前端 tab 直接可用，不必额外请求） */
    scenarioHistory: Array.isArray(state.scenarioHistory) ? state.scenarioHistory.slice(-50) : [],
    /* v2.10 关系阶段 */
    relationship: (() => {
      const affection = state.mood && Number.isFinite(state.mood.affection) ? state.mood.affection : 0;
      /* v2.21 知识维度：她读过的知识也参与阶段判定 */
      const kbCount = Array.isArray(state.kbSeen) ? state.kbSeen.length : 0;
      const stage = stageOfWithKnowledge(affection, state.climaxCount, kbCount);
      const next = nextStageInfoWithKnowledge(affection, state.climaxCount, kbCount);
      /* 用不带知识的判定做对比：如果数值够了但知识不够，提示她 */
      const stageNoKb = stageOf(affection, state.climaxCount);
      const blockedByKb = stageNoKb.key !== stage.key;
      return {
        key: stage.key,
        label: stage.label,
        order: stage.order,
        total: STAGES.length,
        hint: stage.hint,
        callYou: stage.callYou,
        callSelf: stage.callSelf,
        poses: stage.poses,
        unlocked: stage.unlocked,
        style: stage.style,
        /* 当前知识量 */
        kbCount,
        /* 是不是「数值够了但知识不够」卡住了 */
        blockedByKb,
        /* 下一阶段进度（已是最高阶则为 null） */
        next: next ? {
          key: next.next.key,
          label: next.next.label,
          needAffection: Math.ceil(next.needAffection),
          needClimax: Math.ceil(next.needClimax),
          needKb: next.needKb,
          progress: Math.round(next.progress * 100),
          progressA: Math.round(next.progressA * 100),
          progressC: Math.round(next.progressC * 100),
          progressKb: Math.round(next.progressKb * 100),
          blockedBy: next.blockedBy,
        } : null,
        /* 当前阶段的招呼语（给 UI 展示用） */
        greeting: pickStageLine(STAGE_GREETINGS, stage.key),
        refusal: pickStageLine(STAGE_REFUSALS, stage.key),
        /* 完整阶梯（给 UI 画进度） */
        ladder: STAGES.map((s) => ({
          key: s.key,
          label: s.label,
          order: s.order,
          needAffection: s.need.affection,
          needClimax: s.need.climax,
          reached: stage.order >= s.order,
          current: stage.key === s.key,
        })),
      };
    })(),
    sinceClimaxMs: state.lastClimaxAt > 0 ? now - state.lastClimaxAt : null,
    sinceReleaseMs: state.lastReleaseAt > 0 ? now - state.lastReleaseAt : null,
    sinceTokensMs: state.lastTokenAt > 0 ? now - state.lastTokenAt : null,
    lifetimeTokens: state.lifetimeTokens,
    lifetimeMl: round1(state.lifetimeMl),
    loveSustainMs,
    episode: {
      active: !!ep.active,
      minutes: round1(ep.minutes),
      tokens: ep.tokens,
      mlPending: round1(st.tokensPerMl > 0 ? ep.tokens / st.tokensPerMl : 0),
      progressMinutes: clampNum(ep.minutes / Math.max(0.01, st.climaxMinMinutes), 0, 1),
      progressTokens: clampNum(ep.tokens / Math.max(1, st.climaxTokenThreshold), 0, 1),
      progressArousal: clampNum(arousal / Math.max(1, st.climaxArousalThreshold), 0, 1),
    },
    voice: voiceOf(arousal, state.repression),
    season: seasonAt(now, st),
    cycle: cycleAt(now, st),
    // v2.8：事件历史从 40 提到 200（后端保留 200，前端全给）
    // v3.0：轮询只回最近 eventsLimit 条（默认 200 保兼容），完整列表走 /events 按需拉
    events: (() => {
      const list = state.events.slice(0, Math.max(0, Math.floor(eventsLimit)));
      if (withPoseTip) return list;
      /* 不带 poseTip：前端按 poseKey 去姿势库查 tip，两份文案本来就同源 */
      return list.map((e) => {
        if (!e || !e.poseTip) return e;
        const { poseTip, ...rest } = e;
        return rest;
      });
    })(),
    /* 事件总数（前端显示「共 N 条」用，切到完整日志时拉 /events） */
    eventsTotal: Array.isArray(state.events) ? state.events.length : 0,
    milestones,
    level: levelOf(state.climaxCount),
    currentPreset: state.currentPreset || '',
    mood: { ...(state.mood || { valence: 0, affection: 50, lastInteractionAt: 0, streak: 0 }), label: moodLabelOf(state.mood) },
    memory: Array.isArray(state.memory) ? state.memory.slice().sort((a, b) => (b.weight || 0) - (a.weight || 0)).slice(0, 30) : [],
    presets: Object.entries(PRESETS).map(([key, p]) => ({ key, label: p.label, desc: p.desc })),
    history: historySeries(state, Number.isFinite(options.historyLimit) ? options.historyLimit : 120),
  };
}

/** 合并设置;返回被拒字段说明。 */
/* ========================================================================
 * 音色白名单(v1.8.2)
 * 主人反馈"有男声、有台湾腔、好难听"——根因是 edge-tts 免费版 11 个中文音色里
 * 混着 5 个男声(Yunjian/Yunxi/Yunxia/Yunyang/YunJhe)和 3 个台湾腔
 * (HsiaoChen/HsiaoYu)。前端下拉曾把它们都列出来,误选就存进存档。
 * 这里只放行大陆女声;任何其他值一律回退到晓晓(最自然的那一个)。
 * ===================================================================== */
export const CN_FEMALE_VOICES = Object.freeze([
  'zh-CN-XiaoxiaoNeural',            // 晓晓:温暖知性,最自然
  'zh-CN-XiaoyiNeural',              // 晓依:活泼甜,略电子
  'zh-CN-liaoning-XiaobeiNeural',    // 晓北:东北口音
]);

/** 把任意音色 id 收敛到大陆女声白名单;不认识的就回退晓晓。 */
export function sanitizeCnFemaleVoice(value) {
  const id = String(value ?? '').trim();
  if (!id) return 'zh-CN-XiaoxiaoNeural';
  if (CN_FEMALE_VOICES.includes(id)) return id;
  // 台湾腔 / 男声 / 已下线音色 → 全部回退
  return 'zh-CN-XiaoxiaoNeural';
}

export function applySettings(state, patch) {
  if (!patch || typeof patch !== 'object') return { rejected: [] };
  const rejected = [];
  const numeric = {
    tokensPerMl: [1000, 1e9],
    capacityMl: [1, 100000],
    absorbPerHour: [0, 1000],
    arousalPerMinute: [0, 1000],
    arousalPerMl: [0, 1000],
    climaxMinMinutes: [0.5, 100000],
    climaxTokenThreshold: [1000, 1e12],
    climaxArousalThreshold: [1, 100],
    climaxPauseMinutes: [0, 100000],
    climaxDecayPercentPerMinute: [0, 95],
    climaxRepressionRelief: [0, 100000],
    repressionPerHour: [0, 1000],
    episodeIdleMinutes: [1, 100000],
    repressionCarryMinutes: [1, 100000],
    seasonMonthStart: [1, 28],
    seasonMonthEnd: [1, 31],
    seasonSpeedMultiplier: [1, 20],
    seasonThresholdOffset: [-99, 99],
    cycleLengthDays: [7, 90],
    periodDays: [1, 14],
    historyIntervalMinutes: [1, 1440],
    historyPoints: [30, 2000],
    exhaustionRecoverPerMinute: [0, 100],
    ttsPitch: [-100, 100],
    ttsRate: [-90, 90],
    ttsVolume: [-90, 90],
    chatTemperature: [0, 2],
    chatMaxTokens: [32, 4096],
    autoBackupIntervalMinutes: [1, 10080],
    autoBackupKeep: [1, 100],
    chatTimeoutMs: [5000, 300000],
    playerVolume: [0, 1],
    playerSleepMinutes: [0, 240],
    playListKeep: [10, 500],
    proactiveIdleMinutes: [1, 120],
    /* ---------- v1.8 ---------- */
    chatReplyBoost: [0.4, 2.5],
    chatContextTurns: [0, 40],
    /* ---------- v1.7 ---------- */
    libidoDriftPerHour: [0, 100],
    libidoTimeConstantHours: [0.5, 72],
    tensionPerHour: [0, 100],
    tensionReliefPerClimax: [0, 100],
    climaxRepressionReliefPct: [0, 1],
    repTimePerHour: [0, 100],
    repTimeCap: [20, 1000],
    repTypeCap: [20, 1000],
    repMindDecayPerHour: [0, 100],
    repBodyPerHour: [0, 100],
    repShameDecayPerHour: [0, 100],
    tokenSootheFactor: [0, 1],
    refractoryMinutes: [0, 1440],
    refractoryArousalCap: [20, 100],
    climaxPerDayLimit: [1, 100],
    toleranceStep: [0, 10],
    toleranceMax: [0, 60],
    abstinenceDays: [0, 60],
    abstinenceTensionPerDay: [0, 100],
    ventCooldownMinutes: [0, 1440],
    ventTensionMultiplier: [0, 5],
    ventArousalDecay: [0, 1],
    valveLockTensionBoost: [0, 10],
    /* ---------- v1.8 现实闸门 ---------- */
    requestCooldownMinutes: [0, 1440],
    grantWindowMinutes: [1, 1440],
    denyRetryMinutes: [0, 1440],
    holdMinMinutes: [0, 600],
    realReleaseDailyLimit: [0, 50],
    grantRatioEasy: [0, 10],
    grantRatioHard: [0, 10],
    denyRatioLow: [0, 10],
    countdownVoiceMinutes: [0, 120],
  };
  for (const [key, value] of Object.entries(patch)) {
    if (!(key in DEFAULT_SETTINGS)) continue;
    if (key === 'ttsEngineVoice' || key === 'chatVoice') {
      // v1.8.2 音色守卫:主人反馈听到男声/台湾腔,排查是前端列表把
      // zh-CN-YunxiNeural(男声)、zh-TW-HsiaoChenNeural(台湾)也列了出来,
      // 误选后存进存档就一直用。这里强制收敛到大陆女声白名单,
      // 任意外来值(男声/台湾/不存在)都回退到晓晓。
      state.settings[key] = sanitizeCnFemaleVoice(value);
      continue;
    }
    if (key === 'ttsEndpoint' || key === 'ttsVoice' || key === 'cycleAnchorDate'
      || key === 'chatEndpoint' || key === 'chatModel'
      || key === 'chatLora' || key === 'personaText') {
      state.settings[key] = String(value ?? '');
      continue;
    }
    if (key === 'ttsEnabled' || key === 'absorbEnabled' || key === 'cycleEnabled'
      || key === 'chatEnabled' || key === 'historyEnabled' || key === 'autoBackupEnabled'
      || key === 'chatStream' || key === 'ttsCacheEnabled' || key === 'playerAutoPlay'
      || key === 'emotionEnabled' || key === 'proactiveEnabled'
      || key === 'overflowTensionEnabled' || key === 'ventEnabled'
      || key === 'valveLockEnabled' || key === 'diurnalEnabled'
      || key === 'chatCarryState' || key === 'chatQuickPhrases'
      || key === 'chatStreamFallback' || key === 'chatDisableThinking'
      || key === 'realGateEnabled' || key === 'realGateVoice') {
      state.settings[key] = Boolean(value);
      continue;
    }
    if (key === 'chatStyle' || key === 'chatLengthHint') {
      state.settings[key] = String(value ?? '');
      continue;
    }
    const range = numeric[key];
    const parsed = Number(value);
    if (!range || !Number.isFinite(parsed)) {
      rejected.push(key);
      continue;
    }
    state.settings[key] = clampNum(parsed, range[0], range[1]);
  }
  return { rejected };
}

/** 按累计高潮次数派生等级、称号与升级进度。 */
export function levelOf(climaxCount) {
  const count = Math.max(0, Math.floor(Number(climaxCount) || 0));
  let def = LEVEL_DEFS[0];
  for (const cur of LEVEL_DEFS) if (count >= cur.min) def = cur;
  const index = LEVEL_DEFS.indexOf(def);
  const next = LEVEL_DEFS[index + 1];
  return {
    level: def.level,
    title: def.title,
    count,
    currentMin: def.min,
    nextMin: next ? next.min : null,
    progress: next ? clampNum((count - def.min) / (next.min - def.min), 0, 1) : 1,
  };
}

/** 一键套用预设:只改设置项,保留所有状态数值。 */
export function applyPreset(state, key) {
  const preset = PRESETS[String(key || '')];
  if (!preset) return { ok: false, error: 'unknown-preset' };
  applySettings(state, preset.settings);
  state.currentPreset = String(key);
  return { ok: true, key: String(key), label: preset.label, desc: preset.desc };
}

export { MINUTE, HOUR };
