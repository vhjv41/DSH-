/**
 * lib/scenario-afterglow.js —— v2.42 情景剧余温 → 聊天
 *
 * 问题:情景剧玩完写了 state.memory 和 scenarioHistory,
 * 但聊天的 memoryLinesFrom 只按 weight 取前 5 条,余温很容易被挤掉;
 * 就算挤进来也只有「经历了某某」一句话,氛围/姿势/转折全丢了。
 *
 * 这里从最近一场情景剧提取「余温」,生成 1~2 句自然语言注入 system prompt。
 * 原则:
 *   ① 只说感受和氛围,不说姿势细节(不破坏陪伴聊天的「不露骨」设定)
 *   ② 随时间衰减:刚玩完最强 → 当天淡化 → 隔天只剩一句 → 3 天后消失
 *   ③ 差结局留下的是「闷/失落」,好结局留下的是「余温/亲密」
 */

/** 结局评级 → 余温语气词 */
export const AFTERGLOW_TONE = {
  S: ['那晚她一直靠在你身上不肯走', '直到睡着我还能感觉到她的手指扣着我的', '那是我记得最清楚的一个晚上'],
  A: ['那晚她笑了好久', '她后来抱着我说不想起来', '那晚的灯一直到天亮都没关'],
  B: ['那晚挺安稳的', '她还行,没什么特别的', '那晚就这么过去了'],
  C: ['那晚有点平淡', '做了,但没什么印象', '她好像有点走神'],
  D: ['那晚她背过身去,没说话', '后来她翻了个身,房间一下就静了', '她有点失落,但没讲'],
};

/** 氛围 → 余温片段（只讲感受，不讲姿势） */
export const AFTERGLOW_MOOD = {
  tender: '那天晚上特别温柔',
  urgent: '那天晚上有点急',
  weary: '那天她累坏了',
  playful: '那天我们闹了好久',
  focused: '那天她特别认真',
  edge: '那天提心吊胆的',
  shy: '那天她一直红着脸',
  bold: '那天她大胆得不像话',
  tender2: '那天黏黏糊糊的',
  restless: '那天她翻来覆去静不下来',
};

/**
 * 从最近一场情景剧生成聊天用的「余温」提示行。
 *
 * @param {object} state 插件状态
 * @param {number} now 当前时间戳
 * @param {function} rng 可选随机函数（测试可注入固定值）
 * @returns {string} 空串=没有余温
 */
export function scenarioAfterglowFrom(state, now = Date.now(), rng = Math.random) {
  try {
    const hist = state && Array.isArray(state.scenarioHistory) ? state.scenarioHistory : [];
    if (!hist.length) return '';
    /* 取最近一场 */
    const last = hist[hist.length - 1];
    if (!last || typeof last !== 'object') return '';
    const ageH = Math.max(0, (Number(now) - (Number(last.at) || 0)) / 3_600_000);

    /* 时间衰减:3 天以上完全不提;越近越强 */
    if (ageH > 72) return '';
    const tonePool = AFTERGLOW_TONE[last.grade] || AFTERGLOW_TONE.B;
    const pick = (arr) => arr[Math.min(arr.length - 1, Math.max(0, Math.floor((Number(rng()) || 0) * arr.length)))];
    const moodLine = AFTERGLOW_MOOD[last.moodKey] || '';
    const tone = pick(tonePool);

    let text;
    if (ageH <= 6) {
      /* 刚玩完:氛围 + 情绪 + 结局,最多两句 */
      text = moodLine ? `${moodLine}。${tone}。` : `${tone}。`;
    } else if (ageH <= 24) {
      /* 当天:只留氛围 + 一句轻的 */
      text = moodLine ? `还记得${moodLine}。${tone}。` : tone + '。';
    } else if (ageH <= 72) {
      /* 隔天+:只剩印象 */
      text = `隐约还记得${moodLine || '那天晚上'}。`;
    } else {
      return '';
    }

    /* 挫折结局调低亲密度,好结局调高——用一句「她会怎么想」带出 */
    const grade = String(last.grade || '');
    if (grade === 'D' || grade === 'C') {
      return `${text}想起来心里有点闷。`;
    }
    if (grade === 'S' || grade === 'A') {
      return `${text}想起来还会弯一下嘴角。`;
    }
    return text;
  } catch {
    return '';
  }
}

/** 氛围 → 聊天语气微调指令（只调语气，不改 few-shot 结构） */
export const AFTERGLOW_TONE_GUIDE = {
  tender: '语气柔一点，句子慢一点，带点舍不得的黏。',
  urgent: '语气带点没散干净的气息，句子短一点、急一点。',
  weary: '语气轻一点、懒一点，像还没缓过来。',
  playful: '语气带点坏笑和打闹劲，偶尔逗他。',
  focused: '语气认真，像还记着刚才的每个细节。',
  edge: '语气压低一点，带点没散尽的紧张。',
  shy: '语气羞一点，容易不好意思，声音发软。',
  bold: '语气大胆一点，主动，不躲。',
  tender2: '语气黏糊，句子长一点，像不想挂。',
  restless: '语气有点飘，坐不住的样子。',
};

/**
 * 由最近一场情景剧的氛围生成「语气微调」指令。
 * 只在余温强度 ≥2（当天）时给，隔天以后不打扰正常语气。
 *
 * @returns {string} 空串=不微调
 */
export function afterglowSpeechGuide(state, now = Date.now()) {
  try {
    if (afterglowLevel(state, now) < 2) return '';
    const hist = state && Array.isArray(state.scenarioHistory) ? state.scenarioHistory : [];
    const last = hist[hist.length - 1];
    if (!last) return '';
    return AFTERGLOW_TONE_GUIDE[last.moodKey] || '';
  } catch {
    return '';
  }
}

/** 诊断:给定状态,返回余温的「强度档」(0=无 1=隔天 2=当天 3=刚玩完) */
export function afterglowLevel(state, now = Date.now()) {
  try {
    const hist = state && Array.isArray(state.scenarioHistory) ? state.scenarioHistory : [];
    if (!hist.length) return 0;
    const last = hist[hist.length - 1];
    if (!last) return 0;
    const ageH = Math.max(0, (Number(now) - (Number(last.at) || 0)) / 3_600_000);
    if (ageH > 72) return 0;
    if (ageH <= 6) return 3;
    if (ageH <= 24) return 2;
    return 1;
  } catch {
    return 0;
  }
}
