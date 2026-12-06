    function HerLivePage({ view, images }) {
      const [moodKey, setMoodKey] = useState('');
      const [manual, setManual] = useState('');   // 手动锁定某个立绘
      const [gaze, setGaze] = useState({ x: 0, y: 0 });
      const [blink, setBlink] = useState(false);
      const [breathe, setBreathe] = useState(0);
      const [sweep, setSweep] = useState(0);
      const wrapRef = useRef(null);

      /* v2.49 她说的话 + 养成 */
      const [line, setLine] = useState('');
      const [lineFade, setLineFade] = useState(false);
      const [bond, setBond] = useState(null);
      const [bondBusy, setBondBusy] = useState('');
      /* 表情过渡：记录上一个立绘 id，切换时做个淡出淡入 */
      const [prevAvatar, setPrevAvatar] = useState('');
      const [fading, setFading] = useState(false);

      /* 拉她的回应 + 养成面板 */
      useEffect(() => {
        let alive = true;
        apiGet('/her/line').then((d) => {
          if (!alive || !d || !d.ok) return;
          setLine(d.line || '');
        }).catch(() => { /* 忽略 */ });
        apiGet('/bond').then((d) => {
          if (alive && d && d.ok) setBond(d);
        }).catch(() => { /* 忽略 */ });
        apiGet('/memory').then((d) => {
          if (alive && d && d.ok) setMem(d);
        }).catch(() => { /* 忽略 */ });        return () => { alive = false; };
      }, []);

      /* v2.50 她怎么叫你 */
      const [petName, setPetName] = useState('');
      const [petBusy, setPetBusy] = useState(false);
      /* v2.51 记忆 */
      const [mem, setMem] = useState(null);
      const [memInput, setMemInput] = useState('');
      const [memBusy, setMemBusy] = useState(false);

      const loadMemory = () => {
        apiGet('/memory').then((d) => { if (d && d.ok) setMem(d); }).catch(() => { /* 忽略 */ });
      };
      const addMemory = async () => {
        const text = memInput.trim();
        if (!text || memBusy) return;
        setMemBusy(true);
        try {
          const d = await apiPost('/memory/add', { text });
          if (d && d.ok) { setMemInput(''); loadMemory(); }
        } catch (_) { /* 忽略 */ }
        setMemBusy(false);
      };
      const clearMemory = async () => {
        if (memBusy) return;
        setMemBusy(true);
        try {
          await apiPost('/memory/clear', {});
          loadMemory();
        } catch (_) { /* 忽略 */ }
        setMemBusy(false);
      };

      const savePetName = async () => {
        if (petBusy) return;
        setPetBusy(true);
        try {
          const d = await apiPost('/her/petname', { name: petName });
          if (d && d.ok) setLine(`「${d.petName || '（清空了）'}」——以后她就这么叫。`);
        } catch (_) { /* 忽略 */ }
        setPetBusy(false);
      };

      const doBondEvent = async (action) => {        if (bondBusy) return;
        setBondBusy(action);
        try {
          const d = await apiPost('/bond/event', { action });
          if (d && d.ok) {
            setBond((cur) => (cur ? { ...cur, bond: d.bond, level: d.level } : cur));
            if (Array.isArray(d.unlocked) && d.unlocked.length) {
              setLine(`「${d.unlocked[0].label}」——${d.unlocked[0].desc}`);
              setLineFade(false);
            }
          }
        } catch (_) { /* 忽略 */ }
        setBondBusy('');
      };

      /* 她的当前情绪：优先用 view 给的，取不到就按张力比推断 */
      const autoMood = useMemo(() => {
        if (!view) return 'calm';
        const ratio = Number(view.tensionRatio) || 0;
        const arousal = Number(view.arousal) || 0;
        const exh = Number(view.exhaustion) || 0;
        if (exh >= 65) return 'tired';
        if (ratio >= 2.0) return 'collapse';
        if (ratio >= 1.6) return 'taut';
        if (arousal >= 80) return 'hot';
        if (arousal >= 60) return 'edge';
        if (arousal >= 35) return 'love';
        if (view.mood && view.mood.label && view.mood.label.key) return view.mood.label.key;
        return 'calm';
      }, [view]);

      const effectiveMood = manual || moodKey || autoMood;

      /* 选立绘：手动优先 → 自动心情 → 兜底 */
      const avatarId = useMemo(() => {
        if (manual) return manual;
        const m = pickAvatarForMood(images, effectiveMood);
        return m ? m.id : moodAvatarId(effectiveMood);
      }, [images, effectiveMood, manual]);

      /* v2.49 表情过渡：立绘变了就淡出 → 换图 → 淡入，别直接跳 */
      useEffect(() => {
        if (!avatarId) return;
        if (!prevAvatar) { setPrevAvatar(avatarId); return; }
        if (prevAvatar === avatarId) return;
        setFading(true);
        const t1 = setTimeout(() => {
          setPrevAvatar(avatarId);
          setFading(false);
        }, 220);
        return () => clearTimeout(t1);
      }, [avatarId, prevAvatar]);

      /* 呼吸：慢速正弦，4 秒一个周期 */
      useEffect(() => {
        let raf = 0;
        let start = performance.now();
        const tick = (t) => {
          const p = ((t - start) % 4000) / 4000;
          setBreathe(Math.sin(p * Math.PI * 2));
          const sp = ((t - start) % 11000) / 11000;
          setSweep(Math.sin(sp * Math.PI * 2));
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
      }, []);

      /* 眨眼：随机间隔 3~7 秒，每次 140ms */
      useEffect(() => {
        let alive = true;
        let timer = 0;
        const schedule = () => {
          if (!alive) return;
          timer = setTimeout(() => {
            setBlink(true);
            setTimeout(() => { if (alive) setBlink(false); }, 140);
            schedule();
          }, 3000 + Math.random() * 4000);
        };
        schedule();
        return () => { alive = false; clearTimeout(timer); };
      }, []);

      /* 视线跟随鼠标 */
      const onMove = (e) => {
        const el = wrapRef.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
        const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
        setGaze({ x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) });
      };

      const stageStyle = {
        transform: `translateY(${breathe * 4}px) scale(${1 + breathe * 0.006})`,
        transition: 'transform 60ms linear',
      };
      const imgStyle = {
        transform: `rotate(${sweep * 0.7}deg) translate(${gaze.x * 9}px, ${gaze.y * 5}px)`,
        transition: 'transform 320ms ease-out',
      };

      const MOOD_LABELS = {
        love: '喜欢你', hot: '很想要', edge: '快到了', taut: '绷着',
        collapse: '撑不住', happy: '开心', playful: '想玩', calm: '平静',
        tender: '温柔', needy: '想被抱', sad: '难过', hurt: '委屈', tired: '累',
      };
      const moodText = MOOD_LABELS[effectiveMood] || '在她自己那边';

      /* v2.50 「她怎么叫你」的提示语 —— 提前算好，避免深层嵌套括号出错 */
      const callNameUnlocked = !!(bond && bond.bond
        && Array.isArray(bond.bond.unlocks)
        && bond.bond.unlocks.some((u) => u.key === 'call-name' && u.unlocked));
      const petNameHint = callNameUnlocked
        ? '已解锁「叫你的名字」，这个称呼会出现在她的话里。'
        : '信赖 12 解锁之后，她才会真的这么叫你。';

      const MANUAL_OPTIONS = [
        { id: '', label: '自动' },
        { id: 'shy', label: '害羞' },
        { id: 'daily', label: '日常' },
        { id: 'formal', label: '华丽' },
        { id: 'battle', label: '战斗' },
        { id: 'forest', label: '森林' },
        { id: 'calm2', label: '温柔' },
        { id: 'elegant', label: '雪原' },
        { id: 'cute', label: '撒娇' },
      ];

      /* 她的状态读数（让她不只是一个图片） */
      const stats = view ? [
        { k: '情欲', v: Math.round(Number(view.arousal) || 0), tone: '#ff6fa8' },
        { k: '张力比', v: (Number(view.tensionRatio) || 0).toFixed(2), tone: '#ffb86f' },
        { k: '压抑', v: Math.round(Number(view.repression) || 0), tone: '#a06bff' },
        { k: '透支', v: Math.round(Number(view.exhaustion) || 0), tone: '#5bc8ff' },
      ] : [];

      return h('div', { className: 'wu-page wu-her-page' },
        h(PageHeader, {
          icon: '🌸',
          title: '她',
          subtitle: '她在这儿。会呼吸、会眨眼、会看着你——她的表情跟着她现在的状态走。',
          actions: h('span', { className: 'wu-page-head-tip' }, moodText),
        }),

        h('div', { className: 'wu-her-stage-wrap' },
          h('div', {
            className: `wu-her-stage ${blink ? 'is-blink' : ''}`,
            ref: wrapRef,
            onMouseMove: onMove,
            onMouseLeave: () => setGaze({ x: 0, y: 0 }),
          },
            /* 背景光晕：随情欲变色 */
            h('div', {
              className: 'wu-her-glow',
              style: {
                opacity: 0.45 + Math.max(0, breathe) * 0.16,
                background: `radial-gradient(closest-side, ${
                  effectiveMood === 'hot' || effectiveMood === 'edge' ? 'rgba(255,90,150,.5)'
                    : effectiveMood === 'collapse' || effectiveMood === 'taut' ? 'rgba(255,150,70,.42)'
                      : effectiveMood === 'tired' || effectiveMood === 'sad' ? 'rgba(90,140,255,.34)'
                        : 'rgba(190,120,255,.34)'
                }, transparent 72%)`,
              },
            }),

            h('div', { className: 'wu-her-body', style: stageStyle },
              h('div', { className: `wu-her-imgbox ${fading ? 'is-fading' : ''}` },
                h('img', {
                  className: 'wu-her-img',
                  style: imgStyle,
                  src: `${API}/images/${prevAvatar || avatarId}?t=${view && view.now ? Math.floor(view.now / 60000) : 0}`,
                  alt: '她',
                  draggable: false,
                }),
                /* 眨眼遮罩：两条随呼吸开合的眼皮 */
                h('div', { className: 'wu-her-eyelid' }),
                /* 扫光：让静态图有材质感 */
                h('div', {
                  className: 'wu-her-sheen',
                  style: { transform: `translateX(${sweep * 42}%)` },
                })),
              h('div', { className: 'wu-her-shadow' })),

            /* 浮动读数 */
            stats.length
              ? h('div', { className: 'wu-her-stats' },
                  stats.map((s) => h('div', { key: s.k, className: 'wu-her-stat' },
                    h('em', null, s.k),
                    h('strong', { style: { color: s.tone } }, String(s.v)))))
              : null,

            h('div', { className: 'wu-her-mood-badge' }, moodText)),

        /* v2.49 她刚说的话 —— Galgame 的对白框 */
        line
          ? h('div', { className: `wu-her-dialog ${lineFade ? 'is-fade' : ''}` },
              h('span', { className: 'wu-her-dialog-name' }, '她'),
              h('p', { className: 'wu-her-dialog-text' }, line))
          : null,

        /* v2.49 养成面板 */
        bond && bond.bond
          ? h(Card, {              title: '养成',
              badge: `Lv.${bond.bond.level} · 解锁 ${bond.bond.unlockedCount}/${bond.bond.totalCount}`,
            },
            h('div', { className: 'wu-bond-dims' },
              bond.bond.dims.map((d) => h('div', { key: d.key, className: 'wu-bond-dim' },
                h('div', { className: 'wu-bond-dim-head' },
                  h('span', { className: 'wu-bond-dim-icon' }, d.icon),
                  h('b', null, d.label),
                  h('strong', null, String(d.value))),
                h('div', { className: 'wu-bond-bar' },
                  h('div', { className: 'wu-bond-fill', style: { width: `${d.percent}%` } })),
                h('em', { className: 'wu-bond-dim-desc' }, d.desc)))),

            h('div', { className: 'wu-bond-actions' },
              [
                { k: 'ask-her', label: '问她想要什么' },
                { k: 'care', label: '照顾她' },
                { k: 'aftercare', label: '事后照顾' },
                { k: 'kb-read', label: '读了知识' },
              ].map((a) => h('button', {
                key: a.k,
                type: 'button',
                className: 'wu-bond-act',
                disabled: bondBusy === a.k,
                onClick: () => doBondEvent(a.k),
              }, bondBusy === a.k ? '…' : a.label))),

            /* v2.50 她怎么叫你 —— 解锁 call-name 之后才生效 */
            h('div', { className: 'wu-bond-petname' },
              h('label', null, '她怎么叫你'),
              h('input', {
                type: 'text',
                className: 'wu-bond-pet-input',
                placeholder: '留空则她用「诶」「喂」',
                maxLength: 16,
                value: petName,
                onChange: (e) => setPetName(e.target.value),
              }),
              h('button', {
                type: 'button',
                className: 'wu-bond-pet-save',
                disabled: petBusy,
                onClick: savePetName,
              }, petBusy ? '…' : '保存'),
              h('em', null, petNameHint)),

            h('div', { className: 'wu-bond-unlocks' },
              h('div', { className: 'wu-bond-sub' }, `解锁树 ${bond.bond.unlockedCount} / ${bond.bond.totalCount}`),
              bond.bond.unlocks.map((u) => h('div', {
                key: u.key,
                className: `wu-bond-unlock ${u.unlocked ? 'is-on' : ''}`,
              },
                h('span', { className: 'wu-bond-unlock-icon' }, u.unlocked ? u.icon : '🔒'),
                h('div', { className: 'wu-bond-unlock-body' },
                  h('b', null, u.label),
                  h('span', null, u.unlocked ? u.desc : `还需要 ${u.hint}`),
                  u.unlocked ? null : h('div', { className: 'wu-bond-bar is-sm' },
                    h('div', { className: 'wu-bond-fill', style: { width: `${Math.round(u.ratio * 100)}%` } })))))),

            bond.bond.log && bond.bond.log.length
              ? h('div', { className: 'wu-bond-log' },
                  h('div', { className: 'wu-bond-sub' }, '最近发生的事'),
                  bond.bond.log.slice(0, 6).map((it, i) => h('div', {
                    key: String(it.at) + '-' + i,
                    className: 'wu-bond-log-item',
                  },
                    h('em', null, new Date(it.at).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })),
                    h('span', null, it.note || it.action))))
              : null)
          : null,

        h(Card, { title: '她现在', badge: manual ? '手动锁定' : '跟随状态' },
          h('div', { className: 'wu-her-picker' },
            MANUAL_OPTIONS.map((o) => h('button', {
              key: o.id || 'auto',
              type: 'button',
              className: `wu-her-pick ${manual === o.id ? 'on' : ''}`,
              onClick: () => setManual(o.id),
            }, o.label))),
          h('p', { className: 'wu-her-note' },
            manual
              ? '你手动锁定了这张。切「自动」她会跟着自己的状态换表情。'
              : '她在按自己的状态换表情——情欲高会换、绷紧了会换、累了也会换。')),

        /* v2.51 记忆：她记得你说过的事 */
        mem
          ? h(Card, {
              title: '她记得的事',
              badge: `${mem.stats ? mem.stats.total : 0} 条`,
            },
            h('p', { className: 'wu-mem-note' },
              '她说的话里会偶尔提起这些。记得越多，她越像认识你很久的人。'),
            h('div', { className: 'wu-mem-add' },
              h('input', {
                type: 'text',
                className: 'wu-mem-input',
                placeholder: '教她记一件事（例：我不喜欢被叫小名）',
                maxLength: 60,
                value: memInput,
                onChange: (e) => setMemInput(e.target.value),
                onKeyDown: (e) => { if (e.key === 'Enter') addMemory(); },
              }),
              h('button', {
                type: 'button', className: 'wu-mem-save',
                disabled: memBusy || !memInput.trim(),
                onClick: addMemory,
              }, memBusy ? '…' : '记住'),
              mem.stats && mem.stats.total > 0
                ? h('button', {
                    type: 'button', className: 'wu-mem-clear',
                    disabled: memBusy,
                    onClick: clearMemory,
                  }, '清空')
                : null),
            mem.memories && mem.memories.length
              ? h('div', { className: 'wu-mem-list' },
                  mem.memories.slice(0, 20).map((m, i) => h('div', {
                    key: String(m.at) + '-' + i,
                    className: `wu-mem-item kind-${m.kind}`,
                  },
                    h('em', null, new Date(m.at).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' })),
                    h('span', null, m.say || m.text),
                    m.hits > 0 ? h('b', null, `提过${m.hits}次`) : null)))
              : h('p', { className: 'wu-mem-empty' }, '还没记住什么。跟她多聊几句，或者在上面教她一件。'))
          : null,

        h(Card, { title: '说明', badge: '非 Live2D' },
          h('div', { className: 'wu-her-about' },
            h('p', null, '这是**静态立绘 + 程序化动画**，不是 Live2D。'),
            h('p', null,
              '做法上叠了五层：呼吸（整体缩放 + 位移的正弦波）、摇摆（躯干低频旋转）、眨眼（随机间隔的眼皮遮罩）、视线（鼠标位置驱动的视差位移）、扫光（材质感）。'),
            h('p', null,
              '真正的 Live2D 需要 .moc3 模型文件与 Cubism SDK 授权，模型必须在 Cubism Editor 里手工绑定，代码无法凭空生成。如果你以后有自己的模型，这里可以换成真正的 Cubism 渲染。')))));
    }

    function PanelIcon({ size = 20 }) {
      return h('svg', {
        viewBox: '0 0 32 32',
        width: size,
        height: size,
        style: { display: 'block' },
        className: 'wu-panel-icon',
        'aria-hidden': true,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      },
        h('path', { d: 'M16 5.5c-3.6 0-5.4 2.4-5.4 5.4 0 1.8.7 3.1 1.9 4.2l-2.4 2.3c1.7 2.4 3.6 3.6 5.9 3.6s4.2-1.2 5.9-3.6l-2.4-2.3c1.2-1.1 1.9-2.4 1.9-4.2 0-3-1.8-5.4-5.4-5.4z' }),
        h('circle', { cx: '16', cy: '11.4', r: '1.9', fill: 'currentColor', stroke: 'none' }),
        h('path', { d: 'M14.6 21.4c.6 1.6 1.2 2.8 1.4 4 .2-1.2.8-2.4 1.4-4' }),
        h('path', { d: 'M9.4 10.2c-1.5-.8-3 .6-2.6 2.1.3 1.4 1.9 1.7 2.9 1' }),
        h('path', { d: 'M22.6 10.2c1.5-.8 3 .6 2.6 2.1-.3 1.4-1.9 1.7-2.9 1' }),
        h('circle', { cx: '6.4', cy: '13.2', r: '1.6', fill: 'currentColor', stroke: 'none', opacity: 0.75 }),
        h('circle', { cx: '25.6', cy: '13.2', r: '1.6', fill: 'currentColor', stroke: 'none', opacity: 0.75 }));
    }

    /* ------------------------------------------------------------ 样式 */

