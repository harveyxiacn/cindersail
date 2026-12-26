import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trialInit, DRILLS} from '../shared/trial.js';
import {newProfile, statsOf, recommendGear, apply, BAG, salvageGain, battleInit} from '../shared/economy.js';
import {createBattle, step, BTN} from '../shared/kernel.js';
import {FRAME_IDS, PILOT_IDS} from '../shared/frames.js';
import {STAGE} from '../shared/stages.js';
import {replay} from '../shared/replay.js';

test('试驾可借用全部帆机、驾驶者，不修改存档或重复分配队友', () => {
  const p = newProfile('试灯人'), initial = structuredClone(p);
  for (const frame of FRAME_IDS) for (const pilot of PILOT_IDS) {
    const init = trialInit(p, {frame,pilot,team:true,mode:1,drill:1});
    assert.equal(init.squad[0].p, pilot);
    assert.equal(init.squad[0].f, frame);
    assert.deepEqual(init.squad.map(s=>s.drv),[1,2,2]);
    for (const key of ['p','f']) {
      const ids = init.squad.map(s=>s[key]).filter(Boolean);
      assert.equal(ids.length, new Set(ids).size);
    }
  }
  assert.deepEqual(p,initial);
});

test('三种试驾都能独立重放，初始灯芯可在限时内清场', () => {
  const p = newProfile('守灯人');
  for (const drill of DRILLS.keys()) for (const team of [false,true]) {
    const init = trialInit(p, {frame:'dengxin',pilot:'songli',drill,team,mode:2});
    const res = replay(init,[]);
    assert.equal(res.status, 'win', String(drill));
    assert.ok(res.t <= 2700 && res.dmg[0] > 0);
    assert.deepEqual(replay(init,[]), res);
  }
});

test('换装推荐可跨过单件没有提升的情况，且预览不修改存档', () => {
  const p = newProfile('灯行');
  const a = {...p.items[0], id:p.nid++, maker:'hull'}, b = {...p.items[1], id:p.nid++, maker:'hull'};
  p.items.push(a,b);
  const start = structuredClone(p), old = statsOf(p).power;
  assert.equal(statsOf(p,a).power,old);
  assert.equal(statsOf(p,b).power,old);
  const {items,stats} = recommendGear(p);
  assert.ok(stats.power > old);
  assert.deepEqual(p,start);
  for(const it of items) p.equip[it.slot] = it.id;
  assert.deepEqual(statsOf(p),stats);
  assert.deepEqual(recommendGear(p).items,items);
});

test('仓库满时报告列入实际拆解所得，材料只发一次', () => {
  const p = newProfile('回收员'), it = {...p.items[0],id:222,r:4};
  while(p.items.length < BAG) p.items.push({...it,id:p.nid++});
  const before = {...p}, gain = {steel:10,ember:2,items:[it]}, materials = salvageGain(it);
  apply(p,gain);
  assert.equal(gain.over,1);
  for(const k of ['steel','ember']) {
    assert.equal(gain[k], (k==='steel'?10:2) + materials[k]);
    assert.equal(p[k],before[k]+gain[k]);
  }
});

test('半舷船厂四件套只在炽区展帆时获得护盾', () => {
  const p = newProfile('护盾');
  for (const it of p.items) it.maker = 'hull';
  for (const heat of [48,85]) {
    const B = createBattle(battleInit(p,STAGE['1-1'],37,0)), u = B.units[0];
    u.heat = heat;
    for(let i=0;i<12;i++) step(B,{[u.id]:{mx:0,mz:0,ly:-1,b:BTN.vent,tgt:0,part:-1}});
    assert.equal(u.sh, heat > 70 ? u.mhp*0.1 : 0);
  }
});
