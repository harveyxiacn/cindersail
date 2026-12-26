import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRAME_IDS } from '../shared/frames.js';
import { Assembly } from '../public/src/render/assembly.js';
import { encodeGLB } from '../public/src/render/glb.js';
import { buildMech, MECH_IDS } from '../public/src/render/mechs.js';

test('精修机体的战斗网格沿用相同转轴和炮口，精简固定细节', () => {
  const colors={a:'#eeeeee', b:'#965540', d:'#112233', s:'#ff9955', m:'#787878'};
  for(const id of ['dengxin','shouye','shuange','cetian','wanmei','zaku']) {
    const lite=buildMech(id,colors), fine=buildMech(id,colors,true);
    assert.deepEqual(lite.sails,fine.sails);
    assert.deepEqual(lite.muzzle,fine.muzzle);
    assert.deepEqual(Object.keys(lite.nodes),Object.keys(fine.nodes));
    let a=0,b=0;
    for(const [name,node] of Object.entries(fine.nodes)) {
      assert.deepEqual(node.at,lite.nodes[name].at);
      assert.equal(node.parent,lite.nodes[name].parent);
      if(node.geo) {
        assert.ok(Number.isFinite(node.geo.boundingSphere.radius));
        a+=lite.nodes[name].geo.attributes.position.count;
        b+=node.geo.attributes.position.count;
      }
    }
    assert.ok(a<b,id);
  }
});

test('所有帆机重复分解再装配，节点回到原位', () => {
  assert.deepEqual(new Set(MECH_IDS),new Set(FRAME_IDS));
  for(const id of FRAME_IDS) {
    const m=new Assembly(id,null);
    const sample=()=>Object.values(m.parts).map(obj=>obj.matrixWorld.toArray());
    const initial=sample();
    m.pose(0,1);
    assert.notDeepEqual(sample(),initial);
    assert.ok(sample().flat().every(Number.isFinite),id);
    m.pose(.84,0);
    assert.deepEqual(sample(),initial,id);
    m.dispose();
  }
});

test('GLB 保留姿态、父子节点与材质，动画访问器不越界', () => {
  for(const id of FRAME_IDS) {
    const m=new Assembly(id,null);
    m.pose(.67,.28);
    const before=Object.values(m.parts).map(p=>p.matrixWorld.toArray());
    const bytes=encodeGLB(m,id), file=new DataView(bytes.buffer);
    const word=i=>file.getUint32(i,true);
    assert.equal(word(0),0x46546c67);
    assert.equal(word(4),2);
    assert.equal(word(8),bytes.length);
    const end=20+word(12);
    const doc=JSON.parse(new TextDecoder().decode(bytes.slice(20,end)));
    assert.equal(end+8+word(end),bytes.length);
    assert.equal(doc.buffers[0].byteLength,word(end));
    assert.ok(doc.materials.length && doc.meshes.length);
    const edges=doc.nodes.flatMap(n=>(n.children || []).map(i=>[n.name,doc.nodes[i].name]));
    for(const [name,p] of Object.entries(m.parts)) {
      const node=doc.nodes.find(n=>n.name===name);
      assert.deepEqual(node.translation,p.position.toArray().map(x=>x||0));
      if(p.parent!==m.root) assert.ok(edges.some(([a,b])=>a===p.parent.name && b===name));
    }
    for(const v of doc.bufferViews) {
      assert.equal(v.byteOffset%4,0);
      assert.ok(v.byteOffset+v.byteLength<=word(end));
    }
    for(const clip of doc.animations) for(const {sampler,target} of clip.channels) {
      const {input, output}=clip.samplers[sampler];
      assert.ok(doc.nodes[target.node]);
      assert.equal(doc.accessors[input].count,doc.accessors[output].count);
      assert.equal(doc.accessors[output].type,target.path==='rotation'?'VEC4':'VEC3');
    }
    const names = doc.animations.map(a=>a.name);
    assert.ok(names.includes('Assembly'), id);
    assert.ok(names.every((n) => n === 'Sails' || n === 'Assembly'), id);
    assert.deepEqual(Object.values(m.parts).map(p=>p.matrixWorld.toArray()),before);
    m.dispose();
  }
});

test('组装回放按说明书阶段逐件出现，动作演示切换挂载并还原', () => {
  const m = new Assembly('wanmei', null);
  const rest = Object.values(m.parts).map((p) => p.matrixWorld.toArray());
  const countVisible = () => Object.values(m.parts).filter((p) => p.visible).length;
  m.pose(.84, 0, 0);
  assert.equal(countVisible(), 1); // 只有无几何的 root 组可见
  m.pose(.84, 0, .52);
  const half = countVisible();
  assert.ok(half > 5 && half < Object.keys(m.parts).length - 3);
  assert.notEqual(m.stageAt(0), m.stageAt(1));
  const phases = [];
  for (let t = 0; t <= 1.0001; t += .02) { const s = m.stageAt(t); if (phases.at(-1) !== s) phases.push(s); }
  assert.deepEqual(phases, ['内构 · 腰腹与裙甲', '胸甲', '头部与独眼', '肩甲与手臂', '大腿 · 小腿 · 脚', '背包与飞翼', '追加装甲与肩炮', '盾牌', '武器与挂载', '组装完成']);
  m.pose(.84, 0, 1);
  assert.deepEqual(Object.values(m.parts).map((p) => p.matrixWorld.toArray()), rest);

  m.applyMotion('light', 6, 12, {}, .84, .016);
  assert.equal(m.parts.rifleR.visible, true);
  assert.equal(m.parts.swordR.visible, false);
  assert.equal(m.parts.rifleStow.visible, false);
  assert.equal(m.parts.swordStow.visible, true);
  assert.ok(Math.abs(m.parts.armR.rotation.x) > .5);
  m.applyMotion('melee', 9, 18, { combo: 0 }, .84, .016);
  assert.equal(m.parts.rifleR.visible, false);
  assert.equal(m.parts.swordR.visible, true);
  assert.equal(m.parts.rifleStow.visible, true);
  assert.equal(m.parts.swordStow.visible, false);
  assert.ok(Math.abs(m.root.rotation.x) > .001);
  m.applyMotion('vent', 12, 9999, {}, .84, .016);
  assert.ok(Math.abs(m.parts.wingL.rotation.z - m.parts.wingR.rotation.z) > .0);
  m.pose(.84, 0);
  assert.deepEqual(m.root.rotation.toArray().slice(0, 3), [0, 0, 0]);
  assert.equal(m.parts.rifleR.visible, true);
  assert.equal(m.parts.swordR.visible, false);
  assert.deepEqual(Object.values(m.parts).map((p) => p.matrixWorld.toArray()), rest);
  m.dispose();

  const z = new Assembly('zaku', null);
  const zrest = Object.values(z.parts).map((p) => p.matrixWorld.toArray());
  z.applyMotion('melee', 9, 18, { combo: 1 }, .84, .016);
  assert.equal(z.parts.hawkR.visible, true);
  assert.equal(z.parts.rifleR.visible, false);
  assert.equal(z.parts.hawkStow.visible, false);
  assert.equal(z.parts.rifleStow.visible, true);
  z.applyMotion('', 0, 18, {}, .84, .016);
  assert.equal(z.parts.hawkR.visible, false);
  assert.equal(z.parts.rifleR.visible, true);
  z.pose(.84, 0);
  assert.deepEqual(Object.values(z.parts).map((p) => p.matrixWorld.toArray()), zrest);
  z.dispose();
});
