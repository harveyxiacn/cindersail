// 入口：登录、页面路由、开战与收战、唯一的动画循环。
import { Engine } from './render/engine.js';
import { Night } from './render/night.js';
import { Session } from './battle/session.js';
import { G } from './game.js';
import { h, toast, modal, store } from './ui/dom.js';
import { S, api, login } from './net.js';
import { opts } from './ui/settings.js';
import * as shell from './ui/shell.js';
import { home, leaveHome } from './ui/home.js';
import { map } from './ui/map.js';
import { hangar } from './ui/hangar.js';
import { dock } from './ui/dock.js';
import { tower } from './ui/tower.js';
import { raid, leave } from './ui/raid.js';
import { title } from './ui/title.js';
import * as story from './ui/story.js';
import * as result from './ui/result.js';
import { music } from './audio.js';
import { STAGE } from '../shared/stages.js';
import { cleared, frontier } from '../shared/economy.js';

const $ = (id) => document.getElementById(id), root = $('ui'), fade = $('fade'), SCREENS = { home, map, hangar, dock, tower, raid };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const curtain = async (on) => { fade.classList.toggle('on', on); await wait(on ? 190 : 0); };
G.ui = result; let busy = false;

G.go = (s, arg) => {
  if (G.sess) return; if (G.screen === 'raid' && s !== 'raid') leave(); G.screen = s; if (!shell.mounted()) shell.mount(root); if (s !== 'home') leaveHome(); shell.closeSide(); music('home', 1); SCREENS[s](arg);
};
// 开一场战斗（单人和联机都走这里）
G.battle = async (o) => {
  shell.unmount(); G.night?.dispose(); G.night = null; G.sess?.dispose(); const op = opts();
  G.sess = new Session({ E: G.E, stageEl: root, canvas: G.E.canvas, overlay: $('ov'), opt: op, onSnap: (m, old) => { const mode = old.mode; old.dispose(); G.sess = null; G.battle({ ...o, init: m.init, you: m.you, snap: { B: m.B, cmds: m.cmds }, mode }); }, ...o }); if (op.autofire !== undefined) G.sess.input.auto = op.autofire; curtain(false);
};
G.end = () => { if (!G.sess) return; G.sess.dispose(); G.sess = null; $('ov').getContext('2d').clearRect(0, 0, 1e4, 1e4); newNight(); G.go(G.screen || 'home'); };
const newNight = () => { G.night = new Night(G.E); G.night.place(S.p ? frontier(S.p).vol : 1); G.night.look(S.p ? 'home' : 'title', 1); lights(); };
const lights = () => S.p && api('plain').then((r) => G.night?.setLights(r.lights.filter((l) => l[1] !== S.p.name)), () => {});

G.play = async (id, o = {}) => {
  if (busy) return; busy = true; const st = STAGE[id], first = !cleared(S.p, id), opt = { lit: o.lit ?? store.get('lit', true), mode: o.mode ?? store.get('mode', 0) };
  try {
    const r = await api('battle/start', { stage: id, lit: opt.lit, drv: opt.mode }); if (first && o.seen !== id) await story.before(id); await curtain(true);
    await G.battle({ init: r.init, title: `${st.id} ${st.n}`, mode: opt.mode, onQuit: async (s) => { s.done = 1; await curtain(true); api('battle/finish', { id: r.id, log: [], quit: 1 }).catch(() => {}); G.end(); curtain(false); }, onEnd: (e) => settle(e) });
    const settle = async (e) => {
      let q; try { q = await api('battle/finish', { id: r.id, log: e.log }, { wait: 60000 }); } catch (x) { if (x.code === 400) { toast(x.message, 1); G.end(); return; } modal('结算没有送到', h('p', x.message + '。战斗记录还在，可以重试。'), [['放弃', () => G.end()], ['重试', () => settle(e), 'pri']], { sticky: 1 }); return; }
      if (q.res.win && q.gain.first) await story.after(id);
      result.result(st, q, { opt: { ...opt, mode: G.sess.mode, seen: id }, close: () => { G.end(); } });
    };
  } catch (e) { toast(e.message, 1); curtain(false); if (G.sess?.done) G.end(); else if (!G.night && !G.sess) { newNight(); G.go('home'); } else if (!shell.mounted() && !G.sess) G.go('home'); } finally { busy = false; }
};

// 第一次进来：几句话交代背景，直接开打，不先看菜单
async function begin(r, fresh) {
  if (fresh && !cleared(S.p, '1-1')) { G.screen = 'home'; await G.play('1-1', { lit: true }); return; }
  G.go('home'); lights(); if (r.off) result.offline(r.off);
}
let last = performance.now(), skip = 0;
function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(0.1, (t - last) / 1000); if (G.studio) { last = t; G.studio.frame(dt); } else if (G.sess) { last = t; G.sess.update(dt); } else if (G.night && S.p) { if (++skip % 2 && G.E.mobile && dt < 0.03) return; last = t; G.night.frame(dt); } else last = t;
}
async function boot() {
  try { G.E = window.__E = new Engine($('gl'), opts().quality); } catch (e) { console.error(e); $('boot').textContent = '这个浏览器开不了 WebGL 2。换一个新版的 Chrome、Edge、Firefox 或 Safari 试试。'; return; }
  // 菜单里左右拖动空白处，机库里的机体跟着转
  let px = null; const cv = G.E.canvas, up = () => { px = null; }; cv.addEventListener('pointerdown', (e) => { if (!G.sess) px = e.clientX; }); addEventListener('pointermove', (e) => { if (px === null) return; G.night?.drag(e.clientX - px); px = e.clientX; }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  G.E.onresize = () => { G.sess?.view.size(); G.sess?.hud?.stack(); }; newNight(); requestAnimationFrame(loop); let r = null;
  if (S.code) try { r = await login({ code: S.code }); } catch (e) { if (e.code !== 401) { $('boot').textContent = e.message; setTimeout(boot2, 4000); return; } S.code = ''; store.del('code'); }
  $('boot').remove(); if (r) begin(r); else title(root, begin);
}
const boot2 = async () => { try { const r = await login({ code: S.code }); $('boot').remove(); begin(r); } catch { setTimeout(boot2, 5000); } };
document.addEventListener('visibilitychange', () => { if (document.hidden && G.sess && !G.sess.coop && !G.sess.done && G.sess.mode !== 2 && !G.sess.paused) G.sess.pause(true); });
addEventListener('unhandledrejection', (e) => console.error('未处理', e.reason)); window.__G = G; boot();
