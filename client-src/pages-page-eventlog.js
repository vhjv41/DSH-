    function EventLogPage({ view }) {
      /* v3.0：轮询只给最近 30 条，记录页要全部 → 进页面时按需拉 /events */
      const { events: fullEvents, total } = useFullEvents(true);
      const events = Array.isArray(fullEvents) && fullEvents.length ? fullEvents : (view.events || []);
      const badge = total > events.length
        ? `累计 ${view.climaxCount} 次高潮 · 共 ${total} 条`
        : `累计 ${view.climaxCount} 次高潮`;
      /* v2.23：TrendPage / EventLogPage 只作为「记录」页的子视图渲染
       * （RecordsPage 的 tab 切换），页头由 RecordsPage 统一提供。
       * 这里再加一个就会叠成两个页头，所以子视图不加页头。 */
      return h('div', { className: 'wu-log-page' },
        h(Card, { title: '事件日志', badge },
          events.length === 0
            ? h('p', { className: 'wu-empty' }, '暂无记录。')
            : h('ul', { className: 'wu-events wu-events-full' },
                events.map((event) => h(EventRow, { key: event.id, event, poseList: view.poseList }))),
          h('div', { className: 'wu-actions' },
            h(PreviewButton, null),
            h('span', { className: 'wu-hint' }, `累计射入 ${view.lifetimeMl} ml · 累计消耗 ${fmtTokens(view.lifetimeTokens)} tokens`))));
    }

