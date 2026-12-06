    function AppearancePage({ view, themeKey, palette, onTheme, onPalette, onResetTheme }) {
      const cur = themeKey || 'violet';
      const [draftTheme, setDraftTheme] = useState(cur);
      const [draftPal, setDraftPal] = useState(() => ({ ...(palette || {}) }));
      const [dirty, setDirty] = useState(false);

      // 外部主题变了（比如别处改了），同步草稿
      useEffect(() => {
        setDraftTheme(cur);
        setDraftPal({ ...(palette || {}) });
        setDirty(false);
      }, [cur]);

      const setField = (key, value) => {
        setDraftPal((prev) => {
          const next = { ...prev };
          if (value === null || value === undefined || value === '') delete next[key];
          else next[key] = value;
          return next;
        });
        setDirty(true);
      };

      const pickTheme = (k) => { setDraftTheme(k); setDirty(true); };

      const apply = () => {
        if (draftTheme !== cur) onTheme(draftTheme);
        onPalette({ ...draftPal });
        setDirty(false);
      };

      const cancel = () => {
        setDraftTheme(cur);
        setDraftPal({ ...(palette || {}) });
        setDirty(false);
      };

      const reset = () => {
        setDraftPal({});
        setDirty(true);
      };

      const pickedCount = Object.keys(draftPal).filter((k) => draftPal[k] !== null && draftPal[k] !== undefined).length;

      return h('div', { className: 'wu-appearance-page' },
        h(PageHeader, {
          icon: '🎨',
          title: '外观',
          subtitle: '主题、配色、字体、边框 —— 改完点「应用」才生效。',
        }),
        /* ---- 顶部 ---- */
        h('div', { className: 'wu-ap-hero' },
          h('div', { className: 'wu-ap-hero-txt' },
            h('h2', null, '外观'),
            h('p', null, '选一套风格或自己调色。改完点「应用」才生效。')),
          h('div', { className: 'wu-ap-hero-badge' },
            h('strong', null, (THEMES[draftTheme] || THEMES.violet).label),
            h('em', null, pickedCount ? `已微调 ${pickedCount} 项` : '原样'),
            dirty ? h('em', { className: 'is-dirty' }, '● 未应用') : null)),

        /* ---- 应用/取消条（只在有改动时出现）---- */
        dirty
          ? h('div', { className: 'wu-ap-actionbar' },
              h('span', null, '有未应用的改动'),
              h('button', { type: 'button', className: 'wu-ap-btn-ghost', onClick: cancel }, '取消'),
              h('button', { type: 'button', className: 'wu-ap-btn-apply', onClick: apply }, '✓ 应用'))
          : null,

        /* ---- 风格预设 ---- */
        h(Card, { title: '风格预设', badge: `${THEME_LIST.length} 套` },
          h('div', { className: 'wu-theme-grid' },
            THEME_LIST.map((t) => {
              const tv = THEMES[t.key].vars;
              return h('button', {
                key: t.key,
                type: 'button',
                className: `wu-theme-card ${draftTheme === t.key ? 'is-on' : ''}`,
                onClick: () => pickTheme(t.key),
                title: t.hint,
              },
                draftTheme === t.key ? h('span', { className: 'wu-theme-check' }, '✓ 使用中') : null,
                h('strong', null, t.label),
                h('em', null, t.hint),
                h('span', { className: 'wu-theme-swatch' },
                  h('i', { style: { background: tv['--wu-blue'] } }),
                  h('i', { style: { background: tv['--wu-purple'] } }),
                  h('i', { style: { background: tv['--wu-pink'] } }),
                  h('i', { style: { background: tv['--wu-cyan'] } })),
                h('span', { className: 'wu-theme-meta' },
                  `圆角 ${parseInt(tv['--wu-radius'], 10)}px · 边框 ${parseInt(tv['--wu-border-w'], 10)}px`,
                  tv['--wu-blur'] === 'none' ? ' · 硬边' : ' · 柔光'));
            }))),

        /* ---- 调色盘 ---- */
        h(Card, { title: '调色盘', badge: pickedCount ? `已改 ${pickedCount} 项` : '跟随主题' },
          h('p', { className: 'wu-hint' }, '在这套风格上微调。改完记得点上面的「应用」。'),
          h('div', { className: 'wu-palette' },
            PALETTE_FIELDS.map((f) => {
              if (f.type === 'select') {
                // 字体选择
                const val = draftPal[f.key] || FONT_FAMILIES[0].key;
                return h('label', { key: f.key, className: 'wu-palette-row' },
                  h('span', null, f.label),
                  h('select', {
                    className: 'wu-palette-select',
                    value: val,
                    onChange: (e) => setField(f.key, e.target.value),
                  }, FONT_FAMILIES.map((ff) => h('option', { key: ff.key, value: ff.key }, ff.label))),
                  h('em', null, ''));
              }
              const val = paletteValue(draftTheme, draftPal, f.key);
              const isColor = f.type === 'color';
              return h('label', { key: f.key, className: 'wu-palette-row' },
                h('span', null, f.label),
                isColor
                  ? h('input', {
                      type: 'color',
                      value: val || '#888888',
                      onChange: (e) => setField(f.key, e.target.value),
                    })
                  : h('input', {
                      type: 'range',
                      min: String(f.min),
                      max: String(f.max),
                      step: String(f.step),
                      value: String(val != null ? val : f.min),
                      onChange: (e) => setField(f.key, Number(e.target.value)),
                    }),
                h('em', null, isColor ? String(val || '').toUpperCase() : `${val}px`));
            })),
          h('div', { className: 'wu-palette-foot' },
            h('button', { type: 'button', className: 'wu-palette-reset', onClick: reset },
              pickedCount ? `恢复主题默认（已改 ${pickedCount} 项）` : '恢复主题默认'))),

        /* ---- 实时预览（用草稿值，还没应用也能看）---- */
        h(Card, { title: '预览', badge: dirty ? '草稿' : '当前' },
          h('div', {
            className: 'wu-ap-preview',
            style: themeStyleFull(draftTheme, draftPal),
          },
            h('div', { className: 'wu-ap-pv-card' },
              h('b', null, '卡片标题'),
              h('p', null, '这是卡片在当前圆角、边框、字体和背景下长这样。')),
            h('div', { className: 'wu-ap-pv-row' },
              h('button', { className: 'wu-ap-pv-btn', type: 'button' }, '主要按钮'),
              h('button', { className: 'wu-ap-pv-btn2', type: 'button' }, '次要')),
            h('div', { className: 'wu-ap-pv-row' },
              h('span', { className: 'wu-ap-pv-chip' }, '徽章'),
              h('span', { className: 'wu-ap-pv-text' }, '正文文字 Aa 123')))));
    }

    /* 保留旧名字做别名，防止别处还在引用 */
    function AppearancePanel(props) {
      return h(AppearancePage, props);
    }

    /* ------------------------------------------------------------
     * v2.43 模型与网关（供应商管理）
     *
     * 主人：「将对话的模型改成自定义配置，我可以是任何的模型，
     *        就是其他的网关云端模型也行」。
     *
     * 之前只能填一个本地 gguf 路径，且该路径根本不存在 → 聊天必挂。
     * 现在做成「供应商列表」：本地 llama / Ollama / LM Studio /
     * OpenAI / DeepSeek / 任意中转站，都能加、能切、能测连通。
     * ------------------------------------------------------------ */
    function ModelProviderPanel({ view }) {
      const [data, setData] = useState(null);
      const [editing, setEditing] = useState(null);   // 正在编辑的 provider（null=不在编辑）
      const [busy, setBusy] = useState(false);
      const [msg, setMsg] = useState(null);           // { tone:'ok'|'err', text }
      const [testing, setTesting] = useState('');

      const load = async () => {
        try {
          const d = await apiGet('/models/providers');
          if (d && d.ok) setData(d);
          else setMsg({ tone: 'err', text: (d && d.error) || '读取供应商失败' });
        } catch (e) {
          setMsg({ tone: 'err', text: '读取供应商失败:' + (e && e.message ? e.message : String(e)) });
        }
      };

      useEffect(() => { load(); }, []);

      const blank = () => ({
        id: '', label: '', kind: 'local',
        baseUrl: 'http://127.0.0.1:9931/v1',
        model: '', modelPath: '', apiKey: '', headers: {}, temperature: 0.85, maxTokens: 0,
      });

      const startAdd = () => { setEditing(blank()); setMsg(null); };
      const startEdit = (p) => {
        setEditing({
          ...p,
          /* 后端只回 '••••••' 占位，表示「有 key 但没给你」 */
          apiKey: p.hasKey ? '••••••' : '',
          headersText: Object.entries(p.headers || {}).map(([k, v]) => `${k}: ${v}`).join('\n'),
        });
        setMsg(null);
      };

      const applyTemplate = (tp) => {
        setEditing((cur) => ({
          ...(cur || blank()),
          label: cur && cur.label ? cur.label : tp.label,
          kind: tp.kind,
          baseUrl: tp.baseUrl,
          model: (cur && cur.model) || tp.modelHint,
        }));
      };

      /* 把 textarea 的 "K: V" 行解析回对象 */
      const parseHeaders = (text) => {
        const out = {};
        String(text || '').split(/\r?\n/).forEach((line) => {
          const i = line.indexOf(':');
          if (i <= 0) return;
          const k = line.slice(0, i).trim();
          const v = line.slice(i + 1).trim();
          if (k && v) out[k] = v;
        });
        return out;
      };

      const save = async (setActive) => {
        if (!editing) return;
        if (!String(editing.baseUrl || '').trim()) {
          setMsg({ tone: 'err', text: '接口地址不能为空' });
          return;
        }
        if (!String(editing.model || editing.modelPath || '').trim()) {
          setMsg({ tone: 'err', text: '模型名不能为空' });
          return;
        }
        setBusy(true);
        setMsg(null);
        try {
          const payload = {
            action: 'save',
            setActive: !!setActive,
            provider: {
              id: editing.id || '',
              label: String(editing.label || '').trim() || '未命名',
              kind: editing.kind,
              baseUrl: String(editing.baseUrl || '').trim(),
              model: String(editing.model || '').trim(),
              modelPath: String(editing.modelPath || '').trim(),
              apiKey: String(editing.apiKey || '').trim(),
              headers: parseHeaders(editing.headersText),
              temperature: Number(editing.temperature),
              maxTokens: Number(editing.maxTokens) || 0,
            },
          };
          const d = await apiPost('/models/providers', payload);
          if (d && d.ok === false) throw new Error(d.error || '保存失败');
          setMsg({ tone: 'ok', text: setActive ? '已保存并切换到这个模型' : '已保存' });
          setEditing(null);
          await load();
        } catch (e) {
          setMsg({ tone: 'err', text: '保存失败:' + (e && e.message ? e.message : String(e)) });
        }
        setBusy(false);
      };

      const setActive = async (id) => {
        setBusy(true);
        setMsg(null);
        try {
          const d = await apiPost('/models/providers', { action: 'setActive', id });
          if (d && d.ok === false) throw new Error(d.error || '切换失败');
          setMsg({ tone: 'ok', text: '已切换' });
          await load();
        } catch (e) {
          setMsg({ tone: 'err', text: '切换失败:' + (e && e.message ? e.message : String(e)) });
        }
        setBusy(false);
      };

      const remove = async (id) => {
        setBusy(true);
        setMsg(null);
        try {
          const d = await apiPost('/models/providers', { action: 'delete', id });
          if (d && d.ok === false) throw new Error(d.error === 'cannot-delete-last' ? '至少要留一个模型' : (d.error || '删除失败'));
          setMsg({ tone: 'ok', text: '已删除' });
          await load();
        } catch (e) {
          setMsg({ tone: 'err', text: '删除失败:' + (e && e.message ? e.message : String(e)) });
        }
        setBusy(false);
      };

      const test = async (prov) => {
        const key = prov.id || 'editing';
        setTesting(key);
        setMsg(null);
        try {
          const d = await apiPost('/models/test', prov.id ? { id: prov.id } : {
            provider: {
              id: prov.id || '',
              label: prov.label,
              kind: prov.kind,
              baseUrl: prov.baseUrl,
              model: prov.model,
              apiKey: prov.apiKey,
              headers: parseHeaders(prov.headersText),
            },
          });
          if (d && d.reachable) {
            setMsg({ tone: 'ok', text: `连得通（${d.tookMs}ms）${d.reply ? '，她说：' + d.reply : ''}` });
          } else {
            setMsg({ tone: 'err', text: '连不上:' + ((d && d.error) || '未知错误') });
          }
        } catch (e) {
          setMsg({ tone: 'err', text: '测试失败:' + (e && e.message ? e.message : String(e)) });
        }
        setTesting('');
      };

      const KIND_LABEL = { local: '本地', api: '云端 API', custom: '自定义网关' };

      if (!data) {
        return h(Card, { title: '模型与网关' },
          h('p', { className: 'wu-hint' }, '读取中…'));
      }

      /* ---- 编辑态 ---- */
      if (editing) {
        return h(Card, { title: editing.id ? '编辑模型' : '添加模型', badge: KIND_LABEL[editing.kind] || '' },
          h('div', { className: 'wu-mp-templates' },
            h('span', { className: 'wu-field-label' }, '快速填充'),
            (data.templates || []).map((tp) => h('button', {
              key: tp.id, type: 'button', className: 'wu-mp-tpl', title: tp.note,
              onClick: () => applyTemplate(tp),
            }, tp.label))),

          h('div', { className: 'wu-fields' },
            h('label', { className: 'wu-field' },
              h('span', null, '名称'),
              h('input', { type: 'text', value: editing.label || '', placeholder: '给它起个名字',
                onChange: (e) => setEditing((c) => ({ ...c, label: e.target.value })) })),
            h('label', { className: 'wu-field' },
              h('span', null, '类型'),
              h('select', { value: editing.kind,
                onChange: (e) => setEditing((c) => ({ ...c, kind: e.target.value })) },
                h('option', { value: 'local' }, '本地（llama.cpp / Ollama / LM Studio）'),
                h('option', { value: 'api' }, '云端 API'),
                h('option', { value: 'custom' }, '自定义网关 / 中转站'))),
            h('label', { className: 'wu-field' },
              h('span', null, '接口地址'),
              h('input', { type: 'text', value: editing.baseUrl || '',
                placeholder: 'http://127.0.0.1:9931/v1 或 https://api.xxx.com/v1',
                onChange: (e) => setEditing((c) => ({ ...c, baseUrl: e.target.value })) }),
              h('em', null, '填到 /v1 就行，后面会自动补 /chat/completions。')),
            h('label', { className: 'wu-field' },
              h('span', null, '模型名'),
              h('input', { type: 'text', value: editing.model || '',
                placeholder: 'gpt-4o-mini / deepseek-chat / qwen2.5:7b',
                onChange: (e) => setEditing((c) => ({ ...c, model: e.target.value })) }),
              h('em', null, '云端填模型 id；Ollama 填 ollama list 里的名字。')),
            editing.kind === 'local'
              ? h('label', { className: 'wu-field' },
                  h('span', null, '模型文件路径（可选）'),
                  h('input', { type: 'text', value: editing.modelPath || '',
                    placeholder: 'D:\\...\\models\\xxx.gguf',
                    onChange: (e) => setEditing((c) => ({ ...c, modelPath: e.target.value })) }),
                  h('em', null, '只有要用 llama.cpp 本地拉起进程时才需要；Ollama / 云端留空。'))
              : null,
            h('label', { className: 'wu-field' },
              h('span', null, 'API Key'),
              h('input', { type: 'password', value: editing.apiKey || '',
                placeholder: editing.kind === 'local' ? '本地一般不需要' : 'sk-...',
                onChange: (e) => setEditing((c) => ({ ...c, apiKey: e.target.value })) }),
              h('em', null, '存在本地 data/models.json，不会上传。')),
            h('label', { className: 'wu-field' },
              h('span', null, '自定义请求头（可选）'),
              h('textarea', { rows: 3, value: editing.headersText || '',
                placeholder: 'X-Custom-Header: value（每行一条）',
                onChange: (e) => setEditing((c) => ({ ...c, headersText: e.target.value })) }),
              h('em', null, '中转站需要特殊头时填这里。'))),

          msg ? h('div', { className: `wu-mp-msg is-${msg.tone}` }, msg.text) : null,

          h('div', { className: 'wu-actions' },
            h('button', { type: 'button', className: 'wu-btn', disabled: busy,
              onClick: () => test(editing) },
              testing ? '测试中…' : '测试连通'),
            h('button', { type: 'button', className: 'wu-btn', disabled: busy,
              onClick: () => save(false) }, '仅保存'),
            h('button', { type: 'button', className: 'wu-btn is-primary', disabled: busy,
              onClick: () => save(true) }, '保存并启用'),
            h('button', { type: 'button', className: 'wu-btn is-ghost', disabled: busy,
              onClick: () => { setEditing(null); setMsg(null); } }, '取消')));
      }

      /* ---- 列表态 ---- */
      const active = data.active || {};
      return h(Card, { title: '模型与网关', badge: `${(data.providers || []).length} 个` },
        h('div', { className: 'wu-mp-now' },
          h('span', { className: 'wu-field-label' }, '当前在用'),
          h('strong', null, active.label || '—'),
          h('span', { className: 'wu-mp-now-meta' },
            `${KIND_LABEL[active.kind] || active.kind || ''} · ${active.host || ''}`),
          h('span', { className: 'wu-mp-now-model' }, active.model || '(未填模型)')),

        msg ? h('div', { className: `wu-mp-msg is-${msg.tone}` }, msg.text) : null,

        h('div', { className: 'wu-mp-list' },
          (data.providers || []).map((p) => h('div', {
            key: p.id,
            className: `wu-mp-item ${p.id === data.activeId ? 'is-active' : ''}`,
          },
            h('div', { className: 'wu-mp-item-main' },
              h('div', { className: 'wu-mp-item-head' },
                h('b', null, p.label),
                p.id === data.activeId
                  ? h('span', { className: 'wu-mp-badge is-on' }, '在用')
                  : null,
                h('span', { className: 'wu-mp-badge' }, KIND_LABEL[p.kind] || p.kind),
                p.hasKey ? h('span', { className: 'wu-mp-badge' }, '🔑') : null),
              h('div', { className: 'wu-mp-item-meta' },
                h('span', null, p.effectiveUrl || p.baseUrl),
                h('span', null, `模型：${p.model || '(未填)'}`))),
            h('div', { className: 'wu-mp-item-actions' },
              p.id === data.activeId
                ? null
                : h('button', { type: 'button', className: 'wu-mp-act', disabled: busy,
                    onClick: () => setActive(p.id) }, '启用'),
              h('button', { type: 'button', className: 'wu-mp-act', disabled: busy,
                onClick: () => startEdit(p) }, '编辑'),
              h('button', { type: 'button', className: 'wu-mp-act', disabled: !!testing,
                onClick: () => test(p) }, testing === p.id ? '测试中…' : '测试'),
              (data.providers || []).length > 1
                ? h('button', { type: 'button', className: 'wu-mp-act is-danger', disabled: busy,
                    onClick: () => remove(p.id) }, '删除')
                : null)))),

        h('div', { className: 'wu-actions' },
          h('button', { type: 'button', className: 'wu-btn is-primary', onClick: startAdd }, '+ 添加模型')),
        h('p', { className: 'wu-hint' },
          '本地 llama / Ollama / LM Studio、云端 OpenAI / DeepSeek、任何中转站都能接。改了立刻生效，不用重启。'));
    }

    function SettingsPanel({ view, themeKey, palette, onTheme, onPalette, onResetTheme }) {
      const [draft, setDraft] = useState(() => ({ ...view.settings }));
      const [status, setStatus] = useState(null);
      const [busy, setBusy] = useState(false);
      const importInput = useRef(null);
      const [persona, setPersona] = useState('');
      const [personaStatus, setPersonaStatus] = useState('');

      const update = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));

      useEffect(() => {
        let alive = true;
        apiGet('/persona').then((d) => {
          if (!alive || !d) return;
          const t = typeof d === 'string' ? d : (d.persona || d.text || '');
          setPersona(String(t || ''));
        }).catch(() => {});
        return () => { alive = false; };
      }, []);

      const savePersona = async () => {
        try {
          const d = await apiPost('/persona', { persona });
          if (d && d.ok === false) throw new Error(d.error || '保存失败');
          setPersonaStatus('人设已保存');
        } catch (e) {
          setPersonaStatus(`保存失败:${e && e.message ? e.message : e}`);
        }
      };

      const save = async () => {
        setBusy(true);
        setStatus(null);
        try {
          const numeric = {};
          for (const field of NUMBER_FIELDS) numeric[field.key] = Number(draft[field.key]);
          const next = await apiPost('/settings', {
            settings: {
              ...numeric,
              ttsEndpoint: String(draft.ttsEndpoint || ''),
              ttsVoice: String(draft.ttsVoice || ''),
              cycleAnchorDate: String(draft.cycleAnchorDate || ''),
              chatEndpoint: String(draft.chatEndpoint || ''),
              chatModel: String(draft.chatModel || ''),
              ttsEnabled: !!draft.ttsEnabled,
              absorbEnabled: !!draft.absorbEnabled,
              cycleEnabled: !!draft.cycleEnabled,
              chatEnabled: !!draft.chatEnabled,
              historyEnabled: !!draft.historyEnabled,
              autoBackupEnabled: !!draft.autoBackupEnabled,
              ttsPitch: Number(draft.ttsPitch) || 0,
              ttsRate: Number(draft.ttsRate) || 0,
              ttsVolume: Number(draft.ttsVolume) || 0,
              ttsEngineVoice: String(draft.ttsEngineVoice || 'zh-CN-XiaoxiaoNeural'),
              chatVoice: String(draft.chatVoice || draft.ttsEngineVoice || 'zh-CN-XiaoxiaoNeural'),
              chatTemperature: Number.isFinite(Number(draft.chatTemperature)) ? Number(draft.chatTemperature) : 0.85,
              chatMaxTokens: Number.isFinite(Number(draft.chatMaxTokens)) ? Number(draft.chatMaxTokens) : 220,
              chatTimeoutMs: Number.isFinite(Number(draft.chatTimeoutMs)) ? Number(draft.chatTimeoutMs) : 60000,
              chatStyle: String(draft.chatStyle || 'warm'),
              chatLengthHint: String(draft.chatLengthHint || ''),
              chatCarryState: draft.chatCarryState !== false,
              chatQuickPhrases: draft.chatQuickPhrases !== false,
              chatReplyBoost: Number.isFinite(Number(draft.chatReplyBoost)) ? Number(draft.chatReplyBoost) : 1,
              chatContextTurns: Number.isFinite(Number(draft.chatContextTurns)) ? Math.floor(Number(draft.chatContextTurns)) : 20,
              overflowTensionEnabled: !!draft.overflowTensionEnabled,
              ventEnabled: !!draft.ventEnabled,
              diurnalEnabled: !!draft.diurnalEnabled,
            },
          });
          setDraft({ ...next.settings });
          setStatus({ ok: true, text: '已保存' });
        } catch (err) {
          setStatus({ ok: false, text: `保存失败:${err && err.message ? err.message : err}` });
        } finally {
          setBusy(false);
        }
      };

      const reset = async () => {
        setBusy(true);
        try {
          const next = await apiPost('/reset', {});
          setDraft({ ...next.settings });
          setStatus({ ok: true, text: '已恢复初始数据' });
        } catch (err) {
          setStatus({ ok: false, text: `重置失败:${err && err.message ? err.message : err}` });
        } finally {
          setBusy(false);
        }
      };

      const testVoice = async () => {
        setBusy(true);
        try {
          const result = await apiPost('/tts-test', {});
          setStatus({ ok: !!result.ok, text: result.ok ? '语音接口已响应' : `语音接口返回异常:${result.status || result.error}` });
        } catch (err) {
          setStatus({ ok: false, text: `语音接口不可达:${err && err.message ? err.message : err}` });
        } finally {
          setBusy(false);
        }
      };

      const exportState = async () => {
        setBusy(true);
        setStatus(null);
        try {
          const data = await apiGet('/export');
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
          const link = document.createElement('a');
          link.href = url;
          link.download = `dsh-whale-utero-backup-${stamp}.json`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          setStatus({ ok: true, text: '已导出备份' });
        } catch (err) {
          setStatus({ ok: false, text: `导出失败:${err && err.message ? err.message : err}` });
        } finally {
          setBusy(false);
        }
      };

      const importState = async (event) => {
        const file = event.target && event.target.files ? event.target.files[0] : null;
        if (!file) return;
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          setBusy(true);
          setStatus(null);
          const next = await apiPost('/import', { state: parsed.state || parsed });
          setDraft({ ...next.settings });
          setStatus({ ok: true, text: '已导入状态' });
        } catch (err) {
          setStatus({ ok: false, text: `导入失败:${err && err.message ? err.message : err}` });
        } finally {
          setBusy(false);
          if (event.target) event.target.value = '';
        }
      };

      const voice = view.voice || { emotionLabel: '平静', style: 'soft-breathe', params: {} };

      const applyPreset = async (key) => {
        setBusy(true);
        setStatus(null);
        try {
          const next = await apiPost('/preset/set', { key });
          setDraft({ ...next.settings });
          setStatus({ ok: true, text: `已切换到「${next.preset.label}」` });
        } catch (err) {
          setStatus({ ok: false, text: `切换失败:${err && err.message ? err.message : err}` });
        } finally {
          setBusy(false);
        }
      };

      return h('div', { className: 'wu-settings wu-page' },
        h(PageHeader, {
          icon: '⚙',
          title: '设置',
          subtitle: '特效、语料、快捷操作。改完立即生效。',
        }),
        /* v2.17 快捷操作（从独立 tab 合并进来） */
        h(Card, { title: '快捷操作', badge: '动作' },
          h('p', { className: 'wu-hint' }, '一次性的快捷动作，不用切到别的页。'),
          h('div', { className: 'wu-main-quick' },
            h('button', {
              type: 'button',
              className: 'wu-quick-btn',
              disabled: busy,
              onClick: async () => {
                setBusy(true);
                try {
                  await apiPost('/preview', {});
                } catch (e) { /* ignore */ }
                setBusy(false);
              },
            }, busy ? '执行中…' : '预览一次'))),
        /* v2.8.1 外观已独立成「外观」菜单，这里不再重复 */
        /* v1.10.4 特效包开关（从总览搬来） */
        h('div', { className: 'wu-fx-row' },
          h('div', null,
            h('b', null, '🎨 特效包'),
            h('small', null, '关闭后只显示原作者视觉（液面/波纹/气泡），关闭我加的特效')),
          h('button', {
            className: `wu-fx-switch ${view.fxPack !== false ? 'on' : ''}`,
            onClick: async () => {
              try {
                await apiPost('/settings/fxPack', { enabled: !(view.fxPack !== false) });
              } catch { /* ignore */ }
            },
          }, view.fxPack !== false ? 'ON' : 'OFF')),
        h(Card, { title: '预设配置', badge: view.currentPreset ? (PRESET_LABELS[view.currentPreset] || view.currentPreset) : '自定义' },
          h('p', { className: 'wu-hint' }, '一键切换节奏风格:只改判定参数,不清空任何数据。'),
          h('div', { className: 'wu-preset-row' },
            Object.keys(PRESET_LABELS).map((key) => h('button', {
              key,
              type: 'button',
              className: `wu-btn ${view.currentPreset === key ? 'wu-btn-primary' : ''}`,
              onClick: () => applyPreset(key),
              disabled: busy,
            }, PRESET_LABELS[key])))),
        h(Card, { title: '语音响应', badge: view.settings.ttsEnabled ? '已开启' : '已关闭' },
          h('div', { className: 'wu-fields' },
            h('label', { className: 'wu-field' },
              h('span', null, '语音模型接口'),
              h('input', {
                type: 'text',
                placeholder: 'https://your-tts-host/v1/speak',
                value: draft.ttsEndpoint || '',
                onChange: (event) => update('ttsEndpoint', event.target.value),
              }),
              h('em', null, 'Host 会把这个接口当作 TTS 端点,POST 当前情感参数。')),
            h('label', { className: 'wu-field' },
              h('span', null, '音色标识'),
              h('input', {
                type: 'text',
                placeholder: 'whale-girl',
                value: draft.ttsVoice || '',
                onChange: (event) => update('ttsVoice', event.target.value),
              })),
            h(Switch, { label: '语音响应开关', checked: draft.ttsEnabled, onChange: (value) => update('ttsEnabled', value) }),
            h('label', { className: 'wu-field' },
              h('span', null, '优菈的音色'),
              h('select', {
                className: 'wu-select',
                value: draft.ttsEngineVoice || 'zh-CN-XiaoxiaoNeural',
                onChange: (event) => update('ttsEngineVoice', event.target.value),
              }, ENGINE_VOICES.map((v) => h('option', { key: v.id + v.label, value: v.id }, `${v.label} — ${v.desc}`))),
              h('em', null, 'edge-tts 中文女声,侧边栏播放器里可以临时试听对比。')),
            h('div', { className: 'wu-voice-tune' },
              h('label', { className: 'wu-field' },
                h('span', null, '音色音高', h('i', { className: 'wu-unit' }, 'Hz')),
                h('input', { type: 'number', min: -100, step: 5, value: draft.ttsPitch ?? 0, onChange: (e) => update('ttsPitch', e.target.value) }),
                h('em', null, '整体音高偏移,正数更高,负数更低,默认 0')),
              h('label', { className: 'wu-field' },
                h('span', null, '音色语速', h('i', { className: 'wu-unit' }, '%')),
                h('input', { type: 'number', min: -90, step: 5, value: draft.ttsRate ?? 0, onChange: (e) => update('ttsRate', e.target.value) }),
                h('em', null, '整体语速偏移,正数更快,负数更慢,默认 0')),
              h('label', { className: 'wu-field' },
                h('span', null, '音色音量', h('i', { className: 'wu-unit' }, '%')),
                h('input', { type: 'number', min: -90, step: 5, value: draft.ttsVolume ?? 0, onChange: (e) => update('ttsVolume', e.target.value) }),
                h('em', null, '整体音量偏移,正数更大,负数更小,默认 0')))),
          h('div', { className: 'wu-voice-preview' },
            h('div', null,
              h('span', { className: 'wu-param-label' }, '当前情感'),
              h('strong', null, voice.emotionLabel)),
            h('div', null,
              h('span', { className: 'wu-param-label' }, '风格'),
              h('strong', null, voice.style)),
            h('div', { className: 'wu-voice-params' },
              h('span', null, `音高 ${voice.params.pitch ?? '—'}`),
              h('span', null, `语速 ${voice.params.speed ?? '—'}`),
              h('span', null, `音量 ${voice.params.volume ?? '—'}`),
              h('span', null, `强度 ${voice.params.intensity ?? '—'}`))),
          h('div', { className: 'wu-actions' },
            h('button', { type: 'button', className: 'wu-btn', onClick: testVoice, disabled: busy }, '测试语音'))),

        h(Card, { title: '陪伴聊天', badge: draft.chatEnabled ? '已开启' : '已关闭' },
          h('div', { className: 'wu-fields' },
            h(Switch, { label: '陪伴聊天开关', checked: !!draft.chatEnabled, onChange: (value) => update('chatEnabled', value) })),
          h('p', { className: 'wu-hint' }, '用哪个模型在下面的「模型与网关」里配置——本地、云端、中转站都能接。'),
          h('div', { className: 'wu-chat-style-picker' },
            h('span', { className: 'wu-field-label' }, '回复风格'),
            CHAT_STYLE_OPTIONS.map((opt) => h('button', {
              key: opt.key, type: 'button', title: opt.hint,
              className: `wu-style-chip ${(draft.chatStyle || 'warm') === opt.key ? 'is-on' : ''}`,
              onClick: () => update('chatStyle', opt.key),
            }, opt.label)),
            h('em', null, '写具体的指令比写"简短"有用——本地小模型会直接敷衍。')),
          /* v2.5.2 文案文风三档 —— 控制做爱/洗澡/喂养过程文案的露骨程度 */
          h('div', { className: 'wu-chat-style-picker' },
            h('span', { className: 'wu-field-label' }, '文案文风'),
            COPY_STYLE_OPTIONS.map((opt) => h('button', {
              key: opt.key, type: 'button', title: opt.hint,
              className: `wu-style-chip ${(draft.copyStyle || 'direct') === opt.key ? 'is-on' : ''}`,
              onClick: () => update('copyStyle', opt.key),
            }, opt.label)),
            h('em', null, '控制做爱 / 洗澡 / 喂养过程里的描写露骨程度。含蓄不写部位，粗俗更直接。')),
            h('label', { className: 'wu-field' },
              h('span', null, '自定义长度指引（留空 = 用风格默认）'),
              h('input', {
                type: 'text',
                placeholder: '例：用中文回应，3-5 句话，带一点细节',
                value: draft.chatLengthHint || '',
                onChange: (event) => update('chatLengthHint', event.target.value),
              }),
              h('em', null, '直接写进系统提示,控制她回几句、什么语气。')),
            h(Switch, { label: '把张力/压抑状态带进对话（关掉后她不再分绷紧与崩溃）', checked: draft.chatCarryState !== false, onChange: (value) => update('chatCarryState', value) }),
            h(Switch, { label: '显示自适应快捷短语', checked: draft.chatQuickPhrases !== false, onChange: (value) => update('chatQuickPhrases', value) })),
            h('div', { className: 'wu-persona-edit' },
              h('span', null, '优菈人设（对话时作为系统提示带入）'),
              h('textarea', {
                value: persona,
                placeholder: '在这里描述优菈的性格、说话风格与称呼…',
                onChange: (e) => setPersona(e.target.value),
                rows: 6,
              }),
              h('div', { className: 'wu-persona-actions' },
                h('button', { type: 'button', className: 'wu-btn', onClick: savePersona, disabled: busy }, '保存人设'),
                personaStatus ? h('span', { className: 'wu-status is-ok' }, personaStatus) : null)),

        /* v2.43 模型与网关：本地/云端/中转站都能接，切换立刻生效 */
        h(ModelProviderPanel, { view }),

        h(Card, { title: '转化与吸收', badge: '可调' },
          h('div', { className: 'wu-fields' },
            fieldsOf('absorb').map((field) => h(NumberField, { key: field.key, field, value: draft[field.key], onChange: update })),
            h(Switch, { label: '精液自然吸收开关', checked: draft.absorbEnabled, onChange: (value) => update('absorbEnabled', value) }))),

        h(Card, { title: '高潮判定', badge: '可调' },
          h('div', { className: 'wu-fields' },
            fieldsOf('climax').map((field) => h(NumberField, { key: field.key, field, value: draft[field.key], onChange: update })),
            fieldsOf('data').map((field) => h(NumberField, { key: field.key, field, value: draft[field.key], onChange: update })))),

        h(Card, { title: '情欲与性压抑', badge: '可调' },
          h('div', { className: 'wu-fields' },
            fieldsOf('desire').map((field) => h(NumberField, { key: field.key, field, value: draft[field.key], onChange: update })),
            fieldsOf('desire').map((field) => h(NumberField, { key: field.key, field, value: draft[field.key], onChange: update })))),

        h(Card, { title: '发情期日历', badge: '可调' },
          h('div', { className: 'wu-fields' },
            fieldsOf('season').map((field) => h(NumberField, { key: field.key, field, value: draft[field.key], onChange: update })))),

        h(Card, { title: '生理周期', badge: view.cycle && view.cycle.enabled ? '已启用' : '未启用' },
          h('div', { className: 'wu-fields' },
            h('label', { className: 'wu-field' },
              h('span', null, '上次月经开始日'),
              h('input', {
                type: 'date',
                value: draft.cycleAnchorDate || '',
                onChange: (event) => update('cycleAnchorDate', event.target.value),
              }),
              h('em', null, '留空则按今天立账。真实女性按此日计算当前处于经期/卵泡期/排卵期/黄体期,并修正情欲涨速。')),
            h(Switch, { label: '生理周期开关', checked: !!draft.cycleEnabled, onChange: (value) => update('cycleEnabled', value) }),
            fieldsOf('cycle').map((field) => h(NumberField, { key: field.key, field, value: draft[field.key], onChange: update })))),

        h(Card, { title: '历史曲线', badge: draft.historyEnabled ? '已开启' : '已关闭' },
          h('div', { className: 'wu-fields' },
            h(Switch, { label: '历史曲线开关', checked: !!draft.historyEnabled, onChange: (value) => update('historyEnabled', value) }),
            fieldsOf('history').map((field) => h(NumberField, { key: field.key, field, value: draft[field.key], onChange: update })))),

        h(Card, { title: '张力与压抑（v1.7 核心）', badge: '可调' },
          h('div', { className: 'wu-fields' },
            fieldsOf('tension').map((field) => h(NumberField, { key: field.key, field, value: draft[field.key], onChange: update })))),

        h(Card, { title: '刹车 · 不应期与耐受', badge: '可调' },
          h('div', { className: 'wu-fields' },
            fieldsOf('brake').map((field) => h(NumberField, { key: field.key, field, value: draft[field.key], onChange: update })))),

        h(Card, { title: '压阀 · 释放通道', badge: '可调' },
          h('div', { className: 'wu-fields' },
            fieldsOf('valve').map((field) => h(NumberField, { key: field.key, field, value: draft[field.key], onChange: update })))),

        h(Card, { title: '现实闸门（v1.8 · 真正管现实）', badge: draft.realGateEnabled ? '已启用' : '已关闭' },
          h('p', { className: 'wu-hint' },
            '把「释放」从 token 触发的假高潮，换成必须先申请、她批准了才算数。这是插件真正有权威的地方。'),
          h('div', { className: 'wu-fields' },
            h(Switch, { label: '现实闸门开关', checked: draft.realGateEnabled !== false, onChange: (value) => update('realGateEnabled', value) }),
            h(Switch, { label: '用声音念审批结果与倒计时（走已有 TTS）', checked: draft.realGateVoice !== false, onChange: (value) => update('realGateVoice', value) })),
          h('div', { className: 'wu-fields' },
            fieldsOf('reality').map((field) => h(NumberField, { key: field.key, field, value: draft[field.key], onChange: update })))),

        h(Card, { title: '数据' },
          h('p', { className: 'wu-hint' }, `状态文件在插件目录 data/state.json。当前累计 ${view.climaxCount} 次高潮、${view.lifetimeMl} ml 射入。`),
          h('div', { className: 'wu-fields' },
            fieldsOf('data').map((field) => h(NumberField, { key: field.key, field, value: draft[field.key], onChange: update }))),
          h('div', { className: 'wu-actions' },
            h('button', { type: 'button', className: 'wu-btn', onClick: exportState, disabled: busy }, '导出备份'),
            h('button', { type: 'button', className: 'wu-btn', onClick: () => importInput.current && importInput.current.click(), disabled: busy }, '导入备份'),
            h('input', {
              ref: importInput,
              type: 'file',
              accept: 'application/json,.json',
              style: { display: 'none' },
              onChange: importState,
            }),
            h('button', { type: 'button', className: 'wu-btn wu-btn-primary', onClick: save, disabled: busy }, busy ? '处理中…' : '保存设置'),
            h('button', { type: 'button', className: 'wu-btn wu-btn-danger', onClick: reset, disabled: busy }, '恢复初始数据'),
            status ? h('span', { className: `wu-status ${status.ok ? 'is-ok' : 'is-bad'}` }, status.text) : null)));
    }

    function NumberField({ field, value, onChange }) {
      return h('label', { className: 'wu-field' },
        h('span', null, `${field.label}`, h('i', { className: 'wu-unit' }, field.unit)),
        h('input', {
          type: 'number',
          min: field.min,
          step: field.step,
          value: value ?? '',
          onChange: (event) => onChange(field.key, event.target.value),
        }),
        h('em', null, field.hint));
    }

    /* ------------------------------------------------------------ 陪伴聊天 */

    // 陪伴聊天的模型列表不再写死:由 Host 的 /models 接口按本机真实存在的模型返回

    // 兜底快捷短语（Host 不可用时用）。正常情况下用 /chat/suggest 的自适应建议。
    const QUICK_PHRASES = [
      { label: '夸夸我', text: '优菈,夸夸我嘛~' },
      { label: '哄哄我', text: '优菈,哄哄我好不好?' },
      { label: '想你了', text: '优菈,我好想你啊。' },
      { label: '抱抱', text: '优菈,抱抱我。' },
      { label: '我爱你', text: '优菈,我爱你。' },
      { label: '今天很累', text: '优菈,我今天有点累。' },
    ];

    function ChatPanel({ view }) {
      const [messages, setMessages] = useState([]);
      const [draft, setDraft] = useState('');
      const [models, setModels] = useState([]);
      const [modelSelect, setModelSelect] = useState('');
      const [modelCustom, setModelCustom] = useState('');
      // 实际使用的模型:优先手动输入,其次下拉选择,最后留空走设置页默认
      const useModel = String(modelCustom || '').trim() || modelSelect || '';
      const [temperature, setTemperature] = useState(() => {
        const v = view && view.settings ? view.settings.chatTemperature : 0.85;
        return Number.isFinite(v) ? v : 0.85;
      });
      const [maxTokens, setMaxTokens] = useState(() => {
        const v = view && view.settings ? view.settings.chatMaxTokens : 220;
        return Number.isFinite(v) ? v : 220;
      });
      // 用户是否手动改过长度上限。没改过就不往请求里传 maxTokens,
      // 让后端按【风格 × 倍率】算——否则风格切换会形同虚设。
      const maxTokensTouchedRef = useRef(false);
      const [timeoutMs, setTimeoutMs] = useState(() => {
        const v = view && view.settings ? view.settings.chatTimeoutMs : 60000;
        return Number.isFinite(v) && v >= 5000 ? v : 60000;
      });
      // 聊天参数改动后持久化到 settings;用防抖合并连续滑动,回调里读最新值避免闭包陈旧。
      const chatSettingsRef = useRef({ temperature, maxTokens, timeoutMs });
      const persistTimerRef = useRef(null);
      const persistChatSettings = (patch) => {
        // patch 用来覆盖刚 setState 但闭包里还是旧值的最新参数。
        chatSettingsRef.current = { ...chatSettingsRef.current, ...(patch || {}) };
        if (persistTimerRef.current) clearTimeout(persistTimerRef.current);
        persistTimerRef.current = setTimeout(() => {
          persistTimerRef.current = null;
          const s = chatSettingsRef.current;
          apiPost('/settings', { settings: { chatTemperature: s.temperature, chatMaxTokens: s.maxTokens, chatTimeoutMs: s.timeoutMs } }).catch(() => {});
        }, 400);
      };
      useEffect(() => () => { if (persistTimerRef.current) { clearTimeout(persistTimerRef.current); persistTimerRef.current = null; } }, []);
      const [modelCfg, setModelCfg] = useState({ model: '', lora: '' });
      const [switching, setSwitching] = useState('');
      const [loadedModel, setLoadedModel] = useState('');
      const [busy, setBusy] = useState(false);
      // v2.3 「她正在打字」—— 发送到第一个字到达之间的反馈
      const [typing, setTyping] = useState(false);
      const typingStartRef = useRef(0);
      const [typingSec, setTypingSec] = useState(0);
      const [err, setErr] = useState(null);
      const [chatVoice, setChatVoice] = useState(() => {
        const st = view && view.settings ? view.settings : {};
        return st.chatVoice || st.ttsEngineVoice || 'zh-CN-XiaoxiaoNeural';
      });
      const [speakingId, setSpeakingId] = useState(null);
      const [showAdvanced, setShowAdvanced] = useState(false);
      const [suggestions, setSuggestions] = useState([]);
      const [style, setStyle] = useState(() => {
        const v = view && view.settings ? view.settings.chatStyle : 'warm';
        return v || 'warm';
      });
      const [boost, setBoost] = useState(() => {
        const v = view && view.settings ? view.settings.chatReplyBoost : 1;
        return Number.isFinite(Number(v)) ? Number(v) : 1;
      });
      const endRef = useRef(null);
      const importChatInput = useRef(null);
      // switching 是 state,无法同步防重入;用 ref 做同步锁。
      const switchingRef = useRef(false);
      const switchTimerRef = useRef(null);
      // 聊天朗读用独立 Audio,组件卸载时 pause 并清 speakingId,避免与播放器并行出声残留。
      const chatAudioRef = useRef(null);
      useEffect(() => () => {
        if (switchTimerRef.current) { clearTimeout(switchTimerRef.current); switchTimerRef.current = null; }
        if (chatAudioRef.current) { try { chatAudioRef.current.pause(); chatAudioRef.current.src = ''; } catch (_) {} chatAudioRef.current = null; }
      }, []);

      // 拉取本机真实存在的模型:只显示服务认识或目录里真实存在的 .gguf
      useEffect(() => {
        let alive = true;
        apiGet('/models').then((data) => {
          if (!alive || !data) return;
          if (Array.isArray(data.models)) setModels(data.models);
          if (data.currentLoaded) setLoadedModel(data.currentLoaded);
        }).catch(() => {});
        return () => { alive = false; };
      }, []);

      useEffect(() => {
        let alive = true;
        apiGet('/chat').then((data) => {
          if (alive && data && Array.isArray(data.messages)) setMessages(data.messages);
        }).catch(() => {});
        return () => { alive = false; };
      }, []);

      useEffect(() => {
        let alive = true;
        apiGet('/models/config').then((d) => {
          if (!alive || !d) return;
          setModelCfg({
            model: String(d.model || d.current || ''),
            lora: String(d.lora || d.loraPath || ''),
          });
        }).catch(() => {});
        return () => { alive = false; };
      }, []);

      useEffect(() => {
        let alive = true;
        apiGet('/chat/suggest').then((data) => {
          if (alive && data && Array.isArray(data.suggestions)) setSuggestions(data.suggestions);
        }).catch(() => {});
        return () => { alive = false; };
      }, [view ? view.tensionRatio : 0, view ? view.arousal : 0, messages.length]);

      useEffect(() => {
        try { if (endRef.current) endRef.current.scrollIntoView({ behavior: 'smooth' }); } catch (_) {}
      }, [messages]);

      const saveModelCfg = async () => {
        try {
          const d = await apiPost('/models/config', { model: modelCfg.model, lora: modelCfg.lora });
          if (d && d.ok === false) throw new Error(d.error || '保存失败');
          setErr(null);
        } catch (e) {
          setErr('模型配置保存失败:' + (e && e.message ? e.message : String(e)));
        }
      };

      // 真正切换模型:后端停旧服务+用新模型重启,完成后刷新列表与当前模型
      const switchModel = async (id) => {
        if (!id || switchingRef.current) return;
        switchingRef.current = true;
        setSwitching(id);
        setErr(null);
        try {
          const d = await apiPost('/models/switch', { model: id });
          if (d && d.ok === false) throw new Error(d.error || '切换失败');
          setLoadedModel(d.currentLoaded || d.model || id);
          // 稍等服务就绪后刷新列表标记;保存 timer id,卸载时清理。
          if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
          switchTimerRef.current = setTimeout(() => {
            switchTimerRef.current = null;
            apiGet('/models').then((data) => {
              if (data && Array.isArray(data.models)) setModels(data.models);
              if (data && data.currentLoaded) setLoadedModel(data.currentLoaded);
            }).catch(() => {});
          }, 1500);
          setErr(null);
        } catch (e) {
          setErr('模型切换失败:' + (e && e.message ? e.message : String(e)));
        } finally {
          switchingRef.current = false;
          setSwitching('');
        }
      };

      // 流式发送:先读 SSE 的 data: {"delta":"..."} 逐字追加,结束再写回完整 messages;
      // 若响应不是 event-stream 则回退到原 /chat 整包逻辑
      const doSend = async (text) => {
        if (!text || busy) return;
        setBusy(true);
        setErr(null);
        const aideId = 'aide-' + Date.now();
        const tmpId = 'tmp-' + Date.now();
        setMessages((prev) => [...prev, { id: tmpId, role: 'user', text }]);
        /* v2.3 「她正在打字」—— 第一字到达前的那几秒最需要反馈。
         * 原来按下发送后一片死寂，不知道是卡了还是在想。
         * 现在立刻挂一个 typing 占位，第一个 delta 到了就自动换成真实气泡。 */
        setTyping(true);
        typingStartRef.current = Date.now();
        setTypingSec(0);
        // 每 100ms 更新一次已等待秒数，让「正在打字 3.2s」是活的
        const typingTimer = setInterval(() => {
          setTypingSec((Date.now() - typingStartRef.current) / 1000);
        }, 100);
        const stopTyping = () => {
          clearInterval(typingTimer);
          setTyping(false);
        };
        // 异常时回滚乐观用户消息:重新拉 /chat 恢复服务端真实记录。
        const rollback = async () => {
          setMessages((prev) => prev.filter((m) => m.id !== tmpId && m.id !== aideId));
          try {
            const data = await apiGet('/chat');
            if (data && Array.isArray(data.messages)) setMessages(data.messages);
          } catch (_) { /* 回滚失败则至少已移除乐观消息 */ }
        };
        try {
          const { base, query } = apiTarget();
          const response = await fetch(`${base}/chat${query}`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'text/event-stream, application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({
              text, model: useModel, temperature, timeoutMs, stream: true, style, boost,
              ...(maxTokensTouchedRef.current ? { maxTokens } : {}),
            }),
          });
          const ctype = response.headers.get('content-type') || '';
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          if (ctype.indexOf('text/event-stream') >= 0 && response.body && response.body.getReader) {
            setMessages((prev) => [...prev, { id: aideId, role: 'assistant', text: '' }]);            const reader = response.body.getReader();
            const decoder = new TextDecoder('utf-8');
            let buf = '';
            let full = '';
            // 解析一行 data:,返回是否吃到有效 delta;尾行残留也复用此逻辑。
            const handleLine = (line) => {
              const s = String(line || '').trim();
              if (s.indexOf('data:') !== 0) return false;
              const payload = s.slice(5).trim();
              if (!payload || payload === '[DONE]') return false;
              try {
                const obj = JSON.parse(payload);
                let delta = obj.delta;
                if (!delta && obj.choices && obj.choices[0] && obj.choices[0].delta) delta = obj.choices[0].delta.content;
                if (delta) {
                  full += String(delta);
                  const snap = full;
                  // v2.3: 第一个字到了，收起「正在打字」
                  if (full.length === String(delta).length) setTyping(false);
                  setMessages((prev) => prev.map((m) => (m.id === aideId ? { ...m, text: snap } : m)));
                  return true;
                }
              } catch (_) { /* 忽略非 JSON 的 data 行 */ }
              return false;
            };
            try {
              for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                buf += decoder.decode(value, { stream: true });
                const lines = buf.split('\n');
                buf = lines.pop() || '';
                for (const line of lines) handleLine(line);
              }
              // 流结束但 buf 里还有以 data: 开头的尾行,补解析一次,别丢最后一个字。
              if (buf.trim().indexOf('data:') === 0) handleLine(buf);
            } finally {
              // 无论成败都释放 reader 锁,防止后续 fetch 卡死。
              try { reader.cancel(); reader.releaseLock(); } catch (_) {}
            }
            if (full) {
              try {
                const data = await apiGet('/chat');
                if (data && Array.isArray(data.messages) && data.messages.length) setMessages(data.messages);
              } catch (_) { /* 流结束时写回完整 messages 失败则保留本地累积文本 */ }
            } else {
              // 零 delta:不要再次 POST,否则同一条消息被扣两次 token。保留空占位并提示。
              setMessages((prev) => prev.map((m) => (m.id === aideId ? { ...m, text: '回复为空' } : m)));
            }
          } else {
            const result = await response.json();
            if (result && result.ok === false) throw new Error(result.error || '发送失败');
            if (result && Array.isArray(result.messages)) setMessages(result.messages);
            else {
              const data = await apiPost('/chat', {
                text, model: useModel, temperature, timeoutMs, style, boost,
                ...(maxTokensTouchedRef.current ? { maxTokens } : {}),
              });
              if (!data.ok) throw new Error(data.error || '发送失败');
              setMessages(data.messages || []);
            }
          }
          // 回复由 Host 端自动交给 TTS 朗读(若语音开着)
        } catch (e) {
          await rollback();
          setErr(e && e.message ? e.message : String(e));
        } finally {
          stopTyping();   // v2.3: 无论成败都要收起「正在打字」
          setBusy(false);
        }
      };

      const send = () => {
        const t = String(draft || '').trim();
        if (t) { setDraft(''); return doSend(t); }
        const last = [...messages].reverse().find((m) => m.role === 'user');
        return last ? doSend(last.text) : Promise.resolve();
      };

      // 快捷短语:直接发送(走同一条流式通道)
      const sendQuick = (phrase) => doSend(phrase.text);

      const clear = async () => {
        setBusy(true);
        try {
          const data = await apiPost('/chat/reset', {});
          setMessages(data.messages || []);
          setErr(null);
        } catch (e) {
          setErr(e && e.message ? e.message : String(e));
        } finally {
          setBusy(false);
        }
      };

      // 用当前选定的音色朗读某条回复(可临时换音色,不改动全局设置)
      const speakMessage = async (m) => {
        if (!m || !m.text || speakingId) return;
        setSpeakingId(m.id);
        try {
          const data = await apiPost('/tts/speak', {
            text: m.text,
            voice: chatVoice,
            emotion: view && view.voice ? view.voice.emotion : 'tender',
          });
          if (!data.ok || !data.audio) throw new Error(data.error || 'tts-failed');
          // 用受控的独立 Audio(挂在 ref 上),不 new Audio 裸实例:
          // 卸载时会 pause 并清 src,不与侧栏播放器并行残留。
          let audio = chatAudioRef.current;
          if (!audio) { audio = new Audio(); chatAudioRef.current = audio; }
          audio.onended = () => setSpeakingId(null);
          audio.onerror = () => setSpeakingId(null);
          audio.src = `data:audio/mpeg;base64,${data.audio}`;
          await audio.play();
        } catch (_) {
          setSpeakingId(null);
        }
      };

      const exportChat = async () => {
        try {
          const d = await apiGet('/chat/export');
          const txt = typeof d === 'string' ? d : ((d && d.text) || JSON.stringify(d, null, 2));
          const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
          a.download = `yula-chat-${stamp}.txt`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (e) {
          setErr('导出失败:' + (e && e.message ? e.message : String(e)));
        }
      };

      const importChat = async (e) => {
        const file = e.target && e.target.files ? e.target.files[0] : null;
        if (!file) return;
        try {
          const txt = await file.text();
          const d = await apiPost('/chat/import', { text: txt });
          if (d && Array.isArray(d.messages)) setMessages(d.messages);
          setErr(null);
        } catch (err) {
          setErr('导入失败:' + (err && err.message ? err.message : String(err)));
        } finally {
          if (e.target) e.target.value = '';
        }
      };

      const stage = view && view.arousalStage ? view.arousalStage.label : '平静';
      const recentMemory = view && Array.isArray(view.memory) && view.memory.length
        ? view.memory.slice().sort((a, b) => {
            const ta = Date.parse(a.lastMentionedAt || a.at || 0) || 0;
            const tb = Date.parse(b.lastMentionedAt || b.at || 0) || 0;
            return tb - ta;
          })[0]
        : null;
      return h('div', { className: 'wu-chat wu-page' },
        h(PageHeader, {
          icon: '💬',
          title: '陪伴',
          subtitle: '说话、选风格、挑模型。她的回复会按当下情绪和记忆走。',
          tip: `优菈 · ${stage}`,
        }),
        h(Card, { title: '和优菈聊聊', badge: `优菈 · ${stage}`, className: 'wu-chat-card' },
          recentMemory && recentMemory.text
            ? h('div', { className: 'wu-chat-memory-hint', title: String(recentMemory.text) },
                h('span', null, '💭 优菈记得：'),
                h('span', { className: 'wu-chat-memory-text' }, String(recentMemory.text)))
            : null,
          h('div', { className: 'wu-chat-log' },
            messages.length === 0
              ? h('p', { className: 'wu-hint' }, '优菈在这里等你。说句话吧，她会温柔地回应你喵～')
              : messages.map((m) => h('div', {
                  key: m.id || (m.role + m.at),
                  className: 'wu-chat-msg ' + (m.role === 'user' ? 'is-user' : 'is-aide'),
                },
                h('span', { className: 'wu-chat-who' }, m.role === 'user' ? '主人' : '优菈'),
                h('div', { className: 'wu-chat-bubble' }, m.text),
                m.role === 'assistant'
                  ? h('button', {
                    type: 'button',
                    className: `wu-chat-speak ${speakingId === m.id ? 'is-speaking' : ''}`,
                    title: '用当前音色朗读这条回复',
                    onClick: () => speakMessage(m),
                    disabled: !!speakingId,
                  }, speakingId === m.id ? '♪…' : '♪')
                  : null)),
            /* v2.3 「她正在打字」占位 —— 第一个字到达前顶在这里 */
            typing
              ? h('div', { className: 'wu-chat-msg is-aide wu-chat-typing' },
                  h('span', { className: 'wu-chat-who' }, '优菈'),
                  h('div', { className: 'wu-chat-bubble wu-typing-bubble' },
                    h('span', { className: 'wu-typing-dot' }),
                    h('span', { className: 'wu-typing-dot' }),
                    h('span', { className: 'wu-typing-dot' }),
                    h('em', { className: 'wu-typing-sec' }, `${typingSec.toFixed(1)}s`)))
              : null,
            h('div', { ref: endRef })),
          err ? h('div', { className: 'wu-chat-err' },
            h('span', { className: 'wu-status is-bad' }, `连接失败：${err}（本地模型 9931 要开着）`),
            h('button', { type: 'button', className: 'wu-btn wu-btn-primary', onClick: () => send() }, '重试')) : null,
          // v1.8:状态条 + 风格条(常驻,不藏在高级设置里——这两个直接决定"聊起来顺不顺")
          h('div', { className: 'wu-chat-statebar' },
            h('span', { className: 'wu-chat-state-label' }, '她现在'),
            h('span', { className: `wu-chat-state-tag wu-chat-state-${view && view.tensionStage ? view.tensionStage.tone : 'cyan'}` },
              view && view.tensionStage ? view.tensionStage.label : '—'),
            h('span', { className: 'wu-chat-state-num' }, `R ${view ? view.tensionRatio : '—'}`),
            h('span', { className: 'wu-chat-state-num' }, `情欲 ${view ? Math.round(view.arousal) : 0}`),
            h('span', { className: 'wu-chat-state-num' }, `张力 ${view ? Math.round(view.tension) : 0}`),
            view && view.inRefractory ? h('span', { className: 'wu-chat-state-flag' }, '不应期') : null,
            view && view.valveLocked ? h('span', { className: 'wu-chat-state-flag is-warn' }, '蓄压中') : null),
          h('div', { className: 'wu-chat-stylebar' },
            h('span', { className: 'wu-chat-state-label' }, '回复'),
            CHAT_STYLE_OPTIONS.map((opt) => h('button', {
              key: opt.key, type: 'button', title: opt.hint,
              className: `wu-style-chip ${style === opt.key ? 'is-on' : ''}`,
              onClick: () => {
                setStyle(opt.key);
                apiPost('/settings', { settings: { chatStyle: opt.key } }).catch(() => {});
              },
            }, opt.label)),
            h('label', { className: 'wu-chat-boost', title: '回复长度倍率' },
              h('span', null, '长度'),
              h('input', {
                type: 'range', min: '0.6', max: '2', step: '0.1', value: String(boost),
                onChange: (e) => {
                  const v = Number(e.target.value);
                  setBoost(v);
                  apiPost('/settings', { settings: { chatReplyBoost: v } }).catch(() => {});
                },
              }),
              h('em', null, `${boost.toFixed(1)}×`))),
          // 自适应快捷短语:按她当前的状态给方向,比固定短语更容易开口
          h('div', { className: 'wu-quick-phrases' },
            (suggestions.length ? suggestions : QUICK_PHRASES).map((phrase, i) => h('button', {
              key: `${phrase.label}-${i}`,
              type: 'button',
              className: 'wu-phrase-btn',
              title: phrase.text,
              onClick: () => sendQuick(phrase),
              disabled: busy,
            }, phrase.label))),
          // 高级设置折叠:把非必需控件收起来,让聊天主体清爽
          h('button', {
            type: 'button', className: `wu-chat-adv-toggle ${showAdvanced ? 'is-open' : ''}`,
            onClick: () => setShowAdvanced((v) => !v),
          }, showAdvanced ? '收起高级设置 ▲' : '⚙ 高级设置（预设 / 模型 / 音色 / 速度）▾'),
          showAdvanced ? h('div', { className: 'wu-chat-advanced' },
            h('div', { className: 'wu-chat-presets' },
              [['快速', 0.5, 120], ['平衡', 0.85, 220], ['详细', 1.0, 512], ['长文', 1.1, 1024]].map(([label, t, m]) =>
                h('button', {
                  key: label, type: 'button', className: `wu-preset-chip ${Math.abs(temperature - t) < 0.01 && maxTokens === m ? 'is-on' : ''}`,
                  onClick: () => {
                    maxTokensTouchedRef.current = true;
                    setTemperature(t); setMaxTokens(m); persistChatSettings({ temperature: t, maxTokens: m });
                  },
                }, label)),
              h('span', { className: 'wu-chat-modelnow' }, `当前调用:${useModel || view.settings.chatModel || '默认'}`)),
            h('div', { className: 'wu-chat-params' },
              h('label', { className: 'wu-chat-param' },
                h('span', null, `随机 ${Number(temperature).toFixed(2)}`),
                h('input', {
                  type: 'range', min: '0', max: '2', step: '0.05', value: String(temperature),
                  onChange: (e) => { const v = Number(e.target.value); setTemperature(v); persistChatSettings({ temperature: v }); },
                })),
              h('label', { className: 'wu-chat-param' },
                h('span', null, `长度 ${maxTokens}${maxTokensTouchedRef.current ? '' : '(跟随风格)'}`),
                h('input', {
                  type: 'range', min: '32', max: '1024', step: '16', value: String(maxTokens),
                  onChange: (e) => {
                    maxTokensTouchedRef.current = true;
                    const v = Number(e.target.value); setMaxTokens(v); persistChatSettings({ maxTokens: v });
                  },
                }))),
            h('div', { className: 'wu-chat-timeout' },
              h('label', null, '回复速度上限(ms) ',
                h('input', {
                  type: 'number', min: '5000', max: '300000', step: '1000', value: String(timeoutMs),
                  onChange: (e) => {
                    const v = Number(e.target.value);
                    const ms = Math.min(300000, Math.max(5000, Number.isFinite(v) ? v : 60000));
                    setTimeoutMs(ms);
                    persistChatSettings({ timeoutMs: ms });
                  },
                }))),
            h('div', { className: 'wu-chat-modelmgr' },
              h('strong', null, '本地模型（点「切换」即停旧服务并加载）'),
              h('div', { className: 'wu-model-list' },
                models.length === 0
                  ? h('p', { className: 'wu-hint' }, '未找到模型,检查模型目录或本地服务 9931')
                  : models.map((m) => {
                    const isLoaded = m.loaded || m.id === loadedModel;
                    const isSwitching = switching === m.id;
                    return h('div', {
                      key: m.id,
                      className: 'wu-model-item' + (isLoaded ? ' is-loaded' : ''),
                    },
                      h('span', { className: 'wu-model-name' },
                        isLoaded ? h('b', null, '● ') : h('span', null, '○ '),
                        m.label || String(m.id).split(/[\\/]/).pop()),
                      m.size ? h('span', { className: 'wu-model-size' }, `${(m.size / 1073741824).toFixed(2)}GB`) : null,
                      isLoaded
                        ? h('span', { className: 'wu-model-badge' }, '已加载')
                        : h('button', {
                          type: 'button', className: 'wu-model-switch',
                          onClick: () => switchModel(m.id), disabled: !!switching || busy,
                        }, isSwitching ? '切换中…' : '切换'));
                  })),
              h('label', { className: 'wu-lora-row' }, 'LoRA 路径 ',
                h('input', {
                  type: 'text', value: modelCfg.lora,
                  placeholder: '/path/to/lora.gguf（留空不加载）',
                  onChange: (e) => setModelCfg((p) => ({ ...p, lora: e.target.value })),
                })),
              h('button', { type: 'button', className: 'wu-btn', onClick: saveModelCfg }, '保存 LoRA 配置')),
            h('div', { className: 'wu-chat-voicepick' },
              h('span', null, '朗读音色'),
              h('select', {
                className: 'wu-chat-voicesel',
                value: chatVoice,
                onChange: (e) => {
                  const next = e.target.value;
                  setChatVoice(next);
                  apiPost('/settings', { settings: { chatVoice: next } }).catch(() => {});
                },
                disabled: !!speakingId,
              }, ENGINE_VOICES.map((v) => h('option', { key: v.id + v.label, value: v.id }, `${v.label}·${v.desc}`)))),
            h('div', { className: 'wu-chat-model-row' },
              h('select', {
                className: 'wu-chat-model',
                value: modelSelect,
                onChange: (e) => setModelSelect(e.target.value),
                disabled: busy,
              },
                h('option', { value: '' }, `模型:${view.settings.chatModel || '默认'}`),
                models.map((m) => h('option', { key: m.id, value: m.id }, m.label)),
              ),
              h('input', {
                className: 'wu-chat-custommodel',
                type: 'text',
                placeholder: '或手动输入模型名',
                value: modelCustom,
                disabled: busy,
                onChange: (e) => setModelCustom(e.target.value),
              }),
            ),
            h('div', { className: 'wu-chat-io' },
              h('button', { type: 'button', className: 'wu-btn', onClick: exportChat }, '导出对话'),
              h('button', {
                type: 'button', className: 'wu-btn',
                onClick: () => { if (importChatInput.current) importChatInput.current.click(); },
              }, '导入对话'),
              h('input', {
                ref: importChatInput, type: 'file', accept: '.txt,text/plain',
                onChange: importChat, style: { display: 'none' },
              }))) : null,
          h('div', { className: 'wu-chat-input' },
            h('input', {
              type: 'text',
              placeholder: '和优菈说点什么…',
              value: draft,
              disabled: busy,
              onChange: (e) => setDraft(e.target.value),
              onKeyDown: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } },
            }),
            h('button', { type: 'button', className: 'wu-btn wu-btn-primary', onClick: send, disabled: busy || !draft.trim() }, busy ? '…' : '发送'),
            h('button', { type: 'button', className: 'wu-btn', onClick: clear, disabled: busy }, '清空')),
          h('p', { className: 'wu-hint wu-chat-tip' }, '本地离线生成 · 流式逐字显示 · 语音开启时自动朗读')));
    }

    /* ------------------------------------------------------------ 侧边栏面板系统 */

    /**
     * 可拖动排序 + 可缩放的面板。
     * 标题栏:按住拖动可上下换位;右上角手柄可拖动调整高度(鼠标悬停才出现)。
     */
    function DockPanel({ title, icon, badge, order, total, onReorder, height, minHeight, maxHeight, onResize, children }) {
      const dragRef = useRef(null);
      const resizeRef = useRef(null);
      const [dragging, setDragging] = useState(false);
      const [resizing, setResizing] = useState(false);

      useEffect(() => {
        const onMove = (event) => {
          if (dragRef.current) {
            const y = event.clientY;
            const current = dragRef.current;
            const threshold = 26;
            if (y < current.startY - threshold && current.index > 0) {
              onReorder(current.index, current.index - 1);
              dragRef.current.startY = y;
            } else if (y > current.startY + threshold && current.index < current.total - 1) {
              onReorder(current.index, current.index + 1);
              dragRef.current.startY = y;
            }
          }
          if (resizeRef.current) {
            const next = resizeRef.current.startHeight + (event.clientY - resizeRef.current.startY);
            onResize(Math.max(minHeight, Math.min(maxHeight, Math.round(next))));
          }
        };
        const onUp = () => {
          if (dragRef.current) { dragRef.current = null; setDragging(false); }
          if (resizeRef.current) { resizeRef.current = null; setResizing(false); }
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        return () => {
          window.removeEventListener('mousemove', onMove);
          window.removeEventListener('mouseup', onUp);
        };
      }, [onReorder, onResize, minHeight, maxHeight]);

      const startDrag = (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        dragRef.current = { startY: event.clientY, index: order, total };
        setDragging(true);
      };

      const startResize = (event) => {
        event.preventDefault();
        event.stopPropagation();
        resizeRef.current = { startY: event.clientY, startHeight: height };
        setResizing(true);
      };

      return h('section', {
        className: `wu-dock ${dragging ? 'is-dragging' : ''} ${resizing ? 'is-resizing' : ''}`,
        style: { height: `${height}px` },
      },
        h('header', {
          className: 'wu-dock-head',
          onMouseDown: startDrag,
          title: '按住拖动可调整顺序',
        },
          icon ? h(NavIcon, { d: icon, size: 14 }) : null,
          h('strong', null, title),
          badge ? h('span', { className: 'wu-dock-badge' }, badge) : null,
          h('span', {
            className: 'wu-dock-resize',
            onMouseDown: startResize,
            title: '拖动调整高度',
            'aria-hidden': true,
          }, '⠿')),
        h('div', { className: 'wu-dock-body' }, children));
    }

    /* ------------------------------------------------------------ 侧栏 + 页面 */

    /* 侧边栏语音播放器:在侧边栏里直接播优菈的语音,不依赖系统播放器 */
    // edge-tts 可选中文女声
    // v1.8.2 修正:原来把台湾腔(晓臻/晓雨)和男声(云希)也列进来了,主人误选后听到
    // 男声/台湾腔还以为是 bug。只留**大陆女声**,并且标注每个的真实质感。
    const ENGINE_VOICES = [
      { id: 'zh-CN-XiaoxiaoNeural', label: '晓晓', desc: '温暖知性 · 最自然(默认)' },
      { id: 'zh-CN-XiaoyiNeural', label: '晓依', desc: '活泼甜 · 稍微电子一点' },
      { id: 'zh-CN-liaoning-XiaobeiNeural', label: '晓北', desc: '东北口音 · 有地方味' },
    ];
    const SAMPLE_TEXTS = {
      calm: '主人,优菈现在很安静,想慢慢陪你说说话。',
      tender: '主人……优菈靠在你身边,心里软软的。',
      eager: '主人,优菈有点急了,想靠近你。',
      needy: '主人,优菈有点难受,想要你哄哄。',
      overwhelmed: '主人……优菈快撑不住了,声音都在颤。',
      climaxEdge: '主人,优菈就在边缘了,再碰一下就……',
    };
    const EMOTION_LABELS = {
      calm: '平静', tender: '温柔', eager: '急切',
      needy: '难耐', overwhelmed: '濒临失控', climaxEdge: '高潮边缘',
    };

    const FAV_KEY = 'whale-utero-voice-favorites';
    function loadFavorites() {
      try {
        const raw = localStorage.getItem(FAV_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        return Array.isArray(arr) ? arr.slice(0, 60) : [];
      } catch (_) { return []; }
    }
    function saveFavorites(list) {
      try { localStorage.setItem(FAV_KEY, JSON.stringify(list)); } catch (_) {}
    }
    function fmtAudioTime(sec) {
      if (!Number.isFinite(sec) || sec < 0) return '0:00';
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${m}:${String(s).padStart(2, '0')}`;
    }

    function VoicePlayer({ view }) {
      const audioRef = useRef(null);
      const [text, setText] = useState('');
      const [busy, setBusy] = useState(false);
      const [playing, setPlaying] = useState(false);
      const [currentTime, setCurrentTime] = useState(0);
      const [duration, setDuration] = useState(0);
      const [speed, setSpeed] = useState(1);
      const [volume, setVolume] = useState(1);
      const [sleepMin, setSleepMin] = useState(0);
      const [playerAutoPlay, setPlayerAutoPlay] = useState(true);
      const [favorites, setFavorites] = useState(loadFavorites);
      const [showFav, setShowFav] = useState(false);
      const [history, setHistory] = useState([]);
      const [showHistory, setShowHistory] = useState(false);
      const [queueIndex, setQueueIndex] = useState(-1);
      const cacheRef = useRef(null);
      const sleepTimerRef = useRef(null);
      const queueRef = useRef([]);
      const [voice, setVoice] = useState(() => {
        const saved = view && view.settings ? view.settings.ttsEngineVoice : '';
        return saved || 'zh-CN-XiaoxiaoNeural';
      });
      const busyRef = useRef(false);
      // text 的同步镜像:全局快捷键监听只读 ref,避免因 text 变化频繁重绑。
      const textRef = useRef('');
      // playing 的同步镜像:异步轮询里读 ref,避免 state 更新滞后导致手动播放被抢占。
      const playingRef = useRef(false);
      const setPlay = (v) => { playingRef.current = v; setPlaying(v); };
      // audio 结束回调统一走 React onEnded,ackRef 保存当前这条播报的 ack。
      const ackRef = useRef(null);
      const playedIdsRef = useRef(new Set());
      const failedIdsRef = useRef(new Set());

      // 波形:按文本 hash 生成 26 根伪随机柱高(16~100%)
      function hashWave(str) {
        const bars = [];
        let seed = 2166136261;
        const s = String(str || '');
        for (let i = 0; i < s.length; i++) { seed = (seed ^ s.charCodeAt(i)) * 16777619; }
        for (let i = 0; i < 26; i++) {
          seed = (seed * 1103515245 + 12345) & 0x7fffffff;
          bars.push(16 + (seed % 84));
        }
        return bars;
      }

      // 每次合成成功后记入语音历史
      const recordHistory = (t, v, emo) => {
        apiPost('/voice/history', { text: t, voice: v, emotion: emo }).then((data) => {
          if (data && Array.isArray(data.items)) setHistory(data.items);
          else setHistory((prev) => [{ text: t, voice: v, emotion: emo, at: Date.now() }, ...prev].slice(0, 30));
        }).catch(() => {
          setHistory((prev) => [{ text: t, voice: v, emotion: emo, at: Date.now() }, ...prev].slice(0, 30));
        });
      };

      useEffect(() => {
        let alive = true;
        apiGet('/voice/history').then((data) => {
          if (!alive || !data) return;
          if (Array.isArray(data)) setHistory(data);
          else if (Array.isArray(data.items)) setHistory(data.items);
        }).catch(() => {});
        return () => { alive = false; };
      }, []);

      useEffect(() => { textRef.current = text; }, [text]);
      useEffect(() => () => { if (sleepTimerRef.current) clearTimeout(sleepTimerRef.current); }, []);

      // 统一合成入口:收藏/历史/情感/队列都走这里,成功后自动写历史
      const synthesizeAndPlay = async (t, emo, v) => {
        if (busyRef.current) return;
        setText(t);
        const hit = cacheRef.current;
        if (hit && hit.text === t && hit.voice === v && hit.emo === emo) {
          applyAudio(hit.audio);
          recordHistory(t, v, emo);
          return;
        }
        busyRef.current = true;
        setBusy(true);
        try {
          const data = await apiPost('/tts/speak', { text: t, emotion: emo, voice: v });
          if (!data.ok || !data.audio) throw new Error(data.error || 'tts-failed');
          cacheRef.current = { audio: data.audio, text: t, voice: v, emo };
          applyAudio(data.audio);
          recordHistory(t, v, emo);
        } catch (err) {
          setText(`播放失败:${err && err.message ? err.message : err}`);
        } finally {
          busyRef.current = false;
          setBusy(false);
        }
      };

      // 播放队列 = 收藏列表 + 当前一句
      const buildQueue = () => {
        const items = favorites.map((f) => ({ text: f.text, voice: f.voice, emotion: 'tender' }));
        const cur = { text, voice, emotion: view && view.voice ? view.voice.emotion : 'tender' };
        if (cur.text && !items.some((it) => it.text === cur.text && it.voice === cur.voice)) items.push(cur);
        return items;
      };

      const playQueueItem = (idx) => {
        const q = queueRef.current.length ? queueRef.current : buildQueue();
        queueRef.current = q;
        if (!q.length) return;
        const i = ((idx % q.length) + q.length) % q.length;
        setQueueIndex(i);
        const item = q[i];
        synthesizeAndPlay(item.text, item.emotion || 'tender', item.voice || voice);
      };

      const playNext = () => playQueueItem(queueIndex < 0 ? 0 : queueIndex + 1);
      const playPrev = () => playQueueItem(queueIndex <= 0 ? queueRef.current.length - 1 : queueIndex - 1);

      const applyAudio = (base64, onDone) => {
        const audio = audioRef.current;
        if (!audio || !base64) { if (onDone) onDone(); return; }
        audio.src = `data:audio/mpeg;base64,${base64}`;
        audio.playbackRate = speed;
        audio.volume = volume;
        // 结束回调只走 React <audio onEnded>,这里仅保存 ack 与自动连播所需的标记。
        // 不再设置 audio.onended,避免 DOM 与 React 两套监听互相覆盖丢掉 ack。
        ackRef.current = { onDone: onDone || null, autoNext: !onDone && playerAutoPlay };
        audio.play().then(() => setPlay(true)).catch(() => {
          setPlay(false);
          const cb = ackRef.current;
          ackRef.current = null;
          if (cb && cb.onDone) cb.onDone();
        });
      };

      // 轮询自动播报队列:失败项直接 ack 移除,避免每 1.5 秒无限重试卡在"合成中"
      useEffect(() => {
        let alive = true;
        const poll = async () => {
          // 手动播放进行中(playing state 或其同步镜像)时绝不抢占 audio.src。
          if (!alive || busyRef.current || playing || playingRef.current) return;
          // 在 await 之前同步上锁,防止两次 poll 交错都通过 busyRef 检查。
          busyRef.current = true;
          try {
            const data = await apiGet('/tts/pending');
            const item = data && data.item;
            if (!item || !item.id || playedIdsRef.current.has(item.id) || failedIdsRef.current.has(item.id)) return;
            setBusy(true);
            setText(item.text || '');
            try {
              const result = await apiPost('/tts/speak', {
                text: item.text, emotion: item.emotion, style: item.style, params: item.params,
                voice: item.engineVoice || voice,
              });
              if (result.ok && result.audio) {
                playedIdsRef.current.add(item.id);
                applyAudio(result.audio, async () => {
                  try { await apiPost('/tts/ack', { id: item.id }); } catch (_) {}
                });
              } else {
                failedIdsRef.current.add(item.id);
                try { await apiPost('/tts/ack', { id: item.id }); } catch (_) {}
                setText('合成失败,已跳过');
              }
            } catch (_) {
              failedIdsRef.current.add(item.id);
              try { await apiPost('/tts/ack', { id: item.id }); } catch (_) {}
            } finally {
              setBusy(false);
            }
          } catch (_) { /* 轮询失败不影响手动播放 */ }
          finally {
            // 无论提前 return 还是异常都释放同步锁,避免 poll 永久卡死。
            busyRef.current = false;
          }
        };
        const timer = setInterval(poll, 1500);
        return () => { alive = false; clearInterval(timer); };
      }, [voice]);

      const speak = (emotion) => {
        const sample = SAMPLE_TEXTS[emotion] || SAMPLE_TEXTS.tender;
        synthesizeAndPlay(sample, emotion, voice);
      };

      const toggle = () => {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.paused) {
          if (!audio.src) speak(view && view.voice ? view.voice.emotion : 'tender');
          else audio.play().then(() => setPlay(true)).catch(() => setPlay(false));
        } else {
          audio.pause();
          setPlay(false);
        }
      };

      // 全局快捷键:空格播放/暂停,←→快退快进 5 秒(输入框内不拦截)
      useEffect(() => {
        const onKey = (e) => {
          const tag = e.target && e.target.tagName ? String(e.target.tagName).toLowerCase() : '';
          if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
          const audio = audioRef.current;
          if (!audio) return;
          if (e.code === 'Space' || e.key === ' ') {
            e.preventDefault();
            toggle();
          } else if (e.code === 'ArrowLeft' || e.key === 'ArrowLeft') {
            e.preventDefault();
            audio.currentTime = Math.max(0, (audio.currentTime || 0) - 5);
            setCurrentTime(audio.currentTime);
          } else if (e.code === 'ArrowRight' || e.key === 'ArrowRight') {
            e.preventDefault();
            const max = audio.duration || 0;
            audio.currentTime = max ? Math.min(max, (audio.currentTime || 0) + 5) : (audio.currentTime || 0) + 5;
            setCurrentTime(audio.currentTime);
          }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      }, []);

      const onSeek = (e) => {
        const audio = audioRef.current;
        if (!audio || !audio.duration) return;
        const v = Number(e.target.value);
        audio.currentTime = v;
        setCurrentTime(v);
      };

      const changeSpeed = (e) => {
        const v = Number(e.target.value);
        setSpeed(v);
        const audio = audioRef.current;
        if (audio) audio.playbackRate = v;
      };

      const changeVolume = (e) => {
        const v = Number(e.target.value);
        setVolume(v);
        const audio = audioRef.current;
        if (audio) audio.volume = v;
      };

      const changeSleep = (e) => {
        const m = Number(e.target.value);
        setSleepMin(m);
        if (sleepTimerRef.current) { clearTimeout(sleepTimerRef.current); sleepTimerRef.current = null; }
        if (m > 0) {
          sleepTimerRef.current = setTimeout(() => {
            const audio = audioRef.current;
            if (audio) audio.pause();
            setPlay(false);
            setSleepMin(0);
            sleepTimerRef.current = null;
          }, m * 60 * 1000);
        }
      };

      const isFav = favorites.some((f) => f.text === text && f.voice === voice);
      const toggleFav = () => {
        if (!text) return;
        setFavorites((prev) => {
          let next;
          if (prev.some((f) => f.text === text && f.voice === voice)) {
            next = prev.filter((f) => !(f.text === text && f.voice === voice));
          } else {
            next = [{ text, voice, at: Date.now() }, ...prev].slice(0, 60);
          }
          saveFavorites(next);
          return next;
        });
      };

      const playFav = (fav) => synthesizeAndPlay(fav.text, 'tender', fav.voice);
      const playHistory = (it) => synthesizeAndPlay(it.text, it.emotion || 'tender', it.voice || voice);

      const delFav = (fav) => {
        setFavorites((prev) => {
          const next = prev.filter((f) => f.at !== fav.at);
          saveFavorites(next);
          return next;
        });
      };

      const exportAudio = () => {
        const audio = audioRef.current;
        if (!audio || !audio.src || audio.src.indexOf('data:audio') !== 0) return;
        const a = document.createElement('a');
        a.href = audio.src;
        const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
        a.download = `yula-voice-${stamp}.mp3`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      };

      const wave = hashWave(text || '点播放,让优菈念一句');
      const progress = duration > 0 ? currentTime / duration : 0;

      return h('div', { className: 'wu-player' },
        h('audio', {
          ref: audioRef,
          onPlay: () => setPlay(true),
          onPause: () => setPlay(false),
          onTimeUpdate: (e) => setCurrentTime(e.target.currentTime || 0),
          onLoadedMetadata: (e) => setDuration(e.target.duration || 0),
          onEnded: () => {
            setPlay(false);
            const cb = ackRef.current;
            ackRef.current = null;
            if (cb && cb.onDone) cb.onDone();
            else if (cb && cb.autoNext) playNext();
          },
        }),
        h('div', { className: 'wu-player-main' },
          h('button', {
            type: 'button', className: 'wu-player-icon',
            onClick: () => playPrev(), disabled: busy, title: '上一首',
          }, '⏮'),
          h('button', {
            type: 'button',
            className: `wu-quick-btn wu-quick-speak ${playing ? 'is-playing' : ''}`,
            onClick: toggle,
            disabled: busy,
          }, busy ? '合成中…' : (playing ? '⏸ 暂停' : '▶ 播放')),
          h('button', {
            type: 'button', className: 'wu-player-icon',
            onClick: () => playNext(), disabled: busy, title: '下一首',
          }, '⏭'),
          h('select', {
            className: 'wu-player-voice',
            value: voice,
            onChange: (e) => setVoice(e.target.value),
            disabled: busy,
            title: '切换音色',
          }, ENGINE_VOICES.map((v) => h('option', { key: v.id + v.label, value: v.id }, `${v.label}·${v.desc}`))),
          h('button', {
            type: 'button', className: `wu-player-icon ${isFav ? 'is-fav' : ''}`,
            onClick: toggleFav, disabled: busy, title: isFav ? '取消收藏' : '收藏这句',
          }, isFav ? '♥' : '♡'),
          h('button', {
            type: 'button', className: 'wu-player-icon',
            onClick: exportAudio, title: '导出当前音频为 mp3',
          }, '⇩')),
        h('div', { className: 'wu-player-progress' },
          h('span', { className: 'wu-player-time' }, fmtAudioTime(currentTime)),
          h('input', {
            type: 'range', className: 'wu-player-seek', min: '0',
            max: String(duration || 0), step: '0.1', value: String(currentTime || 0),
            onChange: onSeek, disabled: !duration, title: '拖动跳转',
          }),
          h('span', { className: 'wu-player-time' }, fmtAudioTime(duration))),
        h('div', { className: 'wu-player-wave', title: '波形预览' },
          wave.map((hh, i) => h('span', {
            key: i,
            className: 'wu-player-wave-bar' + (i / wave.length <= progress ? ' is-lit' : ''),
            style: { height: hh + '%' },
          }))),
        h('div', { className: 'wu-player-bar' },
          h('span', { className: 'wu-player-text' }, text || '点播放,让优菈念一句'),
          h('label', { className: 'wu-player-vol', title: '音量' }, '♪',
            h('input', {
              type: 'range', min: '0', max: '1', step: '0.05', value: String(volume),
              onChange: changeVolume,
            })),
          h('select', {
            className: 'wu-player-sleep', value: String(sleepMin), onChange: changeSleep, title: '睡眠定时',
          }, [[0, '定时'], [5, '5分'], [10, '10分'], [30, '30分'], [60, '60分']].map(([m, label]) =>
            h('option', { key: m, value: String(m) }, label))),
          h('label', { className: 'wu-player-autoplay', title: '播放结束自动下一首' },
            h('input', {
              type: 'checkbox', checked: playerAutoPlay,
              onChange: (e) => setPlayerAutoPlay(e.target.checked),
            }), '连播'),
          h('select', {
            className: 'wu-player-speed', value: String(speed), onChange: changeSpeed, title: '播放倍速',
          }, [0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => h('option', { key: s, value: String(s) }, `${s}x`)))),
        h('div', { className: 'wu-player-emotions' },
          Object.keys(EMOTION_LABELS).map((emo) => h('button', {
            key: emo,
            type: 'button',
            className: `wu-emo-btn ${view && view.voice && view.voice.emotion === emo ? 'is-active' : ''}`,
            onClick: () => speak(emo),
            disabled: busy,
          }, EMOTION_LABELS[emo]))),
        h('div', { className: 'wu-player-queue' },
          h('span', null, `队列 ${queueIndex >= 0 ? queueIndex + 1 : 0}/${queueRef.current.length || favorites.length}`),
          h('span', null, '收藏 + 当前,点 ⏭ 连续播放')),
        h('div', { className: 'wu-player-favbar' },
          h('button', {
            type: 'button', className: 'wu-player-favtoggle',
            onClick: () => setShowFav((v) => !v),
          }, `★ 收藏 (${favorites.length})`),
          showFav ? h('div', { className: 'wu-player-favlist' },
            favorites.length === 0
              ? h('p', { className: 'wu-hint' }, '还没收藏,点 ♡ 收藏当前语音')
              : favorites.map((f, idx) => h('div', { className: 'wu-fav-item', key: f.at + '-' + idx },
                h('button', { type: 'button', onClick: () => playFav(f), title: f.text },
                  h('span', null, f.text.slice(0, 20)), h('em', null, String(f.voice || '').replace('zh-', ''))),
                h('button', { type: 'button', className: 'wu-fav-del', onClick: () => delFav(f), title: '删除' }, '×')))) : null),
        h('div', { className: 'wu-player-historybar' },
          h('button', {
            type: 'button', className: 'wu-player-favtoggle',
            onClick: () => setShowHistory((v) => !v),
          }, `◷ 历史 (${history.length})`),
          showHistory ? h('div', { className: 'wu-player-history' },
            history.length === 0
              ? h('p', { className: 'wu-hint' }, '还没有历史,播放后自动记录')
              : history.map((it, idx) => h('div', { className: 'wu-hist-item', key: String(it.at || '') + '-' + idx },
                h('button', {
                  type: 'button', onClick: () => playHistory(it), title: it.text,
                }, h('span', null, String(it.text).slice(0, 20))),
                h('span', { className: 'wu-hist-emo' }, EMOTION_LABELS[it.emotion] || '')))) : null))
    }
    const TABS = [
      { key: 'overview', label: '状态总览', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
      { key: 'real', label: '现实闸门', icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4' },
      { key: 'valve', label: '压阀释放', icon: 'M12 2v6m0 0 3-3m-3 3L9 5M5 13a7 7 0 1 0 14 0 7 7 0 0 0-14 0zM12 16v3' },
      { key: 'fuck', label: '做爱', icon: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8z' },
      { key: 'care', label: '养护', icon: 'M12 21s-6.5-4.3-9-8.5C.9 8.4 3 4.5 6.6 4.5c2 0 3.4 1 5.4 3 2-2 3.4-3 5.4-3 3.6 0 5.7 3.9 3.6 8C18.5 16.7 12 21 12 21zM9 12h6M12 9v6' },
      { key: 'chat', label: '陪伴', icon: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z' },
      { key: 'records', label: '记录', icon: 'M3 3v18h18M7 15l4-4 3 3 5-6' },
      { key: 'memory', label: '记忆心情', icon: 'M12 21s-7.5-4.7-9.5-9.2C.9 8 3 4.5 6.6 4.5c2 0 3.4 1 5.4 3 2-2 3.4-3 5.4-3 3.6 0 5.7 3.5 4.1 7.3C19.5 16.3 12 21 12 21z' },
      { key: 'knowledge', label: '性知识', icon: 'M4 19.5V6a2 2 0 0 1 2-2h11v16H6a2 2 0 0 0-2 2zM8 8h7M8 12h7' },
      /* v2.44 增强武器 —— 主人要的独立菜单 */
      { key: 'weapon', label: '增强武器', icon: 'M18 3v4M18 3l2.5 2.5M18 3l-2.5 2.5M6 21v-4M6 21l-2.5-2.5M6 21l2.5-2.5M3 12l18-9-9 18-2.2-6.8z' },
      /* v2.48 她 —— 立绘 + 状态 */
      { key: 'her', label: '她', icon: 'M12 21s-7.5-4.7-9.5-9.2C.9 8 3 4.5 6.6 4.5c2 0 3.4 1 5.4 3 2-2 3.4-3 5.4-3 3.6 0 5.7 3.5 4.1 7.3C19.5 16.3 12 21 12 21zM12 8.4v6.2M9.4 11.5h5.2' },
      { key: 'game', label: '游戏', icon: 'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM8 8h3v3M9.5 8v3M15 9h.01M16 12h.01' },
      /* v2.37 情景剧独立成 tab —— 主人要求：交互深度最高，单独放 */
      { key: 'scenario', label: '情景剧', icon: 'M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6l2.1 2.1m0-12.8l-2.1 2.1M7.7 16.3l-2.1 2.1M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z' },
      /* v2.27 道具 / 服饰 */
      { key: 'props', label: '道具', icon: 'M20.6 6.6l-3.2-3.2a2 2 0 0 0-2.8 0l-1.5 1.5 6 6 1.5-1.5a2 2 0 0 0 0-2.8zM4 20l7.9-7.9M6.4 6.6a2 2 0 0 0 0 2.8l8.2 8.2a2 2 0 0 0 2.8 0' },
      /* v2.10 关系阶段 */
      { key: 'relation', label: '关系', icon: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.6 1-1a5.5 5.5 0 0 0 0-7.8zM8 12h8' },
      /* v2.10 每日任务 */
      { key: 'quests', label: '任务', icon: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11' },
      /* v2.8.1 外观独立菜单 —— 主人要求不要挤在设置里 */
      { key: 'appearance', label: '外观', icon: 'M12 2.7l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9.5l6.5-.9z' },
      { key: 'settings', label: '设置', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z' },
      { key: 'player', label: '语音播放器', icon: 'M11 5 6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14' },
      { key: 'stats', label: '状态仪表盘', icon: 'M3 3v18h18M7 15l4-5 3 3 5-7' },
      /* v2.17 快捷操作已合并进设置，不再单独成 tab */
    ];

    // 样式导航菜单的图标(描边 svg)
    function NavIcon({ d, size = 17 }) {
      return h('svg', {
        className: 'wu-nav-icon',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      }, h('path', { d }));
    }

    // 侧边栏可停靠面板:key 用于排序与高度持久化(图标与主导航统一)
    const NAV_PANELS = [
      { key: 'player', title: '语音播放器', h: 168, min: 96, max: 460, icon: 'M11 5 6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14' },
      { key: 'stats', title: '状态仪表盘', h: 300, min: 120, max: 620, icon: 'M3 3v18h18M7 15l4-5 3 3 5-7' },
      { key: 'quick', title: '快捷操作', h: 56, min: 44, max: 200, icon: 'M13 2 3 14h9l-1 8 10-12h-9l1-8z' },
    ];

    function Toast({ item, onDone }) {
      useEffect(() => {
        const timer = setTimeout(onDone, 4200);
        return () => clearTimeout(timer);
      }, [item.id]);
      return h('div', { className: 'wu-toast', role: 'status' },
        h('span', { className: 'wu-toast-icon' }, item.icon),
        h('div', { className: 'wu-toast-body' },
          h('strong', null, item.title),
          h('span', null, item.text)));
    }

    /* v2.3 跨页进行中提示 —— 一个极简的全局广播。
     * 做爱/洗澡/喂养进行中时把进度写到这里，Page 渲染悬浮条。
     * 你在别的页面也能看到「💞 做爱进行中 62%」，点一下跳回。
     * 用 localStorage + 事件广播，避免引入 Context 增加耦合。 */
    const LIVE_TASK_KEY = 'wu_live_task_v1';

    function publishLiveTask(task) {
      try {
        if (task) localStorage.setItem(LIVE_TASK_KEY, JSON.stringify(task));
        else localStorage.removeItem(LIVE_TASK_KEY);
        window.dispatchEvent(new CustomEvent('wu-live-task-changed', { detail: task || null }));
      } catch (_) { /* ignore */ }
    }

    function useLiveTask() {
      const [task, setTask] = useState(() => {
        try {
          const raw = localStorage.getItem(LIVE_TASK_KEY);
          return raw ? JSON.parse(raw) : null;
        } catch (_) { return null; }
      });
      useEffect(() => {
        const onChange = (e) => setTask(e && e.detail ? e.detail : null);
        window.addEventListener('wu-live-task-changed', onChange);
        return () => window.removeEventListener('wu-live-task-changed', onChange);
      }, []);
      return task;
    }

    /* 悬浮条本体 */
    function LiveTaskBar({ task, onJump }) {
      if (!task) return null;
      const pct = Math.max(0, Math.min(100, Math.round((Number(task.progress) || 0) * 100)));
      const ICONS = { fuck: '💞', bath: '🛁', feed: '🥛' };
      const LABELS = { fuck: '做爱进行中', bath: '正在泡澡', feed: '正在喂食' };
      return h('div', {
        className: `wu-live-task wu-live-task-${task.kind || 'fuck'}`,
        onClick: onJump,
        role: 'button',
        title: '点一下回到那个页面',
      },
        h('span', { className: 'wu-live-task-icon' }, ICONS[task.kind] || '⏳'),
        h('div', { className: 'wu-live-task-body' },
          h('div', { className: 'wu-live-task-head' },
            h('b', null, LABELS[task.kind] || '进行中'),
            h('em', null, `${pct}%`)),
          h('div', { className: 'wu-live-task-bar' },
            h('div', { className: 'wu-live-task-fill', style: { width: `${pct}%` } }))),
        h('span', { className: 'wu-live-task-jump' }, '跳回去 →'));
    }

    /* ------------------------------------------------------------ v2.4 情侣游戏 */
    /* v2.11 转盘扇区（与 lib/games.js 保持同步） */
    const WHEEL_SLICES = [
      { id: 'w1', label: '无事发生', tone: 'neutral', weight: 8 },
      { id: 'w2', label: '她全听你的', tone: 'lucky', weight: 4 },
      { id: 'w3', label: '加一次额度', tone: 'lucky', weight: 3 },
      { id: 'w4', label: '禁欲 6 小时', tone: 'bad', weight: 5 },
      { id: 'w5', label: '她主动求一次', tone: 'lucky', weight: 4 },
      { id: 'w6', label: '三次边缘', tone: 'bad', weight: 4 },
      { id: 'w7', label: '不应期减半', tone: 'lucky', weight: 3 },
      { id: 'w8', label: '今晚不许碰', tone: 'bad', weight: 3 },
      { id: 'w9', label: '她说话算数', tone: 'neutral', weight: 6 },
      { id: 'w10', label: '双倍快感', tone: 'lucky', weight: 2 },
      { id: 'w11', label: '做一天仆人', tone: 'bad', weight: 2 },
      { id: 'w12', label: '不设防的一次', tone: 'lucky', weight: 2 },
    ];


    /* v2.16 花色符号 → CSS class（不依赖字体） */
    function suitCodeOf(suit) {
      if (suit === '♠') return 'spade';
      if (suit === '♥') return 'heart';
      if (suit === '♣') return 'club';
      if (suit === '♦') return 'diamond';
      return '';
    }


    /* v2.18 花色图标（SVG 画，彻底不依赖字体与 clip-path） */
    const SUIT_PATHS = {
      spade: 'M12 2C12 2 4 9 4 14a4.5 4.5 0 0 0 8 2.8V21h-2v1h5v-1h-2v-4.2A4.5 4.5 0 0 0 20 14C20 9 12 2 12 2z',
      heart: 'M12 21s-8-5.5-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.5-8 11-8 11z',
      club: 'M12 2a4 4 0 0 0-3.5 6 4 4 0 1 0 2.5 7.3V21H9v1h6v-1h-2v-5.7A4 4 0 1 0 15.5 8 4 4 0 0 0 12 2z',
      diamond: 'M12 2l7 10-7 10-7-10z',
    };

    function SuitIcon({ suit, size = 14, className = '' }) {
      const code = suitCodeOf(suit);
      const d = SUIT_PATHS[code];
      if (!d) return null;
      return h('svg', {
        className: 'wu-suit-svg ' + className,
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        'aria-hidden': true,
        style: { display: 'block' },
      }, h('path', { d, fill: 'currentColor' }));
    }

    /** 骰子点数 → 点阵图形 */
    function dieFace(v) {
      const DOTS = {
        1: [4],
        2: [0, 8],
        3: [0, 4, 8],
        4: [0, 2, 6, 8],
        5: [0, 2, 4, 6, 8],
        6: [0, 2, 3, 5, 6, 8],
      };
      const on = DOTS[v] || [];
      return h('span', { className: 'wu-die-grid' },
        Array.from({ length: 9 }, (_, i) =>
          h('i', { key: i, className: on.indexOf(i) >= 0 ? 'on' : '' })));
    }


    /* ------------------------------------------------------------ v2.21 游戏 UI 统一件
     * 只做展示层，不碰任何游戏规则。5 个零件：
     *   GameIntro   空态引导（主引导 / 补充 / 开始按钮）
     *   GameAgain   「再玩一次」统一幽灵按钮
     *   SettleCard  结算卡统一结构（含 kbRef 知识引用）
     *   GameKeys    数字键快捷提示条
     *   useGameKeys 键盘监听（卸载时移除）
     */

    /* 空态引导块 */
    function GameIntro({ main, sub, label, busy, busyLabel, onClick, msg }) {
      return h('div', { className: 'wu-game-intro' },
        main ? h('p', { className: 'wu-game-intro-main' }, main) : null,
        sub ? h('p', { className: 'wu-game-intro-sub' }, sub) : null,
        h('button', {
          type: 'button',
          className: 'wu-game-start',
          disabled: Boolean(busy),
          onClick,
        }, busy ? (busyLabel || '…') : label),
        msg ? h('p', { className: 'wu-quest-msg' }, msg) : null);
    }

    /* 「再玩一次」—— 比主按钮低调的幽灵按钮 */
    function GameAgain({ busy, onClick, label }) {
      return h('button', {
        type: 'button',
        className: 'wu-game-again',
        disabled: Boolean(busy),
        onClick,
      }, busy ? '…' : (label || '↻ 再玩一次'));
    }

    /* 结算卡：head / body / attitude / kbRef 四段统一 */
    function SettleCard({ win, title, sub, main, desc, attitude, kbRef, footer }) {
      const hasBody = Boolean(main || desc || attitude || kbRef);
      return h('div', { className: `wu-settle ${win ? 'is-win' : 'is-lose'}` },
        h('div', { className: 'wu-settle-head' },
          h('b', null, title),
          sub ? h('em', null, sub) : null),
        hasBody
          ? h('div', { className: 'wu-settle-body' },
              main ? h('strong', null, main) : null,
              desc ? h('p', null, desc) : null,
              /* v2.24 她的即时态度——赢输不再只吐代币，她会有反应 */
              attitude
                ? h('p', { className: 'wu-settle-attitude' }, attitude)
                : null,
              kbRef
                ? h('div', { className: 'wu-settle-kb' },
                    h('b', null, '📖 相关：'),
                    h('span', { title: kbRef.summary || '' }, kbRef.title || ''))
                : null)
          : null,
        footer || null);
    }

    /* 键盘快捷提示条 */
    function GameKeys({ items }) {
      if (!items || !items.length) return null;
      return h('div', { className: 'wu-game-hintkeys' },
        items.map((it, i) => h('span', { key: i },
          h('kbd', { className: 'wu-game-kbd' }, it[0]),
          ' ' + it[1])));
    }

    /* 数字键监听：enabled 为 false 时不挂；卸载必定移除 */
    function useGameKeys(map, enabled) {
      const mapRef = useRef(map);
      mapRef.current = map;
      const on = enabled !== false;
      useEffect(() => {
        if (!on) return undefined;
        const onKeyDown = (e) => {
          if (!e || e.metaKey || e.ctrlKey || e.altKey) return;
          const t = e.target;
          const tag = t && t.tagName ? String(t.tagName).toUpperCase() : '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
          if (t && t.isContentEditable) return;
          const fn = mapRef.current ? mapRef.current[e.key] : null;
          if (typeof fn === 'function') {
            e.preventDefault();
            fn();
          }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
      }, [on]);
      return null;
    }

    /* ------------------------------------------------------------ v2.12 五子棋 */
    function GomokuGame({ view }) {
      const [sess, setSess] = useState(null);
      const [busy, setBusy] = useState(false);
      const [msg, setMsg] = useState('');
      const [result, setResult] = useState(null);

      const start = async () => {
        if (busy) return;
        setBusy(true); setMsg(''); setResult(null);
        try {
          const d = await apiPost('/game/gomoku/start', {});
          if (d && d.session) setSess(d.session);
        } catch (e) { setMsg('开局失败'); }
        setBusy(false);
      };

      const place = async (x, y) => {
        if (busy || !sess || sess.finished) return;
        if (sess.board[y] && sess.board[y][x]) return;
        setBusy(true); setMsg('');
        try {
          const d = await apiPost('/game/gomoku/place', { id: sess.id, x, y });
          if (d && d.board) {
            setSess({ ...sess, board: d.board, finished: d.finished, winner: d.winner });
            if (d.finished) {
              setResult({ win: d.winner === 1, winner: d.winner, item: d.item, streak: d.streak, kb: (d.streak && d.streak.kbRef) || null });
            }
          } else if (d && d.ok === false) {
            setMsg(d.error === 'occupied' ? '这里有子了' : '不能下这里');
          }
        } catch (e) { setMsg('落子失败'); }
        setBusy(false);
      };

      if (!sess) {
        return h('div', { className: `wu-game-panel ${busy ? 'wu-game-busy' : ''}` },
          h(GameIntro, {
            main: '15×15，你执黑先手。',
            sub: '先连成五子者胜。她的 AI 不算弱。',
            label: '⚫ 开始对局',
            busy,
            busyLabel: '准备中…',
            onClick: start,
            msg,
          }));
      }

      const board = sess.board || [];

      return h('div', { className: 'wu-game-panel' },
        h('div', { className: 'wu-gomoku-head' },
          h('span', null, '你 ⚫ · 她 ⚪'),
          sess.finished ? h('em', null, '已结束') : h('em', null, '轮到你')),

        h('div', { className: 'wu-gomoku-board' },
          board.map((row, y) => h('div', { key: y, className: 'wu-gomoku-row' },
            row.map((v, x) => h('button', {
              key: x, type: 'button',
              className: `wu-gomoku-cell ${v === 1 ? 'is-black' : v === 2 ? 'is-white' : ''}`,
              disabled: busy || sess.finished || v !== 0,
              onClick: () => place(x, y),
            })))),

        msg ? h('p', { className: 'wu-quest-msg' }, msg) : null,

        result
          ? h(SettleCard, {
              win: Boolean(result.win),
              title: result.winner === 1 ? '🏆 你赢了' : result.winner === 2 ? '💔 她赢了' : '平局',
              sub: (result.streak && result.streak.bonusDesc) || null,
              main: result.item ? result.item.label : null,
              desc: result.item ? (result.item.desc || '') : null,
              attitude: result.streak && result.streak.attitude ? result.streak.attitude : null,
              kbRef: result.kb || (result.streak && result.streak.kbRef) || result.kbRef || null,
            })
          : null,

        sess.finished ? h(GameAgain, { busy, onClick: start }) : null));
    }

    /* ------------------------------------------------------------ v2.12 记忆翻牌 */
    function MemoryGame({ view }) {
      const [sess, setSess] = useState(null);
      const [busy, setBusy] = useState(false);
      const [msg, setMsg] = useState('');
      const [result, setResult] = useState(null);

      const start = async () => {
        if (busy) return;
        setBusy(true); setMsg(''); setResult(null);
        try {
          const d = await apiPost('/game/memory/start', {});
          if (d && d.session) setSess(d.session);
        } catch (e) { setMsg('开局失败'); }
        setBusy(false);
      };

      const flip = async (index) => {
        if (busy || !sess || sess.finished) return;
        const card = sess.cards[index];
        if (!card || card.matched || card.revealed) return;
        setBusy(true);
        try {
          const d = await apiPost('/game/memory/flip', { id: sess.id, index });
          if (d && d.cards) {
            setSess({ ...sess, cards: d.cards, moves: d.moves, matchedPairs: d.matchedPairs, finished: d.finished });
            if (d.needReset) {
              /* 1 秒后自动翻回 */
              setTimeout(async () => {
                try {
                  const r = await apiPost('/game/memory/reset', { id: sess.id });
                  if (r && r.cards) setSess((cur) => ({ ...cur, cards: r.cards }));
                } catch (e) { /* ignore */ }
              }, 900);
            }
            if (d.finished) {
              setResult({ win: d.win !== false, moves: d.moves, item: d.item, streak: d.streak, kb: (d.streak && d.streak.kbRef) || null });
            }
          }
        } catch (e) { setMsg('翻牌失败'); }
        setBusy(false);
      };

      if (!sess) {
        return h('div', { className: `wu-game-panel ${busy ? 'wu-game-busy' : ''}` },
          h(GameIntro, {
            main: '16 张牌，8 对。',
            sub: '翻两张，配对保留。10 步内完成算你赢。',
            label: '🃏 开始',
            busy,
            busyLabel: '洗牌中…',
            onClick: start,
            msg,
          }));
      }

      return h('div', { className: 'wu-game-panel' },
        h('div', { className: 'wu-memory-head' },
          h('span', null, `步数 ${sess.moves || 0}`),
          h('em', null, `配对 ${sess.matchedPairs || 0} / ${sess.totalPairs || 8}`)),

        h('div', { className: 'wu-memory-grid' },
          (sess.cards || []).map((c, i) => h('button', {
            key: i, type: 'button',
            className: `wu-memory-card ${c.revealed || c.matched ? 'is-open' : ''} ${c.matched ? 'is-matched' : ''}`,
            disabled: busy || sess.finished || c.matched || c.revealed,
            onClick: () => flip(i),
          }, c.revealed || c.matched ? (c.value != null ? String(c.value) : '?') : '?'))),

        result
          ? h(SettleCard, {
              win: Boolean(result.win),
              title: result.win ? '🏆 你赢了' : '💔 步数太多',
              sub: `${result.moves} 步`,
              main: result.item ? result.item.label : null,
              desc: result.item ? (result.item.desc || '') : null,
              attitude: result.streak && result.streak.attitude ? result.streak.attitude : null,
              kbRef: result.kb || (result.streak && result.streak.kbRef) || result.kbRef || null,
            })
          : null,

        sess.finished ? h(GameAgain, { busy, onClick: start }) : null);
    }

    /* ------------------------------------------------------------ v2.12 数字猜谜 */
    function GuessGame({ view }) {
      const [sess, setSess] = useState(null);
      const [val, setVal] = useState('');
      const [busy, setBusy] = useState(false);
      const [log, setLog] = useState([]);
      const [result, setResult] = useState(null);

      const start = async () => {
        if (busy) return;
        setBusy(true); setLog([]); setResult(null); setVal('');
        try {
          const d = await apiPost('/game/guess/start', {});
          if (d && d.session) setSess(d.session);
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      const tryGuess = async () => {
        const n = Number(val);
        if (busy || !sess || !Number.isFinite(n) || n < 1 || n > 100) return;
        setBusy(true);
        try {
          const d = await apiPost('/game/guess/try', { id: sess.id, n });
          if (d && d.ok) {
            setLog((cur) => [...cur, { n, result: d.result }]);
            setSess((cur) => ({ ...cur, low: d.low, high: d.high, tries: d.tries, finished: d.finished }));
            setVal('');
            if (d.finished) {
              setResult({ win: d.win, target: d.target, tries: d.tries, item: d.item, streak: d.streak, kb: (d.streak && d.streak.kbRef) || null });
            }
          }
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      if (!sess) {
        return h('div', { className: `wu-game-panel ${busy ? 'wu-game-busy' : ''}` },
          h(GameIntro, {
            main: '她心里有个 1~100 的数。',
            sub: '你猜，她只说大了或小了。7 次以内猜中算你赢。',
            label: '🔢 开始',
            busy,
            busyLabel: '她想数字中…',
            onClick: start,
          }));
      }

      return h('div', { className: 'wu-game-panel' },
        h('div', { className: 'wu-guess-head' },
          h('span', null, `范围 ${sess.low || 1} ~ ${sess.high || 100}`),
          h('em', null, `第 ${(sess.tries || 0) + 1} / ${sess.maxTries || 7} 次`)),

        !sess.finished
          ? h('div', { className: 'wu-guess-input' },
              h('input', {
                type: 'number', min: '1', max: '100',
                value: val,
                placeholder: '输入 1~100',
                onChange: (e) => setVal(e.target.value),
                onKeyDown: (e) => { if (e.key === 'Enter') tryGuess(); },
              }),
              h('button', { className: 'wu-game-go', disabled: busy, onClick: tryGuess },
                busy ? '…' : '猜'))
          : null,

        !sess.finished
          ? h(GameKeys, { items: [['Enter', '提交']] })
          : null,

        log.length
          ? h('div', { className: 'wu-guess-log' },
              log.map((l, i) => h('p', {
                key: i,
                className: `wu-guess-line is-${l.result}`,
              }, `${l.n} → ${l.result === 'big' ? '大了' : l.result === 'small' ? '小了' : '猜中！'}`)))
          : null,

        result
          ? h(SettleCard, {
              win: Boolean(result.win),
              title: result.win ? '🏆 猜中了' : '💔 次数用完',
              sub: `答案 ${result.target}`,
              main: result.item ? result.item.label : null,
              desc: result.item ? (result.item.desc || '') : null,
              attitude: result.streak && result.streak.attitude ? result.streak.attitude : null,
              kbRef: result.kb || (result.streak && result.streak.kbRef) || result.kbRef || null,
            })
          : null,

        sess.finished ? h(GameAgain, { busy, onClick: start }) : null);
    }


    /* ------------------------------------------------------------ v2.13 四子棋 */
    function C4Game({ view }) {
      const [sess, setSess] = useState(null);
      const [busy, setBusy] = useState(false);
      const [msg, setMsg] = useState('');
      const [result, setResult] = useState(null);

      const start = async () => {
        if (busy) return;
        setBusy(true); setMsg(''); setResult(null);
        try {
          const d = await apiPost('/game/c4/start', {});
          if (d && d.session) setSess(d.session);
        } catch (e) { setMsg('开局失败'); }
        setBusy(false);
      };

      const drop = async (col) => {
        if (busy || !sess || sess.finished) return;
        setBusy(true); setMsg('');
        try {
          const d = await apiPost('/game/c4/drop', { id: sess.id, col });
          if (d && d.ok === false) {
            setMsg(d.error === 'column-full' ? '这列满了' : '不能下这里');
          } else if (d && d.board) {
            setSess({ ...sess, board: d.board, finished: d.finished, winner: d.winner });
            if (d.finished) {
              setResult({ win: d.winner === 1, winner: d.winner, item: d.item, streak: d.streak, kb: (d.streak && d.streak.kbRef) || null });
            }
          }
        } catch (e) { setMsg('落子失败'); }
        setBusy(false);
      };

      if (!sess) {
        return h('div', { className: `wu-game-panel ${busy ? 'wu-game-busy' : ''}` },
          h(GameIntro, {
            main: '6 行 7 列，竖着丢子。',
            sub: '横竖斜先连成 4 个者胜。',
            label: '🔴 开始',
            busy,
            busyLabel: '准备中…',
            onClick: start,
            msg,
          }));
      }

      const board = sess.board || [];
      const cols = sess.cols || 7;

      return h('div', { className: 'wu-game-panel' },
        h('div', { className: 'wu-c4-head' },
          h('span', null, '你 🔴 · 她 🟡'),
          sess.finished ? h('em', null, '已结束') : h('em', null, '轮到你')),

        /* 列按钮 */
        h('div', { className: 'wu-c4-cols' },
          Array.from({ length: cols }, (_, c) => h('button', {
            key: c, type: 'button', className: 'wu-c4-colbtn',
            disabled: busy || sess.finished,
            onClick: () => drop(c),
          }, '↓'))),

        /* 棋盘 */
        h('div', { className: 'wu-c4-board' },
          board.map((row, y) => h('div', { key: y, className: 'wu-c4-row' },
            row.map((v, x) => h('div', {
              key: x,
              className: `wu-c4-cell ${v === 1 ? 'is-me' : v === 2 ? 'is-ai' : ''}`,
            })))),

        msg ? h('p', { className: 'wu-quest-msg' }, msg) : null,

        result
          ? h(SettleCard, {
              win: Boolean(result.win),
              title: result.winner === 1 ? '🏆 你赢了' : result.winner === 2 ? '💔 她赢了' : '平局',
              sub: (result.streak && result.streak.bonusDesc) || null,
              main: result.item ? result.item.label : null,
              desc: result.item ? (result.item.desc || '') : null,
              attitude: result.streak && result.streak.attitude ? result.streak.attitude : null,
              kbRef: result.kb || (result.streak && result.streak.kbRef) || result.kbRef || null,
            })
          : null,

        sess.finished ? h(GameAgain, { busy, onClick: start }) : null));
    }

    /* ------------------------------------------------------------ v2.13 24点 */
    function G24Game({ view }) {
      const [sess, setSess] = useState(null);
      const [expr, setExpr] = useState('');
      const [busy, setBusy] = useState(false);
      const [msg, setMsg] = useState('');
      const [result, setResult] = useState(null);

      const start = async () => {
        if (busy) return;
        setBusy(true); setMsg(''); setResult(null); setExpr('');
        try {
          const d = await apiPost('/game/g24/start', {});
          if (d && d.session) setSess(d.session);
        } catch (e) { setMsg('开局失败'); }
        setBusy(false);
      };

      const submit = async () => {
        if (busy || !sess || !expr.trim()) return;
        setBusy(true); setMsg('');
        try {
          const d = await apiPost('/game/g24/submit', { id: sess.id, expr });
          if (d && d.ok) {
            if (d.correct) {
              setMsg('✓ 正确！');
              setSess((c) => ({ ...c, finished: true }));
              setResult({ win: true, item: d.item, streak: d.streak });
            } else {
              setMsg(d.reason ? `不对：${d.reason}` : '不对，再想想');
              setSess((c) => ({ ...c, tries: d.tries, finished: d.finished }));
              if (d.finished) setResult({ win: false, solution: d.solution, item: d.item });
            }
          } else if (d && d.ok === false) {
            setMsg(d.error || '表达式有问题');
          }
        } catch (e) { setMsg('提交失败'); }
        setBusy(false);
      };

      const hint = async () => {
        if (busy || !sess) return;
        try {
          const d = await apiPost('/game/g24/hint', { id: sess.id });
          if (d && d.hint) setMsg(`提示：${d.hint}`);
        } catch (e) { /* ignore */ }
      };

      if (!sess) {
        return h('div', { className: `wu-game-panel ${busy ? 'wu-game-busy' : ''}` },
          h(GameIntro, {
            main: '4 张牌，算出 24。',
            sub: '加减乘除、括号都能用，每张牌只能用一次。',
            label: '🔢 开始',
            busy,
            busyLabel: '出题中…',
            onClick: start,
            msg,
          }));
      }

      return h('div', { className: 'wu-game-panel' },
        h('div', { className: 'wu-g24-cards' },
          (sess.numbers || []).map((n, i) =>
            h('div', { key: i, className: 'wu-g24-card' }, String(n)))),

        h('div', { className: 'wu-g24-meta' },
          h('span', null, `第 ${(sess.tries || 0) + 1} / ${sess.maxTries || 5} 次`)),

        !sess.finished
          ? h('div', { className: 'wu-guess-input' },
              h('input', {
                type: 'text',
                value: expr,
                placeholder: '例如 (6/(1-3/4))',
                onChange: (e) => setExpr(e.target.value),
                onKeyDown: (e) => { if (e.key === 'Enter') submit(); },
              }),
              h('button', { className: 'wu-game-go', disabled: busy, onClick: submit },
                busy ? '…' : '提交'),
              h('button', { className: 'wu-ap-btn-ghost', disabled: busy, onClick: hint }, '提示'))
          : null,

        !sess.finished
          ? h(GameKeys, { items: [['Enter', '提交']] })
          : null,

        msg ? h('p', { className: 'wu-quest-msg' }, msg) : null,

        result
          ? h(SettleCard, {
              win: Boolean(result.win),
              title: result.win ? '🏆 算对了' : '💔 次数用完',
              sub: result.solution ? `解：${result.solution}` : null,
              main: result.item ? result.item.label : null,
              desc: result.item ? (result.item.desc || '') : null,
              attitude: result.streak && result.streak.attitude ? result.streak.attitude : null,
              kbRef: result.kb || (result.streak && result.streak.kbRef) || result.kbRef || null,
            })
          : null,

        sess.finished ? h(GameAgain, { busy, onClick: start }) : null);
    }


    /* ------------------------------------------------------------ v2.18 恶魔轮盘 */
    function DevilGame({ view }) {
      const [sess, setSess] = useState(null);
      const [busy, setBusy] = useState(false);
      const [log, setLog] = useState([]);
      const [result, setResult] = useState(null);
      const [shootFx, setShootFx] = useState('');

      const start = async () => {
        if (busy) return;
        setBusy(true); setLog([]); setResult(null); setShootFx('');
        try {
          const d = await apiPost('/game/devil/start', {});
          if (d && d.session) setSess(d.session);
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      const shoot = async (target) => {
        if (busy || !sess || sess.finished) return;
        setBusy(true);
        try {
          const d = await apiPost('/game/devil/shoot', { id: sess.id, target });
          if (d && d.ok) {
            const p = d.playerShot;
            const lines = [];
            lines.push(p.isLive
              ? `你朝${p.target === 'self' ? '自己' : '她'}开枪 —— **砰！** 实弹`
              : `你朝${p.target === 'self' ? '自己' : '她'}开枪 —— 咔，空包`);
            if (d.dealerShot && d.dealerShot.ok) {
              const ds = d.dealerShot;
              lines.push(ds.isLive
                ? `她朝${ds.target === 'self' ? '自己' : '你'}开枪 —— **砰！** 实弹`
                : `她朝${ds.target === 'self' ? '自己' : '你'}开枪 —— 咔，空包`);
            }
            setLog((cur) => [...cur, ...lines]);
            setShootFx(p.isLive ? 'live' : 'blank');
            setTimeout(() => setShootFx(''), 400);
            setSess(d.session);
            if (d.session.finished) {
              setResult({ win: d.session.winner === 'player', reward: p.reward, streak: p.streak, kb: (p.streak && p.streak.kbRef) || null });
            }
          }
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      /* v2.21 数字键：1 = 对自己开枪，2 = 对她开枪（输入框聚焦时不触发） */
      useGameKeys({
        1: () => { if (!busy && sess && !sess.finished) shoot('self'); },
        2: () => { if (!busy && sess && !sess.finished) shoot('dealer'); },
      }, Boolean(sess) && !sess.finished);

      if (!sess) {
        return h('div', { className: `wu-game-panel ${busy ? 'wu-game-busy' : ''}` },
          h(GameIntro, {
            main: '一把左轮，装了实弹和空包。',
            sub: '轮流开，中了实弹掉一条命。空包打自己可以继续回合——但她也在算。',
            label: '🔫 开始',
            busy,
            busyLabel: '装弹中…',
            onClick: start,
          }));
      }

      const odds = sess.odds || { liveChance: 0, blankChance: 0, remaining: 0 };

      return h('div', { className: 'wu-game-panel' },
        /* 血量 */
        h('div', { className: 'wu-devil-lives' },
          h('div', { className: 'wu-devil-side' },
            h('span', null, '你'),
            h('div', { className: 'wu-devil-hearts' },
              Array.from({ length: 3 }, (_, i) => h('i', {
                key: i, className: i < (sess.playerLives || 0) ? 'is-alive' : 'is-dead',
              }, '♥'))),
          h('div', { className: 'wu-devil-side' },
            h('span', null, '她'),
            h('div', { className: 'wu-devil-hearts' },
              Array.from({ length: 3 }, (_, i) => h('i', {
                key: i, className: i < (sess.dealerLives || 0) ? 'is-alive' : 'is-dead',
              }, '♥')))),

        /* 概率显示 —— 这是博弈的核心信息 */
        h('div', { className: 'wu-devil-odds' },
          h('div', { className: 'wu-devil-odd is-live' },
            h('b', null, `${odds.liveChance}%`),
            h('span', null, '实弹')),
          h('div', { className: 'wu-devil-odd is-blank' },
            h('b', null, `${odds.blankChance}%`),
            h('span', null, '空包')),
          h('div', { className: 'wu-devil-odd' },
            h('b', null, odds.remaining),
            h('span', null, '剩余'))),

        /* 枪 */
        h('div', { className: `wu-devil-gun ${shootFx ? 'is-' + shootFx : ''}` },
          h('span', null, shootFx === 'live' ? '💥' : shootFx === 'blank' ? '·' : '🔫')),

        /* 操作 */
        !sess.finished
          ? h('div', { className: 'wu-devil-actions' },
              h('button', { type: 'button', className: 'wu-devil-btn is-self', disabled: busy, onClick: () => shoot('self') },
                busy ? '…' : '对自己开枪'),
              h('button', { type: 'button', className: 'wu-devil-btn is-dealer', disabled: busy, onClick: () => shoot('dealer') },
                busy ? '…' : '对她开枪'))
          : null,

        !sess.finished
          ? h(GameKeys, { items: [['1', '对自己开枪'], ['2', '对她开枪']] })
          : null,

        /* 日志 */
        log.length
          ? h('div', { className: 'wu-devil-log' },
              log.slice(-8).map((l, i) => h('p', { key: i }, l)))
          : null,

        result
          ? h(SettleCard, {
              win: Boolean(result.win),
              title: result.win ? '🏆 她放下了枪' : '💔 恶魔站她那边',
              sub: (result.streak && result.streak.bonusDesc) || null,
              main: result.reward ? `+${result.reward.tokens} 代币` : null,
              desc: result.reward ? (result.reward.desc || '') : null,
              attitude: result.streak && result.streak.attitude ? result.streak.attitude : null,
              kbRef: result.kb || (result.streak && result.streak.kbRef) || result.kbRef || null,
            })
          : null,

        sess.finished ? h(GameAgain, { busy, onClick: start }) : null)));
    }

    /* ------------------------------------------------------------ v2.18 猜牌 */
    function GuessCardGame({ view }) {
      const [sess, setSess] = useState(null);
      const [busy, setBusy] = useState(false);
      const [hints, setHints] = useState([]);
      const [suit, setSuit] = useState('♠');
      const [rank, setRank] = useState('A');
      const [msg, setMsg] = useState('');
      const [result, setResult] = useState(null);

      const SUITS = ['♠', '♥', '♣', '♦'];
      const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

      const start = async () => {
        if (busy) return;
        setBusy(true); setHints([]); setResult(null); setMsg('');
        try {
          const d = await apiPost('/game/guesscard/start', {});
          if (d && d.session) setSess(d.session);
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      const askHint = async (type) => {
        if (busy || !sess || sess.finished) return;
        setBusy(true);
        try {
          const d = await apiPost('/game/guesscard/hint', { id: sess.id, hint: type });
          if (d && d.ok) {
            setHints((cur) => [...cur, { type, text: d.hint }]);
            setSess((cur) => ({ ...cur, hintsUsed: d.hintsUsed }));
          } else {
            setMsg(d && d.error === 'no-hints-left' ? '线索用完了' : '这条线索用过了');
          }
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      const doGuess = async () => {
        if (busy || !sess || sess.finished) return;
        setBusy(true); setMsg('');
        try {
          const d = await apiPost('/game/guesscard/guess', { id: sess.id, suit, rank });
          if (d && d.ok) {
            if (d.correct) {
              setMsg(`✓ 猜中了！${d.grade} 级`);
              setSess((cur) => ({ ...cur, finished: true }));
              setResult({ win: true, grade: d.grade, target: d.target, reward: d.reward, streak: d.streak, kb: (d.streak && d.streak.kbRef) || null });
            } else if (d.finished) {
              setResult({ win: false, target: d.target, streak: d.streak, kb: (d.streak && d.streak.kbRef) || null });
              setSess((cur) => ({ ...cur, finished: true }));
            } else {
              setMsg(`不对。还剩 ${d.guessesLeft} 次机会`);
            }
          }
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      if (!sess) {
        return h('div', { className: `wu-game-panel ${busy ? 'wu-game-busy' : ''}` },
          h(GameIntro, {
            main: '她想了一张牌。',
            sub: '你可以要线索，但线索越多，奖励越低。',
            label: '🃏 开始',
            busy,
            busyLabel: '她想牌中…',
            onClick: start,
          }));
      }

      return h('div', { className: 'wu-game-panel' },
        /* 线索 */
        h('div', { className: 'wu-gc-hints' },
          h('span', { className: 'wu-gc-hints-label' },
            `线索 ${sess.hintsUsed || 0} / ${sess.maxHints || 3}`),
          ['颜色', '大小', '花色', '奇偶'].map((t) =>
            h('button', {
              key: t, type: 'button', className: 'wu-gc-hint-btn',
              disabled: busy || sess.finished,
              onClick: () => askHint(t),
            }, t))),

        hints.length
          ? h('div', { className: 'wu-gc-hint-list' },
              hints.map((hh, i) => h('p', { key: i }, `· ${hh.text}`)))
          : null,

        /* 选择 */
        !sess.finished
          ? h('div', { className: 'wu-gc-picker' },
              h('span', null, '花色'),
              h('div', { className: 'wu-gc-suits' },
                SUITS.map((s) => h('button', {
                  key: s, type: 'button',
                  className: `wu-gc-suit ${suit === s ? 'is-on' : ''} ${['♥', '♦'].includes(s) ? 'is-red' : ''}`,
                  onClick: () => setSuit(s),
                }, s))),
              h('span', null, '点数'),
              h('div', { className: 'wu-gc-ranks' },
                RANKS.map((rr) => h('button', {
                  key: rr, type: 'button',
                  className: `wu-gc-rank ${rank === rr ? 'is-on' : ''}`,
                  onClick: () => setRank(rr),
                }, rr))),
              h('button', { className: 'wu-game-go', disabled: busy, onClick: doGuess },
                `猜 ${suit}${rank}`))
          : null,

        msg ? h('p', { className: 'wu-quest-msg' }, msg) : null,

        result
          ? h(SettleCard, {
              win: Boolean(result.win),
              title: result.win ? `🏆 猜中（${result.grade} 级）` : '💔 没猜中',
              sub: result.target ? `答案 ${result.target.suit}${result.target.rank}` : null,
              main: result.reward ? `+${result.reward.tokens} 代币` : null,
              desc: result.reward ? (result.reward.desc || '') : null,
              attitude: result.streak && result.streak.attitude ? result.streak.attitude : null,
              kbRef: result.kb || (result.streak && result.streak.kbRef) || result.kbRef || null,
            })
          : null,

        sess.finished ? h(GameAgain, { busy, onClick: start }) : null);
    }

    /* ------------------------------------------------------------ v2.18 博弈论 */
    function DilemmaGame({ view }) {
      const [sess, setSess] = useState(null);
      const [busy, setBusy] = useState(false);
      const [history, setHistory] = useState([]);
      const [result, setResult] = useState(null);

      const start = async () => {
        if (busy) return;
        setBusy(true); setHistory([]); setResult(null);
        try {
          const d = await apiPost('/game/dilemma/start', { rounds: 5 });
          if (d && d.session) setSess(d.session);
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      const choose = async (choice) => {
        if (busy || !sess || sess.finished) return;
        setBusy(true);
        try {
          const d = await apiPost('/game/dilemma/play', { id: sess.id, choice });
          if (d && d.ok) {
            setHistory((cur) => [...cur, d]);
            setSess((cur) => ({
              ...cur,
              currentRound: d.round,
              playerScore: d.playerScore,
              dealerScore: d.dealerScore,
              finished: d.finished,
            }));
            if (d.finished) {
              setResult({
                verdict: d.verdict, reward: d.reward,
                playerScore: d.playerScore, dealerScore: d.dealerScore,
                streak: d.streak, kb: (d.streak && d.streak.kbRef) || null,
              });
            }
          }
        } catch (e) { /* ignore */ }
        setBusy(false);
      };

      /* v2.21 数字键：1 = 信任，2 = 背叛 */
      useGameKeys({
        1: () => { if (!busy && sess && !sess.finished) choose('trust'); },
        2: () => { if (!busy && sess && !sess.finished) choose('betray'); },
      }, Boolean(sess) && !sess.finished);

      if (!sess) {
        return h('div', { className: `wu-game-panel ${busy ? 'wu-game-busy' : ''}` },
          h(GameIntro, {
            main: '五局。每局你选「信任」或「背叛」，她也选。',
            sub: '没有运气。只有你对她的判断。',
            label: '🤝 开始',
            busy,
            busyLabel: '准备中…',
            onClick: start,
          }),
          h('div', { className: 'wu-gt-matrix' },
            h('div', { className: 'wu-gt-matrix-row' },
              h('span', null, ''),
              h('span', null, '她信任'),
              h('span', null, '她背叛')),
            h('div', { className: 'wu-gt-matrix-row' },
              h('span', null, '你信任'),
              h('em', { className: 'is-good' }, '+3 / +3'),
              h('em', { className: 'is-bad' }, '−2 / +5')),
            h('div', { className: 'wu-gt-matrix-row' },
              h('span', null, '你背叛'),
              h('em', { className: 'is-mid' }, '+5 / −2'),
              h('em', { className: 'is-mid' }, '0 / 0'))));
      }

      return h('div', { className: 'wu-game-panel' },
        /* 比分 */
        h('div', { className: 'wu-gt-score' },
          h('div', null, h('span', null, '你'), h('b', null, sess.playerScore || 0)),
          h('em', null, `第 ${(sess.currentRound || 0) + 1} / ${sess.totalRounds} 局`),
          h('div', null, h('span', null, '她'), h('b', null, sess.dealerScore || 0))),

        /* 历史 */
        history.length
          ? h('div', { className: 'wu-gt-history' },
              history.map((hh, i) => h('p', {
                key: i,
                className: `wu-gt-round ${hh.payoff.p > hh.payoff.d ? 'is-win' : hh.payoff.p < hh.payoff.d ? 'is-lose' : ''}`,
              }, `第${hh.round}局 你${hh.player === 'trust' ? '信任' : '背叛'} · 她${hh.dealer === 'trust' ? '信任' : '背叛'} → ${hh.payoff.p} : ${hh.payoff.d}`)))
          : null,

        /* 选择 */
        !sess.finished
          ? h('div', { className: 'wu-gt-actions' },
              h('button', { type: 'button', className: 'wu-gt-btn is-trust', disabled: busy, onClick: () => choose('trust') },
                busy ? '…' : '🤝 信任她'),
              h('button', { type: 'button', className: 'wu-gt-btn is-betray', disabled: busy, onClick: () => choose('betray') },
                busy ? '…' : '🗡 背叛她'))
          : null,

        !sess.finished
          ? h(GameKeys, { items: [['1', '信任'], ['2', '背叛']] })
          : null,

        result
          ? h(SettleCard, {
              win: ['harmony', 'balanced'].includes(result.verdict.key),
              title: result.verdict.label,
              sub: `${result.playerScore} : ${result.dealerScore}`,
              main: result.reward ? `+${result.reward.tokens} 代币` : null,
              desc: result.verdict.desc || '',
              attitude: result.streak && result.streak.attitude ? result.streak.attitude : null,
              kbRef: result.kb || (result.streak && result.streak.kbRef) || result.kbRef || null,
            })
          : null,

        sess.finished ? h(GameAgain, { busy, onClick: start }) : null);
    }


    /* ------------------------------------------------------------ v2.27 道具 / 服饰 */

    /* v2.34 起道具卡不再放图片，纯文字（主人在 200+ 件规模下要求去掉图）。
     * 卡片信息密度靠 name / desc / tags 撑起来。 */
    const TAG_LABELS = {
      warmup: '前戏', bond: '亲密', body: '身体', peak: '临界',
      truth: '坦白', aftercare: '事后', power: '支配', technique: '技巧',
      safety: '安全', game: '游戏', chat: '闲聊',
    };

