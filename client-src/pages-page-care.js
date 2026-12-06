    function CarePage({ view }) {
      const [sel, setSel] = useState({ temp: 'warm', length: 'normal', scrub: 'normal' });
      const [busy, setBusy] = useState(false);
      const [dose, setDose] = useState(5);
      const tier = view.lustTier || { level: 1, label: '清纯少女' };
      const fx = view.lustEffects || {};

      /* v2.3 洗澡浸泡过程 —— 把 15~45 分钟拆成 3~4 段直播。
       * 原来点一下「洗澡」0.02 秒出结果，但洗澡本质是一段沉浸过程：
       * 水慢慢变热、皮肤一点点放松、她开始犯困。现在能一段段看，中途还能加水。 */
      const [bathStage, setBathStage] = useState('idle');   // idle | soaking | done
      const [bathId, setBathId] = useState('');
      const [bathSeg, setBathSeg] = useState(null);
      const [bathLog, setBathLog] = useState([]);
      const [bathMs, setBathMs] = useState(1400);
      const [bathTemp2, setBathTemp2] = useState('warm');   // 当前水温（可中途调）
      const [bathResult, setBathResult] = useState(null);
      const bathTimerRef = useRef(0);

      /* v2.3 喂养一口一口 */
      const [feedStage, setFeedStage] = useState('idle');   // idle | eating | done
      const [feedId, setFeedId] = useState('');
      const [feedSeg, setFeedSeg] = useState(null);
      const [feedLog, setFeedLog] = useState([]);
      const [feedResult, setFeedResult] = useState(null);
      const feedTimerRef = useRef(0);

      const clearBathTimer = () => { if (bathTimerRef.current) { clearTimeout(bathTimerRef.current); bathTimerRef.current = 0; } };
      const clearFeedTimer = () => { if (feedTimerRef.current) { clearTimeout(feedTimerRef.current); feedTimerRef.current = 0; } };
      useEffect(() => () => { clearBathTimer(); clearFeedTimer(); }, []);

      const goBathe = async () => {
        setBusy(true);
        setBathResult(null);
        setBathSeg(null);
        setBathLog([]);
        setBathTemp2(sel.temp);
        try {
          const d = await apiPost('/bathe/start', sel);
          if (!d || !d.session || !d.session.id) {
            setBathResult(d && d.session ? d.session : { ok: false, message: '开不了' });
            setBusy(false);
            return;
          }
          setBathId(d.session.id);
          setBathMs(Number(d.session.segMs) || 1400);
          setBathStage('soaking');
          advanceBath(d.session.id);
        } catch (e) {
          setBathResult({ ok: false, message: '请求失败: ' + e.message });
          setBusy(false);
        }
      };

      const advanceBath = async (id) => {
        try {
          const r = await apiPost('/bathe/step', { id });
          if (!r || r.ok === false) { await finishBath(id); return; }
          setBathSeg(r);
          setBathLog((cur) => [...cur, { seg: r.seg, text: r.line.text, tone: r.line.tone }]);
          publishLiveTask({ kind: 'bath', tab: 'care', progress: r.progress, at: Date.now() });
          if (r.done) { await finishBath(id); }
          else {
            clearBathTimer();
            bathTimerRef.current = setTimeout(() => advanceBath(id), Math.max(400, bathMs));
          }
        } catch {
          await finishBath(id);
        }
      };

      const finishBath = async (id) => {
        clearBathTimer();
        setBathStage('done');
        publishLiveTask(null);
        try {
          const d = await apiPost('/bathe/finish', { id });
          setBathResult(d && d.bathe ? d.bathe : null);
        } catch (e) {
          setBathResult({ ok: false, message: '结算失败: ' + e.message });
        }
        setBusy(false);
      };

      /* 中途调水温：立刻生效，下一段文案就换了 */
      const changeBathTemp = async (t) => {
        setBathTemp2(t);
        try { await apiPost('/bathe/step', { id: bathId, temp: t }); } catch { /* ignore */ }
      };

      const goFeed = async () => {
        setBusy(true);
        setFeedResult(null);
        setFeedSeg(null);
        setFeedLog([]);
        try {
          const d = await apiPost('/feeding/start', { ml: dose });
          if (!d || !d.session || !d.session.id) {
            setFeedResult(d && d.session ? d.session : { ok: false, message: '喂不了' });
            setBusy(false);
            return;
          }
          setFeedId(d.session.id);
          setFeedStage('eating');
          advanceFeed(d.session.id);
        } catch (e) {
          setFeedResult({ ok: false, message: '请求失败: ' + e.message });
          setBusy(false);
        }
      };

      const advanceFeed = async (id) => {
        try {
          const r = await apiPost('/feeding/step', { id });
          if (!r || r.ok === false) { await finishFeed(id); return; }
          setFeedSeg(r);
          setFeedLog((cur) => [...cur, { bite: r.bite, text: r.line.text }]);
          publishLiveTask({ kind: 'feed', tab: 'care', progress: r.progress, at: Date.now() });
          if (r.done) { await finishFeed(id); }
          else {
            clearFeedTimer();
            feedTimerRef.current = setTimeout(() => advanceFeed(id), 700);
          }
        } catch {
          await finishFeed(id);
        }
      };

      const finishFeed = async (id) => {
        clearFeedTimer();
        setFeedStage('done');
        publishLiveTask(null);
        try {
          const d = await apiPost('/feeding/finish', { id });
          setFeedResult(d && d.feed ? d.feed : null);
        } catch (e) {
          setFeedResult({ ok: false, message: '结算失败: ' + e.message });
        }
        setBusy(false);
      };

      /* 中途停下：立刻结算已喂的部分 */
      const stopFeed = () => { clearFeedTimer(); finishFeed(feedId); };

      const TEMPS = [['cold', '冷'], ['warm', '温'], ['hot', '热']];
      const LENGTHS = [['quick', '快冲'], ['normal', '标准'], ['long', '泡透']];
      const SCRUBS = [['light', '轻揉'], ['normal', '标准'], ['hard', '搓洗']];

      const lustCard = h('div', { className: 'wu-lust-big' },
        h('div', { className: 'wu-lust-big-head' },
          h('span', null, '💎 淫欲池'),
          h('em', { className: `wu-tier-badge lv${tier.level}` }, `L${tier.level} ${tier.label}`)),
        h('div', { className: 'wu-lust-big-num' },
          h('strong', null, String(view.lustPool || 0)),
          h('span', null, '次满仓')),
        h('div', { className: 'wu-lust-big-bar' },
          h('i', { style: { width: `${Math.min(100, ((view.lustPool || 0) % 10) * 10)}%` } })),
        h('p', { className: 'wu-lust-hint' }, '储满 99% 并保持 15 分钟，淫欲池 +1'),
        (view.postBatheSensitive || view.postBatheRecover)
          ? h('div', { className: 'wu-link-row' },
              view.postBatheSensitive
                ? h('span', { className: 'wu-link-badge' },
                    `⚡ 敏感期 ${Math.ceil((view.postBatheSensitiveMs || 0) / 60000)}分 · 喂食×${(view.postBatheSensitiveBonus || 1).toFixed(2)}`)
                : null,
              view.postBatheRecover
                ? h('span', { className: 'wu-link-badge recover' },
                    `💚 恢复期 ${Math.ceil((view.postBatheRecoverMs || 0) / 60000)}分 · 体力×2.5`)
                : null)
          : null,
        h('div', { className: 'wu-lust-stats' },
          h('div', null, h('em', null, '洗澡'), h('b', null, String(view.batheCount || 0))),
          h('div', null, h('em', null, '容量'), h('b', null, `+${fx.capacityBoostMl || 0}ml`)),
          h('div', null, h('em', null, '情欲上限'), h('b', null, `+${fx.arousalCapBoost || 0}`)),
          h('div', null, h('em', null, '每日高潮'), h('b', null, `+${fx.climaxPerDayBonus || 0}`)),
          h('div', null, h('em', null, '闸门'), h('b', null, `+${fx.gateBonus || 0}`)),
          h('div', null, h('em', null, '不应期'), h('b', null, `×${fx.refractoryFactor || 1}`))));

      const feedBlock = h('div', { className: 'wu-feed-block' },
        h('div', { className: 'wu-feed-block-head' },
          h('b', null, '🥛 喂养'),
          h('em', { className: `wu-feed-stage stage-${view.feedingStage || 'okay'}` }, view.feedingStage || 'okay')),
        h('div', { className: 'wu-feed-rows' },
          h('div', { className: 'wu-feed-item' },
            h('span', null, '饱食'),
            h(Meter, { value: view.fullness, tone: 'orange' }),
            h('strong', null, Math.round(view.fullness || 0))),
          h('div', { className: 'wu-feed-item' },
            h('span', null, '饥饿'),
            h(Meter, { value: view.hunger, tone: 'purple' }),
            h('strong', null, Math.round(view.hunger || 0)))),
        view.overflowPenaltyActive
          ? h('p', { className: 'wu-feed-warn' }, `⚠️ 撑坏了，还需等 ${Math.ceil((view.overflowPenaltyRemainingMs || 0) / 60000)} 分钟`)
          : h('div', { className: 'wu-feed-doses' },
              [3, 5, 8, 10].map((ml) => h('button', {
                key: ml,
                className: `wu-dose ${dose === ml ? 'on' : ''}`,
                disabled: feedStage === 'eating',
                onClick: () => setDose(ml),
              }, `${ml}ml`))),

        /* v2.3 喂食过程：一口一口，能看到饱食度一点点涨 */
        feedStage === 'eating'
          ? h('div', { className: 'wu-mini-proc' },
              h('div', { className: 'wu-mini-proc-head' },
                h('b', null, '🥛 正在喂'),
                h('em', null, `${Math.round((feedSeg ? feedSeg.progress : 0) * 100)}%`)),
              h('div', { className: 'wu-mini-proc-bar' },
                h('div', { className: 'wu-mini-proc-fill', style: { width: `${Math.round((feedSeg ? feedSeg.progress : 0) * 100)}%` } })),
              h('div', { className: 'wu-mini-proc-lines' },
                feedLog.length
                  ? feedLog.slice(-3).map((l, i) => h('p', {
                      key: `${l.bite}-${i}`,
                      className: `wu-mini-proc-line${i === feedLog.slice(-3).length - 1 ? ' is-latest' : ''}`,
                    }, l.text))
                  : h('p', { className: 'wu-mini-proc-wait' }, '她张开了嘴…')),
              feedSeg && feedSeg.live
                ? h('div', { className: 'wu-mini-proc-stats' },
                    h('span', null, `已喂 ${feedSeg.fedMl}ml`),
                    h('span', null, `饱食 ${Math.round(feedSeg.live.fullnessAfter)}`),
                    h('span', null, `饥饿 ${Math.round(feedSeg.live.hungerAfter)}`))
                : null,
              h('button', {
                type: 'button', className: 'wu-mini-proc-stop',
                onClick: stopFeed,
              }, '🛑 不喂了'))
          : h('button', {
              className: 'wu-feed-go',
              disabled: busy || view.overflowPenaltyActive,
              onClick: goFeed,
            }, busy ? '…' : `喂 ${dose}ml（一口一口）`),

        /* 结果 */
        feedStage === 'done' && feedResult
          ? h('p', { className: `wu-feed-tip ${feedResult.ok ? 'is-ok' : 'is-bad'}` },
              feedResult.ok
                ? `喂了 ${(feedSeg && feedSeg.fedMl) || dose}ml 完 — 饱食 ${Math.round(view.fullness || 0)} · 饥饿 ${Math.round(view.hunger || 0)}`
                : (feedResult.message || feedResult.error || '没喂成'))
          : null);

      const bathPanel = bathStage === 'soaking'
        ? h('div', { className: 'wu-bath-right wu-bath-soaking' },
            h('div', { className: 'wu-bath-head' },
              h('h3', null, '🛁 正在泡'),
              h('p', null, `第 ${(bathSeg ? bathSeg.seg : 0) + 1} / ${bathSeg ? bathSeg.segTotal : 3} 段`)),
            h('div', { className: 'wu-mini-proc-bar' },
              h('div', { className: 'wu-mini-proc-fill', style: { width: `${Math.round((bathSeg ? bathSeg.progress : 0) * 100)}%` } })),

            /* 她的浸泡过程 */
            h('div', { className: 'wu-mini-proc-lines wu-bath-lines' },
              bathLog.length
                ? bathLog.slice(-5).map((l, i) => h('p', {
                    key: `${l.seg}-${i}`,
                    className: `wu-mini-proc-line ${l.tone === 'hot' ? 'is-hot' : l.tone === 'cold' ? 'is-cold' : ''}${i === bathLog.slice(-5).length - 1 ? ' is-latest' : ''}`,
                  }, l.text))
                : h('p', { className: 'wu-mini-proc-wait' }, '水声哗哗的…')),

            /* 实时数值 */
            bathSeg && bathSeg.live
              ? h('div', { className: 'wu-mini-proc-stats' },
                  h('span', null, `清仓 100%`),
                  h('span', null, `体力 ${Math.round(100 - bathSeg.live.exhaustAfter)}`),
                  h('span', null, `润滑 ${Math.round(bathSeg.live.lubAfter)}`))
              : null,

            /* 中途加水 —— 这是「可操作」的关键 */
            h('div', { className: 'wu-bath-adjust' },
              h('span', null, '调水温'),
              [['cold', '❄️ 加冷水'], ['warm', '🌤 温水'], ['hot', '🔥 加热水']].map(([k, label]) =>
                h('button', {
                  key: k,
                  className: `wu-bath-adj-btn ${bathTemp2 === k ? 'on' : ''}`,
                  onClick: () => changeBathTemp(k),
                }, label))),

            h('p', { className: 'wu-bath-tip' }, '她还在水里，你可以随时调水温'))
        : h('div', { className: 'wu-bath-right' },
            h('div', { className: 'wu-bath-head' },
              h('h3', null, '🛁 洗澡'),
              h('p', null, '清仓 · 降温 · 恢复，淫欲池历史永远保留')),
            h('div', { className: 'wu-bath-group' },
              h('label', null, '水温'),
              h('div', { className: 'wu-bath-opts' },
                TEMPS.map(([k, label]) => h('button', {
                  key: k,
                  className: `wu-bath-card ${sel.temp === k ? 'on' : ''}`,
                  onClick: () => setSel((s) => ({ ...s, temp: k })),
                }, h('b', null, label), h('small', null, { cold: '降得狠·更累', warm: '均衡', hot: '解压·大恢复' }[k]))))),
            h('div', { className: 'wu-bath-group' },
              h('label', null, '时长'),
              h('div', { className: 'wu-bath-opts' },
                LENGTHS.map(([k, label]) => h('button', {
                  key: k,
                  className: `wu-bath-card ${sel.length === k ? 'on' : ''}`,
                  onClick: () => setSel((s) => ({ ...s, length: k })),
                }, h('b', null, label), h('small', null, { quick: '×0.6 效果', normal: '×1.0', long: '×1.6 效果' }[k]))))),
            h('div', { className: 'wu-bath-group' },
              h('label', null, '力度'),
              h('div', { className: 'wu-bath-opts' },
                SCRUBS.map(([k, label]) => h('button', {
                  key: k,
                  className: `wu-bath-card ${sel.scrub === k ? 'on' : ''}`,
                  onClick: () => setSel((s) => ({ ...s, scrub: k })),
                }, h('b', null, label), h('small', null, { light: '无副作用', normal: '微敏感', hard: '更净·更敏感' }[k]))))),
            /* 洗完的结果 */
            bathStage === 'done' && bathResult
              ? h('p', { className: 'wu-bath-done' },
                  `洗完了 — 体力 ${Math.round(100 - (view.exhaustion || 0))} · 润滑 ${Math.round(view.lubrication || 0)}`)
              : null,
            h('button', {
              className: `wu-bath-go-big ${busy ? 'busy' : ''}`,
              disabled: busy,
              onClick: goBathe,
            }, busy ? '正在洗…' : '🛁 开始洗澡（分段泡）'));

      /* 养护页是 grid 双列，页头用 CSS 的 grid-column:1/-1 横跨整行，
       * 这里不加 wu-page（避免 flex/grid 两套 display 打架）。 */
      return h('div', { className: 'wu-care-page' },
        h(PageHeader, {
          icon: '🛁',
          title: '养护',
          subtitle: '喂食补饱、洗澡回体力。她现在累不累，这页说了算。',
          tip: `体力 ${Math.round(100 - (view.exhaustion || 0))}`,
        }),
        h('div', { className: 'wu-care-left' }, lustCard, feedBlock),
        bathPanel);
    }
    /* ------------------------------------------------------------ 记录（趋势 + 事件日志） */
