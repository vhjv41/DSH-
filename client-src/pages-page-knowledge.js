    function KnowledgePage() {
      const [cat, setCat] = useState('all');
      const [q, setQ] = useState('');
      const [openId, setOpenId] = useState('');

      // v5.0 完全内嵌：科普 + 典籍 + 姿势，零网络请求
      const KB = (typeof KB_DATA !== 'undefined' && KB_DATA) ? KB_DATA : { items: [], cats: [] };
      /* v2.20 知识贯通：场景地图 + 推荐 */
      const [scenes, setScenes] = useState([]);
      const [recs, setRecs] = useState([]);
      const [kbStats, setKbStats] = useState({ total: 0, skill: 0, safety: 0, seen: 0 });
      const [readMsg, setReadMsg] = useState('');

      useEffect(() => {
        (async () => {
          try {
            const d = await apiGet('/kb/scenes');
            if (d && d.ok) {
              setScenes(d.scenes || []);
              setKbStats((s) => ({ ...s, total: d.total || 0 }));
            }
          } catch (_) { /* ignore */ }
          try {
            const r = await apiPost('/kb/recommend', { count: 3 });
            if (r && r.ok) setRecs(r.items || []);
          } catch (_) { /* ignore */ }
        })();
      }, []);

      /* 读一条知识 —— 这会真的影响她的状态 */
      const readOne = async (it) => {
        try {
          const r = await apiPost('/kb/read', { id: it.i });
          if (r && r.ok) {
            setReadMsg(r.isNew ? `✓ 读到了「${it.t}」· ${r.tag}` : `又看了一遍「${it.t}」（效应减弱）`);
            setKbStats((s) => ({
              ...s,
              skill: Math.round(r.kbSkill || 0),
              safety: Math.round(r.kbSafety || 0),
              seen: (s.seen || 0) + (r.isNew ? 1 : 0),
            }));
            if (r.view) { /* 让外层刷新 */ }
          }
        } catch (_) { setReadMsg('读取失败'); }
      };
      const rawItems = Array.isArray(KB.items) ? KB.items : [];
      const rawCats = Array.isArray(KB.cats) ? KB.cats : [];

      if (!rawItems.length) {
        /* 空数据分支也要有页头，否则 KB_DATA 缺失时页面顶部是空的。 */
        return h('div', { className: 'wu-page wu-know-page' },
          h(PageHeader, {
            icon: '📚',
            title: '性知识宝库',
            subtitle: '按场景找，或按分类翻。读一条会真的影响她。',
            actions: h('span', { className: 'wu-page-head-tip' }, '0 条'),
          }),
          h(Card, { title: '知识库', badge: '空' },
            h('p', { className: 'wu-know-empty' }, '知识库数据未编译进来（KB_DATA 缺失）')));
      }

      const kw = q.trim().toLowerCase();

      let shown = rawItems;
      if (cat !== 'all') {
        if (cat === 'g' || cat === 'c' || cat === 'p') shown = shown.filter((x) => x.k === cat);
        else shown = shown.filter((x) => x.c === cat);
      }
      if (kw) {
        shown = shown.filter((x) => {
          const bag = [
            x.t || '', x.s || '', x.x || '', x.r || '', x.e || '', x.su || '',
            ...(Array.isArray(x.g) ? x.g : []),
            ...(Array.isArray(x.p) ? x.p : []),
            ...(Array.isArray(x.d) ? x.d : []),
          ];
          return bag.some((v) => String(v).toLowerCase().indexOf(kw) >= 0);
        });
      }

      const guideCount = rawItems.filter((x) => x.k === 'g').length;
      const classicCount = rawItems.filter((x) => x.k === 'c').length;
      const poseCount = rawItems.filter((x) => x.k === 'p').length;

      const catBtn = (key, label) => h('button', {
        type: 'button', key,
        className: `wu-know-cat ${cat === key ? 'on' : ''}`,
        onClick: () => { setCat(key); setOpenId(''); },
      }, label);

      const renderGroup = (gkey, glabel, gicon, gcount) => {
        if (!gcount) return null;
        const list = rawCats.filter((c) => c.g === gkey);
        return h('div', { key: gkey, className: 'wu-know-group' },
          h('div', { className: 'wu-know-group-head' },
            h('b', null, `${gicon} ${glabel}`),
            h('span', { className: 'wu-know-group-total' }, `${gcount} 条`)),
          h('div', { className: 'wu-know-cats' },
            catBtn(gkey, `全部 ${gcount}`),
            list.map((c) => {
              const n = rawItems.filter((x) => x.c === c.k).length;
              return catBtn(c.k, `${c.i || ''} ${c.l} ${n}`.trim());
            })));
      };

      /* 姿势专有信息条：强度/深度/体力/难度 */
      const poseStats = (x) => {
        if (x.k !== 'p') return null;
        const bar = (label, v) => h('span', { key: label, className: 'wu-pose-stat' },
          h('em', null, label),
          h('i', { className: `wu-pose-lv lv${v}` }, String(v)));
        return h('div', { className: 'wu-pose-stats' },
          bar('强度', x.iv || 3),
          bar('深度', x.dv || 3),
          bar('体力', x.sv || 3),
          bar('难度', x.df || 3));
      };

      return h('div', { className: 'wu-page wu-know-page' },
        h(PageHeader, {
          icon: '📚',
          title: '性知识宝库',
          subtitle: '按场景找，或按分类翻。读一条会真的影响她。',
          actions: h('span', { className: 'wu-page-head-tip' }, `${rawItems.length} 条`),
        }),
        h(Card, { title: '浏览与搜索', badge: `${rawItems.length} 条` },
        /* v2.20 知识贯通：场景地图 */
        scenes.length
          ? h('section', { className: 'wu-kb-scenes' },
              h('header', { className: 'wu-kb-scenes-head' },
                h('b', null, '按场景找'),
                h('span', null, `共 ${kbStats.total || rawItems.length} 条 · 已读 ${kbStats.seen}`)),
              h('div', { className: 'wu-kb-scene-grid' },
                scenes.map((s) => h('button', {
                  key: s.key,
                  type: 'button',
                  className: 'wu-kb-scene',
                  onClick: async () => {
                    try {
                      const d = await apiPost('/kb/scene-items', { scene: s.key });
                      if (d && d.ok) {
                        setRecs(d.items || []);
                        setReadMsg(`场景「${s.label}」共 ${d.total} 条`);
                      }
                    } catch (_) { /* ignore */ }
                  },
                },
                  h('em', null, s.icon),
                  h('strong', null, s.label),
                  h('span', null, `${s.count} 条`),
                  h('small', null, s.desc)))),
              h('div', { className: 'wu-kb-skill' },
                h('span', null, `技巧 ${kbStats.skill || 0}%`),
                h('span', null, `安全 ${kbStats.safety || 0}%`)))
          : null,

        /* v2.20 推荐（按当前状态） */
        recs.length
          ? h('section', { className: 'wu-kb-recs' },
              h('header', { className: 'wu-kb-recs-head' },
                h('b', null, '现在适合读的'),
                h('span', null, readMsg || '按你的当前状态推荐')),
              recs.slice(0, 6).map((it) => h('button', {
                key: it.i, type: 'button', className: 'wu-kb-rec',
                onClick: () => readOne(it),
              },
                h('div', { className: 'wu-kb-rec-main' },
                  h('strong', null, it.t),
                  h('em', null, it.s)),
                h('i', null, '读'))))
          : null,


        h('div', { className: 'wu-know-toolbar' },
          h('input', {
            type: 'search',
            className: 'wu-know-search',
            placeholder: '搜索：素女经、九浅一深、女上位、高潮差距…',
            value: q,
            onChange: (e) => { setQ(e.target.value); setOpenId(''); },
          }),
          h('span', { className: 'wu-know-hit' }, `命中 ${shown.length} 条`)),

        h('div', { className: 'wu-know-groups' },
          renderGroup('g', '性知识科普', '📖', guideCount),
          renderGroup('c', '典籍与史料', '📜', classicCount),
          renderGroup('p', '性爱姿势', '🛏', poseCount)),

        shown.length === 0
          ? h('p', { className: 'wu-know-empty' }, '没有匹配的条目，换个词试试。')
          : h('div', { className: 'wu-know-list' },
              shown.map((x) => h('div', {
                key: x.i,
                className: `wu-know-item ${openId === x.i ? 'open' : ''} ${x.k === 'p' ? 'is-pose' : ''}`,
              },
                h('button', {
                  type: 'button',
                  className: 'wu-know-head',
                  onClick: () => setOpenId(openId === x.i ? '' : x.i),
                },
                  h('b', null, x.t),
                  x.e ? h('em', { className: 'wu-know-era' }, x.e) : null,
                  x.k === 'p' ? h('em', { className: 'wu-know-era pose' }, '姿势') : null,
                  h('span', null, openId === x.i ? '收起 ▲' : '展开 ▼')),
                h('p', { className: 'wu-know-summary' }, x.s || ''),
                poseStats(x),
                x.r ? h('p', { className: 'wu-know-source' }, `📎 ${x.r}`) : null,
                openId === x.i
                  ? h('div', { className: 'wu-know-body' },
                      h('p', null, x.x || ''),
                      x.su ? h('p', { className: 'wu-pose-suit' }, `🎯 ${x.su}`) : null,
                      Array.isArray(x.d) && x.d.length
                        ? h('div', null,
                            h('b', { className: 'wu-know-sub' }, x.k === 'p' ? '🔬 力学分析' : '📋 详解'),
                            h('ul', { className: 'wu-know-tips' },
                              x.d.map((t, idx) => h('li', { key: 'd' + idx }, t))))
                        : null,
                      Array.isArray(x.p) && x.p.length
                        ? h('div', null,
                            h('b', { className: 'wu-know-sub' }, '✅ 实操要点'),
                            h('ul', { className: 'wu-know-tips' },
                              x.p.map((t, idx) => h('li', { key: 'p' + idx }, t))))
                        : null,
                      x.w ? h('p', { className: 'wu-know-caution' }, `⚠️ ${x.w}`) : null,
                      Array.isArray(x.g) && x.g.length
                        ? h('div', { className: 'wu-know-tags' },
                            x.g.map((t, idx) => h('span', { key: idx }, t)))
                        : null)
                  : null)))));
    }

    /* ============================================================
     * v2.44 增强武器页 —— 五份秘籍合并成一本可检索的作战手册
     * 结构与 KnowledgePage 同源（分组分类条 + 搜索 + 折叠条目），
     * 额外加一排「硬指标卡」，把三线的门槛数字钉在最上面。
     * ============================================================ */
