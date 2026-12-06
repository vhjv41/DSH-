    function RecordsPage({ view }) {
      const [tab, setTab] = useState('trend');
      return h('div', { className: 'wu-records wu-page' },
        /* v2.23：趋势 / 日志是这里的两个子视图，页头只在这里出一份，
         * tip 跟着当前子 tab 走，避免子页面再叠第二个页头。 */
        h(PageHeader, {
          icon: '📜',
          title: '记录',
          subtitle: '七项指标走势 + 每一条事件。看点趋势比看数字直观。',
          tip: tab === 'trend' ? '趋势' : `事件 ${Array.isArray(view.events) ? view.events.length : 0} 条`,
        }),
        /* 顶部：7 指标横条 */
        h('div', { className: 'wu-metrics-row' },
          [
            ['情欲', view.arousal, 'hot'],
            ['储量', view.poolPercent, 'pink'],
            ['饱食', view.fullness, 'orange'],
            ['饥饿', view.hunger, 'purple'],
            ['润滑', view.lubrication, 'cyan'],
            ['透支', view.exhaustion, 'cool'],
            ['压抑', view.repression, 'cool'],
          ].map(([label, val, tone]) =>
            h('div', { key: label, className: 'wu-metric-chip' },
              h('span', null, label),
              h(Meter, { value: val, tone }),
              h('strong', null, Math.round(val))))),

        /* 切换：趋势 / 日志 */
        h('div', { className: 'wu-records-tabs' },
          h('button', {
            className: `wu-records-tab ${tab === 'trend' ? 'on' : ''}`,
            onClick: () => setTab('trend'),
          }, '📈 趋势'),
          h('button', {
            className: `wu-records-tab ${tab === 'log' ? 'on' : ''}`,
            onClick: () => setTab('log'),
          }, `📜 事件日志${Array.isArray(view.events) && view.events.length ? ` (${view.events.length})` : ''}`)),

        tab === 'trend' ? h(TrendPage, { view }) : h(EventLogPage, { view }));
    }

    /* v2.8 事件列表 —— 加侧边滚动条 + 自动滚到底部
     * 主人要「看看之前的事件」，40 条太少 → 后端提到 200 条
     * 滚动条常显（不自动隐藏），有新事件自动滚到底，手动往上翻就暂停自动滚 */
    function EventFeed({ view }) {
      const events = view.events || [];
      const listRef = useRef(null);
      const [autoScroll, setAutoScroll] = useState(true);
      const [unread, setUnread] = useState(0);
      const lastCountRef = useRef(events.length);
      const prevFirstIdRef = useRef(events[0] ? events[0].id : '');

      // 新事件到达：自动滚到底 / 或累计未读数
      useEffect(() => {
        const firstId = events[0] ? events[0].id : '';
        const isNew = firstId && firstId !== prevFirstIdRef.current;
        prevFirstIdRef.current = firstId;

        if (!isNew) { lastCountRef.current = events.length; return; }
        lastCountRef.current = events.length;

        if (autoScroll && listRef.current) {
          listRef.current.scrollTop = 0;   // 列表是倒序（最新在上），滚到顶就是最新
        } else {
          setUnread((n) => n + 1);
        }
      }, [events, autoScroll]);

      // 用户手动滚动：到顶就恢复自动，离开顶就暂停
      const onScroll = () => {
        const el = listRef.current;
        if (!el) return;
        const atTop = el.scrollTop <= 8;
        if (atTop) {
          setAutoScroll(true);
          setUnread(0);
        } else if (autoScroll) {
          setAutoScroll(false);
        }
      };

      const scrollToTop = () => {
        if (listRef.current) listRef.current.scrollTop = 0;
        setAutoScroll(true);
        setUnread(0);
      };

      return h(Card, { title: '近期事件', badge: `${events.length} 条`, className: 'wu-feed' },
        events.length === 0
          ? h('p', { className: 'wu-empty' }, '还没有事件。去和优菈聊聊天,或者点下面的「预览一次」。')
          : h('div', { className: 'wu-feed-scrollbox' },
              h('ul', {
                className: 'wu-events',
                ref: listRef,
                onScroll,
              }, events.map((event) => h(EventRow, { key: event.id, event, poseList: view.poseList }))),
              /* 不在顶部时显示「回到最新」 */
              !autoScroll || unread > 0
                ? h('button', {
                    type: 'button',
                    className: 'wu-feed-jump',
                    onClick: scrollToTop,
                    title: '回到最新',
                  }, unread > 0 ? `↑ ${unread} 条新事件` : '↑ 回到最新')
                : null),
        h('div', { className: 'wu-actions' }, h(PreviewButton, null)));
    }

    function PreviewButton() {
      const [busy, setBusy] = useState(false);
      const preview = async () => {
        setBusy(true);
        try {
          await apiPost('/preview', {});
        } catch {
          /* 轮询会把失败反映到错误提示 */
        } finally {
          setBusy(false);
        }
      };
      return h('button', { type: 'button', className: 'wu-btn', onClick: preview, disabled: busy }, busy ? '生成中…' : '预览一次');
    }

