    function RelationPage({ view }) {
      const rel = view.relationship || {};
      const stageOrder = rel.order || 1;
      const affection = (view.mood && view.mood.affection) || 0;
      const climaxCount = view.climaxCount || 0;

      return h('div', { className: 'wu-relation' },
        h(PageHeader, {
          icon: '💞',
          title: '关系',
          subtitle: '亲密、高潮、知识三条线一起推进阶段。',
        }),
        /* ---- 顶部：当前阶段 ---- */
        h('div', { className: 'wu-rel-hero' },
          h('div', { className: 'wu-rel-stage-name' },
            h('span', { className: 'wu-rel-stage-order' }, `阶段 ${stageOrder} / ${rel.total || 5}`),
            h('h2', null, rel.label || '初识'),
            h('p', null, rel.hint || '')),
          h('div', { className: 'wu-rel-hero-right' },
            h('div', { className: 'wu-rel-stat' },
              h('span', null, '亲密'),
              h('b', null, Math.round(affection))),
            h('div', { className: 'wu-rel-stat' },
              h('span', null, '高潮'),
              h('b', null, climaxCount)),
            /* v2.21 知识量也参与阶段判定 */
            h('div', { className: 'wu-rel-stat' },
              h('span', null, '知识'),
              h('b', { className: rel.blockedByKb ? 'is-blocked' : '' },
                rel.kbCount || 0)))),

        /* v2.21 被知识卡住时的提示 */
        rel.blockedByKb
          ? h('div', { className: 'wu-rel-kb-block' },
              h('span', { className: 'wu-rel-kb-icon' }, '📖'),
              h('div', null,
                h('b', null, '数值够了，但还差点「知道」'),
                h('p', null,
                  `进入「${rel.next ? rel.next.label : '下一阶段'}」还差 `
                  + `${rel.next && rel.next.needKb ? rel.next.needKb : 0} 条知识。`
                  + '去「性知识」页读几条，她才会真的跟上。')))
          : null,

        /* ---- 阶段进度条 ---- */
        h(Card, { title: '阶段推进', badge: rel.next ? `下一阶 ${rel.next.label}` : '已到顶' },
          rel.next
            ? h('div', { className: 'wu-rel-progress' },
                h('div', { className: 'wu-rel-bar' },
                  h('i', { style: { width: `${rel.next.progress}%` } })),
                h('div', { className: 'wu-rel-progress-meta' },
                  h('span', null, `进度 ${rel.next.progress}%`),
                  h('span', null,
                    rel.next.needAffection > 0 || rel.next.needClimax > 0
                      ? `还差 亲密 ${rel.next.needAffection} · 高潮 ${rel.next.needClimax}`
                      : '马上就到')))
            : h('p', { className: 'wu-hint' }, '已经是最后一个阶段了。她完全属于你。')),

        /* ---- 全部阶段（阶梯） ---- */
        h(Card, { title: '关系阶梯', badge: `${rel.total || 5} 阶` },
          h('div', { className: 'wu-rel-ladder' },
            rel.ladder
              ? rel.ladder.map((s) => h('div', {
                  key: s.key,
                  className: `wu-rel-step ${s.reached ? 'is-reached' : ''} ${s.current ? 'is-current' : ''}`,
                },
                  h('span', { className: 'wu-rel-step-dot' }, s.reached ? '●' : '○'),
                  h('div', { className: 'wu-rel-step-body' },
                    h('strong', null, s.label),
                    h('em', null, `亲密 ${s.needAffection} · 高潮 ${s.needClimax}`))))
              : null)),

        /* ---- 她的称呼 ---- */
        h(Card, { title: '她怎么称呼', badge: '随阶段变化' },
          h('div', { className: 'wu-rel-calls' },
            h('div', { className: 'wu-rel-call-block' },
              h('span', null, '叫你'),
              h('div', null, (rel.callYou || ['你']).map((c, i) =>
                h('em', { key: i, className: 'wu-rel-call-chip' }, c)))),
            h('div', { className: 'wu-rel-call-block' },
              h('span', null, '自称'),
              h('div', null, (rel.callSelf || ['我']).map((c, i) =>
                h('em', { key: i, className: 'wu-rel-call-chip' }, c)))),

          h('p', { className: 'wu-hint' },
            rel.greeting ? `她现在会这样开口：${rel.greeting}` : '')),

        /* ---- 解锁内容 ---- */
        h(Card, { title: '已解锁', badge: `${(rel.unlocked || []).length} 项` },
          h('div', { className: 'wu-rel-unlocks' },
            (rel.unlocked || []).map((u, i) =>
              h('span', { key: i, className: 'wu-rel-unlock' }, u)))),

        /* ---- 姿势开放情况 ---- */
        h(Card, { title: '姿势开放', badge: `${(view.poseList || []).length} / ${view.poseCount || 0}` },
          h('p', { className: 'wu-hint' }, '关系越深，能用的姿势越多。'),
          h('div', { className: 'wu-rel-poses' },
            (view.poseCategories || []).map((c) => {
              const open = (rel.poses || []).indexOf(c.key) >= 0;
              return h('div', {
                key: c.key,
                className: `wu-rel-posecat ${open ? 'is-open' : 'is-locked'}`,
              },
                h('span', null, c.icon || '•'),
                h('b', null, c.label),
                h('em', null, open ? `${c.count} 式` : '未解锁'));
            })))));
    }

    /* ------------------------------------------------------------ v2.10 任务页 */
