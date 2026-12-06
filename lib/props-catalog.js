/**
 * lib/props-catalog.js —— v2.34 全品类道具目录（目标 250+ 件）
 *
 * 设计取舍：
 *   1. **纯数据**，不含逻辑，方便批量维护与测试。
 *   2. 每件必填：key / name / cat / desc / effect / tags
 *      可选：passive / risk / lines（没写 lines 的由 props.js 用模板兜底）
 *   3. 描述写具体（材质、使用感、她的反应），不写「一件有趣的道具」这种空话。
 *   4. effect 键只用：arousal tension lubrication exhaustion skill valence affection trust safety
 *   5. tags 用场景标签：warmup bond body peak truth aftercare power technique safety
 *
 * 分类：
 *   wear    服饰 / 情趣内衣 / 制服 / 配饰      目标 55
 *   gear    情趣用品 / 玩具 / 器具            目标 60
 *   med     药物 / 外用 / 辅助用品            目标 55
 *   special 氛围 / 道具 / 情境物件            目标 50
 */

/* ==========================================================================
 * 一、服饰（wear）55 件
 * ========================================================================== */
export const CATALOG_WEAR = [
  // ---- 丝袜 / 腿 ----
  { key: 'black-stocking', name: '黑丝', cat: 'wear', desc: '薄到能透出肤色的黑丝，腰线收得紧，绷在腿上有一种被包住的热。', effect: { arousal: 6, tension: 4, lubrication: 4 }, passive: { skill: 2, valence: 2 }, risk: { affection: -6 }, tags: ['warmup', 'body'] },
  { key: 'fishnet-stocking', name: '网袜', cat: 'wear', desc: '菱形网格贴着腿，纹路一路爬到大腿根，每一格都勒出浅浅的痕。', effect: { arousal: 7, tension: 4, lubrication: 3 }, passive: { skill: 2 }, risk: { affection: -4 }, tags: ['warmup', 'body'] },
  { key: 'white-stocking', name: '白丝', cat: 'wear', desc: '不透的厚白丝，把腿包成一段整齐的白，反而更让人想掀开。', effect: { arousal: 5, valence: 4 }, passive: { valence: 2 }, tags: ['warmup', 'body'] },
  { key: 'thigh-high', name: '大腿袜', cat: 'wear', desc: '只到大腿中段，袜口勒出一圈肉，中间那段皮肤空着。', effect: { arousal: 7, tension: 5, skill: 2 }, passive: { skill: 2 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'garter-belt', name: '吊袜带', cat: 'wear', desc: '四条带子从腰上垂下来勾住袜口，一动就绷紧，提醒她别乱动。', effect: { arousal: 8, tension: 6 }, passive: { skill: 3 }, risk: { safety: -4 }, tags: ['warmup', 'body', 'power'] },
  { key: 'body-stocking', name: '连体网衣', cat: 'wear', desc: '从头包到脚的一整片网格，只在关键处开口，像被网住。', effect: { arousal: 10, tension: 7, exhaustion: 2 }, passive: { skill: 3 }, risk: { safety: -6, affection: -4 }, tags: ['power', 'body', 'peak'] },
  { key: 'silk-stocking', name: '真丝长袜', cat: 'wear', desc: '真丝的那种滑，摸上去几乎没有阻力，手一放就自己滑开。', effect: { arousal: 6, lubrication: 5, skill: 3 }, passive: { skill: 3, valence: 2 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'knee-high', name: '及膝袜', cat: 'wear', desc: '到膝盖下的短袜，配短裙刚好露出一段大腿。', effect: { arousal: 4, valence: 5 }, passive: { valence: 2 }, tags: ['warmup', 'bond'] },

  // ---- 内衣 / 睡衣 ----
  { key: 'lace-lingerie', name: '蕾丝内衣', cat: 'wear', desc: '整套蕾丝，边缘是镂空的花，前端几乎遮不住什么，越遮越显。', effect: { arousal: 8, tension: 5, lubrication: 5 }, passive: { valence: 3 }, risk: { affection: -5 }, tags: ['warmup', 'body'] },
  { key: 'silk-pajama', name: '真丝睡裙', cat: 'wear', desc: '细吊带的真丝睡裙，走过去会贴着身体走，凉凉地擦过皮肤。', effect: { arousal: 6, valence: 5 }, passive: { valence: 3, affection: 2 }, tags: ['warmup', 'bond'] },
  { key: 'bralette', name: '无钢圈内衣', cat: 'wear', desc: '薄薄一层软布，没有支撑，走动时会跟着晃。', effect: { arousal: 5, valence: 4 }, passive: { valence: 2 }, tags: ['warmup', 'body'] },
  { key: 'thong', name: '丁字裤', cat: 'wear', desc: '后面只是一根细带，勒在股沟里，走一步就磨一下。', effect: { arousal: 8, tension: 5, lubrication: 4 }, passive: { skill: 2 }, risk: { safety: -3 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'bodysuit', name: '连体衣', cat: 'wear', desc: '从肩到胯包成一整片，扣子在背后，她自己够不到。', effect: { arousal: 8, tension: 5, skill: 2 }, passive: { valence: 3, skill: 2 }, risk: { affection: -5 }, tags: ['warmup', 'body', 'power'] },
  { key: 'corset', name: '束腰', cat: 'wear', desc: '硬骨撑着的束腰，一圈圈收紧，腰细下去，胸被顶上来。', effect: { tension: 9, arousal: 7, exhaustion: 4 }, passive: { skill: 3 }, risk: { safety: -10, exhaustion: 3 }, tags: ['power', 'body', 'peak'] },
  { key: 'crotchless-panty', name: '开裆内裤', cat: 'wear', desc: '正面好好的，底下开着，穿着跟没穿的区别只在心理上。', effect: { arousal: 11, tension: 7, lubrication: 6 }, passive: { skill: 3 }, risk: { affection: -5 }, tags: ['warmup', 'body', 'peak'] },
  { key: 'sexy-nightgown', name: '情趣睡袍', cat: 'wear', desc: '一件系带睡袍，腰带一解就全开，里面穿不穿由她说了算。', effect: { arousal: 7, valence: 5 }, passive: { valence: 2, affection: 2 }, tags: ['warmup', 'bond'] },
  { key: 'nurse-outfit', name: '护士装', cat: 'wear', desc: '白色短款护士服，扣子只系了两颗，帽子歪在发上。', effect: { arousal: 7, valence: 6, tension: 4 }, passive: { valence: 2 }, tags: ['warmup', 'bond', 'body'] },
  { key: 'maid-outfit-2', name: '性感女仆装', cat: 'wear', desc: '比常规女仆装短一截的裙摆，围裙只挡住一半，弯腰就露。', effect: { arousal: 8, valence: 5, tension: 4 }, passive: { valence: 2, affection: 2 }, tags: ['warmup', 'bond', 'body'] },
  { key: 'bunny-outfit-2', name: '兔女郎装', cat: 'wear', desc: '紧身连体，背后一个圆尾巴，兔耳立着，一站出来就不像平时的她。', effect: { arousal: 9, tension: 5, valence: 5 }, passive: { valence: 3 }, risk: { affection: -5 }, tags: ['warmup', 'body', 'power'] },
  { key: 'nun-outfit', name: '修女服', cat: 'wear', desc: '黑色的长袍和白色头巾，规规矩矩，越庄重越让人想越界。', effect: { arousal: 7, tension: 7, valence: 4 }, passive: { valence: 2 }, risk: { valence: -3 }, tags: ['power', 'bond', 'body'] },
  { key: 'school-uniform', name: '学生制服', cat: 'wear', desc: '短裙和白衬衫，领口的扣子系到最上面一颗，规矩得刻意。', effect: { arousal: 7, tension: 5, valence: 3 }, passive: { valence: 2 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'office-suit', name: '职场套裙', cat: 'wear', desc: '包臀裙配西装外套，衬衫扣子解开一颗，正经里藏着松动。', effect: { arousal: 6, tension: 5, valence: 4 }, passive: { valence: 3 }, tags: ['warmup', 'bond', 'power'] },
  { key: 'kimono', name: '和服', cat: 'wear', desc: '一层层裹上去的和服，腰带在身后打结，解开要花很长时间。', effect: { arousal: 6, valence: 7, tension: 4 }, passive: { valence: 3 }, tags: ['warmup', 'bond', 'body'] },
  { key: 'cheongsam', name: '旗袍', cat: 'wear', desc: '贴身剪裁，侧边开叉到大腿，走路时若隐若现。', effect: { arousal: 7, valence: 6, tension: 4 }, passive: { valence: 3 }, tags: ['warmup', 'body', 'bond'] },
  { key: 'bikini', name: '比基尼', cat: 'wear', desc: '三块布料，系带在腰侧和脖后，稍微一动就担心会松。', effect: { arousal: 8, tension: 4, lubrication: 4 }, passive: { valence: 2 }, risk: { safety: -4 }, tags: ['warmup', 'body'] },
  { key: 'one-piece-swimsuit', name: '连体泳衣', cat: 'wear', desc: '高叉的连体泳衣，布贴着身体，湿了之后全变成半透明。', effect: { arousal: 7, lubrication: 4, valence: 4 }, passive: { valence: 2 }, tags: ['warmup', 'body'] },
  { key: 'latex-suit', name: '乳胶衣', cat: 'wear', desc: '一整件乳胶，贴着皮肤发亮，穿脱都要靠滑石粉，出一点汗就黏住。', effect: { tension: 11, arousal: 8, exhaustion: 4 }, passive: { skill: 3 }, risk: { safety: -8, valence: -4 }, tags: ['power', 'body', 'peak'] },
  { key: 'leather-skirt', name: '皮裙', cat: 'wear', desc: '硬质皮裙，站起来是硬的，坐下时裙摆自己往上缩。', effect: { arousal: 6, tension: 6, valence: 3 }, passive: { skill: 2 }, tags: ['power', 'body', 'warmup'] },
  { key: 'pleated-skirt', name: '百褶裙', cat: 'wear', desc: '一走路裙摆就散开，坐下时折痕压在腿上。', effect: { arousal: 5, valence: 5 }, passive: { valence: 2 }, tags: ['warmup', 'bond'] },
  { key: 'sheer-top', name: '透视上衣', cat: 'wear', desc: '薄纱的上衣，里面穿什么都能看见，她却说这样就够了。', effect: { arousal: 9, tension: 5, valence: 4 }, passive: { valence: 2 }, risk: { affection: -4 }, tags: ['warmup', 'body'] },
  { key: 'crop-top', name: '露脐短上衣', cat: 'wear', desc: '短到只到胸下，一抬手整段腰都露出来。', effect: { arousal: 6, valence: 5 }, passive: { valence: 2 }, tags: ['warmup', 'body'] },
  { key: 'off-shoulder', name: '露肩毛衣', cat: 'wear', desc: '松垮的毛衣从一边肩膀滑下来，她自己也不去拉。', effect: { arousal: 5, valence: 6, affection: 3 }, passive: { valence: 3, affection: 2 }, tags: ['warmup', 'bond'] },
  { key: 'bridal-veil', name: '头纱', cat: 'wear', desc: '一层白纱从头落到腰，隔着纱看人，脸都是模糊的。', effect: { valence: 9, affection: 7, arousal: 4 }, passive: { valence: 3, affection: 3 }, tags: ['bond', 'warmup', 'aftercare'] },
  { key: 'wedding-dress', name: '婚纱', cat: 'wear', desc: '厚重的白裙，背后一排几十颗扣子，要一颗一颗解。', effect: { valence: 10, affection: 8, tension: 3 }, passive: { valence: 4, affection: 3 }, tags: ['bond', 'aftercare', 'warmup'] },
  { key: 'uniform-police', name: '制服（警务）', cat: 'wear', desc: '硬挺的制服和腰带，帽檐压得很低，语气也跟平时不一样。', effect: { tension: 9, arousal: 6, valence: 4 }, passive: { skill: 2 }, tags: ['power', 'bond', 'warmup'] },
  { key: 'uniform-flight', name: '制服（空乘）', cat: 'wear', desc: '收腰的套装裙和丝巾，领口系得整整齐齐。', effect: { arousal: 6, valence: 5, tension: 3 }, passive: { valence: 2 }, tags: ['warmup', 'bond'] },
  { key: 'gym-wear', name: '运动套装', cat: 'wear', desc: '紧身运动背心和短裤，出了一层薄汗之后贴在身上。', effect: { arousal: 7, exhaustion: 2, valence: 4 }, passive: { valence: 2 }, tags: ['warmup', 'body'] },

  // ---- 配饰 ----
  { key: 'choker', name: '项圈', cat: 'wear', desc: '细皮圈贴在脖子上，扣扣在正前方，低头就会被看见。', effect: { tension: 8, arousal: 5, trust: 3 }, passive: { trust: 2 }, risk: { safety: -6, trust: -5 }, tags: ['power', 'bond'] },
  { key: 'cat-ears', name: '猫耳', cat: 'wear', desc: '软绒的猫耳夹在发顶，会跟着她的头一起歪。', effect: { valence: 8, arousal: 4, affection: 3 }, passive: { valence: 2 }, risk: { affection: -3 }, tags: ['warmup', 'bond'] },
  { key: 'bunny-ears', name: '兔耳', cat: 'wear', desc: '长长的兔耳，一低头就垂到眼前，她老要去拨。', effect: { valence: 7, arousal: 4 }, passive: { valence: 2 }, tags: ['warmup', 'bond'] },
  { key: 'silk-gloves', name: '丝绒手套', cat: 'wear', desc: '薄丝贴手，摸上去几乎没有摩擦，滑得让人心里发痒。', effect: { arousal: 5, skill: 6, lubrication: 3 }, passive: { skill: 3 }, tags: ['warmup', 'technique', 'body'] },
  { key: 'lace-gloves', name: '蕾丝手袖', cat: 'wear', desc: '只有手腕到小臂的一段蕾丝，空着的手更显眼。', effect: { arousal: 5, valence: 4, skill: 2 }, passive: { skill: 2 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'high-heels', name: '高跟鞋', cat: 'wear', desc: '细跟，穿上之后腿的线条全变了，走路要扶墙。', effect: { arousal: 6, tension: 3, skill: 2 }, passive: { valence: 2 }, risk: { exhaustion: 5, safety: -3 }, tags: ['warmup', 'body', 'power'] },
  { key: 'anklet', name: '脚链', cat: 'wear', desc: '一圈细链挂在脚踝上，动的时候会响，很轻。', effect: { valence: 5, arousal: 4 }, passive: { valence: 2 }, tags: ['warmup', 'bond'] },
  { key: 'body-chain', name: '身体链', cat: 'wear', desc: '一条细金链绕过大腿、腰、胸，末端扣在背后，只能一点点拆。', effect: { arousal: 9, tension: 6, valence: 4 }, passive: { skill: 2 }, tags: ['warmup', 'body', 'power'] },
  { key: 'nipple-clamp', name: '乳夹', cat: 'wear', desc: '小小的金属夹，力度可调，夹上去的瞬间她整个人都绷住。', effect: { arousal: 13, tension: 10, exhaustion: 3 }, passive: { skill: 2 }, risk: { safety: -12, valence: -6 }, tags: ['power', 'peak'] },
  { key: 'collar-bell', name: '铃铛项圈', cat: 'wear', desc: '项圈上挂一颗小铃铛，她一低头就响，藏不住。', effect: { tension: 7, arousal: 4, valence: 3 }, passive: { valence: 2 }, tags: ['power', 'bond'] },
  { key: 'cat-tail', name: '猫尾', cat: 'wear', desc: '一条绒尾巴从腰后垂下来，走路时会跟着晃。', effect: { valence: 6, arousal: 5 }, passive: { valence: 2 }, tags: ['warmup', 'bond'] },
  { key: 'lace-mask', name: '半脸蕾丝面具', cat: 'wear', desc: '只遮住上半张脸，眼睛在蕾丝后面，看不出她到底在想什么。', effect: { valence: 6, tension: 6, arousal: 5 }, passive: { valence: 2 }, tags: ['warmup', 'bond', 'power'] },
  { key: 'opera-gloves', name: '过肘长手套', cat: 'wear', desc: '长过手肘的丝手套，手臂线条被拉得很长，碰上来几乎没有阻力。', effect: { arousal: 6, skill: 4, valence: 4 }, passive: { skill: 2 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'belly-chain', name: '腰链', cat: 'wear', desc: '一条细链松松挂在胯骨上，走一步就轻轻磕一下皮肤。', effect: { arousal: 7, valence: 5 }, passive: { valence: 2 }, tags: ['warmup', 'body'] },
  { key: 'pearl-necklace', name: '珍珠项链', cat: 'wear', desc: '一粒粒凉凉的珍珠贴着锁骨，她说这个要配正经衣服才好看。', effect: { valence: 8, affection: 4 }, passive: { valence: 3 }, tags: ['bond', 'aftercare', 'warmup'] },
  { key: 'underwear-set', name: '成套内衣', cat: 'wear', desc: '上下配成一套的那种，颜色挑了很久，她说穿之前还要考虑。', effect: { arousal: 7, valence: 5 }, passive: { valence: 2 }, tags: ['warmup', 'body'] },
  { key: 'sports-bra', name: '运动内衣', cat: 'wear', desc: '贴着身体的运动内衣，出一点汗就湿成一片，什么都看得清。', effect: { arousal: 6, exhaustion: 2, valence: 4 }, passive: { valence: 2 }, tags: ['warmup', 'body'] },
  { key: 'shirt-only', name: '只穿衬衫', cat: 'wear', desc: '一件宽大的男式衬衫，扣子只系到中间，下摆到大腿根。', effect: { arousal: 8, valence: 6, affection: 3 }, passive: { valence: 2, affection: 2 }, tags: ['warmup', 'bond', 'body'] },
  // ---- 旧存档兼容：v2.27~v2.32 用过这几个 key，改名后保留别名，避免旧存档失效 ----
  { key: 'strap-harness', name: '绑带束具', cat: 'wear', desc: '皮质的带子绕过肩背，卡在骨头上，松紧能调，勒紧的那一刻她整个人绷直。', effect: { tension: 10, arousal: 5, exhaustion: 3 }, passive: { skill: 3, trust: 2 }, risk: { safety: -10, trust: -8, affection: -5 }, tags: ['power', 'peak', 'bond'] },
  { key: 'bunny-outfit', name: '兔女郎装（短款）', cat: 'wear', desc: '紧身连体配兔耳，腰侧开口，尾巴在后面晃。', effect: { arousal: 9, tension: 5, valence: 5 }, passive: { valence: 3 }, risk: { affection: -5 }, tags: ['warmup', 'body', 'power'] },
  { key: 'maid-outfit', name: '女仆装（常规款）', cat: 'wear', desc: '黑白围裙配头巾，规规矩矩，低头的时候裙摆会微微扬起。', effect: { arousal: 7, valence: 5, trust: 4 }, passive: { affection: 2, valence: 2 }, tags: ['warmup', 'bond', 'body'] },
];

/* ==========================================================================
 * 二、情趣用品 / 玩具（gear）60 件
 * ========================================================================== */
export const CATALOG_GEAR = [
  // ---- 避孕 / 安全 ----
  { key: 'condom', name: '避孕套', cat: 'gear', desc: '常规避孕，隔断但不离体，拆开的声音她听得很清楚。', effect: { safety: 12, tension: -3, trust: 3 }, passive: { valence: -1 }, tags: ['safety', 'body', 'peak'] },
  { key: 'condom-ultra-thin', name: '超薄避孕套', cat: 'gear', desc: '薄得几乎没有隔断感，但到底还是隔着什么。', effect: { safety: 10, arousal: 4, tension: -2 }, passive: { valence: 1 }, tags: ['safety', 'peak', 'body'] },
  { key: 'female-condom', name: '女用避孕套', cat: 'gear', desc: '放进去之后再进入，橡胶在她体内，感觉完全不一样。', effect: { safety: 11, tension: -2, arousal: 3 }, passive: { safety: 2 }, tags: ['safety', 'body'] },
  { key: 'contraceptive-film', name: '避孕膜', cat: 'gear', desc: '薄如纸片，放进去几分钟就化开，几乎感觉不到。', effect: { safety: 13, tension: -3, trust: 3 }, passive: { safety: 2 }, tags: ['safety', 'body'] },
  { key: 'contraceptive-pill', name: '长期避孕药', cat: 'gear', desc: '每天一颗，把整个月的风险都压下去，她吃得很规律。', effect: { safety: 16, tension: -5, valence: 3 }, passive: { safety: 3 }, tags: ['safety', 'bond'] },
  { key: 'morning-after', name: '事后药', cat: 'gear', desc: '事后的补救，吃了会让这一个月都难受，她不想再吃第二次。', effect: { safety: 14, exhaustion: 8, valence: -8 }, passive: {}, risk: { exhaustion: 6 }, tags: ['safety', 'aftercare'] },
  { key: 'finger-cots', name: '手指套', cat: 'gear', desc: '薄薄一层套在指头上，触感顿了一点，但更干净。', effect: { lubrication: 8, skill: 5, safety: 8 }, passive: { safety: 2 }, risk: { valence: -3 }, tags: ['safety', 'technique', 'body'] },
  { key: 'dental-dam', name: '口交膜', cat: 'gear', desc: '一片薄膜挡住，隔着它喘不上气，但她说安全更重要。', effect: { safety: 10, arousal: 3, valence: -2 }, passive: { safety: 2 }, tags: ['safety', 'body'] },

  // ---- 润滑 ----
  { key: 'lube', name: '润滑液', cat: 'gear', desc: '水基的那种，凉凉的，一下就把干涩和刺痛摁下去了。', effect: { lubrication: 18, valence: 5, tension: -4 }, passive: { skill: 2 }, tags: ['warmup', 'body', 'technique', 'safety'] },
  { key: 'silicone-lube', name: '硅基润滑', cat: 'gear', desc: '硅基的润滑不会干，一次抹上能撑一整场，但洗起来费劲。', effect: { lubrication: 22, skill: 5, tension: -5 }, passive: { skill: 3 }, risk: { safety: -4 }, tags: ['body', 'technique', 'peak'] },
  { key: 'warming-lube', name: '热感润滑', cat: 'gear', desc: '抹上之后会一点点热起来，热是从里面往外冒的那种。', effect: { arousal: 11, lubrication: 14, tension: 3 }, passive: { skill: 2 }, risk: { safety: -5 }, tags: ['warmup', 'body', 'peak'] },
  { key: 'cooling-lube', name: '冰感润滑', cat: 'gear', desc: '挤出来就是凉的，涂开之后凉意一路往下走。', effect: { lubrication: 16, arousal: 7, tension: -4 }, passive: { skill: 2 }, risk: { valence: -4 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'flavored-lube', name: '果味润滑', cat: 'gear', desc: '草莓味的，甜得有点假，但舔起来她说还挺好玩。', effect: { lubrication: 13, valence: 6, skill: 3 }, passive: { valence: 2 }, tags: ['warmup', 'bond', 'body'] },
  { key: 'numbing-lube', name: '麻木润滑', cat: 'gear', desc: '涂上之后敏感度会被压下去一截，能撑很久但感觉也淡了。', effect: { lubrication: 12, tension: -10, skill: 4 }, passive: { skill: 2 }, risk: { valence: -7, safety: -6 }, tags: ['technique', 'peak'] },

  // ---- 振动 / 玩具 ----
  { key: 'vibrator', name: '振动器', cat: 'gear', desc: '外用的，档位可调，能提供人手到不了的那种高频。', effect: { arousal: 12, tension: 6, exhaustion: 2 }, passive: { skill: 4 }, risk: { safety: -6, valence: -5 }, tags: ['technique', 'peak'] },
  { key: 'silicone-massager', name: '硅胶按摩器', cat: 'gear', desc: '圆头，震动传得很深，握在手里几乎没有声音。', effect: { arousal: 13, tension: 7, exhaustion: 3 }, passive: { skill: 4 }, risk: { safety: -7, valence: -5 }, tags: ['technique', 'peak'] },
  { key: 'wand-vibrator', name: '魔术棒', cat: 'gear', desc: '大头的震动能传得很远，开到最高档她根本坐不住。', effect: { arousal: 16, tension: 8, exhaustion: 4 }, passive: { skill: 5 }, risk: { safety: -9, valence: -6, exhaustion: 3 }, tags: ['technique', 'peak'] },
  { key: 'bullet-vibrator', name: '跳蛋', cat: 'gear', desc: '小小一颗，放进去之后遥控器在别人手上，她不知道下一档什么时候来。', effect: { arousal: 14, tension: 9, exhaustion: 2 }, passive: { skill: 3 }, risk: { safety: -6, trust: -4 }, tags: ['peak', 'power', 'technique'] },
  { key: 'remote-vibrator', name: '遥控跳蛋', cat: 'gear', desc: '她在外面走路，遥控在你手上，她的表情全写在脸上。', effect: { arousal: 15, tension: 11, exhaustion: 3 }, passive: { skill: 3 }, risk: { safety: -5, valence: -4 }, tags: ['power', 'peak', 'technique'] },
  { key: 'rabbit-vibrator', name: '兔形振动器', cat: 'gear', desc: '两个头同时动，一个在里面一个在外面，她说这个太狠了。', effect: { arousal: 18, tension: 9, exhaustion: 5 }, passive: { skill: 5 }, risk: { safety: -10, exhaustion: 4 }, tags: ['technique', 'peak'] },
  { key: 'g-spot-vibrator', name: 'G点振动器', cat: 'gear', desc: '弯头刚好顶到那个位置，一开动她就说不出完整的话。', effect: { arousal: 17, tension: 8, lubrication: 6 }, passive: { skill: 5 }, risk: { safety: -8, exhaustion: 3 }, tags: ['peak', 'technique'] },
  { key: 'clitoral-suction', name: '吸吮器', cat: 'gear', desc: '靠气流吸，不是震动，那种感觉她形容不出来。', effect: { arousal: 19, tension: 10, exhaustion: 4 }, passive: { skill: 5 }, risk: { safety: -9, exhaustion: 4 }, tags: ['peak', 'technique'] },
  { key: 'thrusting-toy', name: '伸缩玩具', cat: 'gear', desc: '会自己抽动的，速度和幅度都能调，她只能抓着床单。', effect: { arousal: 17, tension: 9, exhaustion: 5 }, passive: { skill: 4 }, risk: { safety: -9, exhaustion: 4 }, tags: ['peak', 'technique'] },
  { key: 'anal-beads', name: '后庭珠串', cat: 'gear', desc: '一串珠子，一颗颗进去再一颗颗出来，她说这个太满了。', effect: { arousal: 15, tension: 10, exhaustion: 4 }, passive: { skill: 4 }, risk: { safety: -14, trust: -6, exhaustion: 4 }, tags: ['peak', 'power'] },
  { key: 'anal-plug', name: '后庭塞', cat: 'gear', desc: '塞进去之后不动也有存在感，走路、坐下都能感觉到。', effect: { arousal: 13, tension: 9, exhaustion: 3 }, passive: { skill: 3 }, risk: { safety: -11, trust: -5 }, tags: ['peak', 'power', 'body'] },
  { key: 'inflatable-plug', name: '充气后庭塞', cat: 'gear', desc: '能充气，越充越满，她的极限由你手上的气囊决定。', effect: { arousal: 16, tension: 12, exhaustion: 5 }, passive: { skill: 3 }, risk: { safety: -16, trust: -8 }, tags: ['power', 'peak'] },
  { key: 'p-spot-massager', name: '前列腺按摩器', cat: 'gear', desc: '弯的角度刚好，她第一次用的时候整个愣住了。', effect: { arousal: 17, tension: 8, exhaustion: 4 }, passive: { skill: 4 }, risk: { safety: -7 }, tags: ['peak', 'technique'] },
  { key: 'kegel-ball', name: '缩阴球', cat: 'gear', desc: '放进去之后要靠她自己夹住，走动时感觉得到。', effect: { skill: 9, arousal: 6, tension: 4 }, passive: { skill: 4 }, risk: { safety: -4 }, tags: ['technique', 'body'] },
  { key: 'ben-wa-balls', name: '双球', cat: 'gear', desc: '两颗球在里面互相碰撞，她一走动就会自己响。', effect: { arousal: 8, skill: 7, tension: 3 }, passive: { skill: 3 }, tags: ['technique', 'body'] },
  { key: 'feather-tickler', name: '羽毛棒', cat: 'gear', desc: '一根长羽毛，扫过的地方会起一层细小的疙瘩。', effect: { arousal: 8, valence: 6, tension: 3 }, passive: { skill: 2 }, tags: ['warmup', 'bond', 'technique'] },
  { key: 'massage-roller', name: '按摩滚轮', cat: 'gear', desc: '几十个细齿的滚轮，滚过皮肤的时候又痒又麻。', effect: { arousal: 7, lubrication: 4, skill: 4 }, passive: { skill: 3 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'ice-wand', name: '冻感棒', cat: 'gear', desc: '一根冻硬的道具，顺着脊椎滑下去，她整个人都在缩。', effect: { arousal: 9, tension: 5, valence: 3 }, passive: { valence: 2 }, risk: { safety: -5 }, tags: ['warmup', 'body'] },
  { key: 'wartenberg-wheel', name: '神经滚轮', cat: 'gear', desc: '一排针轮，滚过不留伤口，但那种刺感她忘不掉。', effect: { arousal: 11, tension: 8 }, passive: { skill: 2 }, risk: { safety: -10, trust: -5 }, tags: ['power', 'technique', 'peak'] },

  // ---- 束缚 ----
  { key: 'restraint-cuff', name: '手腕束缚带', cat: 'gear', desc: '软衬里的，扣上之后她自己解不开，只能看着你。', effect: { tension: 12, arousal: 6 }, passive: { trust: 3 }, risk: { safety: -12, trust: -10, affection: -6 }, tags: ['power', 'bond'] },
  { key: 'ankle-cuff', name: '脚踝束缚带', cat: 'gear', desc: '脚踝被固定住，腿打不开，她能做的只有等。', effect: { tension: 13, arousal: 7 }, passive: { trust: 2 }, risk: { safety: -12, trust: -8 }, tags: ['power', 'peak'] },
  { key: 'spreader-bar', name: '分腿杆', cat: 'gear', desc: '一根硬杆把两条腿撑开，她合不拢，什么都挡不住。', effect: { tension: 15, arousal: 9, exhaustion: 4 }, passive: { power: 3 }, risk: { safety: -16, trust: -10, affection: -6 }, tags: ['power', 'peak'] },
  { key: 'bondage-kit', name: '束缚套装', cat: 'gear', desc: '带子、扣环、绳子一整套，能把手脚都固定住。', effect: { tension: 16, arousal: 8, trust: 4 }, passive: { trust: 3, power: 2 }, risk: { safety: -16, trust: -12, affection: -8 }, tags: ['power', 'bond', 'peak'] },
  { key: 'silk-rope', name: '丝绳', cat: 'gear', desc: '真丝绳，不会勒疼，但结打得好就真的解不开。', effect: { tension: 11, arousal: 7, trust: 4 }, passive: { trust: 2 }, risk: { safety: -9, trust: -6 }, tags: ['power', 'bond'] },
  { key: 'suspension-rope', name: '悬吊绳', cat: 'gear', desc: '吊起来之后她整个人离地，重心全交给绳子和你的手。', effect: { tension: 18, arousal: 10, exhaustion: 8 }, passive: { power: 4 }, risk: { safety: -22, trust: -14, exhaustion: 6 }, tags: ['power', 'peak'] },
  { key: 'ball-gag', name: '口塞', cat: 'gear', desc: '硅胶球卡在齿间，带子绕到脑后扣紧，话全变成气音。', effect: { tension: 13, arousal: 8, trust: 3 }, passive: { power: 2 }, risk: { safety: -14, trust: -10, affection: -7 }, tags: ['power', 'peak'] },
  { key: 'ring-gag', name: '开口器', cat: 'gear', desc: '一个环把嘴撑开，她合不上，只能发出含混的声音。', effect: { tension: 14, arousal: 9 }, passive: { power: 3 }, risk: { safety: -16, trust: -11, affection: -8 }, tags: ['power', 'peak'] },
  { key: 'leash', name: '牵引绳', cat: 'gear', desc: '一端扣在项圈上，一端握在手里，轻轻一拉她就跟着走。', effect: { tension: 12, arousal: 7, trust: 4 }, passive: { trust: 3, skill: 2 }, risk: { safety: -10, trust: -8 }, tags: ['power', 'bond'] },
  { key: 'bondage-tape', name: '束缚胶带', cat: 'gear', desc: '专用胶带，缠上就贴得很牢，撕下来的时候有点疼。', effect: { tension: 14, arousal: 8 }, passive: { power: 3 }, risk: { safety: -15, trust: -10 }, tags: ['power', 'peak'] },
  { key: 'straitjacket', name: '拘束衣', cat: 'gear', desc: '双手被束在胸前，什么都做不了，连平衡都难。', effect: { tension: 17, arousal: 8, exhaustion: 5 }, passive: { power: 4 }, risk: { safety: -18, trust: -14, affection: -8 }, tags: ['power', 'peak'] },
  { key: 'cage-restraint', name: '拘束笼', cat: 'gear', desc: '笼子不大，她只能蜷着，抬头就能看见你在外面。', effect: { tension: 19, arousal: 9, exhaustion: 6 }, passive: { power: 4 }, risk: { safety: -20, trust: -16, affection: -10 }, tags: ['power', 'peak'] },

  // ---- 支撑 / 体位 ----
  { key: 'pillow-wedge', name: '体位楔', cat: 'gear', desc: '硬的，垫在腰下刚好能把骨盆顶出角度，她不用自己撑。', effect: { tension: 7, arousal: 6, skill: 5 }, passive: { skill: 3 }, tags: ['technique', 'peak', 'body'] },
  { key: 'inflatable-cushion', name: '充气垫', cat: 'gear', desc: '充好气垫在腰下，身体被顶到一个不太适应的角度。', effect: { tension: 8, arousal: 7, skill: 4 }, passive: { skill: 3 }, risk: { safety: -4 }, tags: ['technique', 'peak', 'body'] },
  { key: 'sex-swing', name: '悬挂秋千', cat: 'gear', desc: '把人吊在秋千上，高度和角度都能调，她完全悬空。', effect: { tension: 16, arousal: 10, exhaustion: 6 }, passive: { power: 3 }, risk: { safety: -18, trust: -10, exhaustion: 5 }, tags: ['power', 'peak', 'technique'] },
  { key: 'sex-chair', name: '情趣椅', cat: 'gear', desc: '专门设计的椅子，坐上去脚落不到地，只能靠着。', effect: { tension: 12, arousal: 8, skill: 5 }, passive: { skill: 3 }, risk: { safety: -8 }, tags: ['technique', 'power', 'peak'] },
  { key: 'mounting-stool', name: '体位马', cat: 'gear', desc: '一个马形的架子，趴上去之后腰自然塌下去。', effect: { tension: 11, arousal: 8, skill: 5 }, passive: { skill: 3 }, risk: { safety: -9, trust: -5 }, tags: ['technique', 'peak'] },

  // ---- 其他 ----
  { key: 'blindfold', name: '眼罩', cat: 'gear', desc: '一层薄绸，戴上之后她只能靠听和感受，看不见反而更清楚。', effect: { tension: 6, arousal: 7, skill: 3 }, passive: { valence: 2, trust: 2 }, risk: { safety: -8, trust: -6 }, tags: ['power', 'technique', 'peak'] },
  { key: 'blind-tape', name: '封眼贴', cat: 'gear', desc: '两条贴纸交叉贴上，眼前彻底黑了，撕下来时不留痕。', effect: { tension: 11, arousal: 8, trust: 3 }, passive: { trust: 2 }, risk: { safety: -11, trust: -9 }, tags: ['power', 'bond', 'technique'] },
  { key: 'sensory-hood', name: '头套', cat: 'gear', desc: '整个头套住，只能听见自己的呼吸，时间感全乱了。', effect: { tension: 15, arousal: 9, exhaustion: 3 }, passive: { power: 3 }, risk: { safety: -16, trust: -14, affection: -8 }, tags: ['power', 'peak'] },
  { key: 'earplug', name: '隔音耳塞', cat: 'gear', desc: '塞住耳朵之后连自己的声音都听不清，只剩身体在反应。', effect: { tension: 12, arousal: 8 }, passive: { trust: 2 }, risk: { safety: -10, trust: -7 }, tags: ['power', 'technique', 'aftercare'] },
  { key: 'nose-hook', name: '鼻钩', cat: 'gear', desc: '一个小小的钩子，戴上之后头被迫仰起来，只能看着上方。', effect: { tension: 16, arousal: 9 }, passive: { power: 4 }, risk: { safety: -18, trust: -15, affection: -9 }, tags: ['power', 'peak'] },

  // ---- 医疗 / 灌洗 ----
  { key: 'douche', name: '冲洗器', cat: 'gear', desc: '温水冲过，凉意退下去，什么都准备好了。', effect: { lubrication: 10, safety: 9, valence: 4 }, passive: { safety: 2 }, risk: { safety: -3 }, tags: ['safety', 'warmup', 'body'] },
  { key: 'enema-kit', name: '灌肠套装', cat: 'gear', desc: '温水一点点灌进去，胀得难受，她说这个太羞了。', effect: { tension: 9, exhaustion: 5, valence: -5 }, passive: { safety: 2 }, risk: { safety: -12, valence: -8 }, tags: ['safety', 'power', 'aftercare'] },
  { key: 'thermometer', name: '电子体温计', cat: 'gear', desc: '量出来的数字会写在她的状态里，发烧的时候只能休息。', effect: { safety: 6 }, passive: { safety: 2 }, tags: ['safety', 'aftercare'] },
  { key: 'massage-gun', name: '筋膜按摩枪', cat: 'gear', desc: '高频冲击的头，隔着肌肉打进去，酸痛都被敲开。', effect: { exhaustion: -8, arousal: 5, skill: 3 }, passive: { skill: 2, valence: 2 }, tags: ['body', 'aftercare', 'technique'] },
  { key: 'massage-oil', name: '按摩油', cat: 'gear', desc: '倒在掌心是温的，推开之后皮肤发亮，每一道纹路都被照出来。', effect: { lubrication: 12, arousal: 6, skill: 5 }, passive: { skill: 3 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'warm-towel', name: '热毛巾', cat: 'gear', desc: '热毛巾敷上去的一刻，她整个人松掉，像被允许休息。', effect: { valence: 10, affection: 8, exhaustion: -6 }, passive: { valence: 3, affection: 3 }, tags: ['aftercare', 'bond', 'safety'] },
  { key: 'wet-wipe', name: '清洁湿巾', cat: 'gear', desc: '事后的清洁，凉的，但那种被照顾的感觉是暖的。', effect: { valence: 7, affection: 7, safety: 5 }, passive: { affection: 2 }, tags: ['aftercare', 'safety', 'bond'] },
  // ---- 旧存档兼容（v2.32 用过，保留 key） ----
  { key: 'delay-ring', name: '延时环', cat: 'gear', desc: '套在根部，紧一点，血流被压住，节奏自然慢下来。', effect: { tension: -9, skill: 7, exhaustion: 6 }, passive: { skill: 3 }, risk: { safety: -6, valence: -4 }, tags: ['technique', 'peak'] },
];

/* ==========================================================================
 * 三、药物 / 外用 / 辅助（med）55 件
 * ========================================================================== */
export const CATALOG_MED = [
  { key: 'warm-oil', name: '暖感精油', cat: 'med', desc: '抹上会发热的那种，皮肤敏感度被放大，热从皮肤往里钻。', effect: { arousal: 9, lubrication: 8, tension: 3 }, passive: { skill: 2 }, risk: { safety: -8, valence: -6 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'delay-wipe', name: '延时湿巾', cat: 'med', desc: '擦过之后尖锐的感觉钝下去，能撑更久，也更磨人。', effect: { tension: -8, skill: 6, valence: 2 }, passive: { skill: 3 }, risk: { valence: -6, safety: -5 }, tags: ['technique', 'peak'] },
  { key: 'mint-candy', name: '薄荷糖', cat: 'med', desc: '含着会凉，口气清爽，接吻时有点不一样的味道。', effect: { valence: 4, arousal: 4, skill: 1 }, passive: { valence: 1 }, tags: ['warmup', 'bond'] },
  { key: 'arousal-gel', name: '快感增强液', cat: 'med', desc: '抹上几分钟之后那里会自己发烫，是她按都按不住的那种热。', effect: { arousal: 15, lubrication: 9, tension: 5 }, passive: { skill: 3 }, risk: { safety: -9, valence: -6 }, tags: ['warmup', 'body', 'peak'] },
  { key: 'ice-lube', name: '冰感润滑', cat: 'med', desc: '挤出来是凉的，涂开之后凉意往下走，她抖了一下又贴回来。', effect: { lubrication: 16, arousal: 7, tension: -4 }, passive: { skill: 2 }, risk: { valence: -4 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'delay-spray', name: '延时喷剂', cat: 'med', desc: '喷两下等几分钟，敏感度降一截，节奏慢下来反而更磨。', effect: { tension: -11, skill: 7, exhaustion: 5 }, passive: { skill: 3 }, risk: { safety: -8, valence: -5 }, tags: ['technique', 'peak'] },
  { key: 'water-lube', name: '水基润滑', cat: 'med', desc: '最普通的一瓶，哪里都能用，不会弄坏任何东西。', effect: { lubrication: 18, safety: 8, tension: -5 }, passive: { safety: 3 }, tags: ['safety', 'warmup', 'body'] },
  { key: 'intimate-cream', name: '私处护理霜', cat: 'med', desc: '抹开很润，用完一整天都舒服，走路都在偷偷笑。', effect: { lubrication: 9, safety: 10, valence: 4 }, passive: { safety: 3, affection: 2 }, tags: ['safety', 'aftercare', 'body'] },
  { key: 'massage-candle', name: '按摩蜡烛', cat: 'med', desc: '点着之后融成温油，滴在皮肤上不烫，只留一片热。', effect: { lubrication: 11, arousal: 8, valence: 6 }, passive: { valence: 3, skill: 2 }, risk: { safety: -6 }, tags: ['warmup', 'bond', 'body'] },
  { key: 'herbal-oil', name: '草本精油', cat: 'med', desc: '味道很重，抹上去热一阵凉一阵，她自己都分不清。', effect: { arousal: 9, lubrication: 7, skill: 3 }, passive: { skill: 2 }, risk: { safety: -7, valence: -4 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'cooling-gel', name: '清凉凝胶', cat: 'med', desc: '涂上去像薄荷，凉得她忍不住缩肩，但很快就习惯。', effect: { lubrication: 12, arousal: 6, valence: 4 }, passive: { valence: 2 }, tags: ['warmup', 'body'] },
  { key: 'tingling-lube', name: '刺痛感润滑', cat: 'med', desc: '带一点刺痛的那种，麻和痒混在一起，她说有点上瘾。', effect: { arousal: 12, lubrication: 11, tension: 4 }, passive: { skill: 2 }, risk: { safety: -8, valence: -5 }, tags: ['warmup', 'body', 'peak'] },
  { key: 'essential-oil-lavender', name: '薰衣草精油', cat: 'med', desc: '味道安神，抹在手腕和颈侧，她会慢慢放松下来。', effect: { valence: 11, tension: -8, affection: 5 }, passive: { valence: 3, affection: 2 }, tags: ['aftercare', 'bond', 'safety'] },
  { key: 'essential-oil-rose', name: '玫瑰精油', cat: 'med', desc: '玫瑰的味道很浓，一滴就够，她说闻着像被人宠着。', effect: { valence: 10, affection: 7, arousal: 4 }, passive: { valence: 3, affection: 3 }, tags: ['bond', 'aftercare', 'warmup'] },
  { key: 'essential-oil-ylang', name: '依兰精油', cat: 'med', desc: '据说催情，味道甜得腻，她自己也不太敢多闻。', effect: { arousal: 9, valence: 6, lubrication: 4 }, passive: { valence: 2 }, tags: ['warmup', 'body'] },
  { key: 'pheromone-perfume', name: '费洛蒙香水', cat: 'med', desc: '喷上之后靠近的人会不自觉多闻两下，原理她也不懂。', effect: { arousal: 8, valence: 7, affection: 4 }, passive: { valence: 3 }, tags: ['warmup', 'bond'] },
  { key: 'sensitivity-cream', name: '敏感度提升霜', cat: 'med', desc: '用一点点就够，用多了会过头，她说这个得小心。', effect: { arousal: 13, lubrication: 6, tension: 4 }, passive: { skill: 2 }, risk: { safety: -10, exhaustion: 3 }, tags: ['body', 'peak', 'technique'] },
  { key: 'numbing-cream', name: '麻木霜', cat: 'med', desc: '涂后几分钟就没感觉了，虽然不疼，但也少了点什么。', effect: { tension: -12, safety: 6, valence: -6 }, passive: { safety: 2 }, risk: { valence: -8, safety: -6 }, tags: ['safety', 'technique', 'aftercare'] },
  { key: 'lube-applicator', name: '润滑注入器', cat: 'med', desc: '把润滑送进去而不是只涂在表面，她说这个比什么都管用。', effect: { lubrication: 20, skill: 6, tension: -6 }, passive: { skill: 3 }, tags: ['body', 'technique', 'safety'] },
  { key: 'ph-balance-gel', name: '私处酸碱平衡凝胶', cat: 'med', desc: '维持环境的，用完之后不舒服的次数少了很多。', effect: { safety: 12, valence: 5 }, passive: { safety: 3 }, tags: ['safety', 'aftercare'] },
  { key: 'probiotic-suppository', name: '益生菌栓', cat: 'med', desc: '定期用，把菌群养回来，她说这个比什么都实在。', effect: { safety: 13, valence: 4 }, passive: { safety: 3 }, tags: ['safety', 'aftercare'] },
  { key: 'lubricant-suppository', name: '润滑栓剂', cat: 'med', desc: '放进去之后自己化开，一整天都是润的。', effect: { lubrication: 17, valence: 5 }, passive: { safety: 2 }, tags: ['body', 'safety', 'aftercare'] },
  { key: 'relaxant-suppository', name: '放松栓剂', cat: 'med', desc: '让肌肉松下来的，第一次用的时候她紧张得一直问这是什么。', effect: { tension: -9, lubrication: 8, valence: 3 }, passive: { safety: 2 }, risk: { safety: -6 }, tags: ['warmup', 'body', 'safety'] },
  { key: 'clitoral-stimulant', name: '阴蒂刺激液', cat: 'med', desc: '只涂一点点，几秒之后她自己就忍不住去碰。', effect: { arousal: 16, lubrication: 7, tension: 6 }, passive: { skill: 3 }, risk: { safety: -10, exhaustion: 3 }, tags: ['warmup', 'peak', 'body'] },
  { key: 'massage-balm', name: '按摩香膏', cat: 'med', desc: '固体的，体温一化就成油，抹开的时候会有点热。', effect: { lubrication: 10, arousal: 6, skill: 4 }, passive: { skill: 3 }, tags: ['warmup', 'body'] },
  { key: 'body-powder', name: '爽身粉', cat: 'med', desc: '滑石粉，让皮肤滑得不像话，也让乳胶更好穿。', effect: { skill: 5, valence: 3, lubrication: 3 }, passive: { skill: 2 }, tags: ['warmup', 'body', 'safety'] },
  { key: 'hygiene-spray', name: '私处清洁喷雾', cat: 'med', desc: '事后喷一喷，清清凉凉，是那种被照顾到的感觉。', effect: { valence: 7, safety: 7, affection: 4 }, passive: { safety: 2 }, tags: ['aftercare', 'safety'] },
  { key: 'wet-tissue-warm', name: '温热湿巾', cat: 'med', desc: '会自己发热的湿巾，擦过去的时候像一只手。', effect: { valence: 8, affection: 6, exhaustion: -4 }, passive: { valence: 2 }, tags: ['aftercare', 'bond'] },
  { key: 'cooling-patch', name: '退热贴', cat: 'med', desc: '贴在额头上，凉得她一激灵，但确实舒服。', effect: { valence: 5, exhaustion: -8 }, passive: { valence: 2 }, tags: ['aftercare', 'safety'] },
  { key: 'painkiller', name: '止痛药', cat: 'med', desc: '经期那种钝痛，吃一片能压下去，她不再蜷着了。', effect: { valence: 7, exhaustion: -10 }, passive: { valence: 2 }, tags: ['aftercare', 'safety'] },
  { key: 'sleep-aid', name: '助眠软糖', cat: 'med', desc: '吃一颗，她会在你怀里慢慢睡过去，呼吸变得很轻。', effect: { valence: 9, exhaustion: 4, affection: 6 }, passive: { valence: 3 }, risk: { exhaustion: 3 }, tags: ['aftercare', 'bond'] },
  { key: 'energy-drink', name: '能量饮料', cat: 'med', desc: '喝下去半小时就上来了，她说这个晚上别想睡。', effect: { exhaustion: -14, arousal: 6, valence: 3 }, passive: { valence: 2 }, risk: { exhaustion: 4 }, tags: ['body', 'warmup'] },
  { key: 'chocolate', name: '巧克力', cat: 'med', desc: '含在嘴里化开，她说这个比什么都管用，心情会变好。', effect: { valence: 9, affection: 6 }, passive: { valence: 3, affection: 2 }, tags: ['bond', 'aftercare', 'warmup'] },
  { key: 'honey', name: '蜂蜜', cat: 'med', desc: '一小勺，甜得黏手，她舔手指的样子让人没法移开眼。', effect: { valence: 7, arousal: 5, affection: 4 }, passive: { valence: 2 }, tags: ['warmup', 'bond'] },
  { key: 'whipped-cream', name: '奶油', cat: 'med', desc: '挤在身上再吃掉，黏得她一直笑，也一直躲。', effect: { valence: 8, arousal: 6, affection: 5 }, passive: { valence: 2 }, tags: ['warmup', 'bond', 'body'] },
  { key: 'alcohol-wipe', name: '酒精棉片', cat: 'med', desc: '用道具前擦一遍，凉得刺，但她说这样才安心。', effect: { safety: 9, valence: 2 }, passive: { safety: 2 }, tags: ['safety', 'aftercare'] },
  { key: 'toy-cleaner', name: '玩具清洁喷雾', cat: 'med', desc: '喷完擦干净，收进袋子里，她说做事要有始有终。', effect: { safety: 10, valence: 3 }, passive: { safety: 2 }, tags: ['safety', 'aftercare'] },
  { key: 'antibacterial-gel', name: '抗菌凝胶', cat: 'med', desc: '手边的常备，用之前之后都要，规矩但重要。', effect: { safety: 8, valence: 2 }, passive: { safety: 2 }, tags: ['safety', 'aftercare'] },
  { key: 'bath-salt', name: '浴盐', cat: 'med', desc: '丢进去慢慢化开，水变浑，她说泡完像卸了一层壳。', effect: { valence: 10, exhaustion: -10, affection: 4 }, passive: { valence: 3 }, tags: ['aftercare', 'bond'] },
  { key: 'bubble-bath', name: '泡泡浴液', cat: 'med', desc: '满浴缸的泡沫，她坐进去只露出肩膀和脸，特别乖。', effect: { valence: 11, affection: 7, exhaustion: -8 }, passive: { valence: 3, affection: 2 }, tags: ['aftercare', 'bond'] },
  { key: 'body-lotion', name: '身体乳', cat: 'med', desc: '抹完整个人的皮肤都软了，她说摸摸看，就像换了一层皮。', effect: { valence: 7, lubrication: 6, affection: 5 }, passive: { valence: 2, affection: 2 }, tags: ['aftercare', 'body', 'bond'] },
  { key: 'hair-oil', name: '护发油', cat: 'med', desc: '抹在发尾，散开的时候整头都是味道，也顺得能滑过去。', effect: { valence: 6, affection: 4 }, passive: { valence: 2 }, tags: ['aftercare', 'bond'] },
  { key: 'lip-balm', name: '润唇膏', cat: 'med', desc: '嘴唇干了就涂一点，接吻时会有一点果香。', effect: { valence: 5, affection: 4 }, passive: { valence: 2 }, tags: ['bond', 'aftercare'] },
  { key: 'collagen-drink', name: '胶原蛋白饮', cat: 'med', desc: '每晚一瓶，她说喝了皮肤会好，也不知道是不是心理作用。', effect: { valence: 6, affection: 3 }, passive: { valence: 2 }, tags: ['aftercare', 'bond'] },
  { key: 'iron-supplement', name: '补铁剂', cat: 'med', desc: '经期之后的那几天，补一补，脸色会回来一点。', effect: { valence: 5, exhaustion: -6 }, passive: { valence: 2 }, tags: ['aftercare', 'safety'] },
  { key: 'cramp-relief-patch', name: '暖宫贴', cat: 'med', desc: '贴在肚子上，热一阵一阵，绞痛真的会轻一点。', effect: { valence: 8, exhaustion: -8 }, passive: { valence: 2 }, tags: ['aftercare', 'safety'] },
  { key: 'hydration-drink', name: '电解质水', cat: 'med', desc: '出一身汗之后补的那一瓶，她说这个才叫续命。', effect: { exhaustion: -12, valence: 4 }, passive: { valence: 1 }, tags: ['aftercare', 'body'] },
  { key: 'massage-lotion', name: '按摩乳液', cat: 'med', desc: '比油好洗，推的时候不拉扯皮肤，适合很久的那种按摩。', effect: { lubrication: 8, skill: 6, valence: 4 }, passive: { skill: 3 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'talc-free-powder', name: '无滑石粉爽身粉', cat: 'med', desc: '更安心的一版，用起来没有负担，她说细节很重要。', effect: { skill: 4, safety: 5, valence: 3 }, passive: { safety: 2 }, tags: ['safety', 'body'] },
  { key: 'aroma-diffuser', name: '香薰仪', cat: 'med', desc: '把味道铺满整个房间，她一进来就知道今晚不一样。', effect: { valence: 9, affection: 5, tension: -4 }, passive: { valence: 3 }, tags: ['bond', 'aftercare', 'warmup'] },
  { key: 'rose-water', name: '玫瑰水', cat: 'med', desc: '喷在脸上凉凉的，她说这个比香水温和，也更像她。', effect: { valence: 7, affection: 4 }, passive: { valence: 2 }, tags: ['aftercare', 'bond'] },
];

/* ==========================================================================
 * 四、特殊 / 氛围 / 情境（special）50 件
 * ========================================================================== */
export const CATALOG_SPECIAL = [
  { key: 'perfume', name: '香水', cat: 'special', desc: '喷在脖子和手腕，靠近的时候先闻到味道，她才开口。', effect: { valence: 8, arousal: 5, affection: 3 }, passive: { valence: 3, affection: 2 }, tags: ['warmup', 'bond', 'aftercare'] },
  { key: 'red-wine', name: '红酒', cat: 'special', desc: '半杯下去，她的话变多，反应慢半拍，胆子大了不少。', effect: { valence: 9, tension: -5, affection: 3 }, passive: { valence: 2 }, risk: { safety: -6, exhaustion: 4 }, tags: ['warmup', 'bond'] },
  { key: 'champagne', name: '香槟', cat: 'special', desc: '气泡在杯子里一直往上冒，她喝两口就开始笑。', effect: { valence: 10, arousal: 4, affection: 4 }, passive: { valence: 2 }, risk: { safety: -5, exhaustion: 3 }, tags: ['warmup', 'bond'] },
  { key: 'cocktail', name: '鸡尾酒', cat: 'special', desc: '甜的，喝不出酒味，但后劲上来的时候已经晚了。', effect: { valence: 9, arousal: 6, tension: -4 }, passive: { valence: 2 }, risk: { safety: -7, exhaustion: 4 }, tags: ['warmup', 'bond'] },
  { key: 'rose-petals', name: '玫瑰花瓣', cat: 'special', desc: '撒了一床，红得很吵，她躺在上面不肯起来。', effect: { valence: 11, affection: 6, arousal: 4 }, passive: { valence: 3, affection: 2 }, tags: ['bond', 'aftercare', 'warmup'] },
  { key: 'candle-light', name: '香薰蜡烛', cat: 'special', desc: '只点几根，光很暗，脸在光里也是模糊的。', effect: { valence: 9, affection: 5, tension: -3 }, passive: { valence: 3 }, tags: ['bond', 'aftercare', 'warmup'] },
  { key: 'fairy-lights', name: '串灯', cat: 'special', desc: '绕在床头上，一开灯整个房间都是暖黄的小点。', effect: { valence: 10, affection: 6 }, passive: { valence: 3 }, tags: ['bond', 'aftercare'] },
  { key: 'feather', name: '羽毛', cat: 'special', desc: '轻轻扫过，比手指还轻，痒得她整个人缩起来又笑。', effect: { arousal: 8, valence: 6, tension: 3 }, passive: { skill: 2 }, tags: ['warmup', 'bond', 'technique'] },
  { key: 'silk-ribbon', name: '丝带', cat: 'special', desc: '长长一条，绕过手腕松松打个结，一拉就开，但没人拉。', effect: { tension: 10, arousal: 6, trust: 3 }, passive: { trust: 2, valence: 2 }, risk: { safety: -7, trust: -5 }, tags: ['power', 'bond'] },
  { key: 'satin-sheet', name: '缎面床单', cat: 'special', desc: '换了缎面的床单，一动就滑，她说像睡在别人的皮肤上。', effect: { valence: 8, arousal: 4, skill: 3 }, passive: { valence: 3 }, tags: ['bond', 'aftercare', 'warmup'] },
  { key: 'soft-blanket', name: '绒毯', cat: 'special', desc: '很厚的一条，事后裹住她，只剩一张脸露在外面。', effect: { valence: 10, affection: 8, exhaustion: -6 }, passive: { valence: 3, affection: 3 }, tags: ['aftercare', 'bond'] },
  { key: 'ice-cube', name: '冰块', cat: 'special', desc: '含在嘴里是凉的，贴到皮肤上更凉，化到最后只剩水。', effect: { arousal: 7, tension: 4, valence: 4 }, passive: { valence: 2 }, risk: { safety: -5 }, tags: ['warmup', 'body', 'technique'] },
  { key: 'hot-water-bag', name: '热水袋', cat: 'special', desc: '灌好热水塞给她，她抱着就不撒手，说比什么都强。', effect: { valence: 9, affection: 7, exhaustion: -7 }, passive: { valence: 3, affection: 2 }, tags: ['aftercare', 'bond'] },
  { key: 'lipstick', name: '口红', cat: 'special', desc: '涂好之后她凑过来在你领口印了一下，说别蹭掉。', effect: { valence: 9, arousal: 6, affection: 5 }, passive: { affection: 3 }, risk: { affection: -3 }, tags: ['bond', 'warmup', 'aftercare'] },
  { key: 'lip-gloss', name: '唇釉', cat: 'special', desc: '亮晶晶的一层，接吻之后会蹭得到处都是，她也不擦。', effect: { valence: 7, arousal: 5, affection: 4 }, passive: { valence: 2 }, tags: ['warmup', 'bond'] },
  { key: 'nail-polish', name: '指甲油', cat: 'special', desc: '深红色，涂完手抬起来看很久，说这个颜色像你喜欢的。', effect: { valence: 7, affection: 5 }, passive: { valence: 2 }, tags: ['bond', 'aftercare'] },
  { key: 'jewelry', name: '小饰品', cat: 'special', desc: '一条细链或者一对耳钉，戴上去的时候她整个人亮了一下。', effect: { valence: 10, affection: 7 }, passive: { valence: 3, affection: 2 }, tags: ['bond', 'aftercare'] },
  { key: 'ring', name: '戒指', cat: 'special', desc: '戴上之后她一直不自觉地摸，好像在确认什么。', effect: { valence: 11, affection: 9, trust: 5 }, passive: { valence: 3, affection: 3 }, tags: ['bond', 'aftercare'] },
  { key: 'body-sticker', name: '身体贴纸', cat: 'special', desc: '一小片贴在皮肤上，撕下来有点疼，红印会留一会儿。', effect: { arousal: 6, valence: 6, tension: 3 }, passive: { valence: 2 }, risk: { safety: -5 }, tags: ['warmup', 'bond'] },
  { key: 'temporary-tattoo', name: '临时纹身', cat: 'special', desc: '贴上去几天都洗不掉，她说这样就像身上有了你的记号。', effect: { valence: 8, affection: 7, arousal: 4 }, passive: { valence: 3, affection: 2 }, tags: ['bond', 'warmup'] },
  { key: 'hairband', name: '发箍', cat: 'special', desc: '把碎发全压住，整张脸露出来，和平时不太一样。', effect: { valence: 7, arousal: 4, affection: 3 }, passive: { valence: 2, affection: 2 }, tags: ['warmup', 'bond'] },
  { key: 'hairpin', name: '发簪', cat: 'special', desc: '把头发盘上去插一根簪子，她低头的时候后颈全露出来。', effect: { valence: 7, arousal: 5 }, passive: { valence: 2 }, tags: ['warmup', 'bond'] },
  { key: 'mirror', name: '立镜', cat: 'special', desc: '镜子摆在床边，她可以看见自己，也可以看见你在看她。', effect: { arousal: 11, tension: 6, valence: 4 }, passive: { skill: 2 }, risk: { valence: -5 }, tags: ['peak', 'power', 'body'] },
  { key: 'camera', name: '相机', cat: 'special', desc: '按下快门的那一下，她的表情变了，但又没拒绝。', effect: { arousal: 10, tension: 8, valence: 3 }, passive: { skill: 2 }, risk: { safety: -12, trust: -10 }, tags: ['power', 'peak'] },
  { key: 'light-dimmer', name: '调光器', cat: 'special', desc: '把灯调到最暗，她反而更放松，也更敢出声。', effect: { valence: 8, arousal: 5, tension: -4 }, passive: { valence: 3 }, tags: ['bond', 'warmup', 'aftercare'] },
  { key: 'music-playlist', name: '专属歌单', cat: 'special', desc: '一放这首她就知道要开始了，后来听到这歌她就脸红。', effect: { valence: 9, affection: 6, arousal: 4 }, passive: { valence: 3, affection: 2 }, tags: ['bond', 'warmup'] },
  { key: 'sound-machine', name: '白噪音机', cat: 'special', desc: '把外面的声音全盖住，只剩房间里两个人的呼吸。', effect: { valence: 6, tension: -6, affection: 4 }, passive: { valence: 2 }, tags: ['bond', 'aftercare'] },
  { key: 'mask-aroma', name: '香薰眼罩', cat: 'special', desc: '带薰衣草味的眼罩，戴上就不想动了，说话也变慢。', effect: { valence: 9, tension: -7, affection: 4 }, passive: { valence: 3 }, tags: ['aftercare', 'bond'] },
  { key: 'bath-tray', name: '浴缸托盘', cat: 'special', desc: '架在浴缸上放一杯水和一个杯子，泡着的时候伸手就够到。', effect: { valence: 9, affection: 6, exhaustion: -6 }, passive: { valence: 3 }, tags: ['aftercare', 'bond'] },
  { key: 'bath-bomb', name: '浴球', cat: 'special', desc: '丢进去自己冒泡化开，水面变成另一种颜色，她盯着看很久。', effect: { valence: 10, affection: 5, exhaustion: -7 }, passive: { valence: 3 }, tags: ['aftercare', 'bond'] },
  { key: 'fluffy-robe', name: '浴袍', cat: 'special', desc: '宽大的浴袍，她穿上之后袖子长一截，手都藏进去了。', effect: { valence: 9, affection: 7, exhaustion: -5 }, passive: { valence: 3, affection: 2 }, tags: ['aftercare', 'bond'] },
  { key: 'slippers', name: '毛绒拖鞋', cat: 'special', desc: '一对软的拖鞋，她说家里有这个才算完整。', effect: { valence: 8, affection: 5 }, passive: { valence: 2 }, tags: ['aftercare', 'bond'] },
  { key: 'pillow', name: '长抱枕', cat: 'special', desc: '很长的抱枕，她抱着睡，说像抱着什么东西才睡得着。', effect: { valence: 8, affection: 7, exhaustion: -5 }, passive: { valence: 3, affection: 2 }, tags: ['aftercare', 'bond'] },
  { key: 'handcuff-toy', name: '玩具手铐', cat: 'special', desc: '金属质感但是玩具锁，钥匙只在你手上，她一直看着你的口袋。', effect: { tension: 11, arousal: 8 }, passive: { power: 2 }, risk: { safety: -9, trust: -6 }, tags: ['power', 'peak'] },
  { key: 'cat-toy', name: '逗猫棒（玩闹）', cat: 'special', desc: '原本是逗猫的，她拿来跟你抢，抢不过就一直笑。', effect: { valence: 8, affection: 6 }, passive: { valence: 2 }, tags: ['bond', 'warmup'] },
  { key: 'photo-strip', name: '拍立得照片', cat: 'special', desc: '拍完甩一甩，等它显影，她把照片夹在镜子边上。', effect: { valence: 9, affection: 7 }, passive: { valence: 3, affection: 2 }, tags: ['bond', 'aftercare'] },
  { key: 'love-letter', name: '手写信', cat: 'special', desc: '写满一页，字有点乱，她看完折好放进抽屉里。', effect: { valence: 12, affection: 10, trust: 5 }, passive: { valence: 3, affection: 3 }, tags: ['bond', 'aftercare'] },
  { key: 'voice-note', name: '语音留言', cat: 'special', desc: '录一段话给她，她洗澡的时候放出来听，说有点害羞。', effect: { valence: 10, affection: 8 }, passive: { valence: 3, affection: 2 }, tags: ['bond', 'aftercare'] },
  { key: 'surprise-gift', name: '小惊喜', cat: 'special', desc: '突然带回来的东西，不算贵，但她眼睛一下子就亮了。', effect: { valence: 11, affection: 8 }, passive: { valence: 3, affection: 2 }, tags: ['bond', 'aftercare'] },
  { key: 'date-night', name: '约会夜', cat: 'special', desc: '换了衣服出门吃一顿，回来路上她手一直没松开。', effect: { valence: 13, affection: 9, arousal: 5 }, passive: { valence: 3, affection: 3 }, tags: ['bond', 'warmup', 'aftercare'] },
  { key: 'picnic', name: '野餐', cat: 'special', desc: '铺一块布在草地上，风一吹就掀起来，她按着布一直笑。', effect: { valence: 12, affection: 8, exhaustion: -4 }, passive: { valence: 3 }, tags: ['bond', 'aftercare'] },
  { key: 'beach-walk', name: '海边散步', cat: 'special', desc: '赤脚走在沙上，浪打过来她就往回缩，笑起来很傻。', effect: { valence: 12, affection: 7, exhaustion: -5 }, passive: { valence: 3 }, tags: ['bond', 'aftercare'] },
  { key: 'rainy-day', name: '雨天窗边', cat: 'special', desc: '雨声很密，她靠着窗看，说这种天最适合什么都不做。', effect: { valence: 10, affection: 7, exhaustion: -4 }, passive: { valence: 3 }, tags: ['bond', 'aftercare'] },
  { key: 'morning-sunlight', name: '早晨的光', cat: 'special', desc: '阳光斜进来照在床上，她还没睡醒，头发乱得厉害。', effect: { valence: 11, affection: 8, exhaustion: -6 }, passive: { valence: 3 }, tags: ['aftercare', 'bond'] },
  { key: 'warm-shower', name: '一起洗澡', cat: 'special', desc: '热水冲下来，她背贴着你，什么都不说也很满足。', effect: { valence: 10, affection: 8, exhaustion: -8 }, passive: { valence: 3, affection: 2 }, tags: ['aftercare', 'bond'] },
  { key: 'hair-dry', name: '帮她吹头发', cat: 'special', desc: '热风把头发吹散，她闭着眼任你拨弄，很乖。', effect: { valence: 10, affection: 9, exhaustion: -5 }, passive: { valence: 3, affection: 3 }, tags: ['aftercare', 'bond'] },
  { key: 'massage-back', name: '按背', cat: 'special', desc: '按到肩胛那一条，她闷哼一声，说就是那里。', effect: { valence: 9, affection: 7, exhaustion: -9 }, passive: { valence: 3, affection: 2 }, tags: ['aftercare', 'bond'] },
  { key: 'breakfast-bed', name: '送到床边的早餐', cat: 'special', desc: '端进来的时候她还躺着，撑起身的时候被单滑下来一截。', effect: { valence: 11, affection: 9, exhaustion: -6 }, passive: { valence: 3, affection: 3 }, tags: ['aftercare', 'bond'] },
  { key: 'goodnight-kiss', name: '晚安吻', cat: 'special', desc: '关灯前那一下，很轻，但她会记得很久。', effect: { valence: 10, affection: 9, arousal: 3 }, passive: { valence: 3, affection: 3 }, tags: ['bond', 'aftercare'] },
  { key: 'blanket-cuddle', name: '裹着被子靠近', cat: 'special', desc: '一条被子两个人，她往里挪了挪，把背贴上来。', effect: { valence: 9, affection: 8, tension: -5 }, passive: { valence: 3, affection: 3 }, tags: ['aftercare', 'bond'] },
];
