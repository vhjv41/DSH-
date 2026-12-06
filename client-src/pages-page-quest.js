    function QuestPage({ view }) {
      const [data, setData] = useState(null);
      const [busy, setBusy] = useState(false);
      const [msg, setMsg] = useState('');

      const load = async () => {
        try {
          const r = await apiGet('/quests');
          if (r && r.ok) setData(r);
        } catch (_) { /* ignore */ }
      };

      useEffect(() => { load(); }, []);

      const claim = async () => {
        if (busy) return;
        setBusy(true); setMsg('');
        try {
          const r = await apiPost('/quests/claim', {});
          if (r && r.ok) {
            setData(r);
            setMsg(`✓ 领取了 ${r.gained} 代币`);
          } else {
            setMsg(r && r.message ? r.message : '没有可领取的');
          }
        } catch (_) { setMsg('领取失败'); }
        setBusy(false);
      };

      const buy = async (item) => {
        if (busy) return;
        setBusy(true); setMsg('');
        try {
          const r = await apiPost('/quests/shop', { id: item.id });
          if (r && r.ok) {
            setData(r);
            setMsg(`✓ 已兑换「${item.label}」`);
          } else {
            setMsg(r && r.message ? r.message : '兑换失败');
          }
        } catch (_) { setMsg('兑换失败'); }
        setBusy(false);
      };

      /* v2.17 呵护清单打勾 */
      const toggleCare = async (item) => {
        if (busy) return;
        setBusy(true);
        try {
          const r = await apiPost('/quests/care', { id: item.id });
          if (r && r.ok) setData(r);
        } catch (_) { /* ignore */ }
        setBusy(false);
      };

      if (!data) {
        return h('div', { className: 'wu-quests' },
        h(PageHeader, {
          icon: '✅',
          title: '任务与呵护',
          subtitle: '挑战任务给代币，呵护清单只提醒。读知识也会推进关系。',
        }),
          h(Card, { title: '每日任务' }, h('p', { className: 'wu-hint' }, '加载中…')));
      }

      const quests = data.quests || [];
      const tokens = data.tokens || 0;
      const pending = data.pendingTokens || 0;

      return h('div', { className: 'wu-quests' },
        /* v2.23 修：页头原来只加在「加载中」分支，数据到了就消失。补到主 return。 */
        h(PageHeader, {
          icon: '✅',
          title: '任务与呵护',
          subtitle: '挑战任务给代币，呵护清单只提醒。读知识也会推进关系。',
          tip: `${tokens} 代币`,
        }),
        /* 顶部：代币 + 领取 */
        h('div', { className: 'wu-quest-hero' },
          h('div', { className: 'wu-quest-token' },
            h('span', null, '代币'),
            h('b', null, tokens)),
          h('div', { className: 'wu-quest-hero-right' },
            pending > 0
              ? h('button', {
                  type: 'button',
                  className: 'wu-quest-claim',
                  disabled: busy,
                  onClick: claim,
                }, busy ? '领取中…' : `领取 ${pending} 代币`)
              : h('span', { className: 'wu-quest-doneall' },
                  quests.every((q) => q.done) ? '✓ 今天全做完了' : '完成任务攒代币'))),

        msg ? h('p', { className: 'wu-quest-msg' }, msg) : null,

        /* v2.17 每日呵护清单 —— 备忘录式，不计分，只打勾 */
        (data.care && data.care.length)
          ? h(Card, { title: '今日呵护', badge: `${data.careDoneCount || 0} / ${data.care.length}` },
              h('p', { className: 'wu-hint' }, '不是任务，只是提醒。做了就打个勾。'),
              h('div', { className: 'wu-care-list' },
                data.care.map((c) => h('button', {
                  key: c.id,
                  type: 'button',
                  className: `wu-care-item ${c.done ? 'is-done' : ''}`,
                  disabled: busy,
                  onClick: () => toggleCare(c),
                },
                  h('span', { className: 'wu-care-check' }, c.done ? '✓' : ''),
                  h('div', { className: 'wu-care-body' },
                    h('strong', null, c.label),
                    h('em', null, c.hint)),
                  h('i', {
                    className: `wu-care-side is-${c.side}`,
                  }, c.side === 'her' ? '给她' : c.side === 'me' ? '给自己' : '一起')))))
          : null,

        /* 任务列表 */
        h(Card, { title: '今日任务', badge: `${quests.filter((q) => q.done).length} / ${quests.length}` },
          h('p', { className: 'wu-hint' }, `今天的三个任务（${data.dayKey}）。每天零点换新的。`),
          h('div', { className: 'wu-quest-list' },
            quests.map((q) => h('div', {
              key: q.id,
              className: `wu-quest-item ${q.done ? 'is-done' : ''} ${q.claimed ? 'is-claimed' : ''}`,
            },
              h('div', { className: 'wu-quest-item-head' },
                h('span', { className: `wu-quest-kind kind-${q.kind}` }, q.kind),
                h('strong', null, q.label),
                h('em', null, q.claimed ? '已领' : (q.done ? '✓ 可领' : `+${q.reward}`))),
              h('p', { className: 'wu-quest-hint' }, q.hint),
              h('div', { className: 'wu-quest-bar' },
                h('i', { style: { width: `${q.percent}%` } })),
              h('div', { className: 'wu-quest-meta' },
                h('span', null, q.done ? '已完成' : `进度 ${q.percent}%`),
                h('span', null, `${q.current} / ${q.target}`)))))
        ),

        /* 代币商店 */
        h(Card, { title: '代币兑换', badge: `${(data.shop || []).length} 项` },
          h('p', { className: 'wu-hint' }, '代币是永久累积的，花掉就没了。'),
          h('div', { className: 'wu-shop-grid' },
            (data.shop || []).map((it) => h('button', {
              key: it.id,
              type: 'button',
              className: `wu-shop-item ${tokens < it.cost ? 'is-poor' : ''}`,
              disabled: busy || tokens < it.cost,
              onClick: () => buy(it),
            },
              h('b', null, it.label),
              h('em', null, `${it.cost} 代币`),
              h('p', null, it.desc))))));
    }

    function Page() {
      const { view, error } = useWhaleState();
      const { health: modelHealth, refresh: refreshModelHealth } = useModelHealth();  // v3.1 模型预检横幅
      const [tab, setTab] = useState(loadLastTab);
      const liveTask = useLiveTask();   // v2.3 跨页进行中提示

      /* v2.53 导航分组折叠状态。
       * 存 Set 的字符串数组，默认全部展开（第一次用不会被折叠搞晕）。 */
      const [navCollapsed, setNavCollapsed] = useState(() => {
        try {
          const raw = localStorage.getItem(NAV_COLLAPSE_KEY);
          const arr = raw ? JSON.parse(raw) : [];
          return new Set(Array.isArray(arr) ? arr : []);
        } catch (_) { return new Set(); }
      });
      const toggleNavGroup = (gk) => {
        setNavCollapsed((prev) => {
          const next = new Set(prev);
          if (next.has(gk)) next.delete(gk); else next.add(gk);
          try { localStorage.setItem(NAV_COLLAPSE_KEY, JSON.stringify([...next])); } catch (_) { /* 忽略 */ }
          return next;
        });
      };

      /* v2.7 三列可拖拽调宽 —— 像软件窗口边框一样拉动。
       * navW / sideW 是左右两列的像素宽，main 自动吃剩余空间。
       * 双击分隔条重置为默认值。宽度持久化到 localStorage。 */
      const COLS_KEY = 'wu_cols_v1';
      const COL_DEFAULT = { nav: 190, side: 320 };
      const COL_MIN = { nav: 120, side: 180 };
      const COL_MAX = { nav: 420, side: 640 };
      const [cols, setCols] = useState(() => {
        try {
          const raw = localStorage.getItem(COLS_KEY);
          const o = raw ? JSON.parse(raw) : null;
          return {
            nav: Number.isFinite(o && o.nav) ? Math.max(COL_MIN.nav, Math.min(COL_MAX.nav, o.nav)) : COL_DEFAULT.nav,
            side: Number.isFinite(o && o.side) ? Math.max(COL_MIN.side, Math.min(COL_MAX.side, o.side)) : COL_DEFAULT.side,
          };
        } catch (_) { return { ...COL_DEFAULT }; }
      });
      const [colDrag, setColDrag] = useState('');   // '' | 'nav' | 'side'
      const colDragRef = useRef(null);
      const gridRef = useRef(null);

      const saveCols = (next) => {
        setCols(next);
        try { localStorage.setItem(COLS_KEY, JSON.stringify(next)); } catch (_) { /* ignore */ }
      };

      const startColDrag = (which) => (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        const rect = gridRef.current ? gridRef.current.getBoundingClientRect() : null;
        colDragRef.current = {
          which,
          startX: event.clientX,
          startNav: cols.nav,
          startSide: cols.side,
          gridW: rect ? rect.width : 0,
        };
        setColDrag(which);
      };

      useEffect(() => {
        if (!colDrag) return undefined;
        const onMove = (ev) => {
          const d = colDragRef.current;
          if (!d) return;
          const dx = ev.clientX - d.startX;
          if (d.which === 'nav') {
            // 拉左边分隔条：向右 → nav 变宽
            const next = Math.max(COL_MIN.nav, Math.min(COL_MAX.nav, d.startNav + dx));
            setCols((cur) => ({ ...cur, nav: next }));
          } else if (d.which === 'side') {
            // 拉右边分隔条：向左 → side 变宽（dx 为负时变宽）
            const next = Math.max(COL_MIN.side, Math.min(COL_MAX.side, d.startSide - dx));
            setCols((cur) => ({ ...cur, side: next }));
          }
        };
        const onUp = () => {
          colDragRef.current = null;
          setColDrag('');
          // 松手才持久化，拖动过程不写盘
          setCols((cur) => {
            try { localStorage.setItem(COLS_KEY, JSON.stringify(cur)); } catch (_) { /* ignore */ }
            return cur;
          });
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        document.body.style.cursor = colDrag === 'nav' || colDrag === 'side' ? 'col-resize' : '';
        document.body.style.userSelect = 'none';
        return () => {
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
          document.body.style.cursor = '';
          document.body.style.userSelect = '';
        };
      }, [colDrag]);

      const resetCols = () => saveCols({ ...COL_DEFAULT });

      const [greeting, setGreeting] = useState(null);
      const [levelUp, setLevelUp] = useState(null);
      const [busy, setBusy] = useState(false);
      const [tip, setTip] = useState(null);
      // 侧边栏面板布局:顺序 + 高度,持久化到 localStorage
      const [layout, setLayout] = useState(() => loadNavLayout(NAV_PANELS));
      const [toasts, setToasts] = useState([]);
      const [proactive, setProactive] = useState(null);
      const [images, setImages] = useState([]);
      const [imagesError, setImagesError] = useState(false);
      const notifyRef = useRef(null);
      const didSoulInitRef = useRef(false);
      // 形象库:一次性加载,失败只标记错误、不影响其它功能
      useEffect(() => {
        let alive = true;
        apiGet('/images').then((data) => {
          if (!alive) return;
          setImages(data && Array.isArray(data.images) ? data.images : []);
          setImagesError(false);
        }).catch(() => { if (alive) setImagesError(true); });
        return () => { alive = false; };
      }, []);
      // 主动消息轮询:每 10 秒拉一次未读消息,取第一条展示
      // v2.1：**不再立即 ack**。以前拉到手就标已读，等于她的话刚弹出来就消失了，
      // 你连看她说什么的机会都没有，更别说回应。现在留着未读，等用户在气泡里
      // 选完回应（或点 × 关闭）时才 ack，她才真的「收到你的回应」。
      useEffect(() => {
        let alive = true;
        let inFlight = false;
        const poll = async () => {
          if (inFlight) return;
          inFlight = true;
          try {
            const d = await apiGet('/proactive');
            if (!alive) return;
            const item = d && Array.isArray(d.items) && d.items.length ? d.items[0] : null;
            if (item) {
              // 已在展示同一条就不重置，避免打断用户正在点的选项
              setProactive((cur) => (cur && cur.id === item.id ? cur : item));
            }
          } catch (_) {
            // 轮询失败静默重试
          } finally {
            inFlight = false;
          }
        };
        poll();
        const timer = setInterval(poll, 10000);
        return () => { alive = false; clearInterval(timer); };
      }, []);
      // 回归检测:按离开时长给不同问候;升级检测:等级比上次记录高就全屏庆祝
      // view 是异步加载的(初始 null),必须等它首次非空才检测;用 ref 守卫保证只跑一次,
      // 避免 2.5s 轮询每次都把 lastSeen 覆盖成当前时间、反复弹窗。
      useEffect(() => {
        if (!view || didSoulInitRef.current) return;
        didSoulInitRef.current = true;
        const last = loadLastSeen();
        if (last > 0) {
          const info = greetingFor(Date.now() - last);
          if (info) setGreeting(info);
        }
        saveLastSeen();
        const lv = view.level ? view.level.level : 1;
        const seen = loadSeenLevel();
        if (seen > 0 && lv > seen && view.level) {
          setLevelUp(levelUpText(lv, view.level.title));
        }
        saveSeenLevel(lv);
      }, [view]);
      // 记住当前页签
      useEffect(() => { saveLastTab(tab); }, [tab]);
      // 灵魂卡的动作按钮 → 切页签
      const soulAction = (action) => {
        const map = { chat: 'chat', stats: 'stats', settings: 'settings', play: 'player', preview: 'quick', valve: 'valve' };
        if (map[action]) setTab(map[action]);
      };
      const milestoneSig = view ? (view.milestones || []).filter((m) => m.lit).map((m) => m.key).join(',') : '';
      useEffect(() => {
        if (!view) return;
        const sig = { climax: view.climaxCount, lit: milestoneSig };
        const prev = notifyRef.current;
        notifyRef.current = sig;
        if (!prev) return;
        const next = [];
        if (sig.climax > prev.climax) {
          next.push({ id: `climax-${sig.climax}-${Date.now()}`, icon: '✦', title: '高潮达成', text: `第 ${sig.climax} 次 · 痉挛 ${view.spasmCount || 0} 次` });
        }
        const prevKeys = new Set(prev.lit ? prev.lit.split(',').filter(Boolean) : []);
        for (const m of (view.milestones || [])) {
          if (m.lit && !prevKeys.has(m.key)) next.push({ id: `ms-${m.key}`, icon: '★', title: '里程碑达成', text: m.label });
        }
        if (next.length) setToasts((cur) => [...cur, ...next].slice(-4));
      }, [view ? view.climaxCount : 0, milestoneSig]);

      const updateLayout = (next) => {
        setLayout(next);
        saveNavLayout(next);
      };

      const reorderPanel = (from, to) => {
        const order = [...layout.order];
        if (from < 0 || from >= order.length || to < 0 || to >= order.length) return;
        const [moved] = order.splice(from, 1);
        order.splice(to, 0, moved);
        updateLayout({ ...layout, order });
      };

      const resizePanel = (key, height) => {
        updateLayout({ ...layout, heights: { ...layout.heights, [key]: height } });
      };

      // 侧边栏里的快捷动作:直接触发一次高潮、让优菈念出来
      const previewOnce = async () => {
        setBusy(true);
        setTip(null);
        try {
          await apiPost('/preview', {});
          setTip('已触发一次高潮');
        } catch (err) {
          setTip(`预览失败:${err && err.message ? err.message : err}`);
        } finally {
          setBusy(false);
        }
      };

      /* v2.8 外观主题 —— 3 套预设 + 调色盘覆盖，全部持久化 */
      const [themeKey, setThemeKey] = useState(loadTheme);
      const [palette, setPalette] = useState(loadPalette);
      const themeVars = themeStyleFull(themeKey, palette);
      const applyTheme = (key) => { setThemeKey(key); saveTheme(key); };
      const applyPalette = (next) => { setPalette(next); savePalette(next); };
      const resetPalette = () => { setPalette({}); savePalette({}); };

      const style = h('style', { key: 'wu-style' }, CSS);

      if (!view) {
        return h('div', { className: 'wu-root', style: themeVars }, style,
          h('div', { className: 'wu-loading' },
            h('div', { className: 'wu-loading-ring' }),
            h('p', null, error ? `未连上优菈:${error}` : '正在连线次元生殖腔体…'),
            h('p', { className: 'wu-hint' }, 'Host 半需要 webServer 服务;/api/whale-utero/state 是它的数据口。')));
      }

      return h('div', { className: 'wu-root', 'data-theme': themeKey, style: themeVars }, style,
        h(GreetingBanner, { info: greeting, onClose: () => setGreeting(null) }),
        h(LevelUpOverlay, { info: levelUp, onClose: () => setLevelUp(null) }),
        h(ProactiveBubble, {
          item: proactive,
          // v2.1：关闭也走 ack（不带 choice = 只是「我知道了」，不施加任何后果）
          onClose: () => {
            const cur = proactive;
            setProactive(null);
            if (cur && cur.id) apiPost('/proactive/ack', { id: cur.id }).catch(() => {});
          },
        }),
        h('div', { className: 'wu-toasts' }, toasts.map((item) => h(Toast, {
          key: item.id,
          item,
          onDone: () => setToasts((cur) => cur.filter((t) => t.id !== item.id)),
        }))),

        /* v2.3 跨页进行中悬浮条 —— 只在不在对应页面时显示 */
        liveTask && tab !== (liveTask.tab || liveTask.kind)
          ? h(LiveTaskBar, {
              task: liveTask,
              onJump: () => setTab(liveTask.tab || liveTask.kind),
            })
          : null,
        h('header', { className: 'wu-top' },
          h('div', { className: 'wu-title' },
            h('h1', null, '心生AI'),
            h('p', null, '你的每一次靠近,都是她积累幸福的理由。')),
          h('div', { className: 'wu-chips' },
            h('span', { className: 'wu-chip wu-chip-ver', title: '看到这个标记说明新代码已加载' }, view.settings && view.settings.versionTag ? view.settings.versionTag : 'dev'),
            h('span', { className: 'wu-chip' }, `高潮 ${view.climaxCount} 次`),
            h('span', { className: 'wu-chip' }, `储量 ${Math.round(view.poolPercent)}%`),
            h('span', { className: `wu-chip ${view.tensionRatio >= 1.6 ? 'wu-chip-bad' : ''}` }, `R ${view.tensionRatio} · ${view.tensionStage ? view.tensionStage.label : '—'}`),
            view.valveLocked ? h('span', { className: 'wu-chip wu-chip-bad' }, '蓄压中') : null,
            view.inRefractory ? h('span', { className: 'wu-chip wu-chip-bad' }, '不应期') : null,
            h('span', { className: 'wu-chip' }, view.episode.active ? '计量中' : '待机'),
            error ? h('span', { className: 'wu-chip wu-chip-bad' }, '连接波动') : null)),

        /* v3.1 模型连通预检横幅：常驻顶部，搬家/端口失效一眼可见 */
        h(ModelHealthBanner, { health: modelHealth, onRetry: refreshModelHealth }),

        h('div', {
          className: `wu-grid ${colDrag ? 'is-col-dragging' : ''}`,
          ref: gridRef,
        },
          h('nav', {
            className: 'wu-nav',
            'aria-label': '心生AI导航',
            style: { flexBasis: `${cols.nav}px` },
          },
            /* v2.53 分组渲染
             * 关键 UX：**当前所在的分组永远强制展开**，
             * 否则用户切到一个折叠组里的 tab 后，看不见自己在哪。 */
            (() => {
              const byKey = new Map(TABS.map((t) => [t.key, t]));
              const grouped = new Set();
              const groups = NAV_GROUPS.map((g) => {
                const items = g.tabs.map((k) => byKey.get(k)).filter(Boolean);
                items.forEach((it) => grouped.add(it.key));
                return { ...g, items };
              });
              /* 兜底：没分到组的 tab 进「其它」，防止新增 tab 时漏掉 */
              const rest = TABS.filter((t) => !grouped.has(t.key));
              if (rest.length) groups.push({ key: 'other', label: '其它', icon: '·', items: rest });

              return groups.map((g) => {
                const hasActive = g.items.some((it) => it.key === tab);
                const collapsed = navCollapsed.has(g.key) && !hasActive;
                return h('div', {
                  key: g.key,
                  className: `wu-nav-group ${collapsed ? 'is-collapsed' : ''} ${hasActive ? 'has-active' : ''}`,
                },
                  h('button', {
                    type: 'button',
                    className: 'wu-nav-group-head',
                    onClick: () => toggleNavGroup(g.key),
                    'aria-expanded': !collapsed,
                    title: `${collapsed ? '展开' : '收起'}${g.label}`,
                  },
                    h('span', { className: 'wu-nav-group-icon' }, g.icon),
                    h('span', { className: 'wu-nav-group-label' }, g.label),
                    h('span', { className: 'wu-nav-group-arrow' }, collapsed ? '▸' : '▾')),
                  h('div', { className: 'wu-nav-group-body' },
                    g.items.map((item) => h('button', {
                      key: item.key,
                      type: 'button',
                      className: `wu-nav-item ${tab === item.key ? 'is-active' : ''}`,
                      onClick: () => setTab(item.key),
                      'aria-current': tab === item.key ? 'page' : undefined,
                    }, h(NavIcon, { d: item.icon, size: 17 }), h('span', { className: 'wu-nav-label' }, item.label)))));
              });
            })()),

          /* v2.7 左分隔条 —— 拖动调 nav 宽度，双击重置 */
          h('div', {
            className: `wu-splitter ${colDrag === 'nav' ? 'is-active' : ''}`,
            role: 'separator',
            'aria-orientation': 'vertical',
            title: '拖动调整左侧栏宽度，双击重置',
            onMouseDown: startColDrag('nav'),
            onDoubleClick: resetCols,
          }),
          /* v2.5.1 修复：这里原来多了一个 `),`，把 wu-grid 提前闭合，
           * 导致 wu-main 跑到 grid 外面被挤成窄条（主人截图反馈）。 */
          h('div', { className: 'wu-main' },
            tab === 'overview' ? h(Overview, { view, onAction: soulAction, images, imagesError }) : null,
            tab === 'real' ? h(RealGatePanel, { view }) : null,
            /* v2.23 页头统一：内联 tab 页也走 PageHeader（压阀页有独立 ValvePanel，
             * 组件内部的 Card 标题保留；这里只在 tab 层补页头，不动 ValvePanel 结构）。 */
            tab === 'valve' ? h('div', { className: 'wu-page wu-page-stack' },
              h(PageHeader, {
                icon: '🔻',
                title: '压阀与释放',
                subtitle: '三层欲望叠出来的压力，按住蓄力才能泄。',
                tip: view.valveLocked ? '蓄压中' : '在线',
              }),
              h(Card, { title: '压阀 · 释放通道', badge: view.valveLocked ? '蓄压中' : '在线', className: 'wu-valve-card' },
                h(ValvePanel, { view }))) : null,
            tab === 'fuck' ? h(FuckPage, { view }) : null,
            tab === 'care' ? h(CarePage, { view }) : null,
            tab === 'chat' ? h(ChatPanel, { view }) : null,
            tab === 'records' ? h(RecordsPage, { view }) : null,
            tab === 'memory' ? h(MemoryPage, { view }) : null,
            tab === 'knowledge' ? h(KnowledgePage, { view }) : null,
            tab === 'weapon' ? h(WeaponPage, { view }) : null,
            tab === 'her' ? h(HerLivePage, { view, images }) : null,
            tab === 'props' ? h(PropsPage, { view }) : null,
            tab === 'game' ? h(GamePage, { view }) : null,
            /* v2.37 情景剧独立页 */
            tab === 'scenario' ? h(ScenarioPage, { view }) : null,
            tab === 'relation' ? h(RelationPage, { view }) : null,
            tab === 'quests' ? h(QuestPage, { view }) : null,
            tab === 'appearance' ? h(AppearancePage, {
              view,
              themeKey,
              palette,
              onTheme: applyTheme,
              onPalette: applyPalette,
              onResetTheme: resetPalette,
            }) : null,
            tab === 'settings' ? h(SettingsPanel, {
              view,
              themeKey,
              palette,
              onTheme: applyTheme,
              onPalette: applyPalette,
              onResetTheme: resetPalette,
            }) : null,
            tab === 'player' ? h('div', { className: 'wu-page wu-page-stack' },
              h(PageHeader, {
                icon: '🔊',
                title: '语音播放器',
                subtitle: '当前音色的一条试听，情绪会跟着她的状态走。',
                tip: view.voice ? view.voice.emotionLabel : '实时',
              }),
              h(Card, { title: '语音播放器', badge: view.voice ? view.voice.emotionLabel : '实时' },
                h(VoicePlayer, { view }))) : null,
            tab === 'stats' ? h('div', { className: 'wu-page wu-page-stack' },
              h(PageHeader, {
                icon: '📊',
                title: '状态仪表盘',
                subtitle: '24 项实时生理与情绪指标，一路看下来就知道她现在什么状态。',
                tip: '实时',
              }),
              h(Card, { title: '状态仪表盘', badge: '实时' },
              h('div', { className: 'wu-main-stats' },               [
                ['亲密等级', view.level ? `Lv.${view.level.level} ${view.level.title}` : '—'],
                ['语音情感', view.voice ? view.voice.emotionLabel : '—'],
                ['情欲', view.arousalStage ? view.arousalStage.label : '—'],
                ['性压抑', view.repressionStage ? view.repressionStage.label : '—'],
                ['张力比 R', view.tensionRatio != null ? `${view.tensionRatio} · ${view.tensionStage ? view.tensionStage.label : '—'}` : '—'],
                ['积压张力', view.tension != null ? `${Math.round(view.tension)} / 100` : '—'],
                ['不应期', view.inRefractory ? fmtDuration(view.refractoryRemainingMs) : '无'],
                ['蓄压阀', view.valveLocked ? '锁定中' : '开放'],
                ['子宫', view.uterus ? view.uterus.label : '—'],
                ['储量', `${Math.round(view.poolPercent)}%`],
                ['高潮', `${view.climaxCount} 次`],
                ['里程碑', `${view.milestones ? view.milestones.filter((m) => m.lit).length : 0} / ${view.milestones ? view.milestones.length : 0}`],
                ['发情期', view.season && view.season.active ? '进行中' : '休止'],
                ['生理期', view.cycle && view.cycle.enabled ? view.cycle.phase.label : '未启用'],
                ['心跳', view.heartbeat ? `${Math.round(view.heartbeat)} bpm` : '—'],
                ['呼吸', view.breathRate ? `${Math.round(view.breathRate)} 次/分` : '—'],
                ['肿胀', view.swelling != null ? `${Math.round(view.swelling)}%` : '—'],
                ['体感', view.temperature != null ? `${Math.round(view.temperature)}%` : '—'],
                ['余韵', view.afterglow != null ? `${Math.round(view.afterglow)}%` : '—'],
                ['润滑', view.lubrication != null ? `${Math.round(view.lubrication)}%` : '—'],
                ['分泌', view.secretionMl != null ? `${view.secretionMl} ml` : '—'],
                ['透支', view.exhaustion != null ? `${Math.round(view.exhaustion)}%` : '—'],
                ['紧致', view.tightness != null ? `${Math.round(view.tightness)}%` : '—'],
                ['痉挛', view.spasmCount != null ? `${view.spasmCount} 次` : '—'],
              ].map(([label, value]) => h('div', { className: 'wu-nav-stat', key: label },
                h('span', null, label),
                h('strong', null, value)))))) : null,
            /* v2.17 快捷操作已合并到设置页，这里不再单独出页 */
            null),

          /* v2.7 右分隔条 —— 拖动调 side 宽度，双击重置 */
          h('div', {
            className: `wu-splitter ${colDrag === 'side' ? 'is-active' : ''}`,
            role: 'separator',
            'aria-orientation': 'vertical',
            title: '拖动调整右侧栏宽度，双击重置',
            onMouseDown: startColDrag('side'),
            onDoubleClick: resetCols,
          }),

          h('aside', {
            className: 'wu-side',
            style: { flexBasis: `${cols.side}px` },
          }, h(EventFeed, { view }))));
    }

    /* 性知识科普库 v5.0 —— 247 条 / 19 分类（科普90 + 典籍97 + 姿势60）
     * 数据全部内嵌在本文件的 KB_DATA 里，零网络请求、零外部依赖。
     * v2.0 收口：lib/knowledge-data.js、lib/poseknowledge.js、
     * lib/sexknowledge.js、lib/sexclassics*.js 已全部移除 —— 这里就是唯一真源。 */
