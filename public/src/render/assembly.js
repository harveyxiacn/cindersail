// 模型检视与导出共用一套局部坐标。任何姿态都从装配锚点重算，不累加位移。
import * as THREE from '../../vendor/three/three.module.js';
import { buildMech } from './mechs.js';
import { MOTIONS } from './motions.js';

// 表面材质参数：[金属度, 粗糙度, 光学平涂]；颜色来自顶点；金属漆与钢/金/枪铁按色相区分。
export function finish(r,g,b,glow) {
  if (glow > .6 || (b > 230 && g > 230 && r < 128)) return [0,.21,1]; // 光学件
  const mx=Math.max(r,g,b), mn=Math.min(r,g,b), lum=(r+g+b)/3;
  if (r > 155 && g > 65 && b < 118 && r > g*1.42) return [.98,.13,0]; // 橙铜/警示橙
  if (r > 150 && g > 95 && b < 135 && r > g*1.08 && g > b*1.15) return [1,.1,0]; // 金属金/黄铜
  if (r > 135 && r > g*1.34 && r > b*1.34) return [.95,.14,0]; // 红色金属漆
  if (b > r*1.07 && b > g*.94) return [.94,.14,0]; // 蓝/紫金属漆
  if (g > r*1.02 && g > b*1.08) return [.92,.15,0]; // 绿金属漆
  if (mn > 142) return [.74,.15,0]; // 珠光白/浅灰
  if (lum > 62) return [1,.2,0]; // 银灰/合金钢
  return [.88,.27,0]; // 枪铁/深色内构与橡胶
}

function shift(key, at) {
  const [x,y,z] = at, s = key.endsWith('L') ? 1 : -1;
  const side = /L2?$/.test(key) ? 1 : /R2?$/.test(key) ? -1 : s;
  if (key === 'hips') return [0,0,0];
  if (key === 'torso') return [0,1,0];
  if (key === 'chest') return [0,1.1,0];
  if (key.startsWith('wing') || key.startsWith('binder')) return [side * 2.4, 1.1, -1.2];
  if (key === 'cannon' || key === 'launcher') return [side * 1.9, .8, -.7];
  if (key.startsWith('cable')) return [side * 1.4, -.1, .7];
  if (key === 'monoeye') return [0, 0, .35];
  if (key.startsWith('skirtF') || key === 'skirtB') return [0, 0, Math.sign(at[2]) * 1.3];
  if (key === 'head') return [0,1.26,0];
  if (key === 'lamp') return [0,.03,2.34];
  if (key === 'crown') return [0,1.05,0];
  if (key === 'pack') return [0,0,-1.75];
  if (key === 'breech') return [0,0,1.87];
  if (key === 'wrist') return [0,0,.79];
  if (key === 'shield') return [1.66,0,0];
  if (key.startsWith('arm')) return [2.15*s,.17,0];
  if (key.startsWith('mantle')) return [.6*s,1.46,0];
  if (key.startsWith('fore')) return [.4*s,-1.16,.84];
  if (key.startsWith('skirt')) return [s*.99,0,1.44];
  if (key.startsWith('leg')) return [Math.sign(x)*.92,-.54,Math.sign(z)*.55];
  if (key.startsWith('shin')) return [0,-1.08,0];
  if (key.startsWith('foot')) return [0,-.84,0];
  if (key.startsWith('sail')) return [Math.sign(x)*1.46,Math.sign(y)*.82,Math.sign(z)*.63];
  return new THREE.Vector3(...at).normalize().multiplyScalar(.87).toArray();
}
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function phaseFor(key) {
  if (/^(hips|skirt|torso|cable)/.test(key)) return '内构 · 腰腹与裙甲';
  if (/^chest/.test(key)) return '胸甲';
  if (/^(head|monoeye)/.test(key)) return '头部与独眼';
  if (/^(shoulder|arm|fore|hand)/.test(key)) return '肩甲与手臂';
  if (/^(leg|shin|foot|toe)/.test(key)) return '大腿 · 小腿 · 脚';
  if (/^(pack|wing|binder|dragon|radar)/.test(key)) return '背包与飞翼';
  if (/^(cannon|launcher|extra)/.test(key)) return '追加装甲与肩炮';
  if (/^shield/.test(key)) return '盾牌';
  if (/^(rifle|sword|hawk)/.test(key)) return '武器与挂载';
  if (/^(sail|mast|spar|tape|crown)/.test(key)) return '帆装与灯架';
  if (/^(hull|deck|breech|keel|pan)/.test(key)) return '船体与甲板';
  return '结构件';
}

export class Assembly {
  constructor(id, material, accent = '#44566a') {
    const pal = {a:'#e6e5de',b: id === 'shouye' ? '#286072' : accent, d:'#192434',m:'#889aa9',s:'#ff8223'};
    this.kit = buildMech(id,pal,true);
    this.root = new THREE.Group();
    this.parts = {};
    this.triangles = 0;
    for (const [key,{parent, at, rot, geo}] of Object.entries(this.kit.nodes)) {
      const part = new THREE.Group();
      part.name = key;
      part.userData.baseRot = rot || [0, 0, 0];
      part.rotation.set(...part.userData.baseRot);
      if (geo) {
        const {tone,glow} = geo.attributes, data = new Uint8Array(tone.count*3);
        for(let i=0; i<tone.count; i+=3) {
          const p = i*3, c = tone.array;
          const surface = finish(c[p],c[p+1],c[p+2],glow.getX(i)).map(v => Math.round(v*255));
          for (let j=0;j<3;j++) data.set(surface,p+j*3);
        }
        geo.setAttribute('surface', new THREE.BufferAttribute(data,3,true));
        this.triangles += tone.count / 3;
        part.add(new THREE.Mesh(geo,material));
      }
      part.userData.delta = shift(key,at);
      this.parts[key] = part;
      (parent ? this.parts[parent] : this.root).add(part);
    }
    this.geoKeys = Object.keys(this.kit.nodes).filter((k) => this.kit.nodes[k].geo);
    this.phase = 0;
    // 动作演示的驱动壳：与 actors.js 使用同一套 motions.js 骨骼层。
    this.driver = {
      spin: 0, flut: 0, hitK: 0, hitS: 1,
      set: (key, x = 0, y = 0, z = 0) => {
        const part = this.parts[key]; if (!part) return;
        const b = this.kit.nodes[key]?.rot || [0, 0, 0];
        part.rotation.set(b[0] + x, b[1] + y, b[2] + z);
      },
      off: (key, x = 0, y = 0, z = 0) => {
        const part = this.parts[key], node = this.kit.nodes[key]; if (!part || !node) return;
        part.position.set(node.at[0] + x, node.at[1] + y, node.at[2] + z);
      },
    };
    this.pose(.84,0);
  }
  pose(open, split, build = 1) {
    this.open = open;
    this.split = split;
    this.build = build;
    const parts = this.parts, nodes = this.kit.nodes;
    this.root.rotation.set(0, 0, 0);
    for (const [key,part] of Object.entries(parts)) {
      const a = nodes[key].at, d = part.userData.delta, br = part.userData.baseRot;
      part.position.set(a[0]+d[0]*split, a[1]+d[1]*split, a[2]+d[2]*split);
      part.rotation.set(br[0], br[1], br[2]);
      part.scale.set(1, 1, 1);
      part.visible = true;
    }
    for (const [name,axis,a,b,scale] of this.kit.sails) {
      const part = parts[name], v = a+(b-a)*open;
      if (typeof axis === 'number') part.quaternion.setFromAxisAngle(new THREE.Vector3(Math.cos(axis),0,-Math.sin(axis)),v);
      else part.rotation[axis] = v;
      if (scale) part.scale.set(...scale.map(m=>m+(1-m)*open));
    }
    for (const [name,axis,a,b,scale] of this.kit.hinges || []) {
      const part = parts[name], v = a+(b-a)*open, base = part.userData.baseRot;
      if (typeof axis === 'number') part.quaternion.setFromAxisAngle(new THREE.Vector3(Math.cos(axis),0,-Math.sin(axis)),v);
      else { part.rotation.set(base[0], base[1], base[2]); part.rotation[axis] = base[{x:0,y:1,z:2}[axis]] + v; }
      if (scale) part.scale.set(...scale.map(m=>m+(1-m)*open));
    }
    for (const [name,acts] of this.kit.swaps || []) { const part = parts[name]; if (part) part.visible = acts.includes(''); }
    for(const [name,x,y,d] of this.kit.slides) {
      parts[name].position.x += x*d*open*.55;
      parts[name].position.y += y*d*open*.55;
    }
    // 纸带帆通过放卷延长。仅缩放第一节，后续关节继承展开量。
    for (let i=0;i<this.kit.tape;i++) {
      const tape=parts['tape'+i];
      tape.scale.y=i?1:.55+.95*open;
      tape.rotation.x=i ? .098 : .24+.36*open;
    }
    if (parts.breech) {
      const pose = 1-split;
      if (parts.shield) parts.shield.rotation.set(-.31,-.55,0);
      parts.armL.rotation.z = .146*pose;
      parts.armR.rotation.z = -.167*pose;
      parts.foreL.rotation.x = (parts.shield ? .39 : 1.01)*pose;
      parts.foreR.rotation.x = .46*pose;
      parts.head.rotation.y = .17*pose;
      parts.footL.rotation.y = .17;
      parts.footR.rotation.y = -.17;
    }
    // 组装回放：按节点创建顺序（内构→躯干→头→手臂→腿→背包→追加→盾→武器）逐件滑入。
    if (build < 1) {
      const keys = this.geoKeys, n = keys.length;
      for (let i = 0; i < n; i++) {
        const part = parts[keys[i]]; if (!part) continue;
        const allowed = part.visible, q = clamp01((build - (i / n) * 0.74) / 0.26);
        if (q <= 0) { part.visible = false; continue; }
        const e = q * q * (3 - 2 * q), r = 1 - e, d = part.userData.delta;
        part.visible = allowed;
        part.position.x += d[0] * r * 0.85;
        part.position.y += (d[1] + 0.28) * r * 0.85;
        part.position.z += (d[2] + 0.55) * r * 0.85;
        part.scale.multiplyScalar(0.76 + 0.24 * e);
      }
    }
    this.root.position.set(0, parts.footL ? 2.46*split : 0, 0);
    this.root.updateMatrixWorld(true);
  }
  // 组装回放当前进行到哪个分件阶段。
  stageAt(t) {
    if (t >= 1) return '组装完成';
    const keys = this.geoKeys, n = keys.length || 1;
    let label = phaseFor(keys[0] || '');
    for (let i = 0; i < keys.length; i++) {
      if (t >= (i / n) * 0.74) label = phaseFor(keys[i]); else break;
    }
    return label;
  }
  // 用 motions.js 计算一帧动作姿态；act 取 '' | light | heavy | melee | skill | dash | vent | over。
  applyMotion(act, at, ad, clip, open, dt) {
    const motion = MOTIONS[this.kit.motion]; if (!motion) return;
    this.pose(open, 0);
    if (this.kit.swaps) for (const [name, acts] of this.kit.swaps) {
      const part = this.parts[name]; if (part) part.visible = acts.includes(act);
    }
    const A = this.driver;
    A.flut = act === 'vent' ? 1.4 : (clip.spd || 0) * 0.6;
    A.hitK = 0; A.hitS = 1; A.spin += dt;
    this.phase += dt * (2 + (clip.spd || 0) * 9.5);
    const S = { a: act, at, ad, f: 0, s: 0, spd: clip.spd || 0, ground: true, p: this.phase, hw: clip.hw || 18,
      combo: clip.combo || 0, comboT: 0, open, dead: 0, w: 0, dash: act === 'dash' };
    const pose = motion(A, { stag: clip.stag || 0, stun: 0 }, S) || {};
    this.root.position.set(0, (pose.bob || 0) + (pose.up || 0), 0);
    this.root.rotation.set(pose.leanX || 0, 0, pose.leanZ || 0);
    this.root.updateMatrixWorld(true);
  }
  dispose() {
    this.root.removeFromParent();
    for(const {geo} of Object.values(this.kit.nodes)) geo?.dispose();
  }
}
