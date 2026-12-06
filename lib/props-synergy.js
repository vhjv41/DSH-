/**
 * lib/props-synergy.js —— v2.33 道具全域互通
 *
 * 把 49 件道具真正接进所有系统，不再只是「穿戴瞬间改一次数值」。
 * 集中处理四件事：
 *
 *   1. **passive 持续加成**：穿戴期间每分钟/每小时生效，不再是死字段。
 *   2. **协同 / 冲突规则表**：从写死 2 条扩到覆盖新增道具的组合，
 *      成对道具互相放大（协同）或互相削弱（冲突）。
 *   3. **场景化加成**：每个系统的道具效果不同（情景剧/做爱/游戏/养护/聊天）。
 *   4. **氛围文案**：把当前穿戴翻译成一句自然语言，可注入聊天 prompt。
 *
 * 纯函数，零副作用，不依赖 state 结构以外的东西，方便测试。
 */

import { getProp, ALL_PROPS, setSynergyConflictSnapshot } from './props.js';

/* ==========================================================================
 * 一、白名单：只有这些键能进 applyGameEffect（ lubrication 单独处理）
 * ========================================================================== */
export const EFFECT_KEYS = [
  'valence', 'affection', 'arousal', 'tension', 'exhaustion',
  'refractoryHours', 'refractoryFactor', 'gateBonus', 'lubrication',
  /* v2.34：道具大量使用 skill / trust / safety 作为属性，
   * 这三个不直接写进状态机，但要能透传给场景结算与前端展示，不能被清掉。 */
  'skill', 'trust', 'safety', 'power',
];

/** 把任意 effect 对象清成只含白名单键、值有限数的干净对象 */
export function cleanEffect(eff) {
  const out = {};
  if (!eff || typeof eff !== 'object') return out;
  for (const k of EFFECT_KEYS) {
    if (Number.isFinite(eff[k])) out[k] = eff[k];
  }
  return out;
}

/* ==========================================================================
 * 二、passive 持续加成（穿戴期间按小时生效）
 *
 * passive 里的值是「每小时」的增量。原 props.js 只在穿戴瞬间用过一次，
 * 现在由 tick 每帧调用，dt 按比例折算。
 * ========================================================================== */

/** 计算一批道具的 passive 每小时净加成 */
export function passivePerHour(keys = []) {
  const out = {};
  for (const k of (Array.isArray(keys) ? keys : [])) {
    const p = getProp(k);
    if (!p || !p.passive || typeof p.passive !== 'object') continue;
    for (const [key, v] of Object.entries(p.passive)) {
      if (!Number.isFinite(v)) continue;
      out[key] = (out[key] || 0) + v;
    }
  }
  return cleanEffect(out);
}

/** 按时间步长折算 passive（dt 毫秒 -> 每小时比例） */
export function passiveForDuration(keys = [], dtMs = 0) {
  const perHour = passivePerHour(keys);
  const hours = Math.max(0, Number(dtMs) || 0) / 3_600_000;
  const out = {};
  for (const [k, v] of Object.entries(perHour)) {
    out[k] = v * hours;
  }
  return out;
}

/* ==========================================================================
 * 三、协同 / 冲突规则表
 *
 * 每条规则：{ a, b, kind:'synergy'|'conflict', label, reason, delta }
 *   synergy  -> 两件一起用时，给一份额外加成 delta
 *   conflict -> 两件一起用时，给一份惩罚 delta（并在 UI 显示原因）
 * 匹配时不分顺序（a-b 和 b-a 都算）。
 * ========================================================================== */

export const SYNERGY_RULES = [
  // ---- 协同：搭配对了，效果放大 ----
  { a: 'black-stocking', b: 'high-heels', kind: 'synergy',
    label: '腿线成套', reason: '黑丝配高跟，腿的线条被拉到最长。',
    delta: { arousal: 6, valence: 4 } },
  { a: 'lace-lingerie', b: 'silk-gloves', kind: 'synergy',
    label: '蕾丝与丝', reason: '蕾丝的粗糙和丝手套的滑，反差把她点着了。',
    delta: { arousal: 7, skill: 4 } },
  { a: 'blindfold', b: 'silk-ribbon', kind: 'synergy',
    label: '看不见的束缚', reason: '蒙眼加丝带，她只能靠皮肤记住你。',
    delta: { tension: 8, trust: 3 } },
  { a: 'choker', b: 'leash', kind: 'synergy',
    label: '牵引', reason: '项圈和绳子连成一套，她跟着你的手走。',
    delta: { tension: 9, trust: 4 } },
  { a: 'ball-gag', b: 'bondage-kit', kind: 'synergy',
    label: '封口与固定', reason: '说不出也动不了，她整个人交给你了。',
    delta: { tension: 12, arousal: 6 } },
  { a: 'lube', b: 'condom', kind: 'synergy',
    label: '水基安全', reason: '水基润滑配套，滑而不破。',
    delta: { safety: 8, lubrication: 5 } },
  { a: 'arousal-gel', b: 'vibrator', kind: 'synergy',
    label: '双重刺激', reason: '涂了增强液再上工具，她撑不过三档。',
    delta: { arousal: 12, tension: 5 } },
  { a: 'warm-oil', b: 'massage-candle', kind: 'synergy',
    label: '暖意叠加', reason: '精油加蜡油，热从皮肤一直铺进去。',
    delta: { arousal: 8, lubrication: 6 } },
  { a: 'ice-lube', b: 'ice-cube', kind: 'synergy',
    label: '冰火', reason: '冰润滑加含冰，凉得她整个人都在抖。',
    delta: { arousal: 9, tension: 4 } },
  { a: 'perfume', b: 'rose-petals', kind: 'synergy',
    label: '一床香', reason: '香水味混着花瓣，她把这场记住了。',
    delta: { valence: 10, affection: 6 } },
  { a: 'lipstick', b: 'red-wine', kind: 'synergy',
    label: '微醺的印子', reason: '酒意加口红，她凑过来时胆子大了很多。',
    delta: { valence: 8, arousal: 5 } },
  { a: 'cat-ears', b: 'maid-outfit', kind: 'synergy',
    label: '角色扮演', reason: '猫耳配女仆装，她自己都笑场了。',
    delta: { valence: 9, affection: 4 } },
  { a: 'feather', b: 'blindfold', kind: 'synergy',
    label: '看不见的羽毛', reason: '蒙着眼被羽毛扫，她分不清哪里痒。',
    delta: { arousal: 8, valence: 5 } },
  { a: 'pillow-wedge', b: 'inflatable-cushion', kind: 'synergy',
    label: '双重支撑', reason: '两个垫子叠出角度，她不用撑着了。',
    delta: { skill: 8, arousal: 5 } },
  { a: 'school-uniform', b: 'choker', kind: 'synergy',
    label: '规矩与越界', reason: '制服系到最上面一颗，项圈却扣得紧紧的。',
    delta: { tension: 7, arousal: 6 } },

  // ---- v2.34 新增道具的协同 ----
  { a: 'nipple-clamp', b: 'clitoral-suction', kind: 'synergy',
    label: '双点同时', reason: '上下同时被刺激，她说这个太狠了。',
    delta: { arousal: 14, tension: 8 } },
  { a: 'bullet-vibrator', b: 'remote-vibrator', kind: 'synergy',
    label: '里外遥控', reason: '一颗在里面一颗在外面，遥控都在你手上。',
    delta: { arousal: 13, tension: 10 } },
  { a: 'corset', b: 'high-heels', kind: 'synergy',
    label: '收腰拉腿', reason: '腰细下去、腿拉长，站着就是一整条线。',
    delta: { arousal: 7, tension: 5, valence: 4 } },
  { a: 'mirror', b: 'camera', kind: 'synergy',
    label: '被看见', reason: '镜子给她看自己，相机给你留住——她两样都躲不掉。',
    delta: { arousal: 12, tension: 9 } },
  { a: 'sensory-hood', b: 'earplug', kind: 'conflict',
    label: '五感全封', reason: '看不见又听不见，她会恐慌——必须留一条通道。',
    delta: { safety: -20, trust: -16, affection: -8 } },
  { a: 'suspension-rope', b: 'nose-hook', kind: 'conflict',
    label: '悬吊加鼻钩', reason: '整个人吊着还被牵着头，风险叠加，最好别同时用。',
    delta: { safety: -22, trust: -18 } },
  { a: 'anal-plug', b: 'spreader-bar', kind: 'conflict',
    label: '双重撑开', reason: '前后同时撑到极限，她说这个受不了。',
    delta: { safety: -16, exhaustion: 10, valence: -6 } },
  { a: 'wartenberg-wheel', b: 'blindfold', kind: 'conflict',
    label: '看不见的刺痛', reason: '看不到下一步会落在哪里，她的紧张会变成恐惧。',
    delta: { safety: -14, trust: -12 } },
  { a: 'latex-suit', b: 'warm-oil', kind: 'conflict',
    label: '油毁乳胶', reason: '油会让乳胶老化开裂，这套就废了。',
    delta: { safety: -10, valence: -6 } },
  { a: 'contraceptive-pill', b: 'morning-after', kind: 'conflict',
    label: '叠加激素', reason: '长期药和事后药别叠着来，身体受不了。',
    delta: { safety: -14, exhaustion: 8 } },
  { a: 'kegel-ball', b: 'ben-wa-balls', kind: 'synergy',
    label: '日常训练', reason: '两种球换着用，她说比以前有感觉多了。',
    delta: { skill: 10, arousal: 5 } },
  { a: 'essential-oil-lavender', b: 'warm-towel', kind: 'synergy',
    label: '事后安抚', reason: '薰衣草配热毛巾，她整个人像被托住了。',
    delta: { valence: 12, affection: 10, exhaustion: -8 } },
  { a: 'massage-gun', b: 'massage-oil', kind: 'synergy',
    label: '深松', reason: '油先推开，再用枪打进去，酸痛一次清完。',
    delta: { exhaustion: -12, valence: 8 } },
  { a: 'bath-bomb', b: 'bubble-bath', kind: 'synergy',
    label: '整缸仪式', reason: '浴球加泡泡，她说这已经是度假了。',
    delta: { valence: 13, affection: 9 } },

  // ---- 冲突：搭配错了，要付代价 ----
  { a: 'condom', b: 'warm-oil', kind: 'conflict',
    label: '油破套', reason: '暖感精油是油性的，会腐蚀避孕套——这个组合不安全。',
    delta: { safety: -18, trust: -6 } },
  { a: 'condom', b: 'massage-candle', kind: 'conflict',
    label: '蜡油破套', reason: '蜡烛融的是油，同样会弄坏套。',
    delta: { safety: -16, trust: -5 } },
  { a: 'blindfold', b: 'restraint-cuff', kind: 'conflict',
    label: '安全信号断', reason: '又蒙眼又绑手，她没法给安全信号——至少留一个口子。',
    delta: { safety: -14, trust: -10 } },
  { a: 'blindfold', b: 'bondage-kit', kind: 'conflict',
    label: '彻底失联', reason: '眼罩加全套束缚，她完全失去控制感。',
    delta: { safety: -18, trust: -12, affection: -5 } },
  { a: 'ball-gag', b: 'blind-tape', kind: 'conflict',
    label: '又说又看不见', reason: '封口加封眼，她连眼神都传不出去。',
    delta: { safety: -16, trust: -10 } },
  { a: 'delay-spray', b: 'arousal-gel', kind: 'conflict',
    label: '作用相反', reason: '一个降敏感一个升敏感，互相抵消还乱。',
    delta: { valence: -8, skill: -5 } },
  { a: 'delay-wipe', b: 'ice-lube', kind: 'conflict',
    label: '麻上加冰', reason: '湿巾已经麻了，再上冰的，她会失去感觉。',
    delta: { safety: -12, valence: -6 } },
  { a: 'vibrator', b: 'silicone-massager', kind: 'conflict',
    label: '用过头', reason: '两个高频一起上，她会透支。',
    delta: { exhaustion: 14, safety: -8 } },
  { a: 'red-wine', b: 'delay-spray', kind: 'conflict',
    label: '酒加麻', reason: '喝了酒又用麻的，感觉会乱掉，不安全。',
    delta: { safety: -14, valence: -5 } },
  { a: 'bondage-kit', b: 'silicone-massager', kind: 'conflict',
    label: '动不了又停不下', reason: '被固定住还被逼到峰值，她会崩溃。',
    delta: { safety: -15, trust: -8, valence: -6 } },
];

/** 查两件道具之间的规则（顺序无关） */
function ruleBetween(a, b) {
  return SYNERGY_RULES.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)) || null;
}

/* v2.34：把冲突规则注入 props.js，让情景剧用的 propsConflict() 也能吃上全部 29 条，
 * 而不是只有写死的那两条。props.js 不反向 import 本文件，避免循环依赖。 */
setSynergyConflictSnapshot(SYNERGY_RULES);

/**
 * 分析当前穿戴的全部组合。
 * @returns {{ synergies:Array, conflicts:Array, bonus:object, penalty:object }}
 */
export function analyzeCombos(keys = []) {
  const list = (Array.isArray(keys) ? keys : []).filter((k) => !!getProp(k));
  const synergies = [];
  const conflicts = [];
  const bonus = {};
  const penalty = {};

  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      const rule = ruleBetween(list[i], list[j]);
      if (!rule) continue;
      const entry = { ...rule, pair: [list[i], list[j]] };
      if (rule.kind === 'synergy') {
        synergies.push(entry);
        for (const [k, v] of Object.entries(rule.delta || {})) bonus[k] = (bonus[k] || 0) + v;
      } else {
        conflicts.push(entry);
        for (const [k, v] of Object.entries(rule.delta || {})) penalty[k] = (penalty[k] || 0) + v;
      }
    }
  }
  return { synergies, conflicts, bonus: cleanEffect(bonus), penalty: cleanEffect(penalty) };
}

/** 只取净增量（协同 - 冲突），用于施加到状态 */
export function comboEffect(keys = []) {
  const { bonus, penalty } = analyzeCombos(keys);
  const out = { ...bonus };
  for (const [k, v] of Object.entries(penalty)) out[k] = (out[k] || 0) + v;
  return cleanEffect(out);
}

/* ==========================================================================
 * 四、场景化加成：同一个道具在不同系统里效果不同
 *
 * scene: 'scenario' | 'fuck' | 'game' | 'care' | 'chat'
 * 返回在该场景里应该施加的额外效果（不含 effect 本身的通用部分）。
 * ========================================================================== */

const SCENE_BONUS = {
  scenario: {
    tags: ['warmup', 'bond', 'body', 'peak', 'truth', 'aftercare'],
    mul: { arousal: 1.2, tension: 1.1, skill: 1.3, valence: 1.1 },
  },
  fuck: {
    tags: ['body', 'peak', 'technique', 'warmup'],
    mul: { arousal: 1.5, lubrication: 1.4, skill: 1.3, tension: 1.2 },
  },
  game: {
    tags: ['bond', 'power', 'warmup'],
    mul: { valence: 1.2, tension: 1 },
  },
  care: {
    tags: ['aftercare', 'safety', 'bond'],
    mul: { valence: 1.4, affection: 1.4, safety: 1.3 },
  },
  chat: {
    tags: ['bond', 'warmup', 'aftercare'],
    mul: { valence: 1.2, affection: 1.2 },
  },
};

/**
 * 计算某场景里一批道具的净效果（effect + passive + 协同/冲突 + 场景倍率）。
 * @param {Array<string>} keys 穿戴中的道具
 * @param {string} scene 场景名
 * @param {object} opt { dtMs 持续时长（passive 用）, useRisk 是否计入风险 }
 */
export function sceneEffect(keys = [], scene = 'scenario', opt = {}) {
  const list = (Array.isArray(keys) ? keys : []).filter((k) => !!getProp(k));
  const raw = {};
  const add = (eff, mul = 1) => {
    for (const [k, v] of Object.entries(eff || {})) {
      if (!Number.isFinite(v)) continue;
      raw[k] = (raw[k] || 0) + v * mul;
    }
  };

  // 1. 每件道具的即时 effect
  for (const k of list) {
    const p = getProp(k);
    add(p.effect || {}, 1);
    if (opt.useRisk) add(p.risk || {}, 1);
  }
  // 2. passive 按持续时长折算
  if (opt.dtMs > 0) add(passiveForDuration(list, opt.dtMs), 1);
  // 3. 协同 + 冲突
  add(comboEffect(list), 1);

  // 4. 场景倍率（只放大该场景相关的键）
  const cfg = SCENE_BONUS[scene] || SCENE_BONUS.scenario;
  const out = { ...raw };
  const relevant = list.some((k) => {
    const p = getProp(k);
    return p && Array.isArray(p.tags) && cfg.tags.some((t) => p.tags.indexOf(t) >= 0);
  });
  if (relevant) {
    for (const [k, mul] of Object.entries(cfg.mul)) {
      if (Number.isFinite(out[k])) out[k] *= mul;
    }
  }
  return cleanEffect(out);
}

/* ==========================================================================
 * 五、氛围文案：把穿戴翻译成一句自然语言（可注入聊天 prompt）
 * ========================================================================== */

/**
 * @returns {string} 例如 "她穿着黑丝和高跟鞋，戴着项圈" 或空串
 */
export function propAtmosphere(keys = []) {
  const list = (Array.isArray(keys) ? keys : []).map(getProp).filter(Boolean);
  if (!list.length) return '';
  const names = list.slice(0, 4).map((p) => p.name);
  const more = list.length > 4 ? `等 ${list.length} 件` : '';
  return `她现在穿着/用着${names.join('、')}${more}。`;
}

/**
 * 给情景剧用：挑一件最适合该场景的道具（按 tag 匹配 + 有无协同）。
 * @param {Array<string>} keys
 * @param {string} scene
 * @param {function} rng 0~1 随机源
 */
export function pickPropForScene(keys = [], scene = '', rng = Math.random) {
  const list = (Array.isArray(keys) ? keys : []).filter((k) => {
    const p = getProp(k);
    return p && Array.isArray(p.tags) && p.tags.indexOf(scene) >= 0;
  });
  if (!list.length) return null;
  const idx = Math.min(list.length - 1, Math.max(0, Math.floor(rng() * list.length)));
  return list[idx];
}

/* ==========================================================================
 * 六、审计：所有道具是否都能进至少一个场景
 * ========================================================================== */
export function sceneCoverage() {
  const scenes = ['warmup', 'bond', 'body', 'peak', 'truth', 'aftercare'];
  const covered = ALL_PROPS.filter((p) => Array.isArray(p.tags) && p.tags.some((t) => scenes.indexOf(t) >= 0));
  return { total: ALL_PROPS.length, covered: covered.length, uncovered: ALL_PROPS.filter((p) => covered.indexOf(p) < 0).map((p) => p.key) };
}
