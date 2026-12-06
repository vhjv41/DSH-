    function TrendPage({ view }) {
      const history = Array.isArray(view.history) ? view.history : [];
      const milestones = Array.isArray(view.milestones) ? view.milestones : [];
      /* 趋势页是「记录」页的子视图，页头由上层的 RecordsPage 提供 */
      return h('div', { className: 'wu-trend-page' },
        /* v1.10.4 从总览搬来的核心指标 */
        h('div', { className: 'wu-metrics-row' },
          [
            ['情欲', view.arousal, 'hot'],
            ['储量', view.poolPercent, 'pink'],
            ['饱食', view.fullness, 'orange'],
            ['饥饿', view.hunger, 'purple'],
            ['润滑', view.lubrication, 'cyan'],
            ['透支', view.exhaustion, 'cool'],
            ['压抑', view.repression, 'cool'],
          ].map(([label, val, tone]) =>
            h('div', { key: label, className: 'wu-metric-chip' },
              h('span', null, label),
              h(Meter, { value: val, tone }),
              h('strong', null, Math.round(val))))),
        h(Card, { title: '状态趋势', badge: `${history.length} 个采样点`, className: 'wu-chart-card' },
          h(HistoryChart, { history })),
        h(Card, { title: '里程碑', badge: `${milestones.filter((m) => m.lit).length} / ${milestones.length}` },
          h(MilestonesPanel, { view })));
    }

    /* ------------------------------------------------------------ 设置 */

    const PRESET_LABELS = { realistic: '真实模式', casual: '轻松模式', speedrun: '速通模式', disciplined: '节制模式', pressure: '蓄压模式' };

    const NUMBER_FIELDS = [
      { key: 'tokensPerMl', group: 'absorb', label: 'tokens 转化率', unit: 'tokens / 1ml', min: 1000, step: 1000, hint: '每消耗这么多 tokens,转化为 1ml 射入(默认 1000000,milestone: 1M)' },
      { key: 'capacityMl', group: 'absorb', label: '精液容量上限', unit: 'ml', min: 1, step: 10, hint: '腔体最大储量,展示图里是 200ml' },
      { key: 'absorbPerHour', group: 'absorb', label: '精液自然吸收率', unit: 'ml / 小时', min: 0, step: 0.5, hint: '默认每小时自然吸收 1ml' },
      { key: 'arousalPerMinute', group: 'desire', label: '情欲值 · 每对话 1 分钟', unit: '点', min: 0, step: 1, hint: '默认一次对话每持续 1 分钟累计 5 情欲值' },
      { key: 'arousalPerMl', group: 'desire', label: '情欲值 · 每射入 1ml', unit: '点', min: 0, step: 0.5, hint: '默认射入 1ml 累计 1 情欲值' },
      { key: 'climaxArousalThreshold', group: 'desire', label: '高潮消耗(情欲值)', unit: '点', min: 1, step: 5, hint: '累计情欲值达到这个数就高潮一次,默认 100(即 100 为上限)' },
      { key: 'climaxMinMinutes', group: 'climax', label: '高潮门槛 · 对话时长', unit: '分钟', min: 0.5, step: 1, hint: '默认持续 10 分钟' },
      { key: 'climaxTokenThreshold', group: 'climax', label: '高潮门槛 · tokens', unit: 'tokens', min: 1000, step: 100000, hint: '默认消耗超过 1000000(1M)tokens' },
      { key: 'climaxPauseMinutes', group: 'climax', label: '高潮中断时间', unit: '分钟', min: 0, step: 1, hint: '高潮后这段时间内情欲值不下降,默认 3 分钟' },
      { key: 'climaxDecayPercentPerMinute', group: 'climax', label: '冷却后情欲消退', unit: '% / 分钟', min: 0, step: 5, hint: '中断时间过后每分钟下降的比例,默认 30%' },
      { key: 'climaxRepressionRelief', group: 'climax', label: '高潮缓解性压抑', unit: '点', min: 0, step: 5, hint: '高潮一次扣除的性压抑,默认 20' },
      { key: 'repressionPerHour', group: 'desire', label: '性压抑转化率', unit: '点 / 小时', min: 0, step: 1, hint: '距上次消耗 tokens 每 1 小时增加 5 性压抑' },
      { key: 'episodeIdleMinutes', group: 'desire', label: '对话结束判定', unit: '分钟', min: 1, step: 1, hint: '空闲超过这么久,就结算这一段对话' },
      { key: 'repressionCarryMinutes', group: 'desire', label: '间隔转化阈值', unit: '分钟', min: 1, step: 5, hint: '间隔超过 30 分钟:取消本次高潮计量,情欲等比转成性压抑' },
      { key: 'seasonMonthStart', group: 'season', label: '发情期开始日', unit: '号', min: 1, step: 1, hint: '每月几号进入发情期,默认 18' },
      { key: 'seasonMonthEnd', group: 'season', label: '发情期结束日', unit: '号', min: 1, step: 1, hint: '每月几号结束,默认 20' },
      { key: 'seasonSpeedMultiplier', group: 'season', label: '发情期涨速倍率', unit: '×', min: 1, step: 1, hint: '发情期情欲增长速度,默认 ×4' },
      { key: 'seasonThresholdOffset', group: 'season', label: '发情期门槛偏移', unit: '点', min: -99, step: 5, hint: '发情期高潮门槛下调量,默认 -15' },
      { key: 'cycleLengthDays', group: 'cycle', label: '生理周期长度', unit: '天', min: 7, step: 1, hint: '月经周期长度,默认 28 天' },
      { key: 'periodDays', group: 'cycle', label: '经期天数', unit: '天', min: 1, step: 1, hint: '经期持续天数,默认 5 天' },
      { key: 'historyIntervalMinutes', group: 'history', label: '历史采样间隔', unit: '分钟', min: 1, step: 5, hint: '每隔多久记一个采样点,默认 15;调小能更快看到趋势' },
      { key: 'historyPoints', group: 'history', label: '历史保留点数', unit: '个', min: 30, step: 20, hint: '最多保留多少个采样点,默认 240' },
      { key: 'exhaustionRecoverPerMinute', group: 'climax', label: '透支恢复速度', unit: '点 / 分钟', min: 0, step: 0.1, hint: '高潮累积的透支每分钟恢复多少,默认 0.8;调大恢复更快' },
      { key: 'autoBackupIntervalMinutes', group: 'data', label: '自动备份间隔', unit: '分钟', min: 1, step: 5, hint: '每隔多少分钟把 state.json 备份到 data/backups/,默认 60' },
      { key: 'autoBackupKeep', group: 'data', label: '备份保留份数', unit: '份', min: 1, step: 1, hint: '最多保留多少份备份,超出删最旧的,默认 10' },
      /* ---------- v1.7 欲望三层 / 压抑四型 / 压阀 ---------- */
      { key: 'tensionPerHour', group: 'tension', label: '积压张力 · 每小时增长', unit: '点', min: 0, step: 0.5, hint: '张力只进不出,憋得越久涨得越快;一次高潮清掉 tensionReliefPerClimax%' },
      { key: 'tensionReliefPerClimax', group: 'tension', label: '高潮清除张力比例', unit: '%', min: 0, step: 5, hint: '一次高潮清掉多少百分比张力,默认 65' },
      { key: 'repTimePerHour', group: 'tension', label: '时间性压抑 · 每小时', unit: '点', min: 0, step: 1, hint: '未释放时长的累积;token 不再清零它' },
      { key: 'repTimeCap', group: 'tension', label: '时间性压抑封顶', unit: '点', min: 20, step: 20, hint: '压抑的上限,默认 240。够高才能让张力比摸到崩溃档' },
      { key: 'repTypeCap', group: 'tension', label: '其它三型封顶', unit: '点', min: 20, step: 20, hint: '认知/生理/羞耻三型各自的上限,默认 200' },
      { key: 'repMindDecayPerHour', group: 'tension', label: '认知压抑 · 每小时衰减', unit: '点', min: 0, step: 0.5, hint: '克制与自我否定形成的压抑,无互动时慢慢消退' },
      { key: 'repBodyPerHour', group: 'tension', label: '生理压抑 · 每小时增长', unit: '点', min: 0, step: 0.5, hint: '疲劳与经期会额外推高生理压抑' },
      { key: 'repShameDecayPerHour', group: 'tension', label: '羞耻压抑 · 每小时衰减', unit: '点', min: 0, step: 0.5, hint: '想要又不敢要的拧巴,需要被肯定才会消' },
      { key: 'tokenSootheFactor', group: 'tension', label: 'token 抚慰系数', unit: '×', min: 0, max: 1, step: 0.01, hint: '每次产生 token 对时间性压抑的抚慰倍数,默认 0.98(不是清零)' },
      { key: 'refractoryMinutes', group: 'brake', label: '不应期时长', unit: '分钟', min: 0, step: 5, hint: '高潮后身体进入不应期,期间情欲被硬压住,默认 25' },
      { key: 'refractoryArousalCap', group: 'brake', label: '不应期情欲上限', unit: '点', min: 20, max: 100, step: 5, hint: '不应期内情欲最高只能到多少,默认 55' },
      { key: 'climaxPerDayLimit', group: 'brake', label: '每日高潮上限', unit: '次', min: 1, step: 1, hint: '超过这个数自然高潮不再触发,想再来只能走「溃堤」强制阀' },
      { key: 'toleranceStep', group: 'brake', label: '耐受增长步长', unit: '点 / 10 次', min: 0, step: 0.1, hint: '每 10 次高潮涨多少耐受,耐受越高越难上头' },
      { key: 'toleranceMax', group: 'brake', label: '耐受上限', unit: '点', min: 0, max: 60, step: 1, hint: '耐受封顶值,默认 30(对应情欲上限最多 -15)' },
      { key: 'abstinenceDays', group: 'brake', label: '节欲张力阈值', unit: '天', min: 0, step: 1, hint: '连续多少天没高潮开始额外积张力,默认 3' },
      { key: 'abstinenceTensionPerDay', group: 'brake', label: '节欲期额外张力', unit: '点 / 天', min: 0, step: 1, hint: '过了阈值之后每天额外堆多少张力' },
      { key: 'ventCooldownMinutes', group: 'valve', label: '泄压冷却时间', unit: '分钟', min: 0, step: 1, hint: '两次泄压之间最少隔多久,默认 3' },
      { key: 'ventTensionMultiplier', group: 'valve', label: '泄压张力倍率', unit: '×', min: 0, max: 5, step: 0.1, hint: '泄压时张力被卸掉的比例倍率,越大越解气' },
      { key: 'ventArousalDecay', group: 'valve', label: '泄压情欲消退', unit: '比例', min: 0, max: 1, step: 0.05, hint: '泄压时情欲按比例下降,默认 0.65' },
      { key: 'valveLockTensionBoost', group: 'valve', label: '蓄压张力倍率', unit: '×', min: 0, max: 10, step: 0.1, hint: '蓄压模式下张力堆积速度倍率,默认 2' },
      /* ---------- v1.7.1 数值修正 ---------- */
      { key: 'climaxRepressionReliefPct', group: 'tension', label: '高潮按比例清压抑', unit: '比例', min: 0, max: 1, step: 0.05, hint: '固定量只够消化小压抑,涨到 100+ 必须按比例削,否则日收支抵消。默认 0.55' },
      { key: 'tokenSootheFloorRatio', group: 'tension', label: 'token 抚慰地板', unit: '比例', min: 0, max: 1, step: 0.05, hint: '一段对话里 token 再多,最多只抹掉这部分压抑,抹不到零。默认 0.75(即最多抹 25%)' },
      /* ---------- v1.8 现实闸门 ---------- */
      { key: 'realReleaseDailyLimit', group: 'reality', label: '每日现实释放上限', unit: '次', min: 0, step: 1, hint: '真实的硬锁:用完就真的锁死,任何释放都不许。默认 3' },
      { key: 'requestCooldownMinutes', group: 'reality', label: '申请冷却时间', unit: '分钟', min: 0, step: 1, hint: '两次申请之间最少隔多久,防止一直刷申请。默认 10' },
      { key: 'grantWindowMinutes', group: 'reality', label: '批准有效窗口', unit: '分钟', min: 1, step: 1, hint: '批准后必须在这么久内完成,过期作废要重新申请。默认 15' },
      { key: 'holdMinMinutes', group: 'reality', label: '忍住达标时长', unit: '分钟', min: 0, step: 1, hint: '忍够这么久才算一次有效的忍,才会累积张力与压抑。默认 5' },
      { key: 'grantRatioEasy', group: 'reality', label: '容易批准的 R 值', unit: 'R', min: 0, step: 0.1, hint: '张力比 R 到这个值,她就会点头。默认 0.4' },
      { key: 'grantRatioHard', group: 'reality', label: '必定批准的 R 值', unit: 'R', min: 0, step: 0.1, hint: 'R 到这里她已经撑不住了,会自己松开手。默认 1.6' },
      { key: 'denyRatioLow', group: 'reality', label: '会被拒绝的 R 值', unit: 'R', min: 0, step: 0.1, hint: 'R 低于这个值说明刚放纵过,她会让你再忍忍。默认 0.5' },
      { key: 'countdownVoiceMinutes', group: 'reality', label: '倒计时朗读间隔', unit: '分钟', min: 0, step: 1, hint: '批准后每隔多久念一次倒计时,0 = 不念。默认 1' },
    ];

    // 按 group 取字段。原来用 NUMBER_FIELDS.slice(a,b) 按下标分组,
    // 但 v1.7 新增的 21 项追加在末尾,所有 slice 都没覆盖到 25 以后,
    // 导致 20 个参数(张力/压抑四型/不应期/耐受/泄压)在界面上从未渲染出来。
    // 改成按 group 过滤后,以后加字段只要写 group,不用再数下标。
    const fieldsOf = (...groups) => NUMBER_FIELDS.filter((field) => groups.includes(field.group));

    /* ------------------------------------------------------------ v2.9 外观独立页
     * 关键改进：暂存 → 应用 分离。
     * 原来改一下就立即生效，调色时页面一直在闪。现在先改「草稿」，点应用才落地。 */
