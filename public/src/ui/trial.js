import { G } from '../game.js';
import { S } from '../net.js';
import { h, fill, modal, fmt } from './dom.js';
import { clock } from './shell.js';
import { FRAMES, PILOTS, PILOT_IDS } from '../../shared/frames.js';
import { VOLUMES, RULES } from '../../shared/stages.js';
import { DRILLS, trialInit } from '../../shared/trial.js';
import { pilotOk } from '../../shared/economy.js';
import { getMode, MODE_INFO } from './bits.js';

const previous = new Map();
export function trial(frame, options = {}) {
  const p = S.p, o = { frame, pilot: p.pilots[Math.max(0, p.squad.indexOf(frame))], drill: 0, team: false, mode: getMode(), ...options };
  const brief = h('div.drill-brief'), bio = h('div.bio'), team = h('p.note');
  const render = () => {
    const d = DRILLS[o.drill], v = VOLUMES[d.vol - 1], pilot = PILOTS[o.pilot];
    fill(brief, h('b', v.place + ' · ' + RULES[v.rule].n), h('p', d.d));
    fill(bio, pilot ? [h('b', pilot.hab), ' · ' + pilot.hd, h('p.note', pilot.d)] : '不使用驾驶者加成。');
    const { squad } = trialInit(p, o);
    fill(team, squad.map(({f, p}) => FRAMES[f].n + (p ? '（' + PILOTS[p].n + '）' : '')).join(' / '));
  };
  const pick = (label, key, names) => {
    const box = h('div.drill-pick', { role: 'group', 'aria-label': label });
    const sync = () => [...box.children].forEach((b,i) => { b.classList.toggle('on', o[key] === i); b.setAttribute('aria-pressed', o[key] === i); });
    names.forEach((n, i) => box.append(h('button.chip', { onclick: () => { o[key] = i; sync(); render(); } }, n)));
    sync(); return box;
  };
  const body = h('div.drill', pick('试驾场景', 'drill', DRILLS.map(d => d.n)), brief,
    h('label.set', '驾驶者', h('select', { onchange: e => { o.pilot = e.target.value; render(); } },
      ['', ...PILOT_IDS].map(id => h('option', {value: id, selected: o.pilot === id}, id ? PILOTS[id].n + (pilotOk(p, id) ? '' : ' · 试用') : '不安排')))),
    bio, h('label.set', '带上队友', h('input', { type:'checkbox', checked:o.team, onchange: e => { o.team = e.target.checked; render(); } })), team,
    pick('战斗模式', 'mode', MODE_INFO.map(x => x[0])), h('p.note', '限时 90 秒，沿用当前构件和战术卡。试驾不改编队，不耗余辉，也不发奖励。'));
  render();
  modal('试驾 · ' + FRAMES[frame].n, body, [['取消'], ['开始试驾', () => launch(o), 'pri']]);
}
function launch(o) {
  const init = trialInit(S.p, o);
  G.battle({ init, title: '试驾 · ' + init.stage.n, trial: true, mode: o.mode,
    onQuit: () => G.end(),
    onEnd: (_, session) => {
      const B = session.B, dt = B.t / 30, damage = B.dmg[0] || 0, dps = Math.round(damage / dt);
      const key = [o.drill, o.team, S.p.lv].join(), last = previous.get(key);
      const tag = FRAMES[o.frame].n + ' · ' + (PILOTS[o.pilot]?.n || '未安排');
      previous.set(key, { tag, dps });
      const body = h('div.drill', h('h3', tag), h('p.note', B.st.n + (o.team ? ' · 编队' : ' · 单机') + ' · ' + clock(dt * 1000)),
        h('div.readings', [['本机秒伤', dps], ['本机伤害', damage], ['本机承伤', B.taken[0] || 0], ['拆下部位', B.broken.length]].map(([n,k]) => h('span', n, h('b', fmt(k))))),
        last && h('p', '上次同场试驾 · ' + last.tag + '，秒伤 ' + fmt(last.dps)),
        h('p.note', FRAMES[o.frame].skill.n + ' · ' + FRAMES[o.frame].skill.d));
      modal(B.status === 'win' ? '试驾完成' : B.t > B.limit ? '试驾时间到' : '试驾中止', body, [
        ['回机库', () => G.end()], ['调整', () => { G.end(); trial(o.frame, o); }], ['再试一次', () => launch(o), 'pri'],
      ], { sticky: 1 });
    } });
}
