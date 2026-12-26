// 结算、快速放映汇总、离线报告。
import { h, fill, fmt, modal, toast } from './dom.js';
import { S, api } from '../net.js';
import { G } from '../game.js';
import { itemRow, sealOf, frameLine, powerWith, compareGear, craftText, affixText } from './bits.js';
import { clock } from './shell.js';
import { openCard } from './card.js';
import { FRAMES, PILOTS } from '../../shared/frames.js';
import { RELICS } from '../../shared/gear.js';
import { BOSSES } from '../../shared/bosses.js';
import { STAGE, nextStage } from '../../shared/stages.js';
import { need, MAX_LV, GLOW, statsOf } from '../../shared/economy.js';
import { sfx } from '../audio.js';

function loot(items) {
  const box = h('div.items');
  const draw = () => fill(box, items.map(it => {
    const worn = S.p.equip[it.slot] === it.id;
    if (!S.p.items.some(x => x.id === it.id)) return null;
    return itemRow(it, { worn, diff: powerWith(it), onclick: () => {
      let pending = false;
      const equip = async close => {
        if (pending) return;
        pending = true;
        try { await api('equip', { id: it.id }); draw(); sfx('loot'); close(); toast('换上了'); }
        catch (e) { pending = false; toast(e.message, 1); }
      };
      modal('构件详情', h('div.drill', itemRow(it),
        craftText(it) && h('p.special', craftText(it)),
        it.affix.map(a => { const [n,v] = affixText(a); return h('p', n + ' ' + v); }),
        !worn && compareGear(statsOf(S.p, it))),
        worn ? [['已装备']] : [['留在仓库'], ['换上', close => { equip(close); return false; }, 'pri']]);
    } });
  }));
  draw(); return box;
}

function report(res) {
  const squad = res.squad || S.p.squad;
  const total = Object.values(res.dmg || {}).reduce((a,b) => a + b, 0);
  return h('details.report', h('summary', '编队战报'), squad.map((id,i) => {
    const damage = res.dmg?.[i] || 0, share = total ? damage / total : 0;
    return h('div', h('b', FRAMES[id].n), h('span', '伤害 ' + fmt(damage)), h('i', Math.round(share * 100) + '%'),
      h('span', '承伤 ' + fmt(res.taken?.[i] || 0)), h('s', {style:{transform:'scaleX(' + share + ')'}}));
  }));
}

export function gains(g) {
  const p = S.p, rows = [['战录', g.xp], ['流明', g.coin], ['帆钢', g.steel], ['余烬', g.ember], ['残页', g.pages]].filter(([, v]) => v > 0);
  return h('div.gains', g.up > 0 && h('p.lvup', '升到 ', h('b', p.lv), ' 级'), rows.length > 0 && h('p.got', rows.map(([n, v]) => h('span', n, h('b', '+' + fmt(v))))), g.xp > 0 && h('div.xpbar', h('i', { style: { transform: `scaleX(${p.lv >= MAX_LV ? 1 : p.xp / need(p.lv)})` } })),
    Object.keys(g.mats || {}).length > 0 && h('p.got', Object.entries(g.mats).map(([k, n]) => h('span', BOSSES[k]?.mat || k, h('b', '+' + n)))),
    g.frames?.length > 0 && g.frames.map((f) => h('p.newbie', h('b', '机体「' + FRAMES[f].n + '」加入'), h('i', frameLine(f)))), g.pilots?.length > 0 && g.pilots.map((id) => h('p.newbie', sealOf(id), h('span', h('b', PILOTS[id].n + ' 上塔了'), h('i', PILOTS[id].d)))), g.bps?.length > 0 && g.bps.map((b) => h('p.newbie', h('b', '首领图纸「' + RELICS[b.slice(6)].n + '」'), h('i', RELICS[b.slice(6)].d))),
    g.items?.length > 0 && loot(g.items), g.over > 0 && h('p.note', `仓库满了，${g.over} 件已自动拆解，材料计入上方收益。`));
}
const HINT = ['热量到 80 左右就展帆，过热停机最容易被打死。', '橙色条纹的招式可以用重炮打断。', '试试换个打法：同一关，定格能看清每一招。', '去船坞查看换装预览，掉落的构件可能更强。', '敌人是镜面，就带铁质武器；是板甲，就带震动武器；是裸架，就带光武器。', '一关打不过，就把前一关设为离线放映，过几个小时再来。'];
// 单人战斗结束
export function result(st, r, o) {
  const win = r.res.win, g = r.gain, nx = nextStage(st.id), first = g.first, sum = (v) => (v && typeof v === 'object' ? Object.values(v).reduce((a, b) => a + b, 0) : v || 0); sfx(win ? 'win' : 'lose');
  // 再打和下一关直接换场，不绕回菜单
  const home = ['回夜原', () => { G.screen = 'home'; o.close(); }], again = (c) => ['再打一次', () => { G.play(st.id, o.opt); }, c];
  const acts = win ? [home, again(), nx && ['下一关', () => { G.play(nx, o.opt); }, 'pri']] : [home, ['改战术卡', () => { G.screen = 'hangar'; o.close(); openCard(S.p.squad[0]); }], again('pri')];
  modal(win ? (first ? st.n + '，打通了' : '打完了') : r.res.why || '没打过', h('div.result', h('p.stat', h('span', '用时 ', h('b', clock((r.res.t || 0) / 30 * 1000))), h('span', '造成 ', h('b', fmt(sum(r.res.dmg)))), h('span', '承受 ', h('b', fmt(sum(r.res.taken)))), h('span', '拆下部位 ', h('b', r.res.broken || 0))), report(r.res), !win && h('p.hint', HINT[Math.floor(Math.random() * HINT.length)]), gains(g), win && !g.lit && !first && h('p.note', `没有点亮这一场，收益是三分之一。点亮用 ${GLOW.cost} 余辉。`)), acts.filter(Boolean), { sticky: 1, wide: 1 });
}
export function sweep(s) { sfx(s.wins ? 'win' : 'lose'); modal(`放映了 ${s.runs} 次，赢 ${s.wins} 次`, h('div.result', s.wins < s.runs && h('p.hint', '输的那几次没有扣余辉。改改战术卡或换身构件会更稳。'), gains(s)), [['收下', null, 'pri']], { wide: 1 }); }
export function offline(g) { const st = STAGE[g.stage]; modal('你不在的时候', h('div.result', h('p', '塔自己放映了 ', h('b', clock(Math.min(g.real, 24) * 3600e3)), st ? `，一直在打 ${st.id} ${st.n}。` : '。'), g.real > 24 && h('p.note', '最多积攒 24 小时。'), gains(g)), [['收下', () => { sfx('loot'); }, 'pri']], { wide: 1 }); }
