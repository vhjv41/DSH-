/* ==========================================================================
 * tail.js —— 注册 return { inject, apply }
 * ========================================================================== */

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, Page));
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 30,
          label: '心生AI',
        }, PanelIcon));
      },
    };
  },
});
