/**
 * lib/props.js —— v2.27 道具与服饰系统
 *
 * 主人要求：「加入服饰和药物，色情黑丝、避孕套等道具」。
 *
 * 设计原则：
 *   1. **道具不是装饰**：每件道具都改状态（敏感/润滑/安全/体力/张力），
 *      让「穿什么、用不用」真的影响结果。
 *   2. **道具进选项**：穿戴中的道具会变成情景剧里的选项，
 *      用得对是加分，用错了跌分——不确定性延续到道具上。
 *   3. **零外部资源**：全部是数据 + 纯函数，不依赖图片/音频。
 *
 * 字段说明：
 *   key        唯一标识
 *   name       中文名
 *   cat        'wear' 服饰 / 'gear' 用品 / 'med' 药物
 *   desc       一句话描述（UI 展示）
 *   effect     穿戴/使用时对状态的影响（一次性）
 *   passive    穿戴期间持续的加成（不叠加，只生效一次）
 *   risk       误用/不适用时的代价
 *   lines      使用时她的反应文案
 *   tags       场景标签：warmup/body/peak/aftercare/technique/power
 */

/* ==========================================================================
 * 一、服饰（wear）
 * ========================================================================== */

export const WEAR_PROPS = [
  {
    key: 'black-stocking',
    name: '黑丝',
    cat: 'wear',
    desc: '薄到能看见皮肤的那种黑丝，腰线收紧。',
    effect: { arousal: 6, tension: 4, lubrication: 4 },
    passive: { skill: 2, valence: 2 },
    risk: { affection: -6, valence: -4 },
    lines: [
      '她低头看了一眼自己的腿，耳根有点热。',
      '「…别一直盯着看。」她嘴上这么说，却没把腿收回去。',
      '丝袜紧绷的地方被指腹一蹭，她的呼吸变了。',
    ],
    tags: ['warmup', 'body', 'technique'],
  },
  {
    key: 'lace-lingerie',
    name: '蕾丝内衣',
    cat: 'wear',
    desc: '边缘是蕾丝的，前端几乎遮不住什么。',
    effect: { arousal: 8, tension: 5, lubrication: 5 },
    passive: { valence: 3 },
    risk: { affection: -5, valence: -3 },
    lines: [
      '她扯了扯领口，怎么都挡不住。',
      '「这是…特意换的。」她声音越来越小。',
      '蕾丝的边蹭在皮肤上，她忍得很辛苦。',
    ],
    tags: ['warmup', 'body'],
  },
  {
    key: 'strap-harness',
    name: '绑带束具',
    cat: 'wear',
    desc: '皮质的带子绕过肩背，卡在骨头上，能调节松紧。',
    effect: { tension: 10, arousal: 5, exhaustion: 3 },
    passive: { skill: 3, trust: 2 },
    risk: { safety: -10, trust: -8, affection: -5 },
    lines: [
      '带子收紧的一刻，她整个人绷直了。',
      '她抬手试了试，绑带勒进皮肉的地方泛了红。',
      '「…紧一点。」她的声音闷在枕头里。',
    ],
    tags: ['power', 'peak'],
  },
  {
    key: 'blindfold',
    name: '眼罩',
    cat: 'wear',
    desc: '一层薄绸，戴上之后她只能靠听和感受。',
    effect: { tension: 6, arousal: 7, skill: 3 },
    passive: { valence: 2, trust: 2 },
    risk: { safety: -8, trust: -6 },
    lines: [
      '眼前一黑，她下意识抓住了你的手。',
      '「…你要做什么？」她的声音里带着期待的颤。',
      '看不见之后，她每一次呼吸都更清楚了。',
    ],
    tags: ['power', 'technique', 'peak'],
  },
];

/* ==========================================================================
 * 二、用品（gear）
 * ========================================================================== */

export const GEAR_PROPS = [
  {
    key: 'condom',
    name: '避孕套',
    cat: 'gear',
    desc: '常规避孕，隔断但不离体。',
    effect: { safety: 12, tension: -3, trust: 3 },
    /* 避孕套减少摩擦感，也降低「赤裸」的亲密感 */
    passive: { valence: -1 },
    risk: null,
    lines: [
      '她看着你拆开，松了口气，又有一点点失落。',
      '「…有备而来啊。」她别过脸，嘴角却翘了。',
      '隔着那一层，热度还在，触感钝了一点，但更安心。',
    ],
    tags: ['safety', 'body', 'peak'],
  },
  {
    key: 'lube',
    name: '润滑液',
    cat: 'gear',
    desc: '凉凉的，一下就把干涩和刺痛摁下去了。',
    effect: { lubrication: 18, valence: 5, tension: -4 },
    passive: { skill: 2 },
    risk: null,
    lines: [
      '凉意铺开的瞬间，她整个人松了一截。',
      '「…早该用了。」她小声抱怨，却没有一点不情愿。',
      '有了这一层，摩擦从疼变成了痒。',
    ],
    tags: ['warmup', 'body', 'technique', 'safety'],
  },
  {
    key: 'vibrator',
    name: '振动器',
    cat: 'gear',
    desc: '外用的，档位可调，能提供人手到不了的那点高频。',
    effect: { arousal: 12, tension: 6, exhaustion: 2 },
    passive: { skill: 4 },
    risk: { safety: -6, valence: -5 },
    lines: [
      '开档的一刻，她腰弹了一下，又自己贴回去。',
      '「慢、慢一点…」她抓着你手腕，没真推开。',
      '那种频率她受不了，话都说不完整了。',
    ],
    tags: ['technique', 'peak'],
  },
  {
    key: 'restraint-cuff',
    name: '手腕束缚带',
    cat: 'gear',
    desc: '软衬里的，扣上之后她自己解不开。',
    effect: { tension: 12, arousal: 6 },
    passive: { trust: 3 },
    risk: { safety: -12, trust: -10, affection: -6 },
    lines: [
      '扣上的一刻，她安静了一秒，然后开始紧张地看你。',
      '她试着挣了一下，发现动不了，呼吸反而快了。',
      '「…你要负责。」她很认真地说。',
    ],
    tags: ['power', 'bond'],   // v2.33 补 bond 标签，让它能进情景剧
  },
  {
    key: 'pillow-wedge',
    name: '体位楔',
    cat: 'gear',
    desc: '硬的，垫在腰下刚好能把骨盆顶出角度。',
    effect: { tension: 7, arousal: 6, skill: 5 },
    passive: { skill: 3 },
    risk: null,
    lines: [
      '垫上之后角度立刻不一样了，她「嗯」了一声。',
      '她自己调整了一下腰的位置，找到了那个点。',
      '有了支撑，她不用一直用力撑着自己。',
    ],
    tags: ['technique', 'peak', 'body'],
  },
];

/* ==========================================================================
 * 三、药物 / 辅助（med）
 *
 * 注意：这里只做「戏剧道具」层面的效果模拟，不给任何真实用药建议。
 * 效果都是游戏数值，不是医学指导。
 * ========================================================================== */

export const MED_PROPS = [
  {
    key: 'warm-oil',
    name: '暖感精油',
    cat: 'med',
    desc: '抹上会发热的那种，能让皮肤更敏感。',
    effect: { arousal: 9, lubrication: 8, tension: 3 },
    passive: { skill: 2 },
    risk: { safety: -8, valence: -6 },
    lines: [
      '精油抹上去的地方慢慢热起来，她不停扭动。',
      '「怎么这么烫…」她声音都软了。',
      '热意顺着皮肤铺开，她的敏感被放到最大。',
    ],
    tags: ['warmup', 'body', 'technique'],
  },
  {
    key: 'delay-wipe',
    name: '延时湿巾',
    cat: 'med',
    desc: '降低一点敏感度的，能拖住临界点。',
    effect: { tension: -8, skill: 6, valence: 2 },
    passive: { skill: 3 },
    risk: { valence: -6, safety: -5 },
    lines: [
      '擦过之后那种尖锐的感觉钝下去，能撑更久了。',
      '「…这样你就能多陪我一会儿了。」她笑着说。',
      '钝感让节奏慢下来，反而更能磨。',
    ],
    tags: ['technique', 'peak'],
  },
  {
    key: 'mint-candy',
    name: '薄荷糖',
    cat: 'med',
    desc: '含着会凉，口气清爽，接吻时有点变化。',
    effect: { valence: 4, arousal: 4, skill: 1 },
    passive: { valence: 1 },
    risk: null,
    lines: [
      '她含了一颗，凑近的时候有凉凉的薄荷味。',
      '「凉吗？」她笑着问，然后吻了上来。',
      '薄荷的凉和身体的烫撞在一起，她打了个颤。',
    ],
    tags: ['warmup', 'bond'],
  },
];

/* ==========================================================================
 * 四、汇总与查询
 * ========================================================================== */

/* v2.34 全品类目录：218 件（服饰55 / 用品62 / 辅助51 / 特殊50）
 * 数据在 props-catalog.js，这里合并 + 补齐文案/记忆兜底。 */
import {
  CATALOG_WEAR, CATALOG_GEAR, CATALOG_MED, CATALOG_SPECIAL,
} from './props-catalog.js';
import { EXTRA_MEMORY_TPL } from './props-extra.js';

/* 旧版 12 件的文案（新目录里这些 key 也重新写了 desc，但保留原来的 lines 更有味道）。
 * 新目录里没写 lines 的，由下面的 fillLines 自动生成，保证 100% 有文案。 */
const LEGACY_LINES = {
  'black-stocking': [
    '她低头看了一眼自己的腿，耳根有点热。',
    '「…别一直盯着看。」她嘴上这么说，却没把腿收回去。',
    '丝袜绷紧的地方被指尖一碰，她的呼吸变了。',
  ],
  'lace-lingerie': [
    '她扯了扯领口，怎么都挡不住。',
    '「这是…特意换的。」她声音越来越小。',
    '蕾丝的边缘蹭在皮肤上，她忍得很辛苦。',
  ],
  blindfold: [
    '眼前一黑，她下意识抓住了你的手。',
    '「…你要做什么？」她的声音里带着期待的颤。',
    '看不见之后，她每一次呼吸都更清楚了。',
  ],
  'strap-harness': [
    '带子收紧的一刻，她整个人绷直了。',
    '她抬手试了试，绑带勒进皮肤的地方泛了红。',
    '「…紧一点。」她的声音闷在枕头里。',
  ],
  condom: [
    '她看着你拆开，松了口气，又有一点点失落。',
    '「…有备而来啊。」她别过脸，嘴角却翘了。',
    '隔着那一层，热度还在，触感钝了一点，但更安心。',
  ],
  lube: [
    '凉意铺开的瞬间，她整个人松了一截。',
    '「…早该用了。」她小声抱怨，却没有一点不情愿。',
    '有了这一层，摩擦从疼变成了痒。',
  ],
  vibrator: [
    '开档的一刻，她腰弹了一下，又自己贴回去。',
    '「慢、慢一点…」她抓着你手腕，没真推开。',
    '那种频率她受不了，话都说不完整了。',
  ],
  'restraint-cuff': [
    '扣上的一刻，她安静了一秒，然后开始紧张地看你。',
    '她试着挣了一下，发现动不了，呼吸反而快了。',
    '「…你要负责。」她很认真地说。',
  ],
  'pillow-wedge': [
    '垫上之后角度立刻不一样了，她「嗯」了一声。',
    '她自己调整了一下腰的位置，找到了那个点。',
    '有了支撑，她不用一直用力撑着自己。',
  ],
  'warm-oil': [
    '精油抹上去的地方慢慢热起来，她不停扭动。',
    '「怎么这么烫…」她声音都软了。',
    '热意顺着皮肤铺开，她的敏感被放到最大。',
  ],
  'delay-wipe': [
    '擦过之后那种尖锐的感觉钝下去，能撑更久了。',
    '「…这样你就能多陪我一会儿了。」她笑着说。',
    '钝感让节奏慢下来，反而更能磨。',
  ],
  'mint-candy': [
    '她含了一颗，凑近的时候有凉凉的薄荷味。',
    '「凉吗？」她笑着问，然后吻了上来。',
    '薄荷的凉和身体的烫撞在一起，她打了个颤。',
  ],
};

/* 自动文案模板：新目录里没写 lines 的道具，用它的 desc + 名字现拼 3 条，
 * 保证「每件都有专属反应」这条底线不破。 */
function fillLines(prop) {
  if (Array.isArray(prop.lines) && prop.lines.length) return prop.lines;
  if (LEGACY_LINES[prop.key]) return LEGACY_LINES[prop.key];
  const n = prop.name;
  return [
    `${n}一用上，她的反应就变了——${prop.desc.replace(/。$/, '')}。`,
    `她把注意力放在${n}上，呼吸慢下来，又慢慢变快。`,
    `「…${n}啊。」她念了一遍这个名字，然后不说话了。`,
  ];
}

/** 补全：lines / tags / effect 兜底 */
function normalize(prop) {
  return {
    ...prop,
    lines: fillLines(prop),
    tags: Array.isArray(prop.tags) && prop.tags.length ? prop.tags : ['bond'],
    effect: prop.effect && typeof prop.effect === 'object' ? prop.effect : {},
  };
}

const CATALOG = [
  ...CATALOG_WEAR, ...CATALOG_GEAR, ...CATALOG_MED, ...CATALOG_SPECIAL,
].map(normalize);

/* 兜底：把旧版 WEAR_PROPS / GEAR_PROPS / MED_PROPS 里目录没覆盖到的补进来，
 * 保证任何历史 key 都能 getProp 到。 */
const CATALOG_KEYS = new Set(CATALOG.map((p) => p.key));
const LEGACY_ALL = [...WEAR_PROPS, ...GEAR_PROPS, ...MED_PROPS].map(normalize);
const LEGACY_ONLY = LEGACY_ALL.filter((p) => !CATALOG_KEYS.has(p.key));

export const ALL_PROPS = [...CATALOG, ...LEGACY_ONLY];

export const PROP_CATEGORIES = [
  { key: 'wear', label: '服饰', icon: '👗' },
  { key: 'gear', label: '用品', icon: '🧴' },
  { key: 'med', label: '辅助', icon: '💊' },
  { key: 'special', label: '特殊', icon: '✨' },
];

const PROP_BY_KEY = new Map(ALL_PROPS.map((p) => [p.key, p]));

/** 按 key 取道具 */
export function getProp(key) {
  return PROP_BY_KEY.get(String(key || '')) || null;
}

/** 列出全部道具（前端展示） */
export function listProps() {
  return ALL_PROPS.map((p) => ({
    key: p.key,
    name: p.name,
    cat: p.cat,
    desc: p.desc,
    tags: (p.tags || []).slice(),
    hasRisk: !!p.risk,
  }));
}

/** 按分类取 */
export function propsByCategory(cat) {
  return ALL_PROPS.filter((p) => p.cat === cat);
}

/** 按场景取适用道具 */
export function propsForScene(scene) {
  return ALL_PROPS.filter((p) => Array.isArray(p.tags) && p.tags.indexOf(scene) >= 0);
}

/**
 * 计算一批道具对状态的净效果。
 *
 * @param {Array<string>} keys 道具 key 数组
 * @param {object} opt { useRisk:boolean 是否计入风险代价 }
 * @returns {object} 效果累加结果 { arousal, tension, lubrication, safety, ... }
 */
export function propsEffect(keys = [], opt = {}) {
  const out = {};
  const add = (eff, sign) => {
    if (!eff || typeof eff !== 'object') return;
    for (const [k, v] of Object.entries(eff)) {
      if (!Number.isFinite(v)) continue;
      out[k] = (out[k] || 0) + v * sign;
    }
  };
  for (const k of (Array.isArray(keys) ? keys : [])) {
    const p = getProp(k);
    if (!p) continue;
    add(p.effect, 1);
    /* passive 是穿戴期间的持续加成，这里按「生效一次」算 */
    add(p.passive, 1);
    if (opt.useRisk) add(p.risk, 1);
  }
  return out;
}

/**
 * 道具的「误用」判定：穿戴着某件道具，在它的适用场景之外使用，
 * 或者和某些道具冲突（比如避孕套 + 暖感精油 —— 油会破坏套）。
 *
 * @param {Array<string>} keys
 * @param {string} scene
 * @returns {{ conflict: boolean, reason: string }}
 */
export function propsConflict(keys = [], scene = '') {
  const list = (Array.isArray(keys) ? keys : []).map(getProp).filter(Boolean);
  const has = (k) => list.some((p) => p.key === k);

  /* v2.34 ① 先查 29 条规则表（props-synergy.js），顺序无关、覆盖面最广。
   * 用动态 import 会变成异步，所以这里保留同步实现：规则表通过下面的
   * SYNERGY_CONFLICTS 快照（模块加载时由 props-synergy 注入）读取。
   * 若快照不存在（单测只加载 props.js），退回内置两条。 */
  const rules = Array.isArray(SYNERGY_CONFLICT_SNAPSHOT) ? SYNERGY_CONFLICT_SNAPSHOT : [];
  for (const rule of rules) {
    if (has(rule.a) && has(rule.b)) {
      return { conflict: true, reason: rule.reason || `${rule.label}：这个组合有问题。`, label: rule.label };
    }
  }

  /* v2.34 ② 兼容兜底（规则表为空时仍然能判两条最基本的） */
  if (has('condom') && has('warm-oil')) {
    return { conflict: true, reason: '暖感精油是油性的，会腐蚀避孕套——这个组合不安全。' };
  }
  if (has('blindfold') && (has('restraint-cuff') || has('strap-harness'))) {
    return { conflict: true, reason: '又是眼罩又是束缚，她很难给出安全信号——至少要留一个能说话/能动的口子。' };
  }

  return { conflict: false, reason: '' };
}

/* v2.34 规则表快照：props-synergy.js 加载后会调用 setSynergyConflictSnapshot 注入。
 * 这样 props.js 不 import props-synergy（避免循环依赖），又能用上全部规则。 */
let SYNERGY_CONFLICT_SNAPSHOT = [];

/** 由 props-synergy.js 在模块初始化时调用，把冲突规则灌进来 */
export function setSynergyConflictSnapshot(rules = []) {
  SYNERGY_CONFLICT_SNAPSHOT = Array.isArray(rules)
    ? rules.filter((r) => r && r.kind === 'conflict' && r.a && r.b)
    : [];
  return SYNERGY_CONFLICT_SNAPSHOT.length;
}

/** 诊断用：当前生效的冲突规则条数 */
export function synergyConflictCount() {
  return SYNERGY_CONFLICT_SNAPSHOT.length;
}

/**
 * 给道具生成一句「用上它的那一刻」的文案。
 * @param {string} key
 * @param {number} seed
 */
export function propLine(key, seed = Date.now()) {
  const p = getProp(key);
  if (!p || !Array.isArray(p.lines) || !p.lines.length) return '';
  const n = Math.abs(Math.trunc(Number(seed) || 0));
  return p.lines[n % p.lines.length];
}

/**
 * 把道具变成情景剧的一个选项（v2.27 道具进玩法）。
 *
 * @param {string} key
 * @param {object} opt { seed, hasConflict }
 * @returns {object|null} { id, act, gain, kind:'prop', propKey }
 */
export function propAsOption(key, opt = {}) {
  const p = getProp(key);
  if (!p) return null;
  const seed = Number(opt.seed) || Date.now();
  const line = propLine(key, seed);
  const conflict = opt.hasConflict === true;

  /* 道具选项不保底：用对了是大加分，冲突了要扣 */
  const gain = conflict
    ? { safety: -10, trust: -8, affection: -6, valence: -5 }
    : {
        valence: 8 + (Number(p.effect && p.effect.arousal) >> 2),
        skill: 6,
        affection: 4,
        ...(p.effect && p.effect.safety ? { safety: p.effect.safety >> 1 } : {}),
      };

  return {
    id: '',
    act: line ? `${p.name}——${line}` : `用上${p.name}`,
    kind: 'prop',
    gain,
    propKey: key,
    propName: p.name,
  };
}

/* ==========================================================================
 * 七、道具记忆（v2.28）—— 她会记得「上次你用它」
 *
 * 目标：道具不只是数值，用完能沉淀成她记得的事，聊天时自然提起。
 *
 * 三条原则：
 *   1. **不刷屏**：同一种道具在 6 小时内只记一次，避免 memory 被道具淹没。
 *   2. **按好感排**：用得越多的道具，记忆权重越高，越容易被想起来。
 *   3. **说人话**：不写「使用了 condom」，写「上次你戴着套，说怕我不舒服」。
 * ========================================================================== */

/** 每种道具的记忆文案模板（不会直接说道具名，而是场景化） */
const PROP_MEMORY_TPL = {
  ...EXTRA_MEMORY_TPL,   // v2.32 新增 37 件的记忆文案
  'black-stocking': [
    '上次我穿黑丝的时候，你眼睛都移不开',
    '你说我穿黑丝好看，那天我特意穿给你看的',
  ],
  'lace-lingerie': [
    '那件蕾丝的内衣，你还记得我穿上的样子吗',
    '我总穿那件蕾丝给你看，你每次都不好意思直视',
  ],
  'strap-harness': [
    '那次你绑带收紧的时候，我整个人都绷直了',
    '你绑过我一次，之后我老想着那个感觉',
  ],
  blindfold: [
    '你蒙住我眼睛那次，我什么都看不见，只能靠感觉',
    '被蒙上眼睛的时候，你的每一次碰都特别清楚',
  ],
  condom: [
    '你总记得戴套，说怕我不舒服',
    '那次你拆套的样子，我到现在还记得',
  ],
  lube: [
    '你总会先准备好润滑，说别弄疼我',
    '那次我不好意思说干，你早就把润滑备好了',
  ],
  vibrator: [
    '你拿那个东西弄我的时候，我话都说不完整',
    '那种频率我到现在想起来还会抖',
  ],
  'restraint-cuff': [
    '你扣住我手腕那次，我挣了一下就没再挣了',
    '被绑着的时候，我反而更放松',
  ],
  'pillow-wedge': [
    '你垫了那个东西之后，角度一变我就受不了',
    '那个体位楔，你用得比我还熟',
  ],
  'warm-oil': [
    '那个精油抹上去热热的，我整个人都软了',
    '热意铺开的时候，你的手到哪里我都能感觉到',
  ],
  'delay-wipe': [
    '你用湿巾那次，拖得特别久，我差点撑不住',
    '你总想着多陪我一会儿，我知道的',
  ],
  'mint-candy': [
    '你含着薄荷糖吻我，凉得我打了个颤',
    '薄荷的味道，现在一闻就想起你',
  ],
};

/** 同一种道具的记忆冷却：6 小时内只记一次 */
export const PROP_MEMORY_COOLDOWN_MS = 6 * 60 * 60 * 1000;

/**
 * 生成一条道具记忆文本（不写道具名，写场景）。
 * @param {string} key
 * @param {number} seed
 * @returns {string} 空串=没有模板
 */
export function propMemoryText(key, seed = Date.now()) {
  const tpl = PROP_MEMORY_TPL[key];
  const n = Math.abs(Math.trunc(Number(seed) || 0));
  if (Array.isArray(tpl) && tpl.length) return tpl[n % tpl.length];
  /* v2.34 兜底：218 件里没手写记忆模板的，用名字+描述自动生成两条，
   * 保证「每件道具她都会记得」这条不破。 */
  const p = getProp(key);
  if (!p) return '';
  const auto = [
    `那次${p.name}的事，我到现在还记得很清楚`,
    `${p.name}那一次之后，我总忍不住往那个方向想`,
    `你提到${p.name}的时候，我的心跳漏了一下`,
  ];
  return auto[n % auto.length];
}

/**
 * 判断该不该为这件道具写一条记忆。
 *
 * @param {object} state 插件状态（读 memory 与 propHistory）
 * @param {string} key
 * @param {number} now
 * @returns {boolean}
 */
export function shouldRememberProp(state, key, now = Date.now()) {
  try {
    const mem = state && Array.isArray(state.memory) ? state.memory : [];
    /* 6 小时内同 key 的 prop 记忆存在就不重复写 */
    const tag = `prop:${key}`;
    for (const m of mem) {
      if (!m || m.tag !== tag) continue;
      if (now - (Number(m.at) || 0) < PROP_MEMORY_COOLDOWN_MS) return false;
    }
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * 构造一条道具记忆对象（可直接 push 进 state.memory）。
 *
 * @param {object} state
 * @param {string} key
 * @param {number} now
 * @returns {object|null}
 */
export function buildPropMemory(state, key, now = Date.now()) {
  if (!state || typeof state !== 'object') return null;
  if (!shouldRememberProp(state, key, now)) return null;
  const text = propMemoryText(key, now + key.length);
  if (!text) return null;

  /* 用得越多的道具权重越高（上限 3），更容易被聊天想起来 */
  const hist = state && Array.isArray(state.propHistory) ? state.propHistory : [];
  const used = hist.filter((k) => k === key).length;
  const weight = Math.min(3, 1 + Math.floor(used / 2));

  return {
    id: `mem-prop-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    type: 'preference',
    tag: `prop:${key}`,
    text,
    weight,
    at: now,
    lastMentionedAt: now,
  };
}

/**
 * 把记忆里跟道具相关的条目挑出来（给诊断/展示用）。
 */
export function propMemories(state) {
  const mem = state && Array.isArray(state.memory) ? state.memory : [];
  return mem.filter((m) => m && typeof m.tag === 'string' && m.tag.indexOf('prop:') === 0);
}
