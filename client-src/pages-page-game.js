    function GamePage({ view }) {
      const [mode, setMode] = useState('fortune');   // fortune | cards | blackjack | wheel | dice | rps
      const [busy, setBusy] = useState(false);
      const [fortune, setFortune] = useState(null);
      const [cards, setCards] = useState(null);
      const [bj, setBj] = useState(null);            // { id, player, playerTotal, dealerShownCard, dealerShown }
      const [bjResult, setBjResult] = useState(null);
      const [settle, setSettle] = useState(null);    // 处置/奖励
      /* v2.11 新游戏状态 */
      const [wheel, setWheel] = useState(null);
      const [spinning, setSpinning] = useState(false);
      const [dice, setDice] = useState(null);
      const [rolling, setRolling] = useState(false);
      const [rps, setRps] = useState(null);          // { id, playerWins, dealerWins, rounds }
      const [rpsLog, setRpsLog] = useState([]);

      const doFortune = async () => {
        if (busy) return;
        setBusy(true); setSettle(null); setFortune(null);
        try {
          const d = await apiPost('/game/fortune', {});
          setFortune(d && d.stick ? d.stick : null);
          if (d && d.streak) setSettle({ win: d.stick && d.stick.tone === 'lucky', item: null, kb: d.streak.kbRef || null });
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      /* v2.11 转盘 */
      const doWheel = async () => {
        if (busy || spinning) return;
        setBusy(true); setSettle(null); setSpinning(true);
        try {
          const d = await apiPost('/game/wheel', {});
          if (d && d.slice) {
            // 动画：先转几圈再停
            setTimeout(() => {
              setWheel(d);
              setSpinning(false);
              setBusy(false);
            }, 1600);
          } else {
            setSpinning(false); setBusy(false);
          }        } catch (e) { setSpinning(false); setBusy(false); }
      };

      /* v2.11 骰子 */
      const doDice = async () => {
        if (busy || rolling) return;
        setBusy(true); setSettle(null); setDice(null); setRolling(true);
        try {
          const d = await apiPost('/game/dice', {});
          setTimeout(() => {
            setDice(d && d.player ? d : null);
            if (d && d.item) {
              setSettle({ win: d.winner === 'player', item: d.item });
            }
            setRolling(false); setBusy(false);
          }, 900);
        } catch (e) { setRolling(false); setBusy(false); }
      };

      /* v2.11 石头剪刀布 */
      const startRpsGame = async () => {
        if (busy) return;
        setBusy(true); setSettle(null); setRpsLog([]);
        try {
          const d = await apiPost('/game/rps/start', {});
          setRps(d && d.session ? d.session : null);
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      const playRps = async (move) => {
        if (busy || !rps) return;
        setBusy(true);
        try {
          const d = await apiPost('/game/rps/play', { id: rps.id, move });
          if (d && d.ok) {
            setRpsLog((cur) => [...cur, {
              p: d.playerLabel, e: d.dealerLabel, w: d.roundWinner,
              score: `${d.playerWins}:${d.dealerWins}`,
            }]);
            setRps({
              id: rps.id,
              playerWins: d.playerWins,
              dealerWins: d.dealerWins,
              rounds: d.rounds,
              finished: d.finished,
              result: d.result,
            });
            if (d.finished && d.settle) {
              setSettle({ win: d.settle.win, item: d.settle.item });
            }
          }
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      const doCards = async () => {
        if (busy) return;
        setBusy(true); setSettle(null); setCards(null);
        try {
          const d = await apiPost('/game/cards', {});
          if (d && d.round) {
            setCards(d.round);
            setSettle(d.penalty ? { win: false, item: d.penalty } : (d.reward ? { win: true, item: d.reward } : null));
          }
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      const startBj = async () => {
        if (busy) return;
        setBusy(true); setBj(null); setBjResult(null); setSettle(null);
        try {
          const d = await apiPost('/game/blackjack/start', {});
          setBj(d && d.session ? d.session : null);
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      const hitBj = async () => {
        if (busy || !bj) return;
        setBusy(true);
        try {
          const d = await apiPost('/game/blackjack/hit', { id: bj.id });
          if (d && d.ok === false) { setBusy(false); return; }
          if (d.finished) {
            setBjResult(d);
            setSettle(d.settle ? { win: d.settle.win, item: d.settle.item } : null);
            setBj(null);
          } else {
            setBj((cur) => ({ ...cur, player: d.player, playerTotal: d.playerTotal }));
          }
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      const standBj = async () => {
        if (busy || !bj) return;
        setBusy(true);
        try {
          const d = await apiPost('/game/blackjack/stand', { id: bj.id });
          if (d && d.ok === false) { setBusy(false); return; }
          setBjResult(d);
          setSettle(d.settle ? { win: d.settle.win, item: d.settle.item } : null);
          setBj(null);
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      const cardView = (c, hidden) => c
        ? h('div', { className: `wu-pcard ${hidden ? 'is-hidden' : ''} ${['♥', '♦'].includes(c.s) ? 'is-red' : ''}` },
            hidden
              ? h('span', { className: 'wu-pcard-back' }, '🂠')
              : [h('span', { className: 'wu-pcard-rank' }, c.r),
                  h(SuitIcon, { suit: c.s, size: 22, className: 'wu-pcard-suit' })])
        : null;

      return h('div', { className: 'wu-game wu-page' },
        h(PageHeader, {
          icon: '🎮',
          title: '游戏',
          subtitle: '15 个玩法。赢了拿代币，结算会推荐相关知识。',
          tip: view.questTokens != null ? `${view.questTokens} 代币` : null,
        }),
        /* v2.12 连击状态条 */
        view.gameStreak
          ? h('div', { className: 'wu-streak-bar' },
              h('div', { className: 'wu-streak-main' },
                h('span', null, '连赢'),
                h('b', null, view.gameStreak.winStreak || 0),
                view.gameStreak.currentMultiplier > 1
                  ? h('em', { className: 'is-hot' }, `×${view.gameStreak.currentMultiplier}`)
                  : null),
              h('div', { className: 'wu-streak-side' },
                h('span', null, `最高 ${view.gameStreak.bestStreak || 0}`),
                h('span', null, `赢 ${view.gameStreak.totalWins || 0} / 输 ${view.gameStreak.totalLosses || 0}`)),
              view.gameStreak.comebackReady
                ? h('div', { className: 'wu-streak-comeback' },
                    `连输 ${view.gameStreak.loseStreak} 场 · 下次赢 ×${view.gameStreak.comebackMultiplier}`)
                : null)
          : null,

        /* 选游戏 —— v2.24 按游玩次数排序：玩得多的排前面，喜欢的更好找。
         * 次数相同的保持原有顺序（稳定排序），没玩过的都沉到后面。 */
        h('div', { className: 'wu-game-tabs' },
          (() => {
            const GAMES = [['fortune', '🎋 抽签'], ['cards', '🃏 比大小'], ['blackjack', '♠ 21点'],
              ['wheel', '🎯 转盘'], ['dice', '🎲 骰子'], ['rps', '✊ 猜拳'],
              ['gomoku', '⚫ 五子棋'], ['memory', '🃏 翻牌'], ['guess', '🔢 猜数字'],
              ['c4', '🔴 四子棋'], ['g24', '🧮 24点'],
              ['devil', '🔫 恶魔轮盘'], ['guesscard', '🃏 猜牌'], ['dilemma', '🤝 博弈论']];
            /* v2.38 情景剧已独立成 tab，这里不再重复列（原来放在最后，造成两个入口） */
            const plays = (view && view.gamePlays) || {};
            // 带原始下标做稳定排序：次数降序，同次数按原顺序
            return GAMES
              .map((g, i) => ({ g, i, n: Number(plays[g[0]]) || 0 }))
              .sort((a, b) => (b.n - a.n) || (a.i - b.i))
              .map(({ g, n }) => h('button', {
                key: g[0],
                type: 'button',
                className: `wu-game-tab ${mode === g[0] ? 'on' : ''} ${n > 0 ? 'is-played' : ''}`,
                title: n > 0 ? `玩过 ${n} 次` : undefined,
                onClick: () => { setMode(g[0]); setSettle(null); },
              }, g[1], n > 0 ? h('span', { className: 'wu-game-tab-n' }, n) : null));
          })()),

        /* v2.15 当前游戏的玩法说明 */
        (() => {
          const RULES_MAP = {"fortune":["摇一支签，吉凶自负","吉 45% · 平 30% · 凶 25%","同一档内，轻结果更常见"],"cards":["你和她各抽一张","点数大的赢（A=1，K=13）","平局算她赢一点"],"blackjack":["凑到 21 点但不能超","A 可当 1 或 11","她补牌到 17 停"],"wheel":["12 个扇区按权重抽","「无事发生」最常见","大奖和重罚都稀有"],"dice":["各掷两颗","豹子（同点）压过一切","都普通则比点数和"],"rps":["三局两胜","石头 > 剪刀 > 布 > 石头","平局不计分"],"gomoku":["15×15 棋盘","你执黑先手","先连成 5 子者胜"],"memory":["16 张牌，8 对","翻两张，配对保留","10 步内完成算赢"],"guess":["她想一个 1~100 的数","你猜，她只说大了或小了","7 次内猜中算赢"],"c4":["6 行 7 列，竖着丢子","先连成 4 个者胜","横竖斜都算"],"g24":["4 张牌算出 24","加减乘除、括号都能用","每张牌只能用一次"],"devil":["实弹与空包轮流开","空包打自己可以继续回合","三条命先掉光的输"],"guesscard":["她想了一张牌","线索越多，奖励越低","猜花色 + 点数"]};
          const r = RULES_MAP[mode];
          if (!r) return null;
          return h('div', { className: 'wu-game-rules' },
            h('span', { className: 'wu-game-rules-tag' }, '玩法'),
            r.map((line, i) => h('em', { key: i }, line)));
        })(),

        /* v2.12 新游戏（斗地主已于 v2.43 移除） */
        mode === 'gomoku' ? h(GomokuGame, { view }) : null,
        mode === 'memory' ? h(MemoryGame, { view }) : null,
        mode === 'guess' ? h(GuessGame, { view }) : null,
        mode === 'c4' ? h(C4Game, { view }) : null,
        mode === 'g24' ? h(G24Game, { view }) : null,
        mode === 'devil' ? h(DevilGame, { view }) : null,
        mode === 'guesscard' ? h(GuessCardGame, { view }) : null,
        mode === 'dilemma' ? h(DilemmaGame, { view }) : null,
        mode === 'scenario' ? h(ScenarioGame, { view }) : null,

        /* v2.11 转盘 */
        mode === 'wheel'
          ? h('div', { className: `wu-game-panel ${busy || spinning ? 'wu-game-busy' : ''}` },
              wheel && !spinning
                ? h(GameAgain, { busy: busy || spinning, onClick: doWheel, label: '🎯 再转一次' })
                : h('button', { className: 'wu-game-go', disabled: busy || spinning, onClick: doWheel },
                    spinning ? '转动中…' : '🎯 转一次'),
              h('div', { className: 'wu-game-resident-hint' }, h('b', null, '常驻'), h('span', null, '12 个扇区，转起来就停不下来。吉凶自负。')),
              h('div', { className: 'wu-wheel-wrap' },
                h('div', {
                  className: `wu-wheel-svg ${spinning ? 'is-spinning' : ''}`,
                  style: wheel && !spinning
                    ? { transform: `rotate(${360 * 5 + wheel.angle}deg)` }
                    : undefined,
                },
                  h('svg', { viewBox: '-110 -110 220 220', width: '340', height: '340' },
                    WHEEL_SLICES.map((s, i) => {
                      const n = WHEEL_SLICES.length;
                      const seg = 360 / n;
                      /* v2.18 修：扇区起止角（-90 让 0 度指向正上方） */
                      const a0 = (seg * i - 90) * Math.PI / 180;
                      const a1 = (seg * (i + 1) - 90) * Math.PI / 180;
                      const x0 = Math.cos(a0) * 100;
                      const y0 = Math.sin(a0) * 100;
                      const x1 = Math.cos(a1) * 100;
                      const y1 = Math.sin(a1) * 100;
                      /* 文字位置 = 扇区中心角 */
                      const midDeg = seg * i + seg / 2 - 90;
                      const mid = midDeg * Math.PI / 180;
                      const tx = Math.cos(mid) * 68;
                      const ty = Math.sin(mid) * 68;
                      /* 文字沿半径方向排（跟着扇区走向），不是水平累加。
                       * 关键：当扇区在圆的下半部分时，文字会倒过来，
                       * 需要额外转 180 度让它保持可读（否则要倒着看）。 */
                      const norm = ((midDeg % 360) + 360) % 360;
                      const flip = norm > 90 && norm < 270;
                      const rot = flip ? midDeg - 90 : midDeg + 90;
                      const fill = s.tone === 'lucky'
                        ? 'rgba(60,208,138,.34)'
                        : s.tone === 'bad'
                          ? 'rgba(255,90,110,.30)'
                          : 'rgba(150,170,255,.20)';
                      return h('g', { key: s.id },
                        h('path', {
                          d: `M 0 0 L ${x0.toFixed(2)} ${y0.toFixed(2)} A 100 100 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`,
                          fill,
                          stroke: 'rgba(255,255,255,.18)',
                          'stroke-width': '0.8',
                        }),
                        h('text', {
                          x: tx.toFixed(2),
                          y: ty.toFixed(2),
                          'text-anchor': 'middle',
                          'dominant-baseline': 'middle',
                          transform: `rotate(${rot} ${tx.toFixed(2)} ${ty.toFixed(2)})`,
                          fill: s.tone === 'lucky' ? '#b6ffd8' : s.tone === 'bad' ? '#ffc0c8' : '#d8e0ff',
                          'font-size': '9.5',
                          'font-weight': '600',
                        }, s.label.length > 5 ? s.label.slice(0, 5) : s.label),
                        h('title', null, s.label));
                    }),
                    h('circle', { cx: 0, cy: 0, r: 26, fill: 'rgba(20,24,60,.92)', stroke: 'rgba(255,255,255,.3)', 'stroke-width': '1.5' }),
                    h('text', {
                      x: 0, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'middle',
                      fill: '#fff', 'font-size': '13', 'font-weight': '750',
                    }, spinning ? '…' : '转')))),
              wheel && !spinning
                ? h('div', { className: `wu-fortune wu-fortune-${wheel.slice.tone}` },
                    h('div', { className: 'wu-fortune-tag' }, wheel.slice.toneLabel),
                    h('strong', { className: 'wu-fortune-label' }, wheel.slice.label))
                : null)
          : null,

        /* v2.11 骰子 */
        mode === 'dice'
          ? h('div', { className: `wu-game-panel ${busy || rolling ? 'wu-game-busy' : ''}` },
              dice
                ? h(GameAgain, { busy: busy || rolling, onClick: doDice, label: '🎲 再掷一次' })
                : h('button', { className: 'wu-game-go', disabled: busy || rolling, onClick: doDice },
                    rolling ? '掷骰中…' : '🎲 掷骰'),
              h('div', { className: 'wu-game-resident-hint' }, h('b', null, '常驻'), h('span', null, '各掷两颗。豹子（同点）压过一切，其次比点数。')),
              dice || rolling
                ? h('div', { className: 'wu-dice-table' },
                    h('div', { className: 'wu-dice-side' },
                      h('span', null, '你'),
                      h('div', { className: 'wu-dice-row' },
                        (dice ? dice.player : [1, 2]).map((v, i) =>
                          h('div', { key: i, className: `wu-die ${rolling ? 'is-rolling' : ''}` }, dieFace(v)))),
                      dice ? h('em', null, `${dice.playerSum} 点${dice.playerDouble ? ' · 豹子' : ''}`) : null),
                    h('div', { className: 'wu-pcard-vs' }, 'VS'),
                    h('div', { className: 'wu-dice-side' },
                      h('span', null, '她'),
                      h('div', { className: 'wu-dice-row' },
                        (dice ? dice.dealer : [3, 4]).map((v, i) =>
                          h('div', { key: i, className: `wu-die ${rolling ? 'is-rolling' : ''}` }, dieFace(v)))),
                      dice ? h('em', null, dice.dealerSum + ' 点' + (dice.dealerDouble ? ' · 豹子' : '')) : null),
                    dice ? h('p', { className: 'wu-dice-reason' }, dice.reason) : null)
                : null)
          : null,

        /* v2.11 石头剪刀布 */
        mode === 'rps'
          ? h('div', { className: `wu-game-panel ${busy && (!rps || rps.finished) ? 'wu-game-busy' : ''}` },
              h('div', { className: 'wu-game-resident-hint' }, h('b', null, '常驻'), h('span', null, '三局两胜。她不会让着你。')),
              !rps || rps.finished
                ? h('div', null,
                    rps && rps.finished
                      ? h('p', { className: `wu-bj-result ${rps.result === 'player' ? 'is-win' : 'is-lose'}` },
                          rps.result === 'player'
                            ? `你赢了 ${rps.playerWins}:${rps.dealerWins}`
                            : `她赢了 ${rps.dealerWins}:${rps.playerWins}`)
                      : null,
                    rps && rps.finished
                      ? h(GameAgain, { busy, onClick: startRpsGame, label: '✊ 再来一局' })
                      : h('button', { className: 'wu-game-go', disabled: busy, onClick: startRpsGame },
                          busy ? '准备中…' : '✊ 开一局'))
                : h('div', { className: 'wu-rps' },
                    h('div', { className: 'wu-rps-score' },
                      h('span', null, `你 ${rps.playerWins}`),
                      h('em', null, '·'),
                      h('span', null, `${rps.dealerWins} 她`)),
                    h('div', { className: 'wu-rps-btns' },
                      [['rock', '✊ 石头'], ['scissors', '✌ 剪刀'], ['paper', '✋ 布']].map(([k, lb]) =>
                        h('button', {
                          key: k, type: 'button', disabled: busy,
                          className: 'wu-rps-btn',
                          onClick: () => playRps(k),
                        }, busy ? '…' : lb)))),
              rpsLog.length
                ? h('div', { className: 'wu-rps-log' },
                    rpsLog.slice(-6).map((l, i) => h('p', {
                      key: i,
                      className: `wu-rps-round ${l.w === 'player' ? 'is-win' : l.w === 'dealer' ? 'is-lose' : ''}`,
                    }, `${l.p} vs ${l.e} → ${l.w === 'player' ? '你赢' : l.w === 'dealer' ? '她赢' : '平'}  ${l.score}`)))
                : null)
          : null,

        /* 抽签 */
        mode === 'fortune'
          ? h('div', { className: `wu-game-panel ${busy ? 'wu-game-busy' : ''}` },
              fortune
                ? h(GameAgain, { busy, onClick: doFortune, label: '🎋 再摇一支' })
                : h('button', { className: 'wu-game-go', disabled: busy, onClick: doFortune },
                    busy ? '摇签中…' : '🎋 摇一支'),
              h('div', { className: 'wu-game-resident-hint' }, h('b', null, '常驻'), h('span', null, '摇一摇签筒。吉凶各半，抽到什么就得认。')),
              fortune
                ? h('div', { className: `wu-fortune wu-fortune-${fortune.tone}` },
                    h('div', { className: 'wu-fortune-tag' }, fortune.toneLabel),
                    h('strong', { className: 'wu-fortune-label' }, fortune.label),
                    h('p', { className: 'wu-fortune-desc' }, fortune.desc))
                : null)
          : null,

        /* 比大小 */
        mode === 'cards'
          ? h('div', { className: `wu-game-panel ${busy ? 'wu-game-busy' : ''}` },
              cards
                ? h(GameAgain, { busy, onClick: doCards, label: '🃏 再发一次' })
                : h('button', { className: 'wu-game-go', disabled: busy, onClick: doCards },
                    busy ? '发牌中…' : '🃏 发牌'),
              h('div', { className: 'wu-game-resident-hint' }, h('b', null, '常驻'), h('span', null, '一人一张，点数大的赢。她赢了你得听她的。')),
              cards
                ? h('div', { className: 'wu-pcard-table' },
                    h('div', { className: 'wu-pcard-side' },
                      h('span', null, '你'),
                      cardView(cards.player),
                      h('em', null, `${cards.player.value} 点`)),
                    h('div', { className: 'wu-pcard-vs' }, 'VS'),
                    h('div', { className: 'wu-pcard-side' },
                      h('span', null, '她'),
                      cardView(cards.dealer),
                      h('em', null, `${cards.dealer.value} 点`)))
                : null)
          : null,

        /* 21 点 */
        mode === 'blackjack'
          ? h('div', { className: `wu-game-panel ${busy ? 'wu-game-busy' : ''}` },
              h('div', { className: 'wu-game-resident-hint' }, h('b', null, '常驻'), h('span', null, '凑到 21 点，或者不被爆掉。她的牌盖着一张。')),
              !bj && !bjResult
                ? h('button', { className: 'wu-game-go', disabled: busy, onClick: startBj },
                    busy ? '发牌中…' : '♠ 开局')
                : null,
              bj
                ? h('div', { className: 'wu-bj' },
                    h('div', { className: 'wu-bj-row' },
                      h('span', null, '她'),
                      h('div', { className: 'wu-bj-cards' },
                        cardView(bj.dealerShownCard),
                        cardView({ s: '♠', r: '?' }, true)),
                      h('em', null, `明牌 ${bj.dealerShown} 点`)),
                    h('div', { className: 'wu-bj-row' },
                      h('span', null, '你'),
                      h('div', { className: 'wu-bj-cards' },
                        (bj.player || []).map((c, i) => h('span', { key: i }, cardView(c)))),
                      h('em', null, `${bj.playerTotal} 点`)),
                    h('div', { className: 'wu-bj-actions' },
                      h('button', { className: 'wu-game-go', disabled: busy, onClick: hitBj },
                        busy ? '…' : '要牌'),
                      h('button', { className: 'wu-game-stop', disabled: busy, onClick: standBj },
                        busy ? '…' : '停牌')))
                : null,
              bjResult
                ? h('p', { className: `wu-bj-result ${bjResult.result === 'win' || bjResult.result === 'dealerBust' ? 'is-win' : 'is-lose'}` },
                    bjResult.message || `${bjResult.result}`)
                : null,
              !bj && bjResult
                ? h(GameAgain, { busy, onClick: startBj, label: '♠ 再来一局' })
                : null)
          : null,

        /* 处置/奖励 */
        settle
          ? h(SettleCard, {
              win: Boolean(settle.win),
              title: settle.win ? '🏆 你赢了' : '💔 她赢了',
              sub: settle.win ? '她听你的' : '你得听她的',
              main: settle.item ? settle.item.label : null,
              desc: settle.item ? (settle.item.desc || '') : null,
              attitude: settle.streak && settle.streak.attitude ? settle.streak.attitude : null,
              kbRef: settle.kb || settle.kbRef || null,
            })
          : null);
    }

    /* ------------------------------------------------------------ v2.10 关系页 */
