// 夜原：菜单背后的场景。归航塔、站着的编队，还有远处别人的塔。每个页面换一个机位。
import { THREE, printMat, Inst, env } from './engine.js';
import { World } from './world.js';
import { Kit } from './geo.js';
import { Actor } from './actors.js';
import { buildMech } from './mechs.js';
import { buildFoe } from './foes.js';
import { mechPal, foePal } from '../battle/view.js';
import { VOLUMES } from '../../shared/stages.js';
import { BOSSES } from '../../shared/bosses.js';

const V = (a) => new THREE.Vector3(...a);
// [相机位置, 注视点, 视角]。相机在 -z 看向 +z，机体转身面向相机
const VIEWS = {
  title: [[-26, 5, -40], [20, 27, 40], 50], home: [[-1.5, 6, -29], [0.5, 6.5, 4], 44], map: [[0, 60, -92], [0, 4, 24], 48],
  hangar: [[0, 8.5, -25], [0, 6.6, 0], 44], dock: [[-13, 10, -15], [0, 8, 0], 46], tower: [[-14, 8, -22], [22, 42, 62], 52], raid: [[-6, 5, -34], [0, 19, 44], 52],
};
const TOWER = [24, 0, 64];

function tower(P) {
  const k = new Kit({ a: P.light, b: P.mid, d: P.ink, m: '#8b9196', s: '#2a1512' });
  k.lathe([[17, 0], [15.5, 3], [11, 5], [10, 9], [8, 11]], 'b', { n: 10 }).lathe([[7.8, 11], [6.2, 42], [5.4, 66]], 'a', { n: 10 });
  for (const y of [11, 26, 43, 58]) k.ring(7.9 - y * 0.036, 0.55, 'd', { n: 10, m: 4, y });
  for (let i = 0; i < 22; i++) { const y = 15 + ((i * 7.3) % 48), a = i * 2.4, r = 7.75 - y * 0.036; k.box(0.9, 1.9, 0.5, 's', { x: Math.sin(a) * r, y, z: Math.cos(a) * r, ry: a, glow: 1 }); }
  // 三层船坞伸臂，吊着绞索
  [[14, 0.5], [21, 2.7], [31, 4.6]].forEach(([y, a], i) => { const L = 15 - i * 2.4, s = Math.sin(a), c = Math.cos(a); k.box(5, 0.9, L, 'b', { x: s * (6 + L / 2), y, z: c * (6 + L / 2), ry: a }); k.strut([s * 7, y - 7, c * 7], [s * (4 + L), y - 0.4, c * (4 + L)], 0.35, 'd'); k.strut([s * (5 + L), y, c * (5 + L)], [s * (5 + L), y - 6, c * (5 + L)], 0.12, 'd'); k.box(1.6, 1.6, 1.6, 'm', { x: s * (5 + L), y: y - 6.6, z: c * (5 + L), ry: a }); });
  k.lathe([[5.4, 65], [9, 67], [9.4, 68.4], [5, 68.6]], 'd', { n: 10 }).cyl(4.4, 4.4, 8, 's', { y: 72.6, n: 10, glow: 1 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; k.strut([Math.sin(a) * 4.7, 68, Math.cos(a) * 4.7], [Math.sin(a) * 4.7, 77, Math.cos(a) * 4.7], 0.22, 'd'); }
  k.lathe([[5.4, 76.6], [6.2, 78], [2, 82]], 'b', { n: 10 });
  k.node('dish', 'root', 0, 84, 0).lathe([[0, 0], [7, 1], [13, 4], [16.5, 8], [16, 8.4], [12, 4.8], [6, 1.9], [0, 1]], 'a', { n: 16, rx: -0.62 }).strut([0, -3, 0], [0, 1, 0], 0.8, 'd').strut([0, 1, 0], [0, 10.4, 6.8], 0.2, 'd').ball(1.5, 's', { x: 0, y: 10.8, z: 7.2, glow: 1 });
  k.spin('dish', 'y', 0.05); return k.build();
}
// 系泊台与导引灯随编队移动，所有静态部件共用一份几何体。
function mooring(P) {
  const k = new Kit({ a: P.mid, b: P.deep, d: P.ink, s: P.heat });
  k.cyl(5, 5.2, 0.2, 'b', { n: 24, y: -0.05 })
    .cyl(4.6, 4.7, 0.12, 'a', { n: 24, y: 0.08 })
    .cyl(3.1, 3.2, 0.06, 'b', { n: 20, y: 0.12 })
    .ring(3.75, 0.065, 'd', { n: 24, m: 4, y: 0.14 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    k.box(1.12, 0.18, 0.34, 's', { x: Math.sin(a)*4.82, y: 0.11, z: Math.cos(a)*4.82, ry: a, glow: 1 });
  }
  return k.flat();
}
function beacon(P) { const k = new Kit({ a: P.mid, b: P.deep, d: P.ink, m: P.mid, s: '#2a1512' }); k.lathe([[2.6, 0], [1.6, 3], [1.1, 17]], 'a', { n: 6 }).cyl(1.5, 1.5, 3, 's', { y: 18.4, n: 6, glow: 1 }).lathe([[1.9, 19.8], [0, 22]], 'd', { n: 6 }); return k.flat(); }

export class Night {
  constructor(E) { this.E = E; this.t = 0; this.act = []; this.pos = V(VIEWS.title[0]); this.at = V(VIEWS.title[1]); this.fov = 50; this.off = [0, 0]; this.want = [0, 0]; this.view = 'title'; this.turn = 0; this.spin = 0; this.lights = []; this.B = { props: [], dark: 0 }; }
  place(vol) {
    if (this.vol === vol) return; this.vol = vol; this.P = VOLUMES[vol - 1].pal; this.clear(); this.world = new World(this.E, VOLUMES[vol - 1], 90);
    this.B.props = [[-46, 26, 0], [-66, 70, 1], [58, 12, 2], [70, 96, 0], [-30, 104, 1], [-74, -8, 2], [4, 128, 0]].map(([x, z, v], i) => ({ id: i + 1, x, z, v, r: 5 + (i % 3) * 2, h: 14 + ((i * 5) % 11), yaw: i * 1.3, t: -1 }));
    this.tower = new Actor(this.E.scene, tower(this.P), { heat: 1 }); this.tower.root.position.set(...TOWER); this.towerHeat = 0.85;
    this.pads = new Inst(this.E.scene, mooring(this.P), 3);
    this.far = new Inst(this.E.scene, beacon(this.P), 80, printMat({ heat: 1 }));
  }
  clear() { this.pads?.dispose(); this.world?.dispose(); this.tower?.dispose(); this.far?.dispose(); this.boss?.dispose(); this.boss = null; this.bossId = ''; for (const a of this.act) a.a.dispose(); this.act = []; this.key = ''; }
  // 站出来的机体：一台居中，三台成排
  squad(ids) {
    const key = ids.join(); if (key === this.key) return; this.key = key; for (const a of this.act) a.a.dispose(); const n = ids.length;
    this.act = ids.map((id, i) => ({ id, a: new Actor(this.E.scene, buildMech(id, mechPal(id, this.P), n === 1), { heat: 0.35 }), x: n === 1 ? 0 : [0, -9.4, 11.2][i], z: n === 1 ? 0 : [-7, 5, 6][i], yaw: Math.PI + (n === 1 ? 0.35 : [-0.25, -0.22, 0.32][i]), u: { alive: true, act: 'idle', at: 0, ad: 1, vx: 0, vz: 0, heat: 40, b: {}, v: { combo: 0 } }, ph: i * 2.1 }));
  }
  showBoss(id) { if (this.bossId === id) return; this.boss?.dispose(); this.boss = null; this.bossId = id; if (!id) return; const D = BOSSES[id]; this.boss = new Actor(this.E.scene, buildFoe(D.model || id, foePal(this.P)), { heat: 0.9 }); this.bossD = D; }
  look(v, cut) { if (this.view !== v) this.spin = 0; this.view = v; if (v === 'hangar' && matchMedia('(prefers-reduced-motion: reduce)').matches) this.cut = true; if (v !== 'raid') this.showBoss(''); if (cut) this.cut = true; }
  // 让出界面占用的区域：free = 没被面板盖住的矩形 [左, 上, 右, 下]
  free(l, t, r, b) { this.want = [(l + r) / 2 - innerWidth / 2, (t + b) / 2 - innerHeight / 2, Math.min((r - l) / innerWidth, 1), Math.min((b - t) / innerHeight, 1)]; }
  drag(dx) { this.spin += dx * 0.009; }
  frame(dt) {
    dt = Math.min(dt, 0.1); this.t += dt; const E = this.E, c = E.cam, [p, l, f] = VIEWS[this.view] || VIEWS.home, k = this.cut ? 1 : 1 - Math.exp(-dt * 3.4); this.cut = false;
    const P = V(p), L = V(l), aspect = c.aspect * (this.want[2] ?? 1);
    const need = this.view === 'home' ? 1.17 : this.view === 'hangar' ? 0.68 : 0.8;
    const narrow = Math.max(1, Math.min(3.6, need / Math.max(0.18, aspect))); P.sub(L).multiplyScalar(narrow).add(L); P.x += Math.sin(this.t * 0.16) * 0.9; P.y = Math.max(3, P.y + Math.sin(this.t * 0.21) * 0.4);
    this.pos.lerp(P, k); this.at.lerp(L, k); this.fov += (f - this.fov) * k; for (const i of [0, 1]) this.off[i] += (this.want[i] - this.off[i]) * k;
    c.position.copy(this.pos); c.lookAt(this.at); c.fov = this.fov; c.setViewOffset(E.w, E.h, -this.off[0], -this.off[1], E.w, E.h);
    this.pads.begin();
    for (const a of this.act) {
      a.a.root.visible = this.view !== 'raid' && this.view !== 'title';
      if (!a.a.root.visible) continue;
      const pulse = Math.sin(this.t * 0.5 + a.ph);
      a.u.heat = 49 + pulse * 15;
      a.u.b.gust = a.id === 'dengxin';
      this.pads.put(a.x, 0, a.z, 0, 0, 0, 1, 1, 1, 0.44 + pulse * 0.09);
      a.a.frame(a.u, a.x, 0.16, a.z, a.yaw + (this.act.length === 1 ? this.spin : 0), dt, 1);
    }
    this.pads.end();
    if (this.boss) { const u = { alive: true, kind: 'boss', def: this.bossId, vx: 0, vz: 0, stag: 0, stun: 0, cast: null, hide: 0, h: this.bossD.h || 30, r: this.bossD.r || 10, b: {}, id: 1, chg: null, parts: [] }; this.boss.foe(u, 0, this.bossD.y || 0, 58, Math.PI + Math.sin(this.t * 0.12) * 0.16, dt, { st: { rule: '' } }); }
    this.tower.common(dt, { parts: [] }); this.tower.fx.x = this.towerHeat + Math.sin(this.t * 1.7) * 0.08; this.tower.root.visible = this.view !== 'raid' && this.view !== 'hangar';
    this.far.begin(); for (const [a, d, h] of this.lights) this.far.put(Math.sin(a) * d, -1, Math.cos(a) * d, 0, a, 0, h, h, h, 0.9); this.far.end();
    this.world.update(this.B, dt, this.t); env.uFreeze.value = 0; E.render(dt);
  }
  // 别人的塔：按玩家编号固定位置，越近期活跃越近
  setLights(rows) { this.lights = rows.slice(0, 80).map(([id, , lv, , ago]) => { const q = Math.abs(Math.sin(id * 12.9898) * 43758.5453) % 1, w = Math.abs(Math.sin(id * 78.233) * 12543.123) % 1; return [-1.25 + q * 2.5, 150 + w * 130 + Math.min(60, ago / 60), 0.7 + lv / 80]; }); }
  dispose() { this.clear(); this.vol = 0; const c = this.E.cam; if (c.view?.enabled) c.clearViewOffset(); }
}
