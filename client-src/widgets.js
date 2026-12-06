/* ==========================================================================
 * widgets.js —— 通用小组件 + 工具函数
 * ========================================================================== */

    function Card({ title, badge, children, className }) {
      /* v2.6.2 修复：我的类名改名脚本把这里误改成了 wu-pcard，
       * 导致每个 Card 都被扑克牌的 `.wu-pcard{width:74px;height:104px}` 压成小方块。
       * 这是「主区域出现小方块」的真正原因。 */
      return h('section', { className: `wu-card ${className || ''}` },
        title ? h('header', { className: 'wu-card-head' },
          h('h2', null, title),
          badge ? h('span', { className: 'wu-badge' }, badge) : null) : null,
        children);
    }

    /* v2.22 统一页头 —— 所有页面顶部一致（标题 + 副标题 + 右侧操作区） */
    function PageHeader({ icon, title, subtitle, actions, tip }) {
      return h('header', { className: 'wu-page-head' },
        h('div', { className: 'wu-page-head-main' },
          icon ? h('span', { className: 'wu-page-head-icon' }, icon) : null,
          h('div', null,
            h('h1', null, title || ''),
            subtitle ? h('p', null, subtitle) : null)),
        actions || tip
          ? h('div', { className: 'wu-page-head-side' },
              actions || null,
              tip ? h('span', { className: 'wu-page-head-tip' }, tip) : null)
          : null);
    }

    /* v3.1 模型连通预检横幅 —— 常驻面板顶部，搬家后模型端口失效一眼可见。
     * 三种状态：首次探测中（不显示，避免闪）/ 正常（极简绿点）/ 连不上（红条 + 诊断）。
     * 点「重试」立刻重探一次（换 key 会被 useModelHealth 的 sig 机制捕获）。 */
    function ModelHealthBanner({ health, onRetry }) {
      if (!health) return null;
      const tts = health.tts || {};
      const ttsOn = !!tts.enabled;
      const ttsOk = ttsOn && !!tts.reachable;
      const ttsBad = ttsOn && !tts.reachable;
      const modelOk = !!health.reachable;
      const tip = [
        `${health.label || '模型'} · ${health.host || ''}:${health.port || ''} · ${health.model || ''}`,
        ttsOn ? `TTS ${tts.host || ''}:${tts.port || ''} ${ttsOk ? '正常' : '不可达'}` : 'TTS 未启用',
        '每 10 秒自动预检',
      ].join('\n');
      /* 全绿：模型通 +（TTS 没启用或也通）*/
      if (modelOk && !ttsBad) {
        return h('div', { className: 'wu-health wu-health-ok', title: tip },
          h('span', { className: 'wu-health-dot' }),
          h('span', { className: 'wu-health-text' },
            `模型已连接${health.isLocal ? '（本地）' : ''} · ${health.label || health.host || ''}`,
            ttsOn ? h('span', { className: 'wu-health-sub' }, ' · 语音正常') : null),
          h('button', { type: 'button', className: 'wu-health-btn', onClick: onRetry, title: '立即重新预检' }, '↻'));
      }
      /* 有故障：分别列出模型和 TTS 哪一项连不上 */
      const kindLabel = health.kind === 'local' ? '本地模型' : health.kind === 'api' ? '云端模型' : '模型服务';
      const problems = [];
      if (!modelOk) {
        problems.push(health.error
          ? health.error
          : `${kindLabel} ${health.host ? health.host + ':' + (health.port || '') : ''}${health.model ? ' · ' + health.model : ''}`);
      }
      /* 搬家专属诊断：模型文件没了跟「端口不通」是两件事，提示词也不一样 */
      const headText = health.modelMissing
        ? '本地模型文件不存在'
        : modelOk ? '语音服务连不上' : `${kindLabel}连不上${ttsBad ? ' + 语音' : ''}`;
      if (ttsBad) problems.push(`语音服务 ${tts.host || ''}:${tts.port || ''}`);
      return h('div', { className: 'wu-health wu-health-down', role: 'status', title: tip },
        h('span', { className: 'wu-health-dot' }),
        h('span', { className: 'wu-health-text' },
          h('strong', null, headText),
          h('span', { className: 'wu-health-detail' },
            health.modelMissing
              ? '去「设置 · 模型与网关」重新指定 .gguf，或切到云端模型'
              : (problems.join(' ｜ ') || '请检查服务是否启动 / 地址是否正确'))),
        h('button', { type: 'button', className: 'wu-health-btn', onClick: onRetry, title: '立即重新预检' }, '↻ 重试'));
    }

    function Meter({ value, tone }) {
      return h('div', { className: 'wu-meter', role: 'progressbar', 'aria-valuenow': Math.round(pct(value)), 'aria-valuemin': 0, 'aria-valuemax': 100 },
        h('div', { className: `wu-meter-fill wu-tone-${tone || 'cool'}`, style: { width: `${pct(value)}%` } }));
    }

    function Param({ label, value, sub, tone, children }) {
      return h('div', { className: 'wu-param' },
        h('span', { className: 'wu-param-label' }, label),
        h('strong', { className: `wu-param-value ${tone ? `wu-text-${tone}` : ''}` }, value),
        sub ? h('span', { className: 'wu-param-sub' }, sub) : null,
        children || null);
    }

    function Switch({ label, checked, onChange }) {
      return h('label', { className: 'wu-switch' },
        h('span', null, label),
        h('input', {
          type: 'checkbox',
          role: 'switch',
          checked: !!checked,
          'aria-checked': !!checked,
          onChange: (event) => onChange(event.target.checked),
        }),
        h('span', { className: 'wu-switch-track', 'aria-hidden': true }));
    }

    /* v3.0：轮询来的事件不带 poseTip（省 35.5 KB），这里按 poseKey 从姿势库查。
     * 姿势库那份 tip 和事件里的 poseTip 是同源数据（都来自 lib/poses.js），
     * 只用 poseKey 查就不会出现两套文案漂移。 */
    function EventRow({ event, compact, poseList }) {
      // v2.0 修:原来只认 interrupt/preview/vent/valve 四种,A 兜底是「N 次高潮」,
      // 导致 breach(溃堤)显示成「1 次高潮」、feed(喂养)显示成「0 次高潮」、
      // overflow(撑满溢出)显示成「0 次高潮」—— 日志读起来完全是错的。
      const KIND_TAGS = {
        interrupt: '中断',
        preview: '预览',
        vent: '泄压',
        valve: '阀门',
        breach: '溃堤',
        overflow: '溢出',
        feed: '喂养',
        climax: '高潮',
      };
      const KIND_TONES = {
        interrupt: 'cool',
        preview: 'cyan',
        vent: 'cyan',
        valve: 'purple',
        breach: 'hot',
        overflow: 'cyan',
        feed: 'purple',
        climax: 'hot',
      };
      const kindTag = KIND_TAGS[event.kind] || `${event.climaxes || 1} 次高潮`;
      const dotTone = KIND_TONES[event.kind] || 'hot';
      /* poseTip 优先用事件自带的（完整日志 /events 会带），没有就从姿势库查 */
      const tipFromPose = (() => {
        if (event.poseTip && String(event.poseTip).trim()) return event.poseTip;
        if (!event.poseKey || !Array.isArray(poseList)) return '';
        const hit = poseList.find((p) => p && p.key === event.poseKey);
        return hit && hit.tip ? hit.tip : '';
      })();
      const hasTip = !!tipFromPose;
      return h('li', { className: 'wu-event' },
        h('span', { className: 'wu-event-time' }, fmtClock(event.at)),
        h('span', { className: `wu-dot wu-dot-${dotTone}` }),
        h('div', { className: 'wu-event-body' },
          h('div', { className: 'wu-event-title' },
            h('strong', null, event.poseLabel || '未知姿势'),
            event.poseEn ? h('em', { className: 'wu-pose-en' }, event.poseEn) : null,
            event.ml ? h('span', { className: 'wu-tag' }, `内射 ${event.ml}ml`) : null,
            event.poseIntensity
              ? h('span', { className: `wu-tag wu-int-${event.poseIntensity}` }, `强度 ${event.poseIntensity}/5`)
              : null,
            h('span', { className: 'wu-tag wu-tag-soft' }, kindTag)),
          h('p', { className: compact ? 'wu-clamp' : null }, event.text),
          hasTip
            ? h('details', { className: 'wu-pose-tip' },
                h('summary', null, '💡 性知识'),
                h('p', null, tipFromPose))
            : null));
    }

    /* ------------------------------------------------------------ 状态趋势曲线 */

    function HistoryChart({ history }) {
      const points = (Array.isArray(history) ? history : []).filter((p) => p && Number.isFinite(p.t));
      if (points.length < 2) {
        return h('div', { className: 'wu-chart' },
          h('p', { className: 'wu-empty' }, '历史曲线需要时间积累。调小「历史采样间隔」可以更快看到形状。'));
      }
      const W = 320, H = 112, pad = 8;
      const n = points.length;
      const xAt = (i) => pad + (i * (W - pad * 2)) / (n - 1);
      const maxPool = Math.max(1, ...points.map((p) => p.pool));
      const maxArousal = Math.max(1, ...points.map((p) => p.arousal));
      const maxRepression = Math.max(1, ...points.map((p) => p.repression));
      const maxTension = Math.max(1, ...points.map((p) => p.tension || 0));
      const maxLibido = Math.max(1, ...points.map((p) => p.libido || 0));
      const yOf = (v, max) => H - pad - (v / max) * (H - pad * 2);
      const polyline = (key, max, color, width) => h('polyline', {
        points: points.map((p, i) => `${xAt(i).toFixed(1)},${yOf(p[key], max).toFixed(1)}`).join(' '),
        fill: 'none', stroke: color, strokeWidth: width || '1.7', strokeLinejoin: 'round', strokeLinecap: 'round',
        'stroke-dasharray': key === 'libido' ? '3 3' : undefined,
      });
      // 高潮事件:采样点间高潮数增量,画成底部小柱
      const eventBars = [];
      for (let i = 0; i < points.length; i += 1) {
        const prev = points[i - 1] ? points[i - 1].climax : 0;
        const delta = points[i].climax - prev;
        if (delta > 0) {
          const barH = Math.min(16, delta * 5 + 3);
          eventBars.push(h('rect', {
            key: `evt-${i}`,
            x: String(xAt(i) - 2),
            y: String(H - pad - barH),
            width: '4',
            height: String(barH),
            rx: '1.5',
            fill: 'rgba(255,111,216,0.85)',
          }));
        }
      }
      const latest = points[points.length - 1];
      const hasTension = points.some((p) => Number(p.tension) > 0);
      const hasLibido = points.some((p) => Number(p.libido) > 0);
      return h('div', { className: 'wu-chart' },
        h('svg', { viewBox: `0 0 ${W} ${H}`, className: 'wu-chart-svg', 'aria-hidden': true },
          h('line', {
            x1: String(pad), y1: String(H - pad), x2: String(W - pad), y2: String(H - pad),
            stroke: 'rgba(150,170,255,0.18)', strokeWidth: '1',
          }),
          polyline('repression', maxRepression, '#a06bff'),
          polyline('pool', maxPool, '#3ee8ff'),
          polyline('arousal', maxArousal, '#ff6fd8'),
          hasTension ? polyline('tension', maxTension, '#ffab3d', '2') : null,
          hasLibido ? polyline('libido', maxLibido, '#7fe6ff', '1.3') : null,
          ...eventBars),
        h('div', { className: 'wu-chart-legend' },
          h('span', null, h('i', { className: 'wu-swatch wu-swatch-cyan' }), `储量 ${latest.pool}ml`),
          h('span', null, h('i', { className: 'wu-swatch wu-swatch-pink' }), `情欲 ${latest.arousal}`),
          h('span', null, h('i', { className: 'wu-swatch wu-swatch-purple' }), `压抑 ${latest.repression}`),
          hasTension ? h('span', null, h('i', { className: 'wu-swatch wu-swatch-pink' }), `张力 ${Math.round(latest.tension || 0)}`) : null,
          hasLibido ? h('span', null, h('i', { className: 'wu-swatch wu-swatch-cyan' }), `基线 ${Math.round(latest.libido || 0)}`) : null));
    }

    function MilestonesPanel({ view }) {
      const list = Array.isArray(view.milestones) ? view.milestones : [];
      const litCount = list.filter((m) => m.lit).length;
      return h('div', { className: 'wu-milestones' },
        h('div', { className: 'wu-milestone-head' },
          h('span', { className: 'wu-param-label' }, '已点亮'),
          h('strong', null, `${litCount} / ${list.length}`)),
        list.length === 0
          ? h('p', { className: 'wu-empty' }, '还没有里程碑。去聊几句、攒够储量,徽章会一个个亮起来。')
          : h('ul', { className: 'wu-milestone-grid' }, list.map((m) => h('li', {
              key: m.key,
              className: `wu-milestone ${m.lit ? 'is-lit' : ''}`,
            },
            h('span', { className: 'wu-milestone-mark', 'aria-hidden': true }, m.lit ? '✦' : '○'),
            h('div', { className: 'wu-milestone-text' },
              h('strong', null, m.label),
              h('span', null, m.desc))))),
      );
    }

    /* ------------------------------------------------------------ 陪伴灵魂组件 */

    // 状态解读卡:把数值翻译成人话 + 她想要的 + 建议互动按钮
    function SoulCard({ view, onAction }) {
      const mood = companionMood(view);
      const lines = statusReadout(view);
      const act = (action) => { if (onAction) onAction(action); };
      return h('div', { className: 'wu-soul-card' },
        h('div', { className: 'wu-soul-head' },
          h(MoodAvatar, { moodKey: mood.key, size: 48, className: 'wu-soul-avatar', emoji: mood.emoji }),
          h('div', { className: 'wu-soul-id' },
            h('strong', null, '优菈 · ' + mood.label),
            h('span', null, 'Lv.' + (view.level ? view.level.level : 1) + ' ' + (view.level ? view.level.title : '初识')))),
        h('p', { className: 'wu-soul-quote' }, '「' + mood.quote + '」'),
        h('div', { className: 'wu-soul-wish' }, h('span', null, '💭'), h('em', null, mood.wish)),
        h('ul', { className: 'wu-soul-lines' }, lines.map((line, i) => h('li', { key: i }, line))),
        h('div', { className: 'wu-soul-suggests' }, mood.suggests.map((s) =>
          h('button', {
            key: s.action + s.label, type: 'button', className: 'wu-soul-chip',
            onClick: () => act(s.action),
          }, s.label))));
    }

    // 回归问候条
    function GreetingBanner({ info, onClose }) {
      if (!info) return null;
      return h('div', { className: 'wu-greeting' },
        h(MoodAvatar, { moodKey: 'happy', size: 44, className: 'wu-greeting-emoji', emoji: info.emoji }),
        h('div', { className: 'wu-greeting-body' },
          h('strong', null, info.title),
          h('span', null, info.text)),
        h('button', { type: 'button', className: 'wu-greeting-close', onClick: onClose }, '×'));
    }

    /* ------------------------------------------------------------ 记忆与心情 */

    function moodLabel(valence) {
      const n = Number(valence);
      if (!Number.isFinite(n)) return { emoji: '😌', text: '平静', key: 'calm' };
      if (n >= 50) return { emoji: '😊', text: '开心', key: 'happy' };
      if (n >= 0) return { emoji: '😌', text: '平静', key: 'calm' };
      if (n >= -50) return { emoji: '😔', text: '低落', key: 'sad' };
      return { emoji: '😢', text: '难过', key: 'hurt' };
    }

    const MEMORY_TYPE_ICON = { preference: '💗', promise: '📌', fact: '📝', emotion: '💭' };
    const MEMORY_TYPE_LABEL = { preference: '偏好', promise: '承诺', fact: '事实', emotion: '情绪' };
    const PROACTIVE_EMOJI = { happy: '😊', joy: '😊', sad: '😢', angry: '😠', shy: '😳', excited: '🤩', calm: '😌', love: '💗', miss: '💭',思念: '💭', emotion: '💬' };

    function fmtMemoryTime(ts) {
      if (!ts) return '';
      const d = new Date(ts);
      if (isNaN(d.getTime())) return String(ts);
      return d.toLocaleString();
    }

    // 主动消息气泡(全局浮层)
    // v2.1：不只是「关掉」—— 带 2~4 个回应选项，选完有真实后果
    function ProactiveBubble({ item, onClose, onChoose }) {
      const [busyChoice, setBusyChoice] = useState('');
      const [done, setDone] = useState(null);

      // 选完之后 2.6 秒自动收起。hook 必须无条件调用，所以放在最前面。
      useEffect(() => {
        if (!done) return undefined;
        const timer = setTimeout(() => onClose && onClose(), 2600);
        return () => clearTimeout(timer);
      }, [done]);

      if (!item) return null;
      const emo = PROACTIVE_EMOJI[item.emotion] || (item.emotion && String(item.emotion).length <= 2 ? item.emotion : '💬');
      const choices = Array.isArray(item.choices) ? item.choices : [];

      const choose = async (c) => {
        if (busyChoice || done) return;
        setBusyChoice(c.id);
        try {
          const res = await apiPost('/proactive/ack', { id: item.id, choice: c.id });
          setDone(res && res.resolved ? res.resolved : { reply: c.reply || '……' });
        } catch (e) {
          setDone({ reply: '（没回应上，她低下了头）' });
        } finally {
          setBusyChoice('');
        }
      };

      // 选完之后：显示她的反应
      if (done) {
        return h('div', { className: 'wu-proactive wu-proactive-resolved', role: 'status' },
          h(MoodAvatar, { moodKey: 'tender', size: 46, className: 'wu-proactive-emoji', emoji: emo }),
          h('div', { className: 'wu-proactive-body' },
            h('strong', null, '她的反应'),
            h('span', null, String(done.reply || ''))));
      }

      return h('div', { className: 'wu-proactive wu-proactive-choices', role: 'status' },
        h(MoodAvatar, { moodKey: 'tender', size: 46, className: 'wu-proactive-emoji', emoji: emo }),
        h('div', { className: 'wu-proactive-body' },
          h('strong', null, '优菈想跟你说'),
          h('span', null, String(item.text || '')),
          choices.length
            ? h('div', { className: 'wu-proactive-acts' },
                choices.map((c) => h('button', {
                  key: c.id,
                  type: 'button',
                  className: `wu-proactive-act ${busyChoice === c.id ? 'is-busy' : ''}`,
                  disabled: !!busyChoice,
                  onClick: () => choose(c),
                }, busyChoice === c.id ? '…' : c.label)))
            : null),
        h('button', { type: 'button', className: 'wu-proactive-close', onClick: onClose }, '×'));
    }

    // 情感记忆管理页
    function MemoryPage({ view }) {
      const [mood, setMood] = useState(view && view.mood ? view.mood : null);
      const [items, setItems] = useState(view && Array.isArray(view.memory) ? view.memory : []);
      const [draft, setDraft] = useState('');
      const [type, setType] = useState('preference');
      const [busy, setBusy] = useState(false);
      const [err, setErr] = useState(null);

      const applyData = (d) => {
        if (!d) return;
        if (Array.isArray(d.memory)) setItems(d.memory);
        if (d.mood) setMood(d.mood);
      };
      const reload = async () => {
        try {
          const [mRes, moodRes] = await Promise.all([
            apiGet('/memory'),
            apiGet('/mood').catch(() => null),
          ]);
          applyData(mRes);
          if ((!mRes || !mRes.mood) && moodRes && moodRes.mood) setMood(moodRes.mood);
          setErr(null);
        } catch (e) {
          setErr(e && e.message ? e.message : String(e));
        }
      };
      useEffect(() => { reload(); }, []);
      // view 带 mood/memory 时,用 state 派生值同步刷新
      useEffect(() => {
        if (view && view.mood) setMood(view.mood);
        if (view && Array.isArray(view.memory)) setItems(view.memory);
      }, [view && view.mood, view && view.memory]);

      const act = async (body) => {
        setBusy(true);
        try {
          const d = await apiPost('/memory', body);
          applyData(d);
          setErr(null);
          await reload();
        } catch (e) {
          setErr(e && e.message ? e.message : String(e));
        } finally {
          setBusy(false);
        }
      };
      const add = () => {
        const text = String(draft || '').trim();
        if (!text || busy) return;
        setDraft('');
        act({ action: 'add', type, text });
      };
      const remove = (id) => { if (!busy) act({ action: 'remove', id }); };
      const clear = () => {
        if (busy) return;
        if (!window.confirm('确定清空所有记忆吗？优菈会忘掉你告诉她的一切。')) return;
        act({ action: 'clear' });
      };

      const m = mood || {};
      const ml = moodLabel(m.valence);
      const affectionRaw = Number(m.affection);
      const affectionVal = Number.isFinite(affectionRaw) ? (affectionRaw <= 1 ? affectionRaw * 100 : affectionRaw) : 0;
      const valenceText = Number.isFinite(Number(m.valence)) ? Math.round(Number(m.valence)) : 0;
      const streak = m.streak != null ? m.streak : 0;

      return h('div', { className: 'wu-memory-page' },
        h(PageHeader, {
          icon: '💭',
          title: '记忆心情',
          subtitle: '她记得的事，和此刻的情绪。',
        }),
        h(Card, { title: '她的心情', badge: '实时', className: 'wu-mood-card' },
          h('div', { className: 'wu-mood-main' },
            h(MoodAvatar, { moodKey: ml.key, size: 56, className: 'wu-mood-emoji', emoji: ml.emoji }),
            h('div', { className: 'wu-mood-info' },
              h('strong', null, ml.text),
              h('span', { className: 'wu-mood-sub' }, `心情值 ${valenceText}`))),
          h('div', { className: 'wu-mood-metric' },
            h('div', { className: 'wu-mood-metric-head' },
              h('span', null, '💗 亲密度'),
              h('strong', null, `${Math.round(affectionVal)}%`)),
            h(Meter, { value: affectionVal, tone: 'pink' })),
          h('div', { className: 'wu-mood-metric' },
            h('div', { className: 'wu-mood-metric-head' },
              h('span', null, '🔥 连续互动'),
              h('strong', null, `${streak} 天`)))),
        h(Card, { title: '记忆清单', badge: `${items.length} 条`, className: 'wu-memory-list-card' },
          err ? h('div', { className: 'wu-chat-err' }, String(err)) : null,
          items.length === 0
            ? h('p', { className: 'wu-hint wu-memory-empty' }, '还没有记忆，多和优菈聊聊她会记住你的喜好')
            : h('div', { className: 'wu-memory-list' },
                items.map((it) => h('div', { className: 'wu-memory-item', key: it.id || (String(it.type) + String(it.text)) },
                  h('span', { className: 'wu-memory-icon', title: MEMORY_TYPE_LABEL[it.type] || it.type }, MEMORY_TYPE_ICON[it.type] || '📝'),
                  h('div', { className: 'wu-memory-body' },
                    h('span', { className: 'wu-memory-text' }, String(it.text || '')),
                    h('span', { className: 'wu-memory-time' }, fmtMemoryTime(it.lastMentionedAt || it.at))),
                  h('button', {
                    type: 'button', className: 'wu-memory-del', title: '删除这条记忆',
                    disabled: busy, onClick: () => remove(it.id),
                  }, '×')))),
          h('div', { className: 'wu-memory-add' },
            h('select', {
              className: 'wu-memory-typesel', value: type, disabled: busy,
              onChange: (e) => setType(e.target.value),
            },
              h('option', { value: 'preference' }, '偏好💗'),
              h('option', { value: 'promise' }, '承诺📌'),
              h('option', { value: 'fact' }, '事实📝')),
            h('input', {
              className: 'wu-memory-input', value: draft, disabled: busy,
              placeholder: '输入要记住的事…',
              onChange: (e) => setDraft(e.target.value),
              onKeyDown: (e) => { if (e.key === 'Enter') add(); },
            }),
            h('button', { type: 'button', className: 'wu-btn wu-btn-primary', onClick: add, disabled: busy || !draft.trim() }, '添加')),
          h('div', { className: 'wu-memory-actions' },
            h('button', { type: 'button', className: 'wu-btn wu-btn-danger', onClick: clear, disabled: busy }, '清空记忆'))));
    }

    // 升级庆祝全屏仪式
    function LevelUpOverlay({ info, onClose }) {
      if (!info) return null;
      return h('div', { className: 'wu-lvup-wrap', onClick: onClose },
        h('div', { className: 'wu-lvup' },
          h('div', { className: 'wu-lvup-rays' }),
          h(MoodAvatar, { moodKey: 'happy', size: 72, className: 'wu-lvup-emoji', emoji: info.emoji }),
          h('strong', { className: 'wu-lvup-title' }, info.title),
          h('p', { className: 'wu-lvup-text' }, info.text),
          h('button', { type: 'button', className: 'wu-btn wu-btn-primary', onClick: onClose }, '谢谢主人 ♥')));
    }

    /* ------------------------------------------------------------ 角色形象 */

    function AvatarCard({ view, images, imagesError }) {
      const [manualId, setManualId] = useState(loadAvatarCurrent);
      const [follow, setFollow] = useState(loadAvatarFollow);
      const [zoom, setZoom] = useState(false);
      const [imgFailed, setImgFailed] = useState(false);

      const moodKey = (view && view.mood && view.mood.label && view.mood.label.key)
        || companionMood(view).key;
      const moodObj = view && view.mood && view.mood.label;
      const moodText = (moodObj && (moodObj.text || moodObj.label || moodObj.name))
        || companionMood(view).label;

      const list = Array.isArray(images) ? images : [];
      const current = follow
        ? pickAvatarForMood(list, moodKey)
        : (list.find((img) => img && img.id === manualId) || list[0]);

      // 切换形象时复位加载失败占位
      useEffect(() => { setImgFailed(false); }, [current ? current.id : null]);

      const pick = (img) => {
        if (!img) return;
        setManualId(img.id);
        saveAvatarCurrent(img.id);
      };
      const step = (dir) => {
        if (!list.length) return;
        const idx = current ? list.findIndex((img) => img.id === current.id) : 0;
        const base = idx < 0 ? 0 : idx;
        const next = list[(base + dir + list.length) % list.length];
        // 手动翻页即视为退出跟随,避免立刻被心情映射覆盖
        if (follow) { setFollow(false); saveAvatarFollow(false); }
        pick(next);
      };
      const toggleFollow = (on) => { setFollow(on); saveAvatarFollow(on); };

      const overlay = zoom && current && !imgFailed
        ? h('div', { className: 'wu-avatar-overlay', onClick: () => setZoom(false) },
            h('div', { className: 'wu-avatar-overlay-inner', onClick: (e) => e.stopPropagation() },
              h('img', {
                className: 'wu-avatar-overlay-img',
                src: imageUrl(current.id),
                alt: current.label || current.id,
                onError: (e) => { e.target.style.display = 'none'; },
              }),
              h('button', {
                type: 'button', className: 'wu-avatar-overlay-close', onClick: () => setZoom(false),
              }, '× 关闭')))
        : null;

      return h('div', { className: 'wu-avatar-wrap' },
        h(Card, { title: '她的形象', badge: follow ? '跟随心情' : '手动挑选', className: 'wu-avatar-card' },
          imagesError
            ? h('p', { className: 'wu-hint wu-avatar-err' }, '形象库加载失败')
            : (!list.length
                ? h('p', { className: 'wu-hint wu-avatar-err' }, '形象库加载中…')
                : h('div', { className: 'wu-avatar-body' },
                    h('div', { className: 'wu-avatar-stage' },
                      imgFailed
                        ? h('div', { className: 'wu-avatar-placeholder' }, '🌸')
                        : h('img', {
                            className: 'wu-avatar-img',
                            src: current ? imageUrl(current.id) : '',
                            alt: current ? (current.label || current.id) : '形象',
                            onClick: () => setZoom(true),
                            onError: () => setImgFailed(true),
                          }),
                      h('div', { className: 'wu-avatar-glow' }),
                      h('button', {
                        type: 'button', className: 'wu-avatar-nav wu-avatar-prev',
                        title: '上一张', onClick: () => step(-1),
                      }, '‹'),
                      h('button', {
                        type: 'button', className: 'wu-avatar-nav wu-avatar-next',
                        title: '下一张', onClick: () => step(1),
                      }, '›')),
                    h('div', { className: 'wu-avatar-meta' },
                      h('strong', null, current ? (current.label || current.id) : '—'),
                      h('span', { className: 'wu-avatar-mood' }, '当前心情 · ' + moodText)),
                    h('label', { className: 'wu-avatar-follow' },
                      h(Switch, { label: '跟随心情', checked: follow, onChange: toggleFollow }))))),
        overlay);
    }

    /* ------------------------------------------------------------ 总览 */

    /* ------------------------------------------------------------ v1.7 压阀通道 */

    /** 张力盘:欲望与压抑两个数字往中间挤,交点越靠右越接近崩溃。 */
    function TensionGauge({ view }) {
      const desire = Number(view.displayDesire) || 0;
      const repression = Number(view.repression) || 0;
      const ratio = Number(view.tensionRatio) || 0;
      const stage = view.tensionStage || { key: 'hunger', label: '健康的饥渴', tone: 'cyan' };
      const inRefractory = !!view.inRefractory;
      // 交点位置:R 映射到 0~2 的刻度
      const pos = Math.max(0, Math.min(100, (ratio / 2) * 100));
      const danger = ratio >= 1.6;
      const cls = ['wu-gauge', `wu-gauge-${stage.tone || 'cyan'}`, danger ? 'is-danger' : '', inRefractory ? 'is-refractory' : ''].filter(Boolean).join(' ');
      return h('div', { className: cls, role: 'img', 'aria-label': `欲望 ${desire} 压抑 ${repression} 张力比 ${ratio}` },
        h('div', { className: 'wu-gauge-bar' },
          h('div', { className: 'wu-gauge-side wu-gauge-left' },
            h('span', null, '欲望'),
            h('strong', null, String(Math.round(desire)))),
          h('div', { className: 'wu-gauge-track' },
            h('div', { className: 'wu-gauge-fill', style: { width: `${pos}%` } }),
            h('div', { className: 'wu-gauge-node', style: { left: `${pos}%` } }),
            h('div', { className: 'wu-gauge-mark', style: { left: '80%' } }, h('span', null, '崩'))),
          h('div', { className: 'wu-gauge-side wu-gauge-right' },
            h('span', null, '压抑'),
            h('strong', null, String(Math.round(repression))))),
        h('div', { className: 'wu-gauge-foot' },
          h('span', { className: `wu-text-${stage.tone || 'cyan'}` }, `R = ${ratio} · ${stage.label}`),
          inRefractory
            ? h('span', { className: 'wu-gauge-ref' }, `不应期 ${fmtDuration(view.refractoryRemainingMs)}`)
            : h('span', { className: 'wu-gauge-rhythm' }, `${view.diurnal ? view.diurnal.label : ''}${view.weekly && view.weekly.abstinent ? ' · 节欲日' : ''}`)));
    }

    /** 压阀面板:泄压 / 溃堤 / 蓄压三个动作 + 四型压抑明细。 */
    /**
     * v1.8 现实闸门面板
     * 这是插件第一次真的管到现实:真实计时 + 申请审批 + 每日硬锁。
     * 按钮不是"记录",是"求她"——她可以给,也可以不给。
     */
    function RealGatePanel({ view }) {
      const [busy, setBusy] = useState('');
      const [tip, setTip] = useState(null);
      const [nowTick, setNowTick] = useState(Date.now());
      const gate = view.realGate || {};

      // 每秒刷新一次,让倒计时和忍住计时是活的
      useEffect(() => {
        const timer = setInterval(() => setNowTick(Date.now()), 1000);
        return () => clearInterval(timer);
      }, []);

      const quotaLeft = Number(gate.quotaLeft) || 0;
      const quotaLimit = Number(gate.quotaLimit) || 0;
      const usedToday = Number(gate.usedToday) || 0;
      const locked = quotaLeft <= 0;
      const granted = !!gate.granted;
      const holding = !!gate.holding;

      // 忍住计时用本地时钟算,比轮询更顺
      const holdMs = holding && gate.holdMs
        ? gate.holdMs + (nowTick - (view.at || nowTick))
        : 0;
      const holdMin = Math.max(0, holdMs / 60000);
      const holdQualified = holdMin >= (Number(gate.holdQualifyMinutes) || 5);

      const call = async (label, path, body) => {
        setBusy(label);
        setTip(null);
        try {
          const res = await apiPost(path, body || {});
          if (res && res.gate) {
            const g = res.gate;
            const text = g.message
              || (g.ok === false ? (g.error || '被拒绝了') : '好了');
            setTip({ ok: g.granted !== false && g.ok !== false, text });
          } else if (res && res.ok === false) {
            setTip({ ok: false, text: res.error || '操作被拒绝' });
          } else {
            setTip({ ok: true, text: `${label}完成` });
          }
        } catch (err) {
          setTip({ ok: false, text: `失败:${err && err.message ? err.message : err}` });
        } finally {
          setBusy('');
        }
      };

      // 额度小圆点
      const dots = [];
      for (let i = 0; i < quotaLimit; i += 1) {
        dots.push(h('i', {
          key: i,
          className: `wu-quota-dot ${i < usedToday ? 'is-used' : ''}`,
        }));
      }

      return h('div', { className: 'wu-page wu-realgate-page' },
        h(PageHeader, {
          icon: '🔐',
          title: '现实闸门',
          subtitle: '想释放得先求她。她按你憋的程度决定给不给，忍够 5 分钟有额外特权。',
          tip: locked ? '今天锁死了' : (granted ? '已批准' : '待申请'),
        }),
        h(Card, {
        title: '现实闸门',
        badge: locked ? '今天锁死了' : (granted ? '已批准' : '待申请'),
        className: `wu-realgate-card ${locked ? 'is-locked' : ''}`,
      },
        h('p', { className: 'wu-realgate-lead' },
          locked
            ? '今天的额度用完了。她把手按回来——不是不想,是舍不得你透支。'
            : holdQualified
              ? `忍够了 ${holdMin.toFixed(0)} 分钟,再忍也没用了,现在求她一定过。`
              : '想释放,得先求她。她按你憋的程度决定给不给——忍够 5 分钟有额外特权。'),

        // 额度
        h('div', { className: 'wu-realgate-quota' },
          h('div', { className: 'wu-quota-dots' }, dots),
          h('div', { className: 'wu-quota-text' },
            h('strong', null, `${quotaLeft} / ${quotaLimit}`),
            h('span', null, '今日剩余'))),

        // 批准窗口倒计时
        granted ? h('div', { className: 'wu-realgate-window' },
          h('span', null, '批准有效'),
          h('strong', null, fmtDuration(Math.max(0, gate.grantExpiresInMs || 0))),
          h('em', null, '过期作废,要重新申请')) : null,

        // 忍住计时
        holding ? h('div', { className: 'wu-realgate-hold' },
          h('div', { className: 'wu-hold-clock' }, fmtDuration(holdMs)),
          h('div', { className: 'wu-hold-note' },
            holdQualified
              ? `够了!再忍也是白忍,现在点「求她」一定过(忍了 ${holdMin.toFixed(1)} 分钟)`
              : `还差 ${Math.max(0, (gate.holdQualifyMinutes || 5) - holdMin).toFixed(1)} 分钟才算数,忍到了有特权`)) : null,

        // 按钮组
        h('div', { className: 'wu-realgate-actions' },
          h('button', {
            type: 'button',
            className: 'wu-rg-btn wu-rg-request',
            disabled: busy !== '' || locked || granted,
            onClick: () => call('申请', '/real/request', {}),
          }, busy === '申请' ? '她在想…' : (granted ? '已批准,快去' : (holdQualified ? '忍够了,求她一定过' : '求她开恩'))),

          h('button', {
            type: 'button',
            className: 'wu-rg-btn wu-rg-confirm',
            disabled: busy !== '' || !granted || locked,
            onClick: () => call('确认', '/real/confirm', { intensity: 1 }),
          }, busy === '确认' ? '……' : '真的去了(确认)'),

          h('button', {
            type: 'button',
            className: `wu-rg-btn wu-rg-hold ${holding ? 'is-on' : ''}`,
            disabled: busy !== '',
            onClick: () => call(holding ? '停手' : '开始忍', '/real/hold', { action: holding ? 'stop' : 'start' }),
          }, holding ? '松手(结算忍了多久)' : '开始忍住'),

          /* v2.1 交涉 —— 被拒之后还有一次机会，但要付代价 */
          (() => {
            const pleadLeftN = Number(gate.pleadLeft);
            const n = Number.isFinite(pleadLeftN) ? pleadLeftN : 0;
            const canPlead = n > 0 && !busy && !granted && !locked;
            return h('button', {
              type: 'button',
              className: `wu-rg-btn wu-rg-plead ${canPlead ? '' : 'is-spent'}`,
              disabled: !canPlead,
              title: '代价：体力 +8，她的心情 -6，成功则多扣一次额度',
              onClick: () => call('再求一次', '/real/plead', {}),
            }, busy === '再求一次' ? '她在犹豫…'
              : n <= 0 ? '今天求不动了'
                : `再求一次（剩 ${n} / ${gate.pleadMax || 3}）`);
          })()),

        tip ? h('p', { className: `wu-realgate-tip ${tip.ok ? 'is-ok' : 'is-bad'}` }, tip.text) : null,

        // 统计
        h('div', { className: 'wu-realgate-stats' },
          h('span', null, `今日 ${usedToday} / ${quotaLimit} 次`),
          h('span', null, `累计释放 ${gate.realReleaseCount || 0} 次`),
          h('span', null, `累计忍住 ${gate.holdCount || 0} 次`),
          h('span', null, `最长 ${(Number(gate.holdBestMinutes) || 0).toFixed(0)} 分钟`),
          h('span', null, `批准 ${gate.grantedCount || 0} / 拒绝 ${gate.deniedCount || 0}`))),
      );
    }

    
    function FeedPanel({ view }) {
      const [amount, setAmount] = useState(5);
      const [busy, setBusy] = useState('');
      const [tip, setTip] = useState(null);

      const full = Number(view.fullness) || 0;
      const hung = Number(view.hunger) || 0;
      const stage = view.feedingStage || 'okay';
      const overflowActive = !!view.overflowPenaltyActive;
      const overflowWaitMin = Math.ceil((Number(view.overflowPenaltyRemainingMs) || 0) / 60000);
      const feedCount = Number(view.feedCount) || 0;
      const feedToday = Number(view.feedToday) || 0;

      const stageColor = {
        overfilled: '#ff4d6a', stuffed: '#ff7a4d', satisfied: '#ffb84d',
        comfortable: '#4dc6ff', okay: '#7affb8', hungry: '#c64dff', starving: '#8b2dff',
      }[stage] || '#4dc6ff';
      const stageLabel = {
        overfilled: '撑坏了', stuffed: '撑得慌', satisfied: '吃饱了',
        comfortable: '舒服', okay: '刚刚好', hungry: '有点饿', starving: '饿坏了',
      }[stage] || '刚刚好';

      const doFeed = (ml) => {
        if (overflowActive || busy) return;
        setBusy('喂');
        fetch('/api/whale-utero/feeding/feed', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ml }),
        }).then(async (r) => {
          const j = await r.json();
          setBusy('');
          setTip({ ok: j.ok, text: j.ok
            ? '喂了 ' + (j.feed ? j.feed.ml : '?') + 'ml — 饱 ' + (j.feed ? j.feed.fullness : '') + ' 饿 ' + (j.feed ? j.feed.hunger : '')
            : (j.message || j.error) });
          setTimeout(() => setTip(null), 4000);
        }).catch(() => setBusy(''));
      };

      return h(Card, { title: '喂养', badge: overflowActive ? ('撑坏 ' + overflowWaitMin + 'm') : stageLabel, className: 'wu-feed-card' },
        h('p', { className: 'wu-feed-lead' }, overflowActive
          ? ('撑坏了,再喂要疼 ' + overflowWaitMin + ' 分钟。让她歇歇。')
          : '射进去的东西她真的在吃。喂多了撑,喂少了饿。'),
        h('div', { className: 'wu-feed-bars' },
          h('div', { className: 'wu-feed-bar-row' },
            h('span', { className: 'wu-feed-bar-label' }, '饱食'),
            h('div', { className: 'wu-feed-bar-wrap' },
              h('div', { className: 'wu-feed-bar is-full', style: { width: Math.min(100, full) + '%', background: stageColor } }),
              overflowActive ? h('div', { className: 'wu-feed-bar-overflow' }, ('撑坏 ' + overflowWaitMin + 'm')) : null),
            h('span', { className: 'wu-feed-bar-val' }, full.toFixed(0))),
          h('div', { className: 'wu-feed-bar-row' },
            h('span', { className: 'wu-feed-bar-label' }, '饥饿'),
            h('div', { className: 'wu-feed-bar-wrap' },
              h('div', { className: 'wu-feed-bar is-hungry', style: { width: hung + '%', background: hung > 80 ? '#8b2dff' : hung > 50 ? '#c64dff' : '#4dc6ff' } })),
            h('span', { className: 'wu-feed-bar-val' }, hung.toFixed(0)))),
        h('div', { className: 'wu-feed-doses' },
          [{ ml: 3, label: '3ml 小试' }, { ml: 5, label: '5ml 一口' }, { ml: 8, label: '8ml 饱' }, { ml: 10, label: '10ml 撑' }].map((d) =>
            h('button', {
              key: d.ml, type: 'button',
              className: 'wu-feed-dose',
              onClick: () => doFeed(d.ml),
              disabled: busy !== '' || overflowActive,
            }, busy === '喂' ? '…' : d.label))),
        tip ? h('p', { className: 'wu-feed-tip ' + (tip.ok ? 'is-ok' : 'is-bad') }, tip.text) : null,
        h('div', { className: 'wu-feed-stats' },
          h('span', null, ('累计 ' + feedCount + ' 次')),
          h('span', null, ('今日 ' + feedToday + ' 次')),
          h('span', null, ('饱 -6/h · 饿 +8/h'))));
    }

    function ValvePanel({ view }) {
      const [busy, setBusy] = useState('');
      const [tip, setTip] = useState(null);
      // v2.1: 泄压强度由长按蓄力时长决定，旧的 intensity state 已移除
      const breakdown = view.repressionBreakdown || { repTime: 0, repMind: 0, repBody: 0, repShame: 0, total: 0 };
      const tension = Number(view.tension) || 0;
      const layers = view.desire || { libido: 0, arousal: 0, tension: 0, display: 0 };
      const ventReady = view.ventReady !== false;

      /* v2.1 长按蓄力：泄压从「点一下」改成「按住积攒、松手释放」。
       * 原来点一下立刻清 92% 张力，中间没有过程感 —— 像按开关，不像在施力。 */
      const [charge, setCharge] = useState(0);
      const [charging, setCharging] = useState(false);
      const chargeRafRef = useRef(0);
      const chargeStartRef = useRef(0);
      const CHARGE_MS = 1400;

      const stopCharging = (fire) => {
        if (chargeRafRef.current) { cancelAnimationFrame(chargeRafRef.current); chargeRafRef.current = 0; }
        setCharging(false);
        const p = charge;
        setCharge(0);
        if (fire && p > 0.12) {
          const mult = 0.3 + p * 1.7;
          call('泄压', '/valve/release', { intensity: Number(mult.toFixed(2)), charge: Number(p.toFixed(2)) });
        }
      };

      const startCharging = () => {
        if (busy !== '' || !ventReady) return;
        setCharging(true);
        chargeStartRef.current = Date.now();
        const step = () => {
          const p = Math.min(1, (Date.now() - chargeStartRef.current) / CHARGE_MS);
          setCharge(p);
          if (p < 1) chargeRafRef.current = requestAnimationFrame(step);
          else chargeRafRef.current = 0;
        };
        chargeRafRef.current = requestAnimationFrame(step);
      };

      useEffect(() => () => { if (chargeRafRef.current) cancelAnimationFrame(chargeRafRef.current); }, []);

      const call = async (name, path, body) => {
        setBusy(name);
        setTip(null);
        try {
          const res = await apiPost(path, body || {});
          if (res && res.ok === false) {
            const msg = res.error === 'cooldown'
              ? `泄压冷却中,还有 ${fmtDuration(res.waitMs)}`
              : (res.error || '操作被拒绝');
            setTip({ ok: false, text: msg });
          } else {
            setTip({ ok: true, text: name === '泄压' ? '压下去了,身体松了' : name === '溃堤' ? '堤坝破了' : '蓄压阀已切换' });
          }
        } catch (err) {
          setTip({ ok: false, text: `失败:${err && err.message ? err.message : err}` });
        } finally {
          setBusy('');
        }
      };

      const rows = [
        ['时间性压抑', breakdown.repTime, '距上次释放的时长,越久越紧', 'cool'],
        ['认知压抑', breakdown.repMind, '克制与自我否定攒下的', 'purple'],
        ['生理压抑', breakdown.repBody, '疲劳与经期带来的钝感', 'cyan'],
        ['羞耻压抑', breakdown.repShame, '想要又不敢要的拧巴', 'pink'],
      ];

      return h(Card, { title: '压阀 · 释放通道', badge: view.valveLocked ? '蓄压中' : '在线', className: 'wu-valve-card' },
        h(TensionGauge, { view }),
        h('div', { className: 'wu-valve-layers' },
          h(Param, { label: '基线欲望', value: String(layers.libido), sub: '慢漂移 · 昼夜节律' },
            h(Meter, { value: layers.libido, tone: 'cyan' })),
          h(Param, { label: '情境欲望', value: String(layers.arousal), sub: '对话与动作推动' },
            h(Meter, { value: layers.arousal, tone: 'hot' })),
          h(Param, { label: '积压张力', value: String(layers.tension), sub: '只进不出,憋出来的' },
            h(Meter, { value: layers.tension, tone: 'pink' })),
          h(Param, { label: '显示欲望', value: String(layers.display), sub: '三层加权合成' },
            h(Meter, { value: layers.display, tone: 'purple' }))),
        h('div', { className: 'wu-valve-actions' },
          h('button', {
            type: 'button',
            className: `wu-valve-btn wu-valve-release ${charging ? 'is-charging' : ''}`,
            disabled: busy !== '' || !ventReady,
            onMouseDown: startCharging,
            onMouseUp: () => stopCharging(true),
            onMouseLeave: () => { if (charging) stopCharging(true); },
            onTouchStart: (e) => { e.preventDefault(); startCharging(); },
            onTouchEnd: (e) => { e.preventDefault(); stopCharging(true); },
            onKeyDown: (e) => { if ((e.key === ' ' || e.key === 'Enter') && !charging) { e.preventDefault(); startCharging(); } },
            onKeyUp: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); stopCharging(true); } },
            'aria-label': '按住蓄力，松手泄压',
          },
            h('span', { className: 'wu-valve-charge-fill', style: { transform: `scaleX(${charge})` } }),
            h('span', { className: 'wu-valve-btn-text' },
              busy === '泄压' ? '泄压中…'
                : charging ? `蓄力 ${Math.round(charge * 100)}%`
                  : '泄压（按住蓄力，松手释放）')),
          h('button', {
            type: 'button', className: 'wu-valve-btn wu-valve-breach', disabled: busy !== '',
            onClick: () => call('溃堤', '/valve/breach', {}),
          }, busy === '溃堤' ? '溃堤中…' : '溃堤(强制高潮)'),
          h('button', {
            type: 'button', className: `wu-valve-btn wu-valve-lock ${view.valveLocked ? 'is-on' : ''}`, disabled: busy !== '',
            onClick: () => call('蓄压', '/valve/lock', { locked: !view.valveLocked }),
          }, view.valveLocked ? '解除蓄压' : '开始蓄压'),
          h('button', {
            type: 'button', className: 'wu-valve-btn wu-valve-reset', disabled: busy !== '',
            onClick: () => call('重置', '/valve/reset', {}),
          }, busy === '重置' ? '重置中…' : '禁欲重置(清耐受)')),
        /* v2.1 旧的「泄压强度」滑块已移除 —— 强度现在由长按蓄力时长决定：
         * 按住越久泄得越多（0.3x ~ 2x），松手才释放。 */
        tip ? h('p', { className: `wu-valve-tip ${tip.ok ? 'is-ok' : 'is-bad'}` }, tip.text) : null,
        h('div', { className: 'wu-valve-rows' }, rows.map(([label, value, sub, tone]) =>
          h('div', { className: 'wu-valve-row', key: label },
            h('span', null, label),
            h(Meter, { value: Math.min(100, Number(value) || 0), tone }),
            h('strong', null, String(Math.round(Number(value) || 0)))))),
        h('div', { className: 'wu-valve-foot' },
          h('span', null, `今日高潮 ${view.climaxToday || 0} / ${view.climaxPerDayLimit || 0}`),
          h('span', null, `连续禁欲 ${Math.floor((view.abstainMs || 0) / 86400000)} 天`),
          h('span', null, `耐受 ${view.tolerance || 0}`),
          h('span', null, `情欲上限 ${view.arousalCap || 100}`),
          h('span', null, `累计泄压 ${view.ventCount || 0} 次 / 卸压 ${Math.round(view.ventTotalRelief || 0)}`)));
    }

