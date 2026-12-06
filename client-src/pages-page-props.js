    function PropsPage({ view }) {
      const [data, setData] = useState(null);
      const [busy, setBusy] = useState(false);
      const [msg, setMsg] = useState(null);
      /* v2.34 222 件规模：加搜索与分类筛选，否则翻不完 */
      const [query, setQuery] = useState('');
      const [onlyEquipped, setOnlyEquipped] = useState(false);

      const load = async () => {
        try {
          const d = await apiGet('/props/list');
          if (d && d.ok) setData(d);
        } catch (_) { /* ignore */ }
      };
      useEffect(() => { load(); }, []);

      const equipped = (data && data.equipped) || (view && view.equippedProps) || [];
      const has = (k) => equipped.indexOf(k) >= 0;

      const toggle = async (key) => {
        if (busy) return;
        setBusy(true);
        try {
          const on = !has(key);
          const d = await apiPost('/props/toggle', { key, on });
          if (d && d.ok) {
            setMsg(d.line || (on ? '用上了。' : '摘掉了。'));
            await load();
            setTimeout(() => setMsg(null), 3200);
          } else {
            setMsg((d && d.message) || '操作失败');
          }
        } catch (e) {
          setMsg('连接出错：' + (e && e.message ? e.message : '未知'));
        }
        setBusy(false);
      };

      const clearAll = async () => {
        if (busy) return;
        setBusy(true);
        try {
          await apiPost('/props/clear', {});
          await load();
          setMsg('全部摘掉了。');
          setTimeout(() => setMsg(null), 2400);
        } catch (_) { /* ignore */ }
        setBusy(false);
      };

      if (!data) {
        return h('div', { className: 'wu-page wu-page-stack' },
          h(PageHeader, { icon: '🎀', title: '道具', subtitle: '服饰、用品、辅助。——她穿什么，决定今晚怎么走。' }),
          h('p', { className: 'wu-hint' }, '加载中…'));
      }

      const cats = data.categories || [];
      const allProps = data.props || [];
      const combos = data.combos || { synergies: [], conflicts: [] };

      /* v2.34 搜索 + 只看已穿戴 过滤 */
      const q = query.trim().toLowerCase();
      const match = (p) => {
        if (onlyEquipped && !has(p.key)) return false;
        if (!q) return true;
        return (p.name || '').toLowerCase().indexOf(q) >= 0
          || (p.desc || '').toLowerCase().indexOf(q) >= 0
          || (p.key || '').toLowerCase().indexOf(q) >= 0;
      };
      const props = allProps.filter(match);

      return h('div', { className: 'wu-page wu-page-stack' },
        h(PageHeader, {
          icon: '🎀',
          title: '道具',
          subtitle: `共 ${allProps.length} 件。穿戴中的道具会变成情景剧里的选项，用对了加分，冲突了扣分。`,
          tip: `已用 ${equipped.length} 件`,
          actions: equipped.length
            ? h('button', { className: 'wu-btn', disabled: busy, onClick: clearAll }, '全部摘掉')
            : null,
        }),

        msg ? h('div', { className: 'wu-props-msg' }, msg) : null,

        /* v2.34 搜索条 */
        h('div', { className: 'wu-props-search' },
          h('input', {
            className: 'wu-props-input',
            type: 'search',
            placeholder: `在 ${allProps.length} 件里搜（名称 / 描述）…`,
            value: query,
            onChange: (e) => setQuery(e.target.value),
          }),
          h('label', { className: 'wu-props-only' },
            h('input', {
              type: 'checkbox', checked: onlyEquipped,
              onChange: (e) => setOnlyEquipped(e.target.checked),
            }),
            '只看已穿戴')),

        /* v2.34 组合分析：协同 / 冲突一眼看见 */
        (combos.synergies.length || combos.conflicts.length)
          ? h(Card, { title: '组合分析', badge: `${combos.synergies.length} 协同 / ${combos.conflicts.length} 冲突` },
              h('div', { className: 'wu-combo-box' },
                combos.synergies.map((r, i) => h('div', { key: 'syn' + i, className: 'wu-combo-item is-syn' },
                  h('strong', null, '✦ ' + r.label), h('p', null, r.reason))),
                combos.conflicts.map((r, i) => h('div', { key: 'con' + i, className: 'wu-combo-item is-con' },
                  h('strong', null, '⚠ ' + r.label), h('p', null, r.reason)))))
          : null,

        /* 当前装备 */
        equipped.length
          ? h(Card, { title: '当前穿戴', badge: `${equipped.length} 件` },
              h('div', { className: 'wu-props-equipped' },
                equipped.map((k) => {
                  const p = allProps.find((x) => x.key === k);
                  return h('button', {
                    key: k, type: 'button', className: 'wu-prop-chip', disabled: busy,
                    onClick: () => toggle(k),
                  }, (p && p.name) || k, h('span', null, ' ×'));
                })))
          : null,

        !props.length
          ? h('p', { className: 'wu-hint' }, q ? `没有匹配「${query}」的道具。` : '没有符合条件的道具。')
          : null,

        cats.map((c) => {
          const list = props.filter((p) => p.cat === c.key);
          if (!list.length) return null;
          return h(Card, {
            key: c.key,
            title: `${c.icon} ${c.label}`,
            badge: `${list.length} 件`,
          }, h('div', { className: 'wu-props-grid' }, list.map((p) => h('button', {
            key: p.key,
            type: 'button',
            className: `wu-prop-card ${has(p.key) ? 'is-on' : ''}`,
            disabled: busy,
            onClick: () => toggle(p.key),
          },
            /* v2.34 纯文字卡：名称 + 分类角标 + 描述 + 场景标签 + 风险提示 */
            h('div', { className: 'wu-prop-card-head' },
              h('strong', null, p.name),
              has(p.key) ? h('span', { className: 'wu-prop-tag' }, '穿戴中') : null),
            h('p', null, p.desc),
            Array.isArray(p.tags) && p.tags.length
              ? h('div', { className: 'wu-prop-tags' },
                  p.tags.slice(0, 4).map((t) => h('span', { key: t, className: 'wu-prop-tagchip' }, TAG_LABELS[t] || t)))
              : null,
            p.hasRisk ? h('em', { className: 'wu-prop-risk' }, '⚠ 用错会有代价') : null
          ))));
        }),

        h(Card, { title: '怎么用' },
          h('div', { className: 'wu-props-help' },
            h('p', null, '① 穿戴道具会改她的状态：黑丝涨情欲、润滑降张力、避孕套加安全。'),
            h('p', null, '② 开着道具进情景剧，它会变成某一轮的一个选项。'),
            h('p', null, '③ 有些组合是冲突的——比如暖感精油 + 避孕套，会破坏套。出现冲突时选项会扣分。'))));
    }
    /* ------------------------------------------------------------ v2.23 知识情景剧 */
    function ScenarioGame({ view }) {
      const [list, setList] = useState(null);
      const [sess, setSess] = useState(null);
      const [round, setRound] = useState(null);
      const [busy, setBusy] = useState(false);
      const [log, setLog] = useState([]);
      const [result, setResult] = useState(null);

      useEffect(() => {
        (async () => {
          try {
            const d = await apiGet('/scenario/list');
            if (d && d.ok) setList(d.scenarios || []);
          } catch (_) { /* ignore */ }
        })();
      }, []);

      const start = async (key) => {
        if (busy) return;
        setBusy(true); setLog([]); setResult(null);
        try {
          const d = await apiPost('/scenario/start', { scenario: key });
          if (d && d.ok) {
            setSess(d.session);
            setRound(d.round);
          }
        } catch (_) { /* ignore */ }
        setBusy(false);
      };

      const [scError, setScError] = useState(null);
      const choose = async (optionId) => {
        if (busy || !sess) return;
        setBusy(true);
        setScError(null);
        try {
          const d = await apiPost('/scenario/choose', { id: sess.id, option: optionId });
          if (d && d.ok) {
            setLog((cur) => [...cur, {
              act: d.acted, kind: d.kind, boost: d.kbBoost,
              reaction: d.reaction, kb: d.kb, mult: d.mult, baseMult: d.baseMult,
              outcome: d.outcome || null,
              /* v2.39 姿势/道具/疲劳要进日志，不然玩家不知道刚才那一步赚了还是赔了 */
              pose: d.pose || null, prop: d.prop || null, fatigued: !!d.fatigued,
              /* v2.40 氛围 + 转折反馈 */
              twists: d.twists || [], mood: d.mood || null,
            }]);
            if (d.finished) {
              setResult({ ending: d.ending, reward: d.reward, streak: d.streak });
              setRound(null);
            } else {
              setRound(d.round);
              setSess((c) => ({ ...c, currentRound: d.nextRound }));
            }
          } else {
            /* v2.25.1:不再静默卡住——后端返回 ok:false 时给出可见提示。 */
            setScError((d && (d.error || d.message)) || '她那边没 respond，请再点一次');
          }
        } catch (e) {
          /* v2.25.1:网络/后端 500 时不再吞错。若这已是最后一轮，
           * 用已记录的 log 本地兜底结算，保证不会卡在「进行中」。 */
          const isLast = (sess.currentRound || 0) + 1 >= (sess.totalRounds || 99);
          if (isLast && log.length + 1 >= (sess.totalRounds || 99)) {
            const kinds = [...log.map((l) => l.kind), 'neutral'];
            const good = kinds.filter((k) => k === 'good').length;
            const grade = good >= kinds.length - 1 ? 'A' : good >= 2 ? 'B' : 'C';
            setResult({
              ending: { grade, label: grade === 'A' ? '很好的一晚' : '还行', desc: '（本地结算：连接中断）', warm: good * 10, quality: good * 8, truth: 0, safety: 0 },
              reward: null, streak: null, local: true,
            });
            setRound(null);
          } else {
            setScError('连接出错：' + (e && e.message ? e.message : '未知错误'));
          }
        }
        setBusy(false);
      };

      /* ---- 选情景 ---- */
      if (!sess) {
        if (!list) {
          return h('div', { className: 'wu-game-panel' },
            h('p', { className: 'wu-hint' }, '加载中…'));
        }
        return h('div', { className: 'wu-game-panel' },
          h('div', { className: 'wu-game-intro' },
            h('div', { className: 'wu-game-intro-main' }, `${list.length} 个情景，每次都是真选择。`),
            h('div', { className: 'wu-game-intro-sub' },
              '每个决策点都从知识库里抽一条相关的。读过那条，选对了有加成。')),
          /* v2.38 33 个情景按场景分组，避免一长条平铺 */
          h('div', { className: 'wu-sc-list' },
            (() => {
              const SCENE_LABELS = {
                warmup: '前戏与靠近', bond: '亲密与陪伴', body: '身体与认知',
                peak: '临界与强度', truth: '坦白与信任', aftercare: '事后与照顾',
              };
              const groups = new Map();
              list.forEach((s) => {
                const k = s.scene || 'other';
                if (!groups.has(k)) groups.set(k, []);
                groups.get(k).push(s);
              });
              const out = [];
              for (const [scene, items] of groups) {
                out.push(h('div', { key: 'h-' + scene, className: 'wu-sc-group-head' },
                  SCENE_LABELS[scene] || scene, h('em', null, `${items.length} 个`)));
                items.forEach((s) => out.push(h('button', {
                  key: s.key, type: 'button', className: 'wu-sc-card',
                  disabled: busy,
                  onClick: () => start(s.key),
                },
                  h('div', { className: 'wu-sc-card-head' },
                    h('strong', null, s.title),
                    h('span', null, `${s.rounds} 轮`)),
                  h('p', null, s.desc),
                  h('small', null, `${s.kbCount} 条相关知识`))));
              }
              return out;
            })()));
      }

      /* ---- 结算 ---- */
      if (result) {
        const e = result.ending || {};
        const good = e.grade === 'S' || e.grade === 'A';
        return h('div', { className: 'wu-game-panel' },
          h('div', { className: 'wu-game-resident-hint' },
            h('b', null, sess.title),
            h('span', null, `${sess.totalRounds} 个决策点`)),
          h('div', { className: `wu-settle ${good ? 'is-win' : 'is-lose'}` },
            h('div', { className: 'wu-settle-head' },
              h('b', null, `${e.grade} · ${e.label}`),
              h('em', null, result.local ? '⚠ 连接中断，local 结算' : e.desc)),
            h('div', { className: 'wu-settle-body' },
              h('div', { className: 'wu-sc-score' },
                h('span', null, `温暖 ${e.warm || 0}`),
                h('span', null, `质量 ${e.quality || 0}`),
                h('span', null, `认知 ${e.truth || 0}`),
                h('span', null, `安全 ${e.safety || 0}`)),
              /* v2.39 体验明细：轮数归一化后的每轮分、姿势适配度、体力 */
              e.perRound !== undefined
                ? h('div', { className: 'wu-sc-detail' },
                    h('span', { className: 'is-key' }, `每轮均分 ${e.perRound}`),
                    (e.avgPoseFit !== null && e.avgPoseFit !== undefined)
                      ? h('span', {
                          className: e.avgPoseFit >= 0.7 ? 'is-key'
                            : e.avgPoseFit < 0.05 ? 'is-warn' : '',
                        }, `姿势适配 ${Math.round(e.avgPoseFit * 100)}%`)
                      : null,
                    e.poseCount ? h('span', null, `换了 ${e.poseCount} 个姿势`) : null,
                    e.propCount ? h('span', null, `用了 ${e.propCount} 件道具`) : null,
                    e.fatigue
                      ? h('span', {
                          className: e.fatigue >= 24 ? 'is-warn' : '',
                        }, `体力消耗 ${Math.round(e.fatigue)}`)
                      : null,
                    e.moodKey ? h('span', null, `🌡 ${e.moodKey}`) : null,
                    e.twistsHit ? h('span', null, `⚡ ${e.twistsHit} 次转折`) : null)
                : null,
              result.reward
                ? h('p', null, `+${result.reward.tokens} 代币` + (result.reward.kbBoosts ? `（${result.reward.kbBoosts} 次知识加成）` : ''))
                : null,
              result.reward && result.reward.poseBonusDesc
                ? h('p', { className: 'wu-sc-pose-bonus' }, result.reward.poseBonusDesc)
                : null,
              result.streak && result.streak.bonusDesc
                ? h('p', null, result.streak.bonusDesc) : null)),
          /* 回顾 */
          log.length
            ? h('div', { className: 'wu-sc-log' },
                log.map((l, i) => h('div', {
                  key: i,
                  className: `wu-sc-log-item is-${l.kind}`,
                },
                  h('span', { className: 'wu-sc-log-idx' }, String(i + 1)),
                  h('div', null,
                    h('strong', null, l.act + (l.boost ? ` ×${l.mult}` : '')),
                    l.reaction ? h('p', { className: 'wu-sc-reaction' }, l.reaction) : null,
                    l.kb ? h('em', null, `← ${l.kb.t}`) : null))))
            : null,
          h('button', { className: 'wu-game-again', onClick: () => { setSess(null); setResult(null); setLog([]); } },
            '换一个情景'));
      }

      /* ---- 进行中 ---- */
      return h('div', { className: `wu-game-panel ${busy ? 'wu-game-busy' : ''}` },
        h('div', { className: 'wu-game-resident-hint' },
          h('b', null, sess.title),
          h('span', null, `第 ${(sess.currentRound || 0) + 1} / ${sess.totalRounds} 个决策点`)),

        /* v2.25.1:出错了就要看得见，不再静默卡住 */
        scError
          ? h('div', { className: 'wu-sc-error' },
              h('span', null, '⚠ ' + scError),
              h('button', { type: 'button', onClick: () => {
                setScError(null);
                setSess(null); setRound(null); setResult(null); setLog([]);
              } }, '重新开始'))
          : null,

        /* v2.40 氛围条：整场一种氛围，影响文案与三库权重 */
        (round && round.mood)
          ? h('div', { className: `wu-sc-mood is-${(round.mood.key || round.roundMood.key)}` },
              h('span', { className: 'wu-sc-mood-badge' }, `🌡 ${round.mood.label || (round.roundMood && round.roundMood.label)}`),
              (round.roundMood && round.roundMood.line)
                ? h('em', null, round.roundMood.line) : null)
          : null,

        /* v2.40 转折插叙：每隔几轮突然发生一件事，玩家看得到但不知道会命中哪类选项 */
        (round && round.twists && round.twists.length)
          ? h('div', { className: 'wu-sc-twist' },
              round.twists.map((tw, ti) => h('div', { key: ti, className: 'wu-sc-twist-line' },
                h('span', { className: 'wu-sc-twist-tag' }, `⚡ ${tw.label}`),
                h('p', null, tw.line),
                tw.note ? h('small', null, tw.note) : null)))
          : null,

        round
          ? h('div', { className: 'wu-sc-prompt' }, round.prompt)
          : null,

        round
          ? h('div', { className: 'wu-sc-options' },
              round.options.map((o) => h('button', {
                key: o.id, type: 'button',
                className: 'wu-sc-option'
                  + (o.risk ? ' is-risk' : '')
                  + (o.kb ? ' is-kb' : '')
                  + (o.pose ? ' is-pose' : '')
                  + (o.prop ? ' is-prop' : ''),
                disabled: busy,
                onClick: () => choose(o.id),
              },
                o.tag
                  ? h('span', { className: `wu-sc-opt-tag is-${o.tag.key}` }, o.tag.label)
                  : null,
                h('span', { className: 'wu-sc-opt-act' }, o.act),
                /* v2.39 姿势选项把强度/深度/体力亮出来——这是判断依据，藏着就没法玩了 */
                o.poseMeta
                  ? h('div', { className: 'wu-sc-pose-meta' },
                      h('span', null, `强度 ${o.poseMeta.intensity}`),
                      h('span', null, `深度 ${o.poseMeta.depth}`),
                      h('span', null, `体力 ${o.poseMeta.stamina}`),
                      o.poseMeta.note ? h('em', null, o.poseMeta.note) : null)
                  : null)))
          : null,

        log.length
          ? h('div', { className: 'wu-sc-log' },
              log.map((l, i) => h('div', {
                key: i, className: `wu-sc-log-item is-${l.kind}`,
              },
                h('span', { className: 'wu-sc-log-idx' }, String(i + 1)),
                h('div', null,
                  h('strong', null, l.act
                    + (l.boost ? ` ×${l.mult}` : '')
                    + (l.outcome === 'lucky' ? ' 🎉 赌赢了' : l.outcome === 'unlucky' ? ' 💥 赌输了' : '')
                    + (l.fatigued ? ' 🥵 体力透支' : '')),
                  l.pose
                    ? h('em', { className: 'wu-sc-log-pose' },
                        `🧘 ${l.pose.label}｜强度 ${l.pose.intensity} 深度 ${l.pose.depth} 体力 ${l.pose.stamina}`
                        + (l.pose.note ? `｜${l.pose.note}` : ''))
                    : null,
                  l.prop
                    ? h('em', { className: 'wu-sc-log-prop' }, `✨ ${l.prop.name || '道具'}`)
                    : null,
                  /* v2.40 转折反馈：这一下为什么翻倍/打折，说清楚 */
                  (l.twists && l.twists.length)
                    ? h('em', { className: 'wu-sc-log-twist' },
                        l.twists.map((t) => `⚡ ${t.label} ×${t.mult}${t.note ? `（${t.note}）` : ''}`).join(' '))
                    : null,
                  l.reaction ? h('p', { className: 'wu-sc-reaction' }, l.reaction) : null,
                  l.kb ? h('em', null, `← ${l.kb.t}`) : null))))
          : null);
    }

    /* ------------------------------------------------------------ v2.37 情景剧独立页
     *
     * 主人要求：「情景剧很好玩，也与全部功能互通性更好，单独放一个 tab」。
     *
     * 结构：PageHeader + 战绩 + 历史回顾 + ScenarioGame 本体。
     * 历史来自 state.scenarioHistory（后端结算时写入，最多 50 条）。
     */
