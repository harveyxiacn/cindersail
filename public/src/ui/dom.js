// 极小的 DOM 工具。玩家输入一律走 textContent，不拼 HTML。
export function h(tag, props, ...kids) {
  const [t, ...cls] = tag.split('.'), e = document.createElement(t || 'div'); if (cls.length) e.className = cls.join(' ');
  if (props != null && props !== false && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') { for (const s in v) s.startsWith('--') ? e.style.setProperty(s, v[s]) : (e.style[s] = v[s]); } else if (k === 'class') e.className += (e.className ? ' ' : '') + v; else if (k === 'data') Object.assign(e.dataset, v); else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  add(e, kids); return e;
}
export function add(e, kids) { for (const k of kids.flat(9)) if (k != null && k !== false) e.append(k instanceof Node ? k : document.createTextNode(String(k))); return e; }
export const fill = (e, ...kids) => { e.replaceChildren(); return add(e, kids); };
export const $ = (s, r = document) => r.querySelector(s);
export const fmt = (n) => { n = Math.round(n); return n >= 1e8 ? (n / 1e8).toFixed(1) + '亿' : n >= 1e5 ? (n / 1e4).toFixed(n >= 1e6 ? 0 : 1).replace(/\.0$/, '') + '万' : n.toLocaleString('en-US'); };
export const store = { get(k, d) { try { const v = localStorage.getItem('cindersail.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('cindersail.' + k, JSON.stringify(v)); } catch { /* 隐私模式下存不了就算了 */ } }, del(k) { try { localStorage.removeItem('cindersail.' + k); } catch { /* 同上 */ } } };
let box; export function toast(s, bad) { box ||= document.body.appendChild(h('div.toasts', { role: 'status', 'aria-live': 'polite' })); const e = h('div.toast' + (bad ? '.bad' : ''), s); box.append(e); setTimeout(() => e.classList.add('out'), 2600); setTimeout(() => e.remove(), 3000); }
export function modal(title, body, acts = [], o = {}) {
  const last = document.activeElement, close = () => { if (!w.isConnected) return; document.removeEventListener('keydown', key, true); w.remove(); last?.focus?.(); o.onclose?.(); }, key = (e) => { if ([...document.querySelectorAll('.veil')].at(-1) !== w) return; if (e.key === 'Escape' && !o.sticky) { e.stopPropagation(); close(); } if (e.key === 'Tab') { const f = [...w.querySelectorAll('button:not([disabled]),input,textarea,select,[tabindex="0"]')]; if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } } };
  const w = h('div.veil', { onclick: (e) => { if (e.target === w && !o.sticky) close(); } }, h('section.sheet' + (o.wide ? '.wide' : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('header', h('h2', title), !o.sticky && h('button.x', { 'aria-label': '关闭', onclick: close }, '×')), h('div.sheet-b', body), acts.length ? h('footer', acts.map(([n, f, c]) => h('button.btn' + (c ? '.' + c : ''), { onclick: () => { if (f?.(close) !== false) close(); } }, n))) : null));
  document.body.append(w); document.addEventListener('keydown', key, true); (w.querySelector('.btn.pri') || w.querySelector('button'))?.focus(); return close;
}
