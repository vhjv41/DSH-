    function WeaponPage() {
      const [cat, setCat] = useState('all');
      const [q, setQ] = useState('');
      const [openId, setOpenId] = useState('');
      /* v2.47 打卡表 */
      const [train, setTrain] = useState(null);
      const [trainBusy, setTrainBusy] = useState('');
      const [trainMsg, setTrainMsg] = useState('');
      /* v2.49 她当场说的话 + 解锁提示 */
      const [herLine, setHerLine] = useState('');
      const [herUnlock, setHerUnlock] = useState(null);
      /* v2.47 伴侣视角：同一份手册换成「她读给你听」的口吻 */
      const [herView, setHerView] = useState(() => {
        try { return localStorage.getItem('wu-weapon-her-view') === '1'; } catch (_) { return false; }
      });
      const setHerViewPersist = (v) => {
        setHerView(v);
        try { localStorage.setItem('wu-weapon-her-view', v ? '1' : '0'); } catch (_) { /* 忽略 */ }
      };

      const WD = (typeof WEAPON_DATA !== 'undefined' && WEAPON_DATA)
        ? WEAPON_DATA
        : { items: [], cats: [] };
      const rawItems = Array.isArray(WD.items) ? WD.items : [];
      const rawCats = Array.isArray(WD.cats) ? WD.cats : [];

      if (!rawItems.length) {
        return h('div', { className: 'wu-page wu-weapon-page' },
          h(PageHeader, {
            icon: '⚔️',
            title: '增强武器',
            subtitle: '五份秘籍合并成的一本作战手册。',
            actions: h('span', { className: 'wu-page-head-tip' }, '0 条'),
          }),
          h(Card, { title: '手册', badge: '空' },
            h('p', { className: 'wu-know-empty' }, '数据未编译进来（WEAPON_DATA 缺失）')));
      }

      const catOf = (x) => rawCats.filter((y) => y.k === x.c)[0];
      const kw = q.trim().toLowerCase();

      /* v2.47 拉打卡状态（失败不影响手册浏览） */
      useEffect(() => {
        let alive = true;
        apiGet('/train/state').then((d) => {
          if (alive && d && d.ok) setTrain(d);
        }).catch(() => { /* 忽略：没后端也能看手册 */ });
        return () => { alive = false; };
      }, []);

      const doMark = async (itemId) => {
        if (!itemId || trainBusy) return;
        setTrainBusy(itemId);
        try {
          const d = await apiPost('/train/mark', { itemId, minutes: 15 });
          if (d && d.ok) {
            setTrain((cur) => (cur ? {
              ...cur, week: d.week, stats: d.stats, bonus: d.bonus, herBias: d.herBias,
            } : cur));
            setTrainMsg(d.already ? '✓ 又做了一次（同一动作叠加上限 3 次）' : `✓ 记下了 · 连续 ${d.streak} 天`);
            /* v2.49 她当场说一句 */
            if (d.herLine) setHerLine(d.herLine);
            if (Array.isArray(d.bondUnlocked) && d.bondUnlocked.length) {
              setHerUnlock(d.bondUnlocked[0]);
            }
          } else {
            setTrainMsg('记录失败，稍后再试');
          }
        } catch (_) { setTrainMsg('记录失败：接口没响应'); }
        setTrainBusy('');
      };

      let shown = rawItems;
      if (cat !== 'all') {
        if (cat === 'g' || cat === 'c' || cat === 'm' || cat === 'r') {
          shown = shown.filter((x) => { const c = catOf(x); return c && c.g === cat; });
        } else {
          shown = shown.filter((x) => x.c === cat);
        }
      }
      if (kw) {
        shown = shown.filter((x) => {
          const bag = [
            x.t || '', x.s || '', x.x || '',
            ...(Array.isArray(x.d) ? x.d : []),
            ...(Array.isArray(x.p) ? x.p : []),
          ];
          return bag.some((v) => String(v).toLowerCase().indexOf(kw) >= 0);
        });
      }

      const catBtn = (key, label) => h('button', {
        type: 'button', key,
        className: `wu-know-cat ${cat === key ? 'on' : ''}`,
        onClick: () => { setCat(key); setOpenId(''); },
      }, label);

      const GROUPS = [
        { g: 'g', label: '训练与装备', icon: '⚔️' },
        { g: 'c', label: '内调与底板', icon: '🌿' },
        { g: 'm', label: '数据与红线', icon: '📊' },
        { g: 'r', label: '真实关系', icon: '💞' },
      ];

      const countOf = (gkey) => rawItems.filter((x) => {
        const c = catOf(x); return c && c.g === gkey;
      }).length;

      const renderGroup = (gkey, glabel, gicon) => {
        const n = countOf(gkey);
        if (!n) return null;
        const list = rawCats.filter((c) => c.g === gkey);
        return h('div', { key: gkey, className: 'wu-know-group' },
          h('div', { className: 'wu-know-group-head' },
            h('b', null, `${gicon} ${glabel}`),
            h('span', { className: 'wu-know-group-total' }, `${n} 条`)),
          h('div', { className: 'wu-know-cats' },
            catBtn(gkey, `全部 ${n}`),
            list.map((c) => {
              const cn = rawItems.filter((x) => x.c === c.k).length;
              return catBtn(c.k, `${c.i || ''} ${c.l} ${cn}`.trim());
            })));
      };

      const SPECS = [
        { k: 'len', catKey: 'len', icon: '📏', name: '长度 · 牵引器', v: '4~6 h/天', note: '600→1200 g · 6 个月起 · 均值 +1.5~2.5 cm' },
        { k: 'girth', catKey: 'girth', icon: '⭕', name: '围度 · 压力泵', v: '-150~-250', note: 'mmHg · 单次 ≤25 min · 周 4 次' },
        { k: 'last', catKey: 'endure', icon: '⏱', name: '持久 · 阈值', v: '5~6 级', note: '悬停 10~15 s · 循环 6~8 次 · 周 3~4 次' },
      ];

      return h('div', { className: 'wu-page wu-weapon-page' },
        h(PageHeader, {
          icon: '⚔️',
          title: '增强武器',
          subtitle: '长、粗、久三线并行：手法先定型，器械加负荷，内调补底板，红线护底线。',
          actions: h('span', { className: 'wu-page-head-tip' }, `${rawItems.length} 条`),
        }),

        h('section', { className: 'wu-weapon-specs' },
          SPECS.map((s) => h('button', {
            key: s.k,
            type: 'button',
            className: `wu-weapon-spec is-${s.k} ${cat === s.catKey ? 'on' : ''}`,
            onClick: () => { setCat(s.catKey); setOpenId(''); },
            title: `只看${s.name.split(' · ')[0]}专项`,
          },
            h('span', { className: 'wu-weapon-spec-icon' }, s.icon),
            h('div', { className: 'wu-weapon-spec-body' },
              h('b', null, s.name),
              h('strong', null, s.v),
              h('em', null, s.note))))),

        h(Card, {
          title: '这周做什么',
          badge: train ? `${train.week.count} / ${train.week.goal}` : '离线',
          className: 'wu-train-card',
        },
          train
            ? h('div', { className: 'wu-train-wrap' },
                h('div', { className: 'wu-train-head' },
                  h('div', { className: 'wu-train-stat' },
                    h('em', null, '连续'), h('strong', null, String(train.stats.streak || 0)), h('i', null, '天')),
                  h('div', { className: 'wu-train-stat' },
                    h('em', null, '累计'), h('strong', null, String(train.stats.total || 0)), h('i', null, '次')),
                  h('div', { className: 'wu-train-stat' },
                    h('em', null, '最长'), h('strong', null, String(train.stats.best || 0)), h('i', null, '天')),
                  h('div', { className: 'wu-train-stat' },
                    h('em', null, '状态'), h('strong', null, train.bonus.label), h('i', null, ' '))),

                /* v2.48 她的状态如何决定推荐 */
                train.herBias && train.herBias.reason
                  ? (() => {
                      const g = train.herBias.signals || {};
                      const bits = [];
                      if (g.arousal >= 70) bits.push(`情欲 ${Math.round(g.arousal)}`);
                      if (g.ratio >= 1.6) bits.push(`张力比 ${Number(g.ratio).toFixed(2)}`);
                      if (g.repression >= 65) bits.push(`压抑 ${Math.round(g.repression)}`);
                      if (g.exhaustion >= 60) bits.push(`透支 ${Math.round(g.exhaustion)}`);
                      if (g.lubrication <= 20) bits.push(`润滑 ${Math.round(g.lubrication)}`);
                      return h('div', {
                        className: `wu-train-why is-${train.herBias.mood || 'normal'}`,
                      },
                        h('span', { className: 'wu-train-why-icon' }, '💭'),
                        h('div', { className: 'wu-train-why-body' },
                          h('b', null, '她现在的状态 → 今天的推荐'),
                          h('p', null, train.herBias.reason),
                          bits.length ? h('em', null, bits.join(' · ')) : null));
                    })()
                  : null,

                /* 本周七天格子 */
                h('div', { className: 'wu-train-week' },
                  ['一', '二', '三', '四', '五', '六', '日'].map((lb, idx) => {
                    const day = train.week.days[idx];
                    const isToday = day === train.today;
                    return h('div', {
                      key: day,
                      className: `wu-train-day ${isToday ? 'is-today' : ''}`,
                      title: day,
                    }, h('b', null, lb), h('span', null, isToday ? '今天' : ''));
                  })),

                /* 建议清单：四个维度各一条 */
                h('div', { className: 'wu-train-plan' },
                  train.plan.map((p) => {
                    const done = (train.week.doneIds || []).indexOf(p.itemId) >= 0;
                    const item = rawItems.filter((x) => x.i === p.itemId)[0];
                    return h('div', { key: p.track, className: `wu-train-item ${done ? 'is-done' : ''} ${p.biased ? 'is-biased' : ''}` },
                      h('span', { className: 'wu-train-item-icon' }, p.icon),
                      h('div', { className: 'wu-train-item-body' },
                        h('b', null, `${p.label} · ${p.hint}`),
                        h('span', null, (p.biased ? '✨ ' : '') + (item ? item.t : p.itemId))),
                      h('button', {
                        type: 'button',
                        className: 'wu-train-do',
                        disabled: trainBusy === p.itemId,
                        onClick: () => doMark(p.itemId),
                      }, trainBusy === p.itemId ? '…' : (done ? '再做一次' : '做完了')));
                  })),

                trainMsg ? h('p', { className: 'wu-train-msg' }, trainMsg) : null,

                /* v2.49 她说的话 + 解锁 */
                herLine
                  ? h('div', { className: 'wu-train-her' },
                      h('span', { className: 'wu-train-her-name' }, '她'),
                      h('p', null, herLine))
                  : null,
                herUnlock
                  ? h('div', { className: 'wu-train-unlock' },
                      h('span', null, herUnlock.icon || '✨'),
                      h('div', null,
                        h('b', null, `解锁：${herUnlock.label}`),
                        h('em', null, herUnlock.desc || '')))
                  : null)
            : h('p', { className: 'wu-know-empty' }, '打卡需要插件后端在线。手册内容照常可看。')),

        h(Card, { title: '检索与分类', badge: `${rawItems.length} 条` },
          /* v2.47 伴侣视角开关 —— 同一条内容换一个说话的人 */
          h('div', { className: 'wu-weapon-viewrow' },
            h('span', { className: 'wu-weapon-viewlabel' }, '视角'),
            h('div', { className: 'wu-weapon-seg' },
              h('button', {
                type: 'button',
                className: `wu-weapon-segbtn ${!herView ? 'on' : ''}`,
                onClick: () => setHerViewPersist(false),
              }, '我'),
              h('button', {
                type: 'button',
                className: `wu-weapon-segbtn ${herView ? 'on' : ''}`,
                onClick: () => setHerViewPersist(true),
              }, '她')),
            herView
              ? h('span', { className: 'wu-weapon-viewhint' }, '同一条内容，从她那侧看是什么感觉。')
              : h('span', { className: 'wu-weapon-viewhint' }, '切到「她」可以给她一起看。')),

          h('div', { className: 'wu-weapon-search' },
            h('input', {
              type: 'search',
              className: 'wu-weapon-input',
              placeholder: '搜动作、药材、器械、指标……',
              value: q,
              onChange: (e) => setQ(e.target.value),
            }),
            q ? h('button', {
              type: 'button', className: 'wu-weapon-clear',
              onClick: () => setQ(''),
            }, '清空') : null),
          GROUPS.map((it) => renderGroup(it.g, it.label, it.icon))),

        h(Card, { title: cat === 'all' ? '全部条目' : '筛选结果', badge: `${shown.length} 条` },
          shown.length === 0
            ? h('p', { className: 'wu-know-empty' }, '没有匹配的条目，换个词试试。')
            : h('div', { className: 'wu-know-list' },
                shown.map((x) => h('div', {
                  key: x.i,
                  className: `wu-know-item ${openId === x.i ? 'open' : ''}`,
                },
                  h('button', {
                    type: 'button',
                    className: 'wu-know-head',
                    onClick: () => setOpenId(openId === x.i ? '' : x.i),
                  },
                    h('b', null, x.t),
                    catOf(x) ? h('em', { className: 'wu-know-era' }, `${catOf(x).i || ''} ${catOf(x).l}`.trim()) : null,
                    h('span', null, openId === x.i ? '收起 ▲' : '展开 ▼')),
                  h('p', { className: 'wu-know-summary' }, x.s || ''),
                  /* v2.47 伴侣视角：展开时先给她那一段 */
                  herView
                    ? (() => {
                        const hp = herPerspectiveOf(x.c);
                        return h('div', { className: 'wu-her-voice' },
                          h('p', null, hp.care),
                          openId === x.i ? h('div', { className: 'wu-her-voice-more' },
                            h('b', null, '她那侧怎么读'),
                            h('p', null, hp.read),
                            h('b', null, '她可能不会说出口的'),
                            h('em', null, hp.unspoken)) : null);
                      })()
                    : null,
                  openId === x.i
                    ? h('div', { className: 'wu-know-body' },
                        h('p', null, x.x || ''),
                        Array.isArray(x.d) && x.d.length
                          ? h('div', null,
                              h('b', { className: 'wu-know-sub' }, '🔬 机制拆解'),
                              h('ul', { className: 'wu-know-tips' },
                                x.d.map((t, idx) => h('li', { key: 'd' + idx }, t))))
                          : null,
                        Array.isArray(x.p) && x.p.length
                          ? h('div', null,
                              h('b', { className: 'wu-know-sub' }, '✅ 执行要点'),
                              h('ul', { className: 'wu-know-tips' },
                                x.p.map((t, idx) => h('li', { key: 'p' + idx }, t))))
                          : null,
                        x.w ? h('p', { className: 'wu-know-caution' }, `⚠️ ${x.w}`) : null)
                    : null)))));
    }

    /* ============================================================
     * v2.47 伴侣视角 —— 把「你该怎么做」翻译成「我希望你怎么做」
     *
     * 设计：不重写 128 条正文（那会变成两份数据、必然走散），
     * 而是在条目上方加一段「她的口吻」，按分类给出：
     *   - 她真正在意的是什么（不是尺寸与时长）
     *   - 这条内容在她那侧的读法
     *   - 一句她可能不会主动说出口的话
     *
     * 每类一段，按分类 key 取，缺失时回落到通用段。
     * ============================================================ */
    const HER_PERSPECTIVE = {
      physique: {
        care: '我不在意你练到哪一步，我在意的是你练的时候有没有把自己弄伤。',
        read: '这些动作对我来说没什么感觉——但如果你练完是疼的、是累的、是焦虑的，那我宁可你不练。',
        unspoken: '你不用为了我变强。你已经是我要的那个人了。',
      },
      len: {
        care: '老实说，这个数字我从没量过，也没打算量。',
        read: '你担心的那点差别，在我这里的感受权重很低——低到我可以直接告诉你：不是重点。',
        unspoken: '我怕的不是你不够大，是你因为这件事变得不自信、变得不敢碰我。',
      },
      girth: {
        care: '粗细里我在意的那部分，叫「会不会疼」，不叫「够不够」。',
        read: '太粗对我来说是负担，不是惊喜。合适的才舒服。',
        unspoken: '如果哪天我说「有点涨」，那不是夸你，是真的有点难受。',
      },
      endure: {
        care: '我要的不是你撑很久，是你想停的时候能停。',
        read: '时间长到某个点之后，我是在等它结束，不是享受。',
        unspoken: '你问我「还要吗」的时候，我是真的会很感激。',
      },
      control: {
        care: '你能感觉到我从 3 级到 5 级的变化，对我来说比你能撑多久重要得多。',
        read: '这些量表的意义是你能读到我的信号，不是你能控制自己。',
        unspoken: '有时候我不好意思说「慢一点」，我怕打断你的兴致。',
      },
      device: {
        care: '器械我只关心两件事：安全，和你会不会因为用不好而沮丧。',
        read: '你用器械的样子不会让我觉得奇怪，但如果你因为练这个忽略了我，那才会。',
        unspoken: '别让那些东西占掉我们本来可以抱在一起的时间。',
      },
      biochem: {
        care: '吃药打针这些，我最怕的是你瞒着我。',
        read: '你身体里的东西会进到我身体里——这件事我需要知情，也需要有发言权。',
        unspoken: '如果你在吃会影响状态的东西，告诉我，我不会笑你。',
      },
      tcm: {
        care: '你喝那些汤汤水水我不管，但你难受的时候要肯去看医生，不是靠补。',
        read: '中医那套我可以陪你试，但我希望它是「调理」，不是「治病」。',
        unspoken: '别把「虚」当成万能的解释，然后什么真问题都拖着。',
      },
      life: {
        care: '早睡、运动、少喝酒——这三件事你做到，比任何技巧都让我高兴。',
        read: '这些是你对自己的照顾，而一个会照顾自己的人，才有力气照顾别人。',
        unspoken: '我不是要你为我健康，我是想和你多过几年。',
      },
      metric: {
        care: '记数据可以，但别让表格变成我们之间的第三者。',
        read: '我不反对你记录，我只反对你盯着数字、忽略眼前的人。',
        unspoken: '如果记录让你更焦虑了，就停下来。我又不看你的表。',
      },
      redline: {
        care: '红线那部分，是我唯一会认真跟你吵的地方。',
        read: '你说「忍一下就好」的时候，我心里是发凉的。',
        unspoken: '你出事了我怎么办。这句话我一直没敢说。',
      },
      partner: {
        care: '我想要的其实很简单：你会问我，会听，会在我说停的时候停。',
        read: '这整类是我最在意的。你做得好不好，我感受得清清楚楚。',
        unspoken: '我不想当「配合的人」，我想当「被想要的人」。',
      },
      real: {
        care: '那些「会失败」的部分，我最需要的不是解决办法，是你不把它当回事。',
        read: '你软了、你累了、你没兴致 —— 这些我都不介意，我介意的是你因此躲着我。',
        unspoken: '你越紧张，我越不敢动。你放松一点，我才能放松。',
      },
      stage: {
        care: '我们会一起变老，这件事我希望你是跟我一起想，不是自己憋着。',
        read: '年龄带来的变化我不怕，我怕的是你拿二十岁的标准要求自己然后崩溃。',
        unspoken: '我更年期的时候，请别把我说的话当成「脾气」。',
      },
      myth: {
        care: '这一整类，是我最希望你认真读的。',
        read: '你脑子里那些「应该」，很多是别人塞给你的，不是我的要求。',
        unspoken: '你不需要成为任何标准里的「厉害」。你只需要是我身边那个人。',
      },
      rhythm: {
        care: '节奏这件事，你愿意跟着我的呼吸走，我就已经很满足了。',
        read: '快和深不是重点，你能不能感觉到我什么时候要什么，才是。',
        unspoken: '我有时候会假装喜欢某个节奏，其实只是想让你开心。',
      },
      body: {
        care: '你养护身体的样子，我看在眼里——那比任何一次表现都动人。',
        read: '这些内容我不会去读，但我会因为你读了而觉得被重视。',
        unspoken: '别把身体当工具，它也是我想抱的那具身体。',
      },
      habit: {
        care: '坚持很难，我知道。做不到的时候别自责，跟我说一声。',
        read: '这些是你自己的事，我不当监工，我只当那个还在的人。',
        unspoken: '比起你练成什么样，我更想看你过得松弛一点。',
      },
    };

    const HER_FALLBACK = {
      care: '这条内容，我更在意它会不会让你更紧绷。',
      read: '换个角度看，任何让你焦虑的「应该」，都值得先放一放。',
      unspoken: '你不用一个人扛。',
    };

    function herPerspectiveOf(catKey) {
      return HER_PERSPECTIVE[catKey] || HER_FALLBACK;
    }

    /* ============================================================
     * v2.48 「她」页 —— 静态立绘 + 程序化生命感
     *
     * 不是 Live2D（那需要 .moc3 模型 + Cubism SDK 授权），
     * 用现有 8 张心情立绘做「类 Live2D」效果：
     *   呼吸    —— 整体 scale + 位移的正弦波
     *   摇摆    —— 躯干轻微 rotate，低频
     *   眨眼    —— 定时眼皮开合的遮罩动画
     *   视线    —— 鼠标位置驱动图片内位移（视差）
     *   换表情  —— 按她当前状态切立绘（MOOD_AVATAR_MAP 复用）
     *
     * 核心取舍：不假装是 Live2D，但要做到「看一眼觉得她活着」。
     * 全部 CSS/JS 实现，零依赖、零额外体积。
     * ============================================================ */
