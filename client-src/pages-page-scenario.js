    function ScenarioPage({ view }) {
      const [hist, setHist] = useState(() => {
        const h0 = view && Array.isArray(view.scenarioHistory) ? view.scenarioHistory : [];
        return h0.slice().reverse();
      });
      const [showAll, setShowAll] = useState(false);

      useEffect(() => {
        (async () => {
          try {
            const d = await apiGet('/scenario/history');
            if (d && d.ok && Array.isArray(d.items)) setHist(d.items);
          } catch (_) { /* 拿不到就用 view 里的 */ }
        })();
      }, []);

      const total = hist.length;
      const byGrade = hist.reduce((acc, x) => {
        const g = (x && x.grade) || '?';
        acc[g] = (acc[g] || 0) + 1;
        return acc;
      }, {});
      const GRADE_ORDER = ['S', 'A', 'B', 'C', 'D'];
      const best = GRADE_ORDER.find((g) => byGrade[g]) || null;
      const shown = showAll ? hist : hist.slice(0, 6);

      const fmtDate = (ms) => {
        try {
          const d = new Date(Number(ms) || 0);
          const p = (n) => String(n).padStart(2, '0');
          return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
        } catch (_) { return '—'; }
      };

      const gradeTone = (g) => (g === 'S' || g === 'A' ? 'is-win'
        : g === 'D' ? 'is-lose' : 'is-mid');

      return h('div', { className: 'wu-page wu-page-stack' },
        h(PageHeader, {
          icon: '🎬',
          title: '情景剧',
          subtitle: '六段情景、每轮一个决策点。读过对应知识，选对了收益翻倍。',
          tip: total ? `已体验 ${total} 场` : '还没开始',
        }),

        total
          ? h(Card, { title: '战绩', badge: best ? `最好 ${best}` : '' },
              h('div', { className: 'wu-sc-stats' },
                h('div', { className: 'wu-sc-stat' },
                  h('strong', null, String(total)),
                  h('span', null, '总场次')),
                GRADE_ORDER.map((g) => h('div', {
                  key: g, className: `wu-sc-stat ${byGrade[g] ? 'is-on' : 'is-off'}`,
                },
                  h('strong', null, byGrade[g] ? String(byGrade[g]) : '—'),
                  h('span', null, `${g} 级`)))))
          : null,

        total
          ? h(Card, { title: '回顾', badge: `${total} 条` },
              h('div', { className: 'wu-sc-hist' },
                shown.map((x, i) => h('div', {
                  key: String((x && x.at) || i) + '-' + i,
                  className: `wu-sc-hist-item ${gradeTone(x && x.grade)}`,
                },
                  h('div', { className: 'wu-sc-hist-head' },
                    h('b', null, (x && x.title) || '—'),
                    /* v2.40 氛围徽章：这场是什么基调 */
                    (x && x.moodLabel)
                      ? h('span', { className: 'wu-sc-hist-mood' }, `🌡 ${x.moodLabel}`) : null,
                    h('span', { className: 'wu-sc-hist-grade' }, (x && x.grade) || '?'),
                    h('em', null, fmtDate(x && x.at))),
                  h('p', { className: 'wu-sc-hist-end' }, (x && x.label) || ''),
                  h('div', { className: 'wu-sc-hist-meta' },
                    h('span', null, `温暖 ${(x && x.warm) || 0}`),
                    h('span', null, `质量 ${(x && x.quality) || 0}`),
                    h('span', null, `认知 ${(x && x.truth) || 0}`),
                    h('span', null, `安全 ${(x && x.safety) || 0}`),
                    x && x.boosts ? h('span', { className: 'is-boost' }, `📖 ×${x.boosts}`) : null,
                    /* v2.39 三库留痕：这场用过几个姿势、几件道具、体力掉多少 */
                    (x && Array.isArray(x.poses) && x.poses.length)
                      ? h('span', null, `🧘 ×${x.poses.length}`) : null,
                    (x && Array.isArray(x.props) && x.props.length)
                      ? h('span', null, `✨ ×${x.props.length}`) : null,
                    (x && x.fatigue) ? h('span', null, `体力 -${Math.round(x.fatigue)}`) : null,
                    (x && x.twistsHit) ? h('span', null, `⚡ ×${x.twistsHit}`) : null,
                    h('span', null, `+${(x && x.tokens) || 0}`))))),
              hist.length > 6
                ? h('button', {
                    type: 'button', className: 'wu-sc-more',
                    onClick: () => setShowAll((v) => !v),
                  }, showAll ? '收起' : `展开全部 ${hist.length} 条`)
                : null)
          : h(Card, { title: '回顾' },
              h('p', { className: 'wu-hint' }, '还没有玩过。下面挑一个开始，结局会记在这里。')),

        h(Card, { title: '开始一场', badge: '知识 · 姿势 · 道具 三库互通' },
          h(ScenarioGame, { view })));
    }

