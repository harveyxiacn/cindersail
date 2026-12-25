// 世界首领：页面、候场、联机战斗。
import { h, fill, fmt, modal, toast, store } from './dom.js';
import { S, socket, now, api } from '../net.js';
import { G } from '../game.js';
import { show, setMain, setSide, clock, everySecond } from './shell.js';
import { modePick, getMode, sealOf } from './bits.js';
import { loadRaid } from './home.js';
import { gains } from './result.js';
import { BOSSES } from '../../shared/bosses.js';
import { FRAMES, PILOTS, PILOT_IDS, ROLES, ARMORS } from '../../shared/frames.js';
import { VOLUMES, STAGES } from '../../shared/stages.js';
import { hasFrame, pilotOk } from '../../shared/economy.js';
import { sfx } from '../audio.js';

let info = null, frame = '', pilot = '', sock = null, lob = null, tries = 0, timer = 0, heard = 0, quiet = 0;
const net = { send: (o) => sock?.send(o) };   // 重连会换连接，战斗里始终用这一个
const volOfBoss = (b) => STAGES.find((s) => s.kind === 'boss' && s.waves[0][0][0] === b).vol;
export async function raid() {
  const p = S.p; frame = hasFrame(p, store.get('rf', '')) ? store.get('rf') : p.squad[0]; pilot = pilotOk(p, store.get('rp', '')) ? store.get('rp') : p.pilots[0];
  show(h('p.note', '正在瞭望首领'), null); try { info = await loadRaid(true); } catch (e) { toast(e.message, 1); return; } if (G.screen !== 'raid' || G.sess) return;
  G.night.place(volOfBoss(info.boss)); G.night.squad(p.squad); G.night.look('raid'); G.night.showBoss(info.boss); show(left(), right(), { flow: 1 }); everySecond(() => { const e = document.getElementById('rleft'); if (e) e.textContent = clock(info.ends - now()); if (info.ends < now()) { info.ends = now() + 1e9; raid(); } });
}
function left() {
  const p = S.p, D = BOSSES[info.boss], pr = Math.min(1, info.prog), me = info.me, can = me.runs > 0 && me.claimed < 4 && info.prog >= info.miles[me.claimed];
  if (lob) return [h('h1', D.n), h('p.meta', h('span', D.t)), h('div.lobby', h('h2', '候场 ', h('b', lob.left), ' 秒'), h('ul', lob.seats.map(([n, f, d]) => h('li', h('b', n), h('span', FRAMES[f].n), h('i', ['亲驾', '定格', '放映'][d])))), h('p.note', '不足四人时，余辉投影会来补位。中途也能加入。'), h('button.btn', { onclick: () => leave() }, '退出候场'))];
  return [h('h1', D.n), h('p.meta', h('span', D.t), h('span', ARMORS[D.arm]), h('span', '还剩 ', h('b', { id: 'rleft' }, clock(info.ends - now())))), h('p.blurb', D.tip),
    h('div.pool', h('p', h('b', '全服进度 ' + Math.floor(pr * 100) + '%'), h('span', `${info.people} 人参战`)), h('div.pb', h('i', { style: { transform: `scaleX(${pr})` } }), info.miles.map((m, i) => h('s' + (info.prog >= m ? '.on' : '') + (me.claimed > i ? '.got' : ''), { style: { left: m * 100 + '%' } }))), h('p.note', me.runs ? `你打了 ${me.runs} 场。前 ${me.full} 场奖励满额，之后三分之一。` : '每人每轮前三场奖励满额。打到 25%、50%、75%、100% 各有一份全服奖励。'), can && h('button.btn.pri', { onclick: claim }, '领取全服奖励')),
    modePick(), h('div.row', h('button.btn.pri.big', { onclick: () => join() }, me.back ? '回到战斗' : '加入战斗'), h('span.note', FRAMES[frame].n + (PILOTS[pilot] ? '，' + PILOTS[pilot].n + '驾驶' : ''))),
    h('h3', '出战机体'), h('div.pickrow', Object.keys(p.frames).map((f) => h('button.chip' + (f === frame ? '.on' : ''), { title: ROLES[FRAMES[f].role].n, onclick: () => { frame = f; store.set('rf', f); setMain(left()); sfx('ui'); } }, FRAMES[f].n))), h('h3', '驾驶者'), h('div.pickrow', PILOT_IDS.filter((id) => pilotOk(p, id)).map((id) => h('button.chip' + (id === pilot ? '.on' : ''), { title: PILOTS[id].hd, onclick: () => { pilot = id; store.set('rp', id); setMain(left()); sfx('ui'); } }, PILOTS[id].n))),
    h('p.note', '等级统一同步到 30 级，构件和战术卡照常生效。三种打法可以同场混打。')];
}
const right = () => h('div.away', h('h2', '本轮榜单'), info.top.length ? h('ol.rank', info.top.map((t) => h('li', h('b', t.name), h('span', (t.dmg * 100).toFixed(0) + '%')))) : h('p.note', '还没有人出手。'), h('h2', '正在进行'), info.rooms.length ? h('ul.rank', info.rooms.map((r) => h('li', h('b', r.on ? '战斗中' : '候场中'), h('span', `${r.n} 人，首领 ${Math.round(r.hp * 100)}%`)))) : h('p.note', '没有进行中的队伍。你开一队，别人会加进来。'), h('p.note', '百分比是累计打掉的首领血量，打完一整只算 100%。'));
async function claim() { try { const r = await api('raid/claim'); info = { ...info, ...r.raid }; setMain(left()); modal('全服奖励', gains(r.gain), [['收下', null, 'pri']]); } catch (e) { toast(e.message, 1); } }

const fighting = () => G.sess?.coop && !G.sess.done;
// back：战斗中断线后重连，回到原来的机体
function join(back) {
  if (sock) return; const mode = back ? G.sess.mode : getMode(); if (!back) { tries = 0; lob = { left: 12, seats: [] }; setMain(left()); }
  const me = (sock = socket((m) => {
    if (me !== sock) return; heard++;
    if (m.k === 'hi') me.send({ k: 'join', f: frame, p: pilot, drv: mode, ...(back && { back: 1 }) }); else if (m.k === 'lobby') { lob = m; if (!G.sess) setMain(left()); }
    else if (m.k === 'go' || m.k === 'snap') { tries = 0; begin(m); } else if (m.k === 'err') { toast(m.m, 1); if (fighting()) { me.close(); sock = null; G.end(); } else if (!G.sess) leave(); } else if (m.k === 'close') gone(m.code); else G.sess?.recv(m);
  }));
}
function gone(code) {
  sock = null; lob = null; if (fighting() && code !== 4001 && code !== 1008 && tries < 8) { G.sess.hud.banner('连接断了，正在重连。机体先按战术卡打', 60000); clearTimeout(timer); timer = setTimeout(again, Math.min(8000, 500 * 2 ** tries++)); return; }
  if (fighting()) { toast(code === 4001 ? '这个存档在别的地方进了战斗' : '连不上服务器，机体会按战术卡继续打', 1); G.end(); } else if (G.screen === 'raid' && !G.sess) { toast('连接断开了', 1); raid(); }
}
const again = () => { clearTimeout(timer); if (!sock && fighting()) join(true); };
addEventListener('online', again); document.addEventListener('visibilitychange', () => { if (!document.hidden) again(); });
// 战斗中服务器每秒发 15 次。连续 6 秒一条都没有，就当连接已经死了，不等浏览器发现
let was = 0; setInterval(() => { quiet = sock && fighting() && G.sess.B.status === 'run' && heard === was ? quiet + 1 : 0; was = heard; if (quiet >= 6) { quiet = 0; sock.close(); gone(1006); } }, 1000);
function begin(m) {
  if (G.sess?.coop) { G.sess.recv(m); net.send({ k: 'd', d: G.sess.mode }); return; } lob = null; const D = BOSSES[info.boss];
  G.battle({ init: m.init, you: m.you, snap: m.k === 'snap' ? { B: m.B, cmds: m.cmds } : null, net, title: '世界首领 ' + D.n, mode: getMode(), onQuit: () => { leave(); G.end(); }, onEnd: (r) => over(r) });
}
function over(r) {
  const D = BOSSES[info.boss]; sock?.close(); sock = null; sfx(r.win ? 'win' : 'lose');
  modal(r.win ? D.n + '，停下了' : '它还站着', h('div', h('p', `这一队打掉了 ${Math.round(r.share * 100)}% 的首领，你的伤害占 ${Math.round(r.mine * 100)}%。`), h('ol.rank', r.rank.map(([n, f, v]) => h('li', h('b', n), h('i', FRAMES[f].n), h('span', v + '%')))), gains(r.gain)), [['回到瞭望台', () => G.end(), 'pri']], { sticky: 1, wide: 1 });
}
export function leave() { clearTimeout(timer); sock?.send({ k: 'leave' }); sock?.close(); sock = null; lob = null; if (G.screen === 'raid' && !G.sess) raid(); }
