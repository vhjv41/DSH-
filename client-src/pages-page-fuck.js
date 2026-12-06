    function FuckPage({ view }) {
      const [pose, setPose] = useState('');
      const [intensity, setIntensity] = useState(3);
      const [depth, setDepth] = useState(3);
      const [rhythm, setRhythm] = useState('normal');
      const [duration, setDuration] = useState(15);
      const [creampie, setCreampie] = useState(true);
      const [foreplay, setForeplay] = useState(true);
      const [clitoris, setClitoris] = useState(true);
      const [dirtyTalk, setDirtyTalk] = useState(false);
      const [restrain, setRestrain] = useState(false);
      const [edging, setEdging] = useState(false);
      const [busy, setBusy] = useState(false);
      const [result, setResult] = useState(null);
      const [showPoses, setShowPoses] = useState(false);

      // v2.2：这行在插入过程模式代码时被误删过一次，导致 FuckPage 整页崩
      // （ReferenceError: poses is not defined → slot.crashed → 主区域全空）
      const poses = Array.isArray(view.poseList) ? view.poseList : [];

      /* v2.2 过程模式 —— 把 duration 分钟压缩成 3~5 段直播。
       * 原来点「开始」0.02 秒出结算单，中间什么都没有。
       * 现在会一段一段走：每段 1.2 秒，她说话、数值实时变、你可以中途停/加速/结束。 */
      const [stage, setStage] = useState('idle');   // idle | running | done
      const [sessionId, setSessionId] = useState('');
      const [segInfo, setSegInfo] = useState(null); // { seg, segTotal, progress, done, line, live }
      const [segLog, setSegLog] = useState([]);     // 走过的每一段文案
      const [segMs, setSegMs] = useState(1200);
      const [paused, setPaused] = useState(false);
      const [speed, setSpeed] = useState(1);
      const sessionStepRef = useRef(null);
      const pausedRef = useRef(false);
      const speedRef = useRef(1);

      useEffect(() => { pausedRef.current = paused; }, [paused]);
      useEffect(() => { speedRef.current = speed; }, [speed]);

      const clearStepper = () => {
        if (sessionStepRef.current) { clearTimeout(sessionStepRef.current); sessionStepRef.current = 0; }
      };
      useEffect(() => () => clearStepper(), []);

      /* 走一段：调 /fuck/step，把结果追加到日志；走完自动 finish */
      const advanceOne = async (id, totalSegs) => {
        try {
          const r = await apiPost('/fuck/step', { id });
          if (!r || r.ok === false) {
            await doFinish(id, 1);
            return;
          }
          setSegInfo(r);
          setSegLog((cur) => [...cur, { seg: r.seg, text: r.line.text, tone: r.line.tone, live: r.live }]);
          // v2.3 广播进度，让悬浮条能显示
          publishLiveTask({ kind: 'fuck', tab: 'fuck', progress: r.progress, at: Date.now() });
          if (r.done) {
            await doFinish(id, 1);
          } else {
            scheduleNext(id, totalSegs);
          }
        } catch (e) {
          // 网络挂了也要收尾，不能让会话卡住
          await doFinish(id, 0.5);
        }
      };

      const scheduleNext = (id, totalSegs) => {
        clearStepper();
        const wait = Math.max(320, segMs / Math.max(1, speedRef.current));
        sessionStepRef.current = setTimeout(async () => {
          if (pausedRef.current) {
            // 暂停中：每 200ms 检查一次是否恢复
            sessionStepRef.current = setTimeout(() => scheduleNext(id, totalSegs), 200);
            return;
          }
          await advanceOne(id, totalSegs);
        }, wait);
      };

      const doFinish = async (id, completion) => {
        clearStepper();
        setStage('done');
        publishLiveTask(null);   // v2.3: 结束了就收起悬浮条
        try {
          const d = await apiPost('/fuck/finish', { id, completion: Number.isFinite(completion) ? completion : 1 });
          setResult(d && d.fuck ? d.fuck : null);
        } catch (e) {
          setResult({ ok: false, error: 'network', message: '结算失败: ' + e.message });
        }
        setBusy(false);
      };

      const startProcess = async () => {
        setBusy(true);
        setResult(null);
        setSegInfo(null);
        setSegLog([]);
        setPaused(false);
        setSpeed(1);
        try {
          const d = await apiPost('/fuck/start', {
            pose, intensity, depth, rhythm, duration,
            creampie, foreplay, clitoris, dirtyTalk, restrain, edging,
          });
          if (!d || !d.session || d.session.ok === false || !d.session.id) {
            setResult(d && d.session ? d.session : { ok: false, message: '开不了' });
            setBusy(false);
            return;
          }
          setSessionId(d.session.id);
          setSegMs(Number(d.session.segMs) || 1200);
          setStage('running');
          scheduleNext(d.session.id, d.session.segCount);
        } catch (e) {
          setResult({ ok: false, error: 'network', message: '请求失败: ' + e.message });
          setBusy(false);
        }
      };

      /* 中途叫停：按当前进度结算 */
      const abortProcess = async () => {
        clearStepper();
        const id = sessionId;
        const completion = segInfo && segInfo.segTotal
          ? Math.max(0, (segInfo.seg || 0) / segInfo.segTotal)
          : 0;
        setStage('done');
        try {
          const d = await apiPost('/fuck/abort', { id });
          setResult(d && d.fuck ? d.fuck : null);
        } catch (e) {
          setResult({ ok: false, error: 'network', message: '停止失败: ' + e.message });
        }
        setBusy(false);
      };


      const refractory = (view.refractoryRemainingMs || 0) > 0;
      const exhausted = (view.exhaustion || 0) >= 95;

      /* v2.1 实时预演 —— 改任何一个参数，立刻算出「这么干会怎样」。
       * 原来 11 个参数全选好、点了才知道结果，中间完全没有反馈，就是在填表单。
       * 现在把 doFuck 的核心公式镜像一份到前端，参数一变就重算。
       * 注意：这是**预演**不是真算，随机项取期望值；真值以后端 doFuck 为准。 */
      const forecast = (() => {
        const cap = Math.max(1, Number(view.capacityMl) || 120);
        const poolNow = Math.max(0, Number(view.pool) || 0);
        const exhaustGain = 0.55 * intensity * duration;
        const exhaustAfter = Math.min(100, (Number(view.exhaustion) || 0) + exhaustGain);
        const depthFactor = 0.5 + depth * 0.15;
        const rhythmFactor = { slow: 0.7, normal: 1.0, fast: 1.5, varied: 1.25 }[rhythm] || 1;
        const climaxes = Math.max(1, Math.round(
          1.2 * (clitoris ? 1.8 : 1) * (foreplay ? 1.35 : 1) * (dirtyTalk ? 1.25 : 1)
          * (restrain ? 1.3 : 1) * (0.6 + intensity * 0.18) * rhythmFactor * (duration / 15),
        ));
        const injected = creampie
          ? Math.round((2 + intensity * 0.8) * depthFactor * (duration / 15) * 10) / 10
          : 0;
        const poolPct = Math.round((Math.min(cap * 1.5, poolNow + injected) / cap) * 100);
        const overflowed = poolPct >= 100;
        const repNow = Math.max(0, Number(view.repression) || 0);
        const repAfter = Math.round(repNow * 0.55 * 10) / 10;
        const arousalAfter = Math.min(100, (Number(view.arousal) || 0) + 15 + intensity * 6);
        const todayCount = Number(view.climaxToday) || 0;
        const dayLimit = Number(view.climaxPerDayLimit) || 4;
        const overLimit = dayLimit > 0 && todayCount + climaxes > dayLimit;
        let level = 'ok';
        let warn = '';
        if (exhaustAfter >= 95) { level = 'bad'; warn = '体力会被榨干，之后得休很久'; }
        else if (exhaustAfter >= 80) { level = 'warn'; warn = '会累到腿软，但还能撑'; }
        else if (overLimit) { level = 'warn'; warn = `超出今日额度 ${todayCount + climaxes - dayLimit} 次，她会不舒服`; }
        else if (overflowed) { level = 'warn'; warn = '池子会撑满溢出，浪费的部分转成张力'; }
        return { climaxes, exhaustAfter: Math.round(exhaustAfter), injected, poolPct, overflowed,
          repAfter, arousalAfter, overLimit, level, warn };
      })();

      /* v2.1 她中途插话 —— 做爱的过程里她会说话，不是只有结算单。
       * 按下之后按当前参数挑一条她的反应，每 1.6~2.3 秒换一句，
       * 拖着越久说得越多、越撑不住 —— 你能看着她一点点失控。 */
      const [liveLine, setLiveLine] = useState(null);
      const liveTimerRef = useRef(0);
      const liveCountRef = useRef(0);

      const liveToneOf = () => {
        const pressure = intensity * 0.28 + (duration / 60) * 0.5 + (depth - 1) * 0.06
          + (restrain ? 0.18 : 0) + (dirtyTalk ? 0.1 : 0) + (edging ? 0.12 : 0);
        const n = liveCountRef.current;
        if (n < 2) return pressure > 0.9 ? 'startRough' : 'start';
        if (pressure > 1.35) return n > 6 ? 'collapse' : 'hard';
        if (pressure > 1.0) return n > 5 ? 'hard' : 'mid';
        return n > 5 ? 'mid' : 'soft';
      };

      const startLiveTalk = () => {
        liveCountRef.current = 0;
        if (liveTimerRef.current) { clearInterval(liveTimerRef.current); liveTimerRef.current = 0; }
        liveTimerRef.current = setInterval(() => {
          const tone = liveToneOf();
          /* v2.5：优先用组合生成器现拼（92,400 种组合，几乎不会重复）。
           * tone 映射到压力档：start/startRough→low，soft/mid→mid，hard/collapse→high */
          const compBucket = (tone === 'hard' || tone === 'collapse') ? 'high'
            : (tone === 'soft' || tone === 'mid') ? 'mid' : 'low';
          let text;
          try {
            text = composeLiveLine(compBucket);
          } catch (_) {
            // 兜底：走固定池（原有 60 条，只增加不重写）
            const basePool = LIVE_LINES[tone] || LIVE_LINES.soft;
            const extraPool = LIVE_EXTRA[tone] || [];
            const pool = [...basePool, ...extraPool];
            text = pool[Math.floor(Math.random() * pool.length)];
          }
          // 15% 概率追加一句身体细节
          if (Math.random() < 0.15) {
            text += BODY_DETAIL_LINES[Math.floor(Math.random() * BODY_DETAIL_LINES.length)];
          }
          setLiveLine({ text, tone });
          liveCountRef.current += 1;
        }, 1800);
      };

      const stopLiveTalk = () => {
        if (liveTimerRef.current) { clearInterval(liveTimerRef.current); liveTimerRef.current = 0; }        setLiveLine(null);
      };

      useEffect(() => () => {
        if (liveTimerRef.current) { clearInterval(liveTimerRef.current); liveTimerRef.current = 0; }
      }, []);

      /* v2.4 她主动事件 —— 每 2.8 秒掷一次骰子。
       * 掷中就插一个「她正在做什么」，并给你 2~3 个应对选项；
       * 选完立刻有真实后果（改情欲/张力/体力），不是只能看着。 */
      const [herEvent, setHerEvent] = useState(null);
      const [herLog, setHerLog] = useState([]);
      const herRollRef = useRef(0);
      const herFrameRef = useRef({ arousal: 0, tension: 0, exhaustion: 0 });
      const pressureRef = useRef(1);

      const stopHerEvents = () => {
        if (herRollRef.current) { clearInterval(herRollRef.current); herRollRef.current = 0; }
        setHerEvent(null);
      };

      const startHerEvents = () => {
        herFrameRef.current = {
          arousal: Number(view.arousal) || 0,
          tension: Number(view.tension) || 0,
          exhaustion: Number(view.exhaustion) || 0,
        };
        pressureRef.current = intensity * 0.28 + (duration / 60) * 0.5 + (depth - 1) * 0.06
          + (restrain ? 0.18 : 0) + (dirtyTalk ? 0.1 : 0);
        if (herRollRef.current) clearInterval(herRollRef.current);
        herRollRef.current = setInterval(() => {
          setHerEvent((cur) => {
            if (cur) return cur;   // 已有一个待处理就不叠新的
            const ctx = {
              pressure: pressureRef.current,
              tension: herFrameRef.current.tension,
              exhaustion: herFrameRef.current.exhaustion,
              dirtyTalk,
            };
            const rate = Math.max(0.2, Math.min(0.7, 0.35 + (ctx.pressure - 0.6) * 0.22));
            if (Math.random() > rate) return null;
            const pool = HER_EVENTS.filter((e) => !e.cond || e.cond(ctx));
            if (!pool.length) return null;
            const totalW = pool.reduce((a, b) => a + b.weight, 0);
            let r = Math.random() * totalW;
            let picked = pool[pool.length - 1];
            for (const e of pool) { r -= e.weight; if (r <= 0) { picked = e; break; } }
            return {
              key: picked.key,
              text: picked.text,
              choices: picked.choices.map((c) => ({ id: c.id, label: c.label })),
              at: Date.now(),
            };
          });
        }, 2800);
      };

      const answerHer = (choiceId) => {
        if (!herEvent) return;
        const ev = HER_EVENTS.find((e) => e.key === herEvent.key);
        const c = ev && ev.choices.find((x) => x.id === choiceId);
        if (!c) { setHerEvent(null); return; }
        const f = herFrameRef.current;
        const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
        if (Number.isFinite(c.effect.arousal)) f.arousal = clamp(f.arousal + c.effect.arousal, 0, 140);
        if (Number.isFinite(c.effect.tension)) f.tension = clamp(f.tension + c.effect.tension, 0, 100);
        if (Number.isFinite(c.effect.exhaustion)) f.exhaustion = clamp(f.exhaustion + c.effect.exhaustion, 0, 100);
        setHerLog((cur) => [...cur, { key: herEvent.key, choice: choiceId, reply: c.reply, at: Date.now() }]);
        setHerEvent(null);
      };

      useEffect(() => () => {
        if (herRollRef.current) { clearInterval(herRollRef.current); herRollRef.current = 0; }
      }, []);

      const go = async () => {
        setBusy(true);
        setResult(null);
        startLiveTalk();   // v2.1: 过程里她开始有反应
        startHerEvents();  // v2.4: 她开始主动做事
        try {
          const d = await apiPost('/fuck', {
            pose, intensity, depth, rhythm, duration,
            creampie, foreplay, clitoris, dirtyTalk, restrain, edging,
          });
          setResult(d && d.fuck ? d.fuck : null);
        } catch (e) {
          setResult({ ok: false, error: 'network', message: '请求失败: ' + e.message });
        }
        stopLiveTalk();    // v2.1: 结束后停在结算单
        stopHerEvents();   // v2.4: 她不再主动了
        setBusy(false);
      };

      /* ---------- v2.2 过程模式：进行中 ---------- */
      if (stage === 'running') {
        const prog = segInfo ? segInfo.progress : 0;
        const total = segInfo ? segInfo.segTotal : (forecast ? 3 : 3);
        return h('div', { className: 'wu-proc' },
          h('div', { className: 'wu-proc-head' },
            h('b', null, '💞 正在进行'),
            h('em', null, `${Math.round(prog * 100)}%`)),
          h('div', { className: 'wu-proc-bar' },
            h('div', { className: 'wu-proc-bar-fill', style: { width: `${Math.round(prog * 100)}%` } })),
          h('div', { className: 'wu-proc-meta' },
            h('span', null, `第 ${Math.min((segInfo ? segInfo.seg : 0) + 1, total)} / ${total} 段`),
            h('span', null, paused ? '⏸ 暂停中' : (speed > 1 ? '⏩ 加速中' : '▶ 进行中'))),

          // 她说的话（滚动日志，最新的在下面）
          h('div', { className: 'wu-proc-lines' },
            segLog.length
              ? segLog.slice(-8).map((l, i) => h('p', {
                  key: `${l.seg}-${i}`,
                  className: `wu-proc-line wu-proc-${l.tone}${i === segLog.slice(-8).length - 1 ? ' is-latest' : ''}`,
                }, l.text))
              : h('p', { className: 'wu-proc-wait' }, '她轻轻吸了口气，还没开始…')),

          // 实时数值
          segInfo && segInfo.live
            ? h('div', { className: 'wu-proc-live' },
                h('div', null, h('span', null, '高潮'), h('b', null, `${segInfo.live.climaxesSoFar}`)),
                h('div', null, h('span', null, '射入'), h('b', null, `${segInfo.live.poolGain}ml`)),
                h('div', null, h('span', null, '体力'), h('b', null, `${Math.round(100 - segInfo.live.exhaustAfter)}`)),
                h('div', null, h('span', null, '情欲'), h('b', null, `${Math.round(segInfo.live.arousalAfter)}`)))
            : null,

          // 中途控件
          h('div', { className: 'wu-proc-actions' },
            h('button', {
              type: 'button', className: `wu-proc-btn ${paused ? 'is-on' : ''}`,
              onClick: () => setPaused(!paused),
            }, paused ? '▶ 继续' : '⏸ 停一下'),
            h('button', {
              type: 'button', className: `wu-proc-btn ${speed > 1 ? 'is-on' : ''}`,
              onClick: () => setSpeed((cur) => (cur > 1 ? 1 : 1.8)),
            }, speed > 1 ? '⏩ 已加速' : '⏩ 加速'),
            h('button', {
              type: 'button', className: 'wu-proc-btn wu-proc-abort',
              onClick: abortProcess,
            }, '🛑 结束（按进度结算）')));
      }

      /* ---------- 阻塞提示 ---------- */
      if (refractory || exhausted) {
        return h('div', { className: 'wu-fuck-blocked' },
          h('div', { className: 'wu-fuck-blocked-icon' }, exhausted ? '😮‍💨' : '⏳'),
          h('h3', null, exhausted ? '她太累了' : '还在不应期'),
          h('p', null, exhausted
            ? `体力只剩 ${Math.round(view.exhaustion)}，去养护页洗个热水澡能回血，或者干脆让她睡一会。`
            : `还要等 ${Math.ceil((view.refractoryRemainingMs || 0) / 60000)} 分钟。这期间可以喂食、洗澡、聊天，或者直接去压阀释放。`),
          h('div', { className: 'wu-fuck-blocked-actions' },
            h('button', {
              onClick: () => apiPost('/valve/reset', {}).catch(() => {}),
            }, '⏭ 强行解除不应期'),
            h('span', { className: 'wu-fuck-warn' }, '解除会让她第二天更累')));
      }

      const IntensityRow = ({ label, value, setValue, hint }) =>
        h('div', { className: 'wu-fuck-row' },
          h('div', { className: 'wu-fuck-label' },
            h('b', null, label),
            h('small', null, hint)),
          h('div', { className: 'wu-fuck-opts' },
            [1, 2, 3, 4, 5].map((n) => h('button', {
              key: n,
              className: `wu-fuck-opt ${value === n ? 'on' : ''}`,
              onClick: () => setValue(n),
            }, String(n)))));

      const ToggleRow = ({ label, value, setValue, hint }) =>
        h('div', { className: 'wu-fuck-toggle' },
          h('div', null,
            h('b', null, label),
            h('small', null, hint)),
          h('button', {
            className: `wu-fuck-sw ${value ? 'on' : ''}`,
            onClick: () => setValue(!value),
          }, value ? 'ON' : 'OFF'));

      return h('div', { className: 'wu-fuck-page wu-page' },
        h(PageHeader, {
          icon: '🔥',
          title: '做爱',
          subtitle: '选姿势、调强度、开玩法。开始后可以暂停、加速、随时结束按进度结算。',
          tip: view.arousalStage ? view.arousalStage.label : '平静',
        }),
        /* 顶部状态条 */
        h('div', { className: 'wu-fuck-status' },
          h('div', { className: 'wu-fuck-stat' },
            h('em', null, '情欲'), h('b', null, Math.round(view.arousal || 0))),
          h('div', { className: 'wu-fuck-stat' },
            h('em', null, '储量'), h('b', null, Math.round(view.poolPercent || 0) + '%')),
          h('div', { className: 'wu-fuck-stat' },
            h('em', null, '润滑'), h('b', null, Math.round(view.lubrication || 0))),
          h('div', { className: 'wu-fuck-stat' },
            h('em', null, '体力'), h('b', { className: (view.exhaustion || 0) > 70 ? 'bad' : '' }, Math.round(100 - (view.exhaustion || 0)))),
          h('div', { className: 'wu-fuck-stat' },
            h('em', null, '压抑'), h('b', null, Math.round(view.repression || 0))),
          h('div', { className: 'wu-fuck-stat' },
            h('em', null, '今日高潮'), h('b', null, `${view.climaxToday || 0}/${view.climaxPerDayLimit || 4}`))),

            /* v2.4 生理反馈 —— 6 个活数字。
             * 后端早就把这些算好了（heartbeat / breathRate / lubrication /
             * temperature / tightness / spasmCount），只是从来没展示成「活的东西」。
             * 这里让它们跟着情欲实时变化：数字跳动、颜色变、条在涨。
             * 心跳超过 120 变红闪烁，紧致度越高条越满，这是「她身体在反应」最直接的证据。 */
            (() => {
              const hb = Number(view.heartbeat) || 62;
              const br = Number(view.breathRate) || 14;
              const lub = Number(view.lubrication) || 0;
              const temp = Number(view.temperature) || 0;
              const tight = Number(view.tightness) || 0;
              const spasm = Number(view.spasmCount) || 0;
              const hbHot = hb >= 120;
              const hbWarm = hb >= 95;
              return h('div', { className: 'wu-vital' },
                h('div', { className: `wu-vital-item ${hbHot ? 'is-hot' : hbWarm ? 'is-warm' : ''}` },
                  h('span', null, '心跳'),
                  h('b', null, Math.round(hb)),
                  h('em', null, 'bpm'),
                  h('i', { className: 'wu-vital-bar', style: { width: `${Math.min(100, (hb / 190) * 100)}%` } })),
                h('div', { className: `wu-vital-item ${br >= 28 ? 'is-hot' : br >= 22 ? 'is-warm' : ''}` },
                  h('span', null, '呼吸'),
                  h('b', null, Math.round(br)),
                  h('em', null, '次/分'),
                  h('i', { className: 'wu-vital-bar', style: { width: `${Math.min(100, (br / 60) * 100)}%` } })),
                h('div', { className: `wu-vital-item ${lub >= 80 ? 'is-hot' : lub >= 55 ? 'is-warm' : ''}` },
                  h('span', null, '润滑'),
                  h('b', null, Math.round(lub)),
                  h('em', null, '%'),
                  h('i', { className: 'wu-vital-bar', style: { width: `${Math.min(100, lub)}%` } })),
                h('div', { className: `wu-vital-item ${temp >= 80 ? 'is-hot' : temp >= 55 ? 'is-warm' : ''}` },
                  h('span', null, '体感'),
                  h('b', null, Math.round(temp)),
                  h('em', null, '%'),
                  h('i', { className: 'wu-vital-bar', style: { width: `${Math.min(100, temp)}%` } })),
                h('div', { className: `wu-vital-item ${tight >= 80 ? 'is-hot' : tight >= 55 ? 'is-warm' : ''}` },
                  h('span', null, '紧致'),
                  h('b', null, Math.round(tight)),
                  h('em', null, '%'),
                  h('i', { className: 'wu-vital-bar', style: { width: `${Math.min(100, tight)}%` } })),
                h('div', { className: `wu-vital-item ${spasm > 0 ? 'is-hot' : ''}` },
                  h('span', null, '痉挛'),
                  h('b', null, spasm),
                  h('em', null, '次'),
                  h('i', { className: 'wu-vital-bar', style: { width: `${Math.min(100, spasm * 12)}%` } })));
            })(),

            h('div', { className: 'wu-fuck-grid' },
          /* ============ 左栏：姿势 ============ */
          h('div', { className: 'wu-fuck-left' },
            h('div', { className: 'wu-fuck-section' },
              h('div', { className: 'wu-fuck-section-head' },
                h('b', null, '💞 选择姿势'),
                h('button', {
                  className: 'wu-fuck-reroll',
                  onClick: () => setPose(''),
                }, '🎲 让她选')),
              h('div', { className: 'wu-fuck-pose-cur' },
                h('strong', null, pose
                  ? (poses.find((p) => p.key === pose) || {}).label || pose
                  : '随机（按身体状态智能匹配）'),
                pose ? h('em', null, (poses.find((p) => p.key === pose) || {}).en || '') : null,
                (() => {
                  const cur = poses.find((p) => p.key === pose);
                  if (!cur || !cur.tip) return null;
                  return h('details', { className: 'wu-pose-tip' },
                    h('summary', null, '💡 性知识'),
                    h('p', null, cur.tip));
                })()),
              h('button', {
                className: 'wu-fuck-poses-toggle',
                onClick: () => setShowPoses(!showPoses),
              }, showPoses ? '收起姿势库 ▲' : `展开全部 ${poses.length} 种姿势 ▼`),
              showPoses
                ? h('div', { className: 'wu-fuck-poses-wrap' },
                    (Array.isArray(view.poseCategories) && view.poseCategories.length
                      ? view.poseCategories
                      : [{ key: 'vaginal', label: '姿势', icon: '' }]).map((c) => {
                      const items = poses.filter((p) => (p.category || 'vaginal') === c.key);
                      if (!items.length) return null;
                      return h('div', { key: c.key, className: 'wu-fuck-poses-group' },
                        h('div', { className: 'wu-fuck-poses-head' },
                          h('b', null, `${c.icon || ''} ${c.label}`.trim()),
                          h('span', null, `${items.length} 种`)),
                        h('div', { className: 'wu-fuck-poses' },
                          items.map((p) => h('button', {
                            key: p.key,
                            className: `wu-fuck-pose ${pose === p.key ? 'on' : ''}`,
                            onClick: () => { setPose(p.key); setShowPoses(false); },
                          },
                            h('b', null, p.label),
                            h('small', null, p.en || ''),
                            h('span', { className: `wu-int-${p.intensity || 3}` }, `${p.intensity || 3}★`)))));
                    }))
                : null),

            /* ============ 参数 ============ */
            h('div', { className: 'wu-fuck-section' },
              h('div', { className: 'wu-fuck-section-head' }, h('b', null, '⚙️ 强度与节奏')),
              h(IntensityRow, {
                label: '力度', value: intensity, setValue: setIntensity,
                hint: '1 温柔 ／ 5 狂野',
              }),
              h(IntensityRow, {
                label: '深度', value: depth, setValue: setDepth,
                hint: '1 浅 ／ 5 顶到底',
              }),
              h('div', { className: 'wu-fuck-row' },
                h('div', { className: 'wu-fuck-label' },
                  h('b', null, '节奏'),
                  h('small', null, '快慢决定她能不能跟上')),
                h('div', { className: 'wu-fuck-opts rhythm' },
                  [['slow', '慢'], ['normal', '标准'], ['fast', '快'], ['varied', '忽快忽慢']].map(([k, l]) =>
                    h('button', {
                      key: k,
                      className: `wu-fuck-opt ${rhythm === k ? 'on' : ''}`,
                      onClick: () => setRhythm(k),
                    }, l)))),
              h('div', { className: 'wu-fuck-row' },
                h('div', { className: 'wu-fuck-label' },
                  h('b', null, '时长'),
                  h('small', null, '拖得越久越累，也越容易溢')),
                h('div', { className: 'wu-fuck-slider' },
                  h('input', {
                    type: 'range', min: '3', max: '60', step: '1',
                    value: String(duration),
                    onChange: (e) => setDuration(Number(e.target.value)),
                  }),
                  h('em', null, `${duration} 分钟`))))),

          /* ============ 右栏：开关 ============ */
          h('div', { className: 'wu-fuck-right' },
            h('div', { className: 'wu-fuck-section' },
              h('div', { className: 'wu-fuck-section-head' }, h('b', null, '🎛 玩法开关')),
              h(ToggleRow, {
                label: '前戏', value: foreplay, setValue: setForeplay,
                hint: '做足前戏：润滑 +20，高潮 ×1.35',
              }),
              h(ToggleRow, {
                label: '阴蒂刺激', value: clitoris, setValue: setClitoris,
                hint: '女性高潮的最大变量 ×1.8',
              }),
              h(ToggleRow, {
                label: '耳边话', value: dirtyTalk, setValue: setDirtyTalk,
                hint: '说点骚话，她更软 ×1.25',
              }),
              h(ToggleRow, {
                label: '束缚', value: restrain, setValue: setRestrain,
                hint: '按住不让她动 ×1.3，需要信任',
              }),
              h(ToggleRow, {
                label: '边缘控制', value: edging, setValue: setEdging,
                hint: '临界点反复停下，最后崩开',
              }),
              h(ToggleRow, {
                label: '内射', value: creampie, setValue: setCreampie,
                hint: '射在里面（默认开），关闭则体外',
              })),

            /* v2.1 她正在反应 —— 做爱进行中实时插话 */
            liveLine
              ? h('div', { className: `wu-live wu-live-${liveLine.tone}`, 'aria-live': 'polite' },
                  h('span', { className: 'wu-live-dot' }),
                  h('p', null, liveLine.text))
              : null,

            /* v2.4 她主动做了一件事 —— 你得应对 */
            herEvent
              ? h('div', { className: 'wu-her-event' },
                  h('div', { className: 'wu-her-event-head' },
                    h('span', { className: 'wu-her-event-tag' }, '她在主动'),
                    h('em', null, '选一个反应')),
                  h('p', { className: 'wu-her-event-text' }, herEvent.text),
                  h('div', { className: 'wu-her-event-choices' },
                    herEvent.choices.map((c) => h('button', {
                      key: c.id,
                      type: 'button',
                      className: 'wu-her-event-btn',
                      onClick: () => answerHer(c.id),
                    }, c.label))))
              : null,

            /* v2.4 事件回应的结果 */
            herLog.length
              ? h('div', { className: 'wu-her-log' },
                  herLog.slice(-3).map((l, i) => h('p', {
                    key: `${l.at}-${i}`,
                    className: `wu-her-log-line${i === herLog.slice(-3).length - 1 ? ' is-latest' : ''}`,
                  }, l.reply)))
              : null,

            /* v2.1 实时预演卡 —— 按下之前就知道会怎样 */
            h('div', { className: `wu-forecast wu-forecast-${forecast.level}` },
              h('div', { className: 'wu-forecast-head' },
                h('b', null, '📊 这么干会怎样'),
                h('em', null, forecast.level === 'bad' ? '劝你再想想'
                  : forecast.level === 'warn' ? '有点过分了' : '还行')),
              h('div', { className: 'wu-forecast-grid' },
                h('div', { className: 'wu-forecast-item' },
                  h('span', null, '高潮'), h('b', null, `${forecast.climaxes} 次`)),
                h('div', { className: 'wu-forecast-item' },
                  h('span', null, '射入'),
                  h('b', null, forecast.injected > 0 ? `${forecast.injected}ml` : '体外')),
                h('div', { className: 'wu-forecast-item' },
                  h('span', null, '储量'),
                  h('b', { className: forecast.overflowed ? 'bad' : '' }, `${forecast.poolPct}%`)),
                h('div', { className: 'wu-forecast-item' },
                  h('span', null, '体力'),
                  h('b', { className: forecast.exhaustAfter >= 80 ? 'bad' : '' }, `${100 - forecast.exhaustAfter}`)),
                h('div', { className: 'wu-forecast-item' },
                  h('span', null, '压抑'),
                  h('b', null, `${Math.round(view.repression || 0)} → ${forecast.repAfter}`)),
                h('div', { className: 'wu-forecast-item' },
                  h('span', null, '情欲'),
                  h('b', null, `${Math.round(view.arousal || 0)} → ${Math.round(forecast.arousalAfter)}`))),
              forecast.warn ? h('p', null, `⚠️ ${forecast.warn}`) : null),

            /* 结果卡 */
            result
              ? h('div', { className: `wu-fuck-result ${result.ok ? 'ok' : 'fail'}` },
                  result.ok
                    ? [
                        h('div', { className: 'wu-fuck-result-head' },
                          h('b', null, result.poseLabel || '完成'),
                          h('em', null, `高潮 ${result.climaxes} 次`)),
                        result.ml ? h('p', null, `💦 内射 ${result.ml}ml`) : h('p', null, '💦 体外释放'),
                        h('p', null, `储量 ${result.poolPercent}%`),
                        result.overflowed ? h('p', { className: 'wu-fuck-overflow' }, '⚠️ 灌满了，在往外渗') : null,
                        result.overLimit ? h('p', { className: 'wu-fuck-overflow' }, '⚠️ 超过今日上限，身体在抗议') : null,
                        h('p', { className: 'wu-fuck-cd' }, `不应期 ${result.refractoryMinutes} 分钟`),
                      ]
                    : [
                        h('b', null, '❌ 没做成'),
                        h('p', null, result.message || result.error || '未知原因'),
                      ])
              : null,

            h('button', {
              className: `wu-fuck-go ${busy ? 'busy' : ''}`,
              disabled: busy,
              onClick: startProcess,
            }, busy ? '正在开始…' : `💞 开始做爱（${forecast.climaxes} 次高潮的过程模式）`))));
    }

    /* ------------------------------------------------------------ 养护（淫欲池 + 喂养 + 洗澡） */
