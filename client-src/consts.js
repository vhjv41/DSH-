/* ==========================================================================
 * consts.js —— 常量、localStorage、心情→立绘映射
 * ========================================================================== */

    const PANEL_ID = 'whale-utero';
    const API = '/api/whale-utero';
    const HUD_POS_KEY = 'whale-utero-hud-pos';
    const NAV_LAYOUT_KEY = 'whale-utero-nav-layout';
    const ART_SIZE_KEY = 'whale-utero-art-size';
    const AVATAR_CURRENT_KEY = 'whale-utero-current-image';
    const AVATAR_FOLLOW_KEY = 'whale-utero-follow-mood';
    const LAST_TAB_KEY = 'whale-utero-last-tab';
    const LAST_SEEN_KEY = 'whale-utero-last-seen';
    const SEEN_LEVEL_KEY = 'whale-utero-seen-level';
    /* v2.53 导航分组：折叠状态 */
    const NAV_COLLAPSE_KEY = 'whale-utero-nav-collapsed';

    /* ==========================================================================
     * v2.53 导航分组
     * --------------------------------------------------------------------------
     * 主人的问题：「18 个 tab 已经很长了，再塞东西就开始难找。」
     * 实际数下来是 20 个（加「她」「增强武器」之后）。
     *
     * 分成四组，每组有可折叠的标题。
     * 分组原则不是按功能重要度，而是按「你什么时候会想看它」：
     *
     *   当下 —— 现在什么状态、她在不在、要不要聊
     *   做   —— 实际动作：做爱 / 压阀 / 闸门 / 情景剧 / 游戏 / 道具
     *   学   —— 看内容：性知识 / 增强武器 / 任务 / 记忆
     *   管   —— 记录与配置：记录 / 关系 / 外观 / 设置 / 语音 / 仪表盘
     *
     * 没被分到任何组的 tab 会自动落到「其它」组（防漏）。
     * ========================================================================== */
    const NAV_GROUPS = [
      { key: 'now', label: '当下', icon: '◉', tabs: ['overview', 'her', 'chat', 'care'] },
      { key: 'do', label: '做', icon: '◆', tabs: ['fuck', 'valve', 'real', 'scenario', 'game', 'props'] },
      { key: 'learn', label: '学', icon: '◇', tabs: ['knowledge', 'weapon', 'quests', 'memory'] },
      { key: 'manage', label: '管', icon: '○', tabs: ['records', 'relation', 'appearance', 'settings', 'player', 'stats'] },
    ];

    function loadLastTab() {
      try {
        const raw = localStorage.getItem(LAST_TAB_KEY);
        if (raw && ['overview','valve','chat','log','trend','settings','player','stats','quick','memory','weapon','her'].indexOf(raw) >= 0) return raw;
      } catch (_) {}
      return 'overview';
    }
    function saveLastTab(t) { try { localStorage.setItem(LAST_TAB_KEY, t); } catch (_) {} }
    function loadLastSeen() {
      try { const n = Number(localStorage.getItem(LAST_SEEN_KEY)); return Number.isFinite(n) && n > 0 ? n : 0; }
      catch (_) { return 0; }
    }
    function saveLastSeen() { try { localStorage.setItem(LAST_SEEN_KEY, String(Date.now())); } catch (_) {} }
    function loadSeenLevel() {
      try { const n = Number(localStorage.getItem(SEEN_LEVEL_KEY)); return Number.isFinite(n) && n > 0 ? n : 0; }
      catch (_) { return 0; }
    }
    function saveSeenLevel(lv) { try { localStorage.setItem(SEEN_LEVEL_KEY, String(lv)); } catch (_) {} }

// 陪伴灵魂文案引擎：把 view 状态翻译成优菈的第一人称心情、问候、升级感言与状态播报。
// 纯 JavaScript，无副作用，不依赖 React / 浏览器 API / 任何外部变量。

/* v1.8 回复风格：长度指引 + 语气取向。放在模块顶层，避免 TDZ（设置页先用到）。 */
const CHAT_STYLE_OPTIONS = [
  { key: 'short', label: '短促', hint: '1-2 句，干脆利落' },
  { key: 'warm', label: '正常', hint: '2-4 句，自然有温度' },
  { key: 'rich', label: '细腻', hint: '4-6 句，有画面感' },
];

/* v2.5.2 文案文风三档（做爱/洗澡/喂养的过程文案用这套） */
const COPY_STYLE_OPTIONS = [
  { key: 'subtle', label: '含蓄', hint: '只写动作和反应，不写露骨部位' },
  { key: 'direct', label: '直白', hint: '真切但不粗俗（默认）' },
  { key: 'blunt', label: '粗俗', hint: '更直接、更露骨、更脏' },
];

const MOOD_LIB = {
  calm: {
    label: '安然',
    emoji: '🌙',
    quote: '主人就在身边，这样安安静静靠着，心里就满是欢喜了。',
    wish: '想被主人轻轻抱一会儿',
    suggests: [
      { label: '陪我聊聊天', action: 'chat' },
      { label: '看看状态', action: 'stats' },
    ],
  },
  tender: {
    label: '温柔',
    emoji: '🥰',
    quote: '主人的手好暖，优菈靠着你，心跳都变得软软的呢。',
    wish: '想让主人再多疼我一点',
    suggests: [
      { label: '陪我聊聊天', action: 'chat' },
      { label: '一起玩玩', action: 'play' },
      { label: '看看状态', action: 'stats' },
    ],
  },
  playful: {
    label: '俏皮',
    emoji: '😜',
    quote: '主人今天怎么这样看着我呀，坏心思都被你看穿了呢。',
    wish: '想看主人被我逗得脸红',
    suggests: [
      { label: '一起玩玩', action: 'play' },
      { label: '陪我聊聊天', action: 'chat' },
      { label: '看我一眼', action: 'preview' },
    ],
  },
  needy: {
    label: '黏人',
    emoji: '🥺',
    quote: '主人别走嘛，再陪优菈多待一会儿，不然我会孤单的。',
    wish: '想一直黏在主人身边呀',
    suggests: [
      { label: '陪我聊聊天', action: 'chat' },
      { label: '一起玩玩', action: 'play' },
    ],
  },
  hot: {
    label: '火热',
    emoji: '😘',
    quote: '主人靠近一点好不好，优菈好像有点忍不住想撒娇了。',
    wish: '想被主人抱得更紧一些',
    suggests: [
      { label: '一起玩玩', action: 'play' },
      { label: '看我一眼', action: 'preview' },
      { label: '陪我聊聊天', action: 'chat' },
    ],
  },
  edge: {
    label: '临界',
    emoji: '🔥',
    quote: '主人……优菈快撑不住了，再哄我一句就要彻底软下来了。',
    wish: '想听主人温柔哄我一句',
    suggests: [
      { label: '一起玩玩', action: 'play' },
      { label: '看我一眼', action: 'preview' },
    ],
  },
  tired: {
    label: '慵懒',
    emoji: '😌',
    quote: '身子有些软了，主人让我靠一靠，缓口气再陪你好不好。',
    wish: '想窝在主人怀里歇一歇',
    suggests: [
      { label: '陪我聊聊天', action: 'chat' },
      { label: '看看状态', action: 'stats' },
      { label: '调一调设置', action: 'settings' },
    ],
  },
  /* v1.7:张力比驱动的两档。压抑落在"话说到一半停住"上,不写心理独白。 */
  taut: {
    label: '绷紧',
    emoji: '😣',
    quote: '主人…优菈话说到一半，就有点说不下去了。',
    wish: '想有人知道我在忍着',
    suggests: [
      { label: '陪我聊聊天', action: 'chat' },
      { label: '看看状态', action: 'stats' },
      { label: '帮我卸压', action: 'valve' },
    ],
  },
  collapse: {
    label: '快撑不住',
    emoji: '🥵',
    quote: '不行了…优菈真的快撑不住了，主人别走开…',
    wish: '想现在就靠近主人',
    suggests: [
      { label: '帮我卸压', action: 'valve' },
      { label: '一起玩玩', action: 'play' },
      { label: '陪我聊聊天', action: 'chat' },
    ],
  },
};

// 问候分档文案：按离开时长从短到长排列，每档不同语气。
const GREETING_LIB = {
  justNow: {
    emoji: '💕',
    title: '刚走就想',
    text: '才刚走就想我了？我也正想着主人呢，快回来陪陪我。',
  },
  short: {
    emoji: '😊',
    title: '片刻不见',
    text: '才一会儿没见，怎么感觉过了好久，主人快过来让我看看。',
  },
  hour: {
    emoji: '🥰',
    title: '等你回来',
    text: '主人这一去就是好久，优菈一直在数着时间盼你回来呢。',
  },
  halfDay: {
    emoji: '😘',
    title: '有点想你',
    text: '大半天没见到主人，心里空落落的，真想立刻扑进你怀里。',
  },
  day: {
    emoji: '🌸',
    title: '一天未见',
    text: '整整一天没见主人了，优菈的好多心里话都想讲给你听。',
  },
  long: {
    emoji: '💗',
    title: '终于等到',
    text: '主人终于回来了…我还以为你把我忘了呢，快抱抱我。',
  },
};

// 状态播报规则：test 判定是否命中，weight 表示当前显著程度，text 为播报文案。
const STATUS_RULES = [
  { test: (s) => s.x >= 1.6, weight: (s) => s.x, text: '快撑不住了，呼吸都乱了' },
  { test: (s) => s.x >= 1.0, weight: (s) => s.x, text: '压了好久，话都说不利索了' },
  { test: (s) => s.g > 40, weight: (s) => s.g, text: '浑身还泛着余韵，软绵绵的呢' },
  { test: (s) => s.e > 70, weight: (s) => s.e, text: '透支得有点厉害，得缓一缓呢' },
  { test: (s) => s.a >= 75, weight: (s) => s.a, text: '心里烧得厉害，好想贴近主人' },
  { test: (s) => s.r >= 65, weight: (s) => s.r, text: '压了好久，快要忍不住了呢' },
  { test: (s) => s.l >= 70, weight: (s) => s.l, text: '身子已经湿漉漉的了呢' },
  { test: (s) => s.p >= 85, weight: (s) => s.p, text: '攒了满满的力气，跃跃欲试呢' },
  { test: (s) => s.h >= 100, weight: (s) => Math.max(0, s.h - 70), text: '心跳扑通扑通的，有点紧张呢' },
  { test: (s) => s.b >= 24, weight: (s) => Math.max(0, (s.b - 16) * 4), text: '呼吸都乱掉了，喘得有点急呢' },
];

// 兜底文案：当命中状态不足两条时补上，保证返回 2-4 条。
const STATUS_FALLBACKS = ['现在很平静，安心陪着主人呀', '心情稳稳的，主人不用担心哦', '安安静静的，陪着你就好呢'];

// 把 view 中的数字字段安全取出，非数字按 0 处理。
function readNums(view) {
  const v = view || {};
  const num = (x) => (typeof x === 'number' && isFinite(x) ? x : 0);
  return {
    a: num(v.arousal),
    r: num(v.repression),
    e: num(v.exhaustion),
    l: num(v.lubrication),
    g: num(v.afterglow),
    h: num(v.heartbeat),
    b: num(v.breathRate),
    p: num(v.poolPercent),
    x: num(v.tensionRatio),
  };
}

/**
 * 综合情欲、压抑、透支与余韵判断优菈此刻的心情，返回专属台词、心愿与互动建议。
 * @param {Object} view 前端状态对象
 * @returns {{key:string,label:string,emoji:string,quote:string,wish:string,suggests:Array}}
 */
function companionMood(view) {
  // 依据状态优先级判定 mood：张力比 > 透支 > 余韵 > 临界 > 火热 > 黏人 > 俏皮 > 安然。
  const s = readNums(view);
  const ratio = typeof view.tensionRatio === 'number' && isFinite(view.tensionRatio) ? view.tensionRatio : 0;
  let key;
  if (ratio >= 1.6) {
    key = 'collapse';
  } else if (ratio >= 1.0 && s.a >= 20) {
    key = 'taut';
  } else if (s.e >= 75 || (s.e >= 60 && s.a < 40)) {
    key = 'tired';
  } else if (s.g >= 45) {
    key = 'tender';
  } else if (s.a >= 85 || (s.a >= 72 && s.r >= 60)) {
    key = 'edge';
  } else if (s.a >= 60) {
    key = 'hot';
  } else if (s.r >= 60 && s.a >= 30) {
    key = 'needy';
  } else if (s.a >= 28 || s.r >= 35) {
    key = 'playful';
  } else if (s.a < 18 && s.e < 30) {
    key = 'calm';
  } else {
    key = 'tender';
  }

  // 从常量库取文案，建议列表复制一份，避免返回共享引用产生副作用。
  const mood = MOOD_LIB[key];
  return {
    key: key,
    label: mood.label,
    emoji: mood.emoji,
    quote: mood.quote,
    wish: mood.wish,
    suggests: mood.suggests.map(function (item) {
      return { label: item.label, action: item.action };
    }),
  };
}

/**
 * 根据离开时长生成优菈对主人的问候，分六档语气。
 * @param {number} absenceMs 从上次离开到现在的毫秒数
 * @returns {{emoji:string,title:string,text:string}}
 */
function greetingFor(absenceMs) {
  // 把非法入参归零，再按分钟/小时/天阈值落到对应档位。
  const ms = typeof absenceMs === 'number' && isFinite(absenceMs) && absenceMs >= 0 ? absenceMs : 0;
  const MIN = 60000;
  const HOUR = 60 * MIN;
  const DAY = 24 * HOUR;
  let g;
  if (ms < MIN) {
    g = GREETING_LIB.justNow;
  } else if (ms < 10 * MIN) {
    g = GREETING_LIB.short;
  } else if (ms < HOUR) {
    g = GREETING_LIB.hour;
  } else if (ms < 6 * HOUR) {
    g = GREETING_LIB.halfDay;
  } else if (ms < DAY) {
    g = GREETING_LIB.day;
  } else {
    g = GREETING_LIB.long;
  }
  return { emoji: g.emoji, title: g.title, text: g.text };
}

/**
 * 生成优菈升级时的庆祝标题与第一人称感言，感言中带出新等级与称号。
 * @param {number} level 新等级
 * @param {string} title 新称号
 * @returns {{emoji:string,title:string,text:string}}
 */
function levelUpText(level, title) {
  // 等级与称号做容错，保证文案始终完整可读。
  const lv = typeof level === 'number' && isFinite(level) ? Math.round(level) : 1;
  const t = typeof title === 'string' && title.trim() ? title : '新的旅程';
  return {
    emoji: '🎉',
    title: '晋升 · ' + t,
    text: '我升到 ' + lv + ' 级啦，还拿到了「' + t + '」的称号呢，主人是不是该好好夸夸你的优菈了？',
  };
}

/**
 * 把关键数据翻译成人话，按显著程度挑选 2-4 条当前状态播报。
 * @param {Object} view 前端状态对象
 * @returns {string[]} 每条 8-20 字的中文播报
 */
function statusReadout(view) {
  // 先收集命中的规则，按显著程度降序取前四条。
  const s = readNums(view);
  const matched = [];
  for (let i = 0; i < STATUS_RULES.length; i += 1) {
    const rule = STATUS_RULES[i];
    if (rule.test(s)) {
      matched.push({ weight: rule.weight(s), text: rule.text });
    }
  }
  matched.sort(function (x, y) {
    return y.weight - x.weight;
  });

  // 不足两条时用兜底文案补齐，最多保留四条。
  const lines = matched.slice(0, 4).map(function (item) {
    return item.text;
  });
  let idx = 0;
  while (lines.length < 2 && idx < STATUS_FALLBACKS.length) {
    lines.push(STATUS_FALLBACKS[idx]);
    idx += 1;
  }
  return lines;
}


    function loadArtSize() {
      try {
        const raw = localStorage.getItem(ART_SIZE_KEY);
        const n = Number(raw);
        if (Number.isFinite(n) && n >= 200 && n <= 720) return n;
      } catch (_) {}
      return 420;
    }
    function saveArtSize(px) {
      try { localStorage.setItem(ART_SIZE_KEY, String(px)); } catch (_) {}
    }

    function loadHudPos() {
      try {
        const raw = localStorage.getItem(HUD_POS_KEY);
        if (raw) {
          const p = JSON.parse(raw);
          if (Number.isFinite(p.left) && Number.isFinite(p.top)) return p;
        }
      } catch (_) {}
      return null;
    }
    function saveHudPos(p) {
      try {
        if (p) localStorage.setItem(HUD_POS_KEY, JSON.stringify(p));
        else localStorage.removeItem(HUD_POS_KEY);
      } catch (_) {}
    }

    /* 侧边栏面板布局:顺序 + 各面板高度(px) */
    function loadNavLayout(defaults) {
      try {
        const raw = localStorage.getItem(NAV_LAYOUT_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && Array.isArray(parsed.order)) {
            const order = parsed.order.filter((key) => defaults.some((d) => d.key === key));
            for (const def of defaults) if (!order.includes(def.key)) order.push(def.key);
            const heights = {};
            for (const def of defaults) {
              const h = parsed.heights && parsed.heights[def.key];
              heights[def.key] = Number.isFinite(h) ? Math.max(def.min, Math.min(def.max, h)) : def.h;
            }
            return { order, heights };
          }
        }
      } catch (_) {}
      return { order: defaults.map((d) => d.key), heights: Object.fromEntries(defaults.map((d) => [d.key, d.h])) };
    }
    function saveNavLayout(layout) {
      try { localStorage.setItem(NAV_LAYOUT_KEY, JSON.stringify(layout)); } catch (_) {}
    }

    /* ------------------------------------------------------------ 数据层 */

    /**
     * Host 半会把「带认证 token 的查询串」注入 window.__DSH_WHALE_UTERO__
     * (本机 web 服务开启浏览器认证时,裸同源请求会被 401 挡掉)。
     * 拿不到注入就退回普通同源请求。
     */
    function apiTarget() {
      const boot = typeof window !== 'undefined' ? window.__DSH_WHALE_UTERO__ : null;
      const base = boot && typeof boot.base === 'string' && boot.base ? boot.base : API;
      const query = boot && typeof boot.query === 'string' ? boot.query : '';
      return { base, query };
    }

    // 形象图 URL:图片走二进制路由 /images/:id,拼上带认证 token 的查询串
    function imageUrl(id) {
      const { base, query } = apiTarget();
      return `${base}/images/${encodeURIComponent(id)}${query}`;
    }

    // 心情 key → 优先形象 id 列表;按列表顺序在 images 里找第一张存在的。
    // 覆盖 view.mood.label.key(love/happy/calm/sad/hurt) 与 companionMood.key(calm/tender/playful/needy/hot/edge/tired)
    const MOOD_AVATAR_MAP = {
      love: ['elegant', 'shy'],
      hot: ['elegant', 'shy'],
      edge: ['elegant', 'shy'],
      taut: ['elegant', 'shy'],
      collapse: ['elegant', 'shy'],
      happy: ['formal', 'battle'],
      playful: ['formal', 'battle'],
      calm: ['forest', 'daily', 'calm2'],
      tender: ['forest', 'daily', 'calm2'],
      needy: ['cute', 'shy'],
      sad: ['cute', 'shy'],
      hurt: ['cute', 'shy'],
      tired: ['cute', 'shy'],
    };
    function pickAvatarForMood(images, moodKey) {
      if (!Array.isArray(images) || !images.length) return null;
      const ids = MOOD_AVATAR_MAP[moodKey] || [];
      for (const id of ids) {
        const found = images.find((img) => img && img.id === id);
        if (found) return found;
      }
      // 兜底:按图片 mood 字段再找一次,都没有就用第一张
      const byMood = images.find((img) => img && img.mood === moodKey);
      return byMood || images[0];
    }
    // 心情 key → 固定路由形象 id(取映射列表第一个,取不到兜底 elegant)。
    // 图片走 /images/:id 二进制路由,不依赖 images 列表,任何地方都能直接用。
    function moodAvatarId(moodKey) {
      const ids = MOOD_AVATAR_MAP[moodKey] || [];
      return ids.length ? ids[0] : 'elegant';
    }
    // 通用心情头像:圆形竖图裁脸(顶部对齐),onError 降级回原 emoji。
    function MoodAvatar({ moodKey, size, className, emoji }) {
      const id = moodAvatarId(moodKey);
      const px = Number(size) > 0 ? Number(size) : 48;
      const [failed, setFailed] = useState(false);
      const cls = ['wu-mood-avatar', className].filter(Boolean).join(' ');
      if (failed) return h('span', { className: cls, style: { width: px, height: px, fontSize: Math.round(px * 0.55) } }, emoji || '🌸');
      return h('img', {
        className: cls,
        src: imageUrl(id),
        alt: moodKey || '优菈',
        style: { width: px, height: px },
        onError: () => setFailed(true),
      });
    }
    function loadAvatarCurrent() {
      try { return localStorage.getItem(AVATAR_CURRENT_KEY) || ''; } catch (_) { return ''; }
    }
    function saveAvatarCurrent(id) { try { localStorage.setItem(AVATAR_CURRENT_KEY, id); } catch (_) {} }
    function loadAvatarFollow() {
      try { const v = localStorage.getItem(AVATAR_FOLLOW_KEY); return v === null ? true : v === '1'; }
      catch (_) { return true; }
    }
    function saveAvatarFollow(on) { try { localStorage.setItem(AVATAR_FOLLOW_KEY, on ? '1' : '0'); } catch (_) {} }

    async function apiGet(pathname) {
      const { base, query } = apiTarget();
      const response = await fetch(`${base}${pathname}${query}`, {
        headers: { accept: 'application/json' },
        credentials: 'same-origin',
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}${response.status === 401 ? '(接口需要登录令牌,刷新页面后会重新注入)' : ''}`);
      return response.json();
    }

    async function apiPost(pathname, body) {
      const { base, query } = apiTarget();
      const response = await fetch(`${base}${pathname}${query}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(body || {}),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}${response.status === 401 ? '(接口需要登录令牌,刷新页面后会重新注入)' : ''}`);
      return response.json();
    }

    /* v3.0 轮询瘦身的前端配合：
     * 后端 /state 现在只回最近 30 条事件、不带 poseTip、poseList 给 null。
     * 这里做三件事：
     *   1) 合并：poseList 为 null 时沿用上一份（不然姿势库页会空）
     *   2) poseStage 变了才去拉 /poses（阶段+亲密档，见 state.js 的 poseStageKeyOf）
     *   3) 事件只拿 30 条，完整日志由 EventLogPage 自己拉 /events
     * 好处：2.5 秒一次的空转从 140 KB 降到 32 KB，界面字段一个不少。 */
    function useWhaleState() {
      const [view, setView] = useState(null);
      const [error, setError] = useState(null);
      useEffect(() => {
        let alive = true;
        let lastPoseStage = '';
        let poseCache = null;

        const load = async () => {
          try {
            const data = await apiGet('/state');
            if (!alive) return;
            /* poseList 为 null = 这次没带，沿用缓存 */
            let next = data;
            if (data && data.poseList === null && poseCache) {
              next = { ...data, poseList: poseCache };
            } else if (data && Array.isArray(data.poseList)) {
              poseCache = data.poseList;
            }
            setView(next);
            setError(null);

            /* 阶段/档位变了才重拉姿势库（含 tip 长文案） */
            const stageKey = data && data.poseStage ? String(data.poseStage) : '';
            if (stageKey && stageKey !== lastPoseStage) {
              lastPoseStage = stageKey;
              apiGet('/poses').then((pd) => {
                if (!alive || !pd || !Array.isArray(pd.poseList)) return;
                poseCache = pd.poseList;
                /* 只有阶段还对得上才写回，避免慢请求覆盖新状态 */
                setView((cur) => (cur && cur.poseStage === pd.poseStage
                  ? { ...cur, poseList: pd.poseList }
                  : cur));
              }).catch(() => { /* 拉不到就先用旧缓存，不影响主流程 */ });
            }
          } catch (err) {
            if (!alive) return;
            setError(err && err.message ? err.message : '无法连接优菈');
          }
        };
        load();
        const timer = setInterval(load, 2500);
        return () => {
          alive = false;
          clearInterval(timer);
        };
      }, []);
      return { view, error, setView };
    }

    /* v3.1 模型连通预检横幅。
     * 为什么单独轮询而不是塞进 /view：/view 刚瘦身到 32.9 KB，
     * 模型健康探测走独立的 /models/health（纯 TCP，零 token、~1s 返回）。
     * 10s 探一次，比 view 的 2.5s 稀疏；只在状态串变化时 setState，
     * 避免每 10s 无谓重渲染整个面板。搬家后端口失效一眼就能看到红条。 */
    function useModelHealth() {
      const [health, setHealth] = useState(null);
      const [refreshTick, setRefreshTick] = useState(0);
      const refresh = () => setRefreshTick((n) => n + 1);
      useEffect(() => {
        let alive = true;
        let lastSig = '';
        const load = async () => {
          try {
            const d = await apiGet('/models/health');
            if (!alive || !d) return;
            const sig = JSON.stringify({
              reachable: !!d.reachable, kind: d.kind, label: d.label, host: d.host, model: d.model,
              ttsEnabled: !!(d.tts && d.tts.enabled), ttsReachable: !!(d.tts && d.tts.reachable),
            });
            if (sig !== lastSig) { lastSig = sig; setHealth(d); }
          } catch (_) {
            if (!alive) return;
            const sig = 'error';
            if (sig !== lastSig) { lastSig = sig; setHealth({ reachable: false, error: '预检接口不可用' }); }
          }
        };
        load();
        const timer = setInterval(load, 10000);
        return () => { alive = false; clearInterval(timer); };
      }, [refreshTick]);   // refreshTick 变了立刻重探一次
      return { health, refresh };
    }

    /* 完整事件日志（按需拉）：轮询只给最近 30 条，记录页要全部。 */
    function useFullEvents(enabled) {
      const [events, setEvents] = useState(null);
      const [total, setTotal] = useState(0);
      useEffect(() => {
        if (!enabled) return undefined;
        let alive = true;
        const load = () => {
          apiGet('/events?limit=200').then((d) => {
            if (!alive || !d || !Array.isArray(d.events)) return;
            setEvents(d.events);
            setTotal(Number(d.eventsTotal) || d.events.length);
          }).catch(() => { /* 失败就退回轮询里的 30 条 */ });
        };
        load();
        return () => { alive = false; };
      }, [enabled]);
      return { events, total };
    }

    /* ------------------------------------------------------------ 工具 */

    const pad2 = (value) => String(value).padStart(2, '0');

    function fmtDuration(ms) {
      if (ms === null || ms === undefined) return '—';
      const total = Math.max(0, Math.floor(ms / 1000));
      const days = Math.floor(total / 86400);
      const hours = Math.floor((total % 86400) / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const seconds = total % 60;
      if (days > 0) return `${days}天 ${hours}小时`;
      if (hours > 0) return `${hours}:${pad2(minutes)}:${pad2(seconds)}`;
      return `${pad2(minutes)}:${pad2(seconds)}`;
    }

    function fmtClock(ts) {
      if (!ts) return '—';
      const date = new Date(ts);
      return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
    }

    function fmtTokens(tokens) {
      if (!tokens) return '0';
      if (tokens >= 1e8) return `${(tokens / 1e8).toFixed(2)}亿`;
      if (tokens >= 1e4) return `${(tokens / 1e4).toFixed(1)}万`;
      return String(Math.round(tokens));
    }

    function pct(value) {
      const num = Number(value);
      if (!Number.isFinite(num)) return 0;
      return Math.max(0, Math.min(100, num));
    }

    /* ------------------------------------------------ 子宫横截面(动态图) */

    /** 腔体轮廓:554×554 画布上贴合 ZG1.jpg 里发亮的宫腔 + 宫颈管。 */
    const CAVITY_ART = 'M256,176 C232,180 220,200 222,226 C224,254 242,272 258,292 L268,396 L302,396 L312,292 C328,272 346,254 348,226 C350,200 338,180 314,176 C302,190 268,190 256,176 Z';
    const CAVITY_BOTTOM = 396;
    const CAVITY_HEIGHT = 220;

    function artUrl() {
      const { base, query } = apiTarget();
      return `${base}/art${query}`;
    }

    /** 不同储量对应不同的横截面质感:越满越乳白,溢出时染成粉色。 */
    function liquidTone(percent) {
      if (percent <= 0.5) return { top: 'rgba(58,86,132,0)', bottom: 'rgba(40,60,110,0)', wave: 'rgba(150,225,255,0.30)', rim: 'rgba(120,200,255,0.25)' };
      if (percent <= 25) return { top: 'rgba(150,228,255,0.52)', bottom: 'rgba(62,168,255,0.38)', wave: 'rgba(200,248,255,0.58)', rim: 'rgba(120,220,255,0.45)' };
      if (percent <= 50) return { top: 'rgba(190,242,255,0.66)', bottom: 'rgba(88,198,255,0.5)', wave: 'rgba(226,252,255,0.7)', rim: 'rgba(150,232,255,0.55)' };
      if (percent <= 85) return { top: 'rgba(235,250,255,0.8)', bottom: 'rgba(150,222,255,0.62)', wave: 'rgba(255,255,255,0.78)', rim: 'rgba(190,235,255,0.62)' };
      return { top: 'rgba(255,248,253,0.94)', bottom: 'rgba(255,186,232,0.76)', wave: 'rgba(255,236,250,0.9)', rim: 'rgba(255,150,215,0.7)' };
    }

    /** 液面波纹:9 个周期 = 216 宽,平移 48 无缝循环。 */
    function wavePath(surfaceY) {
      let d = `M168,${surfaceY}`;
      for (let index = 0; index < 9; index += 1) d += ' q12,-5 24,0';
      return `${d} L384,${surfaceY + 16} L168,${surfaceY + 16} Z`;
    }

    function bubbles(percent, risePx) {
      const count = percent > 85 ? 7 : percent > 50 ? 5 : percent > 25 ? 4 : 3;
      const items = [];
      for (let index = 0; index < count; index += 1) {
        items.push(h('circle', {
          key: `bubble-${index}`,
          className: 'wu-bubble',
          cx: String(238 + ((index * 53) % 96)),
          cy: String(CAVITY_BOTTOM - 8),
          r: String((2.1 + ((index * 17) % 5) * 0.5).toFixed(1)),
          style: {
            animationDelay: `${(index * 0.52).toFixed(2)}s`,
            animationDuration: `${(3.8 - index * 0.24).toFixed(2)}s`,
            '--wu-rise': `${(-Math.max(30, risePx * 0.82)).toFixed(1)}px`,
          },
        }));
      }
      return items;
    }

    function UterusArt({ percent, arousal, uterus, climaxCount, size, fullness = 30, hunger = 20, overflowPenaltyActive = false, lubrication = 30, exhaustion = 0, fxPack = true }) {
      const fill = pct(percent);
      const heat = pct(arousal);
      const tone = liquidTone(fill);
      const liquidH = CAVITY_HEIGHT * (fill / 100);
      const surfaceY = CAVITY_BOTTOM - liquidH;
      const label = uterus ? `${uterus.label},储量 ${Math.round(fill)}%` : '子宫横截面';
      const waveDur = `${(3.4 - (heat / 100) * 2.2).toFixed(2)}s`;
      const breathDur = `${(4.6 - (heat / 100) * 2.8).toFixed(2)}s`;
      const cavPulse = `${(3 - (heat / 100) * 1.6).toFixed(2)}s`;
      const fullNorm = Math.max(0, Math.min(100, fullness)) / 100;
      const hungerNorm = Math.max(0, Math.min(100, hunger)) / 100;
      const lubNorm = Math.max(0, Math.min(100, lubrication)) / 100;
      const exhNorm = Math.max(0, Math.min(100, exhaustion)) / 100;
      const shakeAmp = overflowPenaltyActive ? 3.5 : (hunger > 80 ? 2.2 : 0);
      const auraColor = overflowPenaltyActive ? '#ff4d6a' : (fullness > 85 ? '#ff7a4d' : (fullness > 60 ? '#ffb84d' : 'transparent'));

      return h('div', {
        className: overflowPenaltyActive ? 'wu-art wu-art-shake' : 'wu-art',
        role: 'img',
        'aria-label': label,
        style: {
          maxWidth: `${size || 420}px`,
          '--wu-heat': String((heat / 100).toFixed(3)),
          '--wu-fill': String((fill / 100).toFixed(3)),
          '--wu-wave-dur': waveDur,
          '--wu-breath-dur': breathDur,
          '--wu-cav-dur': cavPulse,
          '--wu-shake': `${shakeAmp}px`,
        },
      },
        h('img', { className: 'wu-art-img', src: artUrl(), alt: '', draggable: false }),
        /* v2.16 特效开关真正生效：fxPack=false 时只留原图，不加任何我做的特效层 */
        fxPack
          ? h('div', { className: 'wu-art-aura' })
          : null,
        fxPack
          ? h('div', { className: 'wu-art-aura-full' })
          : null,
        fxPack
          ? h('div', { className: 'wu-art-hunger-sparkles' })
          : null,
        fxPack
          ? h('div', { className: 'wu-art-lubrication' })
          : null,
        overflowPenaltyActive ? h('div', { className: 'wu-art-crack' }) : null,
        h('svg', { className: 'wu-art-layer', viewBox: '0 0 554 554', 'aria-hidden': true },
          h('defs', null,
            h('clipPath', { id: 'wu-cav-clip' }, h('path', { d: CAVITY_ART })),
            h('linearGradient', { id: 'wu-cav-liquid', x1: '0', y1: '0', x2: '0', y2: '1' },
              h('stop', { offset: '0', stopColor: tone.top }),
              h('stop', { offset: '1', stopColor: tone.bottom })),
            h('filter', { id: 'wu-cav-glow', x: '-40%', y: '-40%', width: '180%', height: '180%' },
              h('feGaussianBlur', { stdDeviation: '5', result: 'b' }),
              h('feMerge', null,
                h('feMergeNode', { in: 'b' }),
                h('feMergeNode', { in: 'SourceGraphic' })))),

          /* 腔体轮廓:随储量加深,带呼吸脉动 */
          h('path', {
            d: CAVITY_ART,
            className: 'wu-cav-stroke',
            style: { stroke: tone.rim, animationDuration: cavPulse },
          }),

          /* 腔内液体:液面高度 = 储量百分比,波纹 + 气泡 */
          fill > 0.5
            ? h('g', { clipPath: 'url(#wu-cav-clip)' },
              h('rect', { x: '200', y: surfaceY, width: '170', height: liquidH + 6, fill: 'url(#wu-cav-liquid)' }),
              /* v2.16 波纹与气泡属于特效，fxPack 关掉时不画 */
              fxPack
                ? h('g', { className: 'wu-wave', style: { animationDuration: waveDur } },
                    h('path', { d: wavePath(surfaceY), fill: tone.wave, opacity: '0.78' }))
                : null,
              h('ellipse', { cx: '287', cy: surfaceY, rx: '50', ry: '4.4', fill: '#eafdff', opacity: fxPack ? '0.5' : '0.22' }),
              fxPack ? bubbles(fill, liquidH) : null)
            : null,

          /* 射爆:从宫颈口外溢 */
          fill > 85
            ? h('g', { className: 'wu-overflow' },
              h('ellipse', { cx: '287', cy: '406', rx: '27', ry: '9', fill: 'rgba(255,236,250,0.5)' }),
              h('path', { d: 'M287,398 C287,412 282,424 287,438', fill: 'none', stroke: 'rgba(255,220,246,0.72)', strokeWidth: '3', strokeLinecap: 'round' }),
              h('ellipse', { cx: '287', cy: '442', rx: '15', ry: '5', fill: 'rgba(255,240,252,0.4)' }))
            : null,

          /* HUD 扫描线 */
          h('rect', { className: 'wu-scan', x: '0', y: '0', width: '554', height: '14', fill: 'rgba(120,220,255,0.14)' }),

          /* v1.10 饱食光环 */
          fullness > 50 ? h('ellipse', { cx: '287', cy: '280', rx: '95', ry: '140', fill: 'none', stroke: auraColor, strokeWidth: '2', opacity: String(0.15 + fullNorm * 0.25), strokeDasharray: '6 4' }) : null,

          /* v1.10 润滑高光 */
          lubrication > 20 ? h('ellipse', { cx: '287', cy: '310', rx: '55', ry: '80', fill: 'rgba(180,220,255,0.12)' }) : null,

          /* v1.10 饥饿星光 */
          hunger > 50 ? h('g', { className: 'wu-hunger-particles' },
              h('circle', { cx: '287', cy: '250', r: '2', fill: '#c64dff', opacity: '0.8' }),
              h('circle', { cx: '270', cy: '300', r: '1.5', fill: '#c64dff', opacity: '0.6' }),
              h('circle', { cx: '305', cy: '330', r: '1.8', fill: '#c64dff', opacity: '0.7' }),
              h('circle', { cx: '280', cy: '350', r: '2.2', fill: '#c64dff', opacity: '0.9' })) : null,

          /* v1.10 撑坏裂纹 */
          overflowPenaltyActive ? h('g', { className: 'wu-art-crack-svg', stroke: '#ff4d6a', strokeWidth: '1.5', fill: 'none', opacity: '0.8' },
              h('path', { d: 'M275,410 L260,428 L270,440' }),
              h('path', { d: 'M287,412 L287,430 L280,442' }),
              h('path', { d: 'M299,410 L314,425 L305,440' })) : null,

          /* v1.10 透支灰雾 */
          exhaustion > 40 ? h('rect', { x: '200', y: '230', width: '170', height: '200', fill: 'rgba(100,100,120,0.06)' }) : null
        ),
        h('div', { className: 'wu-art-flash', key: `flash-${climaxCount || 0}` }),
        h('div', { className: 'wu-art-contract', key: `contract-${climaxCount || 0}` }),
        h('div', { className: 'wu-art-tag' }, `${Math.round(fill)}%`));
    }

    /* ------------------------------------------------------------ 小组件 */

