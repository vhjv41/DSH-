/**
 * lib/themes.js —— v2.8 外观主题引擎
 *
 * 主人 2026-11-30 要求：
 *   1. 3 套预设 + 调色盘
 *      - 当前紫调（现有，不动）
 *      - 鸣潮黑金（深黑底 + 金色描边 + 斜切角 + 发光条）
 *      - 卡拉彼丘浅色（浅灰蓝底 + 红黑强调 + 粗描边）
 *   2. 三渲二 = 赛璐璐风格：圆角 18px → 2~4px，边框从虚变实，去模糊，
 *      出现清晰描边和阴影分层
 *   3. 调色盘 6 项：主色 / 辅色 / 强调色 / 背景深浅 / 圆角大小 / 边框硬度
 *
 * 设计：
 *   所有主题都是一组 **CSS 变量**，用 data-theme 属性挂在 .wu-root 上。
 *   调色盘在此基础上覆盖 6 个变量，存 localStorage。
 *   这样切主题 = 改一个属性，不用重渲染组件树。
 */

/* ==========================================================================
 * 一、三套预设
 * ========================================================================== */

export const THEMES = {
  /* 当前紫调 —— 柔光玻璃风（原版，一点不改） */
  violet: {
    label: '紫调柔光',
    hint: '现在的样子，玻璃质感、大圆角、柔和发光',
    vars: {
      '--wu-blue': '#5b6cff',
      '--wu-violet': '#6d4dff',
      '--wu-purple': '#a06bff',
      '--wu-pink': '#ff6fd8',
      '--wu-rose': '#ff5f9f',
      '--wu-cyan': '#3ee8ff',
      '--wu-white': '#eef3ff',
      '--wu-heading': '#eef3ff',
      '--wu-text': 'rgba(236,240,255,0.96)',
      '--wu-muted': 'rgba(178,190,235,0.72)',
      '--wu-line': 'rgba(150,170,255,0.22)',
      '--wu-glass': 'rgba(30,38,96,0.52)',
      '--wu-glass-2': 'rgba(20,22,62,0.44)',
      '--wu-nav-bg': 'linear-gradient(160deg, rgba(38,48,116,.5), rgba(22,20,58,.5))',
      /* 结构与质感 */
      '--wu-radius': '18px',
      '--wu-radius-sm': '11px',
      '--wu-border-w': '1px',
      '--wu-blur': 'blur(18px) saturate(135%)',
      '--wu-shadow': 'inset 0 1px 0 rgba(200,215,255,.14), 0 18px 42px rgba(3,5,26,.42)',
      '--wu-card-bg': 'linear-gradient(158deg, rgba(42,52,120,.55) 0%, rgba(26,24,68,.5) 52%, rgba(46,24,78,.48) 100%)',
      '--wu-accent-grad': 'linear-gradient(120deg,#6d4dff,#c95bff 60%,#ff6fd8)',
      '--wu-root-bg': 'radial-gradient(920px 480px at 16% -8%, rgba(96,116,255,0.34), transparent 62%), radial-gradient(820px 460px at 88% 4%, rgba(255,111,216,0.22), transparent 60%), radial-gradient(760px 520px at 54% 112%, rgba(62,232,255,0.16), transparent 62%), linear-gradient(180deg, #070a20 0%, #0a0d26 46%, #0b0a22 100%)',
      '--wu-nav-active': 'linear-gradient(120deg, rgba(109,77,255,.62), rgba(201,91,255,.5))',
    },
  },

  /* 鸣潮黑金 —— 深黑底 + 金色描边 + 斜切角 + 发光条（赛璐璐硬边） */
  wuthering: {
    label: '鸣潮黑金',
    hint: '深黑底、金色描边、斜切角、发光进度条，游戏感最强',
    vars: {
      '--wu-blue': '#d4af6a',
      '--wu-violet': '#b8934e',
      '--wu-purple': '#8a6d3a',
      '--wu-pink': '#ffd98a',
      '--wu-rose': '#e8b44a',
      '--wu-cyan': '#9fd8e8',
      '--wu-white': '#f4f0e6',
      '--wu-heading': '#faf6ec',
      '--wu-text': 'rgba(244,240,230,0.96)',
      '--wu-muted': 'rgba(200,190,170,0.7)',
      '--wu-line': 'rgba(212,175,106,0.45)',
      '--wu-glass': 'rgba(14,14,16,0.86)',
      '--wu-glass-2': 'rgba(10,10,12,0.8)',
      '--wu-nav-bg': 'linear-gradient(160deg, rgba(26,24,20,.9), rgba(14,14,16,.88))',
      /* 赛璐璐：小圆角、实边框、无模糊 */
      '--wu-radius': '3px',
      '--wu-radius-sm': '2px',
      '--wu-border-w': '2px',
      '--wu-blur': 'none',
      '--wu-shadow': '0 2px 0 rgba(212,175,106,.16), 0 8px 24px rgba(0,0,0,.7)',
      '--wu-card-bg': 'linear-gradient(158deg, rgba(24,24,26,.94) 0%, rgba(14,14,16,.92) 52%, rgba(20,18,14,.94) 100%)',
      '--wu-accent-grad': 'linear-gradient(100deg,#8a6d3a,#d4af6a 45%,#ffe9a8)',
      '--wu-root-bg': 'radial-gradient(900px 460px at 20% 0%, rgba(212,175,106,0.10), transparent 60%), linear-gradient(180deg, #08080a 0%, #0d0d10 50%, #0a0a0c 100%)',
      '--wu-nav-active': 'linear-gradient(100deg, rgba(212,175,106,.28), rgba(138,109,58,.18))',
    },
  },

  /* 卡拉彼丘浅色 —— 浅灰蓝底 + 红黑强调 + 粗描边
   * v2.9 修正：原来背景太亮导致文字看不清。现在背景压暗一档，
   * 文字改成深色且提高对比度，卡片本身也是浅色但不再刺眼。 */
  calabiyau: {
    label: '卡拉彼丘',
    hint: '浅灰蓝、红黑强调、粗描边，清爽厚实',
    vars: {
      '--wu-blue': '#3a4d61',
      '--wu-violet': '#2f4052',
      '--wu-purple': '#4a5a6a',
      '--wu-pink': '#e63b2a',
      '--wu-rose': '#c9301f',
      '--wu-cyan': '#3f7893',
      /* 文字：深色，保证在浅底上看清 */
      '--wu-white': '#101820',
      '--wu-heading': '#0b1218',
      '--wu-text': 'rgba(16,24,32,0.95)',
      '--wu-muted': 'rgba(62,78,92,0.9)',
      '--wu-line': 'rgba(40,56,72,0.6)',
      /* 背景：压暗到中灰蓝，不再亮白 */
      '--wu-glass': 'rgba(196,208,220,0.94)',
      '--wu-glass-2': 'rgba(178,192,206,0.9)',
      /* 赛璐璐：小圆角、粗边框、无模糊 */
      '--wu-radius': '4px',
      '--wu-radius-sm': '3px',
      '--wu-border-w': '2px',
      '--wu-blur': 'none',
      '--wu-shadow': '0 2px 0 rgba(30,45,60,.28), 0 6px 18px rgba(20,35,50,.26)',
      '--wu-card-bg': 'linear-gradient(160deg, rgba(228,236,244,.97) 0%, rgba(206,218,230,.96) 100%)',
      '--wu-nav-bg': 'linear-gradient(160deg, rgba(216,226,238,.96), rgba(196,208,222,.94))',
      '--wu-accent-grad': 'linear-gradient(100deg,#2f4052,#3a4d61 55%,#e63b2a)',
      '--wu-root-bg': 'radial-gradient(880px 460px at 18% 0%, rgba(255,255,255,.5), transparent 62%), linear-gradient(180deg, #b9c8d6 0%, #a8b9c9 48%, #96a9bb 100%)',
      '--wu-nav-active': 'linear-gradient(100deg, rgba(47,64,82,.95), rgba(58,77,97,.88))',
    },
  },

  /* v2.9 新增：黑白深色（DSH 深色模式那种）*/
  monoDark: {
    label: '黑白·深',
    hint: '纯黑白灰，无彩色，像终端一样干净',
    vars: {
      '--wu-blue': '#8a8a8a',
      '--wu-violet': '#6e6e6e',
      '--wu-purple': '#4a4a4a',
      '--wu-pink': '#e0e0e0',
      '--wu-rose': '#c8c8c8',
      '--wu-cyan': '#a0a0a0',
      '--wu-white': '#f0f0f0',
      '--wu-heading': '#fafafa',
      '--wu-text': 'rgba(240,240,240,0.95)',
      '--wu-muted': 'rgba(170,170,170,0.8)',
      '--wu-line': 'rgba(120,120,120,0.4)',
      '--wu-glass': 'rgba(24,24,24,0.9)',
      '--wu-glass-2': 'rgba(18,18,18,0.86)',
      '--wu-radius': '6px',
      '--wu-radius-sm': '4px',
      '--wu-border-w': '1px',
      '--wu-blur': 'none',
      '--wu-shadow': '0 2px 0 rgba(0,0,0,.5), 0 8px 22px rgba(0,0,0,.6)',
      '--wu-card-bg': 'linear-gradient(158deg, rgba(34,34,34,.96) 0%, rgba(24,24,24,.96) 100%)',
      '--wu-nav-bg': 'linear-gradient(160deg, rgba(30,30,30,.94), rgba(20,20,20,.94))',
      '--wu-accent-grad': 'linear-gradient(100deg,#4a4a4a,#7a7a7a 55%,#d8d8d8)',
      '--wu-root-bg': 'radial-gradient(900px 460px at 18% 0%, rgba(255,255,255,.04), transparent 62%), linear-gradient(180deg, #0e0e0e 0%, #131313 50%, #0a0a0a 100%)',
      '--wu-nav-active': 'linear-gradient(100deg, rgba(90,90,90,.5), rgba(120,120,120,.32))',
    },
  },

  /* v2.9 新增：黑白浅色 */
  monoLight: {
    label: '黑白·浅',
    hint: '纯白浅灰，无彩色，白天看不刺眼',
    vars: {
      '--wu-blue': '#4a4a4a',
      '--wu-violet': '#383838',
      '--wu-purple': '#5a5a5a',
      '--wu-pink': '#2a2a2a',
      '--wu-rose': '#1a1a1a',
      '--wu-cyan': '#6a6a6a',
      '--wu-white': '#141414',
      '--wu-heading': '#0a0a0a',
      '--wu-text': 'rgba(20,20,20,0.95)',
      '--wu-muted': 'rgba(80,80,80,0.88)',
      '--wu-line': 'rgba(60,60,60,0.5)',
      '--wu-glass': 'rgba(248,248,248,0.96)',
      '--wu-glass-2': 'rgba(236,236,236,0.94)',
      '--wu-radius': '6px',
      '--wu-radius-sm': '4px',
      '--wu-border-w': '1px',
      '--wu-blur': 'none',
      '--wu-shadow': '0 2px 0 rgba(0,0,0,.12), 0 6px 18px rgba(0,0,0,.14)',
      '--wu-card-bg': 'linear-gradient(158deg, rgba(255,255,255,.98) 0%, rgba(242,242,242,.97) 100%)',
      '--wu-nav-bg': 'linear-gradient(160deg, rgba(250,250,250,.97), rgba(238,238,238,.96))',
      '--wu-accent-grad': 'linear-gradient(100deg,#333,#5a5a5a 55%,#c0c0c0)',
      '--wu-root-bg': 'radial-gradient(880px 460px at 18% 0%, rgba(0,0,0,.03), transparent 62%), linear-gradient(180deg, #f2f2f2 0%, #e8e8e8 48%, #dcdcdc 100%)',
      '--wu-nav-active': 'linear-gradient(100deg, rgba(48,48,48,.92), rgba(70,70,70,.8))',
    },
  },
};

/* ==========================================================================
 * 二、调色盘可调项
 * ========================================================================== */

/**
 * 6 个可调项。
 *   def  = 该主题对应的「初始值」，null 表示不覆盖主题默认
 *   （如果给 null，themeStyle 就跳过这一项，用主题自己的值）
 */
export const PALETTE_FIELDS = [
  { key: 'primary', label: '主色', type: 'color', def: null, fromTheme: '--wu-violet' },
  { key: 'secondary', label: '辅色', type: 'color', def: null, fromTheme: '--wu-purple' },
  { key: 'accent', label: '强调色', type: 'color', def: null, fromTheme: '--wu-pink' },
  { key: 'bgDepth', label: '背景深浅', type: 'range', min: 0, max: 100, step: 1, def: null },
  { key: 'radius', label: '圆角大小', type: 'range', min: 0, max: 20, step: 1, def: null, fromTheme: '--wu-radius' },
  { key: 'borderW', label: '边框硬度', type: 'range', min: 1, max: 4, step: 1, def: null, fromTheme: '--wu-border-w' },
  /* v2.9 新增：字体 */
  { key: 'fontSize', label: '基础字号', type: 'range', min: 11, max: 20, step: 1, def: null },
  { key: 'fontFamily', label: '字体', type: 'select', def: null, options: 'fontFamilies' },
];

/** 可选字体（都用系统自带，零外部依赖） */
export const FONT_FAMILIES = [
  { key: 'system', label: '系统默认', stack: 'system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif' },
  { key: 'yahei', label: '微软雅黑', stack: '"Microsoft YaHei", "PingFang SC", sans-serif' },
  { key: 'simhei', label: '黑体', stack: 'SimHei, "Microsoft YaHei", sans-serif' },
  { key: 'dengxian', label: '等线', stack: 'DengXian, "Microsoft YaHei", sans-serif' },
  { key: 'serif', label: '衬线（宋体）', stack: 'SimSun, "Songti SC", serif' },
  { key: 'kai', label: '楷体', stack: 'KaiTi, "Kaiti SC", serif' },
  { key: 'mono', label: '等宽（代码风）', stack: 'Consolas, "Cascadia Mono", monospace' },
];

/** 默认调色盘 = 全部 null（= 完全跟随主题） */
export function defaultPalette() {
  const o = {};
  for (const f of PALETTE_FIELDS) o[f.key] = f.def;
  return o;
}

/**
 * 读某主题下某个调色盘项的实际显示值（给设置页 UI 用）。
 * @param {string} themeKey
 * @param {object} palette
 * @param {string} fieldKey
 */
export function paletteValue(themeKey, palette, fieldKey) {
  const theme = THEMES[themeKey] || THEMES.violet;
  const f = PALETTE_FIELDS.find((x) => x.key === fieldKey);
  if (!f) return null;
  const user = palette ? palette[fieldKey] : null;
  if (user !== null && user !== undefined) return user;

  // 没设置 → 从主题变量推
  if (f.fromTheme) {
    const raw = theme.vars[f.fromTheme];
    if (raw == null) return null;
    if (f.type === 'range') {
      const n = parseInt(String(raw), 10);
      return Number.isFinite(n) ? n : 0;
    }
    // 颜色：rgba 也返回，input[type=color] 需要 #rrggbb
    return toHex(raw);
  }
  // bgDepth 没 fromTheme → 从 root bg 里估
  if (fieldKey === 'bgDepth') return 50;
  return null;
}

/** rgba/rgb/hex → #rrggbb（给 color input 用） */
function toHex(color) {
  const s = String(color).trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return s;
  if (/^#[0-9a-f]{3}$/i.test(s)) {
    return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  }
  const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(s);
  if (!m) return '#888888';
  const h = (n) => Math.max(0, Math.min(255, Math.round(Number(n)))).toString(16).padStart(2, '0');
  return `#${h(m[1])}${h(m[2])}${h(m[3])}`;
}

/* ==========================================================================
 * 三、把主题 + 调色盘翻译成一组内联 CSS 变量
 * ========================================================================== */

/**
 * 生成挂在 .wu-root 上的 style 对象。
 *
 * @param {string} themeKey 主题名
 * @param {object} palette  调色盘覆盖值
 * @returns {object} React style 对象（CSS 变量）
 */
export function themeStyle(themeKey, palette) {
  const theme = THEMES[themeKey] || THEMES.violet;
  const p = palette || {};
  const style = { ...theme.vars };

  /* 三个颜色：只有用户真的改过才覆盖 */
  if (p.primary) {
    style['--wu-violet'] = p.primary;
    style['--wu-blue'] = p.primary;
  }
  if (p.secondary) {
    style['--wu-purple'] = p.secondary;
  }
  if (p.accent) {
    style['--wu-pink'] = p.accent;
  }

  /* 背景深浅：只有用户改过才重算 */
  if (p.bgDepth !== null && p.bgDepth !== undefined) {
    const depth = clamp(p.bgDepth, 0, 100);
    const lum = Math.round(4 + depth * 0.55);
    style['--wu-root-bg'] = `radial-gradient(900px 460px at 18% 0%, rgba(255,255,255,${(depth / 100 * 0.16).toFixed(3)}), transparent 62%), linear-gradient(180deg, hsl(230 40% ${lum}%) 0%, hsl(232 42% ${Math.max(2, lum - 4)}%) 50%, hsl(235 40% ${Math.max(2, lum - 6)}%) 100%)`;
  }

  /* 圆角：只有用户改过才覆盖 */
  if (p.radius !== null && p.radius !== undefined) {
    const r = clamp(p.radius, 0, 20);
    style['--wu-radius'] = `${r}px`;
    style['--wu-radius-sm'] = `${Math.max(0, Math.round(r * 0.62))}px`;
  }

  /* 边框硬度 */
  if (p.borderW !== null && p.borderW !== undefined) {
    const bw = clamp(p.borderW, 1, 4);
    style['--wu-border-w'] = `${bw}px`;
    const alpha = 0.22 + (bw - 1) * 0.22;
    const baseLine = theme.vars['--wu-line'] || 'rgba(150,170,255,0.22)';
    style['--wu-line'] = bumpAlpha(baseLine, alpha);
  }

  /* v2.9 字号 */
  if (p.fontSize !== null && p.fontSize !== undefined) {
    const fs2 = clamp(p.fontSize, 11, 20);
    style['--wu-font-size'] = `${fs2}px`;
  }

  /* v2.9 字体 */
  if (p.fontFamily) {
    const f = FONT_FAMILIES.find((x) => x.key === p.fontFamily);
    if (f) style['--wu-font'] = f.stack;
  }

  return style;
}

/** 主题 + 调色盘 → 完整的 CSS 变量对象（包含 derived 的 rgb 分量） */
export function themeStyleFull(themeKey, palette) {
  const style = themeStyle(themeKey, palette);
  /* 把关键颜色展开成 rgb 分量变量，供带透明度的 rgba() 使用 */
  const RGB_SOURCES = {
    '--wu-violet-rgb': style['--wu-violet'],
    '--wu-purple-rgb': style['--wu-purple'],
    '--wu-pink-rgb': style['--wu-pink'],
    '--wu-blue-rgb': style['--wu-blue'],
    '--wu-rose-rgb': style['--wu-rose'],
    '--wu-cyan-rgb': style['--wu-cyan'],
  };
  for (const [k, v] of Object.entries(RGB_SOURCES)) {
    const parts = hexToRgbParts(v);
    if (parts) style[k] = parts;
  }
  return style;
}

/** #rrggbb / rgb() / rgba() → "r,g,b" */
export function hexToRgbParts(color) {
  const s = String(color || '').trim();
  let m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(s);
  if (m) {
    return `${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)}`;
  }
  m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(s);
  if (m) {
    return `${Math.round(Number(m[1]))},${Math.round(Number(m[2]))},${Math.round(Number(m[3]))}`;
  }
  return null;
}

function clamp(v, lo, hi) {
  const n = Number(v);
  if (!Number.isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}

/** 把 rgba(...) 的 alpha 换成指定值；不是 rgba 就原样返回。 */
function bumpAlpha(color, alpha) {
  const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/.exec(String(color).trim());
  if (!m) return color;
  return `rgba(${m[1]},${m[2]},${m[3]},${alpha.toFixed(2)})`;
}

/* ==========================================================================
 * 四、预设列表（给设置页用）
 * ========================================================================== */

export const THEME_LIST = Object.keys(THEMES).map((key) => ({
  key,
  label: THEMES[key].label,
  hint: THEMES[key].hint,
}));
