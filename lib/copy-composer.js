/**
 * lib/copy-composer.js —— v2.5 组合式文案生成器（v2：修饰配版）
 *
 * 第一版的教训：把「主体 × 动作」全排列，结果出来一堆语病 ——
 *   「她的声音整个人软下来」（声音不会软下来）
 *   「她的身体身体弓起来」（重复词）
 *   「她的手指开始说不出完整的话」（手指不会说话）
 *
 * 修正思路：
 *   **不是全排列，是「成句单元」× 「修饰」× 「声音」× 「尾巴」**
 *   每一句的主体+动作是**预配好的一整块**（保证语义通顺），
 *   只在「细节」「声音」「尾巴」三个维度做组合。
 *
 *   组合数：成句单元(约 60) × 细节(24) × 声音(24) × 尾巴(13，含空)
 *         ≈ 60 × 24 × 24 × 13 ≈ 449,000
 *   而且每句都通顺。
 *
 * v2.21：接上知识库（lib/kb-link.js）。她学到的东西能变成她嘴里的话。
 *   关键不是「每条都带知识点」（那样像在背书），而是按概率掺：
 *   1 条知识 40% / 2 条知识 55% 才追加一句，且最多只追加一句。
 *   不传 kb 时走的还是原来那条路径，输出一字不差（向后兼容）。
 */

import { recommendFor, recommendSpeakable, itemsOfScene, speakableItems, getItem } from './kb-link.js';

/* ==========================================================================
 * 一、成句单元 —— 主语 + 动作已经配好，保证通顺
 * ========================================================================== */

const CLAUSES = {
  low: [
    // 她的反应（温和）
    '她慢慢放松下来',
    '她轻轻抬起腰去迎合',
    '她不自觉地跟着你的节奏动',
    '她抓紧了床单',
    '她把脸埋进枕头里',
    '她小声哼了一下',
    '她缩了一下又贴回来',
    '她咬着下唇忍着不出声',
    '她把腿缠得更紧',
    '她仰起头喘了口气',
    '她的呼吸变得又浅又快',
    '她的腰一点点软下去',
    // 里面的感觉
    '她被撑得轻轻吸了口气',
    '里面又热又软，一寸寸裹上来',
    '每一次进入都被吸着不肯放',
    '润滑顺着根部滑下来',
    '黏腻的水声，一下一下',
    '大腿内侧一片湿亮',
    '她的小腹绷紧了又松开',
    '她下意识地绞紧了一下',
  ],
  mid: [
    '她开始说不出完整的话',
    '她整个人软下来',
    '她一阵阵地收缩',
    '她抖得停不下来',
    '她指甲掐进你的手臂',
    '她的腰塌下去又被捞回来',
    '她被顶得往前移',
    '她的声音开始发颤',
    '她的手指在你背上乱抓',
    '她的呼吸乱得没有节奏',
    '她的眼神开始散',
    '她开始胡乱摇头',
    '她的腿已经夹不住了',
    '她仰起脖子，喉结动了动',
    '她抓着床单，指节全白',
    '里面绞得又急又乱',
    '黏液被带出来，蹭在贴合处',
    '内壁一绞一松，一绞一松',
    '汗顺着她的锁骨渗出来',
    '每一次撞到底，她都溢出一声',
  ],
  high: [
    '她整个人绷成一张弓',
    '她彻底失声只剩气声',
    '她哭出来却还在迎合',
    '她的话被撞得支离破碎',
    '她连叫都叫不完整',
    '她身体弓起来又塌下去',
    '她死死咬着不肯松口',
    '她的眼神完全散了',
    '她一阵接一阵地痉挛',
    '她软成一滩使不上力',
    '她整个人被抛起来又落回去',
    '她被顶得连位置都守不住',
    '她的指甲深深陷进你后背',
    '她嗓子都喊哑了也没停',
    '里面绞得你几乎动不了',
    '每一次收缩都比上次更剧烈',
    '黏液多得来不及流，堆成一层白沫',
    '里面热得像要化开',
    '又烫又紧，像要把你吞进去',
    '绞得人头皮发紧',
  ],
};

/* ==========================================================================
 * 二、细节 —— 跟在成句单元后面，做「，xxx」
 * ========================================================================== */

const DETAIL = {
  low: [
    '一层薄汗覆在皮肤上',
    '皮肤泛起淡淡的粉',
    '被子被蹭到一边',
    '床单上留下浅浅的褶子',
    '她的耳根烧得通红',
    '水声在安静的房间里格外清楚',
  ],
  mid: [
    '一层细汗顺着锁骨滑下去',
    '她的大腿根溅上了一些',
    '床单被她攥出了一团褶',
    '她的嘴唇被自己咬出了印子',
    '她的皮肤烫得像发烧',
    '空气里全是两个人混在一起的气味',
  ],  high: [
    '汗顺着她的太阳穴流进头发里',
    '她的眼泪糊了满脸，自己都没察觉',
    '床单被扯得皱成一团',
    '她的喉咙里滚出闷闷的呜咽',
    '整个人像从水里捞出来一样湿',
    '她的手指抠着床沿，不肯松',
  ],
};

/* ==========================================================================
 * 三、声音 —— 她说的话
 * ========================================================================== */

const VOICE = {
  low: [
    '「嗯…」',
    '「还要…」',
    '「你慢一点…」',
    '「…就这样…」',
    '「好舒服…」',
    '「别停…」',
  ],
  mid: [
    '「我不行了…」',
    '「太深了…」',
    '「不、不行…」',
    '「你别看我…」',
    '「还要…」',
    '「…停一下…」',
    '「求你了…」',
    '「快点…」',
  ],
  high: [
    '「不行了不行了…」',
    '「你碰到那里了…」',
    '「我恨你…」',
    '「不要了…真的不要了…」',
    '「给你…都给你…」',
    '「我快到了…」',
    '「抱紧我…」',
    '「…别离开…」',
  ],
};

/* ==========================================================================
 * 四、尾巴 —— 挂在最后，作为独立短句
 * ========================================================================== */

const TAIL = {
  low: [
    '她的手在你背上慢慢划。',
    '床单被攥出了褶子。',
    '她耳根一直红着。',
    '水声轻轻响着。',
  ],
  mid: [
    '她的眼泪挂在睫毛上晃。',
    '腰窝一下一下地陷下去。',
    '指甲在你后背留下浅红的印子。',
    '呼吸撞在彼此颈侧。',
  ],
  high: [
    '很久之后她才动了一下。',
    '她的手指终于松开了。',
    '她整个人塌在被子里。',
    '空气里只剩喘气声。',
  ],
};

/* ==========================================================================
 * 五、模板 —— 如何把四块拼起来
 * ========================================================================== */

const TEMPLATES = {
  low: [
    '{c}，{d}。',
    '{c}。{v}',
    '{c}，{d}。{v}',
    '{c}。{v}{t}',
    '{d}——{c}。',
    '{c}，{v}{t}',
    '{c}，{d}，{v}',
  ],
  mid: [
    '{c}，{d}。',
    '{c}。{v}',
    '{c}，{d}。{v}{t}',
    '{d}——{c}。{v}',
    '{v}{c}。',
    '{c}。{t}',
    '{d}，{c}，{v}',
  ],
  high: [
    '{c}，{d}。',
    '{c}。{v}',
    '{d}——{c}。',
    '{c}，{d}。{v}{t}',
    '{v}{c}。',
    '{c}。{t}',
    '{v}',
  ],
};

const TAIL_CHANCE = 0.35;

/* ==========================================================================
 * 六、生成
 * ========================================================================== */

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const recent = [];
const RECENT_MAX = 30;
/** v2.5.1: 声音单独去重 —— 整句去重不够，因为句子不同但声音可能重复 */
const recentVoice = [];
const RECENT_VOICE_MAX = 8;
/** 成句单元也要去重，避免同一段里连着说同一件事 */
const recentClause = [];
const RECENT_CLAUSE_MAX = 10;

function remember(t) { recent.push(t); if (recent.length > RECENT_MAX) recent.shift(); }
function isRecent(t) { return recent.indexOf(t) >= 0; }

function pickFresh(arr, recentArr, maxLen) {
  for (let i = 0; i < 6; i += 1) {
    const v = pick(arr);
    if (recentArr.indexOf(v) < 0) {
      recentArr.push(v);
      if (recentArr.length > maxLen) recentArr.shift();
      return v;
    }
  }
  const v = pick(arr);
  recentArr.push(v);
  if (recentArr.length > maxLen) recentArr.shift();
  return v;
}

/**
 * 生成一句。
 * @param {string} bucket low | mid | high
 * @param {object} opt { allowTail, allowVoice }
 */
export function composeSentence(bucket = 'mid', opt = {}) {
  const b = TEMPLATES[bucket] ? bucket : 'mid';
  const allowTail = opt.allowTail !== false;
  const allowVoice = opt.allowVoice !== false;

  const build = () => {
    let tpl = pick(TEMPLATES[b]);
    // 不允许声音时，换一个不含 {v} 的模板
    if (!allowVoice) {
      const noVoice = TEMPLATES[b].filter((t) => t.indexOf('{v}') < 0);
      if (noVoice.length) tpl = pick(noVoice);
    }

    const clause = pickFresh(CLAUSES[b], recentClause, RECENT_CLAUSE_MAX);
    const detail = pick(DETAIL[b]);
    const voice = pickFresh(VOICE[b], recentVoice, RECENT_VOICE_MAX);
    const tail = (allowTail && Math.random() < TAIL_CHANCE) ? pick(TAIL[b]) : '';

    let text = tpl
      .replace('{c}', clause)
      .replace('{d}', detail)
      .replace('{v}', voice)
      .replace('{t}', tail);

    // 清掉空尾巴导致的多余空白
    text = text.replace(/\s+/g, ' ').trim();
    return text;
  };

  for (let i = 0; i < 8; i += 1) {
    const t = build();
    if (!isRecent(t)) { remember(t); return t; }
  }
  const t = build();
  remember(t);
  return t;
}

/** 按压力值生成（对外主入口）。 */
export function composeByPressure(pressure = 1, opt = {}) {
  const p = Math.max(0, Math.min(2, Number(pressure) || 1));
  const bucket = p >= 1.35 ? 'high' : p >= 1.0 ? 'mid' : 'low';
  return { text: composeSentence(bucket, opt), bucket };
}

/** 组合数统计。 */
export function combinationStats() {
  const out = {};
  let grand = 0;
  for (const b of ['low', 'mid', 'high']) {
    const c = CLAUSES[b].length;
    const d = DETAIL[b].length;
    const v = VOICE[b].length;
    const t = TAIL[b].length + 1;
    const tpl = TEMPLATES[b].length;
    // 保守：每个模板的有效组合（含 tail 有/无）
    const total = c * d * v * t * tpl;
    out[b] = { clauses: c, details: d, voices: v, tails: t, templates: tpl, total };
    grand += total;
  }
  out.grand = grand;
  return out;
}

/** 清空去重记录（测试用）。 */
export function resetRecent() { recent.length = 0; }

/** 暴露内部表给测试。 */
export const _internal = { CLAUSES, DETAIL, VOICE, TAIL, TEMPLATES };

/* ==========================================================================
 * 七、v2.5.1 洗澡 / 喂养的组合生成
 * ========================================================================== */

/** 洗澡：按水温分三档，每档 20 成句 × 6 细节 × 5 尾巴 */
const BATH_CLAUSES = {
  cold: [
    '水一放出来就是凉的，她倒抽一口气',
    '冷得她整个人一缩，肩膀耸起来',
    '皮肤上立刻起了一层细小的颗粒',
    '她咬着牙，一点一点把脚放进去',
    '冷得她牙关都在轻轻打颤',
    '她飞快地泼了点水到脸上',
    '手臂上全是鸡皮疙瘩',
    '她抱着自己的肩膀，慢慢蹲下去',
    '凉意从脚踝一路窜上来',
    '她打了个激灵，随即笑出声',
    '冷水激得她一激灵，脑子全清了',
    '她小口小口地吸气，让自己适应',
    '水漫过腿的时候她抖了一下',
    '她扶着浴缸边，慢慢把身子沉进去',
    '适应之后，凉意反而变得舒服',
    '她长长地吐出一口气',
    '她靠着缸壁，眼睛半闭',
    '她用手把水捧起来往脸上拍',
    '水珠顺着她的手臂滑下去',
    '她整个人都缩成了一小团',
  ],
  warm: [
    '温水漫过她腰的时候，她轻轻叹了口气',
    '水汽慢慢升起来，镜子上起了雾',
    '她把手浸进去试了试，然后慢慢坐下去',
    '肩膀一点点松开了',
    '她把头往后靠在浴缸边上',
    '她的呼吸变得又长又慢',
    '热水把她整个人泡得软软的',
    '她闭着眼，睫毛上挂着水汽',
    '水面轻轻晃着，映着灯光',
    '她用手心舀水，慢慢淋在肩上',
    '她舒服得眯起了眼睛',
    '僵了几天的肩背终于松了',
    '她把自己的腿曲起来抱住',
    '水波一圈圈荡开',
    '她小声哼着什么调子',
    '她把脸埋进水里又抬起来',
    '热气把她蒸得脸颊红红的',
    '她靠在边上，一动不动',
    '她伸手拨了拨浮在水面的泡沫',
    '她整个人都松散下来',
  ],
  hot: [
    '热水一碰到皮肤，她倒抽一口气',
    '热气一下就冲上脸，脸颊立刻红了',
    '她花了好一会儿才适应这个温度',
    '皮肤被烫得发红',
    '她慢慢往下坐，每进一寸都要缓一下',
    '全身泡进去之后，僵着的腰终于松开',
    '骨头像化在水里',
    '她呼出来的气都是热的',
    '额头很快渗出汗来',
    '她仰头靠在边上，喉咙里溢出一声',
    '热得她有点晕，扶着缸边缓了缓',
    '整个人软得像没骨头',
    '她把手贴在自己发烫的脸上',
    '水汽把她的头发打湿了几缕',
    '她闭着眼，呼吸又深又慢',
    '热气熏得她眼皮发沉',
    '她把自己往水里沉了沉',
    '蒸汽在空气里翻涌',
    '她泡得连手指都皱了',
    '她慢慢滑下去，只剩脸露在外面',
  ],
};

const BATH_DETAIL = {
  cold: ['浴室里全是水声', '瓷砖凉得刺骨', '她呼出的气还是热的', '水花溅到地上', '她的嘴唇有点发白', '空气里带着凉意'],
  warm: ['水汽把镜子糊住了', '泡沫浮在水面上', '水声很轻', '浴室里雾蒙蒙的', '她头发有点湿', '空气暖暖的'],
  hot: ['热气把整个浴室填满', '镜子完全看不见了', '水面上飘着雾', '她的皮肤泛着红', '汗顺着她的锁骨滑下去', '空气烫得吸进去都发烫'],
};

const BATH_TAIL = {
  cold: ['她哆嗦着笑了一下。', '水凉得很干净。', '她把自己抱得更紧了。'],
  warm: ['她舒服得不想起来。', '水声轻轻响着。', '她泡得很安心。'],
  hot: ['她泡得有点犯困了。', '她整个人都是软的。', '热气还在往上冒。'],
};

const BATH_TEMPLATES = [
  '{c}，{d}。',
  '{c}。{t}',
  '{d}——{c}。',
  '{c}，{d}。{t}',
  '{c}。',
];

const BATH_TAIL_CHANCE = 0.3;

/** 洗澡模式的去重记录 */
const bathRecent = [];
const bathClauseRecent = [];

/**
 * 生成一句洗澡文案。
 * @param {string} temp cold | warm | hot
 */
export function composeBath(temp = 'warm') {
  const t = BATH_CLAUSES[temp] ? temp : 'warm';
  const build = () => {
    const tpl = BATH_TEMPLATES[Math.floor(Math.random() * BATH_TEMPLATES.length)];
    const clause = pickFreshLocal(BATH_CLAUSES[t], bathClauseRecent, 8);
    const detail = BATH_DETAIL[t][Math.floor(Math.random() * BATH_DETAIL[t].length)];
    const tail = Math.random() < BATH_TAIL_CHANCE
      ? BATH_TAIL[t][Math.floor(Math.random() * BATH_TAIL[t].length)]
      : '';
    return tpl.replace('{c}', clause).replace('{d}', detail).replace('{t}', tail)
      .replace(/\s+/g, ' ').trim();
  };
  for (let i = 0; i < 6; i += 1) {
    const t2 = build();
    if (bathRecent.indexOf(t2) < 0) {
      bathRecent.push(t2);
      if (bathRecent.length > 24) bathRecent.shift();
      return t2;
    }
  }
  return build();
}

/** 通用去重取（本地版，避免和外层的重复定义冲突） */
function pickFreshLocal(arr, recentArr, maxLen) {
  for (let i = 0; i < 6; i += 1) {
    const v = arr[Math.floor(Math.random() * arr.length)];
    if (recentArr.indexOf(v) < 0) {
      recentArr.push(v);
      if (recentArr.length > maxLen) recentArr.shift();
      return v;
    }
  }
  return arr[Math.floor(Math.random() * arr.length)];
}

/* ==========================================================================
 * 八、喂养的组合生成
 * ========================================================================== */

const FEED_CLAUSES = [
  '她含住了，慢慢咽下去',
  '她的喉咙动了一下',
  '她抬眼看你，嘴唇是湿的',
  '她被呛了一下，眼睛有点红',
  '她小口小口地抿着',
  '她舔了舔嘴角',
  '她含着不放，用舌尖顶了顶',
  '她把脸埋得更低',
  '她的呼吸有点乱',
  '她抓着你手臂不肯松',
  '她一边咽一边看你',
  '她的睫毛颤了颤',
  '她含得很深，腮帮子鼓起来',
  '她咽下去之后长长地喘了口气',
  '她用嘴唇抿住，怕漏出来',
  '她的手指收紧了一下',
  '她把头往后仰',
  '她皱着眉又松开',
  '她咽得很慢，每口都要歇一下',
  '她含着，喉咙里滚出一声',
];

const FEED_DETAIL = [
  '嘴角挂着一点',
  '已经咽下去大半',
  '空气里有淡淡的腥气',
  '她鼻息很重',
  '她的嘴唇被撑得发红',
  '有几点溅在嘴角',
];

const FEED_TAIL = [
  '「还要。」她抬起头。',
  '她没说话，只是把嘴张得更大。',
  '「太多了…」但她没退开。',
  '她把手放在自己肚子上。',
  '「已经饱了…」',
];

const FEED_TEMPLATES = [
  '{c}，{d}。',
  '{c}。{t}',
  '{c}，{d}。{t}',
  '{c}。',
];

const FEED_TAIL_CHANCE = 0.4;
const feedRecent = [];
const feedClauseRecent = [];

/** 生成一句喂养文案。 */
export function composeFeed() {
  const build = () => {
    const tpl = FEED_TEMPLATES[Math.floor(Math.random() * FEED_TEMPLATES.length)];
    const clause = pickFreshLocal(FEED_CLAUSES, feedClauseRecent, 8);
    const detail = FEED_DETAIL[Math.floor(Math.random() * FEED_DETAIL.length)];
    const tail = Math.random() < FEED_TAIL_CHANCE
      ? FEED_TAIL[Math.floor(Math.random() * FEED_TAIL.length)]
      : '';
    return tpl.replace('{c}', clause).replace('{d}', detail).replace('{t}', tail)
      .replace(/\s+/g, ' ').trim();
  };
  for (let i = 0; i < 6; i += 1) {
    const t = build();
    if (feedRecent.indexOf(t) < 0) {
      feedRecent.push(t);
      if (feedRecent.length > 24) feedRecent.shift();
      return t;
    }
  }
  return build();
}

/** 洗澡/喂养组合数统计。 */
export function extraStats() {
  const bath = {};
  let bathTotal = 0;
  for (const t of ['cold', 'warm', 'hot']) {
    const n = BATH_CLAUSES[t].length * BATH_DETAIL[t].length * (BATH_TAIL[t].length + 1) * BATH_TEMPLATES.length;
    bath[t] = n;
    bathTotal += n;
  }
  const feed = FEED_CLAUSES.length * FEED_DETAIL.length * (FEED_TAIL.length + 1) * FEED_TEMPLATES.length;
  return { bath, bathTotal, feed };
}

/* ==========================================================================
 * 九、v2.5.2 记忆注入 —— 让句子能提到「她记得的事」
 *
 * 为什么：现在所有句子都是「当下发生了什么」，跟她之前说过什么毫无关系。
 * 她会记得你的偏好、你的承诺、你怕什么 —— 这些应该在过程中被提起。
 *
 * 做法：
 *   1. 从 state.memory 里挑 1 条高权重的（避免每次都同一条）
 *   2. 按记忆类型套进预设句式
 *   3. 只在 18% 概率下附加，不打断主句
 * ========================================================================== */

/** 记忆引用句式：按类型分 */
const MEMORY_REFS = {
  preference: [
    '她记得你说过喜欢这样。',
    '「你不是说…最喜欢这个吗。」',
    '她想起你以前的偏好，照着做。',
  ],
  promise: [
    '她记得你答应过的事。',
    '「你说过不会再这样的。」',
    '她想起那个承诺，眼神软了一下。',
  ],
  fact: [
    '她记得关于你的那件事。',
    '她忽然想起什么，动作变了变。',
    '有些细节她一直记着。',
  ],
  emotion: [
    '她记得那天你的情绪。',
    '她想起那时候的你。',
    '那些话她一直没忘。',
  ],
};

const MEMORY_CHANCE = 0.18;

/** 已引用过的记忆 id，避免连续引用同一条 */
const recentMemoryIds = [];

/**
 * 从记忆里挑一条，生成一句引用。
 * @param {Array} memory state.memory
 * @returns {string} 引用句，或空串
 */
export function composeMemoryRef(memory) {
  if (!Array.isArray(memory) || memory.length === 0) return '';
  if (Math.random() >= MEMORY_CHANCE) return '';

  // 按权重排序，取前 12 条里随机挑（权重高的更容易被想起）
  const sorted = memory
    .filter((m) => m && m.text && m.type)
    .sort((a, b) => (Number(b.weight) || 0) - (Number(a.weight) || 0))
    .slice(0, 12);
  if (!sorted.length) return '';

  // 避开最近引用过的
  const pool = sorted.filter((m) => recentMemoryIds.indexOf(m.id) < 0);
  const cand = (pool.length ? pool : sorted)[Math.floor(Math.random() * (pool.length || sorted.length))];
  if (!cand) return '';

  recentMemoryIds.push(cand.id);
  if (recentMemoryIds.length > 6) recentMemoryIds.shift();

  const refs = MEMORY_REFS[cand.type] || MEMORY_REFS.fact;
  return refs[Math.floor(Math.random() * refs.length)];
}

/**
 * 带记忆的组合生成（对外主入口）。
 * @param {string} bucket low | mid | high
 * @param {Array} memory state.memory
 */
export function composeWithMemory(bucket = 'mid', memory = []) {
  const base = composeSentence(bucket);
  const ref = composeMemoryRef(memory);
  return ref ? `${base}${ref}` : base;
}

/** 清空记忆引用记录（测试用）。 */
export function resetMemoryRefs() { recentMemoryIds.length = 0; }

/* ==========================================================================
 * 十、v2.5.2 文风三档 —— subtle 含蓄 / direct 直白 / blunt 粗俗
 *
 * 设计：
 *   direct 就是现有的词表（默认档，不动）。
 *   subtle 和 blunt 各自维护一套 **替换词**，换掉最露骨/最含蓄的部分。
 *
 * 做法：不改原词表，用一个「风格过滤器」在生成后做关键词替换。
 *   这样三档共享同一套语法结构，只在词汇层面分流。
 * ========================================================================== */

/** 含蓄档：把露骨词换成委婉说法 */
const SUBTLE_MAP = [
  ['里面', '身体深处'],
  ['内壁', '身体里面'],
  ['穴肉', '身体里面'],
  ['绞', '收缩'],
  ['黏液', '湿意'],
  ['淫水', '湿意'],
  ['穴', '那里'],
  ['射进去', '释放'],
  ['射了进去', '释放了'],
  ['插入', '进入'],
  ['插进去', '进入'],
  ['顶到最里面', '推得很深'],
  ['抽插', '动作'],
  ['呻吟', '低低的声音'],
  ['叫床', '低低的声音'],
  ['屁股', '腰臀'],
  ['大腿根', '腿侧'],
  ['乳头', '胸前'],
  ['射', '释放'],
];

/** 粗俗档：把委婉词换成更直接的说法，并把整句改得更脏 */
const BLUNT_MAP = [
  ['身体深处', '穴里'],
  ['她的身体', '她'],
  ['释放', '射进去'],
  ['那里', '穴'],
  ['湿意', '淫水'],
  ['低低的声音', '浪叫'],
  ['低沉的声音', '浪叫'],
  ['进入', '插进去'],
  ['动作', '抽插'],
  ['腰臀', '屁股'],
  ['收缩', '绞'],
  ['推得很深', '顶到最里面'],
  ['体液', '淫水'],
  ['呼吸变得又浅又快', '喘得跟要断气一样'],
  ['她的呼吸乱得没有节奏', '她喘得乱七八糟'],
  ['她的声音开始发颤', '她的叫床声开始发抖'],
  ['她开始说不出完整的话', '她只剩下叫'],
  ['她的眼神完全散了', '她被干得眼神都散了'],
  ['里面又热又软', '穴里又热又软'],
  ['里面热得像要化开', '穴里热得像要化开'],
  ['里面绞得', '穴里绞得'],
  ['内壁', '穴肉'],
  ['黏液', '淫水'],
  ['大腿内侧一片湿亮', '大腿根全是淫水在淌'],
  ['大腿根溅上了一些', '大腿根溅得全是'],
];

/** 给一句话套上风格。 */
export function applyStyle(text, style = 'direct') {
  if (!text || typeof text !== 'string') return text;
  const s = ['subtle', 'direct', 'blunt'].includes(style) ? style : 'direct';
  if (s === 'direct') return text;

  const map = s === 'subtle' ? SUBTLE_MAP : BLUNT_MAP;
  let out = text;
  for (const [from, to] of map) {
    if (from) out = out.split(from).join(to);
  }
  return out;
}

/**
 * 带风格 + 记忆的组合生成（最终对外入口）。
 *
 * v2.21：新增可选 opt.kb —— 知识条目数组（0~2 条）或单个对象。
 *   **不传 kb 时走的是和以前一模一样的路径**（applyStyle(base+记忆)），
 *   一个字符都不变；只有传了 kb 才多一层「按概率追加一句知识」。
 *
 * @param {string} bucket low | mid | high
 * @param {object} opt { memory, style, kb, kbChance }
 */
export function composeStyled(bucket = 'mid', opt = {}) {
  const style = opt.style || 'direct';
  const memory = Array.isArray(opt.memory) ? opt.memory : [];
  const kb = Array.isArray(opt.kb) ? opt.kb : (opt.kb ? [opt.kb] : []);

  // 【向后兼容】没有知识就走老路，产出与 v2.5.2 完全一致
  if (!kb.length) {
    // 先按 direct 生成，再套风格（顺序很重要：风格替换要在记忆拼接之后）
    const base = composeSentence(bucket);
    const ref = composeMemoryRef(memory);
    const full = ref ? `${base}${ref}` : base;
    return applyStyle(full, style);
  }

  const forced = opt.forceKb === true || opt.kbForce === true;
  return composeStyledCore(bucket, { memory, style, kb, kbChance: opt.kbChance, forced });
}

/* ==========================================================================
 * 十一、v2.21 知识注入 —— 把「她学过的东西」变成她嘴里的话
 *
 * 为什么：知识库之前是孤岛，读了只加计数。她读了「宫颈的位置每天都在移动」，
 *         说出来的话应该跟着变，而不是照旧念同一批模板句。
 *
 * 但直接照抄标题就毁了 ——
 *   「宫颈的位置每天都在移动」（这是课本目录，不是人话）
 *
 * 做法：**只取意思，不取原文**。
 *   1. 从标题里提炼一个「话题名词」（去掉书名号/冒号后半/误区前缀）
 *   2. 套进预设句式，让句子是她自己的语气
 *   3. 概率掺入，不是每句都带 —— 每句都带就假了
 * ========================================================================== */

/**
 * 知识引用概率：按「手里有几条候选知识」分档。
 * 1 条 → 40%，2 条 → 55%。不写成「越多越高」的连续函数，是为了让调用方好覆盖。
 */
export const KB_REF_CHANCE = { 1: 0.4, 2: 0.55 };

/** 已引用过的知识 id，避免同一段里反复念同一条 */
const recentKbIds = [];
const RECENT_KB_MAX = 8;

/**
 * 累计引用次数。
 * **不能用 recentKbIds.length 判断「这次有没有插进去」**——
 * 那个数组到 8 就封顶了，之后再 push 长度不变，判断会一直为假。
 */
let kbRefSeq = 0;

/** 清空知识引用记录（测试用）。 */
export function resetKbRefs() {
  recentKbIds.length = 0;
  kbRefSeq = 0;
}

/**
 * 结构助词 —— 标题在这些字前面就是「名词性话题」，后面是解释。
 * 顺序即优先级：先切「的」（定语边界最干净），再切并列词，
 * 最后才用「谓词标记」——而且只认多字标记。
 *
 * 为什么最后一级只认多字：单字谓词会切进复合词里，
 * 「应该同时达到高潮」被「到」切成「应该同时达」就毁了。
 */
const TOPIC_CUTS = [
  ['的'],
  ['与', '和', '及', '跟', '、'],
  ['需要', '应该', '必须', '可以', '如何', '怎么', '为何', '为什么', '是否',
    '哪些', '能否', '怎样', '究竟', '到底', '不成立', '没有', '有无'],
];

/** 评价性后缀 —— 纯名词标题切不动时，剥掉它就得到了「话题」而不是「标题」 */
const TOPIC_SUFFIX = [
  '之争', '的作用', '的重要性', '的意义', '的差异', '的机制', '的原理', '的区别',
  '改变了什么', '是什么', '有哪些', '是怎么回事',
  '机制', '作用', '原理', '效果', '要点', '细节', '方法', '技巧', '真相',
  '结论', '问题', '误区', '分类', '类型', '清单', '对比', '之谜', '简史', '模型',
];

/** 去掉括号补充说明和各类引号：「盆底肌（PC 肌）的作用」→「盆底肌」 */
function stripParens(s) {
  return String(s)
    .replace(/[（(][^）)]{0,30}[）)]/g, '')
    .replace(/[【\[][^】\]]{0,30}[】\]]/g, '')
    .replace(/[「」『』“”"]/g, '')
    .trim();
}

/**
 * 从标题里提炼一个能嵌进句子的「话题名词」。
 * 提炼不出来就返回空串（调用方会退到摘要路线），绝不给半截垃圾。
 *
 * 铁律：**返回的话题一定不等于原始标题全文**，
 * 这样她说出来的话永远不是把标题原样念一遍。
 *
 * 例：
 *   「误区：尺寸决定一切」        → 「尺寸决定一切」
 *   「《素女经》：九法与五征五欲」  → 「素女经」
 *   「宫颈的位置每天都在移动」     → 「宫颈的位置」
 *   「高潮类型之争」              → 「高潮类型」
 *   「盆底肌（PC 肌）的作用」      → 「盆底肌」
 */
/* ==========================================================================
 * v2.21 话题可用性校验
 *
 * 提炼出的话题塞进句式之前，先判断它能不能用。
 * 三类不该用的：
 *   1. 结论型（「勃起功能是心血管健康」）—— 是事实陈述不是话题
 *   2. 语义不完整（「多巴胺奖励」「她想起高潮」）—— 搭配不成立
 *   3. 医学/诊断名词（「性功能障碍」「DSM」）—— 出现在亲密场景里出戏
 * ========================================================================== */

/** 这些词打头的话题，念出来像在念诊断书，不要 */
const TOPIC_BLOCK_PREFIX = [
  '勃起', '早泄', '阳痿', 'ED', '性功能', '性欲低落', '阴道痉挛', '性交疼痛',
  'DSM', '疾病', '障碍', '诊断', '治疗', '药物', '临床', '病',
];

/** 话题里出现这些，说明是结论句而不是名词短语 */
const TOPIC_BLOCK_CONTAINS = [
  '是心血管', '不成立', '没有证据', '并不', '不等于', '不是',
  '其实是', '才是', '往往会', '会导致',
];

/** 这些词结尾，说明切得不到位（少了宾语） */
const TOPIC_BLOCK_SUFFIX = [
  '奖励', '决定', '影响', '改变', '导致', '需要', '应该', '必须',
  '可以', '如何', '怎么', '为什么', '是否', '哪些', '怎样',
];

/** 单独一个抽象词，塞进句式会很空 */
const TOPIC_BLOCK_EXACT = [
  '高潮', '快感', '欲望', '性', '爱', '关系', '身体', '感觉',
  '愉悦', '满足', '兴奋', '唤起',
];

/**
 * 判断提炼出来的话题能不能塞进句式。
 * @param {string} topic
 * @returns {boolean}
 */
function isUsableTopic(topic) {
  const t = String(topic || '').trim();
  if (!t) return false;
  if (t.length < 2) return false;
  if (t.length > 12) return false;   /* 太长的「话题」其实是句子 */

  /* 结论句 */
  for (const kw of TOPIC_BLOCK_CONTAINS) {
    if (t.indexOf(kw) >= 0) return false;
  }
  /* 医学名词 */
  for (const kw of TOPIC_BLOCK_PREFIX) {
    if (t.indexOf(kw) === 0) return false;
  }
  /* 切得不干净 */
  for (const kw of TOPIC_BLOCK_SUFFIX) {
    if (t === kw) return false;
    if (t.endsWith(kw) && t.length - kw.length < 2) return false;
  }
  /* 太抽象的单字词 */
  if (TOPIC_BLOCK_EXACT.indexOf(t) >= 0) return false;

  /* v2.21 伪科学/争议概念：不该被她当作「常识」说出来 */
  const PSEUDO = ['还精补脑', '采阴补阳', '锁精', '固精', '缩阴', '壮阳', '补精'];
  for (const w of PSEUDO) if (t.indexOf(w) >= 0) return false;

  /* v2.21 名词性校验：话题必须是「一个东西」，不能带谓词性成分。
   * 「多巴胺奖励」里的「奖励」是动词，念出来像句子不完整。
   * 判断方法：结尾如果有常见动词/助动词，就不是纯名词。 */
  const VERB_TAIL = /(奖励|刺激|影响|决定|改变|导致|促进|抑制|增加|减少|提升|降低|需要|应该|必须|可以|[是为有要想说做用给让把被])$/;
  if (VERB_TAIL.test(t)) return false;

  /* 时间/频率副词打头，不是话题 */
  if (/^(最|更|很|太|非常|特别|尤其|通常|一般|往往|经常|偶尔|总是|从不)/.test(t)) return false;

  /* v2.22 语义完整性：切「的」之后丢了中心词的情况
   *   「乳房没有统一的敏感地图」→ 切成「乳房没有统一」（残，丢了「图表」）
   * 判定：如果话题以「没有/不是/不能/无法」+ 形容词结尾 → 是被截断的否定短语 */
  if (/(没有|不是|不能|无法|不会|不再)[\u4e00-\u9fa5]{1,3}$/.test(t)) return false;

  /* 以否定词开头且很短 → 「不是越多」这种，是半句 */
  if (/^(没有|不是|不能|无法|不会|不再|并不)/.test(t)) return false;

  /* 含「由…支配/决定」的被动结构 → 论文腔 */
  if (/由[^，。]{2,10}(支配|决定|控制|构成)/.test(t)) return false;

  /* 解剖学名词 → 出戏 */
  if (/龟头|乳晕|象限|海绵体|括约肌|黏膜|腺体|阴蒂脚|前庭球/.test(t)) return false;

  return true;
}

/**
 * 宽松话题提取：只挡最硬的黑名单（医学词、伪科学），其余都放行。
 * 用于严格过滤把所有路线都堵死时的兜底。
 *
 * 注意：必须真的做「提炼」，不能原样返回标题——那会变成照抄。
 */
function looseTopicOf(kbItem) {
  const raw = String((kbItem && (kbItem.t || (kbItem.kb && kbItem.kb.t))) || '').trim();
  if (!raw) return '';

  let base = stripParens(raw.replace(/[《》【】]/g, '')).trim();

  /* 剥「XX：」前缀 */
  const ci = base.search(/[：:]/);
  if (ci >= 1) base = base.slice(ci + 1).trim();

  /* 剥疑问引导词 */
  base = base.replace(/^(哪些|哪个|为什么|为何|如何|怎么|怎样|是否|能否|什么|多少)/, '');

  /* 按「的」切一刀（这是最有效的话题提炼） */
  const di = base.indexOf('的');
  if (di >= 2 && di <= 10) base = base.slice(0, di);

  /* 谓语切分 */
  for (const mk of ['会', '能', '可', '要', '使', '让', '把', '被', '如何', '怎么']) {
    const mi = base.indexOf(mk);
    if (mi >= 3 && mi <= 8) { base = base.slice(0, mi); break; }
  }

  /* 按标点切 */
  base = base.split(/[，,、；;。！？]/)[0] || base;
  base = stripParens(base).trim();
  if (base.endsWith('的') && base.length > 3) base = base.slice(0, -1);

  if (!base || base.length < 2) return '';
  /* 提炼后跟原标题一样 → 说明没提炼成功，放弃（避免照抄） */
  if (base === raw) return '';
  if (base.length >= raw.length - 1) return '';

  /* 只挡最硬的 */
  const HARD = ['勃起功能', '性功能障碍', 'DSM', '采阴补阳', '还精补脑', '锁精', '固精',
    '勃起', '早泄', '阳痿', '药物', '诊断', '临床', '发病率', '患病率',
    '龟头', '乳晕', '象限', '海绵体', '括约肌', '黏膜', '腺体'];
  for (const w of HARD) if (base.indexOf(w) >= 0) return '';

  /* v2.22 兜底也必须过完整性检查，否则会吐出「乳房没有统一」这种残句 */
  if (isBrokenTopic(base)) return '';

  if (base.length > 10) base = base.slice(0, 10);
  return base;
}

/**
 * 判断话题是不是残句 / 不适合当她说的话。
 * 兜底路径专用（严格路径有 isUsableTopic）。
 */
function isBrokenTopic(t) {
  const s = String(t || '').trim();
  if (!s || s.length < 2) return true;

  /* 否定短语结尾 → 切残了（「乳房没有统一」） */
  if (/(没有|不是|不能|无法|不会|不再|并不)[\u4e00-\u9fa5]{1,4}$/.test(s)) return true;
  /* 否定词开头 → 半句 */
  if (/^(没有|不是|不能|无法|不会|不再|并不|可见)/.test(s)) return true;
  /* 以「的」结尾 */
  if (s.endsWith('的')) return true;
  /* 动词结尾 → 少了宾语 */
  if (/(奖励|影响|决定|导致|促进|抑制|增加|减少|提升|降低)$/.test(s)) return true;
  /* 被动论文腔 */
  if (/由[^，。]{2,10}(支配|决定|控制|构成)/.test(s)) return true;
  /* 顿号列举 */
  if (s.indexOf('、') >= 0) return true;
  /* 含「可见」「只是」这类从句开头 */
  if (/^(可见|只是|其中|包括|例如)/.test(s)) return true;

  return false;
}

/** 宽松摘要：只挡医学词与伪科学 */
function looseGistOf(kbItem, max = 16) {
  const raw = String((kbItem && (kbItem.s || (kbItem.kb && kbItem.kb.s))) || '').trim();
  if (!raw) return '';
  let g = raw.split(/[。；;！？]/).map((x) => x.trim()).filter(Boolean)[0] || '';
  if (g.length > max) {
    g = g.split(/[，,]/).map((x) => x.trim()).filter(Boolean)[0] || '';
  }
  if (!g || g.length > max || g.length < 4) return '';
  g = g.replace(/[「」『』“”"]/g, '').trim();
  /* 掐掉切残的虚词 */
  if (/[，,、和与在是也都就而且把被从到]$/.test(g)) return '';

  const HARD = /勃起功能|性功能障碍|DSM|采阴补阳|还精补脑|锁精|固精|发病率|患病率/;
  if (HARD.test(g)) return '';

  /* v2.22 兜底也必须过完整性检查，否则长句照样混进来 */
  if (isBrokenGist(g)) return '';

  return g;
}

function topicOf(kbItem) {
  const raw = String((kbItem && (kbItem.t || (kbItem.kb && kbItem.kb.t))) || '').trim();
  if (!raw) return '';

  // ① 剥掉「误区：」「真相：」这类前缀
  let base = raw.replace(/^[^：:]{1,8}[：:]\s*/, (m) => (
    /误区|真相|辟谣|流言|事实|错误|常见|说法|问题|争议|注意/.test(m) ? '' : m
  ));
  // ② 书名号只留书名
  const book = base.match(/^[《【]([^》】]{1,14})[》】]/);
  if (book) { base = book[1]; }
  // ③ 剥掉疑问引导词（「哪些常见药物…」→「常见药物…」）
  base = base.replace(/^(哪些|哪个|哪一种|哪几种|为什么|为何|如何|怎么|怎样|是否|能否|什么|多少|几时|何时|哪)/, '');
  // ④ 冒号前半才是话题，后半是解释（「性革命：改变了什么」→「性革命」）
  const colon = base.search(/[：:]/);
  if (colon >= 2) base = base.slice(0, colon);
  base = stripParens(base.replace(/[《》【】]/g, ''));
  if (!base) return '';

  // ④ 按优先级切出名词性头部（越靠前的组越干净）
  let head = base;
  let cutFound = false;
  for (const group of TOPIC_CUTS) {
    let cut = -1;
    for (const mk of group) {
      const i = head.indexOf(mk);
      if (i >= 2 && (cut < 0 || i < cut)) cut = i;
    }
    if (cut > 0) { head = head.slice(0, cut); cutFound = true; break; }
  }
  head = head.trim();

  // ⑤ 切不动（纯名词短语）→ 剥评价性后缀；这时剥成「的」结尾也行
  if (!cutFound) {
    for (const suf of TOPIC_SUFFIX) {
      if (head.length > suf.length + 1 && head.endsWith(suf)) {
        head = head.slice(0, head.length - suf.length).trim();
        break;
      }
    }
  }
  head = stripParens(head);
  // 「的」结尾念着别扭（「天鹅绒的」不像话题）
  if (head.endsWith('的') && head.length > 3) head = head.slice(0, -1);

  // ⑥ 什么都没剥掉（整条标题是个陈述句）→ 交回摘要路线
  if (!head || head.length < 2) return '';
  if (head === raw) return '';
  // 「的」结尾念着别扭（「天鹅绒的」不像话题）
  if (head.endsWith('的') && head.length > 3) head = head.slice(0, -1);
  if (head.length > 14) head = head.slice(0, 14);
  return head;
}

/**
 * 从摘要里提炼一句完整的意思。
 *
 * 只在标点处切 —— 绝不在词中间断开（「皮下还有长达 9」这种半句是致命的）。
 * 切不出干净的短句就返回空串，宁可不用摘要，也不说半句话。
 */
/** 摘要里出现这些，说明是医学/诊断陈述或结论式断言，出现在亲密场景里会出戏 */
const GIST_BLOCK_PATTERNS = [
  /勃起功能/, /心血管/, /ED\s*常/, /性功能障碍/, /DSM/,
  /诊断/, /治疗/, /药物/, /临床/, /发病率/, /患病率/,
  /不成立/, /没有证据/, /统计学/, /研究显示.*%/, /%\s*的/,
  /认为.*可使/, /忍精不射/, /还精补脑/,
  /* v2.21 伪科学概念：不该被她当作「常识」说出来 */
  /采阴补阳/, /锁精/, /固精/, /缩阴/, /壮阳/, /补精/,
  /* v2.21 结论式断言：这些是「A 是 B」的判断句，念出来像背书 */
  /是意外/, /不是更多/, /不是越/, /越.*越强/, /其实是/, /才是/,
  /并不/, /不等于/, /决定了/,
];

function gistOf(kbItem, max = 16) {
  const raw = String((kbItem && (kbItem.s || (kbItem.kb && kbItem.kb.s))) || '').trim();
  if (!raw) return '';

  // 先按句号/分号切，取第一句
  let g = raw.split(/[。；;！？]/).map((x) => x.trim()).filter(Boolean)[0] || '';
  // 太长就退到第一个逗号（仍然在标点处断，不在词中间断）
  if (g.length > max) {
    g = g.split(/[，,]/).map((x) => x.trim()).filter(Boolean)[0] || '';
  }
  // 还超长 → 放弃，宁可不用摘要也不说半句话
  if (!g || g.length > max) return '';

  // 去掉内部引号，避免和外面模板的引号打架
  g = g.replace(/[「」『』“”"]/g, '').trim();
  if (!g) return '';
  // 结尾是切残的虚词 → 不要（「的」除外，叙述里「她想起性生活的」勉强能站住）
  if (/[，,、和与在是也都就而且把被从到]$/.test(g)) return '';
  // 太短没信息量（「真实存在」这种）
  if (g.length < 5) return '';

  /* v2.21 医学陈述过滤：这些句子念出来像在念病历，不该出现在亲密场景 */
  for (const re of GIST_BLOCK_PATTERNS) {
    if (re.test(g)) return '';
  }

  /* v2.22 语义完整性：摘要被切残的情况
   *   「可见的只是龟头」—— 句首是「可见的只是」，没有主语
   *   「乳头、乳晕、上内侧象限的敏感度…」—— 太长且是解剖描述
   * 判定：必须以实词开头，不能以虚词/副词开头；必须能独立成句。 */
  if (isBrokenGist(g)) return '';

  return g;
}

/**
 * 判断一段摘要是不是被切残了 / 不适合当她的话说出来。
 *
 * 典型病句：
 *   「可见的只是龟头」        —— 开头是「可见的」，缺主语
 *   「乳房没有统一的敏感地图」→ 被切成「乳房没有统一」，残
 *   「乳头、乳晕…的敏感度由不同神经支配」—— 解剖描述，太硬
 */
function isBrokenGist(g) {
  const s = String(g || '').trim();
  if (!s) return true;

  /* 开头是虚词/连接词/从句标记 → 缺主语 */
  if (/^(可见的?|由此|因此|所以|于是|但是|然而|而且|并且|因为|由于|如果|虽然|即使|不管|至于|关于|根据|按照|对于|相对于|其中|此外|另外)/.test(s)) {
    return true;
  }

  /* 结尾是切残的虚词 */
  if (/[，,、和与在是也都就而且把被从到由为以]$/.test(s)) return true;

  /* 含顿号列举且长度 > 12 → 解剖/清单描述，太硬 */
  if (s.indexOf('、') >= 0 && s.length > 12) return true;

  /* 含「由…支配」「由…决定」这类被动结构 → 论文腔 */
  if (/由[^，。]{2,10}(支配|决定|控制|构成|分泌)/.test(s)) return true;

  /* 含解剖学名词 → 出戏 */
  const ANATOMY = /龟头|乳晕|上内侧|象限|神经支配|海绵体|括约肌|黏膜|腺体/;
  if (ANATOMY.test(s)) return true;

  /* 主语缺失检测：以「的」结尾或纯形容词短语 */
  if (s.endsWith('的') && s.length > 4) return true;

  /* v2.22 完整性硬约束：她要「说出来」的话不能是一整句论述。
   *   「场景后一到三天的情绪低谷，有生理与心理双重原因」—— 这是解释句，太长
   *   「六周只是伤口愈合的检查点」—— 完整判断句，念出来像在讲课
   * 判定：摘要 ≤ 16 字，且不能含「有/是/会/能」这类谓语连词结构。 */
  if (s.length > 16) return true;
  if (/^[^，。]{2,12}(，|,)[^，。]{2,}/.test(s)) return true;   /* 逗号分隔的双段从句 */
  if (/[,，]/.test(s)) return true;                            /* 任何逗号都算太长 */
  if (/(有|存在)[^，。]{2,}的?(原因|机制|作用|影响|效果)/.test(s)) return true;
  if (/只是[^，。]{2,}/.test(s)) return true;
  if (/^(六周|一到三|数周|数月|数日|[0-9]+[天周月年])/.test(s)) return true;

  /* v2.22 时间范围 + 生理现象的描述 → 像在念表格 */
  if (/^(场景后|事后|之后|随后|几天|数天|一到)/.test(s)) return true;
  if (/^(一到|两到|三到|四到|[0-9]+到)[一二三四五六七八九十0-9]/.test(s)) return true;
  if (/(情绪低谷|恢复期|窗口期|潜伏期|不应期)/.test(s)) return true;

  /* v2.22 列举/分类句式：「一个是脊髓反射」「分为两种」「包括三个」 */
  if (/^(一个|两个|三个|第一|第二|第三|一种|两种|三种)/.test(s)) return true;
  if (/(分为|包括|分成|可分为|归结为)[^，。]{2,}/.test(s)) return true;

  return false;
}

/**
 * 知识引用句式 —— 三条主路 + 三条摘要路，随机选，保证不会连着两句一个腔调。
 *
 *   topic —— 「XX」她说，「……」      引话题，再补她自己的判断
 *   mused —— 她忽然想起……           把知识变成「记得的事」
 *   acted —— 她照着做/她换了角度      把知识直接变成动作
 */
const KB_TEMPLATES = [
  // 1. 引话题，再补一句她自己的判断（最像说话）
  (topic) => `「${topic}，」她说，「跟书上写的一样。」`,
  // 2. 她忽然想起（把知识做成「记起来的事」）
  (topic) => `她忽然想起${topic}，动作慢了下来。`,
  // 3. 照着做（知识直接变成动作）
  (topic) => `她按你讲过的${topic}来，一点没走样。`,
  // 4. 半句自问（口语感最强，也最不像背书）
  (topic) => `「${topic}呢……」她低声念了一遍，「我记着呢。」`,
  // 5. 她纠正了自己
  (topic) => `她本来想按老样子来，又想起${topic}，改了主意。`,
];

/** 摘要版句式：摘要本身是完整陈述句，用「转述」而不是「念标题」 */
const KB_GIST_TEMPLATES = [
  (gist) => `「${gist}，」她说，「我问过这个。」`,
  (gist) => `她低声说过一句：「${gist}。」`,
  (gist) => `「${gist}。」她说这话时很笃定。`,
];

/** 句式总数（给测试与诊断用） */
export const KB_TEMPLATE_COUNT = KB_TEMPLATES.length + KB_GIST_TEMPLATES.length;

/** 随机下标（可注入 rng，便于测试与可复现） */
function pickIdx(len, seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    const st = Math.abs(Math.floor(seed)) % 100000;
    return st % len;
  }
  return Math.floor(Math.random() * len);
}

/**
 * 把一个知识条目变成她能自然说出来的话。
 *
 * **不照抄标题**：标题只用来提炼话题，句式负责把话题说成人话。
 * 空输入 / 非法输入返回空字符串，不抛错。
 *
 * @param {object} kbItem { i, k, c, t, s }
 * @param {string} style subtle | direct | blunt
 * @param {object} opt { seed } 可选，传 seed 可复现（测试用）
 * @returns {string}
 */
export function composeKnowledgeRef(kbItem, style = 'plain', opt = {}) {
  if (!kbItem || typeof kbItem !== 'object') return '';
  const item = (kbItem.kb && typeof kbItem.kb === 'object') ? kbItem.kb : kbItem;

  const seed = opt && typeof opt.seed === 'number' ? opt.seed : undefined;
  let topic = topicOf(item);
  const gist = gistOf(item);

  /* v2.21 话题可用性过滤：有些提炼出来的「话题」塞进句式会变成病句或突兀的陈述，
   * 这些情况宁可退回摘要路线，也不要硬塞。
   *
   * 三类问题：
   *   1. 结论型话题（「勃起功能是心血管健康」）—— 这是事实陈述，不是话题
   *   2. 语义不完整（「多巴胺奖励」「她想起高潮」）—— 少了宾语或主谓搭配不成立
   *   3. 医学/诊断名词（「勃起功能」「性功能障碍」）—— 出现在亲密场景里很出戏
   */
  if (!isUsableTopic(topic)) topic = '';

  /* v2.21 两级兜底：过滤太严会导致空输出。
   * 第一级：放宽容错（只挡最硬的：医学词、伪科学、超长）
   * 第二级：还不行就用标题里的名词片段硬凑 */
  let gist2 = gist;
  if (!topic && !gist2) {
    const looseTopic = looseTopicOf(item);
    if (looseTopic) topic = looseTopic;
    else {
      const looseGist = looseGistOf(item);
      if (looseGist) gist2 = looseGist;
    }
  }
  if (!topic && !gist2) {
    /* v2.22 最终兜底：内容本身不适合出现在亲密场景（伪科学/药物/诊断）。
     * 这时不是「生成失败」，而是「这条不该说」——返回空，让调用方换一条。
     * 但如果是单条调用（拿不到别的），退化成一句不引用具体知识的安全话。 */
    if (opt && opt.fallbackLine === false) return '';
    return '';
  }

  // 话题提炼不出来（标题是个句子）→ 只能走摘要转述；
  // 两者都有时，1/4 概率走摘要，避免条条一个腔调。
  let line;
  const useGist = gist2 && (!topic || pickIdx(100, seed) % 4 === 0);
  if (useGist) {
    const f = KB_GIST_TEMPLATES[seed === undefined
      ? Math.floor(Math.random() * KB_GIST_TEMPLATES.length)
      : Math.abs(seed) % KB_GIST_TEMPLATES.length];
    line = f(gist2);
  } else {
    const f = KB_TEMPLATES[seed === undefined
      ? Math.floor(Math.random() * KB_TEMPLATES.length)
      : Math.abs(seed) % KB_TEMPLATES.length];
    line = f(topic);
  }
  if (!line) return '';

  // 记录引用，方便去重
  const id = item.i;
  if (id) {
    recentKbIds.push(id);
    if (recentKbIds.length > RECENT_KB_MAX) recentKbIds.shift();
  }
  kbRefSeq += 1;

  return applyStyle(line, style);
}

/** 把手里的 kb 规整成数组（默认最多 2 条，多的丢掉；max 可覆盖）。 */
function normalizeKb(kb, max = 2) {
  if (!kb) return [];
  const arr = Array.isArray(kb) ? kb : [kb];
  const out = [];
  const limit = Math.max(1, Number(max) || 2);
  for (const x of arr) {
    if (!x || typeof x !== 'object') continue;
    out.push(x);
    if (out.length >= limit) break;
  }
  return out;
}

/** 按「手里几条」查概率，超范围一律退回最低档 */
function chanceFor(n) {
  if (n <= 0) return 0;
  if (n === 1) return KB_REF_CHANCE[1];
  return KB_REF_CHANCE[2];
}

/**
 * 核心：带 kb 的生成。composeStyled / composeWithKnowledge 共用这一条路径。
 * 优先避开最近引用过的条目；全都引用过就用原来那条（不能因为去重就不说话）。
 */
function composeStyledCore(bucket, opt) {
  const { memory, style, kb, forced } = opt;
  const list = normalizeKb(kb);
  const bucketOk = TEMPLATES[bucket] ? bucket : 'mid';

  const base = composeSentence(bucketOk);
  const memRef = composeMemoryRef(memory);
  let text = applyStyle(memRef ? `${base}${memRef}` : base, style);

  if (!list.length) return text;

  // 先按概率决定要不要带；forced 时无视概率
  const chance = typeof opt.kbChance === 'number'
    ? Math.max(0, Math.min(1, opt.kbChance))
    : chanceFor(list.length);
  const roll = forced === true || Math.random() < chance;
  if (!roll) return text;

  // 避开最近念过的，实在全念过就放开
  const fresh = list.filter((x) => recentKbIds.indexOf(x.i) < 0);
  const pool = fresh.length ? fresh : list;

  /* v2.21 一次不行就换下一条：某条知识的标题/摘要被过滤掉（医学词、伪科学）
   * 时 composeKnowledgeRef 返回空，这里要遍历整个池子而不是直接放弃。
   * 全池都空才算真的用不上。 */
  const ordered = pool.slice();
  /* 打乱顺序，避免总是从同一条开始试 */
  for (let i = ordered.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
  }

  for (const item of ordered) {
    if (!item) continue;
    const ref = composeKnowledgeRef(item, style);
    if (!ref) continue;
    // 空行也算句尾，直接贴；避免出现「。。」
    text = `${text}${ref}`;
    return text.replace(/。{2,}/g, '。').replace(/\s+/g, ' ').trim();
  }

  return text;
}

/**
 * 一站式接口：自己从知识库拿知识，再生成。
 *
 * @param {string} bucket low | mid | high
 * @param {object} ctx {
 *   memory, style,
 *   stage, mood, tension, game, questKind,  // 传给 recommendFor 的情境
 *   seed,        // 可复现
 *   forceKb,     // true = 强制带知识（概率拉满）
 *   kbChance,    // 手动覆盖概率
 * }
 * @returns {{ text: string, kbUsed: Array<string> }}
 */
export function composeWithKnowledge(bucket = 'mid', ctx = {}) {
  const c = ctx || {};
  const style = c.style || 'direct';
  const memory = Array.isArray(c.memory) ? c.memory : [];

  let kb = [];
  try {
    /* v2.22 用 recommendSpeakable：自动排除「不适合说出口」的条目
     * （伪科学 / 药物 / 诊断），避免生成「她按你讲过的还精补脑来」这种话。
     * 拿不到 recommendSpeakable 时退回 recommendFor。 */
    const pick = typeof recommendSpeakable === 'function' ? recommendSpeakable : recommendFor;
    kb = pick({
      stage: c.stage,
      mood: c.mood,
      tension: c.tension,
      game: c.game,
      questKind: c.questKind,
      /* v2.24：forceKb 承诺「一定带知识」——但约 2.5% 的知识条目会因
       * 医学词/伪科学/切残被过滤成空。多拿几条候选，让 composeStyledCore
       * 的遍历有足够机会换到一条「说得出口」的，避免 forceKb 偶尔失效。 */
      count: c.forceKb === true ? 6 : 2,
      seed: c.seed,
    }) || [];
  } catch (_) {
    kb = [];   // kb-link 崩了就当没有知识，继续出普通句子
  }
  kb = normalizeKb(kb, c.forceKb === true ? 6 : 2);

  const before = kbRefSeq;
  let text = composeStyled(bucket, {
    memory,
    style,
    kb,
    kbChance: c.forceKb === true ? 1 : c.kbChance,
    forceKb: c.forceKb === true,
  });

  // 诚实记账：只有真的插进去了，才算「用到了」。
  // 依据是本次调用有没有新增引用计数（composeKnowledgeRef 只在成功时累加）。
  const kbUsed = [];
  if (kb.length && kbRefSeq > before) {
    const last = recentKbIds[recentKbIds.length - 1];
    if (kb.some((x) => x.i === last)) kbUsed.push(last);
  }

  /* v2.24：forceKb 的硬承诺——「一定带知识」。
   * 若推荐池恰好全是已被 recentKbIds 用过的条目（快速连调时 seed=Date.now()
   * 相同，推荐池重复），composeStyledCore 会因去重把池掏空而退化成普通句。
   * 这里从全局可讲述池兜底挑一条没用过的，补一次，确保 forceKb 不食言。 */
  if (c.forceKb === true && kbRefSeq === before) {
    const pool = typeof speakableItems === 'function' ? speakableItems() : [];
    const fresh = pool.filter((x) => x && recentKbIds.indexOf(x.i) < 0 && kb.every((y) => y.i !== x.i));
    if (fresh.length) {
      const fallback = fresh[Math.floor(Math.random() * fresh.length)];
      const ref = composeKnowledgeRef(fallback, style);
      if (ref) {
        const base = composeSentence(bucket);
        const memRef = composeMemoryRef(memory);
        text = applyStyle(`${memRef ? `${base}${memRef}` : base}${ref}`, style)
          .replace(/。{2,}/g, '。').replace(/\s+/g, ' ').trim();
        const last = recentKbIds[recentKbIds.length - 1];
        if (last) kbUsed.push(last);
      }
    }
  }

  return { text, kbUsed };
}

/* ==========================================================================
 * 十二、v2.21 诊断 —— 「生成的话像不像人说的」
 *
 * 给人工看，不给机器断言。只看 5 条，多了反而看不出问题。
 * ========================================================================== */

const VARIETY_SCENES = ['warmup', 'body', 'technique', 'peak', 'bond', 'power', 'safety', 'truth', 'lore'];

/**
 * 抽样检查知识注入后的句子。
 *
 * @param {number} n 抽样条数（默认 5）
 * @returns {{ total: number, samples: string[] }}
 */
export function knowledgeVariety(n = 5) {
  const want = Math.max(1, Math.min(20, Number(n) || 5));
  const out = { total: 0, samples: [] };

  let items = [];
  try {
    /* v2.22 必须用 speakableItems：itemsOfScene 会包含「不适合说出口」的条目
     * （药物 / 诊断 / 伪科学），直接用会生成「她说：ED 常早于心血管症状…」这种话。 */
    const poolOf = typeof speakableItems === 'function'
      ? speakableItems
      : itemsOfScene;
    items = poolOf('body') || [];
    if (!items.length) {
      for (const sc of VARIETY_SCENES) {
        const l = poolOf(sc) || [];
        if (l.length) { items = l; break; }
      }
    }
  } catch (_) {
    items = [];
  }

  // 知识库整个不可用 → 退化成纯文案样本，也不能崩
  if (!items.length) {
    for (let i = 0; i < want; i += 1) {
      try {
        out.samples.push(composeSentence(['low', 'mid', 'high'][i % 3]));
      } catch (_) {
        out.samples.push('');
      }
    }
    out.total = out.samples.length;
    return out;
  }

  const buckets = ['low', 'mid', 'high'];
  for (let i = 0; i < want; i += 1) {
    const it = items[(i * 7 + 3) % items.length] || items[0];
    const bucket = buckets[i % buckets.length];
    let line = '';
    try {
      line = composeStyled(bucket, { kb: it, kbChance: 1, style: 'direct' });
    } catch (_) {
      try { line = composeSentence(bucket); } catch (_2) { line = ''; }
    }
    // 兜底：万一知识没插进去，至少给一条真实句子
    if (!line) {
      try { line = composeSentence(bucket); } catch (_3) { line = ''; }
    }
    if (line) out.samples.push(line);
  }

  out.total = out.samples.length;
  return out;
}

/** 暴露风格表给测试。 */
export const _styleTables = { SUBTLE_MAP, BLUNT_MAP };
