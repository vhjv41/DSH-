    function Overview({ view, onAction, images, imagesError }) {
      const uterus = view.uterus || { label: '干净', tone: 'clean' };
      const [artSize, setArtSize] = useState(loadArtSize);

      const changeArtSize = (px) => {
        setArtSize(px);
        saveArtSize(px);
      };

      const METRICS = [
        ['情欲', view.arousal, 'hot'],
        ['储量', view.poolPercent, 'pink'],
        ['饱食', view.fullness, 'orange'],
        ['饥饿', view.hunger, 'purple'],
        ['润滑', view.lubrication, 'cyan'],
        ['透支', view.exhaustion, 'cool'],
        ['压抑', view.repression, 'cool'],
      ];

      /* v1.11.2 总览：子宫图 + 正下方 7 指标 + 特效开关，人物形象在最下 */
      return h('div', { className: 'wu-overview wu-page' },
        h(PageHeader, {
          icon: '🌙',
          title: '状态总览',
          subtitle: '她现在的样子、七项核心指标、形象与特效开关，都在这页。',
          tip: uterus.label,
        }),
        h('div', { className: 'wu-stage' },
          h('div', { className: 'wu-stage-art' },
            h(UterusArt, {
              percent: view.poolPercent, arousal: view.arousal, uterus,
              climaxCount: view.climaxCount, size: Math.max(artSize, 420),
              fullness: view.fullness, hunger: view.hunger,
              overflowPenaltyActive: view.overflowPenaltyActive,
              lubrication: view.lubrication, exhaustion: view.exhaustion,
              /* v2.16 特效开关 */
              fxPack: view.fxPack !== false,
            })),

          h('div', { className: 'wu-stage-metrics' },
            METRICS.map(([label, val, tone]) =>
              h('div', { key: label, className: 'wu-stage-metric' },
                h('span', null, label),
                h(Meter, { value: val, tone }),
                h('strong', null, Math.round(val || 0))))),

          h('div', { className: 'wu-stage-bar' },
            h('span', { className: 'wu-stage-tag' }, uterus.label),
            h('span', { className: 'wu-stage-tag' }, (view.arousalStage && view.arousalStage.label) || '平静'),
            h('div', { className: 'wu-stage-size' },
              h('input', {
                type: 'range', min: '320', max: '760', step: '10', value: String(artSize),
                onChange: (e) => changeArtSize(Number(e.target.value)),
              })),
            h('button', {
              className: `wu-stage-fx ${view.fxPack !== false ? 'on' : ''}`,
              title: '切换特效包（关闭只显示原作者视觉）',
              onClick: async () => {
                try { await apiPost('/settings/fxPack', { enabled: !(view.fxPack !== false) }); }
                catch { /* ignore */ }
              },
            }, `🎨 特效 ${view.fxPack !== false ? 'ON' : 'OFF'}`))),

        h('div', { className: 'wu-stage-lower' },
          h('div', { className: 'wu-stage-avatar' },
            h(AvatarCard, { view, images, imagesError })),
          h('div', { className: 'wu-stage-soul' },
            h(SoulCard, { view, onAction }))));
    }

    /* v2.1 做爱过程中的「她」——
     * 按压力档分 5 段：刚开始 / 温柔推进 / 正常 / 吃力 / 快崩了。
     * 全本地文案，不消耗任何 token、不走 HTTP。 */
    const LIVE_LINES = {
      start: [
        '她把脸埋进你颈窝，呼吸有点乱。',
        '「…慢一点。」声音比平时低。',
        '她抓紧了你的手臂，没说话。',
        '耳根红了，眼神躲开又飘回来。',
      ],
      startRough: [
        '一开始就太猛，她倒抽一口气，指甲掐进你后背。',
        '「等等——」话没说完就被顶散了。',
        '她整个人绷紧，眼睛睁大了。',
      ],
      soft: [
        '她轻轻哼了一声，腰不自觉地跟着动。',
        '「还要…」她把腿缠得更紧。',
        '她的呼吸变得很浅，一下一下的。',
        '「你慢点，我快跟不上了…」',
      ],
      mid: [
        '她的声音开始发抖，断断续续的。',
        '腰已经软了，全靠你托着。',
        '「不、不行了…」嘴上这么说，手却抱得更紧。',
        '她抬头看你，眼睛湿的。',
      ],
      hard: [
        '她叫出了声，自己吓了一跳，赶紧咬住嘴唇。',
        '整个身子在抖，床单被攥成了一团。',
        '「太深了…真的…」她的话已经说不完整。',
        '她的腰弓起来，又塌下去。',
      ],
      collapse: [
        '她已经说不出完整的话，只剩气声。',
        '眼泪从眼角滑下去，她自己都没察觉。',
        '「…给你…都给你…」',
        '她彻底软了，连抬手的力气都没有。',
      ],
    };

    /* v2.4 扩充池（只增加不重写）—— 与 lib/sexy-copy.js 的 LIVE_EXTRA 保持同步。
     * 前端不 import 后端模块，所以这份是内嵌副本；
     * pickLiveLine 会把 LIVE_LINES 和 LIVE_EXTRA 合并后一起随机。 */
    const LIVE_EXTRA = {
      start: [
        '她的呼吸一下子乱了，胸口剧烈起伏。',
        '「等等…」她伸手想推，手却搭在你肩上没用力。',
        '被子被蹭到一边，凉空气贴上来，她打了个哆嗦。',
        '她仰起头看你，嘴唇微微张着。',
        '「你…」话没说完就变成了吸气声。',
        '她的手掌抵在你胸口，掌心是热的。',
      ],
      startRough: [
        '一上来就这么重，她整个人被撞得往前一扑。',
        '「啊——」她叫了半声，剩下半声卡在喉咙里。',
        '她的手指死死抠住床沿，指节瞬间变白。',
        '眼睛一下子睁大，里面全是惊慌和别的什么。',
        '「慢点、慢点——」话被撞成一截一截。',
      ],
      soft: [
        '她轻轻哼着，声音软软的，跟着节奏起伏。',
        '「嗯…这样…就这样…」她小声说着。',
        '她的手指在你背上慢慢划，划出没有规律的线条。',
        '湿润的水声一下一下，在安静的房间里格外清楚。',
        '她把脸埋在你肩窝里，睫毛一颤一颤的。',
        '「还要…」她的声音小得几乎听不见。',
      ],
      mid: [
        '她的呻吟开始断断续续，连不成一句。',
        '腰已经不听话了，一下一下自己往上抬。',
        '「我不行了…」她摇头，眼泪也跟着出来。',
        '她的皮肤烫得吓人，一层薄汗泛着光。',
        '每一次进去她都会不自觉地把身子拱起来。',
        '「你别看我…」她捂着脸，声音从指缝漏出来。',
        '她咬住下唇，可鼻息还是泄露了她在忍。',
      ],
      hard: [
        '她叫得嗓子都哑了，还在叫。',
        '整个人被顶得往前移，又被牢牢按住。',
        '「太深了…你碰到那里了…」她的声音在抖。',
        '她的眼泪糊了满脸，自己都没察觉。',
        '每一次收缩都又急又猛，绞得人头皮发紧。',
        '她抓着你的手臂，指甲掐进去不肯松。',
        '「我恨你。」她喘着说，然后咬住了你的嘴。',
      ],
      collapse: [
        '她已经叫不出声了，只有张着嘴喘。',
        '身体还在抽，一下一下，停不下来。',
        '「…嗯…」她能发出的只有这点声音。',
        '她整个人是软的，抱都抱不住。',
        '眼神完全散了，看着天花板却什么都没看。',
        '很久之后她才动了一下，把脸埋进你怀里。',
      ],
    };

    /* v2.4 她主动事件表（与 lib/her-events.js 保持同步） */
    const HER_EVENTS = [
      {
        key: "faster",
        weight: 12,
        text: "她突然自己动了，比刚才快，也比刚才急。",
        choices: [
          { id: "let", label: "让她自己来", effect: {"arousal":8,"tension":-3}, reply: "你停下不动，她自己找到了节奏。" },
          { id: "grip", label: "按住她的腰", effect: {"arousal":12,"exhaustion":3}, reply: "你按住她的腰，她动不了了，只剩急促的呼吸。" },
          { id: "match", label: "跟上她", effect: {"arousal":15,"exhaustion":5}, reply: "你跟上了她的节奏，两个人的呼吸撞在一起。" },
        ],
      },
      {
        key: "demand-deep",
        weight: 15,
        cond: (ctx) => (ctx.tension || 0) >= 40,
        text: "「再深一点…」她的声音闷在你颈侧。",
        choices: [
          { id: "obey", label: "照做", effect: {"arousal":16,"exhaustion":6}, reply: "你顶到了最里面，她整个人绷紧了。" },
          { id: "tease", label: "故意只进去一点", effect: {"arousal":6,"tension":6}, reply: "你只在浅处磨，她急得把腰抬起来追。" },
          { id: "refuse", label: "不给她", effect: {"tension":10,"arousal":-4}, reply: "「…你坏。」她咬着牙看你。" },
        ],
      },
      {
        key: "pause-breathe",
        weight: 10,
        text: "她突然停下来，胸口剧烈起伏。",
        choices: [
          { id: "wait", label: "等她缓过来", effect: {"arousal":-6,"exhaustion":-4}, reply: "你抱着她没动，听着她一点点把气喘匀。" },
          { id: "kiss", label: "吻她", effect: {"arousal":5,"tension":2}, reply: "她被你吻得说不出话，喘得更厉害了。" },
          { id: "push", label: "不管，继续", effect: {"arousal":10,"exhaustion":8}, reply: "「等——」她的话被顶散了。" },
        ],
      },
      {
        key: "ask-stop",
        weight: 5,
        cond: (ctx) => (ctx.exhaustion || 0) >= 70,
        text: "「不行了，真的不行了。」她把腿并起来。",
        choices: [
          { id: "stop", label: "停下", effect: {"arousal":-20,"exhaustion":-8}, reply: "你退出来，她整个人塌下去，大口喘气。" },
          { id: "slow", label: "放慢一点", effect: {"arousal":4,"exhaustion":-3}, reply: "你放慢了，她慢慢又放松下来。" },
          { id: "force", label: "不肯停", effect: {"arousal":18,"exhaustion":12,"tension":8}, reply: "她推你的手慢慢没了力气。" },
        ],
      },
      {
        key: "spasm",
        weight: 10,
        text: "内壁毫无预兆地一阵急缩。",
        choices: [
          { id: "hold", label: "停在里面不动", effect: {"arousal":8}, reply: "你停住不动，任由那阵收缩把你绞得发麻。" },
          { id: "advance", label: "顶开它继续", effect: {"arousal":14,"exhaustion":4}, reply: "你硬是往前顶，她叫出了声。" },
        ],
      },
      {
        key: "dirty",
        weight: 12,
        cond: (ctx) => ctx.dirtyTalk === true,
        text: "她凑到你耳边，说了一句很脏的话。",
        choices: [
          { id: "shock", label: "愣住", effect: {"arousal":6,"tension":3}, reply: "你愣了一下，她笑了，眼睛亮亮的。" },
          { id: "answer", label: "回她一句更脏的", effect: {"arousal":14,"tension":5}, reply: "她的脸一下子红透了，却把腿缠得更紧。" },
          { id: "shy", label: "让她别说了", effect: {"arousal":4,"tension":6}, reply: "「…明明是你让我说的。」她小声抱怨。" },
        ],
      },
      {
        key: "tease-show",
        weight: 8,
        text: "她的手指滑下去，自己动起来给你看。",
        choices: [
          { id: "watch", label: "看着", effect: {"arousal":10,"tension":4}, reply: "你就这么看着，她的动作越来越慢，脸越来越红。" },
          { id: "join", label: "伸手一起", effect: {"arousal":15}, reply: "两只手叠在一起，她的呼吸一下子乱了。" },
          { id: "command", label: "让她继续，不许停", effect: {"arousal":12,"tension":6}, reply: "「…知道了。」她咬着嘴唇照做。" },
        ],
      },
      {
        key: "kiss",
        weight: 10,
        text: "她仰起脸，主动来吻你。",
        choices: [
          { id: "deep", label: "深吻", effect: {"arousal":10}, reply: "吻得很深，两个人都喘不上气。" },
          { id: "pull", label: "拉开她", effect: {"arousal":5,"tension":5}, reply: "「…为什么。」她想追过来。" },
          { id: "neck", label: "转去吻她的脖子", effect: {"arousal":12}, reply: "她仰起头，喉咙里溢出一声。" },
        ],
      },
      {
        key: "clench",
        weight: 9,
        text: "她故意夹紧了一下。",
        choices: [
          { id: "groan", label: "闷哼一声", effect: {"arousal":8,"tension":2}, reply: "她听到你的声音，笑了。" },
          { id: "punish", label: "重重顶回去", effect: {"arousal":14,"exhaustion":4}, reply: "「啊——」她没料到，整个人弓起来。" },
        ],
      },
      {
        key: "interrupt",
        weight: 2,
        text: "外面突然传来一阵响动。",
        choices: [
          { id: "ignore", label: "不管", effect: {"arousal":6,"tension":6}, reply: "她捂住嘴，不敢出声。" },
          { id: "stop", label: "停下来听", effect: {"arousal":-10}, reply: "两个人都停住了，屏着呼吸。" },
        ],
      },
      {
        key: "bite-neck",
        weight: 10,
        text: "她忽然咬住了你的脖子，不轻，也不重。",
        choices: [
          { id: "groan", label: "闷哼一声", effect: {"arousal":10,"tension":3}, reply: "她听到你的声音，牙关松了松，又咬回去。" },
          { id: "bite-back", label: "咬回去", effect: {"arousal":14,"tension":5}, reply: "她「啊」了一声，随即笑了。" },
          { id: "push", label: "把她推开", effect: {"tension":6,"valence":-2}, reply: "「…干嘛。」她有点委屈。" },
        ],
      },
      {
        key: "cling",
        weight: 12,
        text: "她整个人贴上来，把脸埋在你颈窝里不动了。",
        choices: [
          { id: "hold", label: "抱紧她", effect: {"affection":12,"tension":-6}, reply: "她也收紧手臂，很久没动。" },
          { id: "ask", label: "问她怎么了", effect: {"affection":8,"valence":4}, reply: "「没什么，」她闷闷地说，「就想抱着。」" },
          { id: "keep", label: "继续手上的事", effect: {"arousal":8,"tension":-2}, reply: "她没抬头，但呼吸明显变快了。" },
        ],
      },
      {
        key: "ask-name",
        weight: 8,
        text: "「叫我。」她忽然说。",
        choices: [
          { id: "call", label: "叫她的名字", effect: {"affection":10,"arousal":6}, reply: "她闭了闭眼，像松了口气。" },
          { id: "nickname", label: "叫那个软称呼", effect: {"affection":14,"valence":6}, reply: "她脸一下红了，「…谁让你这么叫的。」" },
          { id: "silent", label: "不说话，只是加快", effect: {"arousal":12,"tension":6}, reply: "她咬住嘴唇，没再问。" },
        ],
      },
      {
        key: "cover-mouth",
        weight: 9,
        text: "她伸手捂住了你的嘴。",
        choices: [
          { id: "lick", label: "舔她手心", effect: {"arousal":12,"tension":4}, reply: "她手一颤，立刻缩回去了。" },
          { id: "stop", label: "停下来", effect: {"arousal":-4,"tension":3}, reply: "她松开手，喘着看你。" },
          { id: "keep", label: "不管，继续", effect: {"arousal":10,"exhaustion":4}, reply: "她的手一直没拿开，最后自己也没力气了。" },
        ],
      },
      {
        key: "say-love",
        weight: 6,
        cond: (ctx) => (ctx.affection || 0) >= 40,
        text: "「…我爱你。」她声音很轻，像怕你听见。",
        choices: [
          { id: "answer", label: "回应她", effect: {"affection":16,"valence":10}, reply: "她愣了一下，然后把脸埋得更深。" },
          { id: "kiss", label: "用吻回答", effect: {"affection":12,"arousal":8}, reply: "吻得很长，长到她忘了呼吸。" },
          { id: "silent", label: "装作没听见", effect: {"tension":6,"valence":-4}, reply: "她安静了一会儿，没再说第二次。" },
        ],
      },
      {
        key: "take-charge",
        weight: 7,
        cond: (ctx) => (ctx.arousal || 0) >= 60,
        text: "她忽然翻身，把你按住。",
        choices: [
          { id: "yield", label: "由她来", effect: {"arousal":14,"tension":-4,"exhaustion":-4}, reply: "她低下头，笑得很得意。" },
          { id: "flip", label: "翻回去", effect: {"arousal":12,"tension":6,"exhaustion":4}, reply: "「不行。」你把她按回去，她哼了一声。" },
          { id: "wait", label: "不动，看她要干嘛", effect: {"arousal":8,"tension":5}, reply: "她犹豫了一下，动作慢下来。" },
        ],
      },
      {
        key: "tired",
        weight: 8,
        cond: (ctx) => (ctx.exhaustion || 0) >= 55,
        text: "她的动作慢下来，手垂在一边。",
        choices: [
          { id: "rest", label: "停下来让她歇", effect: {"exhaustion":-10,"affection":8}, reply: "她喘着气，靠在你身上。" },
          { id: "carry", label: "换你来", effect: {"arousal":10,"exhaustion":6}, reply: "她没力气反抗，只是抓着你。" },
          { id: "hold", label: "就这样抱着", effect: {"affection":12,"tension":-8}, reply: "过了一会儿她说：「…这样也很好。」" },
        ],
      },
      {
        key: "hide-face",
        weight: 10,
        text: "她用手背挡住眼睛，不让你看。",
        choices: [
          { id: "uncover", label: "拉开她的手", effect: {"arousal":10,"tension":6}, reply: "「别看…」她别过脸，但没再挡。" },
          { id: "respect", label: "不去管", effect: {"arousal":6,"affection":4}, reply: "她一直挡着，直到结束。" },
          { id: "kiss-hand", label: "亲她的手背", effect: {"affection":12,"arousal":8}, reply: "她手一抖，慢慢放了下来。" },
        ],
      },
      {
        key: "dirty-whisper",
        weight: 9,
        cond: (ctx) => ctx.dirtyTalk === true,
        text: "她凑到你耳边，把刚才那句话又说了一遍，更慢。",
        choices: [
          { id: "shiver", label: "整个人一抖", effect: {"arousal":14,"tension":4}, reply: "她满意地笑了。" },
          { id: "retort", label: "回她一句更狠的", effect: {"arousal":16,"tension":5}, reply: "这回轮到她说不出话了。" },
          { id: "cover", label: "让她闭嘴", effect: {"arousal":10,"tension":6}, reply: "「…明明是你。」她小声说。" },
        ],
      },
      {
        key: "scratch",
        weight: 9,
        text: "她的指甲忽然陷进你后背。",
        choices: [
          { id: "endure", label: "忍着", effect: {"arousal":8,"tension":3}, reply: "她越抓越紧，几乎要破皮。" },
          { id: "warn", label: "叫她轻点", effect: {"arousal":6,"tension":2}, reply: "她松了一下，很快又抓回来。" },
          { id: "retaliate", label: "还回去", effect: {"arousal":12,"tension":6}, reply: "她倒抽一口气，笑了。" },
        ],
      },
      {
        key: "sudden-stop",
        weight: 7,
        text: "她忽然完全停住了，连呼吸都放轻。",
        choices: [
          { id: "wait", label: "等她", effect: {"arousal":-4,"tension":4}, reply: "几秒后她才动，像什么都没发生。" },
          { id: "ask", label: "问怎么了", effect: {"affection":6}, reply: "「…刚才有点太过了。」她说得很小声。" },
          { id: "probe", label: "继续试探", effect: {"arousal":10,"tension":8}, reply: "她抖了一下，没再叫停。" },
        ],
      },
      {
        key: "confess",
        weight: 6,
        cond: (ctx) => (ctx.affection || 0) >= 55,
        text: "「有件事我一直没跟你说。」她开口，又停住。",
        choices: [
          { id: "listen", label: "让她说", effect: {"affection":14,"valence":6}, reply: "她说完，长长地出了口气。" },
          { id: "later", label: "等做完再说", effect: {"arousal":8,"tension":5}, reply: "「…好。」她把这个话题放下了。" },
          { id: "guess", label: "猜一句", effect: {"affection":10,"valence":4}, reply: "她愣了一下：「你怎么知道。」" },
        ],
      },
      {
        key: "laugh",
        weight: 8,
        text: "她忽然笑出声，笑得停不下来。",
        choices: [
          { id: "laugh-too", label: "一起笑", effect: {"valence":12,"affection":10,"tension":-8}, reply: "两个人笑得都没力气了。" },
          { id: "ask", label: "问她笑什么", effect: {"valence":8,"affection":6}, reply: "「没什么，」她擦着眼泪，「就是很开心。」" },
          { id: "punish", label: "不让她笑", effect: {"arousal":10,"tension":5}, reply: "她的笑声变成了一声抽气。" },
        ],
      },
      {
        key: "cold",
        weight: 6,
        cond: (ctx) => (ctx.valence || 0) <= -20,
        text: "她一直没说话，动作也是应付的。",
        choices: [
          { id: "stop", label: "停下来问她", effect: {"affection":10,"valence":8}, reply: "她沉默了一会儿：「…我今天不太好。」" },
          { id: "continue", label: "假装没注意", effect: {"valence":-6,"tension":8}, reply: "她闭上眼睛，一直没睁开。" },
          { id: "hug", label: "抱住她", effect: {"affection":14,"valence":10}, reply: "她愣了几秒，然后回抱住了。" },
        ],
      },
      {
        key: "jealous",
        weight: 5,
        cond: (ctx) => (ctx.affection || 0) >= 30,
        text: "「你昨天跟谁聊天了。」她突然问。",
        choices: [
          { id: "honest", label: "老实说", effect: {"affection":8,"valence":4}, reply: "她听完点点头，脸色缓和了。" },
          { id: "tease", label: "故意逗她", effect: {"valence":-4,"tension":8}, reply: "「…你笑什么。」她声音变硬了。" },
          { id: "kiss", label: "堵住她的嘴", effect: {"affection":10,"arousal":10}, reply: "她挣扎了一下，然后就忘了要问什么。" },
        ],
      },
      {
        key: "ask-more",
        weight: 9,
        cond: (ctx) => (ctx.tension || 0) >= 55,
        text: "「还不够。」她抓着你的手腕，声音发紧。",
        choices: [
          { id: "give", label: "继续加", effect: {"arousal":16,"exhaustion":8}, reply: "她整个人绷起来，叫出了声。" },
          { id: "slow", label: "反而放慢", effect: {"arousal":6,"tension":10}, reply: "「你…」她急得眼睛都红了。" },
          { id: "deny", label: "不给", effect: {"arousal":-4,"tension":12}, reply: "她咬着牙，把头埋进枕头。" },
        ],
      },
      {
        key: "sensitive",
        weight: 8,
        text: "她忽然缩了一下，声音都变了。",
        choices: [
          { id: "there", label: "就盯着那里", effect: {"arousal":16,"tension":6}, reply: "她叫得停不下来，最后连话都说不成。" },
          { id: "avoid", label: "避开它", effect: {"arousal":4,"tension":8}, reply: "她松了口气，但明显有点失落。" },
          { id: "slow", label: "慢下来磨", effect: {"arousal":12,"exhaustion":4}, reply: "她抖了很久，一直没停。" },
        ],
      },
      {
        key: "afterglow-hold",
        weight: 10,
        text: "她把腿缠上来，不让你退出去。",
        choices: [
          { id: "stay", label: "就这样待着", effect: {"affection":14,"arousal":6}, reply: "很久之后她才松开，脸是红的。" },
          { id: "pullout", label: "慢慢退出来", effect: {"arousal":-4,"affection":4}, reply: "她「嗯」了一声，有点舍不得。" },
          { id: "again", label: "再来一次", effect: {"arousal":18,"exhaustion":10}, reply: "她眼睛睁大了，但没拒绝。" },
        ],
      },
      {
        key: "photo",
        weight: 3,
        text: "她伸手去够床头的手机。",
        choices: [
          { id: "stop", label: "按回她的手", effect: {"tension":6,"arousal":6}, reply: "「…知道了。」她把手机放下。" },
          { id: "allow", label: "让她拍", effect: {"arousal":12,"valence":6}, reply: "她拍完，看都没看就贴在你胸口。" },
          { id: "ask", label: "问她拍什么", effect: {"affection":8}, reply: "「留着。」她只说了两个字。" },
        ],
      },
      {
        key: "window",
        weight: 4,
        text: "窗帘被风掀起来一角，外面有灯。",
        choices: [
          { id: "ignore", label: "不管", effect: {"arousal":8,"tension":6}, reply: "她整个人绷紧了，怕被看见。" },
          { id: "close", label: "去拉窗帘", effect: {"arousal":-4,"affection":4}, reply: "回来的时候她已经躺好了，看着你。" },
          { id: "light", label: "开一盏小灯", effect: {"arousal":10,"valence":4}, reply: "她抬手挡了一下，然后就放下了。" },
        ],
      },
    ];


    /* v2.9 外观主题（与 lib/themes.js 保持同步） */
    const THEMES = {"violet":{"label":"紫调柔光","hint":"现在的样子，玻璃质感、大圆角、柔和发光","vars":{"--wu-blue":"#5b6cff","--wu-violet":"#6d4dff","--wu-purple":"#a06bff","--wu-pink":"#ff6fd8","--wu-rose":"#ff5f9f","--wu-cyan":"#3ee8ff","--wu-white":"#eef3ff","--wu-heading":"#eef3ff","--wu-text":"rgba(236,240,255,0.96)","--wu-muted":"rgba(178,190,235,0.72)","--wu-line":"rgba(150,170,255,0.22)","--wu-glass":"rgba(30,38,96,0.52)","--wu-glass-2":"rgba(20,22,62,0.44)","--wu-nav-bg":"linear-gradient(160deg, rgba(38,48,116,.5), rgba(22,20,58,.5))","--wu-radius":"18px","--wu-radius-sm":"11px","--wu-border-w":"1px","--wu-blur":"blur(18px) saturate(135%)","--wu-shadow":"inset 0 1px 0 rgba(200,215,255,.14), 0 18px 42px rgba(3,5,26,.42)","--wu-card-bg":"linear-gradient(158deg, rgba(42,52,120,.55) 0%, rgba(26,24,68,.5) 52%, rgba(46,24,78,.48) 100%)","--wu-accent-grad":"linear-gradient(120deg,#6d4dff,#c95bff 60%,#ff6fd8)","--wu-root-bg":"radial-gradient(920px 480px at 16% -8%, rgba(96,116,255,0.34), transparent 62%), radial-gradient(820px 460px at 88% 4%, rgba(255,111,216,0.22), transparent 60%), radial-gradient(760px 520px at 54% 112%, rgba(62,232,255,0.16), transparent 62%), linear-gradient(180deg, #070a20 0%, #0a0d26 46%, #0b0a22 100%)","--wu-nav-active":"linear-gradient(120deg, rgba(109,77,255,.62), rgba(201,91,255,.5))"}},"wuthering":{"label":"鸣潮黑金","hint":"深黑底、金色描边、斜切角、发光进度条，游戏感最强","vars":{"--wu-blue":"#d4af6a","--wu-violet":"#b8934e","--wu-purple":"#8a6d3a","--wu-pink":"#ffd98a","--wu-rose":"#e8b44a","--wu-cyan":"#9fd8e8","--wu-white":"#f4f0e6","--wu-heading":"#faf6ec","--wu-text":"rgba(244,240,230,0.96)","--wu-muted":"rgba(200,190,170,0.7)","--wu-line":"rgba(212,175,106,0.45)","--wu-glass":"rgba(14,14,16,0.86)","--wu-glass-2":"rgba(10,10,12,0.8)","--wu-nav-bg":"linear-gradient(160deg, rgba(26,24,20,.9), rgba(14,14,16,.88))","--wu-radius":"3px","--wu-radius-sm":"2px","--wu-border-w":"2px","--wu-blur":"none","--wu-shadow":"0 2px 0 rgba(212,175,106,.16), 0 8px 24px rgba(0,0,0,.7)","--wu-card-bg":"linear-gradient(158deg, rgba(24,24,26,.94) 0%, rgba(14,14,16,.92) 52%, rgba(20,18,14,.94) 100%)","--wu-accent-grad":"linear-gradient(100deg,#8a6d3a,#d4af6a 45%,#ffe9a8)","--wu-root-bg":"radial-gradient(900px 460px at 20% 0%, rgba(212,175,106,0.10), transparent 60%), linear-gradient(180deg, #08080a 0%, #0d0d10 50%, #0a0a0c 100%)","--wu-nav-active":"linear-gradient(100deg, rgba(212,175,106,.28), rgba(138,109,58,.18))"}},"calabiyau":{"label":"卡拉彼丘","hint":"浅灰蓝、红黑强调、粗描边，清爽厚实","vars":{"--wu-blue":"#3a4d61","--wu-violet":"#2f4052","--wu-purple":"#4a5a6a","--wu-pink":"#e63b2a","--wu-rose":"#c9301f","--wu-cyan":"#3f7893","--wu-white":"#101820","--wu-heading":"#0b1218","--wu-text":"rgba(16,24,32,0.95)","--wu-muted":"rgba(62,78,92,0.9)","--wu-line":"rgba(40,56,72,0.6)","--wu-glass":"rgba(196,208,220,0.94)","--wu-glass-2":"rgba(178,192,206,0.9)","--wu-radius":"4px","--wu-radius-sm":"3px","--wu-border-w":"2px","--wu-blur":"none","--wu-shadow":"0 2px 0 rgba(30,45,60,.28), 0 6px 18px rgba(20,35,50,.26)","--wu-card-bg":"linear-gradient(160deg, rgba(228,236,244,.97) 0%, rgba(206,218,230,.96) 100%)","--wu-nav-bg":"linear-gradient(160deg, rgba(216,226,238,.96), rgba(196,208,222,.94))","--wu-accent-grad":"linear-gradient(100deg,#2f4052,#3a4d61 55%,#e63b2a)","--wu-root-bg":"radial-gradient(880px 460px at 18% 0%, rgba(255,255,255,.5), transparent 62%), linear-gradient(180deg, #b9c8d6 0%, #a8b9c9 48%, #96a9bb 100%)","--wu-nav-active":"linear-gradient(100deg, rgba(47,64,82,.95), rgba(58,77,97,.88))"}},"monoDark":{"label":"黑白·深","hint":"纯黑白灰，无彩色，像终端一样干净","vars":{"--wu-blue":"#8a8a8a","--wu-violet":"#6e6e6e","--wu-purple":"#4a4a4a","--wu-pink":"#e0e0e0","--wu-rose":"#c8c8c8","--wu-cyan":"#a0a0a0","--wu-white":"#f0f0f0","--wu-heading":"#fafafa","--wu-text":"rgba(240,240,240,0.95)","--wu-muted":"rgba(170,170,170,0.8)","--wu-line":"rgba(120,120,120,0.4)","--wu-glass":"rgba(24,24,24,0.9)","--wu-glass-2":"rgba(18,18,18,0.86)","--wu-radius":"6px","--wu-radius-sm":"4px","--wu-border-w":"1px","--wu-blur":"none","--wu-shadow":"0 2px 0 rgba(0,0,0,.5), 0 8px 22px rgba(0,0,0,.6)","--wu-card-bg":"linear-gradient(158deg, rgba(34,34,34,.96) 0%, rgba(24,24,24,.96) 100%)","--wu-nav-bg":"linear-gradient(160deg, rgba(30,30,30,.94), rgba(20,20,20,.94))","--wu-accent-grad":"linear-gradient(100deg,#4a4a4a,#7a7a7a 55%,#d8d8d8)","--wu-root-bg":"radial-gradient(900px 460px at 18% 0%, rgba(255,255,255,.04), transparent 62%), linear-gradient(180deg, #0e0e0e 0%, #131313 50%, #0a0a0a 100%)","--wu-nav-active":"linear-gradient(100deg, rgba(90,90,90,.5), rgba(120,120,120,.32))"}},"monoLight":{"label":"黑白·浅","hint":"纯白浅灰，无彩色，白天看不刺眼","vars":{"--wu-blue":"#4a4a4a","--wu-violet":"#383838","--wu-purple":"#5a5a5a","--wu-pink":"#2a2a2a","--wu-rose":"#1a1a1a","--wu-cyan":"#6a6a6a","--wu-white":"#141414","--wu-heading":"#0a0a0a","--wu-text":"rgba(20,20,20,0.95)","--wu-muted":"rgba(80,80,80,0.88)","--wu-line":"rgba(60,60,60,0.5)","--wu-glass":"rgba(248,248,248,0.96)","--wu-glass-2":"rgba(236,236,236,0.94)","--wu-radius":"6px","--wu-radius-sm":"4px","--wu-border-w":"1px","--wu-blur":"none","--wu-shadow":"0 2px 0 rgba(0,0,0,.12), 0 6px 18px rgba(0,0,0,.14)","--wu-card-bg":"linear-gradient(158deg, rgba(255,255,255,.98) 0%, rgba(242,242,242,.97) 100%)","--wu-nav-bg":"linear-gradient(160deg, rgba(250,250,250,.97), rgba(238,238,238,.96))","--wu-accent-grad":"linear-gradient(100deg,#333,#5a5a5a 55%,#c0c0c0)","--wu-root-bg":"radial-gradient(880px 460px at 18% 0%, rgba(0,0,0,.03), transparent 62%), linear-gradient(180deg, #f2f2f2 0%, #e8e8e8 48%, #dcdcdc 100%)","--wu-nav-active":"linear-gradient(100deg, rgba(48,48,48,.92), rgba(70,70,70,.8))"}}};
    const PALETTE_FIELDS = [{"key":"primary","label":"主色","type":"color","def":null,"fromTheme":"--wu-violet"},{"key":"secondary","label":"辅色","type":"color","def":null,"fromTheme":"--wu-purple"},{"key":"accent","label":"强调色","type":"color","def":null,"fromTheme":"--wu-pink"},{"key":"bgDepth","label":"背景深浅","type":"range","min":0,"max":100,"step":1,"def":null},{"key":"radius","label":"圆角大小","type":"range","min":0,"max":20,"step":1,"def":null,"fromTheme":"--wu-radius"},{"key":"borderW","label":"边框硬度","type":"range","min":1,"max":4,"step":1,"def":null,"fromTheme":"--wu-border-w"},{"key":"fontSize","label":"基础字号","type":"range","min":11,"max":20,"step":1,"def":null},{"key":"fontFamily","label":"字体","type":"select","def":null,"options":"fontFamilies"}];
    const THEME_LIST = [{"key":"violet","label":"紫调柔光","hint":"现在的样子，玻璃质感、大圆角、柔和发光"},{"key":"wuthering","label":"鸣潮黑金","hint":"深黑底、金色描边、斜切角、发光进度条，游戏感最强"},{"key":"calabiyau","label":"卡拉彼丘","hint":"浅灰蓝、红黑强调、粗描边，清爽厚实"},{"key":"monoDark","label":"黑白·深","hint":"纯黑白灰，无彩色，像终端一样干净"},{"key":"monoLight","label":"黑白·浅","hint":"纯白浅灰，无彩色，白天看不刺眼"}];
    const FONT_FAMILIES = [{"key":"system","label":"系统默认","stack":"system-ui, -apple-system, \"Segoe UI\", \"Microsoft YaHei\", sans-serif"},{"key":"yahei","label":"微软雅黑","stack":"\"Microsoft YaHei\", \"PingFang SC\", sans-serif"},{"key":"simhei","label":"黑体","stack":"SimHei, \"Microsoft YaHei\", sans-serif"},{"key":"dengxian","label":"等线","stack":"DengXian, \"Microsoft YaHei\", sans-serif"},{"key":"serif","label":"衬线（宋体）","stack":"SimSun, \"Songti SC\", serif"},{"key":"kai","label":"楷体","stack":"KaiTi, \"Kaiti SC\", serif"},{"key":"mono","label":"等宽（代码风）","stack":"Consolas, \"Cascadia Mono\", monospace"}];

    const THEME_KEY = 'wu_theme_v1';
    const PALETTE_KEY = 'wu_palette_v1';

    function loadTheme() {
      try {
        const t = localStorage.getItem(THEME_KEY);
        return THEMES[t] ? t : 'violet';
      } catch (_) { return 'violet'; }
    }
    function loadPalette() {
      try {
        const raw = localStorage.getItem(PALETTE_KEY);
        const o = raw ? JSON.parse(raw) : null;
        return o && typeof o === 'object' ? o : {};
      } catch (_) { return {}; }
    }
    function saveTheme(t) {
      try { localStorage.setItem(THEME_KEY, t); } catch (_) { /* ignore */ }
    }
    function savePalette(p) {
      try { localStorage.setItem(PALETTE_KEY, JSON.stringify(p)); } catch (_) { /* ignore */ }
    }

    /** 把 rgba(...) 的 alpha 换成指定值 */
    function bumpAlpha(color, alpha) {
      const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/.exec(String(color).trim());
      if (!m) return color;
      return 'rgba(' + m[1] + ',' + m[2] + ',' + m[3] + ',' + alpha.toFixed(2) + ')';
    }

    function clampN(v, lo, hi) {
      const n = Number(v);
      if (!Number.isFinite(n)) return lo;
      return Math.max(lo, Math.min(hi, n));
    }

    /** rgba/rgb/hex -> #rrggbb（给 color input 用） */
    function toHex(color) {
      const s = String(color).trim();
      if (/^#[0-9a-f]{6}$/i.test(s)) return s;
      if (/^#[0-9a-f]{3}$/i.test(s)) return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
      const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(s);
      if (!m) return '#888888';
      const h = (n) => Math.max(0, Math.min(255, Math.round(Number(n)))).toString(16).padStart(2, '0');
      return '#' + h(m[1]) + h(m[2]) + h(m[3]);
    }

    /** 读某主题下某调色盘项的实际值 */
    function paletteValue(themeKey, palette, fieldKey) {
      const theme = THEMES[themeKey] || THEMES.violet;
      const f = PALETTE_FIELDS.find((x) => x.key === fieldKey);
      if (!f) return null;
      const user = palette ? palette[fieldKey] : null;
      if (user !== null && user !== undefined) return user;
      if (f.fromTheme) {
        const raw = theme.vars[f.fromTheme];
        if (raw == null) return null;
        if (f.type === 'range') {
          const n = parseInt(String(raw), 10);
          return Number.isFinite(n) ? n : 0;
        }
        return toHex(raw);
      }
      if (fieldKey === 'bgDepth') return 50;
      return null;
    }

    /** hex/rgb -> "r,g,b" */
    function hexToRgbParts(color) {
      const s = String(color || '').trim();
      let m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(s);
      if (m) {
        return parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16);
      }
      m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(s);
      if (m) {
        return Math.round(Number(m[1])) + ',' + Math.round(Number(m[2])) + ',' + Math.round(Number(m[3]));
      }
      return null;
    }

    /** 主题 + 调色盘 -> CSS 变量对象 */
    function themeStyle(themeKey, palette) {
      const theme = THEMES[themeKey] || THEMES.violet;
      const p = palette || {};
      const style = Object.assign({}, theme.vars);

      if (p.primary) { style['--wu-violet'] = p.primary; style['--wu-blue'] = p.primary; }
      if (p.secondary) { style['--wu-purple'] = p.secondary; }
      if (p.accent) { style['--wu-pink'] = p.accent; }

      if (p.bgDepth !== null && p.bgDepth !== undefined) {
        const depth = clampN(p.bgDepth, 0, 100);
        const lum = Math.round(4 + depth * 0.55);
        style['--wu-root-bg'] = 'radial-gradient(900px 460px at 18% 0%, rgba(255,255,255,'
          + (depth / 100 * 0.16).toFixed(3) + '), transparent 62%), linear-gradient(180deg, hsl(230 40% '
          + lum + '%) 0%, hsl(232 42% ' + Math.max(2, lum - 4) + '%) 50%, hsl(235 40% '
          + Math.max(2, lum - 6) + '%) 100%)';
      }
      if (p.radius !== null && p.radius !== undefined) {
        const r = clampN(p.radius, 0, 20);
        style['--wu-radius'] = r + 'px';
        style['--wu-radius-sm'] = Math.max(0, Math.round(r * 0.62)) + 'px';
      }
      if (p.borderW !== null && p.borderW !== undefined) {
        const bw = clampN(p.borderW, 1, 4);
        style['--wu-border-w'] = bw + 'px';
        const alpha = 0.22 + (bw - 1) * 0.22;
        style['--wu-line'] = bumpAlpha(theme.vars['--wu-line'] || 'rgba(150,170,255,0.22)', alpha);
      }
      return style;
    }

    /** 主题 + 调色盘 -> 完整变量（含 rgb 分量，供 rgba 使用） */
    function themeStyleFull(themeKey, palette) {
      const style = themeStyle(themeKey, palette);
      const SRC = {
        '--wu-violet-rgb': style['--wu-violet'],
        '--wu-purple-rgb': style['--wu-purple'],
        '--wu-pink-rgb': style['--wu-pink'],
        '--wu-blue-rgb': style['--wu-blue'],
        '--wu-rose-rgb': style['--wu-rose'],
        '--wu-cyan-rgb': style['--wu-cyan'],
      };
      for (const k of Object.keys(SRC)) {
        const v = hexToRgbParts(SRC[k]);
        if (v) style[k] = v;
      }
      return style;
    }

    /* v2.5 组合生成词表（与 lib/copy-composer.js 保持同步） */
    const COMP_CLAUSES = {"low":["她慢慢放松下来","她轻轻抬起腰去迎合","她不自觉地跟着你的节奏动","她抓紧了床单","她把脸埋进枕头里","她小声哼了一下","她缩了一下又贴回来","她咬着下唇忍着不出声","她把腿缠得更紧","她仰起头喘了口气","她的呼吸变得又浅又快","她的腰一点点软下去","她被撑得轻轻吸了口气","里面又热又软，一寸寸裹上来","每一次进入都被吸着不肯放","润滑顺着根部滑下来","黏腻的水声，一下一下","大腿内侧一片湿亮","她的小腹绷紧了又松开","她下意识地绞紧了一下"],"mid":["她开始说不出完整的话","她整个人软下来","她一阵阵地收缩","她抖得停不下来","她指甲掐进你的手臂","她的腰塌下去又被捞回来","她被顶得往前移","她的声音开始发颤","她的手指在你背上乱抓","她的呼吸乱得没有节奏","她的眼神开始散","她开始胡乱摇头","她的腿已经夹不住了","她仰起脖子，喉结动了动","她抓着床单，指节全白","里面绞得又急又乱","黏液被带出来，蹭在贴合处","内壁一绞一松，一绞一松","汗顺着她的锁骨渗出来","每一次撞到底，她都溢出一声"],"high":["她整个人绷成一张弓","她彻底失声只剩气声","她哭出来却还在迎合","她的话被撞得支离破碎","她连叫都叫不完整","她身体弓起来又塌下去","她死死咬着不肯松口","她的眼神完全散了","她一阵接一阵地痉挛","她软成一滩使不上力","她整个人被抛起来又落回去","她被顶得连位置都守不住","她的指甲深深陷进你后背","她嗓子都喊哑了也没停","里面绞得你几乎动不了","每一次收缩都比上次更剧烈","黏液多得来不及流，堆成一层白沫","里面热得像要化开","又烫又紧，像要把你吞进去","绞得人头皮发紧"]};
    const COMP_DETAIL = {"low":["一层薄汗覆在皮肤上","皮肤泛起淡淡的粉","被子被蹭到一边","床单上留下浅浅的褶子","她的耳根烧得通红","水声在安静的房间里格外清楚"],"mid":["一层细汗顺着锁骨滑下去","她的大腿根溅上了一些","床单被她攥出了一团褶","她的嘴唇被自己咬出了印子","她的皮肤烫得像发烧","空气里全是两个人混在一起的气味"],"high":["汗顺着她的太阳穴流进头发里","她的眼泪糊了满脸，自己都没察觉","床单被扯得皱成一团","她的喉咙里滚出闷闷的呜咽","整个人像从水里捞出来一样湿","她的手指抠着床沿，不肯松"]};
    const COMP_VOICE = {"low":["「嗯…」","「还要…」","「你慢一点…」","「…就这样…」","「好舒服…」","「别停…」"],"mid":["「我不行了…」","「太深了…」","「不、不行…」","「你别看我…」","「还要…」","「…停一下…」","「求你了…」","「快点…」"],"high":["「不行了不行了…」","「你碰到那里了…」","「我恨你…」","「不要了…真的不要了…」","「给你…都给你…」","「我快到了…」","「抱紧我…」","「…别离开…」"]};
    const COMP_TAIL = {"low":["她的手在你背上慢慢划。","床单被攥出了褶子。","她耳根一直红着。","水声轻轻响着。"],"mid":["她的眼泪挂在睫毛上晃。","腰窝一下一下地陷下去。","指甲在你后背留下浅红的印子。","呼吸撞在彼此颈侧。"],"high":["很久之后她才动了一下。","她的手指终于松开了。","她整个人塌在被子里。","空气里只剩喘气声。"]};
    const COMP_TEMPLATES = {"low":["{c}，{d}。","{c}。{v}","{c}，{d}。{v}","{c}。{v}{t}","{d}——{c}。","{c}，{v}{t}","{c}，{d}，{v}"],"mid":["{c}，{d}。","{c}。{v}","{c}，{d}。{v}{t}","{d}——{c}。{v}","{v}{c}。","{c}。{t}","{d}，{c}，{v}"],"high":["{c}，{d}。","{c}。{v}","{d}——{c}。","{c}，{d}。{v}{t}","{v}{c}。","{c}。{t}","{v}"]};

    /* v2.5 组合生成（前端副本）：现拼句子，92,400 种组合。
     * 整句去重 + 声音单独去重 + 成句单元单独去重，避免「句子不同但台词一样」。 */
    const _compRecent = [];
    const _compVoiceRecent = [];
    const _compClauseRecent = [];
    function _pickFresh(arr, recentArr, maxLen) {
      for (let i = 0; i < 6; i += 1) {
        const v = arr[Math.floor(Math.random() * arr.length)];
        if (recentArr.indexOf(v) < 0) {
          recentArr.push(v);
          if (recentArr.length > maxLen) recentArr.shift();
          return v;
        }
      }
      const v = arr[Math.floor(Math.random() * arr.length)];
      recentArr.push(v);
      if (recentArr.length > maxLen) recentArr.shift();
      return v;
    }
    function composeLiveLine(bucket) {
      const b = COMP_TEMPLATES[bucket] ? bucket : 'mid';
      const clause = _pickFresh(COMP_CLAUSES[b], _compClauseRecent, 10);
      const detail = COMP_DETAIL[b][Math.floor(Math.random() * COMP_DETAIL[b].length)];
      const voice = _pickFresh(COMP_VOICE[b], _compVoiceRecent, 8);
      const tail = Math.random() < 0.35 ? COMP_TAIL[b][Math.floor(Math.random() * COMP_TAIL[b].length)] : '';
      for (let i = 0; i < 6; i += 1) {
        const tpl = COMP_TEMPLATES[b][Math.floor(Math.random() * COMP_TEMPLATES[b].length)];
        const t = tpl.replace('{c}', clause).replace('{d}', detail)
          .replace('{v}', voice).replace('{t}', tail).replace(/\s+/g, ' ').trim();
        if (_compRecent.indexOf(t) < 0) {
          _compRecent.push(t);
          if (_compRecent.length > 30) _compRecent.shift();
          return t;
        }
      }
      const tpl2 = COMP_TEMPLATES[b][0];
      const t = tpl2.replace('{c}', clause).replace('{d}', detail)
        .replace('{v}', voice).replace('{t}', '').replace(/\s+/g, ' ').trim();
      _compRecent.push(t);
      if (_compRecent.length > 30) _compRecent.shift();
      return t;
    }

    /* 身体反应细节后缀 —— 15% 概率拼在插话后面 */
    const BODY_DETAIL_LINES = [
      '她的呼吸乱得没有节奏。',
      '一层薄汗覆在皮肤上，泛着水光。',
      '她的手指无意识地抓着什么。',
      '小腹那里一下一下地起伏。',
      '她的大腿在轻轻发抖。',
      '黏液顺着腿根往下淌。',
      '她的皮肤烫得像发烧。',
      '她的眼睛湿了，不知道是泪还是汗。',
      '她的喉咙里滚出一声闷闷的呜咽。',
      '她的背脊整条都绷紧了。',
      '她缩了一下，又自己贴回来。',
      '她的嘴唇被自己咬出了一个浅浅的印子。',
    ];

    /* ------------------------------------------------------------ 做爱（参数化性爱互动） */
