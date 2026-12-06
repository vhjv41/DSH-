/**
 * lib/her-events.js —— v2.4 她主动事件引擎
 *
 * 问题：现在她永远是「你操作 → 她反应」的被动响应器。
 * 做爱过程里，她只会说预设的那几句，从不主动做任何事。
 *
 * 这个模块提供：
 *   1. 一个掷骰子的事件表（按压力档决定概率）
 *   2. 每个事件带「你的应对选项」，选项有真实后果
 *   3. 纯本地判定，零 HTTP，不依赖模型
 *
 * v2.21 追加：把「知识库」接进主动事件。
 *   · 每个事件带一个主场景 scene（9 个场景之一）
 *   · rollHerEvent / eventWithKnowledge 会顺手带上一条相关知识 kbRef
 *   · 知识库整个挂掉也不影响事件系统（所有知识相关调用都在 try/catch 里）
 *
 * 设计原则：
 *   · 概率随状态变化（体力低→求停概率高；张力高→主动要求概率高）
 *   · 每个事件都有 2~3 个选项，不是只能看着
 *   · 选项后果会真的改 arousal / tension / exhaustion
 */

/* ==========================================================================
 * 事件定义
 * ========================================================================== */

/**
 * 每个事件：
 *   key      唯一标识
 *   scene    主场景（warmup/body/technique/peak/bond/power/safety/truth/lore）
 *   weight   基础权重（越大越常出现）
 *   cond     额外条件函数 (ctx) => boolean
 *   text     事件文案
 *   choices  应对选项数组
 */
export const HER_EVENTS = [
  {
    key: 'faster',
    scene: 'technique',
    weight: 12,
    text: '她突然自己动了，比刚才快，也比刚才急。',
    choices: [
      { id: 'let', label: '让她自己来', effect: { arousal: +8, tension: -3 }, reply: '你停下不动，她自己找到了节奏。' },
      { id: 'grip', label: '按住她的腰', effect: { arousal: +12, exhaustion: +3 }, reply: '你按住她的腰，她动不了了，只剩急促的呼吸。' },
      { id: 'match', label: '跟上她', effect: { arousal: +15, exhaustion: +5 }, reply: '你跟上了她的节奏，两个人的呼吸撞在一起。' },
    ],
  },
  {
    key: 'demand-deep',
    scene: 'technique',
    weight: 15,
    cond: (ctx) => (ctx.tension || 0) >= 40,
    text: '「再深一点…」她的声音闷在你颈侧。',
    choices: [
      { id: 'obey', label: '照做', effect: { arousal: +16, exhaustion: +6 }, reply: '你顶到了最里面，她整个人绷紧了。' },
      { id: 'tease', label: '故意只进去一点', effect: { arousal: +6, tension: +6 }, reply: '你只在浅处磨，她急得把腰抬起来追。' },
      { id: 'refuse', label: '不给她', effect: { tension: +10, arousal: -4 }, reply: '「…你坏。」她咬着牙看你。' },
    ],
  },
  {
    key: 'pause-breathe',
    scene: 'body',
    weight: 10,
    text: '她突然停下来，胸口剧烈起伏。',
    choices: [
      { id: 'wait', label: '等她缓过来', effect: { arousal: -6, exhaustion: -4 }, reply: '你抱着她没动，听着她一点点把气喘匀。' },
      { id: 'kiss', label: '吻她', effect: { arousal: +5, tension: +2 }, reply: '她被你吻得说不出话，喘得更厉害了。' },
      { id: 'push', label: '不管，继续', effect: { arousal: +10, exhaustion: +8 }, reply: '「等——」她的话被顶散了。' },
    ],
  },
  {
    key: 'ask-stop',
    scene: 'safety',
    weight: 5,
    cond: (ctx) => (ctx.exhaustion || 0) >= 70,
    text: '「不行了，真的不行了。」她把腿并起来。',
    choices: [
      { id: 'stop', label: '停下', effect: { arousal: -20, exhaustion: -8 }, reply: '你退出来，她整个人塌下去，大口喘气。' },
      { id: 'slow', label: '放慢一点', effect: { arousal: +4, exhaustion: -3 }, reply: '你放慢了，她慢慢又放松下来。' },
      { id: 'force', label: '不肯停', effect: { arousal: +18, exhaustion: +12, tension: +8 }, reply: '她推你的手慢慢没了力气。' },
    ],
  },
  {
    key: 'spasm',
    scene: 'body',
    weight: 10,
    text: '内壁毫无预兆地一阵急缩。',
    choices: [
      { id: 'hold', label: '停在里面不动', effect: { arousal: +8 }, reply: '你停住不动，任由那阵收缩把你绞得发麻。' },
      { id: 'advance', label: '顶开它继续', effect: { arousal: +14, exhaustion: +4 }, reply: '你硬是往前顶，她叫出了声。' },
    ],
  },
  {
    key: 'dirty',
    scene: 'warmup',
    weight: 12,
    cond: (ctx) => ctx.dirtyTalk === true,
    text: '她凑到你耳边，说了一句很脏的话。',
    choices: [
      { id: 'shock', label: '愣住', effect: { arousal: +6, tension: +3 }, reply: '你愣了一下，她笑了，眼睛亮亮的。' },
      { id: 'answer', label: '回她一句更脏的', effect: { arousal: +14, tension: +5 }, reply: '她的脸一下子红透了，却把腿缠得更紧。' },
      { id: 'shy', label: '让她别说了', effect: { arousal: +4, tension: +6 }, reply: '「…明明是你让我说的。」她小声抱怨。' },
    ],
  },
  {
    key: 'tease-show',
    scene: 'warmup',
    weight: 8,
    text: '她的手指滑下去，自己动起来给你看。',
    choices: [
      { id: 'watch', label: '看着', effect: { arousal: +10, tension: +4 }, reply: '你就这么看着，她的动作越来越慢，脸越来越红。' },
      { id: 'join', label: '伸手一起', effect: { arousal: +15 }, reply: '两只手叠在一起，她的呼吸一下子乱了。' },
      { id: 'command', label: '让她继续，不许停', effect: { arousal: +12, tension: +6 }, reply: '「…知道了。」她咬着嘴唇照做。' },
    ],
  },
  {
    key: 'kiss',
    scene: 'warmup',
    weight: 10,
    text: '她仰起脸，主动来吻你。',
    choices: [
      { id: 'deep', label: '深吻', effect: { arousal: +10 }, reply: '吻得很深，两个人都喘不上气。' },
      { id: 'pull', label: '拉开她', effect: { arousal: +5, tension: +5 }, reply: '「…为什么。」她想追过来。' },
      { id: 'neck', label: '转去吻她的脖子', effect: { arousal: +12 }, reply: '她仰起头，喉咙里溢出一声。' },
    ],
  },
  {
    key: 'clench',
    scene: 'body',
    weight: 9,
    text: '她故意夹紧了一下。',
    choices: [
      { id: 'groan', label: '闷哼一声', effect: { arousal: +8, tension: +2 }, reply: '她听到你的声音，笑了。' },
      { id: 'punish', label: '重重顶回去', effect: { arousal: +14, exhaustion: +4 }, reply: '「啊——」她没料到，整个人弓起来。' },
    ],
  },
  {
    key: 'interrupt',
    scene: 'safety',
    weight: 2,
    text: '外面突然传来一阵响动。',
    choices: [
      { id: 'ignore', label: '不管', effect: { arousal: +6, tension: +6 }, reply: '她捂住嘴，不敢出声。' },
      { id: 'stop', label: '停下来听', effect: { arousal: -10 }, reply: '两个人都停住了，屏着呼吸。' },
    ],
  },

  /* ============ v2.10 新增 20 个事件 ============ */

  {
    key: 'bite-neck',
    scene: 'body',
    weight: 10,
    text: '她忽然咬住了你的脖子，不轻，也不重。',
    choices: [
      { id: 'groan', label: '闷哼一声', effect: { arousal: +10, tension: +3 }, reply: '她听到你的声音，牙关松了松，又咬回去。' },
      { id: 'bite-back', label: '咬回去', effect: { arousal: +14, tension: +5 }, reply: '她「啊」了一声，随即笑了。' },
      { id: 'push', label: '把她推开', effect: { tension: +6, valence: -2 }, reply: '「…干嘛。」她有点委屈。' },
    ],
  },
  {
    key: 'cling',
    scene: 'bond',
    weight: 12,
    text: '她整个人贴上来，把脸埋在你颈窝里不动了。',
    choices: [
      { id: 'hold', label: '抱紧她', effect: { affection: +12, tension: -6 }, reply: '她也收紧手臂，很久没动。' },
      { id: 'ask', label: '问她怎么了', effect: { affection: +8, valence: +4 }, reply: '「没什么，」她闷闷地说，「就想抱着。」' },
      { id: 'keep', label: '继续手上的事', effect: { arousal: +8, tension: -2 }, reply: '她没抬头，但呼吸明显变快了。' },
    ],
  },
  {
    key: 'ask-name',
    scene: 'bond',
    weight: 8,
    text: '「叫我。」她忽然说。',
    choices: [
      { id: 'call', label: '叫她的名字', effect: { affection: +10, arousal: +6 }, reply: '她闭了闭眼，像松了口气。' },
      { id: 'nickname', label: '叫那个软称呼', effect: { affection: +14, valence: +6 }, reply: '她脸一下红了，「…谁让你这么叫的。」' },
      { id: 'silent', label: '不说话，只是加快', effect: { arousal: +12, tension: +6 }, reply: '她咬住嘴唇，没再问。' },
    ],
  },
  {
    key: 'cover-mouth',
    scene: 'power',
    weight: 9,
    text: '她伸手捂住了你的嘴。',
    choices: [
      { id: 'lick', label: '舔她手心', effect: { arousal: +12, tension: +4 }, reply: '她手一颤，立刻缩回去了。' },
      { id: 'stop', label: '停下来', effect: { arousal: -4, tension: +3 }, reply: '她松开手，喘着看你。' },
      { id: 'keep', label: '不管，继续', effect: { arousal: +10, exhaustion: +4 }, reply: '她的手一直没拿开，最后自己也没力气了。' },
    ],
  },
  {
    key: 'say-love',
    scene: 'bond',
    weight: 6,
    cond: (ctx) => (ctx.affection || 0) >= 40,
    text: '「…我爱你。」她声音很轻，像怕你听见。',
    choices: [
      { id: 'answer', label: '回应她', effect: { affection: +16, valence: +10 }, reply: '她愣了一下，然后把脸埋得更深。' },
      { id: 'kiss', label: '用吻回答', effect: { affection: +12, arousal: +8 }, reply: '吻得很长，长到她忘了呼吸。' },
      { id: 'silent', label: '装作没听见', effect: { tension: +6, valence: -4 }, reply: '她安静了一会儿，没再说第二次。' },
    ],
  },
  {
    key: 'take-charge',
    scene: 'power',
    weight: 7,
    cond: (ctx) => (ctx.arousal || 0) >= 60,
    text: '她忽然翻身，把你按住。',
    choices: [
      { id: 'yield', label: '由她来', effect: { arousal: +14, tension: -4, exhaustion: -4 }, reply: '她低下头，笑得很得意。' },
      { id: 'flip', label: '翻回去', effect: { arousal: +12, tension: +6, exhaustion: +4 }, reply: '「不行。」你把她按回去，她哼了一声。' },
      { id: 'wait', label: '不动，看她要干嘛', effect: { arousal: +8, tension: +5 }, reply: '她犹豫了一下，动作慢下来。' },
    ],
  },
  {
    key: 'tired',
    scene: 'body',
    weight: 8,
    cond: (ctx) => (ctx.exhaustion || 0) >= 55,
    text: '她的动作慢下来，手垂在一边。',
    choices: [
      { id: 'rest', label: '停下来让她歇', effect: { exhaustion: -10, affection: +8 }, reply: '她喘着气，靠在你身上。' },
      { id: 'carry', label: '换你来', effect: { arousal: +10, exhaustion: +6 }, reply: '她没力气反抗，只是抓着你。' },
      { id: 'hold', label: '就这样抱着', effect: { affection: +12, tension: -8 }, reply: '过了一会儿她说：「…这样也很好。」' },
    ],
  },
  {
    key: 'hide-face',
    scene: 'bond',
    weight: 10,
    text: '她用手背挡住眼睛，不让你看。',
    choices: [
      { id: 'uncover', label: '拉开她的手', effect: { arousal: +10, tension: +6 }, reply: '「别看…」她别过脸，但没再挡。' },
      { id: 'respect', label: '不去管', effect: { arousal: +6, affection: +4 }, reply: '她一直挡着，直到结束。' },
      { id: 'kiss-hand', label: '亲她的手背', effect: { affection: +12, arousal: +8 }, reply: '她手一抖，慢慢放了下来。' },
    ],
  },
  {
    key: 'dirty-whisper',
    scene: 'warmup',
    weight: 9,
    cond: (ctx) => ctx.dirtyTalk === true,
    text: '她凑到你耳边，把刚才那句话又说了一遍，更慢。',
    choices: [
      { id: 'shiver', label: '整个人一抖', effect: { arousal: +14, tension: +4 }, reply: '她满意地笑了。' },
      { id: 'retort', label: '回她一句更狠的', effect: { arousal: +16, tension: +5 }, reply: '这回轮到她说不出话了。' },
      { id: 'cover', label: '让她闭嘴', effect: { arousal: +10, tension: +6 }, reply: '「…明明是你。」她小声说。' },
    ],
  },
  {
    key: 'scratch',
    scene: 'body',
    weight: 9,
    text: '她的指甲忽然陷进你后背。',
    choices: [
      { id: 'endure', label: '忍着', effect: { arousal: +8, tension: +3 }, reply: '她越抓越紧，几乎要破皮。' },
      { id: 'warn', label: '叫她轻点', effect: { arousal: +6, tension: +2 }, reply: '她松了一下，很快又抓回来。' },
      { id: 'retaliate', label: '还回去', effect: { arousal: +12, tension: +6 }, reply: '她倒抽一口气，笑了。' },
    ],
  },
  {
    key: 'sudden-stop',
    scene: 'safety',
    weight: 7,
    text: '她忽然完全停住了，连呼吸都放轻。',
    choices: [
      { id: 'wait', label: '等她', effect: { arousal: -4, tension: +4 }, reply: '几秒后她才动，像什么都没发生。' },
      { id: 'ask', label: '问怎么了', effect: { affection: +6 }, reply: '「…刚才有点太过了。」她说得很小声。' },
      { id: 'probe', label: '继续试探', effect: { arousal: +10, tension: +8 }, reply: '她抖了一下，没再叫停。' },
    ],
  },
  {
    key: 'confess',
    scene: 'lore',
    weight: 6,
    cond: (ctx) => (ctx.affection || 0) >= 55,
    text: '「有件事我一直没跟你说。」她开口，又停住。',
    choices: [
      { id: 'listen', label: '让她说', effect: { affection: +14, valence: +6 }, reply: '她说完，长长地出了口气。' },
      { id: 'later', label: '等做完再说', effect: { arousal: +8, tension: +5 }, reply: '「…好。」她把这个话题放下了。' },
      { id: 'guess', label: '猜一句', effect: { affection: +10, valence: +4 }, reply: '她愣了一下：「你怎么知道。」' },
    ],
  },
  {
    key: 'laugh',
    scene: 'bond',
    weight: 8,
    text: '她忽然笑出声，笑得停不下来。',
    choices: [
      { id: 'laugh-too', label: '一起笑', effect: { valence: +12, affection: +10, tension: -8 }, reply: '两个人笑得都没力气了。' },
      { id: 'ask', label: '问她笑什么', effect: { valence: +8, affection: +6 }, reply: '「没什么，」她擦着眼泪，「就是很开心。」' },
      { id: 'punish', label: '不让她笑', effect: { arousal: +10, tension: +5 }, reply: '她的笑声变成了一声抽气。' },
    ],
  },
  {
    key: 'cold',
    scene: 'bond',
    weight: 6,
    cond: (ctx) => (ctx.valence || 0) <= -20,
    text: '她一直没说话，动作也是应付的。',
    choices: [
      { id: 'stop', label: '停下来问她', effect: { affection: +10, valence: +8 }, reply: '她沉默了一会儿：「…我今天不太好。」' },
      { id: 'continue', label: '假装没注意', effect: { valence: -6, tension: +8 }, reply: '她闭上眼睛，一直没睁开。' },
      { id: 'hug', label: '抱住她', effect: { affection: +14, valence: +10 }, reply: '她愣了几秒，然后回抱住了。' },
    ],
  },
  {
    key: 'jealous',
    scene: 'truth',
    weight: 5,
    cond: (ctx) => (ctx.affection || 0) >= 30,
    text: '「你昨天跟谁聊天了。」她突然问。',
    choices: [
      { id: 'honest', label: '老实说', effect: { affection: +8, valence: +4 }, reply: '她听完点点头，脸色缓和了。' },
      { id: 'tease', label: '故意逗她', effect: { valence: -4, tension: +8 }, reply: '「…你笑什么。」她声音变硬了。' },
      { id: 'kiss', label: '堵住她的嘴', effect: { affection: +10, arousal: +10 }, reply: '她挣扎了一下，然后就忘了要问什么。' },
    ],
  },
  {
    key: 'ask-more',
    scene: 'peak',
    weight: 9,
    cond: (ctx) => (ctx.tension || 0) >= 55,
    text: '「还不够。」她抓着你的手腕，声音发紧。',
    choices: [
      { id: 'give', label: '继续加', effect: { arousal: +16, exhaustion: +8 }, reply: '她整个人绷起来，叫出了声。' },
      { id: 'slow', label: '反而放慢', effect: { arousal: +6, tension: +10 }, reply: '「你…」她急得眼睛都红了。' },
      { id: 'deny', label: '不给', effect: { arousal: -4, tension: +12 }, reply: '她咬着牙，把头埋进枕头。' },
    ],
  },
  {
    key: 'sensitive',
    scene: 'peak',
    weight: 8,
    text: '她忽然缩了一下，声音都变了。',
    choices: [
      { id: 'there', label: '就盯着那里', effect: { arousal: +16, tension: +6 }, reply: '她叫得停不下来，最后连话都说不成。' },
      { id: 'avoid', label: '避开它', effect: { arousal: +4, tension: +8 }, reply: '她松了口气，但明显有点失落。' },
      { id: 'slow', label: '慢下来磨', effect: { arousal: +12, exhaustion: +4 }, reply: '她抖了很久，一直没停。' },
    ],
  },
  {
    key: 'afterglow-hold',
    scene: 'peak',
    weight: 10,
    text: '她把腿缠上来，不让你退出去。',
    choices: [
      { id: 'stay', label: '就这样待着', effect: { affection: +14, arousal: +6 }, reply: '很久之后她才松开，脸是红的。' },
      { id: 'pullout', label: '慢慢退出来', effect: { arousal: -4, affection: +4 }, reply: '她「嗯」了一声，有点舍不得。' },
      { id: 'again', label: '再来一次', effect: { arousal: +18, exhaustion: +10 }, reply: '她眼睛睁大了，但没拒绝。' },
    ],
  },
  {
    key: 'photo',
    scene: 'safety',
    weight: 3,
    text: '她伸手去够床头的手机。',
    choices: [
      { id: 'stop', label: '按回她的手', effect: { tension: +6, arousal: +6 }, reply: '「…知道了。」她把手机放下。' },
      { id: 'allow', label: '让她拍', effect: { arousal: +12, valence: +6 }, reply: '她拍完，看都没看就贴在你胸口。' },
      { id: 'ask', label: '问她拍什么', effect: { affection: +8 }, reply: '「留着。」她只说了两个字。' },
    ],
  },
  {
    key: 'window',
    scene: 'safety',
    weight: 4,
    text: '窗帘被风掀起来一角，外面有灯。',
    choices: [
      { id: 'ignore', label: '不管', effect: { arousal: +8, tension: +6 }, reply: '她整个人绷紧了，怕被看见。' },
      { id: 'close', label: '去拉窗帘', effect: { arousal: -4, affection: +4 }, reply: '回来的时候她已经躺好了，看着你。' },
      { id: 'light', label: '开一盏小灯', effect: { arousal: +10, valence: +4 }, reply: '她抬手挡了一下，然后就放下了。' },
    ],
  },
];

/* ==========================================================================
 * 一·五、场景标签（v2.21）
 *
 * 场景不是分类，是「这个事件该挂哪类知识」。
 * 合法值必须与 lib/kb-link.js 的 SCENES 完全一致，否则 kbRef 取不到东西。
 * ========================================================================== */

/** 9 个合法场景（顺序与 kb-link 的 SCENES 一致） */
export const EVENT_SCENES = [
  'warmup', 'body', 'technique', 'peak', 'bond', 'power', 'safety', 'truth', 'lore',
];

const EVENT_SCENE_SET = new Set(EVENT_SCENES);

/** scene → 该场景下的事件 key 列表（从 HER_EVENTS 派生，别手写免得不同步） */
export const SCENE_EVENT_MAP = EVENT_SCENES.reduce((acc, s) => {
  acc[s] = [];
  return acc;
}, {});

for (const e of HER_EVENTS) {
  if (!e || !EVENT_SCENE_SET.has(e.scene)) continue;
  if (!SCENE_EVENT_MAP[e.scene].includes(e.key)) SCENE_EVENT_MAP[e.scene].push(e.key);
}

/* ==========================================================================
 * 一·六、知识库接入（v2.21）
 *
 * 三条规定：
 *   1. 只能旁路：知识库挂了，事件系统照跑
 *   2. 只能兜底：场景取不到就走 recommendFor，再取不到就 null
 *   3. 只能是附加：老字段一个都不能少
 * ========================================================================== */

/**
 * 动态加载知识库：加载失败也只是 kbModule = null，不会连累本模块。
 * 用动态 import + 顶层 try，而不用静态 import —— 静态 import 一旦解析失败，
 * 整个模块直接加载不起来，那事件系统就跟着一起死了。
 */
let kbModule = null;
try {
  kbModule = await import('./kb-link.js');
} catch (e) {
  kbModule = null;
}

/** 当前使用的知识库（默认是真实模块，测试可以替换成故障版本） */
let kbSource = kbModule;

/**
 * 替换知识库来源。给测试注入「会抛错的 kb」用，正常业务不要调。
 * @param {object|null} mod 任何长得像 kb-link 的对象，null = 停用知识
 */
export function setKbSource(mod) {
  kbSource = mod || null;
  return true;
}

/** 恢复成真实知识库（加载失败时就是 null，同样安全） */
export function resetKbSource() {
  kbSource = kbModule;
  return true;
}

/** 知识库当前是否可用（只表示引用存在，不代表每个方法都在） */
export function hasKnowledgeBase() {
  return !!kbSource;
}

/**
 * 把一条知识规范成 kbRef。
 *
 * 真实条目形如 { i, k, c, t, s }，这里统一成 { id, title, summary, cat, scenes }，
 * 顺便兼容已经带 scenes 的对象（kb-link 的 getItem 返回的就是这种）。
 */
function toRef(item) {
  if (!item || typeof item !== 'object') return null;
  const id = item.i || item.id;
  const title = item.t || item.title;
  if (!id || !title) return null;
  const summary = item.s || item.summary || '';
  const cat = item.c || item.cat || '';

  let scenes = Array.isArray(item.scenes) ? item.scenes.slice() : [];
  if (!scenes.length && kbSource && typeof kbSource.scenesOfId === 'function') {
    try {
      const s = kbSource.scenesOfId(id);
      if (Array.isArray(s)) scenes = s.slice();
    } catch (e) {
      scenes = [];
    }
  }
  return { id, title, summary, cat, scenes };
}

/** ctx.tension 在事件系统里是 0~100，recommendFor 要的是 0~1，这里对齐 */
function tensionRatio(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return undefined;
  if (n > 1) return Math.max(0, Math.min(1, n / 100));
  return Math.max(0, Math.min(1, n));
}

/**
 * 给一个事件取一条相关知识。永远不抛错，取不到就 null。
 *
 * 优先级：
 *   1. 事件 scene 场景里的条目（itemsOfScene）
 *   2. recommendFor 全局推荐
 *   3. pickScene 再兜一次
 *   4. null
 */
function pickKbRef(event, ctx = {}, seed = 1) {
  try {
    const kb = kbSource;
    if (!kb) return null;

    const scene = event && event.scene;
    const n = Math.abs(Math.trunc(Number(seed) || 1));
    const safeCtx = ctx && typeof ctx === 'object' ? ctx : {};

    /* 1. 该事件的场景优先 */
    if (scene && typeof kb.itemsOfScene === 'function') {
      const list = kb.itemsOfScene(scene);
      if (Array.isArray(list) && list.length) {
        const ref = toRef(list[n % list.length]);
        if (ref) return ref;
      }
    }

    /* 2. 全局推荐兜底 */
    if (typeof kb.recommendFor === 'function') {
      const rec = kb.recommendFor({
        stage: safeCtx.stage,
        mood: safeCtx.mood,
        tension: tensionRatio(safeCtx.tension),
        game: safeCtx.game,
        questKind: safeCtx.questKind,
        count: 1,
        seed: n,
      });
      if (Array.isArray(rec) && rec.length) {
        const ref = toRef(rec[0]);
        if (ref) return ref;
      }
    }

    /* 3. 再兜一次：直接按场景抽 */
    if (scene && typeof kb.pickScene === 'function') {
      const got = kb.pickScene(scene, 1, n);
      if (Array.isArray(got) && got.length) {
        const ref = toRef(got[0]);
        if (ref) return ref;
      }
    }

    return null;
  } catch (e) {
    /* 知识库怎么炸都不能带走事件系统 */
    return null;
  }
}

/** 把事件定义收成对外形状（保持老字段顺序：key/text/choices） */
function shapeEvent(e) {
  if (!e) return null;
  return {
    key: e.key,
    text: e.text,
    scene: e.scene,
    weight: e.weight,
    choices: Array.isArray(e.choices)
      ? e.choices.map((c) => ({ id: c.id, label: c.label }))
      : [],
  };
}

/* ==========================================================================
 * 二、掷骰子
 * ========================================================================== */

/**
 * 掷一次，看能不能触发事件。
 *
 * @param {object} ctx  { pressure, tension, exhaustion, dirtyTalk, arousal, affection, valence, stage, mood }
 * @param {number} roll 0~1 的随机数（测试时可注入固定值）
 * @returns {object|null} 触发的事件（已随机选定一个 choice 供前端展示）+ kbRef，或 null
 */
export function rollHerEvent(ctx = {}, roll = Math.random()) {
  const safeCtx = ctx && typeof ctx === 'object' ? ctx : {};

  const candidates = HER_EVENTS.filter((e) => {
    if (typeof e.cond === 'function' && !e.cond(safeCtx)) return false;
    return true;
  });

  // 基础触发率：压力高时更容易触发（0.35 ~ 0.62）
  const pressure = Math.max(0, Math.min(2, Number(safeCtx.pressure) || 1));
  const baseRate = 0.35 + (pressure - 0.6) * 0.22;
  if (roll > Math.max(0.2, Math.min(0.7, baseRate))) return null;

  const seed = 1 + Math.abs(Math.trunc((Number(roll) || 0) * 1000000));

  // 按权重抽
  const total = candidates.reduce((a, b) => a + b.weight, 0);
  let r = Math.random() * total;
  for (const e of candidates) {
    r -= e.weight;
    if (r <= 0) {
      return {
        ...shapeEvent(e),
        kbRef: pickKbRef(e, safeCtx, seed),
      };
    }
  }
  return candidates.length
    ? {
        ...shapeEvent(candidates[0]),
        kbRef: pickKbRef(candidates[0], safeCtx, seed),
      }
    : null;
}

/**
 * 给定事件 key，直接返回「该事件 + 相关知识」。
 *
 * @param {string} eventKey HER_EVENTS 里的 key
 * @param {object} ctx 同 rollHerEvent
 * @param {number} roll 只用来算知识种子
 * @returns {{event: object, kbRef: object|null}|null} 找不到事件时 null
 */
export function eventWithKnowledge(eventKey, ctx = {}, roll = Math.random()) {
  try {
    const ev = HER_EVENTS.find((e) => e.key === eventKey);
    if (!ev) return null;
    const safeCtx = ctx && typeof ctx === 'object' ? ctx : {};
    const seed = 1 + Math.abs(Math.trunc((Number(roll) || 0) * 1000000));
    return {
      event: shapeEvent(ev),
      kbRef: pickKbRef(ev, safeCtx, seed),
    };
  } catch (e) {
    return null;
  }
}

/**
 * 施加一个选择的效果。
 *
 * @param {object} delta  { arousal, tension, exhaustion } 增量
 * @param {object} frame  { arousal, tension, exhaustion } 当前值（会被原地修改）
 * @returns {object} 施加后的快照
 */
export function applyChoiceEffect(delta, frame) {
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  if (Number.isFinite(delta.arousal)) {
    frame.arousal = clamp((frame.arousal || 0) + delta.arousal, 0, 140);
  }
  if (Number.isFinite(delta.tension)) {
    frame.tension = clamp((frame.tension || 0) + delta.tension, 0, 100);
  }
  if (Number.isFinite(delta.exhaustion)) {
    frame.exhaustion = clamp((frame.exhaustion || 0) + delta.exhaustion, 0, 100);
  }
  return frame;
}

/** 找一个选择对应的完整定义（含 reply 和 effect）。 */
export function findChoice(eventKey, choiceId) {
  const ev = HER_EVENTS.find((e) => e.key === eventKey);
  if (!ev) return null;
  const c = ev.choices.find((x) => x.id === choiceId);
  if (!c) return null;
  return { ...c, eventKey };
}
