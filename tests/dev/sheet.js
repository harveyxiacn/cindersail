// 造型总览：?kind=mech|foe|boss&ids=a,b&cols=6&open=0..1&heat=0..1&vol=1
import { THREE, Engine, env, printMat } from '../src/render/engine.js';
import { buildMech, MECH_IDS } from '../src/render/mechs.js';
import { FRAMES } from '../shared/frames.js';
import { VOLUMES } from '../shared/stages.js';
const q = new URLSearchParams(location.search), kind = q.get('kind') || 'mech', vol = +(q.get('vol') || 1), heat = +(q.get('heat') ?? 0.75), open = +(q.get('open') ?? 1);
const E = new Engine(document.getElementById('c'), 'high'); const P = VOLUMES[vol - 1].pal; E.palette(P); env.uFog.value.set(900, 1000);
let ids = (q.get('ids') || '').split(',').filter(Boolean); let mod = null; if (kind !== 'mech') mod = await import('../src/render/foes.js'); if (!ids.length) ids = kind === 'mech' ? MECH_IDS : mod.LIST[kind];
const cols = +(q.get('cols') || 6), rows = Math.ceil(ids.length / cols), cw = +(q.get('cw') || 15), ch = +(q.get('ch') || 17), th = env.uSky.value.clone();
const bg = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), printMat()); { const n = bg.geometry.attributes.position.count, c = new Float32Array(n * 3); const m = new THREE.Color(P.mid); for (let i = 0; i < n; i++) c.set([m.r, m.g, m.b], i * 3); bg.geometry.setAttribute('tone', new THREE.BufferAttribute(c, 3)); bg.geometry.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n), 1)); } bg.position.z = -60; E.scene.add(bg);
let tris = 0;
ids.forEach((id, i) => {
  const home = kind === 'mech' ? VOLUMES[FRAMES[id].vol - 1].pal : P; const pal = kind === 'mech' ? { a: P.light, b: home.mid, d: P.ink, m: '#8b9196', s: '#2a1512', g: '#dfe8e8' } : { a: P.foe2, b: P.foe, d: P.ink, m: '#6f6a66', s: '#2a1512', g: '#dfe8e8' };
  const m = kind === 'mech' ? buildMech(id, pal) : mod.buildFoe(id, pal), g = new THREE.Group(), nodes = {}, mat = printMat({ heat });
  for (const k in m.nodes) { const n = m.nodes[k], o = new THREE.Group(); o.position.set(...n.at); if (n.geo) { const x = new THREE.Mesh(n.geo, mat); o.add(x); tris += n.geo.attributes.position.count / 3; } nodes[k] = o; (n.parent ? nodes[n.parent] : g).add(o); }
  for (const [n, ax, a, b, sc] of m.sails) { const o = nodes[n], v = a + (b - a) * open; if (typeof ax === 'number') o.quaternion.setFromAxisAngle(new THREE.Vector3(Math.cos(ax), 0, -Math.sin(ax)), v); else o.rotation[ax] = v; if (sc) o.scale.set(sc[0] + (1 - sc[0]) * open, sc[1] + (1 - sc[1]) * open, sc[2] + (1 - sc[2]) * open); }
  for (const [n, x, y, d] of m.slides || []) nodes[n].position.set(x * (1 + d * open * 0.5), y * (1 + d * open * 0.5), 0);
  const s = +(q.get('s') || 1); g.scale.setScalar(s); g.position.set((i % cols - (cols - 1) / 2) * cw, -Math.floor(i / cols) * ch + ((rows - 1) / 2) * ch - 6 * (ch / 17), 0); g.rotation.order = 'XYZ'; g.rotation.x = +(q.get('rx') ?? 0); g.rotation.y = +(q.get('ry') ?? 0.6); E.scene.add(g);
});
const H = rows * ch * 0.52 / Math.tan((52 / 2) * Math.PI / 180), W = (cols * cw * 0.5) / Math.tan((52 / 2) * Math.PI / 180) / E.cam.aspect; E.cam.position.set(0, 3, Math.max(H, W) + 6); E.cam.lookAt(0, 0, 0); E.cam.far = 2000; E.cam.updateProjectionMatrix(); E.auto = false;
E.render(0.016); E.render(0.016); window.DONE = { tris, calls: E.stat.calls, err: E.r.getContext().getError() }; document.title = 'done';
