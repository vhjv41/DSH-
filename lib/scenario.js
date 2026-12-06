/**
 * lib/scenario.js —— v2.39 知识情景剧（三库全打通版）
 *
 * 主人在 v2.38 之后提了五条硬要求：
 *   ① 情景剧别忘记性知识、游戏、道具等其它功能 —— 全部互通，每个功能互相影响
 *   ② 6 个选项太少 —— 加到 10 个或 12 个
 *   ③ 有些选项和现实做爱有出入 —— 要丰富、要真实
 *   ④ 随机性要更大
 *   ⑤ 每个选项都会影响做爱时的体验和最后的结算
 *
 * 所以 v2.39 做了四件事：
 *   A. **姿势库接入**（lib/poses.js，60 个姿势）：
 *      每个场景有自己的「强度/深度/体力」理想区间，姿势选得对 = 加分，
 *      在热身阶段上一个高强度姿势 = 翻车。这就是「选项影响体验」的骨。
 *   B. **道具库接入**（lib/props.js，218 件）：
 *      穿戴中的道具会变成候选选项，协同/冲突已经算在 gain 里。
 *   C. **选项扩到 10~12 个**：3~5 good + 2~3 neutral + 1~3 bad
 *      + 1~2 risk + 1 kb + 1 pose + 0~2 prop，从池子里不重复抽，
 *      同一情景连开十次，选项组合全不一样。
 *   D. **文案重写**：good 动作改成真的能做的（阴蒂不是按钮、她快到了别换姿势、
 *      束缚前先问她能不能举手过头顶 5 分钟、她疼了别让她忍），
 *      bad 动作改成真的会搞砸的（她还没湿就硬来、自己爽完就走）。
 *
 * 结局判定改成**按轮数归一化**：选项从 5 个涨到 12 个，绝对阈值会失真，
 * 用「每轮平均分」判档，保证难度不被选项数量冲淡。
 */

import { KB_ITEMS } from './kb-index-data.js';
import { itemsOfScene, scenesOfId, isSpeakable } from './kb-link.js';
import { propAsOption, propsConflict, getProp } from './props.js';
import { POSE_LIBRARY } from './poses.js';

/* ==========================================================================
 * 一、情景模板
 *
 * 每个情景是一组决策点。决策点的选项由「知识类型 + 姿势 + 道具」共同驱动：
 *   - 有 knowledge 字段的选项 = 有知识支撑的正确做法
 *   - pose 选项 = 从姿势库里抽的，按场景适配度给分
 *   - prop 选项 = 穿戴中的道具
 * ========================================================================== */

/** 情景的骨架（不含具体知识，具体知识运行时抽） */
export const SCENARIOS = [
  /* ---------- 经典六段 ---------- */
  {
    key: 'first-time',
    title: '第一次',
    desc: '她答应了。但你们都知道，接下来怎么走，取决于你怎么做。',
    scene: 'warmup',
    rounds: 12,
  },
  {
    key: 'she-is-tired',
    title: '她说累',
    desc: '「今天算了吧。」她这么说。但你看得出她不是在拒绝你。',
    scene: 'bond',
    rounds: 12,
  },
  {
    key: 'the-question',
    title: '她问了',
    desc: '「这样真的会爽吗？」她突然问。你要怎么回答。',
    scene: 'body',
    rounds: 12,
  },
  {
    key: 'the-edge',
    title: '临界',
    desc: '她快到了。接下来这几秒，可能决定整晚。',
    scene: 'peak',
    rounds: 12,
  },
  {
    key: 'after',
    title: '之后',
    desc: '结束了。房间里很安静。现在做什么，比刚才更重要。',
    scene: 'bond',
    rounds: 12,
  },
  {
    key: 'the-doubt',
    title: '她不信',
    desc: '「网上说…」她半信半疑。你要拆穿还是附和。',
    scene: 'truth',
    rounds: 12,
  },

  /* ---------- 日常温度 ---------- */
  {
    key: 'morning-wake', title: '清晨',
    desc: '她比你先醒，头发乱着，就那么看着你。',
    scene: 'bond', rounds: 12,
  },
  {
    key: 'rainy-evening', title: '雨夜',
    desc: '雨声很密，她说这种天最适合什么都不做。',
    scene: 'bond', rounds: 12,
  },
  {
    key: 'one-more-ep', title: '再看一集',
    desc: '「就一集。」她说着，往你身上靠了一点。',
    scene: 'warmup', rounds: 12,
  },
  {
    key: 'shower-together', title: '一起洗',
    desc: '热水冲下来，她背对着你，什么都不说。',
    scene: 'warmup', rounds: 12,
  },
  {
    key: 'late-night-talk', title: '半夜睡不着',
    desc: '灯关了，她小声问你睡了吗。',
    scene: 'truth', rounds: 12,
  },
  {
    key: 'cooking-together', title: '一起做饭',
    desc: '她尝了一口汤，皱眉说淡了。',
    scene: 'bond', rounds: 12,
  },
  {
    key: 'weekend-lazy', title: '周末赖床',
    desc: '闹钟响了两次，她把手伸过来按掉。',
    scene: 'warmup', rounds: 12,
  },

  /* ---------- 周期与身体 ---------- */
  {
    key: 'period-care', title: '经期',
    desc: '她痛得蜷着，脸色发白，说没事。',
    scene: 'bond', rounds: 12,
  },
  {
    key: 'pre-period', title: '快来之前',
    desc: '她这几天格外敏感，一句话就能惹毛。',
    scene: 'bond', rounds: 12,
  },
  {
    key: 'ovulation', title: '那几天',
    desc: '她自己都知道，这几天身体不太一样。',
    scene: 'peak', rounds: 12,
  },
  {
    key: 'sick-day', title: '她发烧了',
    desc: '三十八度五，她还想说自己没事。',
    scene: 'bond', rounds: 12,
  },
  {
    key: 'after-workout', title: '运动之后',
    desc: '一身汗，她瘫在沙发上，不想动。',
    scene: 'body', rounds: 12,
  },

  /* ---------- 探索与尝试 ---------- */
  {
    key: 'new-toy', title: '新东西',
    desc: '你把那个盒子放在她面前，她盯着看了很久。',
    scene: 'warmup', rounds: 12,
  },
  {
    key: 'try-new-pose', title: '换个姿势',
    desc: '「这个…会不会很奇怪。」她问，但没有拒绝。',
    scene: 'body', rounds: 12,
  },
  {
    key: 'blind-date-night', title: '蒙眼',
    desc: '「说好了不许动。」你把丝巾拿了出来。',
    scene: 'peak', rounds: 12,
  },
  {
    key: 'role-play', title: '换个角色',
    desc: '她换好衣服出来，站在原地等你反应。',
    scene: 'warmup', rounds: 12,
  },
  {
    key: 'public-tension', title: '在外面',
    desc: '餐厅里她桌下的脚碰了你一下，然后没挪开。',
    scene: 'peak', rounds: 12,
  },
  {
    key: 'slow-night', title: '磨一晚',
    desc: '她说不着急，今晚可以久一点。',
    scene: 'peak', rounds: 12,
  },

  /* ---------- 冲突与修复 ---------- */
  {
    key: 'the-fight', title: '吵架了',
    desc: '话说到一半她就不出声了，背过身去。',
    scene: 'bond', rounds: 12,
  },
  {
    key: 'jealousy', title: '吃醋',
    desc: '她看到那条消息，什么都没问，语气却冷了。',
    scene: 'truth', rounds: 12,
  },
  {
    key: 'misunderstanding', title: '误会',
    desc: '她理解错了你的意思，已经在生气。',
    scene: 'truth', rounds: 12,
  },
  {
    key: 'she-cried', title: '她哭了',
    desc: '没有原因，就是突然哭了，你也慌了。',
    scene: 'bond', rounds: 12,
  },
  {
    key: 'make-up', title: '和好',
    desc: '冷战第三天，她先开口说话了。',
    scene: 'bond', rounds: 12,
  },
  {
    key: 'apology', title: '道歉',
    desc: '这次确实是你错了，怎么开口很重要。',
    scene: 'truth', rounds: 12,
  },

  /* ---------- 关系进展 ---------- */
  {
    key: 'meet-friends', title: '见朋友',
    desc: '饭桌上有人问她「你们什么关系」。',
    scene: 'bond', rounds: 12,
  },
  {
    key: 'anniversary', title: '纪念日',
    desc: '她记得，你还差一点忘了。',
    scene: 'bond', rounds: 12,
  },
  {
    key: 'long-distance', title: '异地',
    desc: '视频那头她打着哈欠，说想你。',
    scene: 'bond', rounds: 12,
  },
];

/* ==========================================================================
 * 二、正确动作库（GOOD_MOVES）
 *
 * v2.39 重写：每个场景 9~10 条，全部是「现实里真的能这么做」的动作。
 * 原版写的是「慢下来，先建立唤起」这种抽象指导，
 * 做不到的人在游戏里能选，在床上一脸懵。现在改成可执行的具体动作。
 *
 * 字段：
 *   act   动作（选项文案，第一人称祈使句）
 *   gain  加分（valence 质量 / affection 亲密 / trust 信任 /
 *               skill 技巧 / truth 认知 / safety 安全 / tension 张力）
 *   hard  true = 高强度动作，没铺垫好会翻车（在 warmup/bond 里给折扣）
 * ========================================================================== */

/* ==========================================================================
 * 二·补 —— v2.40 局内随机变量系统（MOOD / TWIST）
 *
 * 主人：「再深入三库的互通，文本详细且玩法随机变量，同一个情景剧，
 *        每次都文本选项也会不同，让游戏充满惊喜」。
 *
 * 设计：一局开始时 roll 出一组「氛围」，之后每隔几轮触发一个「转折」。
 * 氛围和转折不是摆设，它们直接改三库：
 *   - 氛围改选项文案的修饰（同一动作在不同氛围下说法完全不同）
 *   - 氛围改三库的抽取权重（比如「疲惫」氛围下低强度姿势更容易出现，
 *     「危险」氛围下道具冲突概率上升，「专注」氛围下知识选项加成更高）
 *   - 转折在局面中插入一次突发（她突然说一句话 / 手机响了 / 灯灭了），
 *     并临时改下一轮的分数倍率
 *
 * 所有随机都用开局 seed 派生的 rng，保证同 seed 可复现、换 seed 全变。
 * ========================================================================== */

/** 氛围模板：mods 是文案前缀库，weights 是三库抽取权重修正 */
const MOODS = [
  {
    key: 'tender', label: '温柔',
    hints: ['灯光很软，她一直看着你', '她的呼吸慢得像要睡过去', '房间里只剩布料的窸窣声'],
    lead: '她没有催你，只是把手放在你心口。',
    weights: { poseMaxIntensity: 3, propRisk: 0.15, kbMult: 1.1, goodBias: 1 },
    gain: { affection: 2, trust: 1 },
  },
  {
    key: 'urgent', label: '急切',
    hints: ['她咬着唇，手指攥着床单', '她的腿已经缠上来了', '呼吸一下子乱了'],
    lead: '她突然凑近，声音压得很低：「快点。」',
    weights: { poseMaxIntensity: 5, propRisk: 0.3, kbMult: 0.9, goodBias: 0 },
    gain: { valence: 2, tension: 2 },
  },
  {
    key: 'weary', label: '疲惫',
    hints: ['她今天累坏了，眼皮一直在垂', '她打了个哈欠，又不好意思地笑', '她的肩膀还绷着'],
    lead: '她小声说：「我今天可能撑不久。」',
    weights: { poseMaxIntensity: 2, propRisk: 0.1, kbMult: 1, goodBias: 1, fatigueDiscount: 0.75 },
    gain: { safety: 2, affection: 1 },
  },
  {
    key: 'playful', label: '顽皮',
    hints: ['她眼睛里带着坏笑', '她踢了你一下，又装作什么都没发生', '她故意把头发拨到一边'],
    lead: '她歪头看你：「敢不敢赌一把？」',
    weights: { poseMaxIntensity: 4, propRisk: 0.35, kbMult: 0.95, goodBias: 0, riskBias: 1 },
    gain: { tension: 2, valence: 1 },
  },
  {
    key: 'focused', label: '专注',
    hints: ['她闭着眼，认真感受每一寸', '她把手指搭在你手腕上，像在数节奏', '她一言不发，只是点头'],
    lead: '她睁开眼：「我记得你上次说的那个。」',
    weights: { poseMaxIntensity: 3, propRisk: 0.1, kbMult: 1.35, goodBias: 1 },
    gain: { skill: 2, truth: 1 },
  },
  {
    key: 'edge', label: '危险',
    hints: ['她压低声音说「小声点」', '门没锁，走廊里有脚步声', '她一直盯着门口'],
    lead: '外面传来一声响动，她的身体僵了一下。',
    weights: { poseMaxIntensity: 4, propRisk: 0.5, kbMult: 0.9, goodBias: 0, safetyBias: 1 },
    gain: { tension: 3, safety: 1 },
  },
  /* ---- v2.41 新增 4 种氛围 ---- */
  {
    key: 'shy', label: '羞怯',
    hints: ['她脸红到耳朵根，一直不敢看你', '她把脸埋进枕头，只露出一双眼睛', '她声音小得几乎听不见'],
    lead: '她小声说：「别看我……」可眼睛却没离开你。',
    weights: { poseMaxIntensity: 2, propRisk: 0.1, kbMult: 1.05, goodBias: 1, safetyBias: 1 },
    gain: { affection: 2, trust: 2 },
  },
  {
    key: 'bold', label: '大胆',
    hints: ['她大方地张开腿，眼睛亮得吓人', '她主动坐上来，一点都不躲', '她说「今晚我说了算」'],
    lead: '她把你按在枕头上，居高临下地看着你。',
    weights: { poseMaxIntensity: 5, propRisk: 0.4, kbMult: 0.9, goodBias: 0, riskBias: 1 },
    gain: { valence: 3, tension: 2 },
  },
  {
    key: 'tender2', label: '缱绻',
    hints: ['她一遍遍摸你的头发，像在数', '她把脚贴在你小腿上，暖的', '她小声哼着不成调的歌'],
    lead: '她整个人贴过来，像是想把你揉进怀里。',
    weights: { poseMaxIntensity: 2, propRisk: 0.1, kbMult: 1.15, goodBias: 1 },
    gain: { affection: 3, valence: 1 },
  },
  {
    key: 'restless', label: '躁动',
    hints: ['她翻来覆去，怎么都找不到舒服的姿势', '她咬着手指，眼神飘忽', '她突然坐起来，又躺下去'],
    lead: '她烦躁地抓了抓头发：「我不知道想要什么。」',
    weights: { poseMaxIntensity: 4, propRisk: 0.35, kbMult: 0.95, goodBias: 0, riskBias: 1 },
    gain: { tension: 2, safety: 1 },
  },
];

/**
 * 转折事件：每隔 3~4 轮触发一次，插入一句叙述 + 临时改倍率。
 * scope 决定影响哪一轮：
 *   next    下一轮选项分数 ×mult
 *   all     接下来所有轮次 ×mult
 *   pose    下一轮姿势选项额外 ×mult
 *   kb      下一轮知识选项额外 ×mult
 *   prop    下一轮道具选项额外 ×mult
 */
const TWISTS = [
  { key: 'phone', label: '手机亮了', lines: [
      '她手机震了一下。她瞥了一眼屏幕，没有去拿。',
      '一条消息弹出来，她按灭了屏幕，重新把手搭回你身上。',
    ], scope: 'next', mult: 0.7, note: '分心了，这一轮心不在焉' },
  { key: 'whisper', label: '她咬耳朵', lines: [
      '她凑到你耳边，说了一句很轻的话，你的呼吸顿了一下。',
      '她的嘴唇贴着你耳廓：「就照我说的做。」',
    ], scope: 'next', mult: 1.3, note: '她的耳语让你更专注' },
  { key: 'light', label: '灯灭了', lines: [
      '灯泡闪了两下，房间里一下全黑。她抓住你的手臂。',
      '不知道谁碰到了开关。黑暗里，只剩呼吸声。',
    ], scope: 'pose', mult: 1.35, note: '看不见了，身体反而更敏感' },
  { key: 'remember', label: '她忽然想起', lines: [
      '「等等——」她突然坐起来，「你上次说的那个，是不是这个意思？」',
      '她睁大眼睛看你：「我一直搞错了，原来是这样。」',
    ], scope: 'kb', mult: 1.5, note: '她突然开了窍' },
  { key: 'slip', label: '差点翻车', lines: [
      '一个没稳住，她轻轻「嘶」了一声。你立刻停了。',
      '角度偏了，她皱了下眉。你退回来重新找。',
    ], scope: 'all', mult: 0.85, note: '小心点，别再弄疼她' },
  { key: 'gift', label: '她拿出个东西', lines: [
      '她从床头摸出个小盒子，放在你手心，没说话。',
      '「我早就准备好了。」她把那样东西递给你，耳朵红透了。',
    ], scope: 'prop', mult: 1.5, note: '她准备了新东西' },
  { key: 'pause', label: '她要停一下', lines: [
      '她忽然按住你的肩：「等一下，我缓一缓。」',
      '她把脸埋进枕头，闷声说：「给我十秒。」',
    ], scope: 'next', mult: 0.6, note: '她需要喘口气' },
  { key: 'renew', label: '她重新靠近', lines: [
      '缓过来之后，她主动贴回来，比刚才更紧。',
      '她的腿重新缠上你的腰，眼睛里像是下了决心。',
    ], scope: 'all', mult: 1.2, note: '她回来了，而且更投入' },
  { key: 'door', label: '门外有人', lines: [
      '走廊传来脚步声，她下意识屏住呼吸，抓着你的手更紧了。',
      '有人从门口经过。她一声不吭，身体却绷成了弓。',
    ], scope: 'next', mult: 0.75, note: '被打断了，得重新进入状态' },
  { key: 'truth', label: '她问出口', lines: [
      '她盯着你：「刚才那个……你到底是查过，还是瞎蒙的？」',
      '「说真的，」她忽然认真起来，「你是不是故意的？」',
    ], scope: 'kb', mult: 1.4, note: '她在等一个诚实的答案' },
  /* ---- v2.41 新增 10 种转折 ---- */
  { key: 'moan', label: '她没忍住', lines: [
      '她咬住枕头，一声闷哼漏了出来，自己也愣了一下。',
      '她想忍住，没忍住，耳根一下红到了脖子。',
    ], scope: 'next', mult: 1.25, note: '她放松了，这一轮更投入' },
  { key: 'cold', label: '一阵凉意', lines: [
      '窗户缝里钻进来一阵风，她缩了一下，往你怀里拱。',
      '空调忽然吹冷了，她起了一层鸡皮疙瘩，贴得更紧。',
    ], scope: 'pose', mult: 0.8, note: '冷得有点缩，动作得放轻' },
  { key: 'laugh', label: '她笑场了', lines: [
      '不知道为什么，她噗嗤笑出声，整个气氛一下松了。',
      '她笑得直不起腰：「你刚才那个表情……」',
    ], scope: 'all', mult: 0.9, note: '笑场了，节奏散了一点' },
  { key: 'grip', label: '她抓紧了', lines: [
      '她突然攥住你的手腕，力气大得有点意外。',
      '她的指甲掐进你肩膀，声音从牙缝里挤出来：「别停。」',
    ], scope: 'next', mult: 1.35, note: '她抓住了，就别辜负' },
  { key: 'recall', label: '她提起上次', lines: [
      '「上次你也是这么做的。」她眯起眼，像在确认什么。',
      '她忽然说：「就按上次那样，别改。」',
    ], scope: 'kb', mult: 1.45, note: '她在对照记忆里的那次' },
  { key: 'newthing', label: '她发现新东西', lines: [
      '她的手停在某一处，眼睛一亮：「这是什么？」',
      '她摸到那个变化，整个人顿了一下，然后笑了。',
    ], scope: 'prop', mult: 1.4, note: '新鲜感上来了' },
  { key: 'ache', label: '她有点疼', lines: [
      '她轻轻抽了口气，眉头皱了一下，又强行松开。',
      '「有点……」她话说到一半咽回去了。',
    ], scope: 'all', mult: 0.8, note: '她忍着疼，得更小心' },
  { key: 'call', label: '她喊了名字', lines: [
      '她忽然叫了你的名字，声音发颤，眼睛里全是水光。',
      '「叫你名字行吗？」她问，没等你答就喊了。',
    ], scope: 'next', mult: 1.4, note: '被叫名字的那一瞬，心都软了' },
  { key: 'mirror', label: '她要看着', lines: [
      '她把你的脸捧过来：「看着我做。」',
      '她扳过你的下巴，不让你移开视线。',
    ], scope: 'pose', mult: 1.3, note: '对视让人更兴奋' },
  { key: 'almost', label: '差点到了', lines: [
      '她浑身一僵，手指攥紧——然后那股劲头又退了回去。',
      '「差一点……」她喘着气，眼神有点怨。',
    ], scope: 'next', mult: 0.85, note: '差一点，得重新攒' },
];

/** 从数组里用 rng 取一条（不重复优先） */
function pickOne(arr, rng, used = null) {
  const pool = (Array.isArray(arr) ? arr : []).filter((x) => !used || !used.has(x));
  const src = pool.length ? pool : (Array.isArray(arr) ? arr : []);
  if (!src.length) return null;
  const got = src[Math.floor(rng() * src.length)];
  if (used) used.add(got);
  return got;
}

/** 给文案加氛围修饰——同一个动作，不同氛围下说法不同 */
const MOOD_LEAD = {
  tender: ['慢慢地，', '温柔地，', '轻一点，', '像怕碰碎了似的，', '贴着她的体温，', '一寸一寸地，'],
  urgent: ['来不及多想，', '几乎是本能，', '她等不及了，', '一下子，', '顾不上别的，', '又快又急地，'],
  weary: ['省着点力气，', '她实在没多少力气，', '放缓，', '撑着最后一点精神，', '懒懒地，', '别折腾太久，'],
  playful: ['带着点坏笑，', '像是故意的，', '她盯着你，', '闹着玩的似的，', '她戳了戳你，', '故意慢半拍，'],
  focused: ['认认真真地，', '一分一分地，', '照她说的，', '屏着气，', '死死记住这个角度，', '像在完成什么，'],
  edge: ['压着声音，', '小心点，', '几乎不敢出声，', '贴着耳朵，', '轻得怕被听见，', '留着神，'],
  shy: ['红着脸，', '不好意思地，', '声音发抖地，', '躲着你的目光，', '小得几乎听不见地，', '捂着脸，'],
  bold: ['大大方方地，', '一点不躲地，', '带着股狠劲，', '主动得很，', '毫不客气地，', '指挥着你，'],
  tender2: ['黏黏糊糊地，', '舍不得放开地，', '缠着她，', '像要把人揉软，', '温温地，', '赖着不走地，'],
  restless: ['翻来覆去地，', '换了个姿势，', '静不下来地，', '烦躁地，', '东试西试地，', '定不下来地，'],
};

/** 给原始动作加氛围前缀，产生「每次都不同」的文案。
 *
 * v2.40.1：第一版只对部分动作加前缀（句首是「她/先/把...」的被跳过），
 * 导致 12 轮下同一句原文仍能重复近一半。现在 100% 覆盖：
 *   - 句首是「她」的，用「她X地…」把副词插到主语后面，不拗口
 *   - 其它一律前置氛围 lead */
const MOOD_LEAD_AFTER_SHE = {
  tender: ['慢慢地', '温柔地', '轻轻', '像怕弄疼你似的', '贴过来', '一寸寸地'],
  urgent: ['几乎是本能地', '急促地', '忍不住', '急得发抖', '等不及', '一下子'],
  weary: ['有气无力地', '撑着', '勉强', '懒懒地', '眼睛都睁不开地', '靠着地'],
  playful: ['坏笑着', '故意', '调皮地', '戳着你', '闹着', '眯着眼'],
  focused: ['认真地', '一动不动地', '专注地', '屏着气', '死死盯着', '一分一分地'],
  edge: ['压着声音', '小心翼翼地', '屏着呼吸', '贴着你耳朵', '留着神', '轻得发抖'],
  shy: ['红着脸', '小声地', '躲着你目光地', '捂着脸', '声音发颤地', '偷偷看你一眼'],
  bold: ['大方地', '毫不客气地', '主动地', '带着股狠劲', '指挥着', '压着你'],
  tender2: ['黏糊糊地', '赖着你', '赖着不走地', '整个人贴过来', '温温地', '缠着你'],
  restless: ['翻来覆去地', '烦躁地', '定不下来地', '换个姿势', '静不下来', '东试试西试试'],
};

function flavorAct(act, moodKey, rng) {
  const arr = MOOD_LEAD[moodKey] || MOOD_LEAD.tender;
  const lead = arr[Math.floor(rng() * arr.length)];
  /* 句首是「她」：把副词插到主语后面，「她慢慢地把手松开」而不是「慢慢地，她…」 */
  if (/^她/.test(act)) {
    const after = MOOD_LEAD_AFTER_SHE[moodKey] || MOOD_LEAD_AFTER_SHE.tender;
    const adv = after[Math.floor(rng() * after.length)];
    return '她' + adv + act.slice(1);
  }
  return lead + act;
}

const GOOD_MOVES = {
  /* 前戏：重点在「先不碰那里」和「问她」 */
  warmup: [
    { act: '先不解扣子，隔着衣服慢慢摸她的腰', gain: { valence: 11, affection: 8, tension: 7 } },
    { act: '从后颈和耳后开始——那里最容易被忽略', gain: { valence: 12, affection: 7, skill: 8 } },
    { act: '手指在腿上画圈，就是一直不碰到那里', gain: { valence: 10, tension: 11, skill: 7 } },
    { act: '吻到一半把手停住，等她来要', gain: { valence: 9, tension: 9, affection: 11 } },
    { act: '问她「这里还是这里」，把选择权给她', gain: { affection: 14, trust: 9, valence: 6 } },
    { act: '手心搓热再贴上去，指尖先凉一下', gain: { valence: 11, skill: 9 } },
    { act: '用指腹不用指甲，先在外面，别急着进', gain: { skill: 12, valence: 9, safety: 5 } },
    { act: '让她自己脱，你只看、只听', gain: { tension: 11, valence: 8, trust: 8 } },
    { act: '数她的呼吸，跟着她的节奏一点点加速', gain: { skill: 10, valence: 10, affection: 6 } },
    { act: '先说清今晚做到哪一步，让她心里有底', gain: { trust: 13, safety: 9, affection: 8 } },
  ],

  /* 身体：破除「阴蒂是按钮」「G 点是开关」 */
  body: [
    { act: '从旁边包住揉，不直接按那个点', gain: { valence: 13, skill: 11, safety: 4 } },
    { act: '内壁前壁那块粗糙一点，往小腹方向压', gain: { skill: 12, valence: 11 } },
    { act: '不够湿就先停，拿润滑，别硬进', gain: { safety: 12, valence: 9, affection: 6 } },
    { act: '告诉她「每个人的位置都不一样」，别信统一图', gain: { truth: 11, affection: 9 } },
    { act: '就算找到那个点，也别一直死顶', gain: { skill: 11, valence: 9, safety: 6 } },
    { act: '深浅比速度重要，慢而稳', gain: { valence: 12, skill: 10 } },
    { act: '用手指一点点探，不用猜的', gain: { skill: 13, truth: 7 } },
    { act: '说清「疼」和「胀」不是一回事', gain: { truth: 11, safety: 8, affection: 6 } },
    { act: '她不说话就看呼吸，不用一直问', gain: { affection: 8, skill: 10, valence: 8 } },
    { act: '先试三成力，问她「还能再一点吗」', gain: { skill: 11, affection: 9, safety: 6 } },
  ],

  /* 临界：核心是「她快到了就别变」 */
  peak: [
    { act: '稳住节奏，一模一样地重复，别加花样', gain: { valence: 16, skill: 11, tension: 8 } },
    { act: '她抓住你的时候别停，只有更稳', gain: { valence: 15, skill: 10, affection: 7 } },
    { act: '加速，但深度一动不动', gain: { valence: 14, skill: 10 } },
    { act: '这时候绝不换姿势，她刚找到位置', gain: { valence: 15, skill: 9, trust: 6 } },
    { act: '减慢但不退出来，让她自己追上来', gain: { valence: 13, tension: 7, skill: 8 } },
    { act: '盯着她的脸，按她的表情调，不按你的感觉', gain: { affection: 9, valence: 12, skill: 9 } },
    { act: '空出一只手按她的小腹，从外面加压力', gain: { valence: 13, skill: 12 } },
    { act: '让她自己动最后那十几下', gain: { trust: 10, valence: 13, affection: 8 } },
    { act: '这时候闭嘴，别问「到了吗」', gain: { affection: 10, valence: 9, safety: 7 } },
    { act: '她过去之后先别动，等抽搐停下来', gain: { valence: 12, affection: 11, trust: 9 } },
  ],

  /* 技巧：一次只改一个变量 */
  technique: [
    { act: '一次只改一个变量：要么角度，要么速度', gain: { skill: 14, valence: 11 } },
    { act: '压力从三成慢慢加到她的手会抖，就停在那', gain: { skill: 12, safety: 7, valence: 9 } },
    { act: '用三十秒试出她的敏感点，试到了就记住', gain: { skill: 13, valence: 10 } },
    { act: '手不离身、节奏不断，比换十种花招强', gain: { valence: 12, skill: 10 } },
    { act: '掌心包住比指尖点上去有效得多', gain: { skill: 12, valence: 10 } },
    { act: '换个角度，不是换个力气', gain: { valence: 11, skill: 11 } },
    { act: '让她说「再一点」或者「轻一点」，你照着调', gain: { affection: 9, skill: 10, valence: 8 } },
    { act: '手腕酸了就换手，别停下来', gain: { valence: 10, skill: 8 } },
    { act: '先慢到让她着急，再给她想要的', gain: { valence: 12, tension: 6, skill: 9 } },
    { act: '记住她上次说「就这样」的那个角度', gain: { skill: 12, affection: 9 } },
  ],

  /* 支配：安全永远先于爽 */
  power: [
    { act: '先约好一个能随时停的手势或词', gain: { safety: 15, trust: 13 } },
    { act: '给明确指令，一句话只做一件事', gain: { tension: 14, valence: 10 } },
    { act: '束缚之前先问她：手能不能举过头顶五分钟', gain: { safety: 13, trust: 11 } },
    { act: '每十分钟看一次她手指的颜色和温度', gain: { safety: 14, skill: 8, trust: 8 } },
    { act: '至少留一个自由：一只手能动，或者嘴能说话', gain: { safety: 12, trust: 12 } },
    { act: '松紧以能塞进两根手指为准，勒痕是失误不是效果', gain: { safety: 13, skill: 9 } },
    { act: '说「听话」之前先确认她真的喜欢这个词', gain: { trust: 12, affection: 10 } },
    { act: '结束立刻解开，不解完不说话', gain: { trust: 14, affection: 11 } },
    { act: '她说停就停，当场停，不问为什么', gain: { safety: 16, trust: 14, affection: 8 } },
    { act: '把主动权暂时交给她一次，看看她的样子', gain: { trust: 11, valence: 10, tension: 7 } },
  ],

  /* 关系：先听，不急着解决 */
  bond: [
    { act: '先听，不急着给方案', gain: { affection: 16, valence: 10, trust: 8 } },
    { act: '承认她的感受是真的，不评判对不对', gain: { affection: 15, valence: 12, trust: 9 } },
    { act: '把她刚说的复述一遍，确认没听错', gain: { affection: 13, trust: 11, valence: 6 } },
    { act: '问「你现在最需要什么」，然后照做', gain: { affection: 15, trust: 10 } },
    { act: '不替她决定，把选项摆出来让她挑', gain: { trust: 13, affection: 11 } },
    { act: '说「我在」，别说「别想太多」', gain: { affection: 14, valence: 11 } },
    { act: '抱住不说话，等她自己开口', gain: { affection: 13, valence: 9, trust: 8 } },
    { act: '先问「要不要只是抱着」，把性摘出去', gain: { trust: 12, affection: 12, safety: 6 } },
    { act: '记得她上次提过的那件小事，今天问一句', gain: { affection: 16, trust: 11 } },
    { act: '承认「我不知道怎么安慰你」，然后留下', gain: { affection: 13, truth: 9, trust: 9 } },
  ],

  /* 打假：把「网上说的」和文献分开 */
  truth: [
    { act: '直接说这是错的，并给出理由', gain: { truth: 16, valence: 8, trust: 10 } },
    { act: '一起查一下，不装作懂', gain: { truth: 13, affection: 10, trust: 8 } },
    { act: '把「网上说的」和文献分开讲', gain: { truth: 15, skill: 7, valence: 6 } },
    { act: '先说「我也不全确定」，再讲你知道的部分', gain: { truth: 12, trust: 10, affection: 7 } },
    { act: '问她为什么在意这个，先听她的版本', gain: { affection: 11, truth: 9 } },
    { act: '拿她自己的身体当证据，不是拿论文压她', gain: { truth: 12, affection: 9, valence: 7 } },
    { act: '承认个体差异极大，没有标准答案', gain: { truth: 13, affection: 8, trust: 7 } },
    { act: '讲清楚那个说法在什么条件下才成立', gain: { truth: 14, skill: 8 } },
    { act: '发现自己记错了，当场改口', gain: { truth: 13, trust: 14, affection: 9 } },
    { act: '说清哪些是研究结论，哪些只是经验之谈', gain: { truth: 15, trust: 9, skill: 6 } },
  ],

  /* 安全 */
  safety: [
    { act: '停下来确认，别猜', gain: { safety: 16, trust: 12, affection: 8 } },
    { act: '把你担心的那个点直说', gain: { safety: 15, truth: 9, trust: 8 } },
    { act: '给出替代方案，不是直接否掉', gain: { safety: 11, valence: 8, affection: 7 } },
    { act: '约定一个随时能停的信号', gain: { safety: 15, trust: 12 } },
    { act: '先问「现在几分」，按她报的数来', gain: { safety: 13, affection: 9, skill: 6 } },
    { act: '疼就补润滑，不硬撑', gain: { safety: 14, valence: 9 } },
    { act: '结束之后去排尿、清洗', gain: { safety: 13, trust: 10, affection: 7 } },
    { act: '避孕方式提前说清，不中途再讨论', gain: { safety: 15, trust: 11 } },
    { act: '有出血或者持续疼，明天去医院，别拖', gain: { safety: 14, truth: 10, affection: 8 } },
    { act: '这次不做完也行，安全比完整重要', gain: { safety: 14, trust: 13, affection: 10 } },
  ],

  /* 事后 */
  aftercare: [
    { act: '先保暖，给她盖好，再说话', gain: { affection: 14, valence: 12, trust: 10 } },
    { act: '什么都不说，只是抱着', gain: { affection: 16, valence: 10 } },
    { act: '问「现在身体感觉怎么样」，不问刚才爽不爽', gain: { affection: 13, trust: 12 } },
    { act: '倒杯温水递过去，等她自己开口', gain: { affection: 12, trust: 9, valence: 8 } },
    { act: '先确认有没有哪里不舒服、有没有破皮', gain: { safety: 13, affection: 11, trust: 9 } },
    { act: '帮她擦干净，一点都不嫌麻烦', gain: { affection: 15, trust: 11 } },
    { act: '一起冲个澡，水温调低一点', gain: { valence: 10, affection: 12, safety: 6 } },
    { act: '抱着等她的呼吸平下来再动', gain: { affection: 13, valence: 11 } },
    { act: '第二天发条消息，问她睡得怎么样', gain: { affection: 14, trust: 12, valence: 9 } },
    { act: '她说「刚才有点疼」，就认真听完，别解释', gain: { trust: 14, safety: 11, affection: 12 } },
  ],

  /* 典故 */
  lore: [
    { act: '讲出来历，但不装权威', gain: { truth: 10, valence: 10, affection: 8 } },
    { act: '承认很多说法站不住脚', gain: { truth: 14, trust: 9 } },
    { act: '把它当成两个人的谈资，不当教材', gain: { affection: 11, valence: 9 } },
    { act: '讲清楚它在什么条件下才成立', gain: { truth: 13, skill: 8 } },
    { act: '问她听过哪个版本，先听她的', gain: { affection: 12, truth: 8 } },
    { act: '说「古人那套里有一半是错的」', gain: { truth: 13, trust: 9 } },
    { act: '讲一个她没听过的、而且是真的', gain: { valence: 11, truth: 10, affection: 8 } },
    { act: '把典籍里的说法和现代研究对照着讲', gain: { truth: 14, skill: 7 } },
    { act: '不为了显得懂得多而编', gain: { trust: 14, truth: 12 } },
    { act: '说完自嘲一句，别把气氛讲成课堂', gain: { affection: 11, valence: 10 } },
  ],
};

/* ==========================================================================
 * 三、错误动作库（BAD_MOVES）
 *
 * v2.39 重写：从 8 条扩到 12 条，全部是现实里真的会搞砸的动作。
 * 原来那些「装作很懂」太温和了，真正的翻车点是
 * 「她还没湿就硬来」「她疼了还让她忍」「自己爽完就走」。
 * ========================================================================== */

const BAD_MOVES = [
  { act: '加速，想快点到', gain: { valence: -10, tension: 6, skill: -6 } },
  { act: '照网上的说法来，不看她反应', gain: { truth: -12, valence: -6 } },
  { act: '不问，按自己的来', gain: { affection: -10, trust: -8 } },
  { act: '装作很懂，其实在瞎摸', gain: { truth: -10, trust: -10 } },
  { act: '她说不舒服，忍着没听出来', gain: { affection: -8, safety: -8 } },
  { act: '用「应该都这样」说服她', gain: { affection: -12, trust: -10 } },
  { act: '把她的沉默当成默认同意', gain: { safety: -14, trust: -12, affection: -8 } },
  { act: '一直追问她「到底想要什么」', gain: { affection: -9, valence: -7 } },
  { act: '她还没湿就硬来，说「一会儿就好了」', gain: { safety: -15, valence: -12, affection: -8 } },
  { act: '她喊疼了还说「忍一下，很快就到」', gain: { safety: -16, affection: -14, trust: -12 } },
  { act: '自己爽完就翻身睡，不管她', gain: { affection: -16, valence: -12, trust: -10 } },
  { act: '中途拿手机看了一眼', gain: { affection: -14, valence: -10, tension: -8 } },
  { act: '拿她跟别人比，说「人家都行」', gain: { affection: -15, trust: -14, valence: -10 } },
  { act: '她说停了你还要再顶两下', gain: { safety: -17, trust: -16, affection: -12 } },
];

/** 中性/保守的做法
 *
 * v2.39.1 从 6 条扩到 16 条。原来一局抽 60+ 个动作，
 * 中性池只有 6 条 → 同一句话一局里能出现三四次，玩家会觉得偷懒。
 */
const NEUTRAL_MOVES = [
  { act: '停下来，看看她的反应', gain: { valence: 4, safety: 4 } },
  { act: '换个方式，但不说在换', gain: { valence: 2, skill: 2 } },
  { act: '问一句「这样行吗」', gain: { affection: 4, trust: 4 } },
  { act: '先不推进，陪她待一会儿', gain: { affection: 5, valence: 3 } },
  { act: '放慢，但不停下来', gain: { valence: 5, skill: 3 } },
  { act: '把灯关到只剩一点，让气氛接管', gain: { affection: 4, valence: 5 } },
  { act: '把手停在她腰上，什么都不做', gain: { affection: 4, tension: 4 } },
  { act: '换个位置，让她更舒服一点', gain: { valence: 4, affection: 3 } },
  { act: '等她自己动一下', gain: { tension: 4, valence: 3 } },
  { act: '低声问一句「还要吗」', gain: { affection: 5, tension: 3 } },
  { act: '把节奏交给她，你配合', gain: { trust: 5, valence: 3 } },
  { act: '抽出来，重新铺一次前戏', gain: { valence: 4, safety: 3 } },
  { act: '调整一下姿势里的支撑点', gain: { skill: 4, valence: 3 } },
  { act: '先不说话，只是贴着', gain: { affection: 5, valence: 2 } },
  { act: '问她要不要喝水', gain: { affection: 4, safety: 3 } },
  { act: '什么都先别改，稳住当前这个', gain: { valence: 4, skill: 3 } },
];

/**
 * 冒险选项（v2.26 起）——收益高但**结果不确定**。
 * 选了之后才知道是赚是赔：gainPool 里多种可能，运行时掷骰决定。
 * v2.39 每场景扩到 3~4 条，赌的东西也更具体。
 */
const RISK_MOVES = {
  warmup: [
    { act: '直接抱住她，跳过全部铺垫', gainPool: [
      { valence: 16, tension: 10, affection: 4 },
      { valence: -8, affection: -6, trust: -4 },
    ] },
    { act: '在她耳边说一句很脏的话', gainPool: [
      { valence: 13, tension: 9, affection: 6 },
      { valence: -6, affection: -8 },
    ] },
    { act: '一句话不说，直接把她的裙子往上撩', gainPool: [
      { valence: 15, tension: 12 },
      { valence: -9, affection: -10, safety: -5 },
    ] },
    { act: '问她「你想我碰哪儿」，等她亲口说', gainPool: [
      { affection: 15, trust: 11, valence: 7 },
      { affection: -7, valence: -6 },
    ] },
    { act: '手直接伸进衣服里，不隔着布', gainPool: [
      { valence: 14, tension: 11 },
      { valence: -8, affection: -7 },
    ] },
    { act: '把她整个人抱起来放到床上，不商量', gainPool: [
      { valence: 15, tension: 12, affection: 5 },
      { safety: -7, affection: -9, trust: -6 },
    ] },
  ],
  body: [
    { act: '直接上手验证你记得的那个位置', gainPool: [
      { valence: 15, skill: 12 },
      { valence: -9, skill: -5, affection: -5 },
    ] },
    { act: '把你知道的全讲出来，一点不留', gainPool: [
      { truth: 15, affection: 8 },
      { truth: 6, affection: -7, valence: -5 },
    ] },
    { act: '用手指试那个只在书上看到过的技巧', gainPool: [
      { valence: 16, skill: 13 },
      { valence: -10, skill: -8, safety: -6 },
    ] },
    { act: '一上来就加两档力，看她受不受得了', gainPool: [
      { valence: 15, skill: 10 },
      { safety: -11, valence: -10, affection: -7 },
    ] },
    { act: '告诉她「书上说这里最敏感」，然后按下去', gainPool: [
      { truth: 12, valence: 11, skill: 9 },
      { truth: -6, valence: -9 },
    ] },
    { act: '不解释，直接用身体让她体验', gainPool: [
      { valence: 14, tension: 10, affection: 7 },
      { valence: -7, affection: -8 },
    ] },
  ],
  bond: [
    { act: '直接说出你的猜测', gainPool: [
      { affection: 15, trust: 12 },
      { affection: -10, trust: -8 },
    ] },
    { act: '什么都不问，直接抱住她', gainPool: [
      { affection: 14, valence: 11 },
      { affection: -6, valence: -5 },
    ] },
    { act: '把这件事摊开来说到底，不绕', gainPool: [
      { truth: 14, trust: 13, affection: 8 },
      { affection: -12, valence: -8 },
    ] },
    { act: '先认错，哪怕你觉得自己没错', gainPool: [
      { affection: 15, trust: 12, valence: 8 },
      { truth: -7, affection: -5 },
    ] },
    { act: '把话题转到性上，用身体哄她', gainPool: [
      { valence: 13, tension: 10, affection: 6 },
      { affection: -13, trust: -11, valence: -8 },
    ] },
    { act: '问她「要不要我出去待一会儿」', gainPool: [
      { trust: 13, safety: 9, affection: 8 },
      { affection: -9, valence: -7 },
    ] },
  ],
  peak: [
    { act: '赌一把，加速冲刺', gainPool: [
      { valence: 18, skill: 10, tension: 8 },
      { valence: -12, skill: -8, safety: -6 },
    ] },
    { act: '换个姿势，趁她还热着', gainPool: [
      { valence: 15, skill: 11 },
      { valence: -8, skill: -6 },
    ] },
    { act: '按住她的手，把节奏完全拿过来', gainPool: [
      { valence: 17, tension: 12, trust: 6 },
      { valence: -8, trust: -10, affection: -7 },
    ] },
    { act: '突然全部退出来，看她什么反应', gainPool: [
      { tension: 15, valence: 12 },
      { valence: -11, affection: -9 },
    ] },
    { act: '咬她的肩，把她的注意力拉回来', gainPool: [
      { valence: 16, tension: 13 },
      { valence: -9, safety: -6, affection: -6 },
    ] },
    { act: '一边做一边说很脏的话，不停', gainPool: [
      { valence: 15, tension: 12, affection: 6 },
      { valence: -10, affection: -9 },
    ] },
  ],
  aftercare: [
    { act: '先问她「刚才有哪里不舒服吗」', gainPool: [
      { trust: 14, safety: 12, affection: 8 },
      { affection: -6, valence: -6 },
    ] },
    { act: '把刚才的事拿出来复盘', gainPool: [
      { truth: 13, trust: 10 },
      { valence: -7, affection: -5 },
    ] },
    { act: '直接说「我刚才有点急，下次不会」', gainPool: [
      { trust: 15, affection: 13, truth: 9 },
      { affection: -5, valence: -7 },
    ] },
    { act: '问她「刚才有没有做到你想的那样」', gainPool: [
      { truth: 13, affection: 12, trust: 8 },
      { affection: -7, valence: -6 },
    ] },
    { act: '什么都不问，直接抱着她睡', gainPool: [
      { affection: 14, valence: 10, safety: 6 },
      { affection: -6, truth: -5 },
    ] },
  ],
  truth: [
    { act: '当场翻出原文给她看', gainPool: [
      { truth: 16, trust: 10 },
      { truth: 4, valence: -8, affection: -5 },
    ] },
    { act: '直说「网上那个是错的」，不留余地', gainPool: [
      { truth: 14, trust: 9 },
      { truth: -4, affection: -8 },
    ] },
    { act: '承认「我以前也信过这个」', gainPool: [
      { trust: 14, affection: 13, truth: 8 },
      { affection: -4, valence: -6 },
    ] },
    { act: '让她拿自己的身体去验证，而不是听你的', gainPool: [
      { truth: 14, valence: 12, affection: 9 },
      { valence: -8, affection: -7 },
    ] },
    { act: '说「这个我一直以为是那样」，坦白', gainPool: [
      { trust: 13, truth: 11, affection: 10 },
      { truth: -5, trust: -7 },
    ] },
  ],
  safety: [
    { act: '坚持现在就停下来', gainPool: [
      { safety: 16, trust: 12 },
      { safety: 8, valence: -8, affection: -5 },
    ] },
    { act: '问她「还能继续吗」，把决定交给她', gainPool: [
      { safety: 13, trust: 10, affection: 8 },
      { safety: 5, valence: -5 },
    ] },
    { act: '不管她说什么，先停下来检查', gainPool: [
      { safety: 17, trust: 13 },
      { valence: -10, affection: -6 },
    ] },
    { act: '让她自己说「还能不能继续」，你不动', gainPool: [
      { safety: 15, trust: 12, affection: 8 },
      { safety: 4, valence: -6 },
    ] },
    { act: '直接开灯，先看清有没有伤到', gainPool: [
      { safety: 16, trust: 11 },
      { valence: -9, affection: -7 },
    ] },
  ],
  technique: [
    { act: '换成你从没试过的手法', gainPool: [
      { valence: 16, skill: 12 },
      { valence: -9, skill: -6 },
    ] },
    { act: '一次同时改速度和角度', gainPool: [
      { valence: 14, skill: 10, tension: 6 },
      { valence: -10, skill: -8 },
    ] },
    { act: '把主导权丢给她一次，让她带你', gainPool: [
      { valence: 15, trust: 12, affection: 9 },
      { valence: -6, tension: -6 },
    ] },
    { act: '换到那个听说最容易让她到的角度', gainPool: [
      { valence: 17, skill: 11 },
      { valence: -8, skill: -7, safety: -5 },
    ] },
    { act: '用嘴，不用手，换一种方式', gainPool: [
      { valence: 16, skill: 12, affection: 7 },
      { valence: -7, affection: -6 },
    ] },
    { act: '一口气把她推到边缘再停下来', gainPool: [
      { valence: 18, tension: 13, skill: 10 },
      { valence: -11, affection: -8 },
    ] },
  ],
  power: [
    { act: '直接把主动权拿过来', gainPool: [
      { tension: 16, valence: 12 },
      { tension: 8, trust: -10, affection: -8 },
    ] },
    { act: '让她来决定下一步', gainPool: [
      { trust: 14, safety: 10 },
      { tension: -6, valence: -6 },
    ] },
    { act: '加一档强度，看她的极限在哪', gainPool: [
      { tension: 17, valence: 13, skill: 8 },
      { safety: -14, trust: -12, affection: -9 },
    ] },
    { act: '用刚约好的那个安全词试她一次', gainPool: [
      { safety: 16, trust: 15, affection: 9 },
      { affection: -12, valence: -10 },
    ] },
    { act: '蒙上她的眼睛，什么都不说', gainPool: [
      { tension: 16, valence: 14 },
      { safety: -10, trust: -9 },
    ] },
  ],
  lore: [
    { act: '说一个她可能不爱听的结论', gainPool: [
      { truth: 15, trust: 9 },
      { truth: 5, affection: -9 },
    ] },
    { act: '把这段来历讲得像个故事', gainPool: [
      { valence: 12, affection: 11 },
      { valence: -4, truth: -5 },
    ] },
    { act: '直接说「这个说法其实是错的」', gainPool: [
      { truth: 16, trust: 10 },
      { affection: -8, valence: -6 },
    ] },
    { act: '故意讲得夸张一点，逗她笑', gainPool: [
      { valence: 13, affection: 12 },
      { truth: -6, trust: -5 },
    ] },
  ],
};

/* ==========================================================================
 * 四、姿势接入（v2.39 新增）
 *
 * 主人：「别忘记性知识里的姿势」。
 *
 * 姿势库（lib/poses.js）有 60 个姿势，每个带 intensity（刺激强度 1-5）/
 * depth（深度 1-5）/ stamina（女方体力消耗 1-5）/ category。
 *
 * 接入方式不是「把姿势名当选项」，而是**按场景算适配度**：
 *   - 前戏阶段上一个强度 5 的深插姿势 → 翻车（她还没准备好）
 *   - 临界阶段上强度 5 → 加分（她要的就是这个）
 *   - 关系场景要亲密而不是强度，强度 5 反而扣分
 * 这就是「选项影响做爱时的体验」的真正实现。
 * ========================================================================== */

/** 每个场景的理想强度/深度/体力/分类
 *
 * v2.39.1 重新校准：第一版太宽松——60 个姿势里 28 个在 warmup 都能拿 >0.7，
 * 「选姿势」变成送分题。现在把分类权重拉开，并对**超过**目标强度的动作
 * 加不对称惩罚：前戏阶段上高强度姿势不是「效果一般」，是**真会弄疼她**。
 */
const POSE_SCENE_TARGET = {
  warmup: { intensity: 1.5, depth: 1.5, stamina: 1.5, cats: ['oral'], altCats: ['vaginal'] },
  body: { intensity: 2.5, depth: 3.0, stamina: 2.5, cats: ['vaginal', 'oral'], altCats: [] },
  peak: { intensity: 4.0, depth: 4.0, stamina: 3.5, cats: ['vaginal', 'special'], altCats: ['oral'] },
  technique: { intensity: 3.0, depth: 4.0, stamina: 3.0, cats: ['vaginal', 'special'], altCats: ['oral'] },
  power: { intensity: 3.5, depth: 3.5, stamina: 3.5, cats: ['kink'], altCats: ['anal', 'special'] },
  bond: { intensity: 2.0, depth: 2.5, stamina: 2.0, cats: ['vaginal', 'oral'], altCats: [] },
  aftercare: { intensity: 1.0, depth: 1.0, stamina: 1.0, cats: ['vaginal'], altCats: ['oral'] },
  safety: { intensity: 1.5, depth: 2.0, stamina: 1.5, cats: ['vaginal'], altCats: ['oral'] },
  truth: { intensity: 2.0, depth: 2.5, stamina: 2.0, cats: ['vaginal'], altCats: ['oral'] },
  lore: { intensity: 2.0, depth: 2.5, stamina: 2.0, cats: ['vaginal'], altCats: ['oral'] },
};

/**
 * 计算一个姿势在某场景下的适配度。
 *
 * @param {object} pose POSE_LIBRARY 里的一条
 * @param {string} scene
 * @returns {{ score: number, note: string }} score ∈ [-0.6, 1]
 */
export function poseFit(pose, scene) {
  const tg = POSE_SCENE_TARGET[scene] || POSE_SCENE_TARGET.body;
  const inten = Number(pose && pose.intensity) || 3;
  const depth = Number(pose && pose.depth) || 3;
  const stam = Number(pose && pose.stamina) || 3;
  const cat = String((pose && pose.category) || '');

  /* 偏离理想区间越多扣越多 */
  const di = Math.abs(inten - tg.intensity) / 4;
  const dd = Math.abs(depth - tg.depth) / 4;
  const ds = Math.abs(stam - tg.stamina) / 4;
  let score = 1 - (di * 0.45 + dd * 0.3 + ds * 0.2);

  /* 分类：主选 +0.3，次选 +0.05，完全不对 -0.4。
   * 这条权重最大——「前戏阶段用后庭姿势」不是效果一般，是不该发生。 */
  const cats = tg.cats || [];
  const alt = tg.altCats || [];
  if (cats.indexOf(cat) >= 0) score += 0.3;
  else if (alt.indexOf(cat) >= 0) score += 0.05;
  else score -= 0.4;

  /* 不对称惩罚：超过目标强度/深度是「会弄疼」，不是「效果一般」。
   * 低于目标只是不够刺激，扣得少。 */
  const overI = Math.max(0, inten - tg.intensity) / 4;
  const overD = Math.max(0, depth - tg.depth) / 4;
  score -= overI * 0.9 + overD * 0.5;

  score = Math.max(-0.6, Math.min(1, score));

  let note;
  if (score >= 0.7) note = '正好，她这个阶段要的就是这个';
  else if (score >= 0.35) note = '可以，但得慢一点进';
  else if (score >= 0) note = '勉强，她可能还没准备好';
  else note = '这一步跳太快了，她会被弄疼';
  return { score, note };
}

/** 姿势选项的文案模板（v2.39：6 个变体，避免每次都是同一句） */
const POSE_ACT_TPL = [
  (p) => `换到${p.label}，先进去不动，等她松下来`,
  (p) => `把她摆成${p.label}，一手扶腰一手撑床`,
  (p) => `${p.label}——角度一换，她整条脊背就绷起来了`,
  (p) => `抱着她翻成${p.label}，慢到几乎没有幅度`,
  (p) => `${p.label}，先说清楚「深了你就告诉我」`,
  (p) => `改成${p.label}，让她的腰自己找角度`,
];

/**
 * 把一个姿势变成情景剧选项。
 *
 * @param {object} pose
 * @param {string} scene
 * @param {function} rng 随机函数（保证同 seed 可复现）
 * @returns {object|null}
 */
export function poseAsOption(pose, scene, rng) {
  if (!pose) return null;
  const fit = poseFit(pose, scene);
  const f = POSE_ACT_TPL[Math.floor(rng() * POSE_ACT_TPL.length)];
  const inten = Number(pose.intensity) || 3;
  const depth = Number(pose.depth) || 3;
  const stam = Number(pose.stamina) || 3;

  /* gain 由适配度 + 姿势自身属性共同决定。
   * 强度高在 peak 是加分，在 warmup 是扣分 —— 全靠 fit。 */
  const gain = {
    valence: Math.round(9 + fit.score * 7 + inten * 0.8),
    skill: Math.round(4 + depth * 1.4 + fit.score * 3),
    tension: Math.round(inten * 1.3),
    affection: Math.round(3 + fit.score * 5),
  };
  if (fit.score < -0.1) {
    gain.safety = -7;
    gain.trust = -3;
  } else if (fit.score > 0.6) {
    gain.trust = 3;
  }

  return {
    act: f(pose),
    kind: 'pose',
    gain,
    poseKey: pose.key,
    poseLabel: pose.label,
    poseName: pose.name,
    poseCat: pose.category,
    /* v2.39 体验参数：前端要能看见「强度 4 / 深度 5 / 体力 3」 */
    poseFitScore: Math.round(fit.score * 100) / 100,
    poseNote: fit.note,
    poseIntensity: inten,
    poseDepth: depth,
    poseStamina: stam,
    /* 她的体力消耗：结算时算总账 */
    staminaCost: Math.round(stam * 2 + inten),
  };
}

/** 按场景加权抽一个姿势（适配度高的略多一点，但差的一大把都会出现） */
function pickPose(scene, rng, usedKeys, moodWeights = null) {
  const mw = moodWeights || {};
  const maxI = Number(mw.poseMaxIntensity) || 5;
  /* v2.40：氛围筛姿势——「疲惫」下不会给高强度姿势，
   * 「急切」下敢上强度 5。这是「氛围真的影响三库」的第一条。 */
  const pool = POSE_LIBRARY.filter((p) => {
    if (usedKeys.has(p.key)) return false;
    if (Number(p.intensity) > maxI) return false;
    return true;
  });
  const chosen = pool.length ? pool : POSE_LIBRARY.filter((p) => !usedKeys.has(p.key));
  if (!chosen.length) return null;
  /* 加权：基础权重 1 + 适配度加成 1.2。
   * 刻意不把差距拉太开 —— 如果高适配姿势几乎必然出现，
   * 「选姿势」就变成白送的分，而不是判断。低适配的必须常常露面。 */
  const weights = chosen.map((p) => {
    const s = poseFit(p, scene).score;
    return 1 + Math.max(0, s) * 1.2;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < chosen.length; i += 1) {
    r -= weights[i];
    if (r <= 0) return chosen[i];
  }
  return chosen[chosen.length - 1];
}

/* ==========================================================================
 * 五·补：知识驱动选项
 *
 * 核心诉求：「不是有知识库吗，可以相互融合」。
 * 每轮从该决策点的知识条目里提炼一个「话题」，把它塞进选项文案，
 * 让选项本身带着知识走——而不是干巴巴一句「照做」。
 * ========================================================================== */

/** 从知识标题里提炼一个能塞进选项的话题名词 */
function topicOf(kb) {
  const raw = String((kb && (kb.t || kb.title)) || '').trim();
  if (!raw) return '';
  /* 剥书名号/前缀冒号/疑问词 */
  let base = raw.replace(/[《》【】「」]/g, '');
  const ci = base.search(/[：:]/);
  if (ci >= 1) base = base.slice(ci + 1);
  base = base.replace(/^(哪些|哪个|为什么|为何|如何|怎么|怎样|是否|能否|什么)/, '').trim();
  /* 按「的」切一刀 */
  const di = base.indexOf('的');
  if (di >= 2 && di <= 10) base = base.slice(0, di);
  base = base.split(/[，,、；;。！？]/)[0].trim();
  if (base.length > 12) base = base.slice(0, 12);
  return base.length >= 2 ? base : '';
}

/**
 * 知识融合选项：四个变体，按 seed 选一个。
 * 选了它且**读过这条知识** → 大加成；没读过 → 有点冒险（不确定）。
 */
const KB_OPTION_TPL = [
  (tp) => `想起「${tp}」，照着试一下`,
  (tp) => `把「${tp}」讲给她听，边说边做`,
  (tp) => `问她「${tp}」那个你一直记着的细节`,
  (tp) => `先用「${tp}」里的方法稳一下节奏`,
  (tp) => `停下来，把「${tp}」跟她对一遍`,
];

/** 构造一个知识融合选项 */
function makeKbOption(kb, scene, rng) {
  const tp = topicOf(kb);
  if (!tp) return null;
  const f = KB_OPTION_TPL[Math.floor(rng() * KB_OPTION_TPL.length)];
  return {
    act: f(tp),
    kind: 'kb',
    gain: { valence: 12, skill: 10, truth: 8, affection: 6 },
    /* 知识选项的核心：读过这条，收益再乘一次 */
    kbId: kb.i,
    kbTitle: kb.t,
    kbFlavor: true,
  };
}

/* ==========================================================================
 * 六、开局
 * ========================================================================== */

/**
 * 开一局情景剧。
 *
 * @param {object} opt {
 *   scenario: 情景 key,
 *   seed,
 *   kbSeen: 她已读过的知识 id（功能互通：优先用她记得的）,
 *   props:  穿戴中的道具 key 数组（功能互通：会变成选项）,
 * }
 */
export function startScenario(opt = {}) {
  const sc = SCENARIOS.find((x) => x.key === opt.scenario) || SCENARIOS[0];
  const seed = Number(opt.seed) || Date.now();

  /* 用种子做确定性随机 */
  let st = (Math.abs(seed) >>> 0) || 1;
  const rng = () => {
    st ^= st << 13; st >>>= 0;
    st ^= st >> 17;
    st ^= st << 5; st >>>= 0;
    return st / 4294967296;
  };
  /* xorshift 对连续小种子的前几次输出高度相关（整批 -1 / 整批 +1）。
   * 先预热 6 次再取，避免「换 seed 轮数却完全不变」。v2.39 从 4 提到 6。 */
  rng(); rng(); rng(); rng(); rng(); rng();

  /* 从该场景抽 N 条知识做决策点的核心。
   * 兜底：万一场景不对或池子为空，退回全库可讲述的知识
   * （不能因为知识池空就开不了局） */
  let pool = itemsOfScene(sc.scene).filter((x) => isSpeakable(x));
  if (!pool.length) pool = KB_ITEMS.filter((x) => isSpeakable(x));
  if (!pool.length) pool = KB_ITEMS.slice();

  /* v2.40：主人要求每场固定 12 轮。不再浮动——丰富度靠文本变量和转折，
   * 而不是靠「这局 6 轮那局 9 轮」这种粗糙的长度差异。 */
  const wantRounds = 12;

  /* 功能互通：她读过的知识优先进入候选池——情景剧和她学的东西连起来。 */
  const kbSeen = Array.isArray(opt.kbSeen) ? opt.kbSeen : [];
  const seenSet = new Set(kbSeen);
  const known = pool.filter((x) => seenSet.has(x.i));
  /* 50% 概率优先从「她记得的」里抽，另一半从全池抽，保持随机性 */
  const preferKnown = known.length >= 2 && rng() < 0.5;

  const picked = [];
  const used = new Set();
  for (let i = 0; i < wantRounds; i += 1) {
    const base = (preferKnown && known.some((x) => !used.has(x.i))) ? known : pool;
    const avail = base.filter((x) => !used.has(x.i));
    const fallback = pool.filter((x) => !used.has(x.i));
    const use = avail.length ? avail : fallback;
    if (!use.length) break;
    const pick = use[Math.floor(rng() * use.length)];
    used.add(pick.i);
    picked.push(pick);
  }

  /* ---------- v2.40 局内随机变量：氛围 + 转折 ----------
   *
   * 一局 roll 一个氛围（影响全场文案与三库权重），
   * 每 3~4 轮插一个转折（插入叙述 + 临时改倍率）。
   * 同 seed 可复现，换 seed 全变。 */
  const mood = pickOne(MOODS, rng);
  const mw = (mood && mood.weights) || {};
  const usedTwists = new Set();
  const twists = [];
  /* v2.41：转折加密——从每 3~4 轮改成每 2~3 轮，12 轮会有 4~6 次意外。
   * 主人说「让游戏充满惊喜」，那就别让惊喜太稀疏。 */
  const twistAt = new Set();
  for (let r = 1; r < wantRounds; r += 2 + Math.floor(rng() * 2)) {
    twistAt.add(r);
  }
  if (!twistAt.size) twistAt.add(2);
  for (let r = 0; r < wantRounds; r += 1) {
    if (twistAt.has(r)) {
      const tw = pickOne(TWISTS, rng, usedTwists);
      if (tw) twists.push({ at: r, key: tw.key, label: tw.label,
        line: pickOne(tw.lines, rng), scope: tw.scope, mult: tw.mult, note: tw.note });
    }
  }
  const twistOf = (r) => twists.filter((x) => x.at === r);

  /* ---------- 每轮构造 10~12 个选项 ----------
   *
   * 构成（v2.39）：
   *   good    3~5 条   —— 从 GOOD_MOVES[scene] 不重复抽
   *   neutral 2~3 条
   *   bad     1~3 条
   *   risk    1~2 条   —— 赌一把
   *   kb      1 条     —— 知识融合
   *   pose    1 条     —— 姿势（从 60 个姿势里按场景加权抽）
   *   prop    0~2 条   —— 穿戴中的道具
   *
   * 抽签全用 rng，保证 seed 相同则结果相同（可复现，便于测试）。 */
  const pickN = (arr, n) => {
    const copy = (Array.isArray(arr) ? arr.slice() : []);
    const out = [];
    while (out.length < n && copy.length) {
      const idx = Math.floor(rng() * copy.length);
      out.push(copy.splice(idx, 1)[0]);
    }
    return out;
  };

  const equipped = Array.isArray(opt.props) ? opt.props : [];
  const usedPoses = new Set();

  /* v2.39.1 同局动作去重：
   * 原来每轮独立抽，7 轮里同一个动作会重复出现两三次（玩家会骂偷懒）。
   * 这里记下整局已经用过的动作，抽的时候优先给没出现过的；
   * 池子抽干了才允许重复。 */
  const usedActs = new Set();
  const pickFresh = (arr, n) => {
    const copy = (Array.isArray(arr) ? arr.slice() : []);
    const fresh = copy.filter((x) => !usedActs.has(x.act));
    const stale = copy.filter((x) => usedActs.has(x.act));
    const out = [];
    const take = (list) => {
      while (out.length < n && list.length) {
        const idx = Math.floor(rng() * list.length);
        const got = list.splice(idx, 1)[0];
        out.push(got);
        usedActs.add(got.act);
      }
    };
    take(fresh);
    take(stale);
    return out;
  };

  const rounds = picked.map((kb, idx) => {
    const goodPool = GOOD_MOVES[sc.scene] || GOOD_MOVES.warmup;
    const riskPool = RISK_MOVES[sc.scene] || RISK_MOVES.warmup;

    /* ① 先定这一轮各档的数量，最后校准到 10~12 */
    let nGood = 3;
    let nBad = 2;
    let nNeutral = 2 + (rng() < 0.5 ? 1 : 0);      // 2~3
    let nRisk = 1 + (rng() < 0.4 ? 1 : 0);          // 1~2

    /* ② 姿势：本场景有没有可用姿势（同局不重复 + 氛围筛强度） */
    const posePick = pickPose(sc.scene, rng, usedPoses, mw);
    const havePose = !!posePick;
    if (posePick) usedPoses.add(posePick.key);

    /* ③ 道具：穿戴中且适用于本场景的，抽 0~2 件 */
    const sceneProps = equipped.filter((k) => {
      const p = getProp(k);
      return p && Array.isArray(p.tags) && p.tags.indexOf(sc.scene) >= 0;
    });
    let nProp = 0;
    if (sceneProps.length) nProp = rng() < 0.45 ? 2 : 1;
    if (nProp > sceneProps.length) nProp = sceneProps.length;

    /* ④ 知识选项 */
    const kbOpt = makeKbOption(kb, sc.scene, rng);
    const haveKb = !!kbOpt;

    /* ⑤ 校准总数到 10~12 —— 多了先砍 bad，再砍 neutral，最后砍 risk */
    const target = 10 + Math.floor(rng() * 3);      // 10 / 11 / 12
    const count = () => nGood + nBad + nNeutral + nRisk + nProp
      + (havePose ? 1 : 0) + (haveKb ? 1 : 0);
    while (count() < 10) { nGood += 1; }
    while (count() > 12 && nBad > 1) { nBad -= 1; }
    while (count() > 12 && nNeutral > 2) { nNeutral -= 1; }
    while (count() > 12 && nRisk > 1) { nRisk -= 1; }
    while (count() > target && nGood > 3) { nGood -= 1; }
    /* 极端情况（道具/姿势/知识全都有时）还是会超，砍 good 到底 */
    while (count() > 12 && nGood > 2) { nGood -= 1; }

    /* ⑥ 抽具体动作（同局去重，见 pickFresh） */
    const goodPicks = pickFresh(goodPool, Math.min(nGood, goodPool.length));
    const neutralPicks = pickFresh(NEUTRAL_MOVES, Math.min(nNeutral, NEUTRAL_MOVES.length));
    const badPicks = pickFresh(BAD_MOVES, Math.min(nBad, BAD_MOVES.length));
    const riskPicks = pickFresh(riskPool, Math.min(nRisk, riskPool.length));

    const opts = [];
    let letter = 0;
    const nextId = () => String.fromCharCode(97 + letter++);

    goodPicks.forEach((g, gi) => {
      opts.push({
        id: nextId(), act: g.act, gain: g.gain, kind: 'good',
        /* 只有第一个好选项挂知识来源，避免全部泄漏答案 */
        why: gi === 0 ? `这条来自「${kb.t}」` : undefined,
      });
    });
    neutralPicks.forEach((nm) => opts.push({
      id: nextId(), act: nm.act, gain: nm.gain, kind: 'neutral',
    }));
    badPicks.forEach((bm) => opts.push({
      id: nextId(), act: bm.act, gain: bm.gain, kind: 'bad',
    }));
    riskPicks.forEach((rm) => opts.push({
      id: nextId(), act: rm.act, gain: rm.gainPool[0], kind: 'risk',
      riskPool: rm.gainPool,
    }));

    /* 知识融合选项 */
    if (kbOpt) { kbOpt.id = nextId(); opts.push(kbOpt); }

    /* 姿势选项（v2.39） */
    if (posePick) {
      const po = poseAsOption(posePick, sc.scene, rng);
      if (po) { po.id = nextId(); opts.push(po); }
    }

    /* 道具选项（v2.27 起，v2.39 允许多件） */
    for (let pi = 0; pi < nProp; pi += 1) {
      const propKey = sceneProps[Math.floor(rng() * sceneProps.length)];
      const cf = propsConflict(equipped, sc.scene);
      const propOpt = propAsOption(propKey, {
        seed: Math.floor(rng() * 1e6),
        hasConflict: cf.conflict,
      });
      if (propOpt) { propOpt.id = nextId(); opts.push(propOpt); }
    }

    /* ⑦ v2.40 文案氛围化：同一动作在不同氛围下说法不同。
     * 只改文案不改 gain —— 玩家看到的句子每次都不一样，玩法保持一致。 */
    for (const o of opts) {
      if (o && o.act) o.act = flavorAct(o.act, mood && mood.key, rng);
    }

    /* ⑧ v2.40 转折：把这一轮的转折叙述和倍率挂到轮上。
     * 转折的 scope/mult 会在 chooseOption 里真正生效。 */
    const roundTwists = twistOf(idx);

    /* ⑨ 打乱顺序（但记录哪个是对的） */
    const finalOpts = opts.filter(Boolean);
    for (let i = finalOpts.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [finalOpts[i], finalOpts[j]] = [finalOpts[j], finalOpts[i]];
    }

    return {
      idx,
      prompt: buildPrompt(kb, sc.scene, rng),
      kb: { i: kb.i, t: kb.t, s: kb.s, c: kb.c },
      options: finalOpts,
      /* v2.40 氛围 + 转折，前端展示用 */
      mood: mood ? { key: mood.key, label: mood.label, line: pickOne(mood.hints, rng) } : null,
      twists: roundTwists.map((t) => ({
        key: t.key, label: t.label, line: t.line, scope: t.scope, mult: t.mult, note: t.note,
      })),
    };
  });

  return {
    id: 'sc-' + Date.now().toString(36) + '-' + Math.floor(rng() * 10000).toString(36),
    scenario: sc.key,
    scene: sc.scene,
    title: sc.title,
    desc: sc.desc,
    totalRounds: rounds.length,
    currentRound: 0,
    rounds,
    choices: [],
    /* v2.40 局内随机变量：氛围全场生效，转折按轮触发 */
    mood: mood ? { key: mood.key, label: mood.label, weights: { ...mw }, gain: { ...(mood.gain || {}) }, lead: mood.lead } : null,
    twists,
    /* v2.39 体验账本：姿势 / 道具 / 体力 全记下来，结算用 */
    tracked: {
      poses: [], props: [], fatigue: 0, fitSum: 0, fitCount: 0,
      twistsHit: [], moodKey: mood ? mood.key : null,
    },
    score: {
      valence: 0, affection: 0, tension: 0, trust: 0,
      skill: 0, truth: 0, safety: 0,
    },
    finished: false,
    ending: null,
  };
}

/** 生成决策点的提问（v2.39：每场景 3 个变体，用 rng 保证可复现） */
function buildPrompt(kb, scene, rng) {
  const P = {
    warmup: [
      `她躺着，等你。关于「${kb.t}」你恰好读过一点。现在怎么开始？`,
      `气氛刚起来。你想起了「${kb.t}」。接下来怎么做？`,
      `她还没准备好。你手上有「${kb.t}」这条，用不用？`,
    ],
    body: [
      `她问了一个关于身体的问题，和「${kb.t}」有关。你怎么回答？`,
      `聊到「${kb.t}」的时候，她的表情有点怀疑。你说什么？`,
      `她不太确定自己的身体，「${kb.t}」正好能解释。你怎么讲？`,
    ],
    bond: [
      `她的情绪不太对，和「${kb.t}」讲的东西有关。你怎么接？`,
      `她说了句很轻的话。你想到「${kb.t}」。你怎么回应？`,
      `她背对着你。关于「${kb.t}」你想了一句，要不要说？`,
    ],
    peak: [
      `她快到了。你记得「${kb.t}」里说的。接下来？`,
      `她的呼吸变了。关于「${kb.t}」的知识现在用得上。你怎么做？`,
      `就差一点。「${kb.t}」讲的正是这个时刻。你怎么处理？`,
    ],
    aftercare: [
      `结束了。你想起「${kb.t}」。现在做什么？`,
      `房间里很安静，和「${kb.t}」描述的场景很像。你怎么做？`,
      `她还没说话。「${kb.t}」里提过这时候该做什么。`,
    ],
    truth: [
      `她说「网上都说…」，正好和「${kb.t}」有关。你怎么回？`,
      `你手上有「${kb.t}」这条知识。要说吗？`,
      `她信了个错的，「${kb.t}」正好能拆。你怎么开口？`,
    ],
    safety: [
      `有个细节让你不安，和「${kb.t}」有关。你怎么处理？`,
      `你想起「${kb.t}」。要不要停下来？`,
      `她的反应不太对。「${kb.t}」里提过这种情况。你怎么做？`,
    ],
    technique: [
      `关于「${kb.t}」，你知道一个别人常忽略的点。用不用？`,
      `现在的做法和「${kb.t}」说的不太一样。改吗？`,
      `「${kb.t}」里有个细节能救节奏。你要不要试？`,
    ],
    power: [
      `气氛走到了「${kb.t}」描述的边上。你怎么把握？`,
      `你想到「${kb.t}」里的边界。现在怎么定？`,
      `再往前一步就到「${kb.t}」说的界了。你踩不踩？`,
    ],
    lore: [
      `聊到「${kb.t}」，她问「真的假的」。你怎么说？`,
      `「${kb.t}」这件事，说出来会加分还是减分？`,
      `她提起「${kb.t}」，语气像在试探你懂不懂。`,
    ],
  };
  const arr = P[scene] || P.warmup;
  return arr[Math.floor(rng() * arr.length)];
}

/* ==========================================================================
 * 七、她的即时反应
 *
 * 每次抉择都有回声，让情感剧不像在做题。
 * 文案只写「表情、呼吸、身体微动作、一句话」，不写过程细节：
 *   反应是情绪的证据，不是行为的延续。
 * ========================================================================== */

/** 好选择 → 她被照顾到的反应（按场景分，取不到就用通用） */
const REACT_GOOD = {
  warmup: [
    '她肩膀松下来，眼睛弯了弯。',
    '「嗯…」她把脸轻轻靠过来。',
    '她原本绷着的手指，慢慢松开了。',
    '她呼吸深了一点，没再躲。',
  ],
  body: [
    '她愣了一下，然后点点头，像是终于被听懂。',
    '「原来是这样啊。」她小声重复了一遍。',
    '她抓着被角的手松开，认真地看你。',
    '她低头看了看自己，表情复杂又有点释然。',
  ],
  bond: [
    '她沉默了几秒，靠过来一点。',
    '她没说话，只是把额头抵在你肩上。',
    '「…你还记得这个。」她的声音轻了下去。',
    '她眼眶有点热，但忍住了没哭。',
  ],
  peak: [
    '她屏住气，手指攥紧了又松开。',
    '她看着你，眼神一下子软了。',
    '她轻轻「嗯」了一声，把节奏交给了你。',
    '她的小腿缠上来了，那是她受不住的样子。',
  ],
  aftercare: [
    '她把脸埋进你肩窝，闷闷地「嗯」了一声。',
    '她没动，只是呼吸慢慢平了下来。',
    '她伸手摸了摸你的脸，又缩回去。',
    '她开始发抖，不是冷，是刚才攒下来的。',
  ],
  truth: [
    '她盯着你看了两秒，接受了。',
    '「好吧。」她将信将疑地点头。',
    '她轻轻哼了一声，没再反驳。',
    '「你怎么连这个都知道。」她有点服气。',
  ],
  safety: [
    '她明显松了口气。',
    '她看了你一眼，眼神里有点意外。',
    '「…谢谢。」她说得很轻。',
    '她握紧你的手，没说什么，但没松开。',
  ],
  technique: [
    '她眯起眼睛，像是在认真感受。',
    '她的呼吸顿了一下，然后跟着你的节奏。',
    '她小声说了句「就这样」。',
    '她突然抓紧了床单，没敢出声。',
  ],
  power: [
    '她垂下眼，嘴角却有一点笑。',
    '她轻轻点头，把主动交了出来。',
    '她咬着唇，没反对。',
    '她几乎是立刻照做了，眼睛亮着。',
  ],
  lore: [
    '她听着，眼睛亮了一下。',
    '「真的吗？」她凑近了些。',
    '她笑了，把这段当成了你们之间的事。',
    '她挑了挑眉，等着你继续讲。',
  ],
};

/** 坏选择 → 她的失望/不适 */
const REACT_BAD = [
  '她沉默了，别开了脸。',
  '她的笑淡下去，没接话。',
  '她轻轻「哦」了一声，声音凉了。',
  '她皱了下眉，忍着没说。',
  '她往回缩了一点。',
  '她突然不动了，像被浇了冷水。',
  '她把你手推开了，动作很轻但很明确。',
];

/** 中性选择 → 她不置可否 */
const NEUTRAL_REACT = [
  '她看了你一眼，没表态。',
  '她「嗯」了一声，算作回应。',
  '她等着你的下一步。',
  '她没催你，也没帮你。',
];

/**
 * 为一次选择生成她的即时反应。
 * 用 seed 做确定性选择（同一局可复现，便于测试与回放）。
 *
 * @param {string} kind good | bad | neutral
 * @param {string} scene 场景 key
 * @param {number} seed 随机种子
 * @returns {string} 一句反应文案
 */
export function reactionOf(kind, scene = 'warmup', seed = Date.now()) {
  let pool;
  if (kind === 'good') pool = REACT_GOOD[scene] || REACT_GOOD.warmup;
  else if (kind === 'bad') pool = REACT_BAD;
  else pool = NEUTRAL_REACT;
  const n = Math.abs(Math.trunc(Number(seed) || 0));
  return pool[n % pool.length];
}

/* ==========================================================================
 * 八、选择与结算
 * ========================================================================== */

/**
 * 做一个选择。
 *
 * @param {object} session
 * @param {string} optionId 'a' | 'b' | ... | 'l'
 * @param {object} ctx { kbRead: 已读知识 id 数组 }
 */
export function chooseOption(session, optionId, ctx = {}) {
  if (!session || session.finished) return { ok: false, error: '已结束' };
  const round = session.rounds[session.currentRound];
  if (!round) return { ok: false, error: '没有决策点' };

  const opt = round.options.find((o) => o.id === optionId);
  if (!opt) return { ok: false, error: '无效选项' };

  /* 知识加成：如果读过这条知识，正确选项的收益 ×1.5 */
  const kbRead = Array.isArray(ctx.kbRead) ? ctx.kbRead : [];
  const kbKey = opt.kbId || round.kb.i;
  const hasKb = kbRead.indexOf(kbKey) >= 0;

  /* 结果不确定性：冒险选项在这里掷骰决定走好运还是走霉运 */
  let gain = opt.gain;
  let outcome = null;
  if (opt.kind === 'risk' && Array.isArray(opt.riskPool) && opt.riskPool.length) {
    const roll = Math.random();
    /* 好运 55%，坏运 45%——不确定性要有，但不能太坑 */
    const lucky = roll < 0.55;
    gain = lucky ? opt.riskPool[0] : (opt.riskPool[1] || opt.riskPool[0]);
    outcome = lucky ? 'lucky' : 'unlucky';
  }

  /* v2.39 体力透支：姿势累积消耗超过阈值后，后续姿势的收益打折。
   * 这就是「选项影响体验」的第二层——连着上高强度姿势，后面就撑不住了。
   * 阈值按「一场真做爱的体力曲线」定：前两次不累，第 3~4 次开始吃力，
   * 第 5 次以后明显撑不住。一次姿势 staminaCost 大约 8~16。 */
  if (!session.tracked) session.tracked = { poses: [], props: [], fatigue: 0, fitSum: 0, fitCount: 0 };
  let fatiguePenalty = 0;
  if (opt.kind === 'pose') {
    const fat = Number(session.tracked.fatigue) || 0;
    if (fat >= 60) fatiguePenalty = -0.3;         /* 明显撑不住了 */
    else if (fat >= 38) fatiguePenalty = -0.14;   /* 开始吃力 */
  }
  if (fatiguePenalty) {
    gain = { ...gain };
    for (const k of Object.keys(gain)) {
      if (Number.isFinite(gain[k]) && gain[k] > 0) {
        gain[k] = Math.round(gain[k] * (1 + fatiguePenalty));
      }
    }
  }

  /* 乘数：good 读过多 1.5；kb 读过多 1.6（知识融合回报最高）；
   * pose 适配度高时额外 ×1.2；prop 固定 1（对错已体现在 gain 里）。 */
  let mult = 1;
  if (opt.kind === 'good' && hasKb) mult = 1.5;
  else if (opt.kind === 'kb' && hasKb) mult = 1.6;
  else if (opt.kind === 'kb' && !hasKb) mult = 0.85;
  else if (opt.kind === 'pose' && hasKb) mult = 1.2;
  const baseMult = mult;   /* 不含氛围/转折的原始倍率，给测试和前端显示用 */

  /* v2.40 知识选项吃氛围权重：专注氛围下知识加成 ×1.35。
   * 这是「氛围影响三库」的第二条——知识库这一维真的被动了。 */
  const mw = (session.mood && session.mood.weights) || {};
  if (opt.kind === 'kb' && Number(mw.kbMult)) mult *= mw.kbMult;

  /* v2.40 转折倍率：按 scope 决定是否作用于当前这个选项。
   * 转折在开局就排好，玩家选之前看不到它会命中哪一类。 */
  const appliedTwists = [];
  const twists = (round && round.twists) || (session.twists || []).filter((x) => x.at === session.currentRound);
  for (const tw of twists) {
    let hit = false;
    /* scope=all 由下面的 activeTwists 统一管理，这里不重复算 */
    if (tw.scope === 'next') hit = true;
    else if (tw.scope === opt.kind) hit = true;
    else if (tw.scope === 'pose' && opt.kind === 'pose') hit = true;
    else if (tw.scope === 'kb' && opt.kind === 'kb') hit = true;
    else if (tw.scope === 'prop' && opt.kind === 'prop') hit = true;
    if (hit) {
      mult *= Number(tw.mult) || 1;
      appliedTwists.push(tw);
    }
  }
  /* 持续型转折（scope=all）要真的持续：写进 session 状态 */
  if (!session.activeTwists) session.activeTwists = [];
  for (const tw of twists) {
    if (tw.scope === 'all' && session.activeTwists.indexOf(tw) < 0) session.activeTwists.push(tw);
  }
  for (const tw of session.activeTwists) {
    if (tw.scope === 'all' && appliedTwists.indexOf(tw) < 0) {
      mult *= Number(tw.mult) || 1;
      appliedTwists.push(tw);
    }
  }

  /* 累加分数（用实际生效的 gain，冒险选项是掷出来的那个） */
  for (const [k, v] of Object.entries(gain)) {
    if (!Number.isFinite(v)) continue;
    session.score[k] = (session.score[k] || 0) + Math.round(v * mult);
  }
  /* v2.40.1 转折留痕：按「转折事件」去重记一次，不是按命中轮次。
   * scope=all 的转折每轮都影响倍率，但不能算成经历了 12 次意外。 */
  if (appliedTwists.length && session.tracked) {
    if (!session.tracked.twistKeys) session.tracked.twistKeys = new Set();
    for (const t of appliedTwists) {
      const id = t.key || t.label;
      if (session.tracked.twistKeys.has(id)) continue;
      session.tracked.twistKeys.add(id);
      session.tracked.twistsHit.push({ key: t.key, label: t.label, mult: t.mult, round: session.currentRound });
    }
  }

  /* 记账：姿势 / 道具 / 体力，结算要用 */
  if (opt.kind === 'pose') {
    session.tracked.poses.push({
      key: opt.poseKey, label: opt.poseLabel,
      fit: opt.poseFitScore, note: opt.poseNote,
      intensity: opt.poseIntensity, depth: opt.poseDepth, stamina: opt.poseStamina,
    });
    session.tracked.fatigue = (Number(session.tracked.fatigue) || 0) + (Number(opt.staminaCost) || 0);
    session.tracked.fitSum = (Number(session.tracked.fitSum) || 0) + (Number(opt.poseFitScore) || 0);
    session.tracked.fitCount = (Number(session.tracked.fitCount) || 0) + 1;
  } else if (opt.kind === 'prop') {
    session.tracked.props.push(opt.propKey);
  }

  /* 她的即时反应——每次选择都有一句回声。
   * 冒险选项的反应跟着掷出的结果走；姿势选项按适配度决定反应档。 */
  let reactionKind = opt.kind;
  if (opt.kind === 'risk') reactionKind = outcome === 'lucky' ? 'good' : 'bad';
  else if (opt.kind === 'prop') {
    const pos = Object.values(gain).reduce((a, b) => a + b, 0) >= 0;
    reactionKind = pos ? 'good' : 'bad';
  } else if (opt.kind === 'pose') {
    reactionKind = (Number(opt.poseFitScore) >= 0.35) ? 'good' : 'bad';
  }
  const reaction = reactionOf(
    reactionKind,
    session.scene || 'warmup',
    session.currentRound * 7 + optionId.charCodeAt(0) * 13,
  );

  session.choices.push({
    round: session.currentRound,
    optionId,
    act: opt.act,
    kind: opt.kind,
    gain,
    mult,
    outcome,
    reaction,
    kbId: round.kb.i,
    kbTitle: round.kb.t,
    /* v2.39 记下体验参数，结算和回顾要用 */
    pose: opt.kind === 'pose'
      ? { label: opt.poseLabel, fit: opt.poseFitScore, note: opt.poseNote,
          intensity: opt.poseIntensity, depth: opt.poseDepth, stamina: opt.poseStamina }
      : null,
    prop: opt.kind === 'prop' ? { key: opt.propKey, name: opt.propName } : null,
    fatigueHit: fatiguePenalty ? true : false,
    twists: appliedTwists.map((t) => ({ key: t.key, label: t.label, mult: t.mult })),
    moodKey: session.mood ? session.mood.key : null,
  });

  session.currentRound += 1;

  if (session.currentRound >= session.totalRounds) {
    session.finished = true;
    session.ending = judgeEnding(session);
  }

  return {
    ok: true,
    acted: opt.act,
    kind: opt.kind,
    gain,
    outcome,
    reaction,
    mult,
    baseMult,
    kbBoost: hasKb && (opt.kind === 'good' || opt.kind === 'kb' || opt.kind === 'pose'),
    kb: round.kb,
    /* v2.39 前端要显示的体验信息 */
    pose: opt.kind === 'pose'
      ? { label: opt.poseLabel, name: opt.poseName, fit: opt.poseFitScore,
          note: opt.poseNote, intensity: opt.poseIntensity,
          depth: opt.poseDepth, stamina: opt.poseStamina }
      : null,
    prop: opt.kind === 'prop' ? { key: opt.propKey, name: opt.propName } : null,
    fatigued: !!fatiguePenalty,
    /* v2.40 转折反馈：玩家要看见「刚才那一下为什么翻倍/打折」 */
    twists: appliedTwists.map((t) => ({ label: t.label, mult: t.mult, note: t.note })),
    mood: session.mood ? { key: session.mood.key, label: session.mood.label } : null,
    nextRound: session.finished ? null : session.currentRound,
    finished: session.finished,
    ending: session.ending,
    score: { ...session.score },
  };
}

/**
 * 判定结局。
 *
 * 核心指标：
 *   - 温暖（affection + trust）
 *   - 质量（valence + skill）
 *   - 认知（truth）
 *   - 安全（safety）
 *
 * v2.39 改成**按轮数归一化**：选项从 5 涨到 12，绝对阈值会失真
 * （每轮多两个好选项就能把总分顶上去）。用每轮平均分判档，
 * 保证「选项变多」不等于「分数变水」。
 */
export function judgeEnding(session) {
  const s = session.score || {};
  const warm = (s.affection || 0) + (s.trust || 0);
  const quality = (s.valence || 0) + (s.skill || 0);
  const truth = s.truth || 0;
  const safety = s.safety || 0;

  let total = warm + quality + truth + safety;

  /* v2.40 氛围的隐性增益：不同氛围给不同的初始倾向。
   * 疲惫氛围更安全但反应慢，急切氛围张力高但风险大 —— 影响最终评级。 */
  const mg = (session.mood && session.mood.gain) || {};
  if (Number(mg.affection)) total += mg.affection;
  if (Number(mg.trust)) total += mg.trust;
  if (Number(mg.valence)) total += mg.valence;
  if (Number(mg.skill)) total += mg.skill;
  if (Number(mg.truth)) total += mg.truth;
  if (Number(mg.safety)) total += mg.safety;
  if (Number(mg.tension)) total += mg.tension * 0.5;

  /* 轮数归一化：per = 每轮平均分 */
  const rounds = Math.max(1,
    Number(session.totalRounds)
    || (Array.isArray(session.rounds) ? session.rounds.length : 0)
    || 1);
  const per = total / rounds;
  const perStrong = Math.max(warm, quality) / rounds;

  /* v2.39 体验加成：姿势平均适配度。全用对姿势 → 结局升级；
   * 一半以上选错姿势 → 结局降一级。这就是「选项影响最后结算」。 */
  const tk = session.tracked || {};
  const avgFit = (Number(tk.fitCount) > 0)
    ? (Number(tk.fitSum) || 0) / Number(tk.fitCount)
    : null;
  const poseCount = Array.isArray(tk.poses) ? tk.poses.length : 0;
  const propCount = Array.isArray(tk.props) ? tk.props.length : 0;
  const fatigue = Number(tk.fatigue) || 0;

  let grade;
  let key;
  let label;
  let desc;

  if (per >= 26 && perStrong >= 13 && warm >= 0 && quality >= 0) {
    grade = 'S'; key = 'together'; label = '真正在一起了';
    desc = '你做对了大部分。不是因为运气，是因为你真的知道。';
  } else if (per >= 16 && perStrong >= 8 && warm >= 0 && quality >= 0) {
    grade = 'A'; key = 'good'; label = '很好的一晚';
    desc = '她记住了。你们会有下一次。';
  } else if (per >= 7) {
    grade = 'B'; key = 'ok'; label = '还行';
    desc = '没什么大问题，但也没什么特别的。';
  } else if (warm < 0 || quality < 0) {
    grade = 'D'; key = 'bad'; label = '搞砸了';
    desc = '有些事做错了。她没说什么，但你知道。';
  } else {
    grade = 'C'; key = 'flat'; label = '平淡';
    desc = '都做了，但都没做进去。';
  }

  /* 姿势调档：适配度高 → 升一级；适配度差 → 降一级 */
  const ORDER = ['D', 'C', 'B', 'A', 'S'];
  let poseNoteText = '';
  if (avgFit !== null && poseCount >= 2) {
    const i = ORDER.indexOf(grade);
    if (avgFit >= 0.7 && i >= 0 && i < ORDER.length - 1) {
      grade = ORDER[i + 1];
      poseNoteText = '（姿势换得准，加了分。）';
    } else if (avgFit < 0.05 && i > 0) {
      grade = ORDER[i - 1];
      poseNoteText = '（姿势一直在硬来，扣了分。）';
    }
  }
  /* 体力透支调档：疲劳极高且结局本来就一般 → 再降。
   * 注意：这跟姿势升档互斥——姿势换得准反而累到降档，玩家会觉得莫名其妙。
   * 所以只在「姿势已经扣过分」或者「本来就没升档」时才吃这一条。 */
  if (fatigue >= 55 && !poseNoteText && grade !== 'D' && grade !== 'C') {
    const i = ORDER.indexOf(grade);
    if (i > 0) {
      grade = ORDER[i - 1];
      poseNoteText = '（后面明显撑不住了。）';
    }
  }

  return {
    key, grade, label, desc: desc + poseNoteText,
    warm, quality, truth, safety, total,
    /* v2.39 新增：体验明细，前端展示 */
    perRound: Math.round(per * 10) / 10,
    avgPoseFit: avgFit === null ? null : Math.round(avgFit * 100) / 100,
    poseCount,
    propCount,
    fatigue,
    rounds,
    /* v2.40 氛围 + 转折留痕 */
    moodKey: session.mood ? session.mood.key : null,
    twistsHit: Array.isArray(tk.twistsHit) ? tk.twistsHit.length : 0,
  };
}

/* ==========================================================================
 * 九、奖励
 *
 * 功能互通：除了代币/心情/亲密，结局还会**动生理状态**——
 * 好结局留下张力与余温（arousal+），坏结局留下压抑（tension+）、透支。
 * v2.39 再叠一层：姿势选项多 → 体力真的掉；姿势适配度高 → 余温更足。
 * ========================================================================== */

export function scenarioReward(ending, hasKbBoostCount = 0, tracked = null) {
  const MAP = {
    S: { tokens: 40, valence: 20, affection: 18, arousal: 12, tension: -6, exhaustion: 4,
         desc: '你们之间有了某种别的游戏给不了的东西。' },
    A: { tokens: 25, valence: 14, affection: 12, arousal: 8, tension: -3, exhaustion: 2,
         desc: '她靠过来，没说话。' },
    B: { tokens: 12, valence: 6, affection: 4, arousal: 3, tension: 0, exhaustion: 0,
         desc: '还行。她笑了一下。' },
    C: { tokens: 6, valence: 0, affection: 0, arousal: 0, tension: 2, exhaustion: 0,
         desc: '没什么可说的。' },
    D: { tokens: 0, valence: -12, affection: -14, arousal: -6, tension: 12, exhaustion: 6,
         desc: '她翻了个身，背过去了。' },
  };
  const base = { ...(MAP[ending && ending.grade] || MAP.C) };

  /* v2.39：姿势与体力进结算。
   *   - 每用一次姿势，体力真的掉（staminaCost 已经记在 tracked.fatigue 里）
   *   - 姿势多且适配度高 → 情欲额外加成（说明这场真的做到了） */
  let poseBonusDesc = '';
  if (tracked && typeof tracked === 'object') {
    const fatigue = Number(tracked.fatigue) || 0;
    const fitCount = Number(tracked.fitCount) || 0;
    const fitSum = Number(tracked.fitSum) || 0;
    const avg = fitCount ? fitSum / fitCount : null;

    if (fatigue > 0) {
      /* 疲劳折成体力消耗，但砍一半——不然一场玩完整个人废了 */
      base.exhaustion = Math.round((base.exhaustion || 0) + fatigue * 0.35);
    }
    if (avg !== null && avg >= 0.7) {
      base.arousal = (base.arousal || 0) + 5;
      base.valence = (base.valence || 0) + 3;
      poseBonusDesc = '姿势一路换得准，她的余温比你想象的长。';
    } else if (avg !== null && avg < 0.05 && fitCount >= 2) {
      base.exhaustion = Math.round((base.exhaustion || 0) + 4);
      base.tension = (base.tension || 0) + 3;
      poseBonusDesc = '姿势换得太急，她身体有点吃不消。';
    }
    if (Array.isArray(tracked.props) && tracked.props.length >= 2) {
      base.tokens = (base.tokens || 0) + 5;
    }
    /* v2.40 经历转折多的局额外给代币 —— 不是白送，是对「扛住意外」的补偿 */
    const tw = Array.isArray(tracked.twistsHit) ? tracked.twistsHit.length : 0;
    if (tw >= 4) {
      base.tokens = (base.tokens || 0) + Math.min(8, tw - 2);
    }
  }

  return {
    ...base,
    tokens: base.tokens + hasKbBoostCount * 5,
    kbBoosts: hasKbBoostCount,
    poseBonusDesc,
  };
}

/* ==========================================================================
 * 十、查询
 * ========================================================================== */

/** 列出所有情景 */
export function listScenarios() {
  return SCENARIOS.map((s) => ({
    key: s.key, title: s.title, desc: s.desc, rounds: s.rounds,
    scene: s.scene,
    kbCount: itemsOfScene(s.scene).filter((x) => isSpeakable(x)).length,
    poseCount: POSE_LIBRARY.filter((p) => {
      const t = POSE_SCENE_TARGET[s.scene];
      return t && t.cats.indexOf(p.category) >= 0;
    }).length,
  }));
}

/**
 * 当前决策点（前端展示用）。
 *
 * v2.39：返回每个选项的**类型徽章**（姿势/道具/赌一把/知识），
 * 但不暴露 good/bad —— 那还是要玩家自己判断。
 */
export function currentRound(session) {
  if (!session || session.finished) return null;
  const r = session.rounds[session.currentRound];
  if (!r) return null;
  return {
    idx: r.idx,
    total: session.totalRounds,
    prompt: r.prompt,
    /* v2.40 氛围条 + 转折插叙，玩家看得到但不知道它会命中哪类选项 */
    mood: session.mood ? { key: session.mood.key, label: session.mood.label } : null,
    roundMood: r.mood || null,
    twists: (r.twists || []).map((t) => ({
      key: t.key, label: t.label, line: t.line, note: t.note,
    })),
    options: r.options.map((o) => {
      /* 只透「你可以看出来」的信息，不透答案 */
      let tag = null;
      if (o.kind === 'risk') tag = { key: 'risk', label: '🎲 赌一把' };
      else if (o.kind === 'kb') tag = { key: 'kb', label: '📖 用知识' };
      else if (o.kind === 'pose') tag = { key: 'pose', label: `🧘 ${o.poseLabel}` };
      else if (o.kind === 'prop') tag = { key: 'prop', label: `✨ ${o.propName || '道具'}` };
      return {
        id: o.id,
        act: o.act,
        risk: o.kind === 'risk',
        kb: o.kind === 'kb',
        pose: o.kind === 'pose',
        prop: o.kind === 'prop',
        tag,
        /* 姿势选项把强度/深度/体力亮出来——这是玩家判断的依据，
         * 藏着就不是玩法了 */
        poseMeta: o.kind === 'pose'
          ? {
              label: o.poseLabel, name: o.poseName, cat: o.poseCat,
              intensity: o.poseIntensity, depth: o.poseDepth,
              stamina: o.poseStamina, note: o.poseNote,
            }
          : null,
      };
    }),
  };
}

/* ==========================================================================
 * 十一、诊断（给测试和排障用）
 * ========================================================================== */

/** 当前这一局用了哪些库（证明三库真的连通了） */
export function scenarioCoverage(session) {
  if (!session) return null;
  const kinds = {};
  let optTotal = 0;
  for (const r of (session.rounds || [])) {
    for (const o of (r.options || [])) {
      kinds[o.kind] = (kinds[o.kind] || 0) + 1;
      optTotal += 1;
    }
  }
  const rounds = (session.rounds || []).length || 1;
  return {
    rounds,
    optTotal,
    optsPerRound: Math.round((optTotal / rounds) * 10) / 10,
    kinds,
    poses: (session.tracked && session.tracked.poses) ? session.tracked.poses.length : 0,
    props: (session.tracked && session.tracked.props) ? session.tracked.props.length : 0,
    fatigue: (session.tracked && session.tracked.fatigue) || 0,
  };
}
