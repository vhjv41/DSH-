/* ==========================================================================
 * styles.js —— CSS 常量
 * ========================================================================== */

    const CSS = `
.wu-root{
  --wu-blue:var(--wu-blue,#5b6cff); --wu-blue-deep:#0a0f2b;
  --wu-purple:var(--wu-purple,#a06bff); --wu-violet:var(--wu-violet,#6d4dff);
  --wu-pink:var(--wu-pink,#ff6fd8); --wu-pink-soft:#ff9ae5; --wu-rose:var(--wu-rose,#ff5f9f);
  --wu-cyan:var(--wu-cyan,#3ee8ff); --wu-white:var(--wu-white,#eef3ff);
  --wu-glass:rgba(30,38,96,0.52);
  --wu-glass-2:rgba(20,22,62,0.44);
  --wu-line:rgba(var(--wu-blue-rgb),0.22);
  --wu-text:rgba(236,240,255,0.96);
  --wu-muted:rgba(178,190,235,0.72);
  position:relative; isolation:isolate; display:flex; flex-direction:column;
  height:100vh; max-height:100%; min-height:420px; overflow:hidden; box-sizing:border-box;
  padding: calc(18px + var(--dsh-frame-top-clearance, 0px)) 18px 18px max(18px, var(--dsh-frame-leading-clearance, 0px));
  color:var(--wu-text);
  font:var(--wu-font-size,14px)/1.6 var(--wu-font,var(--dsh-font-family-content, system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", sans-serif));
  background:var(--wu-root-bg, radial-gradient(920px 480px at 16% -8%, rgba(var(--wu-blue-rgb),0.34), transparent 62%), linear-gradient(180deg, #070a20 0%, #0a0d26 46%, #0b0a22 100%));
}
.wu-root:after{
  content:''; position:absolute; inset:0; z-index:-1; pointer-events:none; opacity:.5;
  background-image:radial-gradient(rgba(190,210,255,.28) 1px, transparent 1px);
  background-size:44px 44px; mask-image:linear-gradient(180deg, rgba(0,0,0,.9), transparent 78%);
  -webkit-mask-image:linear-gradient(180deg, rgba(0,0,0,.9), transparent 78%);
}
.wu-root *{box-sizing:border-box}
.wu-root h1,.wu-root h2,.wu-root p{margin:0}
.wu-root button{font:inherit;color:inherit;cursor:pointer}

.wu-top{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;padding:2px 4px 14px;flex-shrink:0}
.wu-title h1{font-size:22px;line-height:1.3;font-weight:650;letter-spacing:.01em;
  background:linear-gradient(96deg,#9fe9ff,#c9a6ff 46%,#ffabdf);-webkit-background-clip:text;background-clip:text;color:transparent}
.wu-title p{margin-top:6px;font-size:12.5px;color:var(--wu-muted)}
.wu-chips{display:flex;gap:8px;flex-wrap:wrap}
.wu-chip{padding:5px 11px;border-radius:999px;font-size:12px;border:var(--wu-border-w,1px) solid var(--wu-line);
  background:linear-gradient(140deg, rgba(var(--wu-blue-rgb),.22), rgba(var(--wu-pink-rgb),.14));backdrop-filter:var(--wu-blur,blur(18px))}
.wu-chip-bad{border-color:rgba(255,120,120,.5);color:#ffb4b4}
.wu-chip-ver{border-color:rgba(120,255,180,.5);color:#9fe8c3;background:rgba(40,140,90,.25);font-size:10px}

/* v3.1 模型连通预检横幅 —— 常驻顶部。
 * 正常态只有一行细绿条，不抢视线；连不上才变醒目红条。
 * 用 !important 防止主题皮肤把颜色覆盖掉（横幅是状态提示，必须始终可读）。 */
.wu-health{display:flex;align-items:center;gap:9px;flex-shrink:0;margin:0 4px 12px;padding:7px 12px;
  border-radius:10px;font-size:12px;line-height:1.4;backdrop-filter:var(--wu-blur,blur(18px))}
.wu-health-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0}
.wu-health-text{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.wu-health-detail{opacity:.82;font-size:11px}
.wu-health-sub{opacity:.75;font-size:11px}
.wu-health-btn{margin-left:auto;flex-shrink:0;padding:3px 10px;border-radius:7px;font-size:11px;
  border:1px solid currentColor;background:transparent;opacity:.75}
.wu-health-btn:hover{opacity:1}
.wu-health-ok{border:1px solid rgba(120,255,180,.28);color:#a8e9c8;background:rgba(40,140,90,.13)}
.wu-health-ok .wu-health-dot{background:#5ce89a;box-shadow:0 0 8px rgba(92,232,154,.7)}
.wu-health-down{border:1px solid rgba(255,120,120,.55);color:#ffc4c4;background:rgba(150,40,40,.28)}
.wu-health-down .wu-health-dot{background:#ff6b6b;box-shadow:0 0 9px rgba(255,107,107,.8);animation:wu-health-pulse 1.6s infinite}
@keyframes wu-health-pulse{0%,100%{opacity:1}50%{opacity:.35}}

/* v2.6.1 从 grid 改成 flex —— 修「主区域塌成窄条」。
 *
 * 原来：grid-template-columns: 190px minmax(0,1fr) 320px
 * 问题：这三个列宽加起来最小需要 510px。如果容器宽度不足（DSH 外层 flex
 * 链条在某处没收窄，或者窗口/缩放变化），minmax(0,1fr) 会直接塌成 0，
 * 主区域被挤成一条 80px 的竖条，卡片文字全部竖排。
 *
 * 改成 flex：nav 和 side 固定宽度（可收缩），main 用 flex:1 1 auto + min-width:0
 * 吃掉所有剩余空间。即使容器很窄，main 也永远拿到最多的那份，
 * 绝不会塌成 0。
 */
.wu-grid{display:flex;flex-direction:row;gap:0;flex:1;min-height:0;width:100%;align-items:stretch}
/* v2.7 列宽由 JS 内联 flex-basis 控制，这里只兜底 */
.wu-grid > .wu-nav{flex:0 0 auto;width:190px;min-width:0}
.wu-grid > .wu-main{flex:1 1 auto;min-width:0;width:auto}
.wu-grid > .wu-side{flex:0 0 auto;width:320px;min-width:0}
/* v2.7 可拖拽分隔条 —— 4px 宽，hover/拖动时发光 */
.wu-splitter{
  flex:0 0 4px;align-self:stretch;cursor:col-resize;
  position:relative;z-index:5;border-radius:2px;
  background:transparent;transition:background .16s,box-shadow .16s;
  margin:0 5px}
.wu-splitter::after{
  content:'';position:absolute;left:50%;top:0;bottom:0;width:2px;
  margin-left:-1px;border-radius:2px;
  background:rgba(var(--wu-blue-rgb),.14);transition:background .16s,box-shadow .16s}
.wu-splitter:hover::after,
.wu-splitter.is-active::after{
  background:linear-gradient(180deg,rgba(124,232,255,.9),rgba(255,127,217,.9));
  box-shadow:0 0 10px rgba(140,180,255,.7)}
.wu-splitter:hover{background:rgba(120,150,255,.07)}
.wu-splitter.is-active{background:rgba(120,150,255,.12)}
/* 拖动时不选中文字、不变光标 */
.wu-grid.is-col-dragging,
.wu-grid.is-col-dragging *{user-select:none!important;cursor:col-resize!important}
/* 窄屏时 nav/side 自动缩小，main 优先保宽度 */
@media (max-width:1240px){
  .wu-grid > .wu-nav{flex:0 1 170px}
  .wu-grid > .wu-side{flex:0 1 280px}
}

/* 左侧导航 */
.wu-nav{display:flex;flex-direction:column;gap:6px;padding:12px 10px;border-radius:var(--wu-radius,18px);align-self:stretch;
  overflow-y:auto;min-height:0;
  border:var(--wu-border-w,1px) solid var(--wu-line);
  background:var(--wu-nav-bg, linear-gradient(160deg, rgba(38,48,116,.5), rgba(22,20,58,.5)));
  backdrop-filter:var(--wu-blur,blur(18px) saturate(135%));-webkit-backdrop-filter:var(--wu-blur,blur(18px) saturate(135%));
  box-shadow:inset 0 1px 0 rgba(var(--wu-blue-rgb),.13), 0 16px 40px rgba(3,5,26,.42)}
/* ============================================================
   v2.53 导航分组
   ------------------------------------------------------------
   20 个 tab 平铺太长，分成四组（当下 / 做 / 学 / 管）。
   组标题可点折叠，状态存 localStorage。
   ============================================================ */
.wu-nav-group{display:flex;flex-direction:column;gap:2px;margin-bottom:2px}
.wu-nav-group+.wu-nav-group{margin-top:5px}
.wu-nav-group-head{
  display:flex;align-items:center;gap:6px;width:100%;
  padding:5px 10px 4px;border:none;background:transparent;
  font-family:inherit;font-size:10.5px;font-weight:700;letter-spacing:.8px;
  color:rgba(178,190,235,.55);cursor:pointer;border-radius:7px;
  transition:color .14s,background .14s;text-align:left}
.wu-nav-group-head:hover{color:rgba(220,230,255,.9);background:rgba(255,255,255,.04)}
.wu-nav-group-icon{font-size:8px;opacity:.7;flex-shrink:0;width:10px;text-align:center}
.wu-nav-group-label{flex:1;min-width:0}
.wu-nav-group-arrow{font-size:9px;opacity:.6;flex-shrink:0;transition:transform .16s}
/* 当前所在分组：标题亮起来 */
.wu-nav-group.has-active>.wu-nav-group-head{color:rgba(240,215,245,.92)}
.wu-nav-group-body{display:flex;flex-direction:column;gap:2px;overflow:hidden}
.wu-nav-group.is-collapsed>.wu-nav-group-body{display:none}

.wu-nav-item{position:relative;display:flex;align-items:center;gap:10px;padding:9px 12px;border:1px solid transparent;border-radius:var(--wu-radius-sm,12px);
  background:transparent;text-align:left;font-size:13px;color:var(--wu-muted);transition:background .18s,color .18s,border-color .18s,transform .18s}
.wu-nav-item:hover{background:rgba(var(--wu-blue-rgb),.16);color:var(--wu-text);transform:translateX(2px)}
.wu-nav-item.is-active{color:var(--wu-white,#fff);border-color:rgba(var(--wu-pink-rgb),.5);
  background:linear-gradient(120deg, rgba(var(--wu-violet-rgb),.62), rgba(var(--wu-pink-rgb),.42));box-shadow:0 8px 24px rgba(var(--wu-violet-rgb),.34)}
.wu-nav-item.is-active::before{content:'';position:absolute;left:-1px;top:22%;bottom:22%;width:3px;border-radius:999px;
  background:linear-gradient(180deg,#7ce8ff,#ff7fd9);box-shadow:0 0 10px rgba(var(--wu-pink-rgb),.9)}
.wu-nav-icon{width:17px;height:17px;flex-shrink:0;display:block;color:currentColor;opacity:.72;transition:opacity .18s}
.wu-nav-item:hover .wu-nav-icon{opacity:.95}
.wu-nav-item.is-active .wu-nav-icon{opacity:1;filter:drop-shadow(0 0 6px rgba(var(--wu-pink-rgb),.75))}
.wu-nav-label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wu-nav-foot{display:flex;flex-direction:column;gap:9px;margin-top:auto;padding:10px 8px 11px;border-top:1px solid var(--wu-line);font-size:11px;color:var(--wu-muted);min-height:0}
.wu-nav-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 8px}
.wu-nav-stat{display:flex;flex-direction:column;gap:1px;min-width:0}
.wu-nav-stat span{font-size:10px;color:var(--wu-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wu-nav-stat strong{font-size:11px;font-weight:600;color:var(--wu-text,#f0f3ff);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wu-nav-quick{display:flex;flex-direction:column;gap:5px}
.wu-quick-btn{padding:6px 8px;border-radius:9px;font-size:11.5px;border:1px solid rgba(var(--wu-blue-rgb),.3);
  background:linear-gradient(150deg,rgba(60,74,168,.55),rgba(40,32,96,.5));color:#eef2ff;transition:filter .15s,transform .15s}
.wu-quick-btn:hover{filter:brightness(1.2)}
.wu-quick-btn:disabled{opacity:.55;cursor:progress}
.wu-quick-speak{background:linear-gradient(120deg,var(--wu-violet,#6d4dff),var(--wu-purple,#c95bff) 60%,var(--wu-pink,#ff6fd8));border-color:rgba(255,160,230,.45)}
.wu-nav-tip{font-size:10.5px;color:var(--wu-muted);padding:4px 6px;border-radius:8px;background:rgba(12,16,46,.6);border:var(--wu-border-w,1px) solid var(--wu-line);text-align:center}

/* 侧边栏停靠面板:可拖动排序 + 可缩放 */
.wu-dock{position:relative;display:flex;flex-direction:column;min-height:0;overflow:hidden;border-radius:var(--wu-radius-sm,12px);
  border:1px solid rgba(var(--wu-pink-rgb),.3);background:linear-gradient(160deg, rgba(38,48,116,.5), rgba(22,20,58,.5));
  backdrop-filter:var(--wu-blur,blur(18px) saturate(135%));-webkit-backdrop-filter:var(--wu-blur,blur(18px) saturate(135%));
  box-shadow:inset 0 1px 0 rgba(var(--wu-blue-rgb),.13),0 8px 22px rgba(3,5,26,.4);transition:border-color .15s}
.wu-dock.is-dragging{border-color:rgba(var(--wu-pink-rgb),.55);box-shadow:0 10px 26px rgba(var(--wu-violet-rgb),.3)}
.wu-dock.is-resizing{border-color:rgba(120,220,255,.55)}
.wu-dock-head{position:relative;display:flex;align-items:center;gap:8px;padding:9px 11px;cursor:grab;
  border-bottom:1px solid rgba(var(--wu-pink-rgb),.22);flex-shrink:0;user-select:none;
  background:linear-gradient(120deg, rgba(var(--wu-violet-rgb),.62), rgba(var(--wu-pink-rgb),.42));color:var(--wu-white,#fff)}
.wu-dock-head::before{content:'';position:absolute;left:0;top:20%;bottom:20%;width:3px;border-radius:999px;
  background:linear-gradient(180deg,#7ce8ff,#ff7fd9);box-shadow:0 0 10px rgba(var(--wu-pink-rgb),.9)}
.wu-dock-head:active{cursor:grabbing}
.wu-dock-grip{font-size:9px;color:rgba(255,255,255,.55);letter-spacing:-1px;flex-shrink:0}
.wu-dock-head .wu-nav-icon{color:var(--wu-white,#fff);opacity:1;flex-shrink:0;filter:drop-shadow(0 0 6px rgba(255,255,255,.6))}
.wu-dock-head strong{font-size:12px;font-weight:650;color:var(--wu-white,#fff);flex:1;min-width:0;text-shadow:0 1px 4px rgba(0,0,0,.3);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wu-dock-badge{font-size:10px;padding:1px 7px;border-radius:999px;color:var(--wu-white,#fff);
  border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.18);flex-shrink:0}
.wu-dock-resize{display:inline-flex;align-items:center;justify-content:center;width:16px;height:14px;
  font-size:11px;color:rgba(160,175,225,.3);cursor:ns-resize;border-radius:4px;flex-shrink:0;
  opacity:0;transition:opacity .15s,color .15s}
.wu-dock:hover .wu-dock-resize{opacity:1;color:rgba(var(--wu-blue-rgb),.75)}
.wu-dock-resize:hover{color:#8fe7ff;background:rgba(62,232,255,.12)}
.wu-dock-body{flex:1;min-height:0;overflow-y:auto;padding:8px 9px}
.wu-dock-body::-webkit-scrollbar{width:5px}
.wu-dock-body::-webkit-scrollbar-thumb{background:rgba(var(--wu-blue-rgb),.25);border-radius:999px}

/* 侧边栏语音播放器 */.wu-player{display:flex;flex-direction:column;gap:7px;padding:9px 10px;border-radius:var(--wu-radius-sm,12px);
  border:1px solid rgba(var(--wu-blue-rgb),.2);background:rgba(14,18,52,.5)}
.wu-player-main{display:flex;align-items:center;gap:7px;min-width:0}
.wu-player-text{font-size:11px;color:var(--wu-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}
.wu-player-voice{flex-shrink:0;max-width:104px;padding:4px 6px;border-radius:8px;font-size:10.5px;
  border:1px solid rgba(var(--wu-blue-rgb),.28);background:rgba(12,16,46,.6);color:var(--wu-text);
  font:inherit;font-size:10.5px;outline:none}
.wu-player-emotions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.wu-emo-btn{padding:4px 2px;border-radius:8px;font-size:10.5px;border:1px solid rgba(var(--wu-blue-rgb),.2);
  background:rgba(12,16,46,.5);color:var(--wu-muted);transition:background .15s,color .15s}
.wu-emo-btn:hover{background:rgba(60,74,168,.4);color:#eef2ff}
.wu-emo-btn.is-active{background:linear-gradient(120deg,rgba(var(--wu-violet-rgb),.5),rgba(var(--wu-pink-rgb),.4));color:var(--wu-white,#fff);border-color:rgba(var(--wu-pink-rgb),.4)}

/* 卡片 */
.wu-card{position:relative;border-radius:var(--wu-radius,18px);border:var(--wu-border-w,1px) solid var(--wu-line);
  background:var(--wu-card-bg,linear-gradient(158deg, rgba(42,52,120,.55) 0%, rgba(26,24,68,.5) 52%, rgba(46,24,78,.48) 100%));
  backdrop-filter:var(--wu-blur,blur(18px) saturate(135%));-webkit-backdrop-filter:var(--wu-blur,blur(18px) saturate(135%));
  box-shadow:var(--wu-shadow,inset 0 1px 0 rgba(var(--wu-blue-rgb),.14), 0 18px 42px rgba(3,5,26,.42));
  overflow:hidden;padding:14px 16px 16px}
.wu-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px}
.wu-card-head h2{font-size:14px;font-weight:600;letter-spacing:.02em;color:var(--wu-heading,var(--wu-white,#e8ecff))}
.wu-badge{font-size:11px;padding:3px 9px;border-radius:999px;color:#d9c4ff;
  border:1px solid rgba(170,140,255,.34);background:rgba(120,90,255,.18)}

/* 角色形象 */
.wu-avatar-wrap{position:relative}
.wu-avatar-card{background:linear-gradient(158deg, rgba(58,40,120,.6) 0%, rgba(40,24,80,.52) 52%, rgba(70,28,96,.5) 100%)}
.wu-avatar-err{padding:14px 4px;color:#ffb3e8}
.wu-avatar-body{display:flex;flex-direction:column;gap:10px;align-items:center}
.wu-avatar-stage{position:relative;width:100%;max-width:340px;height:440px;border-radius:var(--wu-radius,16px);overflow:hidden;isolation:isolate;cursor:zoom-in;
  border:1px solid rgba(200,150,255,.32);
  box-shadow:inset 0 1px 0 rgba(220,200,255,.18), 0 16px 40px rgba(3,5,26,.5)}
.wu-avatar-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center top;display:block;z-index:1;
  filter:saturate(1.06) contrast(1.03) brightness(1.02);transition:transform .4s ease}
.wu-avatar-stage:hover .wu-avatar-img{transform:scale(1.04)}
.wu-avatar-placeholder{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:76px;
  background:radial-gradient(70% 70% at 50% 30%, rgba(90,50,140,.6), rgba(20,14,48,.9));z-index:1}
.wu-avatar-glow{position:absolute;inset:0;z-index:2;pointer-events:none;
  background:linear-gradient(180deg, rgba(120,80,220,.04) 0%, transparent 58%, rgba(20,8,40,.62) 100%),
             radial-gradient(60% 50% at 50% 28%, rgba(255,120,210,.12), transparent 70%)}
.wu-avatar-nav{position:absolute;top:50%;transform:translateY(-50%);z-index:3;width:36px;height:44px;
  border:1px solid rgba(var(--wu-purple-rgb),.4);border-radius:var(--wu-radius-sm,12px);color:var(--wu-white,#fff);font-size:24px;line-height:1;cursor:pointer;
  background:rgba(30,20,70,.55);backdrop-filter:var(--wu-blur,blur(18px));transition:background .15s,transform .15s}
.wu-avatar-nav:hover{background:linear-gradient(120deg,rgba(var(--wu-violet-rgb),.7),rgba(var(--wu-pink-rgb),.55))}
.wu-avatar-prev{left:10px}
.wu-avatar-next{right:10px}
.wu-avatar-meta{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;justify-content:center}
.wu-avatar-meta strong{font-size:14px;color:#ffe0f6;text-shadow:0 0 10px rgba(255,120,210,.4)}
.wu-avatar-mood{font-size:11.5px;color:var(--wu-muted)}
.wu-avatar-follow{display:flex;justify-content:center;margin-top:2px}
.wu-avatar-overlay{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;
  padding:24px;background:rgba(6,4,20,.86);backdrop-filter:var(--wu-blur,blur(18px));cursor:zoom-out;
  animation:wu-avatar-fade .18s ease-out}
.wu-avatar-overlay-inner{position:relative;display:flex;flex-direction:column;align-items:center;gap:12px;cursor:default;
  max-width:92vw;max-height:92vh}
.wu-avatar-overlay-img{max-width:92vw;max-height:82vh;border-radius:var(--wu-radius,16px);object-fit:contain;
  border:1px solid rgba(var(--wu-purple-rgb),.4);box-shadow:0 24px 80px rgba(255,120,210,.25)}
.wu-avatar-overlay-close{align-self:center;padding:6px 18px;border-radius:999px;cursor:pointer;
  border:1px solid rgba(var(--wu-pink-rgb),.5);background:rgba(60,30,100,.7);color:var(--wu-white,#fff);font:inherit;font-size:13px}
.wu-avatar-overlay-close:hover{background:linear-gradient(120deg,rgba(var(--wu-violet-rgb),.7),rgba(var(--wu-pink-rgb),.55))}
@keyframes wu-avatar-fade{from{opacity:0}to{opacity:1}}
/* 通用心情头像:圆形竖图裁脸 */
.wu-mood-avatar{border-radius:50%;object-fit:cover;object-position:center top;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;
  border:1px solid rgba(255,180,230,.5);background:linear-gradient(140deg,rgba(var(--wu-pink-rgb),.28),rgba(120,100,255,.28));
  box-shadow:0 0 14px rgba(var(--wu-pink-rgb),.4), inset 0 1px 0 rgba(255,255,255,.25);
  filter:drop-shadow(0 0 6px rgba(255,130,210,.35))}

/* 总览 */
.wu-overview{display:flex;flex-direction:column;gap:14px;flex-shrink:0}
.wu-model-card{padding-bottom:10px}
.wu-model-wrap{position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;min-height:0}
.wu-model-legend{display:flex;gap:12px;flex-wrap:wrap;justify-content:center;font-size:11px;color:var(--wu-muted)}
.wu-model-legend span{display:flex;align-items:center;gap:6px}
.wu-art-size{display:flex;align-items:center;gap:9px;width:100%;max-width:420px;font-size:11px;color:var(--wu-muted)}
.wu-art-size span{flex-shrink:0}
.wu-art-size input[type=range]{flex:1;min-width:0;accent-color:var(--wu-pink,#ff6fd8);cursor:pointer}
.wu-art-size em{font-style:normal;flex-shrink:0;min-width:42px;text-align:right;color:#ffb3e8;font-variant-numeric:tabular-nums}

/* 动态横截面图 */
.wu-art{position:relative;width:100%;max-width:420px;aspect-ratio:1/1;border-radius:var(--wu-radius,20px);overflow:hidden;isolation:isolate;
  border:1px solid rgba(150,180,255,.28);
  background:radial-gradient(70% 60% at 50% 40%, rgba(58,30,90,.9), rgba(8,10,32,.95));
  box-shadow:inset 0 1px 0 rgba(200,220,255,.16), 0 22px 56px rgba(3,6,30,.5)}
.wu-art-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;
  filter:saturate(1.08) contrast(1.04) brightness(1.02);
  animation:wu-breath var(--wu-breath-dur,4s) ease-in-out infinite;will-change:transform}
.wu-art-aura{position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen;
  background:
    radial-gradient(58% 50% at 52% 42%, rgb(255 96 172 / calc(0.08 + var(--wu-heat,0) * 0.30)), transparent 66%),
    radial-gradient(76% 66% at 50% 98%, rgb(62 232 255 / calc(0.05 + var(--wu-fill,0) * 0.18)), transparent 72%)}
.wu-art-layer{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.wu-art-flash{position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen;opacity:0;
  background:radial-gradient(50% 46% at 50% 44%, rgba(255,255,255,.88), rgba(255,120,210,.4) 44%, transparent 74%);
  animation:wu-flash 1000ms ease-out both}
.wu-art-contract{position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen;opacity:0;
  background:radial-gradient(50% 46% at 50% 44%, rgba(255,180,230,.55), rgba(255,120,210,.25) 50%, transparent 75%);
  animation:wu-contract 900ms ease-out both}
.wu-art-tag{position:absolute;right:10px;bottom:10px;font-size:11px;padding:2px 9px;border-radius:999px;color:#e8f4ff;
  background:rgba(8,12,38,.55);border:1px solid rgba(150,180,255,.3);backdrop-filter:var(--wu-blur,blur(18px))}
.wu-cav-stroke{fill:none;stroke-width:1.4;filter:url(#wu-cav-glow);animation:wu-cav-pulse 2.6s ease-in-out infinite}
.wu-wave{animation-name:wu-wave-shift;animation-timing-function:linear;animation-iteration-count:infinite}
.wu-bubble{fill:rgba(255,255,255,.6);opacity:0;animation-name:wu-bubble-rise;animation-timing-function:ease-in;animation-iteration-count:infinite}
.wu-overflow{animation:wu-overflow-pulse 1.7s ease-in-out infinite}
.wu-scan{animation:wu-scan 5.5s linear infinite}

@keyframes wu-breath{0%,100%{transform:scale(1);filter:saturate(1.06) contrast(1.03) brightness(1)}50%{transform:scale(1.02);filter:saturate(1.18) contrast(1.07) brightness(1.06)}}
@keyframes wu-flash{0%{opacity:0}9%{opacity:.95}100%{opacity:0}}
@keyframes wu-contract{0%{opacity:0;transform:scale(1)}30%{opacity:.8;transform:scale(.92)}100%{opacity:0;transform:scale(1)}}
@keyframes wu-cav-pulse{0%,100%{opacity:.5}50%{opacity:1}}
@keyframes wu-wave-shift{from{transform:translateX(0)}to{transform:translateX(-48px)}}
@keyframes wu-bubble-rise{0%{transform:translateY(0);opacity:0}14%{opacity:.72}78%{opacity:.4}100%{transform:translateY(var(--wu-rise,-60px));opacity:0}}
@keyframes wu-overflow-pulse{0%,100%{opacity:.5;transform:translateY(0)}50%{opacity:.95;transform:translateY(2px)}}
@keyframes wu-scan{0%{transform:translateY(-24px);opacity:0}12%{opacity:.65}88%{opacity:.3}100%{transform:translateY(560px);opacity:0}}
.wu-swatch{width:9px;height:9px;border-radius:3px;display:inline-block}
.wu-swatch-blue{background:var(--wu-blue,#5b6cff)}.wu-swatch-purple{background:var(--wu-purple,#a06bff)}
.wu-swatch-pink{background:var(--wu-pink,#ff6fd8)}.wu-swatch-cyan{background:var(--wu-cyan,#3ee8ff)}
.wu-model-foot{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:10px}
.wu-legend-item{display:flex;flex-direction:column;gap:3px;padding:9px 10px;border-radius:11px;font-size:11.5px;color:var(--wu-muted);
  border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(14,18,52,.45)}
.wu-legend-item span{font-size:12.5px;color:var(--wu-text);font-weight:600}

.wu-params{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.wu-param{display:flex;flex-direction:column;gap:5px;padding:11px 12px;border-radius:var(--wu-radius-sm,12px);
  border:var(--wu-border-w,1px) solid var(--wu-line);background:linear-gradient(150deg, rgba(18,24,66,.55), rgba(28,20,62,.45))}
.wu-param-label{font-size:11.5px;color:var(--wu-muted)}
.wu-param-value{font-size:19px;line-height:1.25;font-weight:650;color:#f3f6ff;letter-spacing:.01em}
.wu-param-sub{font-size:11px;color:var(--wu-muted)}
.wu-text-clean{color:#9fe8ff}.wu-text-trace{color:#a8dcff}.wu-text-half{color:#c6b2ff}
.wu-text-full{color:#ffb0e6}.wu-text-burst{color:#ff86a8}
.wu-text-hot{color:#ff9ae5}.wu-text-cool{color:#9fd6ff}
.wu-text-cyan{color:#7fe6ff}.wu-text-purple{color:#c6a6ff}.wu-text-pink{color:var(--wu-pink,#ff8fd0)}

/* ---------- v1.7 压阀通道 ---------- */
.wu-valve-card{display:flex;flex-direction:column;gap:13px}
.wu-valve-card .wu-card{background:inherit}

.wu-gauge{display:flex;flex-direction:column;gap:8px;padding:13px 14px;border-radius:var(--wu-radius-sm,14px);
  border:var(--wu-border-w,1px) solid var(--wu-line);background:linear-gradient(140deg, rgba(26,32,86,.55), rgba(18,14,54,.5));
  transition:filter .3s, opacity .3s}
.wu-gauge.is-refractory{filter:saturate(.4) brightness(.82)}
.wu-gauge.is-danger{animation:wu-shake .45s infinite;border-color:rgba(255,120,170,.55)}
@keyframes wu-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}
.wu-gauge-bar{display:flex;align-items:center;gap:12px}
.wu-gauge-side{display:flex;flex-direction:column;gap:2px;min-width:72px}
.wu-gauge-side span{font-size:11px;color:var(--wu-muted)}
.wu-gauge-side strong{font-size:20px;line-height:1.1;font-weight:700}
.wu-gauge-left strong{color:#7fe6ff}
.wu-gauge-right{text-align:right}
.wu-gauge-right strong{color:var(--wu-pink,#ff8fd0)}
.wu-gauge-track{position:relative;flex:1;height:10px;border-radius:999px;
  background:linear-gradient(90deg, rgba(90,180,255,.32), rgba(120,100,255,.35) 46%, rgba(255,90,180,.42));
  border:1px solid rgba(var(--wu-blue-rgb),.22);overflow:visible}
.wu-gauge-fill{position:absolute;left:0;top:0;bottom:0;border-radius:999px;
  background:linear-gradient(90deg, rgba(62,232,255,.5), rgba(var(--wu-pink-rgb),.62));transition:width .45s ease}
.wu-gauge-node{position:absolute;top:50%;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;
  transform:translateY(-50%);background:radial-gradient(circle at 34% 30%, var(--wu-white,#fff), var(--wu-pink,#ff8fd0) 62%, var(--wu-purple,#a06bff));
  box-shadow:0 0 14px rgba(var(--wu-pink-rgb),.85);transition:left .45s ease}
.wu-gauge-mark{position:absolute;top:-2px;bottom:-2px;width:2px;background:rgba(255,120,170,.55);border-radius:2px}
.wu-gauge-mark span{position:absolute;top:-15px;left:-8px;font-size:9.5px;color:#ff9ec4}
.wu-gauge-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:11.5px;color:var(--wu-muted)}
.wu-gauge-ref{color:#ffd08a}
.wu-gauge-rhythm{opacity:.85}

.wu-valve-layers{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
.wu-valve-layers .wu-param-value{font-size:17px}
.wu-valve-actions{display:flex;gap:9px;flex-wrap:wrap}
.wu-valve-btn{flex:1;min-width:130px;padding:11px 14px;border-radius:var(--wu-radius-sm,12px);font-size:13px;font-weight:600;
  border:1px solid rgba(var(--wu-blue-rgb),.3);color:#eef2ff;transition:filter .15s,transform .12s,box-shadow .2s}
.wu-valve-btn:hover:not(:disabled){filter:brightness(1.22);transform:translateY(-1px)}
.wu-valve-btn:disabled{opacity:.5;cursor:not-allowed}
.wu-valve-release{background:linear-gradient(120deg,#2e8f9e,#3a6fb0 62%,var(--wu-violet,#5b4fc0));
  position:relative;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none}
/* v2.2 过程模式 */
.wu-proc{display:flex;flex-direction:column;gap:14px;padding:6px 2px 12px}
.wu-proc-head{display:flex;align-items:center;justify-content:space-between}
.wu-proc-head b{font-size:14px;color:var(--wu-text);letter-spacing:.5px}
.wu-proc-head em{font-size:13px;font-style:normal;color:var(--wu-pink);
  font-variant-numeric:tabular-nums;font-weight:700}
.wu-proc-bar{height:7px;border-radius:99px;overflow:hidden;background:rgba(10,14,40,.6);
  border:1px solid rgba(var(--wu-blue-rgb),.2)}
.wu-proc-bar-fill{height:100%;border-radius:99px;transition:width .5s cubic-bezier(.3,1,.4,1);
  background:linear-gradient(90deg,var(--wu-cyan),var(--wu-purple),var(--wu-pink));
  box-shadow:0 0 12px rgba(var(--wu-pink-rgb),.5)}
.wu-proc-meta{display:flex;justify-content:space-between;font-size:11.5px;color:var(--wu-muted)}
.wu-proc-lines{display:flex;flex-direction:column;gap:8px;min-height:150px;
  padding:14px 16px;border-radius:var(--wu-radius-sm,14px);
  background:linear-gradient(150deg,rgba(20,24,66,.5),rgba(40,18,58,.42));
  border:1px solid rgba(var(--wu-blue-rgb),.18);overflow-y:auto;max-height:260px}
.wu-proc-line{margin:0;font-size:12.5px;line-height:1.68;color:var(--wu-muted);
  opacity:.62;transition:opacity .3s,color .3s;letter-spacing:.2px}
.wu-proc-line.is-latest{opacity:1;color:var(--wu-text);font-size:13px}
.wu-proc-high.is-latest{color:#ffc2d4}
.wu-proc-wait{margin:0;font-size:12.5px;color:var(--wu-muted);opacity:.7}
.wu-proc-live{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
@media (max-width:520px){.wu-proc-live{grid-template-columns:repeat(2,1fr)}}
.wu-proc-live>div{display:flex;flex-direction:column;gap:2px;padding:8px 10px;
  border-radius:10px;background:rgba(10,14,40,.4);border:1px solid rgba(var(--wu-blue-rgb),.14)}
.wu-proc-live span{font-size:10.5px;color:var(--wu-muted)}
.wu-proc-live b{font-size:15px;color:var(--wu-white);font-variant-numeric:tabular-nums}
.wu-proc-actions{display:flex;flex-wrap:wrap;gap:9px}
.wu-proc-btn{flex:1 1 auto;min-width:110px;padding:11px 14px;border-radius:var(--wu-radius-sm,12px);cursor:pointer;
  font-size:12.5px;color:var(--wu-white);background:rgba(60,70,140,.44);
  border:1px solid rgba(var(--wu-blue-rgb),.3);transition:background .16s,transform .12s}
.wu-proc-btn:hover{background:rgba(80,95,180,.58);transform:translateY(-1px)}
.wu-proc-btn:active{transform:translateY(0) scale(.985)}
.wu-proc-btn.is-on{background:linear-gradient(120deg,#3a6fb0,var(--wu-violet,#5b4fc0));
  box-shadow:0 0 14px rgba(91,79,192,.42);border-color:rgba(160,180,255,.5)}
.wu-proc-abort{background:linear-gradient(120deg,#8a2d4a,#b83a5e);border-color:rgba(255,120,160,.4)}
.wu-proc-abort:hover{background:linear-gradient(120deg,#a83859,#d44a70)}
/* v2.4 情侣游戏 */
.wu-game{display:flex;flex-direction:column;gap:14px}
/* v2.14 修：12 个 tab 放不下 —— 加横向滚动 + 换行兜底 */
.wu-game-tabs{display:flex;gap:9px;
  flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;
  padding-bottom:6px;
  scrollbar-width:thin;
  scrollbar-color:rgba(150,175,255,.6) transparent;
  /* 滚动时吸附到 tab */
  scroll-snap-type:x proximity;
  -webkit-overflow-scrolling:touch}
.wu-game-tabs::-webkit-scrollbar{height:6px}
.wu-game-tabs::-webkit-scrollbar-track{background:rgba(10,14,42,.4);border-radius:999px}
.wu-game-tabs::-webkit-scrollbar-thumb{
  background:linear-gradient(90deg,rgba(140,170,255,.7),rgba(255,127,217,.6));
  border-radius:999px}
.wu-game-tabs::-webkit-scrollbar-thumb:hover{
  background:linear-gradient(90deg,rgba(160,190,255,.9),rgba(255,150,230,.8))}
.wu-game-tab{padding:9px 20px;font-size:12.5px;font-weight:600;color:var(--wu-muted);
  background:rgba(0,0,0,.22);border:1px solid rgba(var(--wu-blue-rgb),.16);border-radius:var(--wu-radius-sm,12px);
  cursor:pointer;transition:all .15s;
  white-space:nowrap;flex-shrink:0;scroll-snap-align:start}
.wu-game-tab:hover{color:var(--wu-text);background:rgba(255,180,220,.1)}
.wu-game-tab.on{color:var(--wu-white,#fff);background:linear-gradient(140deg,rgba(168,85,247,.42),rgba(236,72,153,.3));
  border-color:rgba(230,180,255,.5);box-shadow:0 0 16px rgba(190,120,255,.28)}
/* v2.24 玩过的游戏：微微点亮 + 次数小徽章（喜欢所以排前面的可见证据） */
.wu-game-tab.is-played{color:var(--wu-text);border-color:rgba(var(--wu-pink-rgb,255,111,216),.3)}
.wu-game-tab-n{display:inline-flex;align-items:center;justify-content:center;
  min-width:16px;height:16px;margin-left:6px;padding:0 4px;border-radius:999px;
  font-size:9.5px;font-weight:700;color:#ffd6f2;
  background:rgba(var(--wu-pink-rgb,255,111,216),.28)}
.wu-game-panel{display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:var(--wu-radius,16px);
  background:linear-gradient(150deg,rgba(30,36,90,.34),rgba(50,20,70,.28));
  border:1px solid rgba(var(--wu-blue-rgb),.16)}
.wu-game-lead{margin:0;font-size:12.5px;line-height:1.65;color:var(--wu-muted)}
.wu-game-go{padding:13px 22px;border-radius:var(--wu-radius-sm,13px);cursor:pointer;font-size:13.5px;font-weight:600;
  color:var(--wu-white,#fff);background:linear-gradient(120deg,var(--wu-violet,#5b4fc0),var(--wu-purple,#a06bff) 58%,var(--wu-pink,#ff6fd8));
  border:1px solid rgba(200,160,255,.44);transition:transform .14s,filter .14s;
  box-shadow:0 6px 20px rgba(120,60,200,.3)}
.wu-game-go:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.12)}
.wu-game-go:disabled{opacity:.5;cursor:not-allowed}
.wu-game-stop{padding:13px 22px;border-radius:var(--wu-radius-sm,13px);cursor:pointer;font-size:13.5px;font-weight:600;
  color:var(--wu-white,#fff);background:linear-gradient(120deg,#8a4b16,#c07a1e);border:1px solid rgba(255,190,110,.44);
  transition:transform .14s,filter .14s}
.wu-game-stop:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.12)}
/* 抽签结果 */
.wu-fortune{padding:20px;border-radius:var(--wu-radius,16px);text-align:center;
  animation:wuFortuneIn .5s cubic-bezier(.2,1.3,.4,1)}
@keyframes wuFortuneIn{from{opacity:0;transform:scale(.92) rotate(-2deg)}to{opacity:1;transform:none}}
.wu-fortune-lucky{background:linear-gradient(150deg,rgba(60,180,120,.24),rgba(255,215,100,.16));
  border:1px solid rgba(140,240,190,.44);box-shadow:0 0 26px rgba(120,240,170,.2)}
.wu-fortune-neutral{background:linear-gradient(150deg,rgba(60,80,140,.24),rgba(var(--wu-blue-rgb),.14));
  border:1px solid rgba(var(--wu-blue-rgb),.3)}
.wu-fortune-bad{background:linear-gradient(150deg,rgba(180,40,80,.26),rgba(120,30,60,.2));
  border:1px solid rgba(255,110,140,.44);box-shadow:0 0 26px rgba(255,80,120,.2)}
.wu-fortune-tag{display:inline-block;padding:3px 14px;border-radius:99px;font-size:11.5px;
  letter-spacing:2px;margin-bottom:11px}
.wu-fortune-lucky .wu-fortune-tag{color:#9ff0c0;background:rgba(80,220,140,.18)}
.wu-fortune-neutral .wu-fortune-tag{color:#c8d4ff;background:rgba(var(--wu-blue-rgb),.16)}
.wu-fortune-bad .wu-fortune-tag{color:#ff9ab5;background:rgba(255,110,140,.2)}
.wu-fortune-label{display:block;font-size:19px;color:var(--wu-white);letter-spacing:1px;margin-bottom:9px}
.wu-fortune-desc{margin:0;font-size:12.5px;line-height:1.7;color:var(--wu-muted)}
/* 扑克牌 */
.wu-pcard-table{display:flex;align-items:center;justify-content:center;gap:22px;padding:18px 0}
.wu-pcard-side{display:flex;flex-direction:column;align-items:center;gap:8px}
.wu-pcard-side>span{font-size:11.5px;color:var(--wu-muted)}
.wu-pcard-side>em{font-size:11.5px;font-style:normal;color:var(--wu-muted)}
.wu-pcard{width:74px;height:104px;border-radius:10px;display:flex;flex-direction:column;font-family:"Segoe UI Symbol", "Apple Symbols", "Noto Sans Symbols", "DejaVu Sans", "Microsoft YaHei", sans-serif;
  align-items:center;justify-content:center;gap:2px;
  background:linear-gradient(155deg,#f8f6ff,#e4e0f5);
  border:1px solid rgba(180,170,220,.6);
  /* v2.14 修：卡片底色是浅色，文字必须显式给深色，
     否则 color:inherit 会继承父级的浅色文字 → 白字白底看不见 */
  color:#2a2438;
  box-shadow:0 8px 22px rgba(10,5,30,.44);
  animation:wuCardIn .4s cubic-bezier(.2,1.4,.4,1)}
@keyframes wuCardIn{from{opacity:0;transform:translateY(-16px) rotateY(90deg)}to{opacity:1;transform:none}}
.wu-pcard.is-red{color:#d43a5e}
.wu-pcard.is-hidden{background:linear-gradient(155deg,#2a2f5e,#1a1d3c);border-color:rgba(var(--wu-blue-rgb),.4)}
.wu-pcard-rank{font-size:26px;font-weight:700;line-height:1;color:inherit}
.wu-pcard-suit{font-size:20px;line-height:1;color:inherit}
.wu-pcard-back{font-size:34px;opacity:.6;font-family:"Segoe UI Symbol", "Apple Symbols", "Noto Sans Symbols", "DejaVu Sans", "Microsoft YaHei", sans-serif}
.wu-pcard-vs{font-size:13px;font-weight:700;color:var(--wu-muted);letter-spacing:2px}
/* 21 点 */
.wu-bj{display:flex;flex-direction:column;gap:14px;padding:16px;border-radius:var(--wu-radius-sm,14px);
  background:rgba(10,14,40,.34);border:1px solid rgba(var(--wu-blue-rgb),.16)}
.wu-bj-row{display:flex;align-items:center;gap:14px}
.wu-bj-row>span{font-size:12px;color:var(--wu-muted);width:26px;flex-shrink:0}
.wu-bj-cards{display:flex;gap:7px}
.wu-bj-cards .wu-pcard{width:56px;height:78px}
.wu-bj-cards .wu-pcard-rank{font-size:19px}
.wu-bj-cards .wu-pcard-suit{font-size:15px}
.wu-bj-row>em{margin-left:auto;font-size:12px;font-style:normal;color:var(--wu-muted);
  font-variant-numeric:tabular-nums}
.wu-bj-actions{display:flex;gap:9px}
.wu-bj-actions button{flex:1}
.wu-bj-result{margin:0;padding:12px 15px;border-radius:11px;font-size:13px;line-height:1.6}
.wu-bj-result.is-win{color:#9ff0c0;background:rgba(80,220,140,.12);border:1px solid rgba(120,240,170,.3)}
.wu-bj-result.is-lose{color:#ff9ab5;background:rgba(255,110,140,.12);border:1px solid rgba(255,110,140,.3)}
/* 处置 / 奖励 */
.wu-settle{padding:17px;border-radius:var(--wu-radius-sm,15px);animation:wuSettleIn .45s cubic-bezier(.2,1.3,.4,1)}
@keyframes wuSettleIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.wu-settle.is-win{background:linear-gradient(150deg,rgba(60,180,120,.22),rgba(255,215,100,.14));
  border:1px solid rgba(140,240,190,.42)}
.wu-settle.is-lose{background:linear-gradient(150deg,rgba(180,40,80,.24),rgba(120,30,60,.18));
  border:1px solid rgba(255,110,140,.42)}
.wu-settle-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.wu-settle-head b{font-size:14px;color:var(--wu-white)}
.wu-settle-head em{font-size:11px;font-style:normal;color:var(--wu-muted)}
.wu-settle-body strong{display:block;font-size:15px;color:var(--wu-white);margin-bottom:6px}
.wu-settle-body p{margin:0;font-size:12.5px;line-height:1.7;color:var(--wu-muted)}
/* v2.4 生理反馈 —— 6 个活数字 */
.wu-vital{display:grid;grid-template-columns:repeat(6,1fr);gap:7px;margin:12px 0 4px}
@media (max-width:820px){.wu-vital{grid-template-columns:repeat(3,1fr)}}
.wu-vital-item{position:relative;display:flex;flex-direction:column;gap:1px;
  padding:9px 11px 11px;border-radius:11px;overflow:hidden;
  background:rgba(10,14,40,.44);border:1px solid rgba(var(--wu-blue-rgb),.16);
  transition:border-color .3s,box-shadow .3s}
.wu-vital-item span{font-size:10px;color:var(--wu-muted);letter-spacing:.4px}
.wu-vital-item b{font-size:17px;color:var(--wu-white);font-variant-numeric:tabular-nums;
  line-height:1.15;transition:color .3s}
.wu-vital-item em{font-size:9.5px;font-style:normal;color:var(--wu-muted);opacity:.7}
.wu-vital-bar{position:absolute;left:0;bottom:0;height:2.5px;border-radius:0 99px 99px 0;
  background:linear-gradient(90deg,var(--wu-cyan),var(--wu-purple));
  transition:width .5s cubic-bezier(.3,1,.4,1)}
.wu-vital-item.is-warm{border-color:rgba(255,180,100,.34)}
.wu-vital-item.is-warm b{color:#ffd49a}
.wu-vital-item.is-warm .wu-vital-bar{background:linear-gradient(90deg,#ffb84d,#ff7a4d)}
.wu-vital-item.is-hot{border-color:rgba(255,110,140,.5);box-shadow:0 0 14px rgba(255,80,120,.22);
  animation:wuVitalPulse 1.4s ease-in-out infinite}
.wu-vital-item.is-hot b{color:#ff9ab5}
.wu-vital-item.is-hot .wu-vital-bar{background:linear-gradient(90deg,var(--wu-rose,#ff5f9f),#ff3b6b)}
@keyframes wuVitalPulse{0%,100%{box-shadow:0 0 14px rgba(255,80,120,.22)}
  50%{box-shadow:0 0 22px rgba(255,80,120,.44)}}
/* v2.4 她主动事件卡 */
.wu-her-event{margin-top:12px;padding:13px 15px;border-radius:var(--wu-radius-sm,14px);
  background:linear-gradient(150deg,rgba(210,74,134,.24),rgba(var(--wu-purple-rgb),.18));
  border:1px solid rgba(255,140,200,.5);box-shadow:0 0 20px rgba(255,90,160,.2);
  animation:wuHerIn .4s cubic-bezier(.2,1.3,.4,1)}
@keyframes wuHerIn{from{opacity:0;transform:translateY(9px) scale(.97)}to{opacity:1;transform:none}}
.wu-her-event-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.wu-her-event-tag{font-size:10.5px;color:#ffb0e8;letter-spacing:.6px;
  padding:2px 9px;border-radius:99px;background:rgba(255,110,180,.18);
  border:1px solid rgba(255,150,200,.36)}
.wu-her-event-head em{font-size:10.5px;font-style:normal;color:var(--wu-muted)}
.wu-her-event-text{margin:0 0 11px;font-size:13px;line-height:1.65;color:#ffe4f5;letter-spacing:.2px}
.wu-her-event-choices{display:flex;flex-wrap:wrap;gap:8px}
.wu-her-event-btn{flex:1 1 auto;min-width:96px;padding:9px 13px;border-radius:11px;cursor:pointer;
  font-size:12px;color:var(--wu-white,#fff);background:linear-gradient(120deg,rgba(210,74,134,.72),rgba(var(--wu-purple-rgb),.66));
  border:1px solid rgba(255,170,220,.44);transition:transform .13s,filter .13s}
.wu-her-event-btn:hover{transform:translateY(-1px);filter:brightness(1.16)}
.wu-her-event-btn:active{transform:translateY(0) scale(.97)}
.wu-her-log{margin-top:10px;display:flex;flex-direction:column;gap:5px}
.wu-her-log-line{margin:0;font-size:11.5px;line-height:1.6;color:var(--wu-muted);opacity:.55;
  padding-left:11px;border-left:2px solid rgba(255,140,200,.28);transition:opacity .3s,color .3s}
.wu-her-log-line.is-latest{opacity:1;color:#ffd0ea}
/* v2.3 跨页进行中悬浮条 */
.wu-live-task{position:fixed;right:26px;bottom:96px;z-index:8800;display:flex;align-items:center;gap:11px;
  max-width:300px;padding:11px 15px;border-radius:var(--wu-radius-sm,14px);cursor:pointer;
  border:1px solid rgba(180,140,255,.44);
  background:linear-gradient(125deg,rgba(60,40,120,.93),rgba(160,45,120,.9));
  box-shadow:0 12px 36px rgba(20,5,40,.55),inset 0 1px 0 rgba(255,255,255,.15);
  backdrop-filter:var(--wu-blur,blur(18px));animation:wu-live-task-in .42s cubic-bezier(.2,1.3,.4,1);
  transition:transform .16s,filter .16s}
.wu-live-task:hover{transform:translateY(-2px);filter:brightness(1.12)}
@keyframes wu-live-task-in{from{opacity:0;transform:translateY(16px) scale(.94)}to{opacity:1;transform:none}}
.wu-live-task-icon{font-size:20px;flex-shrink:0;animation:wuLiveTaskPulse 2s ease-in-out infinite}
@keyframes wuLiveTaskPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.13)}}
.wu-live-task-body{display:flex;flex-direction:column;gap:5px;flex:1;min-width:0}
.wu-live-task-head{display:flex;align-items:baseline;gap:7px}
.wu-live-task-head b{font-size:11.5px;color:#ffe0f5;white-space:nowrap}
.wu-live-task-head em{font-size:11px;font-style:normal;color:#ffb0e8;font-variant-numeric:tabular-nums;margin-left:auto}
.wu-live-task-bar{height:4px;border-radius:99px;overflow:hidden;background:rgba(0,0,0,.42)}
.wu-live-task-fill{height:100%;border-radius:99px;transition:width .4s cubic-bezier(.3,1,.4,1);
  background:linear-gradient(90deg,var(--wu-cyan,#3ee8ff),var(--wu-purple,#a06bff),var(--wu-pink,#ff6fd8))}
.wu-live-task-jump{font-size:10.5px;color:rgba(255,220,245,.85);white-space:nowrap;flex-shrink:0}
.wu-live-task-bath{border-color:rgba(120,200,255,.44);
  background:linear-gradient(125deg,rgba(30,60,120,.93),rgba(40,130,160,.9))}
.wu-live-task-feed{border-color:rgba(255,190,120,.44);
  background:linear-gradient(125deg,rgba(120,70,30,.93),rgba(160,90,50,.9))}
/* v2.3 聊天页「她正在打字」 */
.wu-chat-typing{animation:wuTypingIn .25s ease}
@keyframes wuTypingIn{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
.wu-typing-bubble{display:inline-flex;align-items:center;gap:5px;padding:12px 16px!important}
.wu-typing-dot{width:7px;height:7px;border-radius:50%;background:var(--wu-pink-soft);
  animation:wuTypingBounce 1.3s ease-in-out infinite}
.wu-typing-dot:nth-child(1){animation-delay:0s}
.wu-typing-dot:nth-child(2){animation-delay:.18s}
.wu-typing-dot:nth-child(3){animation-delay:.36s}
@keyframes wuTypingBounce{0%,60%,100%{transform:translateY(0);opacity:.45}
  30%{transform:translateY(-4px);opacity:1}}
.wu-typing-sec{margin-left:6px;font-style:normal;font-size:10.5px;
  color:var(--wu-muted);font-variant-numeric:tabular-nums}
/* v2.3 迷你过程容器（养护页的洗澡/喂养共用） */
.wu-mini-proc{display:flex;flex-direction:column;gap:9px;padding:11px 13px;border-radius:var(--wu-radius-sm,13px);
  background:linear-gradient(150deg,rgba(58,111,176,.18),rgba(91,79,192,.14));
  border:1px solid rgba(120,160,255,.26)}
.wu-mini-proc-head{display:flex;align-items:center;justify-content:space-between}
.wu-mini-proc-head b{font-size:12px;color:var(--wu-text)}
.wu-mini-proc-head em{font-size:11.5px;font-style:normal;color:var(--wu-pink);font-variant-numeric:tabular-nums;font-weight:700}
.wu-mini-proc-bar{height:5px;border-radius:99px;overflow:hidden;background:rgba(10,14,40,.6)}
.wu-mini-proc-fill{height:100%;border-radius:99px;transition:width .4s cubic-bezier(.3,1,.4,1);
  background:linear-gradient(90deg,var(--wu-cyan),var(--wu-purple),var(--wu-pink))}
.wu-mini-proc-lines{display:flex;flex-direction:column;gap:5px;min-height:44px}
.wu-mini-proc-line{margin:0;font-size:11.5px;line-height:1.55;color:var(--wu-muted);opacity:.6;
  transition:opacity .3s,color .3s}
.wu-mini-proc-line.is-latest{opacity:1;color:var(--wu-text)}
.wu-mini-proc-line.is-hot.is-latest{color:#ffc2d4}
.wu-mini-proc-line.is-cold.is-latest{color:#a8e8ff}
.wu-mini-proc-wait{margin:0;font-size:11.5px;color:var(--wu-muted);opacity:.65}
.wu-mini-proc-stats{display:flex;gap:10px;flex-wrap:wrap;font-size:11px;color:var(--wu-muted)}
.wu-mini-proc-stats span{padding:3px 8px;border-radius:7px;background:rgba(10,14,40,.4)}
.wu-mini-proc-stop{padding:7px 12px;border-radius:10px;font-size:11.5px;cursor:pointer;
  color:var(--wu-white);background:linear-gradient(120deg,#8a2d4a,#b83a5e);
  border:1px solid rgba(255,120,160,.4);transition:filter .15s}
.wu-mini-proc-stop:hover{filter:brightness(1.15)}
/* v2.3 洗澡浸泡过程 */
.wu-bath-soaking{gap:11px}
.wu-bath-lines{min-height:110px;max-height:200px;overflow-y:auto;padding:10px 12px;
  border-radius:var(--wu-radius-sm,12px);background:linear-gradient(150deg,rgba(20,24,66,.5),rgba(30,50,90,.4));
  border:1px solid rgba(var(--wu-blue-rgb),.16)}
.wu-bath-lines .wu-mini-proc-line{font-size:12px;line-height:1.62}
.wu-bath-adjust{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.wu-bath-adjust>span{font-size:11px;color:var(--wu-muted)}
.wu-bath-adj-btn{padding:6px 11px;border-radius:9px;font-size:11.5px;cursor:pointer;
  color:var(--wu-muted);background:rgba(255,255,255,.06);
  border:1px solid rgba(var(--wu-blue-rgb),.2);transition:all .15s}
.wu-bath-adj-btn:hover{background:rgba(255,255,255,.12);color:var(--wu-text)}
.wu-bath-adj-btn.on{color:var(--wu-white,#fff);background:linear-gradient(120deg,#3a6fb0,var(--wu-violet,#5b4fc0));
  border-color:rgba(160,180,255,.5);box-shadow:0 0 12px rgba(91,79,192,.35)}
.wu-bath-tip{margin:0;font-size:11px;color:var(--wu-muted);opacity:.7}
.wu-bath-done{margin:8px 0 0;padding:8px 11px;border-radius:10px;font-size:11.5px;
  color:#9ff0c0;background:rgba(80,220,140,.1);border:1px solid rgba(120,240,170,.24)}
/* v2.1 交涉按钮 */
.wu-rg-plead{background:linear-gradient(120deg,var(--wu-violet,#7a4fd4),var(--wu-purple,#a06bff) 58%,var(--wu-pink,#ff6fd8));
  font-size:11.5px}
.wu-rg-plead.is-spent{background:linear-gradient(120deg,#3a3d5c,#4a4d70);opacity:.55}
/* v2.1 她正在反应（实时插话）*/
.wu-live{display:flex;align-items:flex-start;gap:9px;margin-top:12px;
  padding:11px 14px;border-radius:var(--wu-radius-sm,14px);
  background:linear-gradient(150deg,rgba(var(--wu-purple-rgb),.18),rgba(var(--wu-pink-rgb),.14));
  border:1px solid rgba(190,140,255,.34);
  animation:wuLiveIn .34s cubic-bezier(.22,1.2,.4,1)}
@keyframes wuLiveIn{from{opacity:0;transform:translateY(7px) scale(.985)}to{opacity:1;transform:none}}
.wu-live-dot{flex:0 0 auto;width:7px;height:7px;border-radius:50%;margin-top:5px;
  background:var(--wu-pink,#ff6fd8);box-shadow:0 0 8px var(--wu-pink,#ff6fd8);animation:wuLivePulse 1.5s ease-in-out infinite}
@keyframes wuLivePulse{0%,100%{opacity:.45;transform:scale(.85)}50%{opacity:1;transform:scale(1.2)}}
.wu-live p{margin:0;font-size:12.5px;line-height:1.62;color:var(--wu-text);letter-spacing:.2px}
.wu-live-hard{background:linear-gradient(150deg,rgba(210,74,134,.22),rgba(255,95,159,.16));
  border-color:rgba(255,120,170,.42)}
.wu-live-hard .wu-live-dot{background:var(--wu-rose,#ff5f9f);box-shadow:0 0 9px var(--wu-rose,#ff5f9f)}
.wu-live-collapse{background:linear-gradient(150deg,rgba(190,40,70,.26),rgba(168,50,122,.20));
  border-color:rgba(255,90,130,.5);box-shadow:0 0 18px rgba(255,60,110,.2)}
.wu-live-collapse p{color:#ffc2d4}
/* v2.1 实时预演卡 */
.wu-forecast{margin-top:12px;padding:12px 14px;border-radius:var(--wu-radius-sm,14px);
  background:linear-gradient(150deg,rgba(58,111,176,.20),rgba(91,79,192,.16));
  border:1px solid rgba(120,160,255,.28)}
.wu-forecast-warn{background:linear-gradient(150deg,rgba(192,122,30,.22),rgba(210,74,134,.16));
  border-color:rgba(255,180,100,.42)}
.wu-forecast-bad{background:linear-gradient(150deg,rgba(168,50,122,.26),rgba(190,40,70,.20));
  border-color:rgba(255,110,140,.5);box-shadow:0 0 18px rgba(255,90,130,.22)}
.wu-forecast-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:9px}
.wu-forecast-head b{font-size:12.5px;color:var(--wu-text);letter-spacing:.4px}
.wu-forecast-head em{font-size:11px;font-style:normal;color:var(--wu-muted);
  padding:2px 8px;border-radius:99px;background:rgba(255,255,255,.07)}
.wu-forecast-warn .wu-forecast-head em{color:#ffc07a;background:rgba(255,180,100,.14)}
.wu-forecast-bad .wu-forecast-head em{color:#ff9ab5;background:rgba(255,110,140,.16)}
.wu-forecast-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
@media (max-width:520px){.wu-forecast-grid{grid-template-columns:repeat(2,1fr)}}
.wu-forecast-item{display:flex;flex-direction:column;gap:2px;
  padding:6px 9px;border-radius:9px;background:rgba(10,14,40,.34)}
.wu-forecast-item span{font-size:10.5px;color:var(--wu-muted);letter-spacing:.3px}
.wu-forecast-item b{font-size:14px;color:var(--wu-white);font-variant-numeric:tabular-nums}
.wu-forecast-item b.bad{color:#ff8fa8}
.wu-forecast p{margin:9px 0 0;font-size:11.5px;line-height:1.55;
  color:#ffc07a;background:rgba(255,180,100,.08);padding:7px 10px;border-radius:9px}
.wu-forecast-bad p{color:#ff9ab5;background:rgba(255,110,140,.1)}
/* v2.1 长按蓄力视觉 */
.wu-valve-release.is-charging{
  box-shadow:0 0 0 2px rgba(120,220,255,.55),0 0 26px rgba(90,200,255,.55);
  transform:translateY(-1px) scale(1.012)}
.wu-valve-charge-fill{
  position:absolute;inset:0;transform-origin:left center;transform:scaleX(0);
  background:linear-gradient(90deg,rgba(120,240,255,.62),rgba(180,120,255,.72),rgba(255,120,220,.78));
  pointer-events:none;transition:transform .06s linear;border-radius:inherit}
.wu-valve-release.is-charging .wu-valve-charge-fill{transition:none}
.wu-valve-btn-text{position:relative;z-index:1}
.wu-valve-breach{background:linear-gradient(120deg,var(--wu-violet,#a8327a),var(--wu-rose,#d24a86) 58%,var(--wu-pink,#ff6fd8))}
.wu-valve-lock{background:linear-gradient(120deg,#3b3f7a,#5a3f86)}
.wu-valve-lock.is-on{background:linear-gradient(120deg,#8a4b16,#c07a1e 62%,#ffab3d);
  box-shadow:0 0 16px rgba(255,171,61,.42);border-color:rgba(255,190,110,.55)}
.wu-valve-reset{background:linear-gradient(120deg,#1f5f6e,#2f7f8c 60%,#4aa3a8);border-color:rgba(120,220,220,.4)}
.wu-valve-intensity{display:flex;align-items:center;gap:10px;font-size:11.5px;color:var(--wu-muted)}
.wu-valve-intensity input{flex:1;accent-color:var(--wu-cyan,#3ee8ff);cursor:pointer}
.wu-valve-intensity em{font-style:normal;color:#7fe6ff;font-weight:650;min-width:38px;text-align:right}
.wu-valve-tip{margin:0;font-size:12px;padding:7px 10px;border-radius:9px}
.wu-valve-tip.is-ok{color:#9fe8c3;background:rgba(40,140,90,.22);border:1px solid rgba(120,255,180,.3)}
.wu-valve-tip.is-bad{color:#ffb4b4;background:rgba(150,40,40,.22);border:1px solid rgba(255,120,120,.32)}
.wu-valve-rows{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.wu-valve-row{display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:10px;
  border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(14,18,52,.42);font-size:12px}
.wu-valve-row span{flex:0 0 76px;color:var(--wu-muted)}
.wu-valve-row .wu-meter{flex:1}
.wu-valve-row strong{flex:0 0 40px;text-align:right;color:var(--wu-text,#f0f3ff);font-weight:650}
.wu-valve-foot{display:flex;gap:14px;flex-wrap:wrap;font-size:11px;color:var(--wu-muted);
  padding-top:3px;border-top:1px solid var(--wu-line)}

/* ===== v1.8 现实闸门 ===== */
.wu-realgate-card{position:relative;overflow:hidden}
.wu-realgate-card.is-locked{border-color:rgba(255,90,120,.45);
  box-shadow:inset 0 0 42px rgba(180,30,60,.16),0 0 22px rgba(255,80,110,.14)}
.wu-realgate-card.is-locked::after{content:'';position:absolute;inset:0;pointer-events:none;
  background:repeating-linear-gradient(45deg,rgba(255,70,100,.05) 0 9px,transparent 9px 18px)}
.wu-realgate-lead{margin:0;font-size:12.5px;line-height:1.6;color:var(--wu-muted)}
.wu-realgate-quota{display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:11px 13px;border-radius:var(--wu-radius-sm,12px);border:var(--wu-border-w,1px) solid var(--wu-line);
  background:linear-gradient(120deg,rgba(40,24,70,.5),rgba(20,18,50,.4))}
.wu-quota-dots{display:flex;gap:7px}
.wu-quota-dot{width:15px;height:15px;border-radius:50%;display:block;
  background:radial-gradient(circle at 34% 30%,#7dffcf,#22b98a 62%,#13795c);
  box-shadow:0 0 10px rgba(60,230,170,.5);transition:.25s}
.wu-quota-dot.is-used{background:radial-gradient(circle at 34% 30%,#4a3a52,#2a2330 70%);
  box-shadow:inset 0 0 7px rgba(0,0,0,.7);opacity:.55}
.wu-quota-text{display:flex;flex-direction:column;align-items:flex-end;gap:1px}
.wu-quota-text strong{font-size:19px;font-weight:700;color:#eaf6ff;letter-spacing:.4px}
.wu-quota-text span{font-size:10.5px;color:var(--wu-muted);letter-spacing:.5px}
.wu-realgate-window{display:flex;align-items:center;gap:9px;padding:9px 12px;border-radius:11px;
  border:1px solid rgba(120,255,190,.34);background:rgba(30,120,80,.2);font-size:12px;
  animation:wu-rg-pulse 1.9s ease-in-out infinite}
.wu-realgate-window strong{color:#8affc4;font-size:16px;font-weight:700;font-variant-numeric:tabular-nums}
.wu-realgate-window em{font-style:normal;color:var(--wu-muted);font-size:10.5px;margin-left:auto}
@keyframes wu-rg-pulse{0%,100%{box-shadow:0 0 0 rgba(120,255,190,0)}50%{box-shadow:0 0 16px rgba(120,255,190,.3)}}
.wu-realgate-hold{display:flex;align-items:center;gap:14px;padding:12px 13px;border-radius:var(--wu-radius-sm,12px);
  border:1px solid rgba(255,170,90,.34);background:rgba(120,70,20,.2)}
.wu-hold-clock{font-size:25px;font-weight:700;color:#ffc98a;letter-spacing:1px;
  font-variant-numeric:tabular-nums;text-shadow:0 0 14px rgba(255,180,90,.4)}
.wu-hold-note{font-size:11.5px;color:var(--wu-muted);line-height:1.5;flex:1}
.wu-realgate-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.wu-rg-btn{padding:11px 10px;border-radius:11px;border:var(--wu-border-w,1px) solid var(--wu-line);
  font:inherit;font-size:12.5px;font-weight:650;color:var(--wu-text,#f2f4ff);cursor:pointer;transition:.18s;
  font-family:inherit}
.wu-rg-btn:hover:not(:disabled){filter:brightness(1.22);transform:translateY(-1px)}
.wu-rg-btn:disabled{opacity:.42;cursor:not-allowed;transform:none}
.wu-rg-request{background:linear-gradient(120deg,#7a2fb0,#a63fc8 60%,#e06ad0)}
.wu-rg-confirm{background:linear-gradient(120deg,#1f7a6e,#2fa08c 58%,#4fd6b0);grid-column:span 2}
.wu-rg-hold{background:linear-gradient(120deg,#6b4a16,#a67a22);grid-column:span 2}
.wu-rg-hold.is-on{background:linear-gradient(120deg,#b8581a,#e08a2a 60%,#ffc04d);
  box-shadow:0 0 18px rgba(255,180,60,.4);animation:wu-rg-holdpulse 1.4s ease-in-out infinite}
@keyframes wu-rg-holdpulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.18)}}
.wu-realgate-tip{margin:0;font-size:12px;padding:9px 11px;border-radius:10px;line-height:1.6}
.wu-realgate-tip.is-ok{color:#9fe8c3;background:rgba(40,140,90,.22);border:1px solid rgba(120,255,180,.3)}
.wu-realgate-tip.is-bad{color:#ffb4b4;background:rgba(150,40,40,.22);border:1px solid rgba(255,120,120,.32)}
.wu-realgate-stats{display:flex;gap:13px;flex-wrap:wrap;font-size:11px;color:var(--wu-muted);
  padding-top:4px;border-top:1px solid var(--wu-line)}

.wu-meter{height:6px;border-radius:999px;background:rgba(10,14,42,.7);overflow:hidden;border:1px solid rgba(140,160,255,.16)}
.wu-meter-fill{height:100%;border-radius:999px;transition:width .5s ease}
.wu-tone-clean{background:linear-gradient(90deg,var(--wu-cyan,#3ee8ff),#8fd8ff)}
.wu-tone-trace{background:linear-gradient(90deg,#5ab6ff,#a8e2ff)}
.wu-tone-half{background:linear-gradient(90deg,#7a8bff,#b79cff)}
.wu-tone-full{background:linear-gradient(90deg,#c07bff,#ff8fdc)}
.wu-tone-burst{background:linear-gradient(90deg,var(--wu-rose,#ff5f9f),#ff9ae5)}
.wu-tone-hot{background:linear-gradient(90deg,var(--wu-pink,#ff6fd8),var(--wu-rose,#ff5f9f))}
.wu-tone-pink{background:linear-gradient(90deg,#ff8fdc,#ffb0e6)}
.wu-tone-cool{background:linear-gradient(90deg,var(--wu-cyan,#3ee8ff),var(--wu-blue,#5b6cff))}
.wu-tone-purple{background:linear-gradient(90deg,var(--wu-violet,#6d4dff),#b47bff)}
.wu-tone-cyan{background:linear-gradient(90deg,var(--wu-cyan,#3ee8ff),#7ce8ff)}

.wu-progress-block{grid-column:1/-1;display:grid;gap:7px;padding:12px;border-radius:var(--wu-radius-sm,12px);
  border:1px dashed rgba(var(--wu-blue-rgb),.26);background:rgba(12,16,46,.4)}
.wu-progress-row{display:flex;justify-content:space-between;gap:10px;font-size:11.5px;color:var(--wu-muted)}

/* 右侧事件 */
.wu-side{min-height:0;display:flex;flex-direction:column}

.wu-feed-card{background:linear-gradient(135deg,rgba(255,120,180,.08),rgba(80,120,255,.06));border:1px solid rgba(255,180,200,.2);border-radius:var(--wu-radius,16px);padding:18px;display:flex;flex-direction:column;gap:14px}
.wu-feed-lead{font-size:13px;color:var(--wu-muted);line-height:1.5;margin:0}
.wu-feed-bars{display:flex;flex-direction:column;gap:10px;padding:10px 12px;background:rgba(0,0,0,.15);border-radius:var(--wu-radius-sm,12px)}
.wu-feed-bar-row{display:grid;grid-template-columns:48px 1fr 36px;align-items:center;gap:10px}
.wu-feed-bar-label{font-size:11.5px;color:var(--wu-muted);font-weight:600}
.wu-feed-bar-wrap{position:relative;height:14px;background:rgba(255,255,255,.08);border-radius:7px;overflow:hidden}
.wu-feed-bar{height:100%;border-radius:7px;transition:width .4s}
.wu-feed-bar-overflow{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:var(--wu-white,#fff);background:rgba(255,70,90,.5);animation:wu-feed-pulse 1.2s infinite}
@keyframes wu-feed-pulse{0%,100%{opacity:1}50%{opacity:.6}}
.wu-feed-doses{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.wu-feed-dose{padding:10px 4px;font-size:12px;font-weight:600;border:1px solid rgba(255,255,255,.15);border-radius:8px;background:rgba(255,255,255,.05);color:var(--wu-fg);cursor:pointer;transition:all .15s}
.wu-feed-dose:hover:not(:disabled){border-color:rgba(255,180,200,.4);background:rgba(255,180,200,.1)}
.wu-feed-dose:disabled{opacity:.4;cursor:not-allowed}
.wu-feed-tip{margin:0;font-size:12.5px;padding:8px 12px;border-radius:8px;font-weight:500}
.wu-feed-tip.is-ok{background:rgba(80,200,120,.15);color:#6fe89a}
.wu-feed-tip.is-bad{background:rgba(255,80,100,.15);color:#ff8095}
.wu-feed-stats{display:flex;gap:14px;flex-wrap:wrap;font-size:11.5px;color:var(--wu-muted);justify-content:center;padding-top:4px;border-top:1px solid rgba(255,255,255,.06)}

/* ============ v2.8.1 外观独立页 ============ */
.wu-appearance-page{display:flex;flex-direction:column;gap:14px}
.wu-ap-hero{display:flex;align-items:center;justify-content:space-between;gap:16px;
  padding:18px 20px;border-radius:var(--wu-radius,18px);
  border:var(--wu-border-w,1px) solid var(--wu-line);
  background:linear-gradient(150deg,rgba(var(--wu-blue-rgb),.18),rgba(var(--wu-pink-rgb),.12))}
.wu-ap-hero-txt h2{font-size:19px;font-weight:700;color:var(--wu-white);letter-spacing:.02em}
.wu-ap-hero-txt p{margin-top:6px;font-size:12.5px;color:var(--wu-muted);line-height:1.6}
.wu-ap-hero-badge{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0}
.wu-ap-hero-badge strong{font-size:14px;color:var(--wu-pink)}
.wu-ap-hero-badge em{font-style:normal;font-size:11px;color:var(--wu-muted)}
.wu-theme-meta{font-size:10.5px;color:var(--wu-muted);opacity:.8;letter-spacing:.02em}
/* ============ v2.13 四子棋 / 24点 ============ */
.wu-c4-head{display:flex;justify-content:space-between;font-size:12px;color:var(--wu-muted);
  padding-bottom:10px}
.wu-c4-head em{font-style:normal;color:var(--wu-pink)}
.wu-c4-cols{display:flex;gap:2px;justify-content:center;margin-bottom:6px}
.wu-c4-colbtn{width:38px;height:22px;border-radius:6px;cursor:pointer;
  font-size:12px;color:var(--wu-muted);background:rgba(255,255,255,.06);
  border:1px solid var(--wu-line);transition:background .12s,color .12s}
.wu-c4-colbtn:hover:not(:disabled){background:rgba(var(--wu-pink-rgb,255,111,216),.2);color:var(--wu-pink)}
.wu-c4-colbtn:disabled{opacity:.4;cursor:not-allowed}
.wu-c4-board{display:flex;flex-direction:column;gap:3px;margin:0 auto;width:fit-content;
  padding:8px;border-radius:var(--wu-radius-sm,12px);
  background:linear-gradient(160deg,rgba(40,60,120,.7),rgba(20,30,80,.8));
  border:1px solid rgba(100,140,220,.5)}
.wu-c4-row{display:flex;gap:3px}
.wu-c4-cell{width:38px;height:38px;border-radius:50%;
  background:rgba(10,14,42,.85);border:1px solid rgba(80,110,180,.4);
  transition:background .2s}
.wu-c4-cell.is-me{background:radial-gradient(circle at 34% 30%,#ff8a8a,#d42a2a);
  box-shadow:0 0 10px rgba(255,80,80,.6)}
.wu-c4-cell.is-ai{background:radial-gradient(circle at 34% 30%,#ffe98a,#d4a82a);
  box-shadow:0 0 10px rgba(255,200,80,.6)}
/* 24点 */
.wu-g24-cards{display:flex;gap:10px;justify-content:center;padding:14px 0}
.wu-g24-card{width:58px;height:78px;border-radius:10px;display:flex;
  align-items:center;justify-content:center;
  font-size:24px;font-weight:750;color:#2a2438;
  background:linear-gradient(155deg,#f8f6ff,#e2dcf2);
  border:1px solid rgba(180,170,220,.6);
  box-shadow:0 6px 18px rgba(10,5,30,.4)}
.wu-g24-meta{text-align:center;font-size:11.5px;color:var(--wu-muted);padding-bottom:10px}


/* ============ v2.12 五子棋 / 翻牌 / 猜数字 ============ */
/* 五子棋 */
.wu-gomoku-head{display:flex;justify-content:space-between;font-size:12px;color:var(--wu-muted);
  padding-bottom:10px}
.wu-gomoku-head em{font-style:normal;color:var(--wu-pink)}
.wu-gomoku-board{display:flex;flex-direction:column;gap:1px;margin:0 auto;
  padding:8px;border-radius:var(--wu-radius-sm,12px);
  background:rgba(180,150,110,.24);border:1px solid rgba(150,120,80,.5);
  width:fit-content}
.wu-gomoku-row{display:flex;gap:1px}
.wu-gomoku-cell{width:22px;height:22px;padding:0;border:none;cursor:pointer;
  background:rgba(220,200,170,.85);
  color:#5a4a2a;
  border-radius:2px;position:relative;transition:background .1s}
.wu-gomoku-cell:hover:not(:disabled){background:rgba(240,225,200,.95)}
.wu-gomoku-cell.is-black{background:rgba(220,200,170,.85)}
.wu-gomoku-cell.is-black::after{content:'';position:absolute;inset:2px;border-radius:50%;
  background:radial-gradient(circle at 34% 30%,#555,#111)}
.wu-gomoku-cell.is-white{background:rgba(220,200,170,.85)}
.wu-gomoku-cell.is-white::after{content:'';position:absolute;inset:2px;border-radius:50%;
  background:radial-gradient(circle at 34% 30%,#fff,#c8c8d0);border:1px solid #999}
/* 记忆翻牌 */
.wu-memory-head{display:flex;justify-content:space-between;font-size:12px;color:var(--wu-muted);
  padding-bottom:10px}
.wu-memory-head em{font-style:normal;color:var(--wu-pink)}
.wu-memory-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;
  max-width:360px;margin:0 auto}
.wu-memory-card{aspect-ratio:1;border-radius:var(--wu-radius-sm,10px);cursor:pointer;
  font-size:20px;font-weight:750;color:transparent;
  background:linear-gradient(155deg,rgba(var(--wu-violet-rgb,109,77,255),.42),rgba(var(--wu-purple-rgb,160,107,255),.34));
  border:1px solid var(--wu-line);transition:transform .16s,background .16s,color .16s}
.wu-memory-card:hover:not(:disabled){transform:translateY(-2px)}
.wu-memory-card.is-open{color:var(--wu-white);
  background:linear-gradient(155deg,rgba(255,255,255,.12),rgba(255,255,255,.06))}
.wu-memory-card.is-matched{color:#9ff0c0;
  background:linear-gradient(155deg,rgba(60,208,138,.28),rgba(120,240,180,.16));
  border-color:rgba(120,255,180,.5);cursor:default}
/* 猜数字 */
.wu-guess-head{display:flex;justify-content:space-between;font-size:12px;color:var(--wu-muted);
  padding-bottom:12px}
.wu-guess-head em{font-style:normal;color:var(--wu-pink)}
.wu-guess-input{display:flex;gap:9px;justify-content:center;align-items:center}
.wu-guess-input input{width:130px;padding:11px 14px;border-radius:var(--wu-radius-sm,12px);
  font-size:15px;text-align:center;color:var(--wu-text);
  background:rgba(10,14,42,.6);border:1px solid var(--wu-line);outline:none}
.wu-guess-input input:focus{border-color:var(--wu-pink)}
.wu-guess-log{display:flex;flex-direction:column;gap:4px;margin-top:12px;
  max-height:180px;overflow-y:auto}
.wu-guess-line{margin:0;padding:6px 12px;border-radius:8px;font-size:11.5px;
  font-variant-numeric:tabular-nums;background:rgba(255,255,255,.04);
  border-left:2px solid rgba(150,170,255,.3);color:var(--wu-muted)}
.wu-guess-line.is-big{border-left-color:rgba(255,160,100,.7);color:#ffc9a8}
.wu-guess-line.is-small{border-left-color:rgba(100,180,255,.7);color:#a8d8ff}
.wu-guess-line.is-correct{border-left-color:#7dffcf;color:#9ff0c0;font-weight:650}

/* ============ v2.12 连击状态条 ============ */
.wu-streak-bar{display:flex;align-items:center;gap:16px;flex-wrap:wrap;
  padding:12px 18px;border-radius:var(--wu-radius,18px);
  border:var(--wu-border-w,1px) solid var(--wu-line);
  background:linear-gradient(100deg,rgba(var(--wu-violet-rgb,109,77,255),.16),rgba(var(--wu-cyan-rgb,62,232,255),.1))}
.wu-streak-main{display:flex;align-items:baseline;gap:8px}
.wu-streak-main span{font-size:11.5px;color:var(--wu-muted)}
.wu-streak-main b{font-size:24px;color:var(--wu-white);font-variant-numeric:tabular-nums;line-height:1}
.wu-streak-main em{font-style:normal;font-size:13px;font-weight:750;color:var(--wu-pink)}
.wu-streak-main em.is-hot{animation:wuStreakPulse 1.2s ease-in-out infinite}
@keyframes wuStreakPulse{0%,100%{opacity:1}50%{opacity:.55}}
.wu-streak-side{display:flex;gap:14px;font-size:11px;color:var(--wu-muted);
  font-variant-numeric:tabular-nums;margin-left:auto}
.wu-streak-comeback{flex-basis:100%;padding:7px 12px;border-radius:8px;font-size:11.5px;
  color:#ffd49a;background:rgba(255,180,80,.14);
  border:1px solid rgba(255,180,80,.4)}

/* ============ v2.11 转盘 / 骰子 / 猜拳 ============ */
/* ============ v2.23 知识情景剧 ============ */
.wu-sc-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
.wu-sc-card{display:flex;flex-direction:column;gap:6px;text-align:left;
  padding:14px;border-radius:var(--wu-radius-sm,12px);cursor:pointer;
  background:rgba(255,255,255,.04);border:1px solid var(--wu-line);
  transition:transform .16s,border-color .16s,background .16s}
.wu-sc-card:hover:not(:disabled){transform:translateY(-3px);
  border-color:rgba(var(--wu-pink-rgb,255,111,216),.5);
  background:rgba(var(--wu-pink-rgb,255,111,216),.08)}
.wu-sc-card:disabled{opacity:.5;cursor:not-allowed}
.wu-sc-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.wu-sc-card-head strong{font-size:14px;color:var(--wu-white)}
.wu-sc-card-head span{font-size:10.5px;color:var(--wu-pink);
  padding:2px 8px;border-radius:999px;background:rgba(var(--wu-pink-rgb,255,111,216),.16)}
.wu-sc-card p{margin:0;font-size:11.5px;color:var(--wu-muted);line-height:1.6}
.wu-sc-card small{font-size:10px;color:rgba(150,170,255,.8)}
.wu-sc-prompt{padding:16px 18px;margin:14px 0;border-radius:var(--wu-radius-sm,12px);
  background:rgba(var(--wu-violet-rgb,109,77,255),.14);
  border-left:3px solid rgba(var(--wu-violet-rgb,109,77,255),.7);
  font-size:13.5px;line-height:1.8;color:var(--wu-text)}
.wu-sc-options{display:flex;flex-direction:column;gap:10px}
.wu-sc-option{width:100%;text-align:left;padding:14px 16px;
  border-radius:var(--wu-radius-sm,12px);cursor:pointer;font-size:13px;
  color:var(--wu-text);background:rgba(255,255,255,.05);
  border:1px solid var(--wu-line);
  transition:transform .14s,border-color .14s,background .14s}
.wu-sc-option:hover:not(:disabled){transform:translateX(4px);
  border-color:rgba(var(--wu-pink-rgb,255,111,216),.55);
  background:rgba(var(--wu-pink-rgb,255,111,216),.1)}
.wu-sc-option:disabled{opacity:.5;cursor:not-allowed}
.wu-sc-log{display:flex;flex-direction:column;gap:6px;margin-top:14px;
  max-height:240px;overflow-y:auto}
.wu-sc-log-item{display:flex;align-items:flex-start;gap:10px;
  padding:8px 12px;border-radius:9px;font-size:11.5px;
  background:rgba(255,255,255,.03);border-left:2px solid var(--wu-line)}
.wu-sc-log-item.is-good{border-left-color:#7dffcf;background:rgba(60,208,138,.08)}
.wu-sc-log-item.is-bad{border-left-color:rgba(255,90,120,.7);background:rgba(255,90,120,.06)}
.wu-sc-log-item.is-neutral{border-left-color:rgba(150,170,255,.5)}
/* v2.26 新选项类型：知识融合 / 赌一把 */
.wu-sc-log-item.is-kb{border-left-color:#7ad7ff;background:rgba(60,150,220,.09)}
.wu-sc-log-item.is-risk{border-left-color:#ffc44d;background:rgba(255,190,70,.08)}
.wu-sc-option.is-kb{border-color:rgba(120,210,255,.42);background:rgba(60,150,220,.1)}
.wu-sc-option.is-risk{border-color:rgba(255,190,70,.42);background:rgba(255,190,70,.09)}
.wu-sc-opt-tag{display:inline-block;margin-right:8px;padding:1px 7px;border-radius:999px;
  font-size:10px;font-weight:700;vertical-align:1px}
.wu-sc-opt-tag.is-risk{color:#ffd58a;background:rgba(255,190,70,.18);border:1px solid rgba(255,190,70,.4)}
.wu-sc-opt-tag.is-kb{color:#a9e6ff;background:rgba(60,150,220,.18);border:1px solid rgba(120,210,255,.4)}
/* v2.39 姿势 / 道具选项：三库互通的可见证据 */
.wu-sc-option.is-pose{border-color:rgba(140,255,190,.4);background:rgba(60,208,138,.09)}
.wu-sc-option.is-prop{border-color:rgba(255,160,220,.4);background:rgba(255,111,216,.08)}
.wu-sc-opt-tag.is-pose{color:#a9ffd1;background:rgba(60,208,138,.18);border:1px solid rgba(140,255,190,.45)}
.wu-sc-opt-tag.is-prop{color:#ffc7ec;background:rgba(255,111,216,.18);border:1px solid rgba(255,160,220,.45)}
.wu-sc-pose-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;
  padding-top:7px;border-top:1px dashed rgba(140,255,190,.22)}
.wu-sc-pose-meta span{font-size:10px;padding:1px 7px;border-radius:999px;
  color:#a9ffd1;background:rgba(60,208,138,.13);border:1px solid rgba(140,255,190,.28)}
.wu-sc-pose-meta em{font-size:10.5px;font-style:normal;color:var(--wu-muted)}
.wu-sc-log-pose,.wu-sc-log-prop{display:block;margin-top:4px;font-size:10.5px;
  font-style:normal;color:#9fe8c4}
.wu-sc-log-prop{color:#ffc7ec}
.wu-sc-log-item.is-pose{border-left-color:#7dffcf;background:rgba(60,208,138,.07)}
.wu-sc-log-item.is-prop{border-left-color:rgba(255,160,220,.75);background:rgba(255,111,216,.06)}
/* v2.39 结算：体验明细面板 */
.wu-sc-detail{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.wu-sc-detail span{font-size:10.5px;padding:2px 9px;border-radius:999px;
  color:var(--wu-muted);background:rgba(255,255,255,.05);border:1px solid var(--wu-line)}
.wu-sc-detail span.is-key{color:#a9ffd1;border-color:rgba(140,255,190,.35);
  background:rgba(60,208,138,.1)}
.wu-sc-detail span.is-warn{color:#ffd58a;border-color:rgba(255,190,70,.35);
  background:rgba(255,190,70,.1)}
.wu-sc-opt-act{display:inline}
.wu-sc-log-idx{flex-shrink:0;width:18px;height:18px;border-radius:50%;
  display:flex;align-items:center;justify-content:center;
  font-size:10px;font-weight:700;background:rgba(255,255,255,.08);
  color:var(--wu-muted)}
.wu-sc-log-item strong{display:block;color:var(--wu-text);font-size:12px}
/* v2.24 她的即时反应——和「你做了什么」区分开，用粉色斜体 + 左缩进 */
.wu-sc-reaction{margin:3px 0 0;font-size:11.5px;line-height:1.6;
  color:rgba(255,175,232,.92);font-style:italic;
  padding-left:9px;border-left:1px solid rgba(var(--wu-pink-rgb,255,111,216),.4)}
/* v2.25.1 错误提示：不再让「卡住」变成无声黑洞 */
.wu-sc-error{display:flex;align-items:center;gap:12px;flex-wrap:wrap;
  padding:11px 14px;border-radius:var(--wu-radius-sm,12px);
  font-size:12.5px;color:#ffd0d8;
  background:rgba(255,70,100,.12);border:1px solid rgba(255,90,120,.4)}
.wu-sc-error button{padding:4px 12px;border-radius:8px;cursor:pointer;
  border:1px solid rgba(255,120,150,.5);background:rgba(255,90,120,.2);color:#ffe6ec;font-size:11.5px}
.wu-sc-log-item em{font-style:normal;font-size:10.5px;color:var(--wu-muted);
  display:block;margin-top:2px}
.wu-sc-score{display:flex;gap:14px;flex-wrap:wrap;padding:10px 0;
  font-size:11px;color:var(--wu-muted);font-variant-numeric:tabular-nums}
/* v2.39 姿势总结：结算里那句话说清「姿势换得准不准」 */
.wu-sc-pose-bonus{margin:8px 0 0;font-size:11.5px;line-height:1.65;
  color:#a9ffd1;padding-left:9px;border-left:2px solid rgba(140,255,190,.45)}
/* v2.40 氛围条 + 转折插叙 + 转折反馈 */
.wu-sc-mood{display:flex;align-items:center;gap:10px;flex-wrap:wrap;
  padding:9px 13px;margin:10px 0;border-radius:var(--wu-radius-sm,12px);
  background:rgba(120,180,255,.09);border:1px solid rgba(120,180,255,.28)}
.wu-sc-mood-badge{font-size:11px;font-weight:700;padding:3px 10px;border-radius:999px;
  color:#bfe0ff;background:rgba(90,150,230,.2);border:1px solid rgba(120,180,255,.4)}
.wu-sc-mood em{font-size:11.5px;color:var(--wu-muted);font-style:italic}
.wu-sc-mood.is-urgent,.wu-sc-mood.is-edge{background:rgba(255,110,120,.09);
  border-color:rgba(255,110,120,.3)}
.wu-sc-mood.is-urgent .wu-sc-mood-badge,.wu-sc-mood.is-edge .wu-sc-mood-badge{
  color:#ffc0c6;background:rgba(255,110,120,.18);border-color:rgba(255,110,120,.42)}
.wu-sc-mood.is-playful{background:rgba(255,170,90,.09);border-color:rgba(255,170,90,.3)}
.wu-sc-twist{display:flex;flex-direction:column;gap:8px;margin:10px 0;padding:11px 14px;
  border-radius:var(--wu-radius-sm,12px);
  background:rgba(255,205,90,.1);border:1px dashed rgba(255,205,90,.4);
  animation:wu-sc-twist-in .4s ease-out}
@keyframes wu-sc-twist-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.wu-sc-twist-line{display:flex;flex-direction:column;gap:4px}
.wu-sc-twist-tag{font-size:10.5px;font-weight:700;color:#ffdc8a;letter-spacing:.5px}
.wu-sc-twist-line p{margin:0;font-size:12.5px;line-height:1.7;
  color:#ffe9b8;font-style:italic}
.wu-sc-twist-line small{font-size:10.5px;color:rgba(255,220,150,.72)}
.wu-sc-log-twist{display:block;margin-top:4px;font-size:10.5px;
  font-style:normal;color:#ffdc8a}
.wu-sc-hist-mood{font-size:10px;padding:1px 8px;border-radius:999px;
  color:#bfe0ff;background:rgba(90,150,230,.18);border:1px solid rgba(120,180,255,.38)}
/* ============ v2.43 模型与网关 ============ */
.wu-mp-now{display:flex;align-items:center;gap:10px;flex-wrap:wrap;
  padding:12px 14px;margin-bottom:12px;border-radius:var(--wu-radius-sm,12px);
  background:rgba(90,150,230,.1);border:1px solid rgba(120,180,255,.3)}
.wu-mp-now strong{font-size:14px;color:#dff0ff}
.wu-mp-now-meta{font-size:11px;color:var(--wu-muted)}
.wu-mp-now-model{font-size:11px;padding:2px 9px;border-radius:999px;
  color:#bfe0ff;background:rgba(90,150,230,.2);border:1px solid rgba(120,180,255,.36)}
.wu-mp-templates{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.wu-mp-tpl{font-size:11.5px;padding:5px 12px;border-radius:999px;cursor:pointer;
  color:var(--wu-text);background:rgba(255,255,255,.05);border:1px solid var(--wu-line);
  transition:border-color .14s,background .14s}
.wu-mp-tpl:hover{border-color:rgba(var(--wu-pink-rgb,255,111,216),.5);
  background:rgba(var(--wu-pink-rgb,255,111,216),.1)}
.wu-mp-list{display:flex;flex-direction:column;gap:9px;margin-bottom:12px}
.wu-mp-item{display:flex;align-items:center;gap:12px;flex-wrap:wrap;
  padding:11px 13px;border-radius:var(--wu-radius-sm,12px);
  background:rgba(255,255,255,.03);border:1px solid var(--wu-line)}
.wu-mp-item.is-active{border-color:rgba(140,255,190,.45);
  background:rgba(60,208,138,.08)}
.wu-mp-item-main{flex:1;min-width:200px}
.wu-mp-item-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:4px}
.wu-mp-item-head b{font-size:13px;color:var(--wu-text)}
.wu-mp-badge{font-size:10px;padding:1px 7px;border-radius:999px;
  color:var(--wu-muted);background:rgba(255,255,255,.06);border:1px solid var(--wu-line)}
.wu-mp-badge.is-on{color:#a9ffd1;background:rgba(60,208,138,.18);
  border-color:rgba(140,255,190,.45)}
.wu-mp-item-meta{display:flex;gap:12px;flex-wrap:wrap;font-size:10.5px;color:var(--wu-muted)}
.wu-mp-item-actions{display:flex;gap:6px;flex-wrap:wrap}
.wu-mp-act{font-size:11px;padding:4px 11px;border-radius:8px;cursor:pointer;
  color:var(--wu-text);background:rgba(255,255,255,.05);border:1px solid var(--wu-line);
  transition:border-color .14s,background .14s}
.wu-mp-act:hover:not(:disabled){border-color:rgba(120,180,255,.5);background:rgba(90,150,230,.12)}
.wu-mp-act:disabled{opacity:.45;cursor:not-allowed}
.wu-mp-act.is-danger:hover:not(:disabled){border-color:rgba(255,90,120,.55);
  background:rgba(255,90,120,.12);color:#ffd0d8}
.wu-mp-msg{padding:9px 13px;margin:10px 0;border-radius:var(--wu-radius-sm,12px);
  font-size:12px;line-height:1.6}
.wu-mp-msg.is-ok{color:#a9ffd1;background:rgba(60,208,138,.12);
  border:1px solid rgba(140,255,190,.35)}
.wu-mp-msg.is-err{color:#ffd0d8;background:rgba(255,70,100,.12);
  border:1px solid rgba(255,90,120,.4)}


/* ============ v2.27 道具 / 服饰 ============ */.wu-props-msg{padding:10px 14px;border-radius:var(--wu-radius-sm,12px);
  font-size:12.5px;color:#ffd9f2;background:rgba(var(--wu-pink-rgb,255,111,216),.13);
  border:1px solid rgba(var(--wu-pink-rgb,255,111,216),.35);animation:wu-toast-in .3s ease-out}
.wu-props-equipped{display:flex;flex-wrap:wrap;gap:8px}
.wu-prop-chip{display:inline-flex;align-items:center;gap:4px;padding:5px 12px;
  border-radius:999px;cursor:pointer;font-size:12px;color:#ffe6f7;
  background:linear-gradient(135deg,rgba(var(--wu-pink-rgb,255,111,216),.3),rgba(160,107,255,.22));
  border:1px solid rgba(var(--wu-pink-rgb,255,111,216),.5)}
.wu-prop-chip span{opacity:.7;font-weight:700}
.wu-prop-chip:hover{filter:brightness(1.15)}
.wu-props-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}
/* v2.34 去掉道具图片，改纯文字卡；场景标签用小胶囊展示 */
.wu-prop-tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:2px}
.wu-prop-tagchip{font-size:10px;padding:1px 7px;border-radius:999px;
  color:rgba(200,215,255,.85);background:rgba(120,150,255,.14);
  border:1px solid rgba(120,150,255,.28)}
/* v2.34 222 件规模：搜索条 + 组合分析 */
.wu-props-search{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.wu-props-input{flex:1 1 240px;min-width:180px;padding:9px 13px;border-radius:10px;
  font-size:12.5px;color:var(--wu-white);background:rgba(255,255,255,.05);
  border:1px solid var(--wu-line);outline:none}
.wu-props-input:focus{border-color:rgba(var(--wu-pink-rgb,255,111,216),.55);
  background:rgba(var(--wu-pink-rgb,255,111,216),.07)}
.wu-props-only{display:inline-flex;align-items:center;gap:6px;font-size:12px;
  color:var(--wu-muted);cursor:pointer;user-select:none;white-space:nowrap}
.wu-combo-box{display:flex;flex-direction:column;gap:8px}
.wu-combo-item{padding:9px 13px;border-radius:10px;border-left:3px solid transparent}
.wu-combo-item strong{display:block;font-size:12.5px;margin-bottom:3px}
.wu-combo-item p{margin:0;font-size:11.5px;line-height:1.65;color:var(--wu-muted)}
.wu-combo-item.is-syn{background:rgba(80,220,160,.09);border-left-color:rgba(80,220,160,.7)}
.wu-combo-item.is-syn strong{color:#7fe6b8}
.wu-combo-item.is-con{background:rgba(255,120,80,.1);border-left-color:rgba(255,120,80,.75)}
.wu-combo-item.is-con strong{color:#ffab8a}
.wu-prop-card{display:flex;flex-direction:column;gap:7px;text-align:left;
  padding:13px 15px;border-radius:var(--wu-radius-sm,12px);cursor:pointer;
  background:rgba(255,255,255,.04);border:1px solid var(--wu-line);
  transition:transform .15s,border-color .15s,background .15s}
.wu-prop-card:hover:not(:disabled){transform:translateY(-3px);
  border-color:rgba(var(--wu-pink-rgb,255,111,216),.5);
  background:rgba(var(--wu-pink-rgb,255,111,216),.08)}
.wu-prop-card.is-on{background:linear-gradient(150deg,rgba(var(--wu-pink-rgb,255,111,216),.18),rgba(160,107,255,.13));
  border-color:rgba(var(--wu-pink-rgb,255,111,216),.65);
  box-shadow:0 0 18px rgba(var(--wu-pink-rgb,255,111,216),.22)}
.wu-prop-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.wu-prop-card-head strong{font-size:13.5px;color:var(--wu-white)}
.wu-prop-tag{font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;
  color:#ffd9f2;background:rgba(var(--wu-pink-rgb,255,111,216),.3)}
.wu-prop-card p{margin:0;font-size:11.5px;line-height:1.6;color:var(--wu-muted)}
.wu-prop-risk{font-style:normal;font-size:10.5px;color:#ffb08a}
.wu-props-help{display:flex;flex-direction:column;gap:6px}
.wu-props-help p{margin:0;font-size:12px;line-height:1.75;color:var(--wu-muted)}

/* ============ v2.22 统一页头 ============ */.wu-page-head{display:flex;align-items:flex-start;justify-content:space-between;
  gap:16px;flex-wrap:wrap;margin-bottom:16px;padding-bottom:12px;
  border-bottom:1px solid var(--wu-line)}
.wu-page-head-main{display:flex;align-items:center;gap:12px;min-width:0}
.wu-page-head-icon{font-size:24px;line-height:1;flex-shrink:0}
.wu-page-head h1{margin:0;font-size:18px;font-weight:750;color:var(--wu-white);
  letter-spacing:.01em}
.wu-page-head p{margin:3px 0 0;font-size:11.5px;color:var(--wu-muted);line-height:1.5}
.wu-page-head-side{display:flex;align-items:center;gap:10px;flex-shrink:0}
.wu-page-head-tip{font-size:11px;color:var(--wu-muted);
  padding:4px 10px;border-radius:999px;
  background:rgba(255,255,255,.05);border:1px solid var(--wu-line)}
@media (max-width:560px){
  .wu-page-head{flex-direction:column;gap:10px}
  .wu-page-head h1{font-size:16px}
}

/* ============ v2.22 常驻面板的说明条 ============ */
/* 抽签/比大小/21点/转盘/骰子/猜拳这 6 个是常驻面板（点 tab 直接显示操作区），
 * 没有「未开局」状态。为了和其他 9 个游戏的 intro 视觉统一，
 * 给它们加一条顶部说明条 —— 不改交互流，只补视觉。 */
.wu-game-resident-hint{display:flex;align-items:center;gap:10px;
  padding:9px 14px;margin-bottom:12px;border-radius:var(--wu-radius-sm,12px);
  background:rgba(var(--wu-violet-rgb,109,77,255),.1);
  border:1px solid rgba(var(--wu-violet-rgb,109,77,255),.28);
  font-size:11.5px;color:var(--wu-muted)}
.wu-game-resident-hint b{font-size:11px;color:var(--wu-pink);font-weight:700;
  flex-shrink:0;padding:2px 8px;border-radius:999px;
  background:rgba(var(--wu-pink-rgb,255,111,216),.16)}

/* ============ v2.21 关系页知识维度 ============ */
.wu-rel-stat b.is-blocked{color:#ffd49a}
.wu-rel-kb-block{display:flex;align-items:flex-start;gap:12px;margin-bottom:14px;
  padding:12px 14px;border-radius:var(--wu-radius-sm,12px);
  background:rgba(255,180,80,.1);border:1px solid rgba(255,180,80,.34)}
.wu-rel-kb-icon{font-size:20px;flex-shrink:0;line-height:1}
.wu-rel-kb-block b{display:block;font-size:12.5px;color:#ffd49a;margin-bottom:3px}
.wu-rel-kb-block p{margin:0;font-size:11.5px;color:var(--wu-muted);line-height:1.6}

/* ============ v2.20 知识贯通 UI ============ */
.wu-kb-scenes{margin-bottom:16px;padding:14px;border-radius:var(--wu-radius-sm,12px);
  background:rgba(var(--wu-violet-rgb,109,77,255),.08);
  border:1px solid rgba(var(--wu-violet-rgb,109,77,255),.24)}
.wu-kb-scenes-head{display:flex;align-items:center;justify-content:space-between;
  padding-bottom:10px;border-bottom:1px solid var(--wu-line);margin-bottom:10px}
.wu-kb-scenes-head b{font-size:13px;color:var(--wu-white)}
.wu-kb-scenes-head span{font-size:11px;color:var(--wu-muted)}
.wu-kb-scene-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.wu-kb-scene{display:flex;flex-direction:column;align-items:flex-start;gap:2px;
  padding:10px 12px;border-radius:10px;cursor:pointer;text-align:left;
  background:rgba(255,255,255,.04);border:1px solid var(--wu-line);
  transition:transform .14s,border-color .14s}
.wu-kb-scene:hover{transform:translateY(-2px);
  border-color:rgba(var(--wu-pink-rgb,255,111,216),.55)}
.wu-kb-scene em{font-style:normal;font-size:15px}
.wu-kb-scene strong{font-size:12px;color:var(--wu-text)}
.wu-kb-scene span{font-size:10.5px;color:var(--wu-pink);font-variant-numeric:tabular-nums}
.wu-kb-scene small{font-size:10px;color:var(--wu-muted);line-height:1.4}
.wu-kb-skill{display:flex;gap:16px;padding-top:10px;margin-top:10px;
  border-top:1px solid var(--wu-line);font-size:11px;color:var(--wu-muted)}
.wu-kb-recs{margin-bottom:16px;padding:14px;border-radius:var(--wu-radius-sm,12px);
  background:rgba(60,208,138,.07);border:1px solid rgba(120,255,180,.22)}
.wu-kb-recs-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.wu-kb-recs-head b{font-size:13px;color:var(--wu-white)}
.wu-kb-recs-head span{font-size:11px;color:#9ff0c0}
.wu-kb-rec{display:flex;align-items:center;gap:12px;width:100%;text-align:left;
  padding:10px 12px;border-radius:10px;cursor:pointer;margin-bottom:6px;
  background:rgba(255,255,255,.04);border:1px solid var(--wu-line);
  transition:transform .14s,border-color .14s}
.wu-kb-rec:hover{transform:translateX(3px);border-color:rgba(120,255,180,.5)}
.wu-kb-rec-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.wu-kb-rec-main strong{font-size:12.5px;color:var(--wu-text)}
.wu-kb-rec-main em{font-style:normal;font-size:10.5px;color:var(--wu-muted);line-height:1.4}
.wu-kb-rec i{flex-shrink:0;font-style:normal;font-size:10.5px;padding:3px 10px;
  border-radius:999px;color:#9ff0c0;background:rgba(60,208,138,.18)}

/* ============ v2.18 恶魔轮盘 / 猜牌 / 博弈论 ============ */
/* 恶魔轮盘 */
.wu-devil-lives{display:flex;justify-content:space-around;padding:10px 0 14px}
.wu-devil-side{display:flex;flex-direction:column;align-items:center;gap:6px}
.wu-devil-side>span{font-size:11.5px;color:var(--wu-muted)}
.wu-devil-hearts{display:flex;gap:5px}
.wu-devil-hearts i{font-style:normal;font-size:18px;transition:color .3s,transform .3s}
.wu-devil-hearts i.is-alive{color:#ff5f7f;text-shadow:0 0 8px rgba(255,80,120,.6)}
.wu-devil-hearts i.is-dead{color:rgba(120,130,160,.3);transform:scale(.82)}
.wu-devil-odds{display:flex;justify-content:center;gap:16px;padding:10px 0;
  border-top:1px solid var(--wu-line);border-bottom:1px solid var(--wu-line)}
.wu-devil-odd{display:flex;flex-direction:column;align-items:center;gap:2px;flex:1}
.wu-devil-odd b{font-size:19px;font-variant-numeric:tabular-nums}
.wu-devil-odd span{font-size:10.5px;color:var(--wu-muted)}
.wu-devil-odd.is-live b{color:#ff7a90}
.wu-devil-odd.is-blank b{color:#9fe8c3}
.wu-devil-gun{display:flex;align-items:center;justify-content:center;
  font-size:44px;padding:24px 0;transition:transform .15s}
.wu-devil-gun.is-live{animation:wuDevilKick .4s cubic-bezier(.2,1.6,.4,1)}
@keyframes wuDevilKick{0%{transform:scale(1)}30%{transform:scale(1.35) rotate(-8deg)}100%{transform:scale(1)}}
.wu-devil-actions{display:flex;gap:12px}
.wu-devil-btn{flex:1;padding:14px;border-radius:var(--wu-radius-sm,12px);cursor:pointer;
  font-size:13.5px;font-weight:700;color:#fff;border:1px solid transparent;
  transition:transform .13s,filter .13s}
.wu-devil-btn:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.15)}
.wu-devil-btn:disabled{opacity:.5;cursor:not-allowed}
.wu-devil-btn.is-self{background:linear-gradient(120deg,#8a3a5a,#c04070);border-color:rgba(255,140,180,.4)}
.wu-devil-btn.is-dealer{background:linear-gradient(120deg,#5a3a8a,#8040c0);border-color:rgba(180,140,255,.4)}
.wu-devil-log{display:flex;flex-direction:column;gap:4px;margin-top:12px;
  max-height:160px;overflow-y:auto}
.wu-devil-log p{margin:0;padding:6px 11px;border-radius:8px;font-size:11.5px;
  color:var(--wu-muted);background:rgba(255,255,255,.04);
  border-left:2px solid rgba(255,110,140,.4)}
/* 猜牌 */
.wu-gc-hints{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-bottom:10px}
.wu-gc-hints-label{font-size:11.5px;color:var(--wu-muted);margin-right:4px}
.wu-gc-hint-btn{padding:6px 14px;border-radius:999px;cursor:pointer;font-size:11.5px;
  color:var(--wu-text);background:rgba(255,255,255,.06);
  border:1px solid var(--wu-line);transition:background .13s}
.wu-gc-hint-btn:hover:not(:disabled){background:rgba(var(--wu-pink-rgb,255,111,216),.2)}
.wu-gc-hint-btn:disabled{opacity:.4;cursor:not-allowed}
.wu-gc-hint-list{display:flex;flex-direction:column;gap:4px;padding:10px 12px;
  border-radius:var(--wu-radius-sm,10px);background:rgba(60,208,138,.08);
  border:1px solid rgba(120,255,180,.25);margin-bottom:12px}
.wu-gc-hint-list p{margin:0;font-size:12px;color:#9ff0c0}
.wu-gc-picker{display:flex;flex-direction:column;gap:8px}
.wu-gc-picker>span{font-size:11px;color:var(--wu-muted)}
.wu-gc-suits{display:flex;gap:8px}
.wu-gc-suit{width:44px;height:44px;border-radius:10px;cursor:pointer;
  font-size:20px;color:var(--wu-text);background:rgba(255,255,255,.06);
  border:1.5px solid var(--wu-line);transition:all .14s}
.wu-gc-suit.is-red{color:#e04a6a}
.wu-gc-suit.is-on{border-color:var(--wu-pink);background:rgba(var(--wu-pink-rgb,255,111,216),.24);
  transform:translateY(-2px)}
.wu-gc-ranks{display:flex;gap:5px;flex-wrap:wrap}
.wu-gc-rank{min-width:36px;height:34px;padding:0 8px;border-radius:8px;cursor:pointer;
  font-size:12px;color:var(--wu-text);background:rgba(255,255,255,.06);
  border:1.5px solid var(--wu-line);transition:all .14s}
.wu-gc-rank.is-on{border-color:var(--wu-pink);
  background:rgba(var(--wu-pink-rgb,255,111,216),.24)}
/* 博弈论 */
.wu-gt-matrix{display:flex;flex-direction:column;gap:4px;margin:12px 0;
  padding:12px;border-radius:var(--wu-radius-sm,12px);
  background:rgba(10,14,42,.4);border:1px solid var(--wu-line)}
.wu-gt-matrix-row{display:grid;grid-template-columns:70px 1fr 1fr;gap:6px;align-items:center}
.wu-gt-matrix-row>span{font-size:11px;color:var(--wu-muted)}
.wu-gt-matrix-row>em{font-style:normal;font-size:12px;text-align:center;
  padding:6px;border-radius:6px;font-variant-numeric:tabular-nums}
.wu-gt-matrix-row>em.is-good{color:#9ff0c0;background:rgba(60,208,138,.16)}
.wu-gt-matrix-row>em.is-bad{color:#ff9ab5;background:rgba(255,90,120,.16)}
.wu-gt-matrix-row>em.is-mid{color:#ffd49a;background:rgba(255,180,80,.14)}
.wu-gt-score{display:flex;align-items:center;justify-content:space-between;
  padding:12px 0;border-bottom:1px solid var(--wu-line)}
.wu-gt-score>div{display:flex;flex-direction:column;align-items:center;gap:2px}
.wu-gt-score span{font-size:11px;color:var(--wu-muted)}
.wu-gt-score b{font-size:22px;color:var(--wu-white);font-variant-numeric:tabular-nums}
.wu-gt-score em{font-style:normal;font-size:11.5px;color:var(--wu-muted)}
.wu-gt-history{display:flex;flex-direction:column;gap:4px;margin:12px 0;
  max-height:180px;overflow-y:auto}
.wu-gt-round{margin:0;padding:6px 11px;border-radius:8px;font-size:11px;
  color:var(--wu-muted);background:rgba(255,255,255,.04);
  border-left:2px solid rgba(150,170,255,.3);font-variant-numeric:tabular-nums}
.wu-gt-round.is-win{border-left-color:#7dffcf;color:#9ff0c0}
.wu-gt-round.is-lose{border-left-color:rgba(255,90,120,.6);color:#ffb0c0}
.wu-gt-actions{display:flex;gap:12px;margin-top:14px}
.wu-gt-btn{flex:1;padding:15px;border-radius:var(--wu-radius-sm,12px);cursor:pointer;
  font-size:13.5px;font-weight:700;color:#fff;border:1px solid transparent;
  transition:transform .13s,filter .13s}
.wu-gt-btn:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.15)}
.wu-gt-btn:disabled{opacity:.5;cursor:not-allowed}
.wu-gt-btn.is-trust{background:linear-gradient(120deg,#2a8a6a,#40c090);border-color:rgba(120,255,200,.4)}
.wu-gt-btn.is-betray{background:linear-gradient(120deg,#8a2a3a,#c04050);border-color:rgba(255,140,160,.4)}

/* v2.17 每日呵护清单 */
.wu-care-list{display:flex;flex-direction:column;gap:9px;margin-top:10px}
.wu-care-item{display:flex;align-items:center;gap:12px;width:100%;text-align:left;
  padding:12px 14px;border-radius:var(--wu-radius-sm,12px);cursor:pointer;
  border:var(--wu-border-w,1px) solid var(--wu-line);
  background:rgba(255,255,255,.04);
  transition:border-color .18s,background .18s,transform .12s}
.wu-care-item:hover:not(:disabled){transform:translateX(3px);border-color:rgba(var(--wu-pink-rgb,255,111,216),.55)}
.wu-care-item.is-done{border-color:rgba(120,255,180,.45);background:rgba(60,200,140,.1)}
.wu-care-item:disabled{opacity:.6;cursor:progress}
.wu-care-check{flex-shrink:0;width:22px;height:22px;border-radius:6px;
  display:flex;align-items:center;justify-content:center;
  font-size:13px;font-weight:800;color:#9ff0c0;
  border:1.5px solid var(--wu-line);background:rgba(0,0,0,.25)}
.wu-care-item.is-done .wu-care-check{border-color:rgba(120,255,180,.7);
  background:rgba(60,200,140,.24)}
.wu-care-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.wu-care-body strong{font-size:13px;color:var(--wu-text);font-weight:650}
.wu-care-item.is-done .wu-care-body strong{color:#9ff0c0;
  text-decoration:line-through;text-decoration-color:rgba(120,255,180,.5)}
.wu-care-body em{font-style:normal;font-size:11px;color:var(--wu-muted);line-height:1.5}
.wu-care-side{flex-shrink:0;font-style:normal;font-size:10px;padding:2px 8px;
  border-radius:999px;letter-spacing:.03em}
.wu-care-side.is-her{color:#ffc0e8;background:rgba(var(--wu-pink-rgb,255,111,216),.16)}
.wu-care-side.is-me{color:#a8d8ff;background:rgba(100,180,255,.16)}
.wu-care-side.is-both{color:#9fe8c3;background:rgba(60,200,140,.16)}

/* v2.17 转盘放大（240 → 340，字不再挤） */
.wu-wheel-svg{width:340px !important;height:340px !important}
@media (max-width:520px){
  .wu-wheel-svg{width:280px !important;height:280px !important}
}

/* v2.18 花色（SVG，颜色跟随父级 color） */
.wu-suit-svg{flex-shrink:0;vertical-align:middle}
.wu-pcard-suit{margin-top:2px}

/* v2.15 玩法说明条 */
.wu-game-rules{display:flex;align-items:center;gap:10px;flex-wrap:wrap;
  padding:9px 14px;border-radius:var(--wu-radius-sm,12px);
  background:rgba(10,14,42,.32);border:1px solid var(--wu-line);
  font-size:11.5px;color:var(--wu-muted)}
.wu-game-rules-tag{padding:2px 9px;border-radius:999px;font-size:10px;
  color:var(--wu-pink);background:rgba(var(--wu-pink-rgb,255,111,216),.16);
  border:1px solid rgba(var(--wu-pink-rgb,255,111,216),.34);
  letter-spacing:.04em;flex-shrink:0}
.wu-game-rules em{font-style:normal;opacity:.9}
.wu-game-rules em + em::before{content:'·';margin-right:10px;opacity:.4}

/* v2.15 转盘（SVG 版，带文字） */
.wu-wheel-wrap{display:flex;justify-content:center;padding:16px 0}
.wu-wheel-svg{
  width:240px;height:240px;
  filter:drop-shadow(0 0 16px rgba(var(--wu-violet-rgb,109,77,255),.4));
  transition:transform 1.6s cubic-bezier(.2,.9,.15,1)}
.wu-wheel-svg.is-spinning{animation:wuWheelSpin 1.6s cubic-bezier(.2,.9,.15,1)}
@keyframes wuWheelSpin{from{transform:rotate(0)}to{transform:rotate(1800deg)}}
.wu-wheel-svg svg{width:100%;height:100%;display:block}
.wu-wheel-svg text{user-select:none;pointer-events:none}
/* 骰子 */
.wu-dice-table{display:flex;align-items:center;justify-content:center;gap:20px;
  flex-wrap:wrap;padding:16px 0}
.wu-dice-side{display:flex;flex-direction:column;align-items:center;gap:8px}
.wu-dice-side>span{font-size:11.5px;color:var(--wu-muted)}
.wu-dice-side>em{font-style:normal;font-size:11.5px;color:var(--wu-muted);
  font-variant-numeric:tabular-nums}
.wu-dice-row{display:flex;gap:8px}
.wu-die{width:56px;height:56px;border-radius:10px;display:flex;
  align-items:center;justify-content:center;
  background:linear-gradient(155deg,#f8f6ff,#ded8f0);
  border:1px solid rgba(180,170,220,.6);
  color:#2a2438;
  box-shadow:0 6px 18px rgba(10,5,30,.44);
  transition:transform .2s}
.wu-die.is-rolling{animation:wuDieRoll .35s linear infinite}
@keyframes wuDieRoll{0%{transform:rotate(0) scale(1)}
  50%{transform:rotate(180deg) scale(.94)}
  100%{transform:rotate(360deg) scale(1)}}
.wu-die-grid{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);
  gap:3px;width:38px;height:38px;padding:2px}
.wu-die-grid i{width:8px;height:8px;border-radius:50%;background:transparent}
.wu-die-grid i.on{background:#2a2438}
.wu-dice-reason{flex-basis:100%;text-align:center;margin:8px 0 0;
  font-size:12px;color:var(--wu-muted)}
/* 猜拳 */
.wu-rps{display:flex;flex-direction:column;gap:14px;align-items:center}
.wu-rps-score{display:flex;align-items:center;gap:10px;font-size:17px;font-weight:700;
  color:var(--wu-white)}
.wu-rps-score em{font-style:normal;color:var(--wu-muted);font-size:13px}
.wu-rps-btns{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.wu-rps-btn{padding:13px 22px;border-radius:var(--wu-radius-sm,12px);cursor:pointer;
  font-size:14px;font-weight:650;color:var(--wu-text);
  border:var(--wu-border-w,1px) solid var(--wu-line);
  background:rgba(255,255,255,.06);transition:transform .12s,border-color .12s}
.wu-rps-btn:hover:not(:disabled){transform:translateY(-2px);border-color:var(--wu-pink)}
.wu-rps-btn:disabled{opacity:.5;cursor:not-allowed}
.wu-rps-log{display:flex;flex-direction:column;gap:5px;margin-top:12px;width:100%}
.wu-rps-round{margin:0;font-size:11.5px;color:var(--wu-muted);padding:6px 11px;
  border-radius:8px;background:rgba(255,255,255,.04);
  border-left:2px solid rgba(150,170,255,.3);font-variant-numeric:tabular-nums}
.wu-rps-round.is-win{border-left-color:#7dffcf;color:#9ff0c0}
.wu-rps-round.is-lose{border-left-color:rgba(255,110,140,.6);color:#ffb0c0}

/* ============ v2.21 游戏 UI 统一层（纯追加，不改旧规则） ============ */
/* 1. 「再玩一次」幽灵按钮 —— 比 wu-game-go 低调，hover 上浮 */
.wu-game-again{display:inline-flex;align-items:center;justify-content:center;gap:7px;
  width:100%;min-height:40px;padding:11px 22px;margin-top:2px;
  border-radius:var(--wu-radius-sm,13px);cursor:pointer;
  font-size:13px;font-weight:600;letter-spacing:.02em;
  color:var(--wu-text,#e8e0ff);
  background:rgba(255,255,255,.045);
  border:var(--wu-border-w,1px) solid var(--wu-line,rgba(150,175,255,.22));
  transition:transform .15s,border-color .15s,background .15s,color .15s}
.wu-game-again:hover:not(:disabled){transform:translateY(-2px);
  color:var(--wu-white,#fff);
  border-color:rgba(var(--wu-pink-rgb,255,111,216),.55);
  background:rgba(var(--wu-pink-rgb,255,111,216),.14);
  box-shadow:0 6px 18px rgba(var(--wu-violet-rgb,109,77,255),.22)}
.wu-game-again:active:not(:disabled){transform:translateY(0) scale(.985)}
.wu-game-again:disabled{opacity:.45;cursor:not-allowed;transform:none;box-shadow:none}

/* 2. busy 容器 —— 轻微透明度变化 + 禁点，不动布局 */
.wu-game-busy{opacity:.72;transition:opacity .24s ease;pointer-events:none}
.wu-game-panel{position:relative}
/* busy 时按钮文字用省略号，静态 char 不跳动 */
.wu-game-go:disabled,.wu-game-again:disabled,.wu-game-start:disabled{
  opacity:.5;cursor:not-allowed}

/* 3. 空态引导块 —— 主引导 / 补充 / 开始按钮 */
.wu-game-intro{display:flex;flex-direction:column;gap:10px;padding:20px 18px;
  border-radius:var(--wu-radius-sm,14px);
  background:rgba(10,14,42,.28);
  border:1px solid rgba(var(--wu-blue-rgb,90,120,220),.16)}
.wu-game-intro-main{margin:0;font-size:14px;line-height:1.6;font-weight:650;color:var(--wu-white,#fff)}
.wu-game-intro-sub{margin:0;font-size:12px;line-height:1.68;color:var(--wu-muted,#9a94b8)}
.wu-game-intro .wu-game-start,
.wu-game-start{display:inline-flex;align-items:center;justify-content:center;
  width:100%;min-height:44px;padding:13px 22px;margin-top:4px;
  border-radius:var(--wu-radius-sm,13px);cursor:pointer;
  font-size:13.5px;font-weight:600;color:var(--wu-white,#fff);
  background:linear-gradient(120deg,var(--wu-violet,#5b4fc0),var(--wu-purple,#a06bff) 58%,var(--wu-pink,#ff6fd8));
  border:1px solid rgba(200,160,255,.44);
  box-shadow:0 6px 20px rgba(120,60,200,.3);
  transition:transform .14s,filter .14s}
.wu-game-start:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.12)}
.wu-game-start:active:not(:disabled){transform:translateY(0) scale(.99)}
.wu-game-start:disabled{opacity:.5;cursor:not-allowed;filter:grayscale(.2);transform:none}

/* 4. 结算卡补齐 —— head / body / kb 引用块 */
.wu-settle{position:relative}
.wu-settle-head{gap:10px;flex-wrap:wrap}
.wu-settle-head b{font-size:14.5px;line-height:1.35}
.wu-settle-head em{flex-shrink:0;padding:2px 9px;border-radius:999px;
  background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.09);
  font-variant-numeric:tabular-nums}
.wu-settle-body{display:flex;flex-direction:column;gap:5px}
.wu-settle-body strong{line-height:1.4}
/* win/lose 配色统一（浅色兜底，不覆盖已有渐变） */
.wu-settle.is-win .wu-settle-head b{color:#b6ffd8}
.wu-settle.is-lose .wu-settle-head b{color:#ffc0c8}
.wu-settle.is-win .wu-settle-head em{color:#9ff0c0;
  background:rgba(60,208,138,.16);border-color:rgba(120,255,180,.3)}
.wu-settle.is-lose .wu-settle-head em{color:#ff9ab5;
  background:rgba(255,110,140,.16);border-color:rgba(255,110,140,.3)}
/* 相关知识引用 */
.wu-settle-kb{display:flex;align-items:flex-start;gap:8px;margin-top:10px;
  padding:9px 12px;border-radius:var(--wu-radius-sm,11px);
  font-size:11.5px;line-height:1.6;color:#b6ffd8;
  background:rgba(60,208,138,.1);
  border:1px solid rgba(120,255,180,.26);
  border-left:3px solid rgba(120,255,180,.6)}
.wu-settle-kb b{font-weight:700;color:#9ff0c0;flex-shrink:0}
.wu-settle-kb span{color:#cfe9dd;opacity:.9}
/* v2.24 她的即时态度——粉色气泡，和知识引用区分开 */
.wu-settle-attitude{margin:8px 0 0 !important;padding:9px 12px;
  border-radius:var(--wu-radius-sm,11px);font-size:12.5px !important;
  font-style:italic;color:#ffc9ec !important;line-height:1.65 !important;
  background:rgba(var(--wu-pink-rgb,255,111,216),.1);
  border-left:3px solid rgba(var(--wu-pink-rgb,255,111,216),.65)}

/* 5. 键盘提示（数字键快捷 / Enter 提交） */.wu-game-hintkeys{display:flex;align-items:center;gap:8px;flex-wrap:wrap;
  font-size:10.5px;color:var(--wu-muted,#9a94b8);opacity:.82}
.wu-game-kbd{display:inline-flex;align-items:center;justify-content:center;
  min-width:20px;height:19px;padding:0 6px;border-radius:5px;
  font-size:10.5px;font-weight:700;font-family:inherit;
  color:var(--wu-text,#e8e0ff);
  background:rgba(255,255,255,.08);
  border:1px solid rgba(255,255,255,.14);
  border-bottom-width:2px}

/* 6. 移动端可点性兜底（>=36px） */
@media (max-width:560px){
  .wu-game-tab{min-height:36px}
  .wu-game-go,.wu-game-again,.wu-game-start{min-height:44px}
  .wu-c4-colbtn{min-height:30px}
  .wu-gc-rank{min-height:36px}
  .wu-rps-btn{min-height:40px}
  .wu-devil-btn,.wu-gt-btn{min-height:44px}
}
/* ============ v2.21 结束 ============ */

/* ============ v2.10 任务页 ============ */
.wu-quests{display:flex;flex-direction:column;gap:14px}
.wu-quest-hero{display:flex;align-items:center;justify-content:space-between;gap:16px;
  padding:18px 22px;border-radius:var(--wu-radius,18px);
  border:var(--wu-border-w,1px) solid var(--wu-line);
  background:linear-gradient(135deg,rgba(var(--wu-violet-rgb,109,77,255),.2),rgba(var(--wu-cyan-rgb,62,232,255),.12))}
.wu-quest-token{display:flex;flex-direction:column;gap:2px}
.wu-quest-token span{font-size:11px;color:var(--wu-muted)}
.wu-quest-token b{font-size:26px;color:var(--wu-pink);font-variant-numeric:tabular-nums}
.wu-quest-claim{padding:10px 24px;border-radius:var(--wu-radius-sm,12px);cursor:pointer;
  font-size:13px;font-weight:700;color:#fff;
  background:var(--wu-accent-grad,linear-gradient(120deg,#6d4dff,#ff6fd8));
  border:var(--wu-border-w,1px) solid rgba(220,180,255,.5);
  box-shadow:0 4px 16px rgba(var(--wu-violet-rgb,109,77,255),.4)}
.wu-quest-claim:hover:not(:disabled){filter:brightness(1.14);transform:translateY(-1px)}
.wu-quest-claim:disabled{opacity:.5;cursor:not-allowed}
.wu-quest-doneall{font-size:12.5px;color:var(--wu-muted)}
.wu-quest-msg{margin:0;padding:9px 14px;border-radius:var(--wu-radius-sm,12px);font-size:12.5px;
  color:var(--wu-text);background:rgba(var(--wu-pink-rgb,255,111,216),.14);
  border:var(--wu-border-w,1px) solid rgba(var(--wu-pink-rgb,255,111,216),.4)}
/* 任务项 */
.wu-quest-list{display:flex;flex-direction:column;gap:10px;margin-top:10px}
.wu-quest-item{padding:13px 15px;border-radius:var(--wu-radius-sm,12px);
  border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(255,255,255,.04);
  transition:border-color .2s,background .2s}
.wu-quest-item.is-done{border-color:rgba(120,255,180,.5);background:rgba(60,180,120,.09)}
.wu-quest-item.is-claimed{opacity:.55}
.wu-quest-item-head{display:flex;align-items:center;gap:9px;margin-bottom:6px}
.wu-quest-item-head strong{flex:1;font-size:13.5px;color:var(--wu-text)}
.wu-quest-item-head em{font-style:normal;font-size:11.5px;color:var(--wu-pink);font-weight:650}
.wu-quest-kind{font-size:10px;padding:2px 9px;border-radius:999px;letter-spacing:.04em}
.wu-quest-kind.kind-restraint{color:#ffb0c8;background:rgba(255,110,140,.18)}
.wu-quest-kind.kind-intimacy{color:#ffc0e8;background:rgba(255,111,216,.18)}
.wu-quest-kind.kind-care{color:#9fe8c3;background:rgba(60,200,140,.18)}
.wu-quest-kind.kind-explore{color:#a8d8ff;background:rgba(100,180,255,.18)}
.wu-quest-hint{margin:0 0 8px;font-size:11.5px;color:var(--wu-muted);line-height:1.55}
.wu-quest-bar{height:6px;border-radius:999px;overflow:hidden;background:rgba(0,0,0,.3);margin-bottom:6px}
.wu-quest-bar i{display:block;height:100%;border-radius:999px;
  background:linear-gradient(90deg,var(--wu-violet,#6d4dff),var(--wu-pink,#ff6fd8));
  transition:width .5s cubic-bezier(.3,1,.4,1)}
.wu-quest-item.is-done .wu-quest-bar i{background:linear-gradient(90deg,#3cd08a,#9fe8c3)}
.wu-quest-meta{display:flex;justify-content:space-between;font-size:11px;color:var(--wu-muted);
  font-variant-numeric:tabular-nums}
/* 商店 */
.wu-shop-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:10px}
.wu-shop-item{display:flex;flex-direction:column;gap:4px;padding:13px 14px;text-align:left;
  border-radius:var(--wu-radius-sm,12px);cursor:pointer;
  border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(255,255,255,.05);
  transition:transform .14s,border-color .14s}
.wu-shop-item:hover:not(:disabled){transform:translateY(-2px);border-color:var(--wu-pink)}
.wu-shop-item:disabled{opacity:.45;cursor:not-allowed}
.wu-shop-item b{font-size:13px;color:var(--wu-text)}
.wu-shop-item em{font-style:normal;font-size:11.5px;color:var(--wu-pink);font-weight:650}
.wu-shop-item p{margin:2px 0 0;font-size:11px;color:var(--wu-muted);line-height:1.5}
.wu-shop-item.is-poor{border-style:dashed}

/* ============ v2.10 关系页 ============ */
.wu-relation{display:flex;flex-direction:column;gap:14px}
.wu-rel-hero{display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;
  padding:20px 22px;border-radius:var(--wu-radius,18px);
  border:var(--wu-border-w,1px) solid var(--wu-line);
  background:linear-gradient(135deg,rgba(var(--wu-violet-rgb,109,77,255),.2),rgba(var(--wu-pink-rgb,255,111,216),.13))}
.wu-rel-stage-order{font-size:11px;color:var(--wu-muted);letter-spacing:.08em}
.wu-rel-stage-name h2{font-size:22px;font-weight:750;color:var(--wu-white);margin-top:4px}
.wu-rel-stage-name p{margin-top:6px;font-size:12.5px;color:var(--wu-muted)}
.wu-rel-hero-right{display:flex;gap:18px}
.wu-rel-stat{display:flex;flex-direction:column;align-items:center;gap:2px}
.wu-rel-stat span{font-size:10.5px;color:var(--wu-muted)}
.wu-rel-stat b{font-size:20px;color:var(--wu-pink);font-variant-numeric:tabular-nums}
/* 进度 */
.wu-rel-progress{display:flex;flex-direction:column;gap:8px}
.wu-rel-bar{height:8px;border-radius:999px;overflow:hidden;background:rgba(0,0,0,.32)}
.wu-rel-bar i{display:block;height:100%;border-radius:999px;
  background:linear-gradient(90deg,var(--wu-violet,#6d4dff),var(--wu-pink,#ff6fd8));
  transition:width .5s cubic-bezier(.3,1,.4,1)}
.wu-rel-progress-meta{display:flex;justify-content:space-between;font-size:11.5px;color:var(--wu-muted)}
/* 阶梯 */
.wu-rel-ladder{display:flex;flex-direction:column;gap:8px}
.wu-rel-step{display:flex;align-items:center;gap:11px;padding:10px 13px;
  border-radius:var(--wu-radius-sm,12px);border:var(--wu-border-w,1px) solid var(--wu-line);
  background:rgba(255,255,255,.03);opacity:.5}
.wu-rel-step.is-reached{opacity:1;background:rgba(255,255,255,.06)}
.wu-rel-step.is-current{border-color:var(--wu-pink);
  box-shadow:0 0 0 1px var(--wu-pink) inset;
  background:linear-gradient(100deg,rgba(var(--wu-pink-rgb,255,111,216),.16),transparent)}
.wu-rel-step-dot{font-size:13px;color:var(--wu-pink);flex-shrink:0}
.wu-rel-step.is-reached .wu-rel-step-dot{color:#7dffcf}
.wu-rel-step-body{display:flex;flex-direction:column;gap:2px}
.wu-rel-step-body strong{font-size:13px;color:var(--wu-text)}
.wu-rel-step-body em{font-style:normal;font-size:10.5px;color:var(--wu-muted)}
/* 称呼 */
.wu-rel-calls{display:flex;gap:22px;flex-wrap:wrap;margin-bottom:10px}
.wu-rel-call-block{display:flex;flex-direction:column;gap:6px}
.wu-rel-call-block > span{font-size:11px;color:var(--wu-muted)}
.wu-rel-call-block > div{display:flex;gap:6px;flex-wrap:wrap}
.wu-rel-call-chip{font-style:normal;padding:4px 12px;border-radius:999px;font-size:12px;
  color:var(--wu-text);border:var(--wu-border-w,1px) solid var(--wu-line);
  background:rgba(255,255,255,.05)}
/* 解锁 */
.wu-rel-unlocks{display:flex;flex-wrap:wrap;gap:7px}
.wu-rel-unlock{padding:5px 13px;border-radius:999px;font-size:11.5px;color:var(--wu-text);
  border:var(--wu-border-w,1px) solid rgba(var(--wu-pink-rgb,255,111,216),.4);
  background:rgba(var(--wu-pink-rgb,255,111,216),.1)}
/* 姿势分类 */
.wu-rel-poses{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:9px;margin-top:10px}
.wu-rel-posecat{display:flex;flex-direction:column;align-items:center;gap:4px;
  padding:13px 10px;border-radius:var(--wu-radius-sm,12px);
  border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(255,255,255,.04)}
.wu-rel-posecat.is-locked{opacity:.45;filter:grayscale(1)}
.wu-rel-posecat span{font-size:17px}
.wu-rel-posecat b{font-size:12px;color:var(--wu-text)}
.wu-rel-posecat em{font-style:normal;font-size:10.5px;color:var(--wu-muted)}

/* ============ v2.9 应用/取消条 ============ */
.wu-ap-actionbar{display:flex;align-items:center;gap:12px;
  padding:12px 16px;border-radius:var(--wu-radius,18px);
  border:var(--wu-border-w,1px) solid rgba(var(--wu-pink-rgb,255,111,216),.55);
  background:linear-gradient(100deg,rgba(var(--wu-pink-rgb,255,111,216),.18),rgba(var(--wu-violet-rgb,109,77,255),.14))}
.wu-ap-actionbar > span{flex:1;font-size:12.5px;color:var(--wu-text)}
.wu-ap-btn-ghost{padding:8px 18px;border-radius:var(--wu-radius-sm,12px);cursor:pointer;
  font-size:12.5px;color:var(--wu-text);background:rgba(255,255,255,.06);
  border:var(--wu-border-w,1px) solid var(--wu-line)}
.wu-ap-btn-ghost:hover{background:rgba(255,255,255,.12)}
.wu-ap-btn-apply{padding:8px 22px;border-radius:var(--wu-radius-sm,12px);cursor:pointer;
  font-size:12.5px;font-weight:700;color:#fff;
  background:var(--wu-accent-grad,linear-gradient(120deg,#6d4dff,#ff6fd8));
  border:var(--wu-border-w,1px) solid rgba(220,180,255,.5);
  box-shadow:0 4px 14px rgba(var(--wu-violet-rgb,109,77,255),.35)}
.wu-ap-btn-apply:hover{filter:brightness(1.15);transform:translateY(-1px)}
.wu-ap-hero-badge em.is-dirty{color:var(--wu-pink);font-weight:650}
/* 字体下拉 */
.wu-palette-select{flex:1;min-width:0;padding:7px 10px;border-radius:8px;cursor:pointer;
  font-size:12px;color:var(--wu-text);background:rgba(10,14,42,.5);
  border:var(--wu-border-w,1px) solid var(--wu-line)}
.wu-palette-select option{background:#1a1a2e;color:#eef3ff}
/* 预览里的正文 */
.wu-ap-pv-text{font-size:13px;color:var(--wu-text);line-height:1.6;align-self:center}
/* 预览块用草稿变量，字体也要跟着变 */
.wu-ap-preview{
  font-family:var(--wu-font,inherit);
  font-size:var(--wu-font-size,14px);
  display:flex;flex-direction:column;gap:11px}

.wu-ap-pv-card{padding:14px 16px;border-radius:var(--wu-radius,18px);
  border:var(--wu-border-w,1px) solid var(--wu-line);
  background:var(--wu-card-bg,rgba(42,52,120,.5));
  box-shadow:var(--wu-shadow,none)}
.wu-ap-pv-card b{font-size:13px;color:var(--wu-white)}
.wu-ap-pv-card p{margin-top:5px;font-size:12px;color:var(--wu-muted);line-height:1.6}
.wu-ap-pv-row{display:flex;gap:9px}
.wu-ap-pv-btn,.wu-ap-pv-btn2{
  padding:9px 18px;font-size:12.5px;font-weight:650;cursor:pointer;
  border-radius:var(--wu-radius-sm,12px);
  border:var(--wu-border-w,1px) solid var(--wu-line)}
.wu-ap-pv-btn{color:var(--wu-white,#fff);background:var(--wu-accent-grad,linear-gradient(120deg,var(--wu-violet,#6d4dff),var(--wu-pink,#ff6fd8)));
  border-color:rgba(220,180,255,.4)}
.wu-ap-pv-btn2{color:var(--wu-text);background:rgba(255,255,255,.06)}
.wu-ap-pv-chip{display:inline-block;align-self:flex-start;padding:5px 12px;
  font-size:11.5px;border-radius:999px;color:var(--wu-text);
  border:var(--wu-border-w,1px) solid var(--wu-line);
  background:rgba(255,255,255,.05)}
/* 窄屏 */
@media (max-width:760px){
  .wu-ap-hero{flex-direction:column;align-items:flex-start;gap:10px}
  .wu-ap-hero-badge{align-items:flex-start}
}

/* ============ v2.8 赛璐璐（三渲二）增强 ============
 * 鸣潮 / 卡拉彼丘这两套是「三渲二」风格 —— 赛璐璐动画的硬边质感：
 *   · 硬边阴影（不用大范围模糊，用偏移的实色阴影做分层）
 *   · 实色描边（不是半透明细线）
 *   · 去掉所有渐变柔光
 * 用 data-theme 属性精准命中，不影响紫调主题。 */
.wu-root[data-theme="wuthering"] .wu-card,
.wu-root[data-theme="calabiyau"] .wu-card{
  /* 赛璐璐：右下两层硬阴影，模拟动画描边+投影 */
  box-shadow:
    0 2px 0 rgba(0,0,0,.42),
    0 4px 0 rgba(0,0,0,.22),
    0 10px 24px rgba(0,0,0,.38) !important;
  transition:none !important;
}
.wu-root[data-theme="wuthering"] .wu-card > .wu-card-head h2,
.wu-root[data-theme="calabiyau"] .wu-card > .wu-card-head h2{
  font-weight:800;letter-spacing:.04em}
/* 赛璐璐：所有圆角按钮变硬边 */
.wu-root[data-theme="wuthering"] button,
.wu-root[data-theme="calabiyau"] button{
  border-radius:2px !important;
  transition:transform .06s steps(2),filter .06s steps(2) !important}
/* 赛璐璐：去掉柔光，改成硬色块 */
.wu-root[data-theme="wuthering"] .wu-chip,
.wu-root[data-theme="calabiyau"] .wu-chip{
  backdrop-filter:none !important;-webkit-backdrop-filter:none !important;
  border-radius:2px !important}
/* 赛璐璐：导航项硬边 + 选中时整块反色 */
.wu-root[data-theme="wuthering"] .wu-nav-item,
.wu-root[data-theme="calabiyau"] .wu-nav-item{
  border-radius:2px !important;
  border-width:2px !important;
  transition:none !important}
.wu-root[data-theme="wuthering"] .wu-nav-item.is-active,
.wu-root[data-theme="calabiyau"] .wu-nav-item.is-active{
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}
/* 赛璐璐：进度条硬边 */
.wu-root[data-theme="wuthering"] .wu-meter-fill,
.wu-root[data-theme="calabiyau"] .wu-meter-fill,
.wu-root[data-theme="wuthering"] .wu-vital-bar,
.wu-root[data-theme="calabiyau"] .wu-vital-bar{
  border-radius:0 !important;
  box-shadow:none !important}
/* 赛璐璐：分隔条变实线 */
.wu-root[data-theme="wuthering"] .wu-splitter::after,
.wu-root[data-theme="calabiyau"] .wu-splitter::after{
  border-radius:0;width:2px}

/* ============ v2.8 外观：设置页调色盘 ============ */
.wu-appearance{display:flex;flex-direction:column;gap:16px}
.wu-theme-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.wu-theme-card{
  position:relative;display:flex;flex-direction:column;gap:7px;
  padding:13px 14px;border-radius:var(--wu-radius-sm,12px);cursor:pointer;
  border:var(--wu-border-w,1px) solid var(--wu-line);
  background:rgba(255,255,255,.04);
  transition:transform .14s,border-color .14s,box-shadow .14s;text-align:left}
.wu-theme-card:hover{transform:translateY(-2px);border-color:rgba(var(--wu-pink-rgb),.6)}
.wu-theme-card.is-on{
  border-color:var(--wu-pink);
  box-shadow:0 0 0 1px var(--wu-pink) inset,0 6px 18px rgba(var(--wu-pink-rgb),.28)}
.wu-theme-card strong{font-size:13px;color:var(--wu-text)}
.wu-theme-card em{font-size:11px;font-style:normal;color:var(--wu-muted);line-height:1.5}
.wu-theme-swatch{display:flex;gap:5px;margin-top:2px}
.wu-theme-swatch i{width:16px;height:16px;border-radius:3px;display:block;
  border:1px solid rgba(255,255,255,.24)}
.wu-theme-check{
  position:absolute;top:9px;right:10px;font-size:11px;font-weight:800;
  color:var(--wu-pink)}
/* 调色盘 */
.wu-palette{display:flex;flex-direction:column;gap:11px;
  padding:14px 15px;border-radius:var(--wu-radius-sm,12px);
  border:var(--wu-border-w,1px) solid var(--wu-line);
  background:rgba(10,14,42,.34)}
.wu-palette-row{display:flex;align-items:center;gap:12px}
.wu-palette-row > span{
  font-size:12px;color:var(--wu-muted);min-width:72px;flex-shrink:0}
.wu-palette-row > input[type="color"]{
  width:44px;height:28px;padding:0;border-radius:6px;cursor:pointer;
  border:1px solid rgba(255,255,255,.24);background:transparent}
.wu-palette-row > input[type="range"]{
  flex:1;min-width:0;accent-color:var(--wu-pink);cursor:pointer}
.wu-palette-row > em{
  font-style:normal;font-size:11.5px;color:var(--wu-text);font-weight:650;
  min-width:42px;text-align:right;font-variant-numeric:tabular-nums}
.wu-palette-foot{display:flex;gap:9px;align-items:center;margin-top:2px}
.wu-palette-reset{
  padding:7px 16px;border-radius:999px;font-size:11.5px;cursor:pointer;
  border:1px solid var(--wu-line);background:rgba(255,255,255,.05);color:var(--wu-muted)}
.wu-palette-reset:hover{color:var(--wu-text);background:rgba(255,255,255,.1)}
.wu-palette-tip{font-size:11px;color:var(--wu-muted);opacity:.75;line-height:1.5}

/* v2.8 事件列表滚动 —— 侧边滚动条常显 + 可滚更长的历史 */
.wu-feed-scrollbox{position:relative;display:flex;flex-direction:column;min-height:0;flex:1}
.wu-events{
  list-style:none;margin:0;padding:0;
  display:flex;flex-direction:column;gap:8px;
  overflow-y:auto;overflow-x:hidden;
  min-height:0;flex:1;padding-right:8px;
  /* 给一个可见高度上限，否则 flex 里会被无限撑开导致滚不动 */
  max-height:min(58vh,620px);
  scrollbar-gutter:stable;
  scroll-behavior:smooth}
/* 滚动条：常显、加宽、带渐变拇指 */
.wu-events::-webkit-scrollbar{width:9px}
.wu-events::-webkit-scrollbar-track{
  background:rgba(10,14,42,.55);border-radius:999px;margin:3px 0}
.wu-events::-webkit-scrollbar-thumb{
  background:linear-gradient(180deg,rgba(140,170,255,.75),rgba(255,127,217,.65));
  border-radius:999px;border:2px solid rgba(10,14,42,.7);
  min-height:36px}
.wu-events::-webkit-scrollbar-thumb:hover{
  background:linear-gradient(180deg,rgba(160,190,255,.95),rgba(255,150,230,.85))}
/* Firefox */
.wu-events{scrollbar-width:thin;scrollbar-color:rgba(150,175,255,.7) rgba(10,14,42,.55)}
/* 「回到最新」浮标 */
.wu-feed-jump{
  position:absolute;left:50%;bottom:10px;transform:translateX(-50%);
  z-index:4;padding:7px 16px;border-radius:999px;
  font-size:11.5px;font-weight:650;color:var(--wu-white,#fff);cursor:pointer;
  background:linear-gradient(120deg,rgba(var(--wu-violet-rgb),.92),rgba(var(--wu-pink-rgb),.88));
  border:1px solid rgba(var(--wu-purple-rgb),.55);
  box-shadow:0 6px 20px rgba(80,40,180,.5);
  animation:wuJumpIn .26s cubic-bezier(.2,1.3,.4,1)}
.wu-feed-jump:hover{filter:brightness(1.15);transform:translateX(-50%) translateY(-2px)}
@keyframes wuJumpIn{from{opacity:0;transform:translateX(-50%) translateY(8px)}
  to{opacity:1;transform:translateX(-50%) translateY(0)}}
.wu-events-full{max-height:min(62vh,760px);overflow-y:auto;padding-right:6px;scroll-behavior:smooth}
.wu-events-full::-webkit-scrollbar{width:8px}
.wu-events-full::-webkit-scrollbar-track{background:rgba(0,0,0,.2);border-radius:4px}
.wu-events-full::-webkit-scrollbar-thumb{background:rgba(200,140,255,.35);border-radius:4px}
.wu-events-full::-webkit-scrollbar-thumb:hover{background:rgba(200,140,255,.6)}
.wu-event{display:grid;grid-template-columns:auto auto minmax(0,1fr);gap:8px;align-items:start;
  padding:9px 10px;border-radius:11px;border:1px solid rgba(var(--wu-blue-rgb),.16);background:rgba(12,16,46,.42)}
.wu-event-time{font-size:11px;color:var(--wu-muted);font-variant-numeric:tabular-nums;padding-top:2px}
.wu-dot{width:7px;height:7px;border-radius:50%;margin-top:6px;box-shadow:0 0 10px currentColor}
.wu-dot-hot{color:var(--wu-pink,#ff6fd8);background:var(--wu-pink,#ff6fd8)}
.wu-dot-cool{color:var(--wu-blue,#5b6cff);background:var(--wu-blue,#5b6cff)}
.wu-event-title{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12.5px;color:var(--wu-text,#f0f3ff)}
.wu-event-body p{font-size:12px;line-height:1.62;color:var(--wu-muted);margin-top:4px;overflow-wrap:anywhere}
.wu-clamp{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.wu-tag{font-size:10.5px;padding:1px 7px;border-radius:999px;color:#ffd6f4;background:rgba(var(--wu-pink-rgb),.2);border:1px solid rgba(var(--wu-pink-rgb),.3)}
.wu-tag-soft{color:#d6d9ff;background:rgba(var(--wu-violet-rgb),.2);border-color:rgba(150,140,255,.3)}
.wu-empty{font-size:12.5px;color:var(--wu-muted);padding:18px 4px}

/* 日志页 / 设置页 */
.wu-main{min-height:0;display:block;overflow-y:auto;overflow-x:hidden;padding-right:10px;padding-bottom:8px;scroll-behavior:auto;overscroll-behavior:contain}
.wu-main > *{flex-shrink:0;margin-bottom:14px}
.wu-main > *:last-child{margin-bottom:0}
.wu-main::-webkit-scrollbar{width:10px}
.wu-main::-webkit-scrollbar-track{background:rgba(10,14,42,.5);border-radius:999px;margin:4px 0}
.wu-main::-webkit-scrollbar-thumb{background:linear-gradient(180deg,rgba(var(--wu-violet-rgb),.85),rgba(var(--wu-pink-rgb),.75));border-radius:999px;border:2px solid rgba(10,14,42,.6)}
.wu-main::-webkit-scrollbar-thumb:hover{background:linear-gradient(180deg,#8f6dff,#ff8fdf)}
.wu-log-page,.wu-settings{display:flex;flex-direction:column;gap:14px}
.wu-fields{display:grid;gap:11px}
.wu-field{display:grid;gap:5px;font-size:12.5px;color:var(--wu-text)}
.wu-field>span{display:flex;align-items:center;gap:7px}
.wu-field em,.wu-hint{font-style:normal;font-size:11.5px;color:var(--wu-muted);line-height:1.55}
.wu-unit{font-style:normal;font-size:10.5px;color:#c9b6ff;padding:1px 7px;border-radius:999px;background:rgba(120,90,255,.18);border:1px solid rgba(160,140,255,.24)}
.wu-field input[type=text],.wu-field input[type=number]{
  width:100%;padding:8px 11px;border-radius:10px;color:var(--wu-text);font-size:13px;
  border:1px solid rgba(var(--wu-blue-rgb),.28);background:rgba(10,14,44,.62);outline:none}
.wu-field select.wu-select{
  width:100%;padding:8px 11px;border-radius:10px;color:var(--wu-text);font-size:13px;
  border:1px solid rgba(var(--wu-blue-rgb),.28);background:rgba(10,14,44,.62);outline:none}
.wu-field input:focus-visible{outline:2px solid rgba(255,140,225,.6);outline-offset:2px}
.wu-switch{display:inline-flex;align-items:center;gap:10px;font-size:12.5px;position:relative;cursor:pointer}
.wu-switch input{position:absolute;opacity:0;width:40px;height:22px;margin:0;cursor:pointer}
.wu-switch-track{width:40px;height:22px;border-radius:999px;background:rgba(12,16,46,.85);border:1px solid rgba(var(--wu-blue-rgb),.3);
  display:block;padding:2px;transition:background .16s}
.wu-switch-track:before{content:'';display:block;width:16px;height:16px;border-radius:50%;background:linear-gradient(150deg,#dfe6ff,#98a8ff);
  transition:transform .16s;box-shadow:0 1px 3px rgba(0,0,0,.4)}
.wu-switch input:checked+.wu-switch-track{background:linear-gradient(120deg,var(--wu-violet,#6d4dff),var(--wu-pink,#ff6fd8));border-color:rgba(var(--wu-pink-rgb),.5)}
.wu-switch input:checked+.wu-switch-track:before{transform:translateX(18px);background:var(--wu-white,#fff)}
.wu-voice-tune{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:10px}
.wu-voice-preview{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px;padding:12px;border-radius:var(--wu-radius-sm,12px);
  border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(14,18,52,.45)}
.wu-voice-params{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap;font-size:11.5px;color:var(--wu-muted)}
.wu-voice-params span{padding:2px 8px;border-radius:999px;border:1px solid rgba(var(--wu-blue-rgb),.22);background:rgba(90,110,255,.12)}
.wu-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px}
.wu-btn{padding:8px 15px;border-radius:10px;font-size:12.5px;border:1px solid rgba(var(--wu-blue-rgb),.3);
  background:linear-gradient(150deg, rgba(60,74,168,.6), rgba(40,32,96,.55));color:#eef2ff;transition:filter .15s,transform .15s}
.wu-btn:hover{filter:brightness(1.15)}
.wu-btn:disabled{opacity:.55;cursor:progress}
.wu-btn-primary{background:linear-gradient(120deg,var(--wu-violet,#6d4dff),var(--wu-purple,#c95bff) 60%,var(--wu-pink,#ff6fd8));border-color:rgba(255,160,230,.45)}
.wu-btn-danger{background:linear-gradient(120deg,rgba(120,30,70,.72),rgba(80,20,60,.6));border-color:rgba(255,110,140,.4);color:#ffd7e2}
.wu-status{font-size:11.5px}
.wu-status.is-ok{color:#8fe7c3}.wu-status.is-bad{color:#ff9fb0}

/* 趋势页:历史曲线 + 里程碑 */
.wu-trend-page{display:flex;flex-direction:column;gap:14px}
.wu-chart{display:flex;flex-direction:column;gap:8px}
.wu-chart-svg{width:100%;height:auto;display:block}
.wu-chart-legend{display:flex;gap:12px;flex-wrap:wrap;font-size:11px;color:var(--wu-muted)}
.wu-chart-legend span{display:flex;align-items:center;gap:6px}
.wu-milestones{display:flex;flex-direction:column;gap:10px}
.wu-milestone-head{display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--wu-muted)}
.wu-milestone-head strong{color:#ffb3e8;font-size:13px}
.wu-milestone-grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.wu-milestone{display:flex;gap:9px;align-items:flex-start;padding:10px 11px;border-radius:var(--wu-radius-sm,12px);
  border:1px solid rgba(var(--wu-blue-rgb),.16);background:rgba(12,16,46,.42);opacity:.5}
.wu-milestone.is-lit{opacity:1;border-color:rgba(var(--wu-pink-rgb),.42);
  background:linear-gradient(150deg,rgba(var(--wu-violet-rgb),.22),rgba(var(--wu-pink-rgb),.18));box-shadow:0 8px 22px rgba(var(--wu-violet-rgb),.22)}
.wu-milestone-mark{font-size:13px;line-height:1.4;color:rgba(180,190,235,.6);flex-shrink:0}
.wu-milestone.is-lit .wu-milestone-mark{color:#ffb3e8;text-shadow:0 0 8px rgba(var(--wu-pink-rgb),.6)}
.wu-milestone-text{display:flex;flex-direction:column;gap:2px;min-width:0}
.wu-milestone-text strong{font-size:12.5px;font-weight:600;color:var(--wu-text,#f0f3ff)}
.wu-milestone-text span{font-size:11px;color:var(--wu-muted);line-height:1.5}
.wu-milestone.is-lit .wu-milestone-text strong{color:#ffd6f4}

/* 陪伴聊天 */
.wu-chat{min-height:520px;display:flex}
.wu-chat-card{flex:1;min-height:0;display:flex;flex-direction:column}
.wu-chat-log{flex:1;min-height:320px;max-height:60vh;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:6px 4px}
.wu-chat-msg{display:flex;flex-direction:column;gap:3px;max-width:82%}
.wu-chat-msg.is-user{align-self:flex-end;align-items:flex-end}
.wu-chat-msg.is-aide{align-self:flex-start;align-items:flex-start}
.wu-chat-who{font-size:10.5px;opacity:.6;padding:0 4px}
.wu-chat-bubble{padding:9px 13px;border-radius:var(--wu-radius-sm,14px);font-size:13px;line-height:1.6;white-space:pre-wrap;word-break:break-word}
.wu-chat-msg.is-user .wu-chat-bubble{background:linear-gradient(135deg,rgba(90,110,255,.5),rgba(120,80,220,.42));border:1px solid rgba(var(--wu-blue-rgb),.3)}
.wu-chat-msg.is-aide .wu-chat-bubble{background:linear-gradient(135deg,rgba(255,110,200,.32),rgba(150,90,220,.35));border:1px solid rgba(var(--wu-pink-rgb),.3)}
.wu-chat-input{display:flex;gap:8px;align-items:center;margin-top:12px;padding-top:12px;border-top:1px solid var(--wu-line)}
.wu-chat-input input{flex:1;min-width:0;padding:9px 13px;border-radius:10px;border:1px solid rgba(var(--wu-blue-rgb),.3);
  background:rgba(20,24,62,.5);color:var(--wu-text);font:inherit;font-size:13px}
.wu-chat-input select.wu-chat-model{flex-shrink:0;padding:8px 10px;border-radius:10px;border:1px solid rgba(var(--wu-blue-rgb),.3);
  background:rgba(20,24,62,.5);color:var(--wu-text);font:inherit;font-size:12.5px;max-width:160px}
.wu-chat-model-row{display:flex;gap:8px;margin-top:10px}
.wu-chat-model-row select.wu-chat-model{flex-shrink:0;padding:8px 10px;border-radius:10px;border:1px solid rgba(var(--wu-blue-rgb),.3);
  background:rgba(20,24,62,.5);color:var(--wu-text);font:inherit;font-size:12.5px;max-width:190px}
.wu-chat-custommodel{flex:1;min-width:0;padding:8px 10px;border-radius:10px;border:1px solid rgba(var(--wu-blue-rgb),.3);
  background:rgba(20,24,62,.5);color:var(--wu-text);font:inherit;font-size:12.5px}
.wu-chat-custommodel:focus{outline:none;border-color:rgba(255,140,220,.55)}
.wu-quick-phrases{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}
.wu-phrase-btn{padding:4px 10px;border-radius:999px;font-size:11.5px;border:1px solid rgba(var(--wu-pink-rgb),.3);
  background:rgba(var(--wu-pink-rgb),.14);color:#ffd6f4;transition:background .15s,filter .15s}
.wu-phrase-btn:hover{background:rgba(var(--wu-pink-rgb),.28)}
.wu-phrase-btn:disabled{opacity:.55;cursor:progress}

/* ---------- v1.8 对话体验:状态条 / 风格条 / 长度倍率 ---------- */
.wu-chat-statebar{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-top:11px;padding:8px 11px;
  border-radius:11px;border:var(--wu-border-w,1px) solid var(--wu-line);background:linear-gradient(140deg, rgba(26,32,86,.5), rgba(18,14,54,.44));
  font-size:11.5px}
.wu-chat-state-label{color:var(--wu-muted);font-size:11px;letter-spacing:.02em}
.wu-chat-state-tag{padding:2px 9px;border-radius:999px;font-weight:650;font-size:11px;
  background:rgba(var(--wu-blue-rgb),.18);border:1px solid rgba(var(--wu-blue-rgb),.3);color:#cdd8ff}
.wu-chat-state-hot{background:rgba(var(--wu-pink-rgb),.2);border-color:rgba(var(--wu-pink-rgb),.45);color:#ffc7ee}
.wu-chat-state-pink{background:rgba(var(--wu-pink-rgb),.26);border-color:rgba(255,140,215,.55);color:#ffb3e6}
.wu-chat-state-cool{background:rgba(90,180,255,.18);border-color:rgba(120,200,255,.4);color:#b6e6ff}
.wu-chat-state-cyan{background:rgba(62,232,255,.16);border-color:rgba(90,230,255,.4);color:#a8f0ff}
.wu-chat-state-num{color:var(--wu-muted);font-variant-numeric:tabular-nums}
.wu-chat-state-flag{padding:1px 7px;border-radius:6px;font-size:10.5px;color:#ffd08a;
  background:rgba(180,120,30,.24);border:1px solid rgba(255,190,110,.35)}
.wu-chat-state-flag.is-warn{color:#ffb4b4;background:rgba(180,40,40,.24);border-color:rgba(255,120,120,.38)}

.wu-chat-stylebar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;padding:7px 11px;
  border-radius:11px;border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(14,18,52,.4);font-size:11.5px}
.wu-style-chip{padding:3px 11px;border-radius:999px;font-size:11.5px;border:1px solid rgba(var(--wu-blue-rgb),.28);
  background:rgba(60,74,168,.4);color:#dfe6ff;transition:background .15s,border-color .15s,filter .15s}
.wu-style-chip:hover{filter:brightness(1.22)}
.wu-style-chip.is-on{background:linear-gradient(120deg,var(--wu-violet,#6d4dff),var(--wu-purple,#c95bff) 62%,var(--wu-pink,#ff6fd8));color:var(--wu-white,#fff);
  border-color:rgba(255,160,230,.55);box-shadow:0 0 10px rgba(var(--wu-pink-rgb),.35)}
.wu-chat-boost{display:flex;align-items:center;gap:7px;margin-left:auto;color:var(--wu-muted);font-size:11px}
.wu-chat-boost input{width:88px;accent-color:var(--wu-pink,#ff6fd8);cursor:pointer}
.wu-chat-boost em{font-style:normal;color:#ffc7ee;font-weight:650;min-width:34px;text-align:right}

.wu-chat-style-picker{display:flex;align-items:center;gap:8px;flex-wrap:wrap;grid-column:1/-1}
.wu-chat-style-picker .wu-field-label{font-size:12px;color:var(--wu-muted)}
.wu-chat-style-picker em{flex:1 0 100%;font-size:11px;color:var(--wu-muted);font-style:normal;line-height:1.5}
.wu-chat-params{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:10px}
.wu-chat-param{display:flex;flex-direction:column;gap:3px;font-size:11px;color:var(--wu-muted)}
.wu-chat-param input[type=range]{width:100%;accent-color:var(--wu-pink,#ff6fd8);cursor:pointer}
.wu-chat-input input:focus{outline:none;border-color:rgba(255,140,220,.55)}

/* 预设切换 */
.wu-preset-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}
.wu-preset-row .wu-btn{flex:1;min-width:110px}

/* 状态通知 */
.wu-toasts{position:fixed;right:18px;top:calc(18px + var(--dsh-frame-top-clearance,0px));z-index:9999;
  display:flex;flex-direction:column;gap:10px;pointer-events:none;max-width:340px}
.wu-toast{display:flex;gap:10px;align-items:center;padding:12px 16px;border-radius:var(--wu-radius-sm,14px);
  border:1px solid rgba(var(--wu-pink-rgb),.42);background:linear-gradient(135deg,rgba(36,28,78,.96),rgba(70,30,72,.94));
  box-shadow:0 12px 34px rgba(0,0,0,.45);backdrop-filter:var(--wu-blur,blur(18px));animation:wu-toast-in .32s ease-out}
.wu-toast-icon{font-size:22px;color:#ff9ae5;text-shadow:0 0 12px rgba(var(--wu-pink-rgb),.7)}
.wu-toast-body{display:flex;flex-direction:column;gap:2px}
.wu-toast-body strong{font-size:13px;color:#ffe6f6}
.wu-toast-body span{font-size:11.5px;color:rgba(230,210,255,.8)}
@keyframes wu-toast-in{from{opacity:0;transform:translateY(-12px) scale(.96)}to{opacity:1;transform:none}}

/* 聊天回复预设 */
.wu-chat-presets{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:10px}
.wu-preset-chip{padding:3px 10px;border-radius:999px;font-size:11px;border:1px solid rgba(var(--wu-blue-rgb),.3);
  background:rgba(20,24,60,.5);color:var(--wu-muted)}
.wu-preset-chip.is-on{background:linear-gradient(120deg,var(--wu-violet,#6d4dff),var(--wu-pink,#ff6fd8));color:var(--wu-white,#fff);border-color:rgba(var(--wu-pink-rgb),.5)}
.wu-chat-modelnow{font-size:10px;color:var(--wu-muted);margin-left:auto;max-width:40%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wu-chat-err{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.wu-chat-err .wu-status{flex:1;min-width:0}

/* 听歌式播放器 */
.wu-player-progress{display:flex;align-items:center;gap:7px;margin-top:8px}
.wu-player-time{font-size:10px;color:var(--wu-muted);flex-shrink:0;min-width:30px;text-align:center}
.wu-player-seek{flex:1;min-width:0;height:4px;accent-color:var(--wu-pink,#ff6fd8);cursor:pointer}
.wu-player-seek:disabled{cursor:default;opacity:.4}
.wu-player-bar{display:flex;align-items:center;gap:7px;margin-top:6px}
.wu-player-bar .wu-player-text{flex:1;min-width:0}
.wu-player-speed{flex-shrink:0;padding:3px 6px;border-radius:7px;border:var(--wu-border-w,1px) solid var(--wu-line);
  background:rgba(12,16,46,.6);color:var(--wu-text);font:inherit;font-size:10.5px;outline:none}
.wu-player-icon{flex-shrink:0;width:28px;height:28px;border-radius:8px;border:1px solid rgba(var(--wu-pink-rgb),.3);
  background:rgba(var(--wu-pink-rgb),.1);color:#ffc8ee;font-size:14px;line-height:1;transition:background .15s}
.wu-player-icon:hover{background:rgba(var(--wu-pink-rgb),.28)}
.wu-player-icon.is-fav{background:rgba(var(--wu-pink-rgb),.35);color:var(--wu-white,#fff);border-color:rgba(var(--wu-pink-rgb),.6)}
.wu-player-favbar{margin-top:8px;border-top:1px solid var(--wu-line);padding-top:7px}
.wu-player-favtoggle{width:100%;text-align:left;padding:4px 6px;border-radius:8px;border:1px solid transparent;
  background:transparent;color:#ffc8ee;font-size:11px}
.wu-player-favtoggle:hover{background:rgba(var(--wu-pink-rgb),.12)}
.wu-player-favlist{display:flex;flex-direction:column;gap:4px;margin-top:5px;max-height:150px;overflow-y:auto}
.wu-fav-item{display:flex;align-items:center;gap:4px}
.wu-fav-item>button:first-child{flex:1;min-width:0;display:flex;justify-content:space-between;align-items:center;gap:6px;
  text-align:left;padding:5px 8px;border-radius:8px;border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(20,24,60,.5);color:var(--wu-text);font:inherit;font-size:10.5px}
.wu-fav-item>button:first-child span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wu-fav-item>button:first-child em{font-style:normal;color:var(--wu-muted);flex-shrink:0;font-size:9px}
.wu-fav-del{flex-shrink:0;width:22px;height:22px;border-radius:6px;border:1px solid rgba(255,110,140,.25);
  background:rgba(120,30,70,.3);color:#ffb4c8;font-size:12px;line-height:1}

/* 聊天朗读 */
.wu-chat-voicepick{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:11px;color:var(--wu-muted)}
.wu-chat-voicesel{flex:1;padding:6px 8px;border-radius:9px;border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(20,24,60,.7);color:inherit;font-size:11px}
.wu-chat-speak{flex-shrink:0;align-self:flex-start;margin-left:6px;padding:2px 8px;border-radius:999px;
  border:1px solid rgba(var(--wu-pink-rgb),.35);background:rgba(var(--wu-pink-rgb),.12);color:#ffc8ee;font-size:11px}
.wu-chat-speak:hover{background:rgba(var(--wu-pink-rgb),.28)}
.wu-chat-speak.is-speaking{background:rgba(var(--wu-pink-rgb),.4);animation:wu-pulse 1s infinite}
@keyframes wu-pulse{50%{opacity:.55}}

/* 主内容区:仪表盘/播放器/快捷操作 三个新菜单页 */
.wu-main-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;padding:4px}
.wu-main-stats .wu-nav-stat{padding:11px 12px;border-radius:11px;border:var(--wu-border-w,1px) solid var(--wu-line);
  background:linear-gradient(150deg,rgba(38,48,116,.42),rgba(22,20,58,.4))}
.wu-main-stats .wu-nav-stat span{font-size:11px}
.wu-main-stats .wu-nav-stat strong{font-size:15px;margin-top:3px}
.wu-main-quick{display:flex;align-items:center;gap:12px;padding:8px}
.wu-main-quick .wu-quick-btn{padding:11px 22px;font-size:13.5px}
.wu-main .wu-player{max-width:680px}
@media (max-width:1100px){.wu-main-stats{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:760px){.wu-main-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}

/* 侧边栏图标 */
.wu-panel-icon{display:block;color:currentColor}

/* 加载态 */
.wu-loading{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;padding:40px}
.wu-loading-ring{width:44px;height:44px;border-radius:50%;border:2px solid rgba(var(--wu-blue-rgb),.24);border-top-color:var(--wu-pink,#ff6fd8);
  animation:wu-spin 1.1s linear infinite}
@keyframes wu-spin{to{transform:rotate(360deg)}}

@media (max-width:1240px){
  /* v2.6.1 .wu-grid 已改成 flex，列宽由 .wu-grid > .wu-nav / > .wu-side 控制 */
  .wu-params{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:1020px){
  /* v2.6.1 .wu-grid 已改成 flex，这里只处理导航变横排 */
  .wu-nav{flex-direction:row;flex-wrap:wrap;align-self:auto}

/* ============================================================
   v2.52 移动端主布局
   ------------------------------------------------------------
   之前 25 个 @media 只覆盖零散组件，**主布局（三栏 flex）没有移动端方案**。
   手机上 .wu-nav 是 190px 固定宽，主区被挤成一条，基本没法用。

   做法（不动 JSX，纯 CSS）：
     ≤900px：nav 变成顶部横向滚动条，主区占满，splitter 隐藏
     ≤600px：进一步压缩内边距、字号、卡片间距

   为什么用「横向滚动条」而不是「折叠抽屉」：
     抽屉要加状态和按钮，得改 JSX；横向滚动条是纯 CSS，
     而且 18 个 tab 横滑比展开列表更快找到。
   ============================================================ */

@media (max-width: 900px) {
  /* 根容器：手机上没有 18px 边框留白，挤 */
  .wu-root{
    padding: calc(10px + var(--dsh-frame-top-clearance, 0px)) 10px 10px max(10px, var(--dsh-frame-leading-clearance, 0px));
    min-height: 320px;
  }

  /* 顶栏：标题与 chips 改成两行，chips 可横滑 */
  .wu-top{flex-direction:column;align-items:stretch;gap:8px;padding-bottom:10px}
  .wu-title h1{font-size:19px}
  .wu-title p{font-size:11.5px}
  .wu-chips{
    display:flex;flex-wrap:nowrap;overflow-x:auto;gap:6px;
    padding-bottom:2px;scrollbar-width:none;-ms-overflow-style:none;
  }
  .wu-chips::-webkit-scrollbar{display:none}
  .wu-chip{flex:0 0 auto;font-size:10.5px;padding:3px 8px}

  /* 主栅格：由「横排 nav + 主区」改成「纵向堆叠」 */
  .wu-grid{flex-direction:column;gap:8px}

  /* 导航：变成顶部横向滚动条 */
  .wu-nav{
    flex:0 0 auto !important;
    flex-direction:row !important;
    flex-wrap:nowrap !important;
    align-self:stretch !important;
    width:100% !important;
    max-width:100% !important;
    overflow-x:auto !important;
    overflow-y:hidden !important;
    gap:5px !important;
    padding:7px 8px !important;
    border-radius:13px !important;
    scrollbar-width:none;
    -ms-overflow-style:none;
    -webkit-overflow-scrolling:touch;
  }
  .wu-nav::-webkit-scrollbar{display:none}

  /* 导航项：横向排布，图标在上文字在下（省宽度）*/
  .wu-nav-item{
    flex:0 0 auto !important;
    flex-direction:column !important;
    gap:2px !important;
    padding:7px 11px !important;
    min-width:58px;
    white-space:nowrap;
  }
  .wu-nav-label{font-size:10px !important;line-height:1.2}

  /* 分隔条在竖排布局里没有意义 */
  .wu-splitter{display:none !important}

  /* v2.53 分组在横滑条里取消：
   * 横滑模式是一行到底，组标题会把这一行撑成多段，反而更难滑。
   * 所以手机上「摊平」——所有项一律显示，组标题隐藏，
   * 折叠状态也不生效（否则折叠的组在手机上会整组消失）。 */
  .wu-nav-group{display:contents !important}
  .wu-nav-group-head{display:none !important}
  .wu-nav-group-body{display:contents !important}
  .wu-nav-group.is-collapsed>.wu-nav-group-body{display:contents !important}

  /* 主区：占满剩余高度 */
  .wu-main{
    flex:1 1 auto !important;
    width:100% !important;
    padding-right:2px !important;
    padding-bottom:4px !important;
  }

  /* 侧边栏停靠面板：竖排时全部收起（它们是为宽屏设计的） */
  .wu-dock{display:none !important}
}

@media (max-width: 600px) {
  .wu-root{
    padding: calc(8px + var(--dsh-frame-top-clearance, 0px)) 8px 8px max(8px, var(--dsh-frame-leading-clearance, 0px));
    --wu-font-size: 13px;
  }

  .wu-title h1{font-size:17px}
  .wu-top{padding-bottom:8px}

  /* 卡片与页面间距压缩 */
  .wu-page{gap:10px !important;padding:8px 2px !important}
  .wu-card{padding:11px 12px !important;border-radius:13px !important}
  .wu-card-head h2{font-size:13px}
  .wu-page-head h1{font-size:16px}
  .wu-page-head p{font-size:11px}

  /* 按钮与表单：加大点击区（手指比鼠标粗） */
  .wu-nav-item{padding:8px 10px !important;min-width:54px}
  button{min-height:32px}

  /* 加大武器页的三张卡：单列 */
  .wu-weapon-specs{grid-template-columns:1fr !important}
  .wu-weapon-search{flex-wrap:wrap}
  .wu-weapon-input{flex:1 1 100%}

  /* 「她」页：竖屏时立绘缩小，避免超出 */
  .wu-her-stage{min-height:min(58vh,420px)}
  .wu-her-img,.wu-her-imgbox{max-height:min(46vh,340px);height:min(46vh,340px)}
  .wu-her-stats{transform:scale(.9);transform-origin:top left}
  .wu-her-dialog{padding:12px 14px 14px}
  .wu-her-dialog-text{font-size:13.5px}

  /* 养成与记忆：条目更紧凑 */
  .wu-bond-actions{flex-wrap:wrap}
  .wu-bond-act{flex:1 1 calc(50% - 4px);text-align:center}
  .wu-mem-item{gap:6px;padding:7px 9px}
}

/* 横屏手机（高度很矮）：再压一层，保证主区还能滚 */
@media (max-height: 480px) and (orientation: landscape) {
  .wu-root{min-height:240px;padding-top:6px}
  .wu-top{padding-bottom:4px}
  .wu-title h1{font-size:15px}
  .wu-title p{display:none}
  .wu-nav{padding:5px 6px !important}
  .wu-nav-item{padding:5px 9px !important;min-width:50px}
  .wu-nav-label{font-size:9px !important}
}

  .wu-nav-foot{flex-direction:row;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 12px}
  .wu-nav-stats{flex:1;min-width:180px}
  .wu-nav-quick{flex-direction:row}
  .wu-side{max-height:420px}
  .wu-model-foot{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:640px){
  .wu-params{grid-template-columns:minmax(0,1fr)}
  .wu-voice-preview{grid-template-columns:minmax(0,1fr)}
  .wu-root{padding:14px}
}
/* v1.5.3 模型切换列表 */
.wu-model-list{display:flex;flex-direction:column;gap:5px;margin:8px 0}
.wu-model-item{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:9px;
  border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(20,24,60,.45);font-size:11.5px}
.wu-model-item.is-loaded{border-color:rgba(120,255,180,.45);background:rgba(40,120,80,.18)}
.wu-model-name{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--wu-text)}
.wu-model-name b{color:#7fffb8}
.wu-model-size{color:var(--wu-muted);font-size:10px;flex-shrink:0}
.wu-model-badge{flex-shrink:0;font-size:10px;padding:2px 8px;border-radius:999px;color:#9fe8c3;
  border:1px solid rgba(120,255,180,.4);background:rgba(40,140,90,.25)}
.wu-model-switch{flex-shrink:0;padding:3px 12px;border-radius:999px;font-size:11px;
  border:1px solid rgba(var(--wu-pink-rgb),.4);background:rgba(var(--wu-pink-rgb),.16);color:#ffd6f4}
.wu-model-switch:hover:not(:disabled){background:rgba(var(--wu-pink-rgb),.32)}
.wu-model-switch:disabled{opacity:.5;cursor:progress}
.wu-lora-row{display:flex;align-items:center;gap:8px;margin-top:6px;font-size:11px;color:var(--wu-muted)}
.wu-lora-row input{flex:1;min-width:0;padding:6px 9px;border-radius:8px;border:var(--wu-border-w,1px) solid var(--wu-line);
  background:rgba(20,24,60,.5);color:var(--wu-text);font:inherit;font-size:11.5px}

/* v1.5.1 对话减负 */
.wu-chat-adv-toggle{align-self:flex-start;margin-top:10px;padding:5px 12px;border-radius:999px;font-size:11.5px;
  border:1px solid rgba(var(--wu-blue-rgb),.28);background:rgba(20,24,60,.45);color:var(--wu-muted);transition:background .15s,color .15s}
.wu-chat-adv-toggle:hover{background:rgba(var(--wu-blue-rgb),.16);color:var(--wu-text)}
.wu-chat-adv-toggle.is-open{background:rgba(var(--wu-blue-rgb),.2);color:var(--wu-text)}
.wu-chat-advanced{display:flex;flex-direction:column;gap:2px;margin-top:8px;padding:12px 14px;border-radius:var(--wu-radius-sm,14px);
  border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(10,14,42,.42);animation:wu-adv-in .22s ease-out}
@keyframes wu-adv-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.wu-chat-log{min-height:420px!important;max-height:none!important;flex:1;padding:12px 8px!important;gap:14px!important}
.wu-chat-bubble{padding:11px 15px!important;line-height:1.7!important;font-size:13.5px!important}
.wu-chat-tip{text-align:center;font-size:11px!important;opacity:.7;margin-top:10px!important}
.wu-quick-phrases{margin-top:14px!important;padding-top:12px;border-top:1px solid var(--wu-line)}

/* v1.5.0 陪伴灵魂 */
.wu-soul-card{position:relative;overflow:hidden;border-radius:var(--wu-radius,18px);padding:16px 18px;
  border:1px solid rgba(var(--wu-pink-rgb),.32);
  background:linear-gradient(135deg,rgba(70,40,110,.62),rgba(40,30,90,.5) 55%,rgba(90,30,80,.5));
  box-shadow:inset 0 1px 0 rgba(220,200,255,.16),0 10px 30px rgba(20,8,40,.35)}
.wu-soul-head{display:flex;align-items:center;gap:11px}
.wu-soul-avatar{width:44px;height:44px;display:flex;align-items:center;justify-content:center;font-size:24px;border-radius:50%;
  background:linear-gradient(140deg,rgba(var(--wu-pink-rgb),.28),rgba(120,100,255,.28));border:1px solid rgba(255,180,230,.4);
  box-shadow:0 0 18px rgba(var(--wu-pink-rgb),.35);animation:wu-soul-breathe 3.4s ease-in-out infinite}
@keyframes wu-soul-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}
.wu-soul-id{display:flex;flex-direction:column;gap:2px}
.wu-soul-id strong{font-size:15px;color:#ffe6f6}
.wu-soul-id span{font-size:11px;color:var(--wu-muted)}
.wu-soul-quote{margin-top:12px;font-size:14px;line-height:1.65;color:#ffd9f0;font-style:italic}
.wu-soul-wish{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:12px;color:#ffc8ee}
.wu-soul-wish em{font-style:normal}
.wu-soul-lines{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.wu-soul-lines li{font-size:11px;color:rgba(235,215,255,.85);padding:3px 9px;border-radius:999px;
  border:1px solid rgba(170,150,255,.25);background:rgba(90,70,180,.18)}
.wu-soul-suggests{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.wu-soul-chip{padding:6px 14px;border-radius:999px;font-size:12px;border:1px solid rgba(var(--wu-pink-rgb),.45);
  background:linear-gradient(120deg,rgba(var(--wu-violet-rgb),.5),rgba(var(--wu-pink-rgb),.35));color:var(--wu-white,#fff);transition:filter .15s,transform .15s}
.wu-soul-chip:hover{filter:brightness(1.2);transform:translateY(-1px)}
.wu-greeting{display:flex;align-items:center;gap:12px;padding:12px 16px;margin-bottom:12px;border-radius:var(--wu-radius-sm,14px);
  border:1px solid rgba(255,180,230,.45);background:linear-gradient(120deg,rgba(90,50,140,.8),rgba(150,50,110,.7));
  box-shadow:0 8px 24px rgba(30,10,50,.4);animation:wu-greet-in .5s ease-out}
@keyframes wu-greet-in{from{opacity:0;transform:translateY(-12px)}to{opacity:1;transform:none}}
.wu-greeting-emoji{font-size:28px}
.wu-greeting-body{display:flex;flex-direction:column;gap:2px;flex:1}
.wu-greeting-body strong{font-size:14px;color:#ffeaf7}
.wu-greeting-body span{font-size:12px;color:rgba(255,225,245,.9)}
.wu-greeting-close{align-self:flex-start;font-size:16px;color:rgba(255,255,255,.7);border:none;background:transparent}
.wu-lvup-wrap{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;
  background:rgba(8,6,24,.72);backdrop-filter:var(--wu-blur,blur(18px));animation:wu-lv-fade .3s ease-out}
@keyframes wu-lv-fade{from{opacity:0}to{opacity:1}}
.wu-lvup{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;gap:14px;
  padding:38px 52px;border-radius:24px;text-align:center;
  border:1px solid rgba(255,200,240,.6);
  background:linear-gradient(150deg,rgba(80,45,150,.95),rgba(150,45,120,.92) 60%,rgba(60,40,130,.95));
  box-shadow:0 24px 80px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.25);animation:wu-lv-pop .5s cubic-bezier(.2,1.4,.4,1)}
@keyframes wu-lv-pop{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:1}}
.wu-lvup-rays{position:absolute;inset:-80%;background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.1) 0deg 12deg,transparent 12deg 24deg);animation:wu-lv-spin 18s linear infinite;pointer-events:none}
@keyframes wu-lv-spin{to{transform:rotate(360deg)}}
.wu-lvup-emoji,.wu-lvup-title,.wu-lvup-text,.wu-lvup .wu-btn{position:relative}
.wu-lvup-emoji{font-size:56px;filter:drop-shadow(0 0 18px rgba(255,220,120,.8))}
.wu-lvup-title{font-size:24px;color:var(--wu-white,#fff);text-shadow:0 2px 12px rgba(0,0,0,.4)}
.wu-lvup-text{font-size:14px;color:#ffeaf7;line-height:1.7;max-width:340px}

@media (prefers-reduced-motion:reduce){.wu-root *{animation:none!important;transition:none!important}}

/* v1.4.6 播放器增强 */
.wu-player-main{flex-wrap:wrap}
.wu-player-main .wu-player-voice{flex:1;min-width:120px}
.wu-player-wave{display:flex;align-items:flex-end;gap:2px;height:28px;margin-top:4px;padding:2px 4px;border-radius:8px;border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(12,16,46,.42)}
.wu-player-wave-bar{flex:1;min-width:0;max-width:6px;border-radius:3px 3px 0 0;background:linear-gradient(180deg,rgba(var(--wu-blue-rgb),.5),rgba(90,110,255,.35));transition:background .2s,box-shadow .2s}
.wu-player-wave-bar.is-lit{background:linear-gradient(180deg,#ff9ae5,var(--wu-pink,#ff6fd8));box-shadow:0 0 6px rgba(var(--wu-pink-rgb),.55)}
.wu-player-vol{display:flex;align-items:center;gap:4px;font-size:11px;color:var(--wu-muted)}
.wu-player-vol input{width:64px;accent-color:var(--wu-pink,#ff6fd8);cursor:pointer}
.wu-player-sleep{flex-shrink:0;padding:3px 6px;border-radius:7px;border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(12,16,46,.6);color:var(--wu-text);font:inherit;font-size:10.5px;outline:none}
.wu-player-autoplay{display:flex;align-items:center;gap:3px;font-size:10.5px;color:var(--wu-muted);white-space:nowrap}
.wu-player-autoplay input{accent-color:var(--wu-pink,#ff6fd8);cursor:pointer}
.wu-player-queue{display:flex;justify-content:space-between;gap:8px;margin-top:6px;padding:4px 8px;border-radius:8px;background:rgba(var(--wu-violet-rgb),.14);color:#c9b6ff;font-size:10.5px}
.wu-player-historybar{margin-top:8px;border-top:1px solid var(--wu-line);padding-top:7px}
.wu-player-history{display:flex;flex-direction:column;gap:4px;margin-top:5px;max-height:150px;overflow-y:auto}
.wu-hist-item{display:flex;align-items:center;gap:6px}
.wu-hist-item>button{flex:1;min-width:0;text-align:left;padding:5px 8px;border-radius:8px;border:var(--wu-border-w,1px) solid var(--wu-line);background:rgba(20,24,60,.5);color:var(--wu-text);font:inherit;font-size:10.5px}
.wu-hist-item>button span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wu-hist-emo{flex-shrink:0;font-size:9px;color:#ffc8ee}
/* v1.4.6 聊天增强 */
.wu-chat-modelmgr{display:grid;gap:7px;margin-top:12px;padding:12px;border-radius:var(--wu-radius-sm,12px);border:1px dashed rgba(var(--wu-blue-rgb),.26);background:rgba(12,16,46,.4)}
.wu-chat-modelmgr strong{font-size:12px;color:#ffc8ee}
.wu-chat-modelmgr label{display:grid;gap:4px;font-size:11px;color:var(--wu-muted)}
.wu-chat-modelmgr input{padding:7px 10px;border-radius:9px;border:1px solid rgba(var(--wu-blue-rgb),.28);background:rgba(10,14,44,.62);color:var(--wu-text);font-size:12px;outline:none}
.wu-chat-modelmgr input:focus{border-color:rgba(255,140,220,.55)}
.wu-chat-modelmgr .wu-btn{justify-self:start}
.wu-chat-timeout{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:11px;color:var(--wu-muted)}
.wu-chat-timeout input{width:96px;padding:5px 8px;border-radius:8px;border:1px solid rgba(var(--wu-blue-rgb),.28);background:rgba(10,14,44,.62);color:var(--wu-text);font-size:11.5px}
.wu-chat-io{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
.wu-chat-io .wu-btn{flex:1;min-width:110px}
/* v1.4.6 人设编辑 */
.wu-persona-edit{display:grid;gap:6px;margin-top:10px}
.wu-persona-edit>span{font-size:11.5px;color:var(--wu-text)}
.wu-persona-edit textarea{width:100%;min-height:120px;resize:vertical;padding:9px 11px;border-radius:10px;border:1px solid rgba(var(--wu-blue-rgb),.28);background:rgba(10,14,44,.62);color:var(--wu-text);font-size:12px;line-height:1.55;outline:none}
.wu-persona-edit textarea:focus{border-color:rgba(255,140,220,.55)}
.wu-persona-actions{display:flex;align-items:center;gap:10px}
/* 记忆与心情 */
.wu-memory-page{display:flex;flex-direction:column;gap:14px;min-height:0;overflow-y:auto;padding-right:2px}
.wu-mood-card{display:flex;flex-direction:column;gap:12px}
.wu-mood-main{display:flex;align-items:center;gap:14px;padding:6px 4px 4px}
.wu-mood-emoji{font-size:42px;filter:drop-shadow(0 0 12px rgba(255,130,210,.45))}
.wu-mood-info{display:flex;flex-direction:column;gap:2px}
.wu-mood-info strong{font-size:17px;color:#ffeaf7}
.wu-mood-sub{font-size:12px;color:var(--wu-muted)}
.wu-mood-metric{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:var(--wu-radius-sm,12px);
  border:1px solid rgba(var(--wu-blue-rgb),.18);background:rgba(10,14,44,.4)}
.wu-mood-metric-head{display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--wu-muted)}
.wu-mood-metric-head strong{font-size:13px;color:#ffc4ec}
.wu-memory-list-card{display:flex;flex-direction:column;gap:12px}
.wu-memory-empty{padding:18px 6px;text-align:center;font-size:12.5px}
.wu-memory-list{display:flex;flex-direction:column;gap:8px;max-height:320px;overflow-y:auto;padding-right:2px}
.wu-memory-item{display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:var(--wu-radius-sm,12px);
  border:1px solid rgba(var(--wu-blue-rgb),.16);background:linear-gradient(130deg,rgba(70,52,140,.34),rgba(120,40,100,.24));
  transition:border-color .15s,transform .15s}
.wu-memory-item:hover{border-color:rgba(var(--wu-pink-rgb),.45);transform:translateY(-1px)}
.wu-memory-icon{font-size:20px;flex-shrink:0}
.wu-memory-body{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.wu-memory-text{font-size:13px;color:#f0eaff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wu-memory-time{font-size:10.5px;color:var(--wu-muted)}
.wu-memory-del{flex-shrink:0;width:24px;height:24px;border-radius:8px;border:1px solid transparent;
  background:rgba(255,110,150,.12);color:#ffb4c8;font-size:15px;line-height:1}
.wu-memory-del:hover{background:rgba(255,110,150,.28);border-color:rgba(255,120,160,.4)}
.wu-memory-del:disabled{opacity:.4;cursor:progress}
.wu-memory-add{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px}
.wu-memory-typesel,.wu-memory-input{padding:8px 10px;border-radius:10px;font-size:12.5px;
  border:1px solid rgba(var(--wu-blue-rgb),.28);background:rgba(10,14,44,.62);color:var(--wu-text);outline:none}
.wu-memory-typesel:focus,.wu-memory-input:focus{border-color:rgba(255,140,220,.55)}
.wu-memory-input{flex:1;min-width:160px}
.wu-memory-actions{display:flex;justify-content:flex-end;margin-top:2px}
/* 主动消息气泡 */
.wu-proactive{position:fixed;right:26px;bottom:26px;z-index:9000;display:flex;align-items:center;gap:12px;
  max-width:340px;padding:14px 16px;border-radius:var(--wu-radius,16px);
  border:1px solid rgba(255,180,230,.5);
  background:linear-gradient(125deg,rgba(90,50,150,.94),rgba(160,45,120,.92));
  box-shadow:0 16px 48px rgba(20,5,40,.6),inset 0 1px 0 rgba(255,255,255,.2);
  backdrop-filter:var(--wu-blur,blur(18px));animation:wu-proactive-in .5s cubic-bezier(.2,1.3,.4,1)}
@keyframes wu-proactive-in{from{opacity:0;transform:translateY(20px) scale(.94)}to{opacity:1;transform:none}}
/* v2.1 主动消息带回应选项 */
.wu-proactive-choices{align-items:flex-start;max-width:360px}
.wu-proactive-resolved{animation:wu-proactive-in .35s cubic-bezier(.2,1.3,.4,1),
  wu-proactive-out .5s ease 2.1s forwards}
@keyframes wu-proactive-out{to{opacity:0;transform:translateY(14px) scale(.96)}}
.wu-proactive-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
.wu-proactive-act{padding:5px 11px;border-radius:99px;font-size:11.5px;cursor:pointer;
  color:var(--wu-white);background:rgba(255,255,255,.13);
  border:1px solid rgba(255,200,240,.38);transition:background .16s,transform .12s}
.wu-proactive-act:hover:not(:disabled){background:rgba(255,255,255,.24);transform:translateY(-1px)}
.wu-proactive-act:active:not(:disabled){transform:translateY(0) scale(.97)}
.wu-proactive-act:disabled{opacity:.55;cursor:default}
.wu-proactive-act.is-busy{background:rgba(255,255,255,.28)}

/* v1.10 撑坏抖动 */
.wu-art-shake{animation:wu-shake .4s infinite}
@keyframes wu-shake{0%,100%{transform:translate(calc(var(--wu-shake,0) * -1),0)}50%{transform:translate(var(--wu-shake,0),0)}}

/* v1.10 饱食光环叠加层 */
.wu-art-aura-full{position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen;
  background:radial-gradient(70% 70% at 50% 50%, rgba(255,180,100,.12), transparent 70%);
  opacity:calc(var(--wu-fullness,0) * 0.6);transition:opacity .6s}

/* v1.10 饥饿星光漂浮 */
.wu-art-hunger-sparkles{position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen;
  background-image:radial-gradient(1px 1px at 30% 40%, #c64dff, transparent 50%),
                    radial-gradient(1px 1px at 70% 55%, #c64dff, transparent 50%),
                    radial-gradient(1.5px 1.5px at 50% 70%, #c64dff, transparent 50%),
                    radial-gradient(1px 1px at 40% 30%, #c64dff, transparent 50%);
  opacity:calc(var(--wu-hunger,0) * 0.5);animation:wu-hunger-drift 3s ease-in-out infinite}
@keyframes wu-hunger-drift{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}

/* v1.10 润滑高光流动膜 */
.wu-art-lubrication{position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(180deg, rgba(180,220,255,.08) 0%, transparent 50%);
  opacity:calc(var(--wu-lub-shine,0) * 0.8);animation:wu-lub-flow 4s ease-in-out infinite}
@keyframes wu-lub-flow{0%,100%{transform:translateY(-5%)}50%{transform:translateY(5%)}}

/* v1.10 撑坏裂纹闪烁 */
.wu-art-crack{position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen;
  background:linear-gradient(0deg, rgba(255,77,106,.15) 0%, transparent 40%);
  animation:wu-crack-pulse 1s infinite}
@keyframes wu-crack-pulse{0%,100%{opacity:.5}50%{opacity:.9}}

/* v1.10 SVG 饱食光环呼吸 */
.wu-sat-ring{animation:wu-sat-breathe 3s ease-in-out infinite}
@keyframes wu-sat-breathe{0%,100%{opacity:.15}50%{opacity:.4}}

/* v1.10 SVG 饥饿粒子漂移 */
.wu-hunger-particles{animation:wu-particle-drift 4s ease-in-out infinite}
@keyframes wu-particle-drift{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}

/* v1.10 .wu-hero 视觉中心 */
.wu-hero{position:relative;display:flex;flex-direction:column;align-items:center;gap:18px;padding:24px 16px;background:linear-gradient(135deg,rgba(100,40,120,.18),rgba(30,60,120,.12));border-radius:var(--wu-radius,20px);border:1px solid rgba(255,180,220,.15);overflow:hidden}
.wu-hero::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at center, rgba(255,100,180,.08) 0%, transparent 60%);pointer-events:none}
.wu-hero-status-row{display:grid;grid-template-columns:repeat(7,minmax(60px,1fr));gap:10px;width:100%;position:relative;z-index:1}
.wu-hero-chip{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px;background:rgba(0,0,0,.2);border-radius:10px;border:1px solid rgba(255,255,255,.06)}
.wu-hero-chip-label{font-size:10.5px;color:#888;font-weight:600;letter-spacing:.5px}
.wu-hero-chip strong{font-size:13px;color:var(--wu-white,#fff);font-weight:700}
.wu-hero-chip .wu-meter{width:100%!important;height:5px!important;border-radius:3px!important}
.wu-hero-art-size{display:flex;align-items:center;gap:10px;font-size:11px;color:#777;position:relative;z-index:1}
.wu-hero-fx-toggle{display:flex;align-items:center;gap:8px;padding:6px 12px;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.08);border-radius:var(--wu-radius-sm,12px);font-size:11px;color:#aaa;cursor:pointer;user-select:none;transition:all .15s;position:relative;z-index:1}
.wu-hero-fx-toggle:hover{background:rgba(255,180,220,.15);border-color:rgba(255,180,220,.35);color:var(--wu-white,#fff)}
.wu-hero-fx-toggle .fx-on{color:#6ef09a;font-weight:700}
.wu-hero-fx-toggle .fx-off{color:#ff6a8a;font-weight:700}

/* v1.10.2 淫欲池 */
.wu-lust-pool{display:flex;flex-direction:column;gap:6px;padding:12px 16px;background:linear-gradient(135deg,rgba(120,60,180,.18),rgba(200,80,160,.10));border:1px solid rgba(200,140,255,.22);border-radius:var(--wu-radius-sm,14px);min-width:180px;position:relative;z-index:1}
.wu-lust-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:#c9a8ff;font-weight:600}
.wu-lust-tier{font-style:normal;font-size:10px;padding:1px 7px;border-radius:8px;background:rgba(200,140,255,.22);color:#e8d0ff}
.wu-lust-count{display:flex;align-items:baseline;gap:5px}
.wu-lust-count strong{font-size:22px;color:var(--wu-white,#fff);line-height:1}
.wu-lust-count span{font-size:10px;color:#998}
.wu-lust-bar{height:4px;background:rgba(0,0,0,.35);border-radius:2px;overflow:hidden}
.wu-lust-bar i{display:block;height:100%;background:linear-gradient(90deg,#c86eff,#ff6ec4);border-radius:2px;transition:width .4s}
.wu-lust-meta{display:flex;justify-content:space-between;font-size:9.5px;color:#887}
.wu-bathe-btn{margin-top:2px;padding:5px 10px;font-size:11px;font-weight:600;color:#e8d0ff;background:rgba(140,80,200,.28);border:1px solid rgba(200,140,255,.4);border-radius:10px;cursor:pointer;transition:all .15s}
.wu-bathe-btn:hover{background:rgba(200,120,255,.45);border-color:rgba(230,180,255,.7);color:var(--wu-white,#fff)}
.wu-bathe-btn:active{transform:scale(.96)}

/* v1.10.3 洗澡三轴表单 */
.wu-bathe-form{display:flex;flex-direction:column;gap:6px;margin-top:4px}
.wu-bathe-row{display:flex;align-items:center;gap:5px;font-size:10px;color:#998}
.wu-bathe-row > span{min-width:26px;color:#776}
.wu-bathe-opt{flex:1;padding:4px 6px;font-size:10.5px;color:#bba;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.08);border-radius:8px;cursor:pointer;transition:all .12s}
.wu-bathe-opt:hover{background:rgba(200,140,255,.2);color:#e8d0ff}
.wu-bathe-opt.on{background:rgba(200,120,255,.45);border-color:rgba(230,180,255,.7);color:var(--wu-white,#fff);font-weight:700}
.wu-bathe-actions{display:flex;gap:5px;margin-top:2px}
.wu-bathe-go{flex:2;padding:6px;font-size:11px;font-weight:700;color:var(--wu-white,#fff);background:linear-gradient(135deg,#a855f7,#ec4899);border:none;border-radius:9px;cursor:pointer;transition:all .15s}
.wu-bathe-go:hover{filter:brightness(1.15)}
.wu-bathe-go:active{transform:scale(.97)}
.wu-bathe-cancel{flex:1;padding:6px;font-size:11px;color:#998;background:rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.08);border-radius:9px;cursor:pointer}
.wu-bathe-cancel:hover{color:#ccc}

/* ============ v1.10.4 总览舞台：子宫图 + 人物形象 ============ */
.wu-stage{display:flex;flex-direction:column;gap:14px;padding:20px;background:linear-gradient(140deg,rgba(70,25,95,.22),rgba(20,40,90,.14));border:1px solid rgba(255,180,220,.13);border-radius:var(--wu-radius,22px)}
.wu-stage-art{display:flex;align-items:center;justify-content:center;min-width:0;width:100%}
.wu-stage-art .wu-art{max-width:100%!important;margin:0 auto}
.wu-stage-bar{display:flex;align-items:center;gap:12px;padding:0 4px}
.wu-stage-tag{font-size:11px;padding:3px 10px;border-radius:10px;background:rgba(255,180,220,.13);color:#e8d0ff;font-weight:600;letter-spacing:.4px}
.wu-stage-size{flex:1;display:flex;justify-content:flex-end}
.wu-stage-size input[type=range]{width:130px;opacity:.5;transition:opacity .2s}
.wu-stage-size input[type=range]:hover{opacity:1}

/* v1.10.5 下部：人物形象 + 心情并排 */
.wu-stage-lower{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:16px;align-items:start}
@media (max-width:780px){
  .wu-stage-lower{grid-template-columns:1fr}
}
.wu-stage-avatar{display:flex;min-width:0}
.wu-stage-avatar > *{width:100%}
.wu-stage-soul{display:flex;min-width:0}
.wu-stage-soul > *{width:100%}

/* v1.11.2 子宫图正下方的 7 项指标 */
.wu-stage-metrics{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;width:100%;padding:12px 14px;background:rgba(0,0,0,.22);border:1px solid rgba(255,180,220,.1);border-radius:var(--wu-radius-sm,14px)}
.wu-stage-metric{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0}
.wu-stage-metric span{font-size:9.5px;color:#8a7a9a;font-weight:600;letter-spacing:.4px;white-space:nowrap}
.wu-stage-metric strong{font-size:13px;color:var(--wu-white,#fff);font-weight:800}
.wu-stage-metric .wu-meter{width:100%!important;height:4px!important;border-radius:2px!important}
@media (max-width:780px){.wu-stage-metrics{grid-template-columns:repeat(4,1fr)}}

/* v1.11.2 特效开关（在子宫图下方） */
.wu-stage-fx{padding:5px 11px;font-size:10.5px;font-weight:700;color:#887;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.1);border-radius:9px;cursor:pointer;white-space:nowrap;transition:all .15s}
.wu-stage-fx.on{color:#6ef09a;background:rgba(110,240,154,.16);border-color:rgba(110,240,154,.4)}
.wu-stage-fx:hover{filter:brightness(1.22)}

/* 人物卡压缩：图片限高，不抢主图戏 */
.wu-stage-avatar .wu-avatar-stage{max-height:200px}
.wu-stage-avatar .wu-avatar-img{max-height:200px;object-fit:cover;object-position:center 22%}
.wu-stage-soul .wu-card{padding:14px 16px}

/* ============ v1.10.4 浴殿页 ============ */
.wu-bath-page{display:grid;grid-template-columns:minmax(260px,1fr) 1.7fr;gap:18px;align-items:start}
@media (max-width:880px){.wu-bath-page{grid-template-columns:1fr}}

/* 左：淫欲池大卡 */
.wu-lust-big{display:flex;flex-direction:column;gap:12px;padding:20px;background:linear-gradient(150deg,rgba(120,50,180,.24),rgba(200,70,150,.12));border:1px solid rgba(200,140,255,.26);border-radius:var(--wu-radius,20px)}
.wu-lust-big-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:#c9a8ff;font-weight:700}
.wu-tier-badge{font-style:normal;font-size:10.5px;padding:2px 9px;border-radius:9px;background:rgba(200,140,255,.22);color:#e8d0ff;white-space:nowrap}
.wu-tier-badge.lv3{background:rgba(120,200,255,.24);color:#bfe6ff}
.wu-tier-badge.lv4{background:rgba(255,160,220,.28);color:#ffd6ef}
.wu-tier-badge.lv5{background:rgba(255,190,120,.3);color:#ffe4bf}
.wu-tier-badge.lv6{background:linear-gradient(135deg,rgba(255,215,100,.5),rgba(255,120,200,.45));color:var(--wu-white,#fff)}
.wu-lust-big-num{display:flex;align-items:baseline;gap:7px}
.wu-lust-big-num strong{font-size:44px;line-height:1;color:var(--wu-white,#fff);font-weight:800;letter-spacing:-1px}
.wu-lust-big-num span{font-size:12px;color:#a89}
.wu-lust-big-bar{height:6px;background:rgba(0,0,0,.4);border-radius:3px;overflow:hidden}
.wu-lust-big-bar i{display:block;height:100%;background:linear-gradient(90deg,#c86eff,#ff6ec4);border-radius:3px;transition:width .5s cubic-bezier(.4,0,.2,1)}
.wu-lust-hint{margin:0;font-size:10.5px;line-height:1.5;color:#8a7a9a}
.wu-lust-stats{display:grid;grid-template-columns:1fr 1fr;gap:8px 14px;padding-top:10px;border-top:1px solid rgba(255,255,255,.07)}
.wu-lust-stats > div{display:flex;flex-direction:column;gap:1px}
.wu-lust-stats em{font-style:normal;font-size:9.5px;color:#887}
.wu-lust-stats b{font-size:13px;color:#e8d0ff;font-weight:700}

/* 右：洗澡面板 */
.wu-bath-right{display:flex;flex-direction:column;gap:16px;padding:22px;background:rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.07);border-radius:var(--wu-radius,20px)}
.wu-bath-head h3{margin:0 0 4px;font-size:15px;color:var(--wu-white,#fff);font-weight:700}
.wu-bath-head p{margin:0;font-size:11px;color:#887}
.wu-bath-group{display:flex;flex-direction:column;gap:7px}
.wu-bath-group label{font-size:11.5px;color:#9a8aab;font-weight:600;letter-spacing:.5px}
.wu-bath-opts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.wu-bath-card{display:flex;flex-direction:column;align-items:center;gap:2px;padding:11px 6px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);border-radius:var(--wu-radius-sm,12px);cursor:pointer;transition:all .15s}
.wu-bath-card:hover{background:rgba(200,140,255,.14);border-color:rgba(200,140,255,.3)}
.wu-bath-card.on{background:linear-gradient(140deg,rgba(168,85,247,.42),rgba(236,72,153,.32));border-color:rgba(230,180,255,.6);box-shadow:0 0 16px rgba(200,120,255,.22)}
.wu-bath-card b{font-size:13px;color:var(--wu-white,#fff);font-weight:700}
.wu-bath-card small{font-size:9.5px;color:#998;line-height:1.3;text-align:center}
.wu-bath-card.on small{color:#f0dcff}
.wu-bath-go-big{margin-top:4px;padding:13px;font-size:14px;font-weight:800;letter-spacing:1px;color:var(--wu-white,#fff);background:linear-gradient(135deg,#a855f7,#ec4899);border:none;border-radius:var(--wu-radius-sm,14px);cursor:pointer;transition:all .18s}
.wu-bath-go-big:hover:not(:disabled){filter:brightness(1.14);box-shadow:0 6px 22px rgba(200,80,200,.32)}
.wu-bath-go-big:active:not(:disabled){transform:scale(.985)}
.wu-bath-go-big.busy,.wu-bath-go-big:disabled{opacity:.55;cursor:wait}

/* v1.10.4 总览：人物形象栈（头像 + 心情） */
.wu-stage-avatar-stack{display:flex;flex-direction:column;gap:12px;width:100%;align-items:center}
.wu-stage-avatar-stack > *{width:100%}

/* v1.10.4 趋势页：核心指标横条（从总览搬来） */
.wu-metrics-row{display:grid;grid-template-columns:repeat(7,minmax(64px,1fr));gap:10px;padding:14px 16px;background:rgba(0,0,0,.2);border:1px solid rgba(255,255,255,.06);border-radius:var(--wu-radius,16px);margin-bottom:4px}
.wu-metric-chip{display:flex;flex-direction:column;align-items:center;gap:4px}
.wu-metric-chip span{font-size:10px;color:#8a7a9a;font-weight:600;letter-spacing:.4px}
.wu-metric-chip strong{font-size:14px;color:var(--wu-white,#fff);font-weight:700}
.wu-metric-chip .wu-meter{width:100%!important;height:5px!important;border-radius:3px!important}
@media (max-width:880px){.wu-metrics-row{grid-template-columns:repeat(4,1fr)}}

/* v1.10.4 设置页：特效包开关 */
.wu-fx-row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 16px;background:rgba(0,0,0,.2);border:1px solid rgba(255,255,255,.07);border-radius:var(--wu-radius-sm,14px);margin-bottom:6px}
.wu-fx-row > div{display:flex;flex-direction:column;gap:3px;min-width:0}
.wu-fx-row b{font-size:12.5px;color:#e8d0ff}
.wu-fx-row small{font-size:10px;color:#887;line-height:1.4}
.wu-fx-switch{min-width:64px;padding:7px 14px;font-size:12px;font-weight:800;letter-spacing:1px;color:#887;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.1);border-radius:10px;cursor:pointer;transition:all .16s}
.wu-fx-switch.on{color:#0a2;background:rgba(110,240,154,.18);border-color:rgba(110,240,154,.45)}
.wu-fx-switch:hover{filter:brightness(1.2)}

/* ============ v1.10.6 姿势性知识 ============ */
.wu-pose-en{font-style:normal;font-size:9.5px;color:#887;margin-left:4px;letter-spacing:.3px}
.wu-int-1,.wu-int-2{background:rgba(110,200,255,.16);color:#9fd8ff}
.wu-int-3{background:rgba(255,200,110,.18);color:#ffd894}
.wu-int-4{background:rgba(255,150,90,.2);color:#ffb98a}
.wu-int-5{background:rgba(255,90,130,.22);color:#ff9ab0}
.wu-pose-tip{margin-top:5px;font-size:10.5px;color:#9a8aab}
.wu-pose-tip summary{cursor:pointer;color:#c9a8ff;list-style:none;user-select:none;padding:2px 0}
.wu-pose-tip summary::-webkit-details-marker{display:none}
.wu-pose-tip summary:hover{color:#e8d0ff}
.wu-pose-tip p{margin:5px 0 0;padding:8px 10px;line-height:1.65;background:rgba(160,100,255,.09);border-left:2px solid rgba(200,140,255,.45);border-radius:0 8px 8px 0;color:#b8a8c8}

/* 养护页联动窗口提示 */
.wu-link-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:8px;font-size:9.5px;font-weight:600;background:rgba(110,240,154,.16);color:#8ff0b0;margin-left:6px}
.wu-link-badge.recover{background:rgba(110,200,255,.16);color:#9fd8ff}
.wu-link-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}
.wu-link-row .wu-link-badge{margin-left:0}

/* ============ v1.11.0 做爱页面 ============ */
.wu-fuck-page{display:flex;flex-direction:column;gap:14px}

/* 顶部状态条 */
.wu-fuck-status{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;padding:14px 16px;background:linear-gradient(135deg,rgba(140,40,110,.18),rgba(60,20,80,.14));border:1px solid rgba(255,140,200,.16);border-radius:var(--wu-radius,16px)}
.wu-fuck-stat{display:flex;flex-direction:column;align-items:center;gap:2px}
.wu-fuck-stat em{font-style:normal;font-size:9.5px;color:#9a8aab;letter-spacing:.4px}
.wu-fuck-stat b{font-size:17px;color:var(--wu-white,#fff);font-weight:800}
.wu-fuck-stat b.bad{color:#ff8a9e}
@media (max-width:780px){.wu-fuck-status{grid-template-columns:repeat(3,1fr)}}

/* 双栏 */
.wu-fuck-grid{display:grid;grid-template-columns:1.3fr 1fr;gap:16px;align-items:start}
@media (max-width:900px){.wu-fuck-grid{grid-template-columns:1fr}}
.wu-fuck-left,.wu-fuck-right{display:flex;flex-direction:column;gap:14px;min-width:0}

.wu-fuck-section{display:flex;flex-direction:column;gap:12px;padding:16px;background:rgba(0,0,0,.2);border:1px solid rgba(255,255,255,.07);border-radius:var(--wu-radius,16px)}
.wu-fuck-section-head{display:flex;align-items:center;justify-content:space-between}
.wu-fuck-section-head b{font-size:13px;color:var(--wu-white,#fff)}
.wu-fuck-reroll{padding:4px 10px;font-size:10.5px;color:#c9a8ff;background:rgba(160,100,255,.16);border:1px solid rgba(200,140,255,.3);border-radius:8px;cursor:pointer}
.wu-fuck-reroll:hover{background:rgba(200,140,255,.3);color:var(--wu-white,#fff)}

/* 当前姿势 */
.wu-fuck-pose-cur{display:flex;flex-direction:column;gap:4px;padding:12px;background:linear-gradient(140deg,rgba(200,80,160,.16),rgba(120,60,200,.12));border-radius:var(--wu-radius-sm,12px);border:1px solid rgba(255,160,220,.2)}
.wu-fuck-pose-cur strong{font-size:15px;color:var(--wu-white,#fff)}
.wu-fuck-pose-cur em{font-style:normal;font-size:10px;color:#a898b8;letter-spacing:.4px}
.wu-fuck-pose-cur .wu-pose-tip{margin-top:4px}

.wu-fuck-poses-toggle{padding:7px;font-size:11px;color:#9a8aab;background:rgba(255,255,255,.03);border:1px dashed rgba(255,255,255,.12);border-radius:10px;cursor:pointer;transition:all .14s}
.wu-fuck-poses-toggle:hover{color:#ddd;border-color:rgba(200,140,255,.4);background:rgba(200,140,255,.1)}

.wu-fuck-poses-wrap{display:flex;flex-direction:column;gap:10px;max-height:330px;overflow-y:auto;padding:2px}
.wu-fuck-poses-group{display:flex;flex-direction:column;gap:6px}
.wu-fuck-poses-head{display:flex;align-items:center;justify-content:space-between;padding:0 2px;font-size:11px;color:#c9b8e8}
.wu-fuck-poses-head b{font-weight:700;color:#e6d6ff}
.wu-fuck-poses-head span{font-size:9.5px;color:#8a7aa0}
.wu-fuck-poses-wrap .wu-fuck-poses{max-height:none;overflow:visible;padding:0}
.wu-know-cats{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.wu-know-cat{padding:5px 9px;font-size:10.5px;color:#a99ac0;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.09);border-radius:8px;cursor:pointer;transition:all .13s}
.wu-know-cat:hover{color:#e6d6ff;border-color:rgba(200,140,255,.4)}
.wu-know-cat.on{color:var(--wu-white,#fff);background:linear-gradient(140deg,rgba(255,90,160,.34),rgba(160,60,220,.26));border-color:rgba(255,160,220,.5)}

/* ============ v1.13.0 性知识宝库 ============ */
.wu-know-toolbar{display:flex;align-items:center;gap:12px;margin-bottom:10px}
.wu-know-search{flex:1;padding:9px 14px;font-size:12px;color:var(--wu-white,#fff);background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.1);border-radius:11px;outline:none;transition:all .15s}
.wu-know-search:focus{border-color:rgba(200,140,255,.5);background:rgba(160,100,255,.1)}
.wu-know-search::placeholder{color:#665}
.wu-know-hit{font-size:10.5px;color:#8a7a9a;white-space:nowrap}
.wu-know-groups{display:flex;flex-direction:column;gap:10px;margin-bottom:12px}
.wu-know-group{padding:10px 12px;background:rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.06);border-radius:var(--wu-radius-sm,12px)}
.wu-know-group-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:7px}
.wu-know-group-head b{font-size:12px;color:#c9a8ff}
.wu-know-era{font-style:normal;font-size:9px;padding:2px 7px;border-radius:6px;background:rgba(255,200,110,.14);color:#ffd894;margin-left:6px}
.wu-know-source{margin:4px 0 0;font-size:10px;color:#7a6a8a}
.wu-know-tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}
.wu-know-tags span{font-size:9.5px;padding:2px 8px;border-radius:7px;background:rgba(160,100,255,.14);color:#c9a8ff}

/* ============ v5.0 姿势条目专有样式 ============ */
.wu-know-group-total{font-size:9.5px;color:#776}
.wu-know-era.pose{background:rgba(255,140,200,.16);color:#ffb8dc}

.wu-pose-stats{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.wu-pose-stat{display:inline-flex;align-items:center;gap:3px;padding:2px 7px;border-radius:7px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.07)}
.wu-pose-stat em{font-style:normal;font-size:9px;color:#887}
.wu-pose-lv{font-style:normal;font-size:9.5px;font-weight:800;padding:0 5px;border-radius:5px}
.wu-pose-lv.lv1{background:rgba(110,200,255,.2);color:#9fd8ff}
.wu-pose-lv.lv2{background:rgba(110,220,180,.2);color:#8ff0c8}
.wu-pose-lv.lv3{background:rgba(255,200,110,.2);color:#ffd894}
.wu-pose-lv.lv4{background:rgba(255,150,90,.22);color:#ffb98a}
.wu-pose-lv.lv5{background:rgba(255,90,130,.24);color:#ff9ab0}

.wu-know-item.is-pose{background:rgba(200,100,180,.06)}
.wu-know-item.is-pose:hover{background:rgba(200,100,180,.11);border-color:rgba(255,160,220,.28)}
.wu-know-item.is-pose.open{background:rgba(200,100,180,.14);border-color:rgba(255,160,220,.38)}
.wu-pose-suit{margin:8px 0 0;padding:8px 11px;font-size:11px;line-height:1.6;color:#e8c8ff;background:rgba(200,140,255,.1);border-left:2px solid rgba(200,140,255,.45);border-radius:0 8px 8px 0}
.wu-know-sub{display:block;font-size:11px;color:#c9a8ff;margin-bottom:5px}
.wu-know-list{max-height:min(58vh,720px);overflow-y:auto;padding-right:6px}
.wu-know-list::-webkit-scrollbar{width:8px}
.wu-know-list::-webkit-scrollbar-thumb{background:rgba(200,140,255,.35);border-radius:4px}
.wu-know-list{display:flex;flex-direction:column;gap:8px;max-height:520px;overflow-y:auto;padding-right:2px}
.wu-know-item{padding:10px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.07);border-radius:10px}
.wu-know-item.open{background:rgba(160,100,255,.08);border-color:rgba(200,140,255,.32)}
.wu-know-head{display:flex;align-items:center;justify-content:space-between;width:100%;gap:8px;padding:0;background:none;border:0;cursor:pointer;text-align:left}
.wu-know-head b{font-size:12.5px;color:#f2ebff;font-weight:700;line-height:1.3}
.wu-know-head span{flex:none;font-size:9.5px;color:#9a8aab}
.wu-know-summary{margin:5px 0 0;font-size:10.5px;line-height:1.55;color:#b9a8d0}
.wu-know-body{margin-top:8px;padding-top:8px;border-top:1px dashed rgba(255,255,255,.1)}
.wu-know-body p{margin:0 0 8px;font-size:11px;line-height:1.75;color:#cbc0dd}
.wu-know-body ul{margin:0 0 8px;padding-left:16px}
.wu-know-body li{font-size:10.5px;line-height:1.7;color:#bcb0cf;margin-bottom:3px}
.wu-know-caution{margin:0;padding:7px 9px;font-size:10.5px;line-height:1.6;color:#ffc9a8;background:rgba(255,140,80,.09);border-left:2px solid rgba(255,150,90,.5);border-radius:0 8px 8px 0}
.wu-know-empty{margin:0;padding:16px;text-align:center;font-size:11px;color:#9a8aab}
.wu-fuck-poses{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;max-height:280px;overflow-y:auto;padding:2px}
.wu-fuck-pose{display:flex;flex-direction:column;align-items:center;gap:2px;padding:9px 5px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);border-radius:10px;cursor:pointer;transition:all .13s}
.wu-fuck-pose:hover{background:rgba(200,140,255,.16);border-color:rgba(200,140,255,.35)}
.wu-fuck-pose.on{background:linear-gradient(140deg,rgba(255,90,160,.4),rgba(160,60,220,.3));border-color:rgba(255,160,220,.6);box-shadow:0 0 14px rgba(255,100,180,.22)}
.wu-fuck-pose b{font-size:11.5px;color:var(--wu-white,#fff);font-weight:700;text-align:center;line-height:1.25}
.wu-fuck-pose small{font-size:8.5px;color:#887;text-align:center;line-height:1.2}
.wu-fuck-pose span{font-size:8.5px;padding:0 5px;border-radius:6px;font-weight:700}

/* 参数行 */
.wu-fuck-row{display:flex;flex-direction:column;gap:6px}
.wu-fuck-label{display:flex;align-items:baseline;gap:8px}
.wu-fuck-label b{font-size:11.5px;color:#ddd;font-weight:700}
.wu-fuck-label small{font-size:9.5px;color:#776;line-height:1.3}
.wu-fuck-opts{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.wu-fuck-opts.rhythm{grid-template-columns:repeat(4,1fr)}
.wu-fuck-opt{padding:8px 4px;font-size:12px;font-weight:700;color:#a898b8;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);border-radius:9px;cursor:pointer;transition:all .13s}
.wu-fuck-opt:hover{background:rgba(255,160,200,.14);color:#ffd0e0}
.wu-fuck-opt.on{background:linear-gradient(140deg,rgba(255,90,160,.45),rgba(200,60,180,.35));border-color:rgba(255,160,220,.6);color:var(--wu-white,#fff);box-shadow:0 0 12px rgba(255,90,160,.25)}

/* 滑块 */
.wu-fuck-slider{display:flex;align-items:center;gap:10px}
.wu-fuck-slider input[type=range]{flex:1;accent-color:#ff5ea8}
.wu-fuck-slider em{font-style:normal;font-size:11px;color:#ffd0e0;font-weight:700;min-width:52px;text-align:right}

/* 开关行 */
.wu-fuck-toggle{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.05)}
.wu-fuck-toggle:last-child{border-bottom:none}
.wu-fuck-toggle > div{display:flex;flex-direction:column;gap:1px;min-width:0}
.wu-fuck-toggle b{font-size:11.5px;color:#ddd}
.wu-fuck-toggle small{font-size:9px;color:#776;line-height:1.3}
.wu-fuck-sw{min-width:52px;padding:5px 10px;font-size:10.5px;font-weight:800;color:#887;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.1);border-radius:9px;cursor:pointer;transition:all .14s}
.wu-fuck-sw.on{color:var(--wu-white,#fff);background:linear-gradient(140deg,rgba(255,90,160,.5),rgba(200,60,180,.4));border-color:rgba(255,160,220,.55)}

/* 结果卡 */
.wu-fuck-result{padding:14px;border-radius:var(--wu-radius-sm,14px);display:flex;flex-direction:column;gap:5px}
.wu-fuck-result.ok{background:linear-gradient(140deg,rgba(110,240,154,.14),rgba(60,180,140,.08));border:1px solid rgba(110,240,154,.28)}
.wu-fuck-result.fail{background:rgba(255,90,120,.12);border:1px solid rgba(255,90,120,.28)}
.wu-fuck-result-head{display:flex;align-items:center;justify-content:space-between}
.wu-fuck-result-head b{font-size:13px;color:var(--wu-white,#fff)}
.wu-fuck-result-head em{font-style:normal;font-size:11px;color:#8ff0b0;font-weight:700}
.wu-fuck-result p{margin:0;font-size:11px;color:#c8b8d8;line-height:1.5}
.wu-fuck-overflow{color:#ffb060!important;font-weight:600}
.wu-fuck-cd{color:#9a8aab!important;font-size:10px!important}

/* 大按钮 */
.wu-fuck-go{padding:15px;font-size:15px;font-weight:800;letter-spacing:1.5px;color:var(--wu-white,#fff);background:linear-gradient(135deg,#ff4d94,#c026d3);border:none;border-radius:var(--wu-radius-sm,15px);cursor:pointer;transition:all .18s}
.wu-fuck-go:hover:not(:disabled){filter:brightness(1.14);box-shadow:0 8px 26px rgba(220,60,160,.36);transform:translateY(-1px)}
.wu-fuck-go:active:not(:disabled){transform:scale(.985)}
.wu-fuck-go.busy,.wu-fuck-go:disabled{opacity:.55;cursor:wait}

/* 阻塞页 */
.wu-fuck-blocked{display:flex;flex-direction:column;align-items:center;gap:12px;padding:44px 24px;text-align:center;background:rgba(0,0,0,.2);border:1px solid rgba(255,255,255,.07);border-radius:var(--wu-radius,20px)}
.wu-fuck-blocked-icon{font-size:44px}
.wu-fuck-blocked h3{margin:0;font-size:17px;color:var(--wu-white,#fff)}
.wu-fuck-blocked p{margin:0;max-width:440px;font-size:12px;line-height:1.7;color:#9a8aab}
.wu-fuck-blocked-actions{display:flex;flex-direction:column;align-items:center;gap:6px;margin-top:6px}
.wu-fuck-blocked-actions button{padding:9px 18px;font-size:12px;font-weight:700;color:var(--wu-white,#fff);background:rgba(255,90,140,.28);border:1px solid rgba(255,120,160,.4);border-radius:11px;cursor:pointer}
.wu-fuck-blocked-actions button:hover{background:rgba(255,90,140,.45)}
.wu-fuck-warn{font-size:9.5px;color:#887}

/* ============ v1.12.0 性知识手册 ============ */
.wu-know-page{display:flex;flex-direction:column;gap:16px}
.wu-know-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
.wu-know-head h2{margin:0 0 4px;font-size:17px;color:var(--wu-white,#fff);letter-spacing:.5px}
.wu-know-head p{margin:0;font-size:11px;color:#887}
.wu-know-search{min-width:240px;padding:9px 14px;font-size:12px;color:var(--wu-white,#fff);background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.1);border-radius:var(--wu-radius-sm,12px);outline:none;transition:all .15s}
.wu-know-search:focus{border-color:rgba(200,140,255,.5);background:rgba(160,100,255,.1)}
.wu-know-search::placeholder{color:#665}

.wu-know-cats{display:flex;flex-wrap:wrap;gap:8px}
.wu-know-cat{padding:7px 14px;font-size:11.5px;font-weight:600;color:#a898b8;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.08);border-radius:11px;cursor:pointer;transition:all .14s;white-space:nowrap}
.wu-know-cat:hover{background:rgba(200,140,255,.14);color:#e0d0f0}
.wu-know-cat.on{color:var(--wu-white,#fff);background:linear-gradient(140deg,rgba(168,85,247,.42),rgba(236,72,153,.3));border-color:rgba(230,180,255,.55);box-shadow:0 0 14px rgba(200,120,255,.2)}

.wu-know-list{display:flex;flex-direction:column;gap:10px;max-height:min(66vh,820px);overflow-y:auto;padding-right:6px}
.wu-know-list::-webkit-scrollbar{width:8px}
.wu-know-list::-webkit-scrollbar-track{background:rgba(0,0,0,.2);border-radius:4px}
.wu-know-list::-webkit-scrollbar-thumb{background:rgba(200,140,255,.35);border-radius:4px}
.wu-know-list::-webkit-scrollbar-thumb:hover{background:rgba(200,140,255,.6)}

.wu-know-card{padding:13px 16px;background:rgba(0,0,0,.2);border:1px solid rgba(255,255,255,.07);border-radius:var(--wu-radius-sm,14px);transition:all .16s}
.wu-know-card:hover{border-color:rgba(200,140,255,.25);background:rgba(160,100,255,.06)}
.wu-know-card.open{background:rgba(160,100,255,.1);border-color:rgba(200,140,255,.35)}
.wu-know-card-head{display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer}
.wu-know-card-title{display:flex;align-items:center;gap:9px;min-width:0}
.wu-know-card-title strong{font-size:13.5px;color:var(--wu-white,#fff);font-weight:700}
.wu-know-tag{font-size:9px;padding:2px 7px;border-radius:7px;background:rgba(200,140,255,.18);color:#d8b8ff;white-space:nowrap}
.wu-know-arrow{font-size:17px;color:#887;font-weight:300;flex-shrink:0;line-height:1}
.wu-know-card.open .wu-know-arrow{color:#c9a8ff}
.wu-know-summary{margin:6px 0 0;font-size:11.5px;color:#9a8aab;line-height:1.55}
.wu-know-body{margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,.07);display:flex;flex-direction:column;gap:12px}
.wu-know-content{margin:0;font-size:12px;color:#c0b0d0;line-height:1.85;text-align:justify}
.wu-know-tips b{display:block;font-size:11.5px;color:#8ff0b0;margin-bottom:6px}
.wu-know-tips ul{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px}
.wu-know-tips li{font-size:11.5px;color:#b8a8c8;line-height:1.65}
.wu-know-caution{padding:10px 12px;background:rgba(255,90,120,.1);border-left:2px solid rgba(255,90,120,.5);border-radius:0 9px 9px 0}
.wu-know-caution b{display:block;font-size:11.5px;color:#ff9eb5;margin-bottom:5px}
.wu-know-caution p{margin:0;font-size:11.5px;color:#e0b0c0;line-height:1.7}
.wu-know-empty,.wu-know-loading,.wu-know-err{padding:40px;text-align:center;font-size:12.5px;color:#887}
.wu-know-err{color:#ff8a9e}

/* 姿势分组 */
.wu-fuck-poses-wrap{display:flex;flex-direction:column;gap:14px;max-height:340px;overflow-y:auto;padding:2px 4px 2px 2px}
.wu-fuck-poses-wrap::-webkit-scrollbar{width:6px}
.wu-fuck-poses-wrap::-webkit-scrollbar-thumb{background:rgba(200,140,255,.3);border-radius:3px}
.wu-fuck-poses-group{display:flex;flex-direction:column;gap:7px}
.wu-fuck-poses-head{display:flex;align-items:center;justify-content:space-between}
.wu-fuck-poses-head b{font-size:11.5px;color:#c9a8ff}
.wu-fuck-poses-head span{font-size:9.5px;color:#776}

/* ============ v1.10.5 养护页（淫欲池 + 喂养 + 洗澡合并） ============ */
.wu-care-page{display:grid;grid-template-columns:minmax(240px,1fr) 1.6fr;gap:16px;align-items:start}
@media (max-width:880px){.wu-care-page{grid-template-columns:1fr}}
.wu-care-left{display:flex;flex-direction:column;gap:14px;min-width:0}

/* 喂养块（在养护页左栏） */
.wu-feed-block{display:flex;flex-direction:column;gap:10px;padding:16px;background:rgba(0,0,0,.18);border:1px solid rgba(255,255,255,.07);border-radius:var(--wu-radius,16px)}
.wu-feed-block-head{display:flex;align-items:center;justify-content:space-between}
.wu-feed-block-head b{font-size:13px;color:var(--wu-white,#fff)}
.wu-feed-stage{font-style:normal;font-size:10px;padding:2px 8px;border-radius:8px;background:rgba(255,180,100,.16);color:#ffd0a0}
.wu-feed-stage.stage-overfilled{background:rgba(255,80,110,.2);color:#ffb0c0}
.wu-feed-stage.stage-starving,.wu-feed-stage.stage-hungry{background:rgba(180,100,255,.2);color:#d8b8ff}
.wu-feed-rows{display:flex;flex-direction:column;gap:7px}
.wu-feed-item{display:flex;align-items:center;gap:8px}
.wu-feed-item span{font-size:10.5px;color:#8a7a9a;min-width:28px}
.wu-feed-item .wu-meter{flex:1;height:6px!important}
.wu-feed-item strong{font-size:12px;color:var(--wu-white,#fff);min-width:26px;text-align:right}
.wu-feed-warn{margin:0;font-size:10.5px;color:#ff9eb5;line-height:1.5}
.wu-feed-doses{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.wu-dose{padding:7px 4px;font-size:11px;font-weight:600;color:#bba;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);border-radius:9px;cursor:pointer;transition:all .13s}
.wu-dose:hover{background:rgba(255,180,120,.16);color:#ffd6b0}
.wu-dose.on{background:linear-gradient(140deg,rgba(255,160,80,.42),rgba(255,110,180,.3));border-color:rgba(255,190,140,.5);color:var(--wu-white,#fff)}
.wu-feed-go{padding:9px;font-size:12.5px;font-weight:700;color:var(--wu-white,#fff);background:linear-gradient(135deg,#ff9a4d,#ff5ea8);border:none;border-radius:11px;cursor:pointer;transition:all .15s}
.wu-feed-go:hover:not(:disabled){filter:brightness(1.13)}
.wu-feed-go:disabled{opacity:.45;cursor:not-allowed}

/* ============ v1.10.5 记录页（趋势 + 日志合并） ============ */
.wu-records{display:flex;flex-direction:column;gap:14px}
.wu-records-tabs{display:flex;gap:8px}
.wu-records-tab{padding:8px 18px;font-size:12px;font-weight:600;color:#998;background:rgba(0,0,0,.22);border:1px solid rgba(255,255,255,.07);border-radius:11px;cursor:pointer;transition:all .14s}
.wu-records-tab:hover{color:#ddd;background:rgba(255,180,220,.1)}
.wu-records-tab.on{color:var(--wu-white,#fff);background:linear-gradient(140deg,rgba(168,85,247,.4),rgba(236,72,153,.28));border-color:rgba(230,180,255,.5)}


.wu-proactive-emoji{font-size:30px;flex-shrink:0;filter:drop-shadow(0 0 10px rgba(255,200,240,.6))}
.wu-proactive-body{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}
.wu-proactive-body strong{font-size:12px;color:#ffd9f2}
.wu-proactive-body span{font-size:13px;color:var(--wu-white,#fff);line-height:1.5}
.wu-proactive-close{align-self:flex-start;flex-shrink:0;font-size:16px;color:rgba(255,255,255,.75);border:none;background:transparent}
/* 聊天页:她记得的事 */
.wu-chat-memory-hint{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;
  padding:8px 12px;margin-bottom:10px;border-radius:10px;font-size:12px;
  border:1px solid rgba(var(--wu-pink-rgb),.28);background:linear-gradient(110deg,rgba(120,60,180,.2),rgba(200,60,140,.14));
  color:#f0c8ec}
.wu-chat-memory-text{font-size:11px;color:var(--wu-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}

/* ============================================================
   v2.23 页面级视觉统一
   ------------------------------------------------------------
   目标：每个 tab 页看起来是同一个插件里的同一类页面。
   做法：不动 JSX 结构，只用 CSS 把「页面根容器 / 卡片间距 /
   按钮层级 / 移动端」四处统一掉。所有颜色一律走 var(--wu-*)，
   这样 5 套主题（紫罗兰 / 鸣潮 / 卡拉彼丘 / 黑白深 / 黑白浅）都自动跟上。
   ============================================================ */

/* ---- 1. 页面根容器：统一 16px 内边距、12~16px 子元素间距 ---- */
/* .wu-page 是标记类，只有接了 PageHeader 的页面才带；老页面没有它也
 * 保持原样，属于纯增量。
 *
 * 注意：绝大多数页面根容器本来就是 flex column + gap:14px（wu-overview /
 * wu-fuck-page / wu-records / wu-game / wu-settings / wu-know-page）或
 * grid + gap:16px（wu-care-page），间距已经对了。所以这里**不再**给子元素
 * 加 margin —— 那会和现存的 gap 叠加成 28px，把页面撑散。
 * 只有「裸包一层 div」的内联 tab（压阀 / 播放器 / 仪表盘）需要
 * .wu-page-stack 补一份 flex gap。 */
.wu-page{min-width:0}
.wu-page-stack{display:flex;flex-direction:column;gap:14px;min-width:0}

/* 页头在 grid 容器（养护页双列）里横跨整行，不会被挤进左边一列 */
.wu-care-page > .wu-page-head{grid-column:1 / -1}

/* 页头在 flex column 容器里不要被压扁 */
.wu-overview > .wu-page-head,
.wu-fuck-page > .wu-page-head,
.wu-chat > .wu-page-head,
.wu-records > .wu-page-head,
.wu-game > .wu-page-head,
.wu-settings > .wu-page-head,
.wu-know-page > .wu-page-head{flex-shrink:0}

/* 聊天页根容器是 flex，加了页头后要改成纵向 flex */
.wu-chat{flex-direction:column}
.wu-chat-card{flex:1;min-height:0}

/* ---- 2. 卡片间距统一：Card 内部 14~16px，Card 之间 12~16px ---- */
.wu-card{padding:14px 16px 16px}
.wu-card-head{padding-bottom:10px}
/* 裸包的内联 tab 里，卡片之间按 14px 排（用 gap，不加 margin） */
.wu-page-stack > .wu-card + .wu-card{margin-top:0}

/* ---- 3. 按钮体系统一 ----------------------------------------
   规范四档：
     主行动   → .wu-game-go    (渐变 + 44px)
     次级     → .wu-game-again (幽灵 + 40px)
     应用确认 → .wu-ap-btn-apply
     取消次要 → .wu-ap-btn-ghost
   下面把语义相同、但历史上用了别的类名的按钮，统一到同一套
   尺寸/圆角/过渡上 —— 不改类名（避免动到业务逻辑和测试），
   只让它们在视觉上属于同一族。 */

/* 主行动族：给它们统一最小高度和过渡 */
.wu-game-go,
.wu-ap-btn-apply{
  min-height:44px;display:inline-flex;align-items:center;justify-content:center;
  border-radius:var(--wu-radius-sm,12px);font-weight:650;
  transition:filter .16s,transform .16s,box-shadow .16s}

/* 次级族：幽灵按钮统一尺寸 */
.wu-game-again,
.wu-ap-btn-ghost,
.wu-rg-btn,
.wu-btn{
  min-height:36px;display:inline-flex;align-items:center;justify-content:center;
  border-radius:var(--wu-radius-sm,12px);
  transition:filter .16s,transform .16s,background .16s}

/* 各页自己的「主行动」按钮（做爱/喂食/洗澡/压阀）统一到 44px 主行动规格 */
.wu-fuck-go,
.wu-feed-go,
.wu-bath-go-big,
.wu-valve-release{
  min-height:44px;display:inline-flex;align-items:center;justify-content:center;
  font-weight:700;letter-spacing:.02em;
  transition:filter .16s,transform .16s,box-shadow .16s}

/* 统一 hover / active 手感（不改颜色，只改状态反馈） */
.wu-game-go:hover:not(:disabled),
.wu-ap-btn-apply:hover:not(:disabled),
.wu-fuck-go:hover:not(:disabled),
.wu-feed-go:hover:not(:disabled),
.wu-bath-go-big:hover:not(:disabled),
.wu-valve-release:hover:not(:disabled){transform:translateY(-1px)}
.wu-game-go:active:not(:disabled),
.wu-ap-btn-apply:active:not(:disabled),
.wu-game-again:active:not(:disabled),
.wu-ap-btn-ghost:active:not(:disabled),
.wu-fuck-go:active:not(:disabled),
.wu-feed-go:active:not(:disabled){transform:translateY(0) scale(.985)}

/* 统一的禁用态：所有按钮一个样子 */
.wu-page button:disabled{opacity:.45;cursor:not-allowed;transform:none}

/* 焦点可见性：键盘 Tab 走到哪都看得见（原来只有少数按钮有）。
 * 颜色走 var，兜底也必须是主题变量，不能硬编码 hex。 */
.wu-page button:focus-visible,
.wu-page input:focus-visible,
.wu-page select:focus-visible{
  outline:2px solid var(--wu-pink);
  outline-offset:2px}

/* ---- 4. 移动端（≤560px）------------------------------------ */
@media (max-width:560px){
  /* 页头纵排 */
  .wu-page-head{flex-direction:column;align-items:flex-start;gap:10px}
  .wu-page-head h1{font-size:16px}
  .wu-page-head-side{width:100%;flex-wrap:wrap;gap:8px}

  /* 按钮最小 36px，可点面积够手指 */
  .wu-page button{min-height:36px}
  .wu-game-go,
  .wu-ap-btn-apply,
  .wu-fuck-go,
  .wu-feed-go,
  .wu-bath-go-big,
  .wu-valve-release{min-height:40px}

  /* 所有网格退回单列（不动 .wu-page 本身的 display —— 页面根容器
   * 大多靠 flex + gap 排版，改成 block 会把间距吃掉） */
  .wu-care-page{grid-template-columns:1fr}
  .wu-page .wu-theme-grid,
  .wu-page .wu-kb-scene-grid,
  .wu-page .wu-params,
  .wu-page .wu-vital,
  .wu-page .wu-fuck-grid,
  .wu-page .wu-stage-metrics,
  .wu-page .wu-metrics-row{grid-template-columns:1fr}

  /* 卡片内边距收一点，别把内容挤没 */
  .wu-card{padding:12px 13px 14px}
  .wu-page-stack{gap:12px}
}
/* ============ v2.37 情景剧独立页 ============ */
.wu-sc-stats{display:flex;gap:10px;flex-wrap:wrap}
.wu-sc-stat{flex:1 1 72px;min-width:72px;padding:12px 10px;border-radius:12px;
  text-align:center;background:rgba(255,255,255,.04);border:1px solid var(--wu-line)}
.wu-sc-stat strong{display:block;font-size:20px;font-weight:750;color:var(--wu-white);
  line-height:1.1;font-variant-numeric:tabular-nums}
.wu-sc-stat span{font-size:10.5px;color:var(--wu-muted)}
.wu-sc-stat.is-on{border-color:rgba(var(--wu-pink-rgb,255,111,216),.45);
  background:rgba(var(--wu-pink-rgb,255,111,216),.09)}
.wu-sc-stat.is-on strong{color:#ffb6e6}
.wu-sc-stat.is-off{opacity:.5}
.wu-sc-hist{display:flex;flex-direction:column;gap:9px}
.wu-sc-hist-item{padding:11px 14px;border-radius:12px;border-left:3px solid transparent;
  background:rgba(255,255,255,.03)}
.wu-sc-hist-item.is-win{background:rgba(80,220,160,.1);border-left-color:rgba(80,220,160,.8)}
.wu-sc-hist-item.is-mid{background:rgba(120,150,255,.09);border-left-color:rgba(120,150,255,.7)}
.wu-sc-hist-item.is-lose{background:rgba(255,120,80,.1);border-left-color:rgba(255,120,80,.75)}
.wu-sc-hist-head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.wu-sc-hist-head b{font-size:13px;color:var(--wu-white)}
.wu-sc-hist-grade{font-size:10.5px;font-weight:800;padding:1px 7px;border-radius:999px;
  background:rgba(255,255,255,.12);color:var(--wu-white)}
.wu-sc-hist-head em{margin-left:auto;font-style:normal;font-size:10.5px;color:var(--wu-muted)}
.wu-sc-hist-end{margin:4px 0 0;font-size:11.5px;color:var(--wu-text);opacity:.9}
.wu-sc-hist-meta{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;
  font-size:10.5px;color:var(--wu-muted);font-variant-numeric:tabular-nums}
.wu-sc-hist-meta .is-boost{color:#ffd49a}
.wu-sc-more{margin-top:10px;padding:7px 16px;border-radius:9px;cursor:pointer;
  font-size:11.5px;color:var(--wu-text);background:rgba(255,255,255,.06);
  border:1px solid var(--wu-line)}
.wu-sc-more:hover{filter:brightness(1.2)}

/* ============ v2.38 情景剧分组 ============ */
.wu-sc-group-head{display:flex;align-items:baseline;gap:8px;
  margin:14px 0 8px;padding-bottom:6px;
  font-size:12.5px;font-weight:750;color:var(--wu-white);
  border-bottom:1px solid var(--wu-line)}
.wu-sc-group-head em{font-style:normal;font-size:10.5px;font-weight:400;color:var(--wu-muted)}
.wu-sc-group-head:first-child{margin-top:0}

/* ============ v2.44 增强武器页 ============ */
.wu-weapon-page{display:flex;flex-direction:column;gap:14px}
.wu-weapon-specs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
@media (max-width:820px){.wu-weapon-specs{grid-template-columns:1fr}}
.wu-weapon-spec{display:flex;align-items:flex-start;gap:10px;padding:13px 15px;
  border-radius:14px;border:1px solid var(--wu-line);cursor:pointer;text-align:left;
  font-family:inherit;color:inherit;transition:border-color .14s,filter .14s;
  background:linear-gradient(140deg,rgba(120,70,220,.20),rgba(200,60,140,.12))}
.wu-weapon-spec:hover{filter:brightness(1.14);border-color:rgba(210,150,255,.5)}
.wu-weapon-spec.on{border-color:rgba(230,180,255,.72);
  box-shadow:inset 0 0 0 1px rgba(210,150,255,.3),0 6px 20px rgba(150,80,220,.22)}
.wu-weapon-spec.is-girth{background:linear-gradient(140deg,rgba(60,140,220,.22),rgba(120,70,220,.12))}
.wu-weapon-spec.is-last{background:linear-gradient(140deg,rgba(220,140,60,.20),rgba(200,60,140,.12))}
.wu-weapon-spec-icon{font-size:20px;line-height:1.1;flex-shrink:0}
.wu-weapon-spec-body{display:flex;flex-direction:column;gap:2px;min-width:0}
.wu-weapon-spec-body b{font-size:11.5px;font-weight:650;color:var(--wu-muted)}
.wu-weapon-spec-body strong{font-size:17px;font-weight:800;color:var(--wu-white,#fff);
  font-variant-numeric:tabular-nums;letter-spacing:.3px}
.wu-weapon-spec-body em{font-style:normal;font-size:10.5px;line-height:1.45;color:var(--wu-muted)}
.wu-weapon-search{display:flex;align-items:center;gap:8px;margin-bottom:12px}
.wu-weapon-input{flex:1;min-width:0;padding:9px 13px;font-size:12.5px;
  color:var(--wu-text);background:rgba(0,0,0,.28);
  border:1px solid rgba(255,255,255,.10);border-radius:10px;outline:none;
  font-family:inherit;transition:border-color .14s}
.wu-weapon-input:focus{border-color:rgba(210,150,255,.55)}
.wu-weapon-input::placeholder{color:rgba(178,190,235,.5)}
.wu-weapon-clear{padding:8px 14px;font-size:11.5px;font-weight:600;cursor:pointer;
  color:#f0d0ff;background:rgba(200,140,255,.16);
  border:1px solid rgba(220,170,255,.35);border-radius:10px;transition:all .14s}
.wu-weapon-clear:hover{background:rgba(200,140,255,.28)}
.wu-weapon-page .wu-know-group{margin-bottom:12px}
.wu-weapon-page .wu-know-list{gap:9px}

/* ---- v2.47 打卡表 ---- */
.wu-train-card{border-color:rgba(150,220,180,.22)}
.wu-train-wrap{display:flex;flex-direction:column;gap:12px}
.wu-train-head{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
@media (max-width:720px){.wu-train-head{grid-template-columns:repeat(2,minmax(0,1fr))}}
.wu-train-stat{display:flex;align-items:baseline;gap:5px;padding:9px 11px;
  border-radius:11px;border:1px solid rgba(150,220,180,.16);
  background:linear-gradient(140deg,rgba(40,120,90,.22),rgba(30,80,70,.14))}
.wu-train-stat em{font-style:normal;font-size:10.5px;color:var(--wu-muted)}
.wu-train-stat strong{font-size:16px;font-weight:800;color:#b8f0d4;
  font-variant-numeric:tabular-nums}
.wu-train-stat i{font-style:normal;font-size:10px;color:var(--wu-muted)}
.wu-train-week{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
.wu-train-day{display:flex;flex-direction:column;align-items:center;gap:2px;
  padding:7px 0;border-radius:9px;font-size:11px;color:var(--wu-muted);
  border:1px solid rgba(255,255,255,.07);background:rgba(0,0,0,.2)}
.wu-train-day b{font-weight:650;font-size:12px}
.wu-train-day span{font-size:9px;color:#8fe7c0;min-height:11px}
.wu-train-day.is-today{border-color:rgba(150,240,200,.55);
  background:linear-gradient(140deg,rgba(50,160,120,.3),rgba(40,110,100,.18))}
.wu-train-day.is-today b{color:#eafff5}
.wu-train-plan{display:flex;flex-direction:column;gap:7px}
.wu-train-item{display:flex;align-items:center;gap:10px;padding:9px 12px;
  border-radius:11px;border:1px solid rgba(255,255,255,.08);
  background:rgba(255,255,255,.025);transition:border-color .14s}
.wu-train-item.is-done{border-color:rgba(150,240,200,.42);
  background:linear-gradient(120deg,rgba(50,150,110,.2),rgba(30,90,80,.1))}
.wu-train-item-icon{font-size:16px;flex-shrink:0}
.wu-train-item-body{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1}
.wu-train-item-body b{font-size:10.5px;font-weight:600;color:var(--wu-muted)}
.wu-train-item-body span{font-size:12.5px;color:var(--wu-text);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wu-train-do{flex-shrink:0;padding:6px 13px;font-size:11.5px;font-weight:650;
  cursor:pointer;border-radius:9px;border:1px solid rgba(150,240,200,.4);
  color:#d8fff0;background:rgba(50,150,110,.24);transition:all .14s;font-family:inherit}
.wu-train-do:hover:not(:disabled){background:rgba(50,180,130,.38)}
.wu-train-do:disabled{opacity:.5;cursor:progress}
.wu-train-msg{margin:0;font-size:11.5px;color:#9fe8c8}

/* v2.49 打卡后她说话 */
.wu-train-her{display:flex;gap:9px;padding:11px 13px;border-radius:11px;
  border:1px solid rgba(230,160,210,.3);
  background:linear-gradient(150deg,rgba(45,18,56,.9),rgba(20,12,36,.92))}
.wu-train-her-name{flex-shrink:0;font-size:10.5px;font-weight:700;color:#fff;
  padding:2px 9px;border-radius:999px;height:fit-content;
  background:linear-gradient(140deg,rgba(230,80,150,.8),rgba(150,70,200,.7))}
.wu-train-her p{margin:0;font-size:13px;line-height:1.65;color:#f4e2f2}
.wu-train-unlock{display:flex;gap:10px;padding:11px 13px;border-radius:11px;
  border:1px solid rgba(255,210,130,.4);
  background:linear-gradient(140deg,rgba(200,150,50,.2),rgba(150,90,40,.12))}
.wu-train-unlock>span{font-size:17px;flex-shrink:0}
.wu-train-unlock b{display:block;font-size:12px;font-weight:700;color:#ffe0a8}
.wu-train-unlock em{font-style:normal;font-size:10.5px;color:var(--wu-muted);line-height:1.5}

/* ---- v2.48 她的状态 → 推荐理由 ---- */
.wu-train-why{display:flex;gap:9px;padding:10px 12px;border-radius:11px;
  border:1px solid rgba(255,170,210,.28);
  background:linear-gradient(120deg,rgba(190,60,130,.16),rgba(120,50,160,.1))}
.wu-train-why.is-need-care{border-color:rgba(150,200,255,.3);
  background:linear-gradient(120deg,rgba(60,120,190,.18),rgba(60,90,160,.1))}
.wu-train-why.is-need-control{border-color:rgba(255,200,120,.3);
  background:linear-gradient(120deg,rgba(190,140,50,.18),rgba(150,90,40,.1))}
.wu-train-why-icon{font-size:15px;flex-shrink:0;line-height:1.3}
.wu-train-why-body{display:flex;flex-direction:column;gap:3px;min-width:0}
.wu-train-why-body b{font-size:10.5px;font-weight:650;color:#ffb8d8}
.wu-train-why-body p{margin:0;font-size:12px;line-height:1.55;color:#f2dcec}
.wu-train-why-body em{font-style:normal;font-size:10.5px;color:var(--wu-muted);
  font-variant-numeric:tabular-nums}
.wu-train-item.is-biased{border-color:rgba(255,180,220,.45);
  background:linear-gradient(120deg,rgba(190,60,140,.14),rgba(120,50,160,.08))}

/* ============ v2.48 「她」页 ============ */
.wu-her-page{display:flex;flex-direction:column;gap:14px}
.wu-her-stage-wrap{position:relative}
.wu-her-stage{position:relative;display:flex;align-items:center;justify-content:center;
  min-height:min(72vh,620px);border-radius:18px;overflow:hidden;
  border:1px solid var(--wu-line);
  background:radial-gradient(120% 90% at 50% 8%,rgba(30,20,70,.72),rgba(10,8,26,.94) 72%)}
.wu-her-glow{position:absolute;left:50%;top:42%;width:min(86%,720px);aspect-ratio:1;
  transform:translate(-50%,-50%);pointer-events:none;filter:blur(28px);will-change:opacity}
.wu-her-body{position:relative;display:flex;flex-direction:column;align-items:center;
  justify-content:flex-end;height:100%;padding:18px 0 0;will-change:transform}
.wu-her-imgbox{position:relative;display:inline-block;max-height:min(66vh,580px);
  border-radius:14px;overflow:hidden;will-change:transform;
  box-shadow:0 18px 56px rgba(0,0,0,.55)}
.wu-her-img{display:block;height:min(66vh,580px);width:auto;max-width:100%;
  object-fit:contain;user-select:none;-webkit-user-drag:none;will-change:transform}
/* 眨眼遮罩：上半与下半两条，按 is-blink 合拢 */
.wu-her-eyelid{position:absolute;left:0;right:0;top:14%;height:9%;
  transform:scaleY(0);transform-origin:center top;pointer-events:none;
  background:linear-gradient(180deg,rgba(6,4,16,.92),rgba(6,4,16,.62));
  opacity:0;transition:transform 70ms ease,opacity 70ms ease;
  border-radius:50%/40%}
.wu-her-stage.is-blink .wu-her-eyelid{transform:scaleY(1);opacity:1}
/* 扫光 */
.wu-her-sheen{position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen;
  opacity:.16;background:linear-gradient(105deg,transparent 34%,
  rgba(255,255,255,.55) 48%,transparent 62%);will-change:transform}
.wu-her-shadow{width:64%;height:16px;margin-top:-6px;border-radius:50%;
  background:radial-gradient(closest-side,rgba(0,0,0,.66),transparent 76%);
  filter:blur(6px);flex-shrink:0}
.wu-her-stats{position:absolute;left:16px;top:16px;display:flex;flex-direction:column;gap:6px;
  padding:10px 12px;border-radius:12px;
  border:1px solid rgba(255,255,255,.1);background:rgba(8,6,22,.62);
  backdrop-filter:blur(10px)}
.wu-her-stat{display:flex;align-items:baseline;gap:7px}
.wu-her-stat em{font-style:normal;font-size:10px;color:var(--wu-muted);min-width:34px}
.wu-her-stat strong{font-size:15px;font-weight:800;font-variant-numeric:tabular-nums}
.wu-her-mood-badge{position:absolute;right:16px;top:16px;padding:6px 14px;border-radius:999px;
  font-size:12px;font-weight:650;color:#fff;
  border:1px solid rgba(255,180,220,.4);
  background:linear-gradient(140deg,rgba(230,80,150,.6),rgba(150,70,200,.46));
  backdrop-filter:blur(8px)}
.wu-her-picker{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px}
.wu-her-pick{padding:7px 15px;font-size:11.5px;font-weight:600;cursor:pointer;
  border-radius:10px;border:1px solid rgba(255,255,255,.1);
  color:var(--wu-muted);background:rgba(255,255,255,.03);
  transition:all .14s;font-family:inherit}
.wu-her-pick:hover{color:#f2dcec;border-color:rgba(220,160,255,.4)}
.wu-her-pick.on{color:#fff;border-color:rgba(255,180,220,.55);
  background:linear-gradient(140deg,rgba(230,80,150,.5),rgba(150,70,200,.36))}
.wu-her-note{margin:0;font-size:11.5px;color:var(--wu-muted);line-height:1.6}
.wu-her-about{display:flex;flex-direction:column;gap:8px}
.wu-her-about p{margin:0;font-size:12px;line-height:1.65;color:var(--wu-text);opacity:.92}
@media (max-width:720px){
  .wu-her-stats{left:10px;top:10px;padding:8px 10px;gap:4px}
  .wu-her-stat strong{font-size:13px}
  .wu-her-mood-badge{right:10px;top:10px;font-size:11px;padding:5px 11px}
  .wu-her-img,.wu-her-imgbox{max-height:min(52vh,420px);height:min(52vh,420px)}
}

/* ============ v2.49 对白框 + 养成面板 + 表情过渡 ============ */
.wu-her-imgbox.is-fading .wu-her-img{opacity:0;transition:opacity 220ms ease}
.wu-her-img{opacity:1;transition:opacity 220ms ease}

.wu-her-dialog{position:relative;margin-top:-14px;padding:16px 20px 18px;
  border-radius:16px;border:1px solid rgba(230,160,210,.3);
  background:linear-gradient(160deg,rgba(40,16,52,.92),rgba(18,10,34,.94));
  box-shadow:0 12px 34px rgba(0,0,0,.42)}
.wu-her-dialog-name{display:inline-block;margin-bottom:6px;padding:2px 12px;
  font-size:11px;font-weight:700;letter-spacing:.6px;color:#fff;border-radius:999px;
  background:linear-gradient(140deg,rgba(230,80,150,.8),rgba(150,70,200,.7))}
.wu-her-dialog-text{margin:0;font-size:14.5px;line-height:1.78;color:#f6e6f4;
  letter-spacing:.2px;min-height:1.78em}
.wu-her-dialog.is-fade .wu-her-dialog-text{opacity:.4}

/* 三维好感 */
.wu-bond-dims{display:flex;flex-direction:column;gap:11px;margin-bottom:13px}
.wu-bond-dim{display:flex;flex-direction:column;gap:4px}
.wu-bond-dim-head{display:flex;align-items:baseline;gap:7px}
.wu-bond-dim-icon{font-size:13px}
.wu-bond-dim-head b{font-size:12px;font-weight:650;color:var(--wu-text)}
.wu-bond-dim-head strong{margin-left:auto;font-size:14px;font-weight:800;color:#ffb8d8;
  font-variant-numeric:tabular-nums}
.wu-bond-bar{height:6px;border-radius:999px;overflow:hidden;background:rgba(255,255,255,.08)}
.wu-bond-bar.is-sm{height:4px;margin-top:4px}
.wu-bond-fill{height:100%;border-radius:999px;transition:width .4s ease;
  background:linear-gradient(90deg,#ff5f9f,#c46bff)}
.wu-bond-dim-desc{font-style:normal;font-size:10.5px;line-height:1.5;color:var(--wu-muted);opacity:.85}

.wu-bond-actions{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:14px}
.wu-bond-act{padding:7px 14px;font-size:11.5px;font-weight:600;cursor:pointer;
  border-radius:10px;border:1px solid rgba(255,170,210,.28);color:#f2d8ec;
  background:rgba(200,80,150,.14);transition:all .14s;font-family:inherit}
.wu-bond-act:hover:not(:disabled){background:rgba(200,80,150,.28);border-color:rgba(255,190,220,.5)}
.wu-bond-act:disabled{opacity:.45;cursor:progress}

.wu-bond-sub{font-size:11px;font-weight:650;color:var(--wu-muted);margin-bottom:7px}
.wu-bond-unlocks{display:flex;flex-direction:column;gap:7px;margin-bottom:12px}
.wu-bond-unlock{display:flex;gap:9px;padding:9px 11px;border-radius:10px;
  border:1px solid rgba(255,255,255,.07);background:rgba(255,255,255,.02);opacity:.7}
.wu-bond-unlock.is-on{opacity:1;border-color:rgba(255,180,220,.42);
  background:linear-gradient(120deg,rgba(200,80,150,.16),rgba(120,60,180,.08))}
.wu-bond-unlock-icon{font-size:14px;flex-shrink:0;line-height:1.4}
.wu-bond-unlock-body{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.wu-bond-unlock-body b{font-size:12px;font-weight:650;color:var(--wu-text)}
.wu-bond-unlock-body span{font-size:10.5px;line-height:1.45;color:var(--wu-muted)}

.wu-bond-log{display:flex;flex-direction:column;gap:5px}
.wu-bond-log-item{display:flex;gap:8px;font-size:11px;color:var(--wu-muted);
  padding:4px 0;border-bottom:1px dashed rgba(255,255,255,.06)}
.wu-bond-log-item em{font-style:normal;color:#a898b8;min-width:38px;
  font-variant-numeric:tabular-nums}
.wu-bond-log-item span{color:var(--wu-text);opacity:.9}

/* v2.50 她怎么叫你 */
.wu-bond-petname{display:flex;align-items:center;gap:8px;flex-wrap:wrap;
  padding:10px 12px;border-radius:11px;margin-bottom:12px;
  border:1px solid rgba(255,180,220,.22);
  background:linear-gradient(120deg,rgba(180,70,140,.12),rgba(110,60,170,.08))}
.wu-bond-petname label{font-size:11px;color:var(--wu-muted);flex-shrink:0}
.wu-bond-pet-input{flex:1;min-width:110px;padding:7px 11px;font-size:12px;
  color:var(--wu-text);background:rgba(0,0,0,.3);outline:none;font-family:inherit;
  border:1px solid rgba(255,255,255,.1);border-radius:9px}
.wu-bond-pet-input:focus{border-color:rgba(230,160,210,.55)}
.wu-bond-pet-input::placeholder{color:rgba(178,190,235,.42)}
.wu-bond-pet-save{padding:6px 14px;font-size:11.5px;font-weight:650;cursor:pointer;
  border-radius:9px;border:1px solid rgba(255,180,220,.4);color:#ffe0f0;
  background:rgba(200,80,150,.24);transition:all .14s;font-family:inherit}
.wu-bond-pet-save:hover:not(:disabled){background:rgba(200,80,150,.4)}
.wu-bond-pet-save:disabled{opacity:.5;cursor:progress}
.wu-bond-petname em{font-style:normal;font-size:10.5px;color:var(--wu-muted);
  width:100%;line-height:1.5}

/* v2.51 记忆 */
.wu-mem-note{margin:0 0 10px;font-size:11.5px;line-height:1.6;color:var(--wu-muted)}
.wu-mem-add{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px}
.wu-mem-input{flex:1;min-width:140px;padding:8px 12px;font-size:12px;
  color:var(--wu-text);background:rgba(0,0,0,.3);outline:none;font-family:inherit;
  border:1px solid rgba(255,255,255,.1);border-radius:9px}
.wu-mem-input:focus{border-color:rgba(160,200,255,.5)}
.wu-mem-input::placeholder{color:rgba(178,190,235,.42)}
.wu-mem-save,.wu-mem-clear{padding:7px 14px;font-size:11.5px;font-weight:650;cursor:pointer;
  border-radius:9px;transition:all .14s;font-family:inherit}
.wu-mem-save{border:1px solid rgba(150,200,255,.4);color:#d8ecff;background:rgba(60,120,200,.24)}
.wu-mem-save:hover:not(:disabled){background:rgba(60,120,200,.4)}
.wu-mem-save:disabled{opacity:.42;cursor:not-allowed}
.wu-mem-clear{border:1px solid rgba(255,150,150,.3);color:#ffd0d0;background:rgba(180,60,60,.18)}
.wu-mem-clear:hover:not(:disabled){background:rgba(180,60,60,.32)}
.wu-mem-clear:disabled{opacity:.45;cursor:progress}
.wu-mem-list{display:flex;flex-direction:column;gap:6px}
.wu-mem-item{display:flex;align-items:baseline;gap:9px;padding:8px 11px;
  border-radius:9px;border-left:2px solid rgba(150,200,255,.5);
  background:rgba(255,255,255,.025);font-size:12px}
.wu-mem-item.kind-feeling{border-left-color:rgba(255,150,190,.6)}
.wu-mem-item.kind-dislike{border-left-color:rgba(255,140,120,.6)}
.wu-mem-item.kind-like{border-left-color:rgba(255,190,120,.6)}
.wu-mem-item.kind-promise{border-left-color:rgba(150,255,190,.6)}
.wu-mem-item.kind-event{border-left-color:rgba(190,150,255,.6)}
.wu-mem-item em{font-style:normal;font-size:10px;color:var(--wu-muted);flex-shrink:0;
  min-width:32px;font-variant-numeric:tabular-nums}
.wu-mem-item span{color:var(--wu-text);flex:1;min-width:0;line-height:1.5}
.wu-mem-item b{flex-shrink:0;font-size:9.5px;font-weight:600;color:#8fb8d8;
  background:rgba(120,180,240,.16);padding:1px 6px;border-radius:999px}
.wu-mem-empty{margin:0;font-size:11.5px;color:var(--wu-muted);line-height:1.6}

/* ---- v2.47 伴侣视角 ---- */
.wu-weapon-viewrow{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-bottom:11px;
  padding:8px 11px;border-radius:11px;
  border:1px solid rgba(255,170,210,.22);
  background:linear-gradient(120deg,rgba(180,60,130,.14),rgba(120,50,160,.1))}
.wu-weapon-viewlabel{font-size:10.5px;color:var(--wu-muted);flex-shrink:0}
.wu-weapon-seg{display:flex;gap:2px;padding:2px;border-radius:8px;
  background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.08)}
.wu-weapon-segbtn{padding:4px 14px;font-size:11.5px;font-weight:650;cursor:pointer;
  border:none;border-radius:6px;background:transparent;color:var(--wu-muted);
  transition:all .13s;font-family:inherit}
.wu-weapon-segbtn.on{color:#fff;
  background:linear-gradient(140deg,rgba(255,120,180,.55),rgba(170,80,220,.4))}
.wu-weapon-segbtn:hover:not(.on){color:#f0d0e8}
.wu-weapon-viewhint{font-size:10.5px;color:var(--wu-muted);flex:1;min-width:0}

.wu-her-voice{margin:6px 0 0;padding:9px 12px;border-radius:10px;
  border-left:2px solid rgba(255,140,190,.65);
  background:linear-gradient(110deg,rgba(190,60,130,.14),rgba(120,50,160,.08))}
.wu-her-voice>p{margin:0;font-size:12.5px;line-height:1.6;color:#f8d8ec}
.wu-her-voice-more{margin-top:8px;display:flex;flex-direction:column;gap:3px}
.wu-her-voice-more b{font-size:10.5px;font-weight:650;color:#ffb8d8;
  display:block;margin-top:4px}
.wu-her-voice-more p{margin:0;font-size:11.5px;line-height:1.55;color:rgba(240,220,240,.9)}
.wu-her-voice-more em{font-style:italic;font-size:11.5px;line-height:1.55;color:#ffd0e8}

`;

    /* ------------------------------------------------------------ 注册 */

