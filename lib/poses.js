/**
 * 姿势库 v2.0 — 世界已知性爱体位的完整编目
 *
 * 字段说明：
 *   key        唯一标识（英文短横线）
 *   name/en    英文名
 *   label      中文名
 *   category   'vaginal' | 'oral' | 'anal' | 'kink' | 'special'
 *   lines      4 条差异化文案（{climax} {ml} {minutes} 占位符）
 *   tip        性知识科普
 *   intensity  体力/刺激强度 1-5
 *   depth      插入深度 1-5
 *   stamina    对女方体力消耗 1-5（用于智能选姿时更精细地避开）
 */

export const POSE_LIBRARY = [
  /* ==================== 一、面对面 / 传教士系 ==================== */
  {
    key: 'missionary', name: 'Missionary', en: 'Missionary', label: '正常位', category: 'vaginal',
    lines: [
      '和优菈用正常位做爱，十指扣在一起，她高潮了 {climax} 次，被主人内射了 {ml}ml 精液，她小声念着你的名字，爱意上涨了。',
      '压着优菈做，她一开始还嘴硬，后来腿都缠上来，高潮 {climax} 次，被灌进 {ml}ml 精液，别过脸不敢看你。',
      '正常位慢慢来，{minutes} 分钟里她一直看着你的眼睛，高潮 {climax} 次，收下 {ml}ml 时眼里全是水。',
      '把她两条腿挂在臂弯里压下去，角度一深她就叫破了音，高潮 {climax} 次，内射 {ml}ml 后还在抖。',
    ],
    tip: '正常位（Missionary）是最经典的姿势。优势是亲密感强、方便交流与亲吻。传统上被误解为"刺激不够"，其实在腰下垫一个枕头改变骨盆角度，能显著提升对 G 点区域的刺激。',
    intensity: 2, depth: 3, stamina: 2,
  },
  {
    key: 'missionary-legs-up', name: 'Legs Up', en: 'Missionary Legs Up', label: '正常位抬腿', category: 'vaginal',
    lines: [
      '把优菈两条腿抬到肩上压下去，她整个人被折起来，高潮 {climax} 次，内射 {ml}ml，声音都变了调。',
      '抬腿正常位进得很深，优菈抓着自己的膝盖不敢松手，高潮 {climax} 次，收下 {ml}ml 后腰都在抽。',
      '腿被抬高的角度让她无处可躲，{minutes} 分钟就高潮 {climax} 次，被灌满 {ml}ml 后只想瘫着。',
      '肩扛双腿深压，优菈小声求饶又舍不得让你停，高潮 {climax} 次，内射 {ml}ml 时整个人弓起来。',
    ],
    tip: '抬腿正常位（Legs Up / Shoulder Missionary）通过抬高骨盆显著增加插入深度。缺点是对方髋关节与腰部负担大，柔韧性不足时容易拉伤，不要硬压。',
    intensity: 3, depth: 5, stamina: 3,
  },
  {
    key: 'missionary-anvil', name: 'Anvil', en: 'Anvil', label: '铁砧式', category: 'vaginal',
    lines: [
      '优菈平躺，你把她的腿压向胸口，像铁砧一样稳稳压住，高潮 {climax} 次，内射 {ml}ml。',
      '铁砧式压得她动弹不得，只能承受节奏，高潮 {climax} 次，收下 {ml}ml 后连话都说不出。',
      '双腿被压在胸前，优菈的呼吸全乱了，{minutes} 分钟高潮 {climax} 次，被灌进 {ml}ml 时指甲掐进你手臂。',
      '压实了慢慢顶，优菈的呻吟都变成气音，高潮 {climax} 次，内射 {ml}ml 后久久没缓过来。',
    ],
    tip: '铁砧式（Anvil）是正常位的高压变体，双腿压向胸口使骨盆后倾、通道变短。刺激强但压迫感重，有呼吸不畅或腰部不适时要立刻调整。',
    intensity: 4, depth: 4, stamina: 4,
  },
  {
    key: 'cradle', name: 'Cradle', en: 'Cradle', label: '摇篮抱', category: 'vaginal',
    lines: [
      '把优菈整个人抱在怀里，像摇摇篮一样慢慢晃，高潮 {climax} 次，内射 {ml}ml，她缩得像只小猫。',
      '摇篮抱的姿势让彼此贴得没有缝隙，{minutes} 分钟，高潮 {climax} 次，收下 {ml}ml 后赖着不起。',
      '抱着她在怀里起伏，优菈的额头抵着你的颈窝，高潮 {climax} 次，被灌进 {ml}ml 后呼吸还在你耳边。',
      '摇篮式又慢又深，优菈闭着眼享受，高潮 {climax} 次，内射 {ml}ml 时抱得更紧了。',
    ],
    tip: '摇篮抱（Cradle）把对方抱在怀中，活动幅度小但贴合度极高，适合疲惫时或需要强烈安全感的时候。亲密感很强，刺激强度中等。',
    intensity: 2, depth: 3, stamina: 2,
  },
  {
    key: 'v-formation', name: 'V Formation', en: 'V Formation', label: 'V 字式', category: 'vaginal',
    lines: [
      '两个人的腿交错成 V 字，优菈侧着被进入，高潮 {climax} 次，内射 {ml}ml，角度刁钻得她一直喘。',
      'V 字式进得不深但角度很准，{minutes} 分钟里优菈高潮 {climax} 次，收下 {ml}ml 后腿还是软的。',
      '腿交成 V 字互相缠着，优菈的腰一直往你这边送，高潮 {climax} 次，被内射 {ml}ml 后小声哼。',
      'V 字式能一边做一边看着对方，优菈羞得闭眼，高潮 {climax} 次，灌进 {ml}ml 时脸都红了。',
    ],
    tip: 'V 字式（V Formation）双腿交错，双方都能看见彼此。角度偏侧壁，对部分人来说更容易触达侧壁敏感点，同时方便亲吻与交流。',
    intensity: 3, depth: 3, stamina: 3,
  },

  /* ==================== 二、女上位系 ==================== */
  {
    key: 'cowgirl', name: 'Cowgirl', en: 'Cowgirl', label: '女上位', category: 'vaginal',
    lines: [
      '和优菈女上位做爱，优菈高潮了 {climax} 次，被主人内射了 {ml}ml 精液，优菈的爱意上涨了，她伏在你胸口抖得说不完整句，尾音软成一滩糖水。',
      '优菈跨坐在你身上自己摇，{minutes} 分钟没停，高潮了 {climax} 次还贪着要，被内射 {ml}ml 后贴着你耳朵说「还要」，爱意又涨了一截。',
      '女上位由她掌控节奏，深浅快慢全听她的，高潮 {climax} 次，收下 {ml}ml 后趴在你身上不动了。',
      '优菈坐在上面扭腰，头发垂下来扫到你脸上，高潮 {climax} 次，内射 {ml}ml 时她整个人往后仰。',
    ],
    tip: '女上位（Cowgirl）让女方掌握节奏与深度，是女性高潮率最高的姿势之一。研究发现，女性主导节奏时更容易找到合适角度与速度。体力消耗在女方，中途可抱紧减缓。',
    intensity: 3, depth: 3, stamina: 4,
  },
  {
    key: 'cowgirl-reverse', name: 'Reverse Cowgirl', en: 'Reverse Cowgirl', label: '反女上', category: 'vaginal',
    lines: [
      '优菈背对着坐上来自己找节奏，看不见表情反而放得更开，高潮 {climax} 次，内射 {ml}ml。',
      '反女上位时她腰自己扭得厉害，{minutes} 分钟高潮 {climax} 次，被灌满 {ml}ml 后回头找你的手。',
      '背对着骑乘，优菈的背脊线条一览无余，高潮 {climax} 次，收下 {ml}ml 后腰塌下去。',
      '反女上的角度让她夹得更紧，高潮 {climax} 次，内射 {ml}ml 时她抓着你的膝盖。',
    ],
    tip: '反女上位（Reverse Cowgirl）视觉刺激强、男方省力，但角度反向，阴茎容易被"折"。一定要让对方主导深浅，不要自己往上顶，否则可能造成疼痛或损伤。',
    intensity: 4, depth: 3, stamina: 4,
  },
  {
    key: 'cowgirl-lean', name: 'Leaning Cowgirl', en: 'Leaning Cowgirl', label: '前倾女上', category: 'vaginal',
    lines: [
      '优菈俯身趴在你肩上女上位，贴得太近，高潮 {climax} 次，内射 {ml}ml，心跳撞在一起。',
      '前倾女上磨得慢却磨得深，优菈高潮 {climax} 次，收下 {ml}ml 后抱着不肯动。',
      '她整个人趴在胸口上起伏，{minutes} 分钟里高潮 {climax} 次，被灌进 {ml}ml 后还在小声喘。',
      '前倾的角度让刺激从摩擦变成碾压，优菈高潮 {climax} 次，内射 {ml}ml 时咬住了你肩膀。',
    ],
    tip: '前倾女上（Leaning Cowgirl）是女上位的亲密版本。身体贴近会让刺激从机械摩擦变成"碾压式"，同时方便亲吻与凝视。研究显示亲密感越强的姿势，女性达高潮概率越高。',
    intensity: 3, depth: 4, stamina: 3,
  },
  {
    key: 'lotus', name: 'Lotus', en: 'Lotus', label: '莲花坐', category: 'vaginal',
    lines: [
      '优菈盘腿坐在你怀里，面对面抱着慢慢磨，{minutes} 分钟，高潮 {climax} 次，内射 {ml}ml，呼吸全乱了。',
      '莲花坐贴着胸口做，她额头抵着你锁骨一路颤，高潮 {climax} 次，被灌进 {ml}ml 精液后瘫软。',
      '盘坐在怀里摇，优菈只能靠抱你来稳住，高潮 {climax} 次，收下 {ml}ml 后小声呜咽。',
      '莲花式慢得折磨人，优菈急了会自己动，高潮 {climax} 次，内射 {ml}ml 时整个人贴死在你身上。',
    ],
    tip: '莲花坐（Lotus）是面对面坐姿的变体，双方盆骨贴合度最高。因为角度接近垂直，刺激较深，但活动幅度小，适合慢节奏。久坐时注意腰部负担。',
    intensity: 3, depth: 4, stamina: 3,
  },
  {
    key: 'amazon', name: 'Amazon', en: 'Amazon / Woman on Top Dominant', label: '亚马逊式', category: 'vaginal',
    lines: [
      '优菈压着你的手腕坐在上面，第一次由她主导，高潮 {climax} 次，内射 {ml}ml，你反而成了被掌控的那个。',
      '亚马逊式里优菈的眼神都不一样了，高潮 {climax} 次，收下 {ml}ml 后低头吻你。',
      '她按住你的手不许你动，自己在上面掌控一切，{minutes} 分钟高潮 {climax} 次，被灌满 {ml}ml。',
      '被优菈压制着做，你才发现她也能这么强势，高潮 {climax} 次，内射 {ml}ml 后她笑了。',
    ],
    tip: '亚马逊式（Amazon）是女上位的支配变体，女方按住男方手腕取得主动权。核心是角色互换带来的新鲜感与信任感，需要双方都舒服，不要真的用力压制。',
    intensity: 4, depth: 3, stamina: 4,
  },
  {
    key: 'anvil-cowgirl', name: 'Reversed Anvil', en: 'Reversed Anvil', label: '倒铁砧', category: 'vaginal',
    lines: [
      '优菈背对着坐下又往后仰，整个人倒在你的胸口上，高潮 {climax} 次，内射 {ml}ml。',
      '倒铁砧的角度让她仰着头看不见你，高潮 {climax} 次，被灌进 {ml}ml 后脖子都红透了。',
      '后仰着骑乘，优菈的呼吸声越来越急，{minutes} 分钟高潮 {climax} 次，收下 {ml}ml 后软倒。',
      '倒铁砧压得深，优菈只能抓着你的腿，高潮 {climax} 次，内射 {ml}ml 时整个人抖成一片。',
    ],
    tip: '倒铁砧（Reversed Anvil）是女方后仰的骑乘变体，身体呈弓形。这个角度会让刺激更偏前壁，同时给女方很强的暴露感与失控感。注意颈部和腰部支撑。',
    intensity: 4, depth: 4, stamina: 4,
  },
  {
    key: 'side-saddle', name: 'Side Saddle', en: 'Side Saddle', label: '侧坐式', category: 'vaginal',
    lines: [
      '优菈侧身坐在你腿上，一条腿垂着一条腿蜷着，慢慢磨，高潮 {climax} 次，内射 {ml}ml。',
      '侧坐式很省力，两个人能一边聊一边做，高潮 {climax} 次，收下 {ml}ml 后靠在你肩上。',
      '侧坐着晃，优菈的侧脸就在眼前，{minutes} 分钟高潮 {climax} 次，被灌进 {ml}ml 后笑出声。',
      '侧坐式角度偏侧，优菈说这样很不一样，高潮 {climax} 次，内射 {ml}ml 时腿都软了。',
    ],
    tip: '侧坐式（Side Saddle）女方侧身坐在腿上，体力消耗极低，适合长时间温存或疲惫时。角度偏侧壁，能带来不同于正面的感觉。',
    intensity: 2, depth: 3, stamina: 2,
  },

  /* ==================== 三、后入系 ==================== */
  {
    key: 'doggy', name: 'Doggy Style', en: 'Doggy Style', label: '后入式', category: 'vaginal',
    lines: [
      '从后面进入优菈，她被顶得攥紧床单，高潮了 {climax} 次，被主人内射了 {ml}ml 精液，回头那一眼委屈又满意。',
      '后入时优菈的尾巴根都在抖，高潮 {climax} 次，内射 {ml}ml 之后整个人软下去，爱意悄悄上涨。',
      '后入的角度进得很深，{minutes} 分钟里优菈高潮 {climax} 次，被灌满 {ml}ml 后趴在枕头上不动。',
      '抓着她的腰往后带，优菈的呻吟闷在枕头里，高潮 {climax} 次，内射 {ml}ml 时背都弓起来了。',
    ],
    tip: '后入式（Doggy Style）插入最深，角度朝向阴道前壁，因此容易刺激 G 点区域。缺点是缺少眼神交流。务必控制深度，太猛会撞到宫颈造成不适。',
    intensity: 4, depth: 5, stamina: 4,
  },
  {
    key: 'flatiron', name: 'Flatiron', en: 'Flatiron / Prone Bone', label: '熨斗式', category: 'vaginal',
    lines: [
      '优菈整个人趴平，你压在上面进入，她几乎没法动，高潮 {climax} 次，内射 {ml}ml。',
      '熨斗式压得她贴死在床上，只能承受，高潮 {climax} 次，收下 {ml}ml 后手指抓着床单。',
      '趴着被压住做，优菈的呻吟全闷在枕头里，{minutes} 分钟高潮 {climax} 次，被灌进 {ml}ml。',
      '熨斗式很深也很重，优菈小声说太满了，高潮 {climax} 次，内射 {ml}ml 后一动不想动。',
    ],
    tip: '熨斗式（Flatiron / Prone Bone）是俯卧后入的变体，全身贴压使活动幅度极小但插入极深。压迫感强，注意对方呼吸是否顺畅，体重不要全压上去。',
    intensity: 4, depth: 5, stamina: 4,
  },
  {
    key: 'leapfrog', name: 'Leapfrog', en: 'Leapfrog', label: '蛙跳式', category: 'vaginal',
    lines: [
      '优菈双手撑着床，像青蛙一样蹲着被后入，高潮 {climax} 次，内射 {ml}ml，这个姿势进得特别深。',
      '蛙跳式她只能撑着，{minutes} 分钟腿就酸了，高潮 {climax} 次，收下 {ml}ml 后直接趴下。',
      '蹲着的角度让优菈惊叫，高潮 {climax} 次，被灌满 {ml}ml 后说腿真的撑不住了。',
      '蛙跳式又累又爽，优菈一边发抖一边要，高潮 {climax} 次，内射 {ml}ml 时整个人往前扑。',
    ],
    tip: '蛙跳式（Leapfrog）女方蹲跪支撑，插入角度深且偏前壁。但女方大腿与膝盖负担很大，不适合长时间维持，建议作为中段变化而不是主姿势。',
    intensity: 5, depth: 5, stamina: 5,
  },
  {
    key: 'spoon', name: 'Spooning', en: 'Spooning', label: '侧卧位', category: 'vaginal',
    lines: [
      '侧躺着抱着优菈慢慢来，她整个人缩进你怀里，高潮了 {climax} 次，被内射了 {ml}ml 精液，爱意上涨了。',
      '侧卧位贴着做，呼吸都缠在一起，优菈高潮 {climax} 次，收下 {ml}ml 精液后赖着不肯起床。',
      '侧卧的节奏很慢，{minutes} 分钟里优菈高潮 {climax} 次，被灌进 {ml}ml 后把脸埋进枕头。',
      '从背后抱着她进入，优菈抓着你的手不放，高潮 {climax} 次，内射 {ml}ml 后还想要抱更紧。',
    ],
    tip: '侧卧位（Spooning）最省力也最温柔，特别适合疲惫时或孕期。活动幅度小、节奏慢，适合长时间温存。亲密感高但刺激强度低。',
    intensity: 2, depth: 2, stamina: 1,
  },
  {
    key: 'spoon-lift', name: 'Spoon Lift', en: 'Spoon with Leg Lift', label: '侧卧抬腿', category: 'vaginal',
    lines: [
      '侧卧着把优菈一条腿抬起来，角度一变她就抖，高潮 {climax} 次，内射 {ml}ml。',
      '侧卧抬腿进得更深，优菈抱着枕头小声叫，高潮 {climax} 次，收下 {ml}ml 后还在喘。',
      '抬着一条腿从侧后进入，{minutes} 分钟高潮 {climax} 次，被灌满 {ml}ml 后腰都在颤。',
      '侧卧抬腿的姿势既省力又深，优菈很满意，高潮 {climax} 次，内射 {ml}ml 时笑得很软。',
    ],
    tip: '侧卧抬腿（Spoon with Leg Lift）在保留侧卧省力优点的同时大幅提升深度，是"低体力高刺激"的高性价比姿势。',
    intensity: 3, depth: 4, stamina: 2,
  },
  {
    key: 'pretzel', name: 'Pretzel', en: 'Pretzel Dip', label: '椒盐卷', category: 'vaginal',
    lines: [
      '优菈被摆成椒盐卷饼的姿势，侧身一条腿跨过来，{minutes} 分钟，高潮 {climax} 次，内射 {ml}ml。',
      '椒盐卷饼式角度奇准，一插进去优菈就颤，高潮 {climax} 次，被内射 {ml}ml 后只能小声呜咽。',
      '腿被扭成奇怪的形状，优菈说这样很深，高潮 {climax} 次，收下 {ml}ml 后直喘气。',
      '椒盐卷的扭曲角度让她一点都躲不开，高潮 {climax} 次，内射 {ml}ml 时脚趾都蜷起来。',
    ],
    tip: '椒盐卷（Pretzel Dip）是侧卧加单腿跨过的复合姿势，能让双方以极小角度差贴合，深入到侧壁区域。对方腰椎扭转大，注意不要用蛮力。',
    intensity: 4, depth: 4, stamina: 3,
  },
  {
    key: 'spoon-reverse', name: 'Reverse Spoon', en: 'Reverse Spoon', label: '反向侧卧', category: 'vaginal',
    lines: [
      '两个人头脚相反侧躺着进入，优菈看不见你的脸，高潮 {climax} 次，内射 {ml}ml。',
      '反向侧卧的角度很陌生，优菈紧张得夹紧，高潮 {climax} 次，收下 {ml}ml 后笑了。',
      '头脚反向贴着做，{minutes} 分钟高潮 {climax} 次，被灌进 {ml}ml 后说这个姿势好奇怪。',
      '反向侧卧又省力又新奇，优菈慢慢放松下来，高潮 {climax} 次，内射 {ml}ml 时抓着你的脚踝。',
    ],
    tip: '反向侧卧（Reverse Spoon）头脚相反，视觉与触觉都变得陌生，适合想要新鲜感的时刻。角度偏侧后，深度中等。',
    intensity: 2, depth: 3, stamina: 2,
  },

  /* ==================== 四、站立 / 悬空系 ==================== */
  {
    key: 'standing', name: 'Standing', en: 'Standing', label: '立位抱操', category: 'vaginal',
    lines: [
      '把优菈抱起来做，她只能搂着你脖子，高潮了 {climax} 次，被内射了 {ml}ml 精液，落地时腿还在软。',
      '立位抱在怀里顶，优菈惊叫又被你捂住嘴，高潮 {climax} 次，内射 {ml}ml 后她红着眼不肯松手。',
      '抱着她在原地慢慢动，{minutes} 分钟里她高潮 {climax} 次，被灌进 {ml}ml 后腿都挂不住。',
      '立位让她完全悬空，只能靠你支撑，高潮 {climax} 次，内射 {ml}ml 时抱得更死。',
    ],
    tip: '立位（Standing）对男方体力要求高，需承担大部分重量。优点是场景自由（墙边、浴室、窗边），心理张力强。腰部有伤时谨慎使用。',
    intensity: 5, depth: 4, stamina: 3,
  },
  {
    key: 'train', name: 'Standing Carry', en: 'Standing Carry / Train', label: '火车便当', category: 'vaginal',
    lines: [
      '把优菈整个人抱起来用火车便当的姿势做，她悬空失重只能抱紧你，高潮了 {climax} 次，被内射了 {ml}ml 精液，爱意上涨了。',
      '火车便当抱着走两步顶一下，优菈哭腔都出来了，高潮 {climax} 次，内射 {ml}ml 后软在你肩上。',
      '完全托起来走动着做，{minutes} 分钟优菈高潮 {climax} 次，被灌满 {ml}ml 后连抱都抱不住。',
      '火车便当的失重感让她没法借力，高潮 {climax} 次，内射 {ml}ml 时整个人抖成一团。',
    ],
    tip: '火车便当（Standing Carry）核心力量要求极高，制造强烈的失重感与失控感。切勿在湿滑地面使用，容易摔伤；腰椎有伤不要尝试。',
    intensity: 5, depth: 4, stamina: 3,
  },
  {
    key: 'wall', name: 'Wall', en: 'Wall / Standing Against Wall', label: '墙角式', category: 'vaginal',
    lines: [
      '把优菈抵在墙角做，退无可退，高潮 {climax} 次，内射 {ml}ml，她只能抓你的背。',
      '墙角式压得死紧，优菈高潮 {climax} 次，被内射 {ml}ml 后腿都软了。',
      '贴着墙被进入，{minutes} 分钟里优菈高潮 {climax} 次，收下 {ml}ml 后墙上都是她的手印。',
      '墙角式让她无处可逃，高潮 {climax} 次，内射 {ml}ml 时她把脸埋进你颈窝。',
    ],
    tip: '墙角式（Wall）用墙面提供支撑并解放一只手。墙面带来"无处可退"的心理张力，也承担部分体重。注意别让女方腰部悬空受力。',
    intensity: 5, depth: 4, stamina: 3,
  },
  {
    key: 'corner', name: 'Corner', en: 'Corner', label: '角落式', category: 'vaginal',
    lines: [
      '在房间的角落里做，两面墙把人夹住，高潮 {climax} 次，内射 {ml}ml。',
      '角落式比墙角更局促，优菈被夹在中间，高潮 {climax} 次，收下 {ml}ml 后小声说这里好刺激。',
      '两面墙的压迫感让优菈特别紧张，{minutes} 分钟高潮 {climax} 次，被灌进 {ml}ml。',
      '角落里没有退路也没有视野，优菈只听得见呼吸，高潮 {climax} 次，内射 {ml}ml 时抓紧你的衣服。',
    ],
    tip: '角落式（Corner）利用两面墙形成封闭空间，心理压迫感更强。空间越局促，紧张感越高，但活动限制大，注意别磕碰。',
    intensity: 4, depth: 4, stamina: 3,
  },
  {
    key: 'wheelbarrow', name: 'Wheelbarrow', en: 'Wheelbarrow', label: '手推车', category: 'vaginal',
    lines: [
      '把优菈的双腿抬起来扶着，她只剩双手撑地，高潮 {climax} 次，内射 {ml}ml。',
      '手推车的姿势让优菈完全失控，高潮 {climax} 次，收下 {ml}ml 后手都撑不住。',
      '推着手推车一样做，{minutes} 分钟优菈高潮 {climax} 次，被灌满 {ml}ml 后直接趴下。',
      '手推车又深又重，优菈的呻吟都碎在空气里，高潮 {climax} 次，内射 {ml}ml 后说再也不来了。',
    ],
    tip: '手推车（Wheelbarrow）女方双手撑地、男方抱腿，插入角度极深。核心与手腕压力大，只能短时间使用；颈椎不适者避免。',
    intensity: 5, depth: 5, stamina: 5,
  },
  {
    key: 'suspension', name: 'Suspension', en: 'Suspension', label: '悬空抱', category: 'vaginal',
    lines: [
      '把优菈整个抱离地面，她只能缠在你身上，高潮 {climax} 次，内射 {ml}ml。',
      '悬空抱着做，优菈怕掉下去反而夹得更紧，高潮 {climax} 次，收下 {ml}ml 后还不敢松手。',
      '完全离地的姿势让优菈特别没有安全感，{minutes} 分钟高潮 {climax} 次，被灌进 {ml}ml 时抱得你肋骨疼。',
      '悬空抱的每一秒都在考验支撑，优菈高潮 {climax} 次，内射 {ml}ml 后终于落地，腿是软的。',
    ],
    tip: '悬空抱（Suspension）完全脱离支撑面，失重感最强。需要极强的核心与臂力，风险最高，务必确保周围没有尖锐物、地面防滑。',
    intensity: 5, depth: 4, stamina: 4,
  },
  {
    key: 'straddle-stand', name: 'Standing Straddle', en: 'Standing Straddle', label: '站立跨骑', category: 'vaginal',
    lines: [
      '优菈站着扶着墙，一条腿被你抬起来，从侧面进入，高潮 {climax} 次，内射 {ml}ml。',
      '站立跨骑的角度让她站不稳，高潮 {climax} 次，收下 {ml}ml 后靠着墙喘。',
      '抬着一条腿站着做，{minutes} 分钟优菈高潮 {climax} 次，被灌满 {ml}ml 后说腿要断了。',
      '站立跨骑又累又刺激，优菈小声抱怨又舍不得停，高潮 {climax} 次，内射 {ml}ml 时整个人挂在你身上。',
    ],
    tip: '站立跨骑（Standing Straddle）单腿站立负担大，建议靠墙或扶着家具。角度偏侧，深度中等，适合作为变化而非持久姿势。',
    intensity: 4, depth: 3, stamina: 4,
  },

  /* ==================== 五、家具 / 场景系 ==================== */
  {
    key: 'desk', name: 'Desk Edge', en: 'Desk Edge', label: '桌边俯身', category: 'vaginal',
    lines: [
      '在桌前让优菈俯下身去做，文件都被扫到了地上，她高潮了 {climax} 次，被内射了 {ml}ml 精液，爱意上涨了。',
      '桌边俯身时优菈还在担心被发现，紧张得夹紧，高潮 {climax} 次，内射 {ml}ml 后腿都站不住。',
      '把她压在桌子上做，{minutes} 分钟里优菈高潮 {climax} 次，被灌进 {ml}ml 后连桌子都抓不稳。',
      '桌边的高度刚刚好，优菈的呻吟混着纸张的声音，高潮 {climax} 次，内射 {ml}ml 时腰弯得更低。',
    ],
    tip: '桌边式（Desk Edge）利用家具高度差解决身高不匹配问题，带有"可能被发现"的场景张力。桌沿可能硌伤大腿，垫一块软布更舒适。',
    intensity: 4, depth: 3, stamina: 3,
  },
  {
    key: 'table-top', name: 'Table Top', en: 'Table Top', label: '仰躺桌上', category: 'vaginal',
    lines: [
      '把优菈抱到桌上仰躺，站着从正面进入，高潮 {climax} 次，内射 {ml}ml。',
      '桌上仰躺的角度很新奇，优菈抓着桌沿，高潮 {climax} 次，收下 {ml}ml 后说桌子好凉。',
      '躺在桌上被进入，{minutes} 分钟优菈高潮 {climax} 次，被灌满 {ml}ml 后腿挂在桌边晃。',
      '桌子高度让她完全打开，优菈羞得闭眼，高潮 {climax} 次，内射 {ml}ml 时指甲刮过桌面。',
    ],
    tip: '仰躺桌上（Table Top）让对方平躺于桌面、男方站立，高度差带来极佳的操控性与视野。注意桌子的承重与稳定性。',
    intensity: 4, depth: 4, stamina: 3,
  },
  {
    key: 'chair', name: 'Chair', en: 'Chair', label: '椅子式', category: 'vaginal',
    lines: [
      '优菈跨坐在椅子上和你面对面，椅背给了她支点，高潮 {climax} 次，内射 {ml}ml。',
      '椅子式很省力，两个人能慢慢磨很久，高潮 {climax} 次，收下 {ml}ml 后靠在你肩上。',
      '坐在椅子上做，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 后脚都踩不到地。',
      '椅子式让她有安全感，优菈放松得特别快，高潮 {climax} 次，内射 {ml}ml 时搂紧你的脖子。',
    ],
    tip: '椅子式（Chair）结合支撑与面对面。椅背提供额外稳定点，让女方更容易控制节奏。选择无扶手、结构稳固的椅子。',
    intensity: 3, depth: 3, stamina: 3,
  },
  {
    key: 'sofa', name: 'Sofa', en: 'Sofa', label: '沙发式', category: 'vaginal',
    lines: [
      '在沙发上做，软垫把角度变得很舒服，高潮 {climax} 次，内射 {ml}ml。',
      '沙发扶手当支点，优菈跪着被后入，高潮 {climax} 次，收下 {ml}ml 后陷进靠垫里。',
      '沙发太软反而要用更多力，{minutes} 分钟优菈高潮 {climax} 次，被灌满 {ml}ml 后不想起来。',
      '靠着沙发靠背做，优菈整个人的重量都交给你，高潮 {climax} 次，内射 {ml}ml 时沙发都陷下去。',
    ],
    tip: '沙发式（Sofa）利用软垫改变角度与高度，扶手与靠背都是天然支点。软垫会削弱冲击力，适合慢节奏与长时间。',
    intensity: 2, depth: 3, stamina: 2,
  },
  {
    key: 'bath', name: 'Bath', en: 'Bath / Shower', label: '浴室式', category: 'vaginal',
    lines: [
      '在浴室里做，水汽糊住了镜子，高潮 {climax} 次，内射 {ml}ml。',
      '热水冲着做，优菈的皮肤滑得抓不住，高潮 {climax} 次，收下 {ml}ml 后两个人靠着瓷砖喘。',
      '浴室里回声很大，优菈的呻吟被放大，{minutes} 分钟高潮 {climax} 次，被灌进 {ml}ml。',
      '湿滑的环境让一切都变难，优菈反而更兴奋，高潮 {climax} 次，内射 {ml}ml 时水还在流。',
    ],
    tip: '浴室式（Bath）水会冲淡天然润滑，需要额外使用硅基防水润滑剂。热水会让人放松、血管扩张，但过热水温久待容易头晕，注意通风。',
    intensity: 3, depth: 3, stamina: 3,
  },
  {
    key: 'morning', name: 'Morning', en: 'Morning', label: '晨间式', category: 'vaginal',
    lines: [
      '早上醒来还没完全清醒就做，优菈迷迷糊糊地被进入，高潮 {climax} 次，内射 {ml}ml。',
      '晨间的身体特别敏感，优菈很快就高潮 {climax} 次，收下 {ml}ml 后又睡着了一样。',
      '刚醒就贴上来，{minutes} 分钟优菈高潮 {climax} 次，被灌满 {ml}ml 后说梦话一样地哼。',
      '清晨的侧卧很温柔，优菈闭着眼享受，高潮 {climax} 次，内射 {ml}ml 后才慢慢睁开眼。',
    ],
    tip: '晨间式（Morning）利用男性晨勃与清晨较低的皮质醇水平。身体刚醒时敏感度较高，节奏通常更慢更温柔，很适合亲密而非高强度。',
    intensity: 2, depth: 3, stamina: 2,
  },
  {
    key: 'quickie', name: 'Quickie', en: 'Quickie', label: '速战速决', category: 'vaginal',
    lines: [
      '来不及慢慢来，两个人都急，{minutes} 分钟就结束，高潮 {climax} 次，内射 {ml}ml。',
      '速战速决的时候什么都顾不上，优菈高潮 {climax} 次，收下 {ml}ml 后还喘不匀。',
      '仓促的姿势反而刺激，{minutes} 分钟优菈高潮 {climax} 次，被灌满 {ml}ml 后笑得有点狼狈。',
      '急急忙忙地做，衣服都没脱全，高潮 {climax} 次，内射 {ml}ml 时两个人都在笑。',
    ],
    tip: '速战速决（Quickie）时间短、强度高，适合时间紧张或突然的冲动。缺点是前戏不足、润滑可能不够，建议手边常备润滑剂。',
    intensity: 4, depth: 3, stamina: 3,
  },

  /* ==================== 六、口交 / 手部系 ==================== */
  {
    key: 'sixty-nine', name: '69', en: '69', label: '69 式', category: 'oral',
    lines: [
      '和优菈用 69 式互相照顾，她含着你还要抖，高潮了 {climax} 次，被内射了 {ml}ml 精液，爱意上涨了。',
      '69 式时优菈的舌头都在打颤，高潮 {climax} 次，收下 {ml}ml 精液后红着脸擦嘴。',
      '互相含着，{minutes} 分钟里她高潮 {climax} 次，被灌进 {ml}ml 后说不出话。',
      '69 式让两个人都没法专心，优菈高潮 {climax} 次，内射 {ml}ml 时她差点呛到。',
    ],
    tip: '69 式（Mutual Oral）是双向口交，同时给与和接收。缺点是无法专注，很多人报告"两边都不到位"。建议轮流进行，而非强求同步。',
    intensity: 3, depth: 2, stamina: 3,
  },
  {
    key: 'oral', name: 'Oral', en: 'Oral', label: '口交侍奉', category: 'oral',
    lines: [
      '优菈跪着替主人口交，抬眼看的次数比停下还多，高潮了 {climax} 次，被内射了 {ml}ml 精液，爱意上涨了。',
      '口交时优菈故意放慢折磨你，最后被按着头内射 {ml}ml，自己先湿得不像话。',
      '跪着含了很久，{minutes} 分钟优菈高潮 {climax} 次，收下 {ml}ml 后喉头还在动。',
      '优菈口交时很专注，偶尔偷看你一眼，高潮 {climax} 次，内射 {ml}ml 时她没躲。',
    ],
    tip: '口交（Oral）核心是节奏与反馈。技术上要湿润、包覆、避免牙齿，节奏由慢转快。心理上，眼神交流与声音反馈比技巧更重要。注意卫生与防护。',
    intensity: 3, depth: 2, stamina: 2,
  },
  {
    key: 'facesitting', name: 'Facesitting', en: 'Facesitting', label: '骑脸', category: 'oral',
    lines: [
      '优菈被按着坐下来，整个人跨在你脸上，高潮 {climax} 次，内射 {ml}ml。',
      '骑脸的姿势让优菈特别羞，又想又想躲，高潮 {climax} 次，收下 {ml}ml 后腿都在抖。',
      '她被要求不许动，{minutes} 分钟里高潮 {climax} 次，被灌进 {ml}ml 时哭腔都出来了。',
      '骑脸时优菈只能抓着床头，高潮 {climax} 次，内射 {ml}ml 后整个人瘫下去。',
    ],
    tip: '骑脸（Facesitting）是口交的支配变体，女方跨坐于面部。必须确保呼吸通畅，随时可以起身，双方事先明确同意与停止信号。',
    intensity: 4, depth: 2, stamina: 3,
  },
  {
    key: 'paizuri', name: 'Paizuri', en: 'Paizuri', label: '乳交', category: 'oral',
    lines: [
      '优菈用胸口夹着，抬头看你，高潮 {climax} 次，内射 {ml}ml。',
      '乳交需要足够的润滑，优菈很认真，高潮 {climax} 次，收下 {ml}ml 后脸上都是。',
      '夹得又紧又慢，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时笑得羞。',
      '优菈用胸口服侍，眼睛一直看着你，高潮 {climax} 次，内射 {ml}ml 后小声问舒服吗。',
    ],
    tip: '乳交（Paizuri）依赖润滑与挤压，适合前戏或视觉主导场景。生理刺激有限，更多是心理与视觉满足。干摩擦会疼，务必使用润滑。',
    intensity: 2, depth: 1, stamina: 2,
  },
  {
    key: 'handjob', name: 'Handjob', en: 'Handjob', label: '手交', category: 'oral',
    lines: [
      '优菈用手慢慢来，还时不时看你反应，高潮 {climax} 次，内射 {ml}ml。',
      '手交的节奏被优菈拿捏得很准，高潮 {climax} 次，收下 {ml}ml 后有点得意。',
      '她学得很快，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时手还没停。',
      '优菈用手照顾你，偶尔停下来观察，高潮 {climax} 次，内射 {ml}ml 后擦手时脸红了。',
    ],
    tip: '手交（Handjob）最基础也最容易被低估。关键是"不要一直同一速度"——变化节奏、握力、重点部位（龟头沟、系带）才有效。干手摩擦会疼，需用润滑。',
    intensity: 2, depth: 1, stamina: 1,
  },
  {
    key: 'fingering', name: 'Fingering', en: 'Fingering', label: '手指', category: 'oral',
    lines: [
      '优菈被手指侍奉到高潮 {climax} 次，内射 {ml}ml，手指还没抽出来。',
      '只用手指就让她软了，高潮 {climax} 次，收下 {ml}ml 后抓着你的手腕。',
      '手指的节奏比什么都准，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时还在抽。',
      '优菈被手指弄得说不出话，高潮 {climax} 次，内射 {ml}ml 后连腿都合不上。',
    ],
    tip: '手指（Fingering）的优势是精准与可调节。要点：剪短指甲、充分润滑、从慢开始、注意对方反馈。阴蒂与阴道前壁是两个不同目标，不要同时乱来。',
    intensity: 3, depth: 2, stamina: 2,
  },

  /* ==================== 七、特殊 / 深度系 ==================== */
  {
    key: 'deep', name: 'Deep', en: 'Deep Penetration', label: '深插式', category: 'special',
    lines: [
      '优菈被顶到最深的地方，{minutes} 分钟高潮 {climax} 次，内射 {ml}ml，声音都破掉了。',
      '深插式要求慢慢顶到底再停住，优菈每次都倒抽气，高潮 {climax} 次，收下 {ml}ml 后说太满了。',
      '每次到底她都缩一下，{minutes} 分钟高潮 {climax} 次，被灌满 {ml}ml 后腰都在抽。',
      '深插的压迫感最强，优菈抓着床单不敢动，高潮 {climax} 次，内射 {ml}ml 时眼眶都红了。',
    ],
    tip: '深插式（Deep）追求最大深度。要点不是"使劲撞"，而是"缓慢顶到底再停住"。宫颈被直接撞击会疼，应靠角度（朝后穹窿）而非蛮力。',
    intensity: 5, depth: 5, stamina: 4,
  },
  {
    key: 'g-whiz', name: 'G-Whiz', en: 'G-Whiz', label: 'G 点位', category: 'special',
    lines: [
      '专门找那个位置磨，优菈很快就受不了，高潮 {climax} 次，内射 {ml}ml。',
      'G 点被反复照顾，优菈的呻吟都变调了，高潮 {climax} 次，收下 {ml}ml 后不敢再动。',
      '角度调得很准，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时整张床都湿了。',
      '磨到那个点的时候优菈会抖，高潮 {climax} 次，内射 {ml}ml 后她小声说太刺激了。',
    ],
    tip: 'G 点（Gräfenberg Spot）位于阴道前壁约 3-5cm 处，需向上按压。科学界对其存在仍有争议，且个体差异极大——有人非常敏感，有人毫无感觉，不要强求。',
    intensity: 4, depth: 3, stamina: 3,
  },
  {
    key: 'edge', name: 'Edging', en: 'Edging', label: '边缘控制', category: 'special',
    lines: [
      '在临界点反复停下，优菈被折磨得快哭了，最后高潮 {climax} 次，内射 {ml}ml。',
      '边缘控制到最后她整个人都在抖，高潮 {climax} 次，收下 {ml}ml 后说再也不许这样了。',
      '{minutes} 分钟里被停下很多次，优菈高潮 {climax} 次，被灌进 {ml}ml 时哭腔都出来了。',
      '反复在临界点停下，优菈求你给个痛快，高潮 {climax} 次，内射 {ml}ml 后彻底瘫了。',
    ],
    tip: '边缘控制（Edging）在临近高潮时停止，反复多次。生理上能累积张力、让最终高潮更强烈，但过度会不适。需要良好沟通与信任，以及明确的停止信号。',
    intensity: 4, depth: 3, stamina: 4,
  },
  {
    key: 'breeding', name: 'Breeding', en: 'Breeding', label: '内射孕育', category: 'special',
    lines: [
      '被灌满的时候优菈整个人都软了，高潮 {climax} 次，内射 {ml}ml。',
      '内射的瞬间优菈抓得特别紧，高潮 {climax} 次，收下 {ml}ml 后久久不动。',
      '灌满之后还能感觉到温度，{minutes} 分钟高潮 {climax} 次，被内射 {ml}ml 时她轻声说满了。',
      '内射带来的心理冲击最强，优菈高潮 {climax} 次，内射 {ml}ml 后贴着你一动不动。',
    ],
    tip: '内射（Breeding）在心理层面带有"完全占有"的象征意义，很多人报告这带来最强的亲密高潮。生理上精液中的前列腺素理论上可能引起轻微子宫收缩。避孕问题需自行处理。',
    intensity: 4, depth: 4, stamina: 3,
  },
  {
    key: 'butterfly', name: 'Butterfly', en: 'Butterfly', label: '蝴蝶式', category: 'special',
    lines: [
      '优菈两条腿被抬起来压到身侧，像蝴蝶张开翅膀，高潮 {climax} 次，内射 {ml}ml，她羞得说不出话。',
      '蝴蝶式角度刁钻，进得很深，优菈高潮 {climax} 次，收下 {ml}ml 后直喘气。',
      '腿被折向两侧，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时叫都叫不出。',
      '蝴蝶式让通道变得更"直"，优菈说这样太深了，高潮 {climax} 次，内射 {ml}ml 后腿还开着。',
    ],
    tip: '蝴蝶式（Butterfly）是把双腿折向两侧的变体，会让通道更"直"，插入深度显著增加。代价是髋关节负担大，柔韧性不足时别硬来，容易拉伤内收肌。',
    intensity: 5, depth: 5, stamina: 4,
  },
  {
    key: 'downward-dog', name: 'Downward Dog', en: 'Downward Dog', label: '下犬式', category: 'special',
    lines: [
      '优菈被摆成瑜伽的下犬式，从后面进入，高潮 {climax} 次，内射 {ml}ml。',
      '下犬式的角度很奇特，优菈撑得手都抖，高潮 {climax} 次，收下 {ml}ml 后直接趴下。',
      '腰塌下去臀抬起来，{minutes} 分钟优菈高潮 {climax} 次，被灌满 {ml}ml 后说腰要断了。',
      '下犬式进得又深又直，优菈的呻吟闷在手臂间，高潮 {climax} 次，内射 {ml}ml 时全身都在颤。',
    ],
    tip: '下犬式（Downward Dog）借用瑜伽姿势，臀部抬高使进入角度极深。手腕与腰椎压力大，需要一定柔韧性，不适合初学者长时间维持。',
    intensity: 5, depth: 5, stamina: 5,
  },
  {
    key: 'pile-driver', name: 'Pile Driver', en: 'Pile Driver', label: '打桩式', category: 'special',
    lines: [
      '优菈被倒着抱起来，头朝下，高潮 {climax} 次，内射 {ml}ml，这个角度她从没试过。',
      '打桩式的角度深得可怕，优菈惊叫出声，高潮 {climax} 次，收下 {ml}ml 后说不行了。',
      '倒立的姿势让血液涌向头部，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 后脸红透了。',
      '打桩式又危险又刺激，优菈抓着你的手臂，高潮 {climax} 次，内射 {ml}ml 后好久才缓过来。',
    ],
    tip: '打桩式（Pile Driver）女方倒立，风险极高：颈部与脊柱承压大、血液涌向头部易头晕。必须有人稳定支撑，时间要短，有心脑血管问题严禁尝试。',
    intensity: 5, depth: 5, stamina: 5,
  },
  {
    key: 'tantric', name: 'Tantric', en: 'Tantric', label: '密宗式', category: 'special',
    lines: [
      '几乎不动，只是深深连着，感受彼此的呼吸，{minutes} 分钟优菈高潮 {climax} 次，内射 {ml}ml。',
      '密宗式讲究静止与呼吸，优菈闭着眼，高潮 {climax} 次，收下 {ml}ml 后整个人都很静。',
      '不动反而更磨人，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时眼眶是湿的。',
      '两个人只是连着呼吸，优菈慢慢就高潮 {climax} 次，内射 {ml}ml 后说从没这样过。',
    ],
    tip: '密宗式（Tantric / Karezza）强调静止、呼吸同步与长时间连接，不追求摩擦而是追求感受。适合想要深度亲密而非高强度刺激的时候。',
    intensity: 1, depth: 4, stamina: 1,
  },

  /* ==================== 八、束缚 / 支配系 ==================== */
  {
    key: 'restraint', name: 'Restraint', en: 'Restraint', label: '束缚式', category: 'kink',
    lines: [
      '把优菈双手轻轻按住，她挣脱不了，反而叫得更软，高潮 {climax} 次，内射 {ml}ml。',
      '缚住手腕做，优菈被彻底交给你的感觉让她高潮 {climax} 次，收下 {ml}ml 时还在发抖。',
      '手被按住不能动，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 后小声说太羞了。',
      '被束缚的感觉放大了每一寸触感，优菈高潮 {climax} 次，内射 {ml}ml 时眼神都散了。',
    ],
    tip: '束缚（Restraint）的核心不是"控制"，是"信任"。心理学上这叫"知情地交出控制权"，能显著降低焦虑、提升沉浸感。安全三原则：明确同意并约定安全词、不压迫颈部与关节、随时可立即解除。',
    intensity: 5, depth: 3, stamina: 3,
  },
  {
    key: 'spanker', name: 'Spanker', en: 'Spanking', label: '后入拍打', category: 'kink',
    lines: [
      '后入时拍着优菈的臀，每下都让她缩一下，高潮 {climax} 次，内射 {ml}ml。',
      '优菈被后入又被打屁股，又羞又兴奋，高潮 {climax} 次，被灌 {ml}ml 后臀上还留着红印。',
      '每一下拍打都让她夹紧，{minutes} 分钟高潮 {climax} 次，收下 {ml}ml 后说又疼又想要。',
      '拍打和后入交替着来，优菈的声音都乱了，高潮 {climax} 次，内射 {ml}ml 时臀上还在热。',
    ],
    tip: '后入加轻拍（Spanking）属"轻度痛觉刺激"（light impact play）。痛觉会促使身体释放内啡肽与肾上腺素，部分人因此更兴奋。安全要点：只打肉多处（臀峰），避开尾骨与肾区；力度以"热"而非"痛"为准。',
    intensity: 5, depth: 4, stamina: 3,
  },
  {
    key: 'blindfold', name: 'Blindfold', en: 'Blindfold', label: '蒙眼', category: 'kink',
    lines: [
      '蒙住优菈的眼睛做，看不见让她每一秒都在猜，高潮 {climax} 次，内射 {ml}ml。',
      '被蒙着眼，优菈对每一下都特别敏感，高潮 {climax} 次，收下 {ml}ml 后声音都不稳。',
      '什么都看不见，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时抓着空气。',
      '蒙眼的未知让优菈特别紧绷，高潮 {climax} 次，内射 {ml}ml 后摘下眼罩还在颤。',
    ],
    tip: '蒙眼（Blindfold）属感官剥夺的一种，剥夺视觉会让触觉与听觉被放大。必须事先说明并保证随时可摘下，有幽闭恐惧或不安倾向者不要强求。',
    intensity: 4, depth: 3, stamina: 3,
  },
  {
    key: 'sensory', name: 'Sensory Deprivation', en: 'Sensory Deprivation', label: '感官剥夺', category: 'kink',
    lines: [
      '蒙眼塞耳，只能靠触觉感受你，高潮 {climax} 次，内射 {ml}ml。',
      '看不见也听不清，优菈只能感受到触感，高潮 {climax} 次，收下 {ml}ml 后整个人都恍惚。',
      '完全被剥夺感官，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时连方向都不知道。',
      '感官被剥夺之后，每一次触碰都会被放大，优菈高潮 {climax} 次，内射 {ml}ml 后说像做梦。',
    ],
    tip: '感官剥夺（Sensory Deprivation）同时剥夺视觉与听觉，触觉会被极端放大。风险高于单纯蒙眼，必须确保沟通机制（如握手信号），时间不宜过长。',
    intensity: 5, depth: 3, stamina: 4,
  },
  {
    key: 'collar', name: 'Collar', en: 'Collar & Lead', label: '项圈牵引', category: 'kink',
    lines: [
      '给优菈戴上项圈，牵着做，她脸红得厉害，高潮 {climax} 次，内射 {ml}ml。',
      '项圈被轻轻拉紧的那下，优菈整个人都软了，高潮 {climax} 次，收下 {ml}ml 后叫得很甜。',
      '被牵引着往后靠，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时眼里都是水。',
      '项圈的象征意义让她特别顺从，高潮 {climax} 次，内射 {ml}ml 后小声问能不能一直戴着。',
    ],
    tip: '项圈（Collar）主要是象征性的支配标志。注意：不要用项圈施加颈部拉力，压力可能影响呼吸与颈动脉。需要真正的项圈（宽而平），不要用细绳替代。',
    intensity: 4, depth: 3, stamina: 3,
  },
  {
    key: 'wax', name: 'Wax Play', en: 'Wax Play', label: '滴蜡', category: 'kink',
    lines: [
      '蜡滴落在皮肤上，优菈惊叫着又不敢躲，高潮 {climax} 次，内射 {ml}ml。',
      '一滴一滴落下来，优菈的呼吸全乱了，高潮 {climax} 次，收下 {ml}ml 后皮肤还是红的。',
      '热蜡的温度刚好在极限边缘，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时还在抖。',
      '蜡凝固在身上，优菈动一下就觉得痒，高潮 {climax} 次，内射 {ml}ml 后舍不得清掉。',
    ],
    tip: '滴蜡（Wax Play）必须使用专用的低温蜡烛（大豆蜡/石蜡），绝不能用普通蜡烛。先在手臂内侧测试温度，避开面部、颈部与黏膜。事前刮除体毛可减少撕除时的疼痛。',
    intensity: 5, depth: 3, stamina: 4,
  },
  {
    key: 'ice', name: 'Ice Play', en: 'Ice Play', label: '冰块', category: 'kink',
    lines: [
      '冰块划过皮肤，优菈被冷得发抖又发热，高潮 {climax} 次，内射 {ml}ml。',
      '冰冷的触感让她整个人绷紧，高潮 {climax} 次，收下 {ml}ml 后还在打颤。',
      '冷热交替着来，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时说太刺激了。',
      '冰块融化在锁骨上，优菈咬着唇不敢出声，高潮 {climax} 次，内射 {ml}ml 后皮肤还在发红。',
    ],
    tip: '冰块（Ice Play）利用冷刺激制造反差感。要点：不要让冰块在同一处停留过久（易冻伤）、用毛巾包裹隔一层、避开黏膜与心脏区域。结束后及时擦干保暖。',
    intensity: 4, depth: 3, stamina: 3,
  },

  /* ==================== 九、肛交系 ==================== */
  {
    key: 'anal-doggy', name: 'Anal Doggy', en: 'Anal Doggy', label: '后入肛', category: 'anal',
    lines: [
      '从后面进入另一处，优菈紧张得发抖，高潮 {climax} 次，内射 {ml}ml。',
      '后入肛的角度让她完全失控，高潮 {climax} 次，收下 {ml}ml 后腿都合不拢。',
      '一开始很慢，{minutes} 分钟优菈慢慢放松，高潮 {climax} 次，被灌进 {ml}ml 时哼得很软。',
      '被从后面进入，优菈抓着床单小声喘，高潮 {climax} 次，内射 {ml}ml 后久久不动。',
    ],
    tip: '肛交（Anal）必须使用专用润滑剂（硅基，量大），且速度要极慢。肛门括约肌不会自然分泌，强行进入会撕裂。全程需对方主动放松与明确同意，痛就立即停止。',
    intensity: 5, depth: 4, stamina: 4,
  },
  {
    key: 'anal-missionary', name: 'Anal Missionary', en: 'Anal Missionary', label: '正面肛', category: 'anal',
    lines: [
      '让优菈仰躺着进入，能看清她的表情，高潮 {climax} 次，内射 {ml}ml。',
      '正面肛能一直看着对方，优菈羞得闭眼，高潮 {climax} 次，收下 {ml}ml 后脸都红了。',
      '面对面慢慢来，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时抓着你的手。',
      '正面肛的角度更难，但优菈说这样更有安全感，高潮 {climax} 次，内射 {ml}ml 后松了口气。',
    ],
    tip: '正面肛（Anal Missionary）可以观察对方表情，便于及时停止，安全性更高。角度需要更多调整，建议在腰下垫枕抬高骨盆。',
    intensity: 4, depth: 4, stamina: 4,
  },
  {
    key: 'anal-cowgirl', name: 'Anal Cowgirl', en: 'Anal Cowgirl', label: '女上肛', category: 'anal',
    lines: [
      '让优菈自己坐上去，她控制得更安心，高潮 {climax} 次，内射 {ml}ml。',
      '由她自己掌控深浅，优菈慢慢放松，高潮 {climax} 次，收下 {ml}ml 后说其实没那么可怕。',
      '自己动的节奏最安全，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时笑得很软。',
      '她自己坐下去的时候特别紧张，高潮 {climax} 次，内射 {ml}ml 后整个人贴在你胸口。',
    ],
    tip: '女上肛（Anal Cowgirl）由女方完全控制深度与速度，是肛交中最安全的方式之一，适合初次尝试。仍需大量润滑与充分沟通。',
    intensity: 4, depth: 3, stamina: 4,
  },
  {
    key: 'anal-spoon', name: 'Anal Spoon', en: 'Anal Spooning', label: '侧卧肛', category: 'anal',
    lines: [
      '侧躺着进入，角度温和，优菈慢慢适应，高潮 {climax} 次，内射 {ml}ml。',
      '侧卧肛最省力也最温柔，优菈逐渐放松，高潮 {climax} 次，收下 {ml}ml 后靠着你。',
      '侧卧的角度容易进入，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时小声哼。',
      '抱着她侧躺做，优菈有安全感，高潮 {climax} 次，内射 {ml}ml 后还想要抱紧。',
    ],
    tip: '侧卧肛（Anal Spooning）角度柔和、女方有安全感，是肛交中最温和的入门姿势。活动幅度小，节奏容易控制。',
    intensity: 2, depth: 3, stamina: 2,
  },

  /* ==================== 十、自慰 / 互慰系 ==================== */
  {
    key: 'mutual-masturbation', name: 'Mutual Masturbation', en: 'Mutual Masturbation', label: '互相自慰', category: 'special',
    lines: [
      '两个人面对面自己来，互相看着，高潮 {climax} 次，内射 {ml}ml。',
      '互相看着对方自慰，优菈羞得不敢抬头，高潮 {climax} 次，收下 {ml}ml 后小声说好奇怪。',
      '只是看着彼此，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时眼神黏在一起。',
      '互相自慰比真的做还要羞，优菈高潮 {climax} 次，内射 {ml}ml 后说下次还要。',
    ],
    tip: '互相自慰（Mutual Masturbation）不涉及插入，是极低风险的亲密方式，同时能直观了解对方喜欢什么。适合作为前戏或疲惫时的替代。',
    intensity: 2, depth: 1, stamina: 1,
  },
  {
    key: 'voyeur', name: 'Voyeur', en: 'Voyeur / Watching', label: '观看', category: 'special',
    lines: [
      '让优菈自己来，你只是看着，高潮 {climax} 次，内射 {ml}ml。',
      '被看着自慰，优菈又羞又兴奋，高潮 {climax} 次，收下 {ml}ml 后捂着脸。',
      '全程什么都不做只是看，{minutes} 分钟优菈高潮 {climax} 次，被灌进 {ml}ml 时声音都哭了。',
      '被注视的感觉很强，优菈高潮 {climax} 次，内射 {ml}ml 后说再也不许这样看。',
    ],
    tip: '观看（Voyeur）强调注视与被注视的心理张力。前提是双方都享受这种张力，若一方感到被审视而不适，应立即停止。',
    intensity: 2, depth: 1, stamina: 2,
  },
];

/** 姿势分类元数据，供前端分组展示 */
export const POSE_CATEGORIES = [
  { key: 'vaginal', label: '常规插入', icon: '💗' },
  { key: 'oral', label: '口交手部', icon: '💋' },
  { key: 'special', label: '特殊深度', icon: '✨' },
  { key: 'kink', label: '束缚支配', icon: '⛓' },
  { key: 'anal', label: '后庭', icon: '🔥' },
];

/** 按 key 快速取姿势 */
export function findPose(key) {
  return POSE_LIBRARY.find((p) => p.key === key) || null;
}

/** 按分类分组 */
export function posesByCategory(category) {
  return POSE_LIBRARY.filter((p) => p.category === category);
}
