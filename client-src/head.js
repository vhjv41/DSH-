/* ==========================================================================
 * head.js —— load({ id, factory(require) { ... 开头 + 变量解构
 * ========================================================================== */

window.__ModuleLoader__.load({
  id: 'dsh-whale-utero',
  factory(require) {
    const React = require('react');
    const ReactDOM = require('react-dom');
    const createPortal = ReactDOM.createPortal;
    const h = React.createElement;
    const useState = React.useState;
    const useEffect = React.useEffect;
    const useRef = React.useRef;
    const useMemo = React.useMemo;   // v2.1：做爱页实时预演用

    /* v4.0 性知识宝库内嵌数据（187 条，不依赖 HTTP） */
