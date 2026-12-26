// 模型检视与导出共用一套局部坐标。任何姿态都从装配锚点重算，不累加位移。
import * as THREE from '../../vendor/three/three.module.js';
import { buildMech } from './mechs.js';

export function finish(r,g,b,glow) {
  if (glow > .6 || (b > 230 && g > 230 && r < 128)) return [0,.21,1]; // 光学件
  if (r > 170 && r > g*1.18 && g > 105 && b < 130) return [.8,.29,0];
  if (Math.max(r,g,b) < 166 || (r < 202 && b > r && g > r && b-g < 20)) return [.73,.34,0];
  return [.18,.385,0]; // 漆面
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
    this.pose(.84,0);
  }
  pose(open, split) {
    this.open = open;
    this.split = split;
    const parts = this.parts, nodes = this.kit.nodes;
    for (const [key,part] of Object.entries(parts)) {
      const a = nodes[key].at, d = part.userData.delta;
      part.position.set(a[0]+d[0]*split, a[1]+d[1]*split, a[2]+d[2]*split);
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
    this.root.position.y = parts.footL ? 2.46*split : 0;
    this.root.updateMatrixWorld(true);
  }
  dispose() {
    this.root.removeFromParent();
    for(const {geo} of Object.values(this.kit.nodes)) geo?.dispose();
  }
}
