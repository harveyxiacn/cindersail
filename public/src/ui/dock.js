// 船坞：换构件、强化、校准、拆解、打造。
import { h, toast, modal } from './dom.js';
import { S, api } from '../net.js';
import { G } from '../game.js';
import { show, setMain, setSide, phone } from './shell.js';
import { itemRow, compareGear, affixText, craftText, makerOf, powerWith, mainStat, color } from './bits.js';
import { SLOTS, SLOT_IDS, RARITY, MAKERS, MAKER_IDS, CRAFT, RELICS, BLUEPRINTS, bpId, itemName, sumPerks } from '../../shared/gear.js';
import { statsOf, equipped, recommendGear, enhanceCost, salvageGain, calibCost, craftCost, relicCost, BAG } from '../../shared/economy.js';
import { BOSSES } from '../../shared/bosses.js';
import { frontier } from '../../shared/economy.js';
import { sfx } from '../audio.js';

let tab = 'gear', slot = 'cannon', cur = 0, bp = '', branch = 0;
const act = async (name, body, ok) => { try { const r = await api(name, body); if (ok) typeof ok === 'function' ? ok(r) : toast(ok); redraw(); return r; } catch (e) { toast(e.message, 1); return null; } };
const redraw = () => {
  if (G.screen !== 'dock' || G.sess) return;
  if (!S.p.items.some(it => it.id === cur)) cur = S.p.equip[slot];
  setMain(list()); setSide(tab === 'gear' ? itemInfo() : bpInfo()); };
export function dock(t) { if (t) tab = t; const p = S.p; G.night.place(frontier(p).vol); G.night.squad(p.squad); G.night.look('dock'); if (!p.items.find((i) => i.id === cur)) cur = p.equip[slot]; show(list(), tab === 'gear' ? itemInfo() : bpInfo()); }
const cost = (c, mat) => h('span.cost', [['steel', '帆钢'], ['ember', '余烬'], ['coin', '流明']].filter(([k]) => c[k]).map(([k, n]) => h('i' + (S.p[k] < c[k] ? '.bad' : ''), n, ' ', h('b', c[k].toLocaleString('en-US')))), c.mat && h('i' + ((S.p.mats[mat] || 0) < c.mat ? '.bad' : ''), BOSSES[mat].mat, ' ', h('b', `${S.p.mats[mat] || 0}/${c.mat}`)));

// API 每次用新对象替换存档，在构件间切换时复用同一份推荐。
const cache = new WeakMap();
function recommendation(p) {
  if (!cache.has(p)) cache.set(p, recommendGear(p));
  return cache.get(p);
}
function showPlan() {
  const p = S.p, { items, stats } = recommendation(p);
  const rows = items.filter(it => it && it.id !== p.equip[it.slot]);
  modal('换装预览', h('div.drill', compareGear(stats),
    rows.map(it => itemRow(it)),
    h('p.note', '按全队战力推荐。请留意套装和工艺变化。')),
    [['取消'], ['一键换装', () => act('equip/best', {}, () => {
      cur = S.p.equip[slot]; sfx('loot'); toast('换上了 ' + rows.length + ' 件构件');
    }), 'pri']]);
}
function list() {
  const p = S.p; const tabs = h('div.tabs', [['gear', '构件'], ['craft', '打造']].map(([k, n]) => h('button' + (tab === k ? '.on' : ''), { onclick: () => { tab = k; redraw(); } }, n)));
  if (tab === 'craft') return [h('h1', '船坞'), tabs, h('p.note', '图纸到手就能一直用。打造出来的构件等级和你一样，每打十件必出一件幽蓝。'), MAKER_IDS.map((m) => h('section.maker', h('h3', MAKERS[m].n, h('i', MAKERS[m].d)), h('div.bps', SLOT_IDS.map((s) => { const id = bpId(m, s), own = p.bps[id]; return h('button.bp' + (own ? '' : '.no') + (bp === id ? '.on' : ''), { onclick: () => { bp = id; branch = 0; redraw(); setSide(bpInfo(), true); } }, SLOTS[s].n.replace('构件', '')); })))), h('section.maker', h('h3', '首领图纸', h('i', '通关首领关后获得')), h('div.bps', Object.keys(RELICS).map((k) => { const id = 'relic.' + k, own = p.bps[id]; return h('button.bp.relic' + (own ? '' : '.no') + (bp === id ? '.on' : ''), { onclick: () => { bp = id; branch = 0; redraw(); setSide(bpInfo(), true); } }, own ? RELICS[k].n : BOSSES[k].n); })))];
  const st = statsOf(p), eq = equipped(p), L = p.items.filter((i) => i.slot === slot).map((it) => ({ it, d: powerWith(it) })).sort((a, b) => b.d - a.d), gain = recommendation(p).stats.power - st.power;
  return [h('h1', '船坞'), tabs, h('p.power', h('span', '战力 ', h('b', st.power)), h('span', '攻击 ', h('b', Math.round(st.atk))), h('span', '生命 ', h('b', Math.round(st.hp))), h('button.btn.sm', { disabled: gain <= 0, onclick: showPlan }, gain > 0 ? '换装预览 +' + gain : '暂无提升')),
    h('div.six', SLOT_IDS.map((s, i) => { const it = eq[i]; return h('button' + (s === slot ? '.on' : ''), { style: { '--r': it ? color(it.r) : '#555' }, onclick: () => { slot = s; cur = p.equip[s]; redraw(); } }, h('i.pip'), h('b', SLOTS[s].n.replace('构件', '')), h('small', it ? `${it.lv} 级${it.plus ? ' +' + it.plus : ''}` : '空')); })),
    setLine(eq), h('div.items', L.map(({ it, d }) => itemRow(it, { on: it.id === cur, worn: p.equip[slot] === it.id, diff: d, onclick: () => { cur = it.id; redraw(); setSide(itemInfo(), true); sfx('ui'); } }))),
    h('div.row', h('span.note', `仓库 ${p.items.length}/${BAG}`), h('button.btn.sm', { onclick: bulk }, '批量拆解'))];
}
function setLine(eq) { const { sets } = sumPerks(eq), L = Object.entries(sets).filter(([, n]) => n >= 2); return L.length ? h('p.sets-on', L.map(([m, n]) => h('span', h('b', `${MAKERS[m].n} ${n} 件`), MAKERS[m].two[0], n >= 4 ? '；' + MAKERS[m].four[0] : ''))) : h('p.note', '同一家的构件，两件和四件各有加成。'); }
function itemInfo() {
  const p = S.p, it = p.items.find((i) => i.id === cur); if (!it) return h('p.note', '选一件构件看看。'); const worn = p.equip[it.slot] === it.id, M = makerOf(it), c = enhanceCost(p, it), s = salvageGain(it), afford = p.coin >= c.coin && p.steel >= c.steel && p.ember >= c.ember, cc = calibCost(it);
  return h('div.iinfo', { style: { '--r': color(it.r) } }, h('h2', itemName(it)), h('p.meta', h('span.rar', RARITY[it.r].n), h('span', it.lv + ' 级'), h('span', mainStat(it)), it.plus > 0 && h('span', '强化 +' + it.plus)), it.lv > p.lv + 2 && h('p.note', `等级比你高，效力先按 ${p.lv + 2} 级算。`),
    craftText(it) && h('p.special', craftText(it)), it.affix.length > 0 && h('ul.affix', it.affix.map((a, i) => { const [n, v, q] = affixText(a); return h('li', h('span', n), h('b', v), h('i.q', { style: { '--q': q / 100 }, title: `满值的 ${q}%` }), h('button.btn.sm', { disabled: q >= 100 || p.steel < cc.steel || p.coin < cc.coin, title: `帆钢 ${cc.steel}，流明 ${cc.coin}`, onclick: () => act('calib', { id: it.id, i }, () => sfx('forge')) }, q >= 100 ? '满' : '校准')); })),
    it.affix.length > 0 && h('p.note', `校准一次：帆钢 ${cc.steel}，流明 ${cc.coin.toLocaleString('en-US')}。只升不降。`), M && h('p.note', `${M.n}：两件，${M.two[0]}；四件，${M.four[0]}。`),
    !worn && compareGear(statsOf(p, it)),
    h('div.row', worn ? h('span.note', '正装着') : h('button.btn.pri', { onclick: () => act('equip', { id: it.id }, () => { sfx('loot'); toast('换上了'); }) }, '换上'), h('button.btn', { onclick: () => act('lock', { id: it.id }) }, it.lock ? '解锁' : '上锁')),
    it.plus < 15 ? h('div.up', h('p', h('b', `强化到 +${it.plus + 1}`), cost(c)), h('div.row', h('button.btn', { disabled: !afford, onclick: () => act('enhance', { id: it.id, n: 1 }, () => sfx('forge')) }, '强化'), h('button.btn', { disabled: !afford, onclick: () => act('enhance', { id: it.id, n: 5 }, (r) => { sfx('forge'); toast(`强化了 ${r.done} 次`); }) }, '连续强化 5 次'))) : h('p.note', '强化到顶了。'),
    !worn && !it.lock && h('div.row', h('button.btn.dan', { onclick: () => modal('拆解这件构件？', h('p', `会得到帆钢 ${s.steel}${s.ember ? '，余烬 ' + s.ember : ''}。拆了就没了。`), [['留着'], ['拆解', () => act('salvage', { ids: [it.id] }, (r) => toast(`得到帆钢 ${r.got.steel}`)), 'dan']]) }, `拆解，得帆钢 ${s.steel}`)));
}
function bulk() {
  const p = S.p, worn = new Set([...Object.values(p.equip), ...recommendation(p).items.map(it => it?.id)]); let r = 2; const box = h('div'), pick = () => p.items.filter((i) => !worn.has(i.id) && !i.lock && !i.plus && !i.relic && i.craft == null && i.r <= r && powerWith(i) <= 0);
  const draw = () => { const L = pick(), g = L.reduce((a, i) => { const s = salvageGain(i); return [a[0] + s.steel, a[1] + s.ember]; }, [0, 0]); box.replaceChildren(h('div.row', [1, 2, 3, 4].map((k) => h('button.chip' + (k === r ? '.on' : ''), { onclick: () => { r = k; draw(); } }, RARITY[k].n + (k > 1 ? '及以下' : '')))), h('p', `${L.length} 件，能得到帆钢 ${g[0].toLocaleString('en-US')}，余烬 ${g[1]}。`), h('p.note', '保留已装备、上锁、强化或打造的构件，以及单件能提升战力和推荐换装需要的构件。')); }; draw();
  modal('批量拆解', box, [['取消'], ['拆解', (close) => { const ids = pick().map((i) => i.id); if (!ids.length) { toast('没有符合的构件', 1); return false; } act('salvage', { ids }, (x) => { sfx('part'); toast(`拆了 ${x.got.n} 件，帆钢 +${x.got.steel}`); }); return true; }, 'dan']]);
}
function bpInfo() {
  const p = S.p; if (!bp) return h('p.note', phone() ? '' : '左边选一张图纸。'); const relic = bp.startsWith('relic.') ? bp.slice(6) : '', B = relic ? RELICS[relic] : BLUEPRINTS[bp], own = p.bps[bp], c = relic ? relicCost(p, p.lv) : craftCost(p, p.lv), M = relic ? null : MAKERS[B.maker], can = own && p.items.length < BAG && p.steel >= c.steel && p.ember >= c.ember && p.coin >= c.coin && (!relic || (p.mats[relic] || 0) >= c.mat);
  return h('div.iinfo', { style: { '--r': relic ? '#6fb7ff' : '#f2c53d' } }, h('h2', relic ? B.n : `${M.n}·${SLOTS[B.slot].n}`), h('p.meta', h('span', SLOTS[B.slot].n), h('span', p.lv + ' 级')), relic ? h('p.special', B.d) : h('p.note', `两件，${M.two[0]}；四件，${M.four[0]}。`),
    own && h('div.branch', CRAFT[B.slot].map(([n, d], i) => h('button' + (branch === i ? '.on' : ''), { onclick: () => { branch = i; redraw(); setSide(bpInfo(), true); } }, h('b', n), h('i', d)))),
    own ? [cost(c, relic), h('div.row', h('button.btn.pri.big', { disabled: !can, onclick: () => act('craft', { bp, craft: branch }, (r) => { sfx('forge'); made(r.item); }) }, p.items.length >= BAG ? '仓库已满' : '打造')), h('p.note', (relic ? '必出炽白以上。' : '') + `再打 ${10 - ((p.crafts || 0) % 10)} 件必出幽蓝。`)]
      : relic ? h('p.note', `通关「${BOSSES[relic].n}」所在的首领关后获得。`) : h('div.row', h('button.btn.pri', { disabled: p.pages < B.pages, onclick: () => act('blueprint', { bp }, () => { sfx('forge'); toast('拼好了一张图纸'); }) }, `用 ${B.pages} 残页拼出图纸`), h('span.note', '现有 ' + p.pages)));
}
function made(it) { const p = S.p; modal('打造完成', h('div.iinfo', { style: { '--r': color(it.r) } }, h('h2', itemName(it)), h('p.meta', h('span.rar', RARITY[it.r].n), h('span', it.lv + ' 级'), h('span', mainStat(it))), craftText(it) && h('p.special', craftText(it)), h('ul.affix', it.affix.map((a) => { const [n, v] = affixText(a); return h('li', h('span', n), h('b', v)); })), compareGear(statsOf(p, it))), [['先放着'], ['换上', () => { act('equip', { id: it.id }, () => sfx('loot')); }, 'pri']]); }
