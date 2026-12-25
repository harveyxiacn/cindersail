// 极小的 DOM 替身，只为在 Node 里跑界面逻辑。不做布局，不能代替真浏览器截图。
import { registerHooks } from 'node:module';

// 浏览器里 /shared/ 映射到仓库根目录的 shared/，这里照做一遍
registerHooks({ resolve(spec, ctx, next) { const r = next.call ? resolveShared(spec, ctx) : null; return r || next(spec, ctx); } });
function resolveShared(spec, ctx) { if (!spec.startsWith('.') || !ctx.parentURL) return null; const u = new URL(spec, ctx.parentURL).href; return u.includes('/public/shared/') ? { url: u.replace('/public/shared/', '/shared/'), shortCircuit: true } : null; }

class Style { setProperty(k, v) { this[k] = String(v); } }
export class Node {
  constructor() { this.parentNode = null; this.childNodes = []; }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === document.body; }
  remove() { const p = this.parentNode; if (p) { p.childNodes.splice(p.childNodes.indexOf(this), 1); this.parentNode = null; } }
  append(...k) { for (let c of k) { if (!(c instanceof Node)) c = new Text(String(c)); c.remove(); c.parentNode = this; this.childNodes.push(c); } }
  appendChild(c) { this.append(c); return c; }
  replaceChildren(...k) { for (const c of [...this.childNodes]) c.remove(); this.append(...k); }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.replaceChildren(...(v === '' ? [] : [String(v)])); }
}
export class Text extends Node { constructor(s) { super(); this.data = s; } get textContent() { return this.data; } set textContent(v) { this.data = String(v); } }
export class Element extends Node {
  constructor(tag) { super(); this.tagName = tag.toUpperCase(); this.attrs = {}; this.style = new Style(); this.dataset = {}; this.on = {}; this.className = ''; this.hidden = false; this.disabled = false; this.checked = false; this.selected = false; this.scrollTop = 0; this.onclick = null; this._v = undefined; }
  get value() { if (this._v !== undefined) return this._v; if (this.tagName === 'SELECT') { const o = this.querySelectorAll('option'); return (o.find((x) => x.selected) || o[0])?.attrs.value ?? ''; } return this.attrs.value ?? ''; } set value(v) { this._v = String(v); }
  get id() { return this.attrs.id || ''; } set id(v) { this.attrs.id = v; }
  get children() { return this.childNodes.filter((c) => c instanceof Element); } get firstChild() { return this.childNodes[0] || null; } get lastChild() { return this.childNodes.at(-1) || null; }
  get classList() { const e = this, get = () => new Set(e.className.split(/\s+/).filter(Boolean)), put = (s) => { e.className = [...s].join(' '); }; return { add: (...c) => { const s = get(); c.forEach((x) => s.add(x)); put(s); }, remove: (...c) => { const s = get(); c.forEach((x) => s.delete(x)); put(s); }, toggle: (c, f) => { const s = get(), v = f ?? !s.has(c); v ? s.add(c) : s.delete(c); put(s); return v; }, contains: (c) => get().has(c) }; }
  setAttribute(k, v) { if (k === 'class') this.className = v; else this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; }
  addEventListener(t, f) { (this.on[t] ||= []).push(f); } removeEventListener(t, f) { this.on[t] = (this.on[t] || []).filter((x) => x !== f); }
  fire(t, e = {}) { let n = this, stop = false; const ev = { type: t, target: this, preventDefault() {}, stopPropagation() { stop = true; }, ...e }; while (n && !stop) { for (const f of n.on?.[t] || []) f(ev); n = n.parentNode; } }
  click() { if (!this.disabled) this.fire('click'); } focus() { document.activeElement = this; } getBoundingClientRect() { return { left: 0, top: 64, right: 500, bottom: 660, width: 500, height: 596 }; } setPointerCapture() {}
  matches(sel) { return sel.split(',').some((s) => chain(this, s.trim().split(/\s+/))); } closest(s) { let n = this; while (n instanceof Element) { if (n.matches(s)) return n; n = n.parentNode; } return null; }
  querySelectorAll(s) { const out = [], go = (n) => { for (const c of n.childNodes) if (c instanceof Element) { if (c.matches(s)) out.push(c); go(c); } }; go(this); return out; } querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}
const one = (e, s) => { for (const [, neg, k, v] of s.matchAll(/(:not\()?([.#[]?)([\w-]+(?:="[^"]*")?)\]?\)?/g)) { const [a, b] = v.split('='), ok = k === '.' ? e.classList.contains(v) : k === '#' ? e.id === v : k === '[' ? (b ? e.attrs[a] === b.slice(1, -1) : a === 'disabled' ? e.disabled : a in e.attrs) : e.tagName === v.toUpperCase(); if (neg ? ok : !ok) return false; } return true; };
const chain = (e, parts) => { if (!one(e, parts.at(-1))) return false; let n = e.parentNode; for (let i = parts.length - 2; i >= 0; i--) { while (n && !(n instanceof Element && one(n, parts[i]))) n = n.parentNode; if (!n) return false; n = n.parentNode; } return true; };

export function install({ width = 1280, height = 720 } = {}) {
  const body = new Element('body'), noop = () => {}, mem = new Map();
  Object.assign(globalThis, { Node, window: globalThis, innerWidth: width, innerHeight: height, addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false }), requestAnimationFrame: (f) => { setTimeout(() => f(performance.now()), 0).unref?.(); }, localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) }, location: { href: 'http://game.test/' } });
  globalThis.document = { body, activeElement: null, hidden: false, createElement: (t) => new Element(t), createElementNS: (_, t) => new Element(t), createTextNode: (s) => new Text(s), getElementById: (i) => body.querySelector('#' + i), querySelector: (s) => body.querySelector(s), querySelectorAll: (s) => body.querySelectorAll(s), addEventListener: noop, removeEventListener: noop };
  return body;
}
