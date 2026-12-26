// UI 基础设施：DOM 工具、弹窗栈、文本转义与通用小组件。
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function assetUrl(p) {
  if (!p) return '';
  if (/^(https?:|data:|\/)/.test(p)) return p;
  return '/' + p.replace(/^\/+/, '');
}

export function portraitStyle(path) {
  return `background-image:url('${assetUrl(path)}')`;
}

export function factionOf(id) {
  const list = {
    unbound: { name: '无旗者', glyph: '○', color: '#9ba3a8' },
    vigil: { name: '守夜人', glyph: '†', color: '#e0d2ad' },
    red: { name: '赤灯会', glyph: '▲', color: '#bb2e39' },
    crown: { name: '铁钥会', glyph: '⚜', color: '#c19a52' },
    manor: { name: '宅邸', glyph: '◇', color: '#9f8d7a' },
  };
  return list[id] || { name: id, glyph: '◇', color: '#c6a56a' };
}

export function fmtClock(date = new Date()) {
  return date.toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' });
}

// 弹窗栈（仅 game-screen 内的 #modal-root）
const stack = [];
let onEmpty = null;
export function setModalEmptyHandler(fn) { onEmpty = fn; }
export function modalIsOpen() { return stack.length > 0; }
export function modalCount() { return stack.length; }

export function createModal(className, html, opts = {}) {
  const root = document.querySelector(opts.root || '#modal-root');
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `<div class="modal-panel ${className}">${html}</div>`;
  root.appendChild(backdrop);
  const panel = backdrop.firstElementChild;
  const entry = { backdrop, panel, onClose: opts.onClose || null, dismissable: opts.dismissable !== false, tag: opts.tag || '' };
  stack.push(entry);
  let closed = false;
  const close = (reason = 'manual') => {
    if (closed) return;
    closed = true;
    const idx = stack.indexOf(entry);
    if (idx >= 0) stack.splice(idx, 1);
    backdrop.remove();
    try { entry.onClose?.(reason); } catch (err) { console.warn(err); }
    if (!stack.length && onEmpty) onEmpty();
  };
  entry.close = close;
  backdrop.addEventListener('mousedown', (e) => {
    if (e.target === backdrop && entry.dismissable) close('backdrop');
  });
  panel.addEventListener('click', (e) => {
    const closer = e.target.closest?.('[data-modal-close]');
    if (closer) { e.preventDefault(); close('button'); }
  });
  opts.onMount?.(panel, close, entry);
  return entry;
}

export function closeTopModal(reason = 'escape') {
  if (!stack.length) return false;
  const top = stack[stack.length - 1];
  if (!top.dismissable) return false;
  top.close(reason);
  return true;
}

export function closeAllModals(reason = 'force') {
  while (stack.length) stack[stack.length - 1].close(reason);
}

export function modalHead(kicker, title, sub, opts = {}) {
  return `<div class="modal-head">
    <div><div class="kicker">${esc(kicker || '')}</div><div class="modal-title">${esc(title || '')}</div>${sub ? `<div class="modal-sub">${sub}</div>` : ''}</div>
    <button class="icon-btn modal-close" data-modal-close title="关闭 (Esc)">×</button>
  </div>`;
}

export function pill(text, cls = '') { return `<span class="pill ${cls}">${text}</span>`; }

export function countWords(text) { return String(text || '').length; }

export function downloadText(filename, content, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
