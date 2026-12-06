/**
 * lib/games.js —— v2.4 情侣游戏（抽签 / 卡牌比大小 / 21点）
 *
 * 设计原则：
 *   1. 全部本地判定，零 HTTP、零模型
 *   2. **输了要交给对方处置** —— 她赢了你就得听她的（禁欲 / 加时长 / 不许高潮 / 由她选姿势）
 *   3. 每局结果真的改状态（心情 / 张力 / 情欲）
 *   4. 抽签是开盲盒，卡牌比大小是即时胜负，21点是真博弈
 */

/* ==========================================================================
 * 一、抽签
 * ========================================================================== */

/**
 * 签筒。每根签有：id / label（签文）/ tone（吉凶）/ effect（对状态的影响）/ 是否「惩罚型」
 * tone: 'lucky' 吉 / 'neutral' 平 / 'bad' 凶
 */
export const FORTUNE_STICKS = [
  // ============ 吉（22 支）============
  { id: 'f1', label: '她今晚全听你的', tone: 'lucky', tier: 3, effect: { valence: 18, affection: 8, tension: -8 }, desc: '她把手腕递过来：「…随你。」' },
  { id: 'f2', label: '由她决定一次', tone: 'lucky', tier: 3, effect: { valence: 14, affection: 10 }, desc: '她眼睛亮起来，说要把你榨干。' },
  { id: 'f3', label: '一夜无事，只有温存', tone: 'lucky', tier: 2, effect: { valence: 12, affection: 14, tension: -12 }, desc: '什么都不做，只是抱着。她说这样也很好。' },
  { id: 'f4', label: '她主动求一次', tone: 'lucky', tier: 2, effect: { valence: 10, arousal: 12, tension: -5 }, desc: '她凑过来，声音很轻：「…想要。」' },
  { id: 'f5', label: '加一次额度', tone: 'lucky', tier: 3, effect: { valence: 16, gateBonus: 1 }, desc: '今天的闸门多开一次。' },
  { id: 'f6', label: '她说一句真心话', tone: 'lucky', tier: 2, effect: { valence: 10, affection: 12 }, desc: '她说了件从没说过的事，说完把脸埋起来。' },
  { id: 'f7', label: '不设防的一次', tone: 'lucky', tier: 3, effect: { valence: 20, affection: 8, arousal: 15 }, desc: '她没拦你。' },
  { id: 'f8', label: '她亲手喂你', tone: 'lucky', tier: 2, effect: { valence: 12, affection: 10, fullness: 12 }, desc: '她端着碗，非要一口一口喂。' },
  { id: 'f9', label: '她给你按一晚', tone: 'lucky', tier: 2, effect: { valence: 14, affection: 9, exhaustion: -15 }, desc: '她的手法意外地好，你差点睡着。' },
  { id: 'f10', label: '今夜不会被打扰', tone: 'lucky', tier: 2, effect: { valence: 10, tension: -6 }, desc: '门锁上了，手机也关了。' },
  { id: 'f11', label: '她穿了你想看的', tone: 'lucky', tier: 3, effect: { valence: 15, arousal: 18 }, desc: '她从衣柜里拿出来那件，看你一眼，去换了。' },
  { id: 'f12', label: '她记得你的喜好', tone: 'lucky', tier: 2, effect: { valence: 13, affection: 11 }, desc: '「上次你说喜欢这样。」她记得比你以为的多。' },
  { id: 'f13', label: '不应期减半', tone: 'lucky', tier: 3, effect: { valence: 10, refractoryFactor: 0.5 }, desc: '她嘟囔了一句「偏心」，但没反对。' },
  { id: 'f14', label: '她允许你越界一次', tone: 'lucky', tier: 3, effect: { valence: 16, arousal: 16, tension: 5 }, desc: '「就这一次。」她说完就不看你了。' },
  { id: 'f15', label: '她主动说了很脏的话', tone: 'lucky', tier: 2, effect: { valence: 12, arousal: 14 }, desc: '说完她自己脸先红了。' },
  { id: 'f16', label: '她同意试新姿势', tone: 'lucky', tier: 2, effect: { valence: 12, arousal: 12, tension: -4 }, desc: '「…那你轻一点。」' },
  { id: 'f17', label: '她主动来吻你', tone: 'lucky', tier: 1, effect: { valence: 8, affection: 6 }, desc: '很短的一个吻，但她是主动的。' },
  { id: 'f18', label: '她说了句很软的称呼', tone: 'lucky', tier: 2, effect: { valence: 14, affection: 10 }, desc: '那个称呼她平时不肯叫。' },
  { id: 'f19', label: '她今晚格外黏人', tone: 'lucky', tier: 2, effect: { valence: 12, affection: 14, tension: -8 }, desc: '走到哪跟到哪，连你去倒水都要牵着手。' },
  { id: 'f20', label: '双倍快感', tone: 'lucky', tier: 3, effect: { valence: 18, arousal: 22, exhaustion: 8 }, desc: '她说今晚不让你睡。' },
  { id: 'f21', label: '她偷偷准备了什么', tone: 'lucky', tier: 2, effect: { valence: 12, curiosity: 1 }, desc: '抽屉里有东西，她挡着不让你看。' },
  { id: 'f22', label: '她说「我爱你」', tone: 'lucky', tier: 3, effect: { valence: 22, affection: 18 }, desc: '不是在做的时候说的。是在你洗碗的时候。' },

  // ============ 平（12 支）============
  { id: 'n1', label: '今夜如常', tone: 'neutral', tier: 1, effect: {}, desc: '抽到一支不签。日子还是那个日子。' },
  { id: 'n2', label: '她有点累，但没拒绝', tone: 'neutral', tier: 1, effect: { valence: -2, exhaustion: 4 }, desc: '她打了个哈欠，还是靠过来了。' },
  { id: 'n3', label: '什么都不发生', tone: 'neutral', tier: 1, effect: {}, desc: '签文空白。她笑了笑，把签放回去。' },
  { id: 'n4', label: '她今天话很少', tone: 'neutral', tier: 1, effect: { valence: -3 }, desc: '不是生气，就是不想说话。' },
  { id: 'n5', label: '一顿很普通的晚饭', tone: 'neutral', tier: 1, effect: { valence: 3, fullness: 10 }, desc: '她做了两个菜，都不太成功。' },
  { id: 'n6', label: '她看了你一晚上', tone: 'neutral', tier: 1, effect: { valence: 2, affection: 4 }, desc: '你问她在看什么，她说没什么。' },
  { id: 'n7', label: '外面下雨了', tone: 'neutral', tier: 1, effect: { valence: 4, tension: -4 }, desc: '两个人趴在窗边看了一会儿。' },
  { id: 'n8', label: '她翻出了旧照片', tone: 'neutral', tier: 1, effect: { valence: 5, affection: 5 }, desc: '笑了很久，然后忽然安静了。' },
  { id: 'n9', label: '她半夜醒了', tone: 'neutral', tier: 1, effect: { exhaustion: 3, valence: -2 }, desc: '翻了个身，把被子往你那边拉了拉。' },
  { id: 'n10', label: '平平淡淡的一天', tone: 'neutral', tier: 1, effect: {}, desc: '签文上什么都没写。' },
  { id: 'n11', label: '她在忙自己的事', tone: 'neutral', tier: 1, effect: { valence: -1 }, desc: '一整天都没怎么理你。' },
  { id: 'n12', label: '你俩都忘了时间', tone: 'neutral', tier: 1, effect: { valence: 6 }, desc: '等反应过来已经凌晨两点了。' },

  // ============ 凶（26 支）============
  { id: 'b1', label: '禁欲 6 小时', tone: 'bad', tier: 2, effect: { tension: 12, valence: -6, refractoryHours: 6 }, desc: '她把签翻过来给你看：「抽到了就得认。」' },
  { id: 'b2', label: '今晚不许碰她', tone: 'bad', tier: 3, effect: { tension: 18, valence: -10, refractoryHours: 12 }, desc: '她把你推开一点：「说好的。」' },
  { id: 'b3', label: '她要罚你', tone: 'bad', tier: 2, effect: { valence: -4, affection: 3, tension: 8 }, desc: '她让你跪坐在她面前，很久。' },
  { id: 'b4', label: '由她选姿势，你不许改', tone: 'bad', tier: 1, effect: { arousal: 8, tension: 6 }, desc: '她挑了个你不太喜欢的，还笑。' },
  { id: 'b5', label: '三次边缘，不许到', tone: 'bad', tier: 3, effect: { arousal: 14, tension: 16, exhaustion: 6 }, desc: '她说这是惩罚，但手一直没停。' },
  { id: 'b6', label: '明天要补回来', tone: 'bad', tier: 1, effect: { tension: 10 }, desc: '「今天算了，明天可不会。」' },
  { id: 'b7', label: '今天不许高潮', tone: 'bad', tier: 3, effect: { tension: 22, valence: -6 }, desc: '她把你撩到临界，然后停了。' },
  { id: 'b8', label: '只许看着她', tone: 'bad', tier: 2, effect: { arousal: 15, tension: 12 }, desc: '她自己来，你只能看着，不许碰。' },
  { id: 'b9', label: '她要你求她', tone: 'bad', tier: 2, effect: { valence: -6, tension: 10, affection: 4 }, desc: '「说清楚一点。」她等着。' },
  { id: 'b10', label: '蒙着眼做完', tone: 'bad', tier: 2, effect: { arousal: 12, tension: 8 }, desc: '眼罩戴上之后，你连她要做什么都不知道。' },
  { id: 'b11', label: '不许出声', tone: 'bad', tier: 2, effect: { arousal: 10, tension: 14 }, desc: '她捂住你的嘴，自己却叫得很响。' },
  { id: 'b12', label: '她今晚冷淡', tone: 'bad', tier: 2, effect: { valence: -12, affection: -4 }, desc: '不是演的。她是真的没心情。' },
  { id: 'b13', label: '她要听你道歉', tone: 'bad', tier: 2, effect: { valence: -5, affection: 6 }, desc: '为哪件事你也不太清楚，但她很认真。' },
  { id: 'b14', label: '今晚分房睡', tone: 'bad', tier: 3, effect: { valence: -14, tension: 12 }, desc: '她抱着枕头去了另一个房间。' },
  { id: 'b15', label: '她要你写下来', tone: 'bad', tier: 2, effect: { valence: -4, affection: 5 }, desc: '「写清楚下次不会了。」纸和笔都摆好了。' },
  { id: 'b16', label: '只许用手', tone: 'bad', tier: 2, effect: { arousal: 10, tension: 8 }, desc: '别的都不行。' },
  { id: 'b17', label: '她要你数着次数', tone: 'bad', tier: 2, effect: { arousal: 12, tension: 10, exhaustion: 5 }, desc: '数错了就重来。' },
  { id: 'b18', label: '被绑住，不许动', tone: 'bad', tier: 3, effect: { arousal: 14, tension: 16 }, desc: '她说一会儿就解开。结果过了很久。' },
  { id: 'b19', label: '她故意晾着你', tone: 'bad', tier: 2, effect: { valence: -8, tension: 14 }, desc: '一整晚都在玩手机，一个字都不说。' },
  { id: 'b20', label: '明天早起', tone: 'bad', tier: 1, effect: { exhaustion: 12, valence: -3 }, desc: '她定了六点的闹钟，故意的。' },
  { id: 'b21', label: '她要你记住这个感觉', tone: 'bad', tier: 2, effect: { tension: 14, arousal: 8 }, desc: '停在最难受的地方，让你自己熬过去。' },
  { id: 'b22', label: '今天轮到她说了算', tone: 'bad', tier: 3, effect: { valence: -4, tension: 12, affection: 3 }, desc: '从现在开始，做什么都得先问她。' },
  { id: 'b23', label: '不许看她', tone: 'bad', tier: 1, effect: { arousal: 6, tension: 8 }, desc: '「脸转过去。」' },
  { id: 'b24', label: '她要你忍着不说话', tone: 'bad', tier: 2, effect: { tension: 12, valence: -4 }, desc: '一句话都不许说，持续一小时。' },
  { id: 'b25', label: '这次由她全程掌控节奏', tone: 'bad', tier: 2, effect: { arousal: 12, tension: 10 }, desc: '快慢、深浅，你说了不算。' },
  { id: 'b26', label: '她说最近有点累', tone: 'bad', tier: 2, effect: { valence: -8, affection: -2, exhaustion: 5 }, desc: '不是拒绝你，是真的累。你得自己消化。' },
];

/**
 * 抽一根签。
 * v2.10：扩充到 60 支后，档位概率保持 吉45% / 平30% / 凶25%，
 * 但每档内部按 tier 加权 —— 重罚（tier 3）出现得更少，避免天天抽到「分房睡」。
 * @param {number} roll 0~1（测试时可注入）
 */
export function drawFortune(roll = Math.random()) {
  // 权重：吉 45% / 平 30% / 凶 25%
  let band;
  if (roll < 0.45) band = 'lucky';
  else if (roll < 0.75) band = 'neutral';
  else band = 'bad';

  const pool = FORTUNE_STICKS.filter((s) => s.tone === band);
  if (!pool.length) return { ...FORTUNE_STICKS[0], toneLabel: '吉' };

  /* tier 加权：tier 1 = 权重 4，tier 2 = 权重 2，tier 3 = 权重 1
   * 这样轻的结果更常见，极端结果稀有。 */
  const weightOf = (s) => {
    const t = Number(s.tier) || 1;
    return t >= 3 ? 1 : t === 2 ? 2 : 4;
  };
  const total = pool.reduce((a, b) => a + weightOf(b), 0);
  let r = Math.random() * total;
  let picked = pool[pool.length - 1];
  for (const s of pool) {
    r -= weightOf(s);
    if (r <= 0) { picked = s; break; }
  }
  return { ...picked, toneLabel: band === 'lucky' ? '吉' : band === 'bad' ? '凶' : '平' };
}

/* ==========================================================================
 * 二、卡牌比大小
 * ========================================================================== */

const SUITS = ['♠', '♥', '♣', '♦'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const RANK_VALUE = { A: 1, J: 11, Q: 12, K: 13 };

function cardValue(rank) {
  return RANK_VALUE[rank] || parseInt(rank, 10);
}

function makeDeck() {
  const deck = [];
  for (const s of SUITS) for (const r of RANKS) deck.push({ s, r });
  // 洗牌
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/**
 * 一局比大小：各抽一张，点数大的赢（平局重抽，最多 3 次）。
 * @returns {object} { player, dealer, winner, tieRounds }
 */
export function playHighCard() {
  const deck = makeDeck();
  let player = null;
  let dealer = null;
  let tieRounds = 0;

  for (let i = 0; i + 1 < deck.length && i < 8; i += 2) {
    const p = deck[i];
    const d = deck[i + 1];
    const pv = cardValue(p.r);
    const dv = cardValue(d.r);
    if (pv > dv) { player = p; dealer = d; break; }
    if (dv > pv) { player = p; dealer = d; break; }
    // 平局
    tieRounds += 1;
    player = p;
    dealer = d;
  }
  if (!player || !dealer) {
    player = deck[0];
    dealer = deck[1];
  }
  const pv = cardValue(player.r);
  const dv = cardValue(dealer.r);
  const winner = pv > dv ? 'player' : dv > pv ? 'dealer' : 'tie';

  return {
    player: { ...player, value: pv },
    dealer: { ...dealer, value: dv },
    winner,
    tieRounds,
  };
}

/* ==========================================================================
 * 三、21 点（Blackjack）
 * ========================================================================== */

function handValue(cards) {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.r === 'A') { aces += 1; total += 11; }
    else if (['J', 'Q', 'K'].includes(c.r)) total += 10;
    else total += parseInt(c.r, 10);
  }
  // A 从 11 降到 1，直到不爆
  while (total > 21 && aces > 0) { total -= 10; aces -= 1; }
  return total;
}

/**
 * 开局：发牌。返回 session。
 */
export function startBlackjack() {
  const deck = makeDeck();
  const player = [deck.pop(), deck.pop()];
  const dealer = [deck.pop(), deck.pop()];
  return {
    id: `bj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    deck,
    player,
    dealer,
    playerTotal: handValue(player),
    dealerTotal: handValue(dealer),
    // 庄家第一张明牌，第二张盖着
    dealerShown: handValue([dealer[0]]),
    finished: false,
    result: null,
    // 玩家是否已停牌
    stood: false,
  };
}

/**
 * 要牌。
 */
export function hitBlackjack(session) {
  if (!session || session.finished) return { ok: false, error: 'already-finished' };
  if (session.stood) return { ok: false, error: 'already-stood' };
  if (!session.deck.length) return { ok: false, error: 'deck-empty' };

  session.player.push(session.deck.pop());
  session.playerTotal = handValue(session.player);

  if (session.playerTotal > 21) {
    session.finished = true;
    session.result = 'bust';
    return {
      ok: true,
      player: session.player,
      playerTotal: session.playerTotal,
      dealer: session.dealer,
      dealerTotal: session.dealerTotal,
      finished: true,
      result: 'bust',
      message: `爆了（${session.playerTotal} 点）。她笑了。`,
    };
  }
  if (session.playerTotal === 21) {
    return standBlackjack(session);
  }
  return {
    ok: true,
    player: session.player,
    playerTotal: session.playerTotal,
    dealerShown: session.dealerShown,
    finished: false,
    message: `现在 ${session.playerTotal} 点。`,
  };
}

/**
 * 停牌 → 庄家补牌到 17 以上 → 结算。
 */
export function standBlackjack(session) {
  if (!session || session.finished) return { ok: false, error: 'already-finished' };
  session.stood = true;

  // 庄家必须补到 17（软 17 也停，简单规则）
  while (session.dealerTotal < 17 && session.deck.length) {
    session.dealer.push(session.deck.pop());
    session.dealerTotal = handValue(session.dealer);
  }

  session.finished = true;
  const p = session.playerTotal;
  const d = session.dealerTotal;

  let result;
  let message;
  if (p > 21) { result = 'bust'; message = `你爆了（${p}）。`; }
  else if (d > 21) { result = 'dealerBust'; message = `她爆了（${d}）——你赢。`; }
  else if (p > d) { result = 'win'; message = `你 ${p}，她 ${d}。你赢。`; }
  else if (d > p) { result = 'lose'; message = `你 ${p}，她 ${d}。她赢。`; }
  else { result = 'push'; message = `${p} 平。算她赢一点。`; }

  session.result = result;
  return {
    ok: true,
    player: session.player,
    playerTotal: p,
    dealer: session.dealer,
    dealerTotal: d,
    finished: true,
    result,
    message,
  };
}

/* ==========================================================================
 * 四、输赢的「代价」—— 交给对方处置
 * ========================================================================== */

/**
 * 玩家输时的处置方案池（她赢，你听她的）。
 * v2.10：8 → 30 条，分轻(1) / 中(2) / 重(3) 三档。
 */
export const LOSS_PENALTIES = [
  // ===== 轻档（tier 1）—— 只是有点难受 =====
  { id: 'serve', label: '给她按一晚上', tier: 1, effect: { valence: 12, affection: 10, exhaustion: 8 }, desc: '她趴在床上，指挥你按这里按那里。' },
  { id: 'herChoice', label: '由她选姿势，你不许改', tier: 1, effect: { arousal: 10, tension: 6, valence: 2 }, desc: '她挑了个你不太喜欢的，笑得很好看。' },
  { id: 'noLook', label: '不许看她', tier: 1, effect: { arousal: 6, tension: 8 }, desc: '「脸转过去。」她声音很轻。' },
  { id: 'callName', label: '叫她一声', tier: 1, effect: { valence: 8, affection: 6 }, desc: '那个称呼你平时不肯叫。她等着。' },
  { id: 'sayThanks', label: '认真说句谢谢', tier: 1, effect: { valence: 10, affection: 8 }, desc: '不许敷衍。她盯着你的眼睛听。' },
  { id: 'massageLegs', label: '给她捏腿', tier: 1, effect: { valence: 9, affection: 7, exhaustion: 6 }, desc: '捏到她满意为止，她不说停就不许停。' },
  { id: 'holdHand', label: '牵着她的手一晚上', tier: 1, effect: { valence: 12, affection: 12 }, desc: '什么都可以不做，但手不许松。' },
  { id: 'apologize', label: '写一句道歉', tier: 1, effect: { valence: -2, affection: 8 }, desc: '「写清楚下次不会了。」纸笔都摆好了。' },
  { id: 'noTalk', label: '十分钟不许说话', tier: 1, effect: { tension: 8, valence: -2 }, desc: '她说什么你都只能点头。' },
  { id: 'compliment', label: '夸她十句', tier: 1, effect: { valence: 12, affection: 9 }, desc: '不许重复。她数着。' },

  // ===== 中档（tier 2）—— 真要忍 =====
  { id: 'edge3', label: '三次边缘，不许到', tier: 2, effect: { arousal: 16, tension: 18, exhaustion: 5 }, desc: '她数着次数，每一次都停在最要命的地方。' },
  { id: 'abstain6', label: '禁欲 6 小时', tier: 2, effect: { tension: 14, valence: -4, refractoryHours: 6 }, desc: '「说好的，忍着。」' },
  { id: 'lookOnly', label: '只许看着她自己来', tier: 2, effect: { arousal: 15, tension: 12 }, desc: '她慢慢来给你看，你只能坐着。' },
  { id: 'begHer', label: '求她一次', tier: 2, effect: { valence: -6, tension: 10, affection: 4 }, desc: '「说清楚一点。」她要听完整的。' },
  { id: 'blindfold', label: '蒙着眼做完', tier: 2, effect: { arousal: 12, tension: 8 }, desc: '戴上之后，你连她要做什么都不知道。' },
  { id: 'silence', label: '不许出声', tier: 2, effect: { arousal: 10, tension: 14 }, desc: '她捂住你的嘴，自己却叫得很响。' },
  { id: 'countOut', label: '数着次数做完', tier: 2, effect: { arousal: 12, tension: 10, exhaustion: 5 }, desc: '数错了就从头来。' },
  { id: 'handsOnly', label: '只许用手', tier: 2, effect: { arousal: 10, tension: 8 }, desc: '别的一概不行。' },
  { id: 'teaseStop', label: '撩到临界然后停', tier: 2, effect: { tension: 14, arousal: 8 }, desc: '停在最难受的地方，让你自己熬。' },
  { id: 'coldShower', label: '冲个凉水澡', tier: 2, effect: { exhaustion: 8, tension: -10, valence: -5 }, desc: '「去吧。」她指着浴室。' },
  { id: 'kneel', label: '跪坐十分钟', tier: 2, effect: { valence: -4, affection: 3, exhaustion: 6, tension: 8 }, desc: '她坐在沙发上，看着你。' },
  { id: 'herRhythm', label: '这次节奏全由她定', tier: 2, effect: { arousal: 12, tension: 10 }, desc: '快慢深浅，你说了不算。' },

  // ===== 重档（tier 3）—— 代价明显 =====
  { id: 'noClimax', label: '今天不许高潮', tier: 3, effect: { tension: 22, valence: -6 }, desc: '她把你撩到临界，然后停了。' },
  { id: 'abstain12', label: '今晚不许碰她', tier: 3, effect: { tension: 20, valence: -8, refractoryHours: 12 }, desc: '她把你手拉出来，放在自己腰上不动。' },
  { id: 'otherRoom', label: '今晚分房睡', tier: 3, effect: { valence: -14, tension: 12 }, desc: '她抱着枕头去了另一个房间。' },
  { id: 'tied', label: '被绑住，不许动', tier: 3, effect: { arousal: 14, tension: 16 }, desc: '她说一会儿就解开。结果过了很久。' },
  { id: 'noTouch24', label: '24 小时不许主动', tier: 3, effect: { tension: 24, valence: -10, refractoryHours: 24 }, desc: '她说到做到，一整天都躲着你的手。' },
  { id: 'coldDay', label: '她冷淡一整天', tier: 3, effect: { valence: -16, affection: -6 }, desc: '不是演的。她是真的没心情。' },
  { id: 'watchOnly', label: '只能在旁边看', tier: 3, effect: { arousal: 18, tension: 20 }, desc: '她找了别人？不。她只是不让你碰。' },
  { id: 'serveAllDay', label: '做一天她的仆人', tier: 3, effect: { valence: -6, affection: 5, exhaustion: 18 }, desc: '端茶倒水，做什么都得先问。' },
];

/**
 * 玩家赢时的奖励池（你赢，她听你的）。
 * v2.10：5 → 18 条。
 */
export const WIN_REWARDS = [
  // 轻
  { id: 'kiss', label: '讨一个吻', tier: 1, effect: { valence: 10, affection: 6 }, desc: '她踮脚凑过来。' },
  { id: 'lap', label: '枕在她腿上', tier: 1, effect: { valence: 12, affection: 8, exhaustion: -8 }, desc: '她给你顺毛，很轻。' },
  { id: 'hold', label: '抱着睡一晚', tier: 1, effect: { valence: 14, affection: 10, tension: -6 }, desc: '一整晚都不许松手。' },
  { id: 'callYou', label: '让她叫那个称呼', tier: 1, effect: { valence: 12, affection: 8 }, desc: '她犹豫了一下，还是叫了。' },
  { id: 'anyQuestion', label: '问一个问题，她必须答', tier: 1, effect: { valence: 8, affection: 6 }, desc: '「问吧。」她把脸别过去。' },
  // 中
  { id: 'herChoice', label: '她今晚全听你的', tier: 2, effect: { valence: 16, affection: 8, tension: -6 }, desc: '她把手腕递过来：「…随你。」' },
  { id: 'extraGate', label: '加一次额度', tier: 3, effect: { valence: 14, gateBonus: 1 }, desc: '今天的闸门多开一次。' },
  { id: 'herDemand', label: '她主动求一次', tier: 2, effect: { valence: 12, arousal: 14, tension: -4 }, desc: '她凑过来，声音很轻：「…想要。」' },
  { id: 'noRefractory', label: '不应期减半', tier: 3, effect: { valence: 10, refractoryFactor: 0.5 }, desc: '她嘟囔了一句「偏心」，但没反对。' },
  { id: 'freeUse', label: '不设防的一次', tier: 3, effect: { valence: 20, arousal: 16 }, desc: '她没拦你。' },
  { id: 'outfit', label: '她穿你想看的那件', tier: 2, effect: { valence: 15, arousal: 18 }, desc: '她从衣柜里拿出来，看你一眼，去换了。' },
  { id: 'dirtyTalk', label: '让她说一整晚脏话', tier: 2, effect: { valence: 14, arousal: 16 }, desc: '说完她自己脸先红了。' },
  { id: 'newPose', label: '试一个新姿势', tier: 2, effect: { valence: 12, arousal: 12, tension: -4 }, desc: '「…那你轻一点。」' },
  { id: 'whatever', label: '做一件她平时不肯的事', tier: 3, effect: { valence: 18, arousal: 14, tension: 6 }, desc: '「就这一次。」她说完就不看你了。' },
  // 重（大奖）
  { id: 'doubleNight', label: '双倍快感的一晚', tier: 3, effect: { valence: 22, arousal: 24, exhaustion: 8 }, desc: '她说今晚不让你睡。' },
  { id: 'confession', label: '她说三句真心话', tier: 3, effect: { valence: 20, affection: 18 }, desc: '说到第三句她哭了。' },
  { id: 'freeDay', label: '一整天都由你决定', tier: 3, effect: { valence: 18, affection: 10, gateBonus: 1 }, desc: '从早上睁眼开始就算。' },
];

/**
 * 随机挑一个处置。
 * v2.10：按 tier 加权（轻 4 / 中 2 / 重 1），避免天天被重罚。
 */
export function pickPenalty(roll = Math.random()) {
  const w = (it) => {
    const t = Number(it.tier) || 1;
    return t >= 3 ? 1 : t === 2 ? 2 : 4;
  };
  const total = LOSS_PENALTIES.reduce((a, b) => a + w(b), 0);
  let r = roll * total;
  for (const it of LOSS_PENALTIES) {
    r -= w(it);
    if (r <= 0) return it;
  }
  return LOSS_PENALTIES[0];
}

/** 随机挑一个奖励（同样按 tier 加权，重奖稀有）。 */
export function pickReward(roll = Math.random()) {
  const w = (it) => {
    const t = Number(it.tier) || 1;
    return t >= 3 ? 1.5 : t === 2 ? 3 : 5;
  };
  const total = WIN_REWARDS.reduce((a, b) => a + w(b), 0);
  let r = roll * total;
  for (const it of WIN_REWARDS) {
    r -= w(it);
    if (r <= 0) return it;
  }
  return WIN_REWARDS[0];
}


/* ==========================================================================
 * v2.11 新游戏：转盘 / 骰子 / 石头剪刀布
 * ========================================================================== */

/* --------------------------------------------------------------------------
 * 一、惩罚转盘
 * -------------------------------------------------------------------------- */

/**
 * 转盘的 12 个扇区。weight 越大越容易停。
 */
export const WHEEL_SLICES = [
  { id: 'w1', label: '无事发生', tone: 'neutral', weight: 8, effect: {} },
  { id: 'w2', label: '她全听你的', tone: 'lucky', weight: 4, effect: { valence: 16, affection: 8 } },
  { id: 'w3', label: '加一次额度', tone: 'lucky', weight: 3, effect: { valence: 14, gateBonus: 1 } },
  { id: 'w4', label: '禁欲 6 小时', tone: 'bad', weight: 5, effect: { tension: 12, refractoryHours: 6 } },
  { id: 'w5', label: '她主动求一次', tone: 'lucky', weight: 4, effect: { arousal: 14, valence: 10 } },
  { id: 'w6', label: '三次边缘', tone: 'bad', weight: 4, effect: { arousal: 16, tension: 18 } },
  { id: 'w7', label: '不应期减半', tone: 'lucky', weight: 3, effect: { refractoryFactor: 0.5 } },
  { id: 'w8', label: '今晚不许碰', tone: 'bad', weight: 3, effect: { tension: 20, refractoryHours: 12 } },
  { id: 'w9', label: '她说话算数', tone: 'neutral', weight: 6, effect: { affection: 5 } },
  { id: 'w10', label: '双倍快感', tone: 'lucky', weight: 2, effect: { arousal: 22, valence: 18 } },
  { id: 'w11', label: '做一天仆人', tone: 'bad', weight: 2, effect: { exhaustion: 18, affection: 6 } },
  { id: 'w12', label: '不设防的一次', tone: 'lucky', weight: 2, effect: { valence: 20, arousal: 16 } },
];

/**
 * 转一次转盘。
 * @param {number} roll 0~1（可选，测试用）
 */
export function spinWheel(roll = Math.random()) {
  const total = WHEEL_SLICES.reduce((a, b) => a + b.weight, 0);
  let r = roll * total;
  let index = 0;
  for (let i = 0; i < WHEEL_SLICES.length; i += 1) {
    r -= WHEEL_SLICES[i].weight;
    index = i;
    if (r <= 0) break;
  }
  const slice = WHEEL_SLICES[index];
  const seg = 360 / WHEEL_SLICES.length;
  const angle = index * seg + seg / 2;
  return {
    slice: {
      ...slice,
      toneLabel: slice.tone === 'lucky' ? '吉' : slice.tone === 'bad' ? '凶' : '平',
    },
    index,
    angle,
    totalSlices: WHEEL_SLICES.length,
  };
}

/* --------------------------------------------------------------------------
 * 二、骰子（两颗，豹子通吃）
 * -------------------------------------------------------------------------- */

function rollOneDie() {
  return 1 + Math.floor(Math.random() * 6);
}
const sumOf = (arr) => arr.reduce((a, b) => a + b, 0);

/**
 * 一局骰子：各掷两颗。
 * 豹子（同点）优先，其次比点数。
 */
export function playDice() {
  const player = [rollOneDie(), rollOneDie()];
  const dealer = [rollOneDie(), rollOneDie()];
  const pSum = sumOf(player);
  const dSum = sumOf(dealer);
  const pDouble = player[0] === player[1];
  const dDouble = dealer[0] === dealer[1];

  let winner;
  let reason;
  if (pDouble && dDouble) {
    if (pSum > dSum) { winner = 'player'; reason = '双豹子比点数，你更大'; }
    else if (dSum > pSum) { winner = 'dealer'; reason = '双豹子比点数，她更大'; }
    else { winner = 'tie'; reason = '双豹子同点'; }
  } else if (pDouble) {
    winner = 'player'; reason = '豹子 ' + pSum + ' 压过她的 ' + dSum;
  } else if (dDouble) {
    winner = 'dealer'; reason = '她掷出豹子 ' + dSum;
  } else if (pSum > dSum) {
    winner = 'player'; reason = '点数 ' + pSum + ' 大于 ' + dSum;
  } else if (dSum > pSum) {
    winner = 'dealer'; reason = '点数 ' + dSum + ' 大于 ' + pSum;
  } else {
    winner = 'tie'; reason = '同为 ' + pSum + ' 点';
  }

  return {
    player, dealer, playerSum: pSum, dealerSum: dSum,
    playerDouble: pDouble, dealerDouble: dDouble,
    winner, reason,
  };
}

/* --------------------------------------------------------------------------
 * 三、石头剪刀布（三局两胜）
 * -------------------------------------------------------------------------- */

export const RPS_MOVES = ['rock', 'scissors', 'paper'];
export const RPS_LABELS = { rock: '石头', scissors: '剪刀', paper: '布' };
const RPS_BEATS = { rock: 'scissors', scissors: 'paper', paper: 'rock' };

/** 判定一局 */
export function rpsRound(playerMove, dealerMove) {
  if (!RPS_MOVES.includes(playerMove) || !RPS_MOVES.includes(dealerMove)) {
    return { winner: 'invalid' };
  }
  if (playerMove === dealerMove) return { winner: 'tie' };
  if (RPS_BEATS[playerMove] === dealerMove) return { winner: 'player' };
  return { winner: 'dealer' };
}

/** 开一局（三局两胜） */
export function startRps() {
  return {
    id: 'rps-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
    rounds: [],
    playerWins: 0,
    dealerWins: 0,
    ties: 0,
    finished: false,
    result: null,
  };
}

/**
 * 出一手。
 * @param {object} session
 * @param {string} playerMove rock|scissors|paper
 */
export function playRpsRound(session, playerMove) {
  if (!session || session.finished) return { ok: false, error: 'already-finished' };
  if (!RPS_MOVES.includes(playerMove)) return { ok: false, error: 'bad-move' };

  const dealerMove = RPS_MOVES[Math.floor(Math.random() * RPS_MOVES.length)];
  const r = rpsRound(playerMove, dealerMove);

  session.rounds.push({ player: playerMove, dealer: dealerMove, winner: r.winner });
  if (r.winner === 'player') session.playerWins += 1;
  else if (r.winner === 'dealer') session.dealerWins += 1;
  else session.ties += 1;

  if (session.playerWins >= 2) {
    session.finished = true;
    session.result = 'player';
  } else if (session.dealerWins >= 2) {
    session.finished = true;
    session.result = 'dealer';
  }

  return {
    ok: true,
    playerMove,
    dealerMove,
    playerLabel: RPS_LABELS[playerMove],
    dealerLabel: RPS_LABELS[dealerMove],
    roundWinner: r.winner,
    playerWins: session.playerWins,
    dealerWins: session.dealerWins,
    ties: session.ties,
    finished: session.finished,
    result: session.result,
    rounds: session.rounds,
  };
}
