// 敌方招式。每一招先生成“预兆”，倒计时结束才生效，所以三种打法看到的是同一份信息。
// 字段：s 形状 c 级别 lay 高度层掩码 dl 延迟出现 w 预兆剩余 a 生效剩余
import { dsin, dcos, datan2, wrap, rnd, rndRange, pick, clamp, PI, TAU } from './math.js';
import { T, DT, HZ, byId, dist, ev, isFoe, layerOf, foeHit, addHeat, addEnemy, shoot, shaded, heal, die, kv, partPos } from './kernel.js';

const bit = (l) => 1 << l;
const frames = (B, u) => B.units.filter((v) => v.alive && v.team !== u.team && (v.kind === 'frame' || v.kind === 'decoy' || v.kind === 'ward'));
function hottest(B, u) { let b = null; for (const v of frames(B, u)) { if (v.b.stealth) continue; const h = v.b.taunt ? 999 : v.heat; if (!b || h > (b.b.taunt ? 999 : b.heat)) b = v; } return b; }

function mk(B, u, a, s, o = {}) {
  const w = Math.max(1, T(a.wind ?? 0.8));
  const h = { id: B.nid++, src: u.id, team: u.team, s, c: a.c || 0, lay: a.lay || 0, x: u.x, z: u.z, yaw: u.yaw, dl: 0, w, w0: w, a: 3, a0: 3,
    dmg: a.dmg || 0, heat: a.heat || 0, slow: a.slow || 0, pool: a.pool || 0, ff: a.ff || 0, hits: [], ...o };
  B.haz.push(h);
  return h;
}

// 返回这一招占用自身多少 tick
export function startAttack(B, u, a, free = false) {
  const t = byId(B, u.tgt), yaw = t ? datan2(t.x - u.x, t.z - u.z) : u.yaw, W = T(a.wind ?? 0.8), n = a.n || 1, gap = T(a.gap || 0);
  if (!free) ev(B, 'cast', { id: u.id, a: a.k, c: a.c || 0, t: W });
  const def = t ? bit(layerOf(t)) : 1;
  switch (a.k) {
    case 'circle': {
      const list = a.at === 'all' ? frames(B, u) : [null];
      for (const v of list) for (let i = 0; i < n; i++) { const h = mk(B, u, a, 'circle', { r: a.r, at: a.at, who: v ? v.id : 0, dl: i * gap, j: i }); if (h.dl === 0) place(B, h); }
      return a.at === 'self' ? W + T(0.2) : Math.round(W * 0.55) + gap * (n - 1);
    }
    case 'cone': mk(B, u, a, 'cone', { r: a.r, ang: a.ang, yaw, lay: a.lay || def, a: 4 }); return W + T(0.35);
    case 'line': case 'beamup': {
      const S = a.salvos || 1;
      for (let s = 0; s < S; s++) for (let i = 0; i < n; i++) mk(B, u, a, 'line', { len: a.len, wid: a.w, yaw: yaw + (i - (n - 1) / 2) * (a.fan || 0), lay: a.lay || (a.k === 'beamup' ? 7 : def), dl: s * T(a.gap || 0.5), aim: S > 1 ? 1 : 0, off: (i - (n - 1) / 2) * (a.fan || 0), up: a.k === 'beamup' ? 1 : 0, a: a.k === 'beamup' ? 12 : 4, a0: a.k === 'beamup' ? 12 : 4 });
      return W + (S - 1) * T(a.gap || 0.5) + T(0.4);
    }
    case 'ring': for (let i = 0; i < n; i++) { const d = T(a.r / a.spd); mk(B, u, a, 'ring', { r: a.r, spd: a.spd, rad: u.r * 0.5, lay: a.lay || 1, w: W + i * gap, w0: W + i * gap, a: d, a0: d }); } return W + (n - 1) * gap + T(0.4);
    case 'sweep': { const d = T(a.dur), sg = a.rev ? -1 : 1; mk(B, u, a, 'sweep', { len: a.len, wid: a.w, y0: yaw - (sg * a.arc) / 2, arc: sg * a.arc, yaw: yaw - (sg * a.arc) / 2, lay: a.lay || def, a: d, a0: d }); return W + d; }
    case 'dial': { const d = T(a.dur); mk(B, u, a, 'dial', { len: a.len, wid: a.w, n, spd: a.spd, yaw: rndRange(B, 0, TAU), lay: a.lay || 1, a: d, a0: d }); return W + d - T(1.5); }
    case 'shots': { const S = a.salvos || 1; mk(B, u, a, 'emit', { n, S, gap: T(a.gap || 0.25), spread: a.spread || 0, spd: a.spd, home: a.home || 0, hot: a.hot || 0, a: 1 + (S - 1) * T(a.gap || 0.25), a0: 0 }); return W + (S - 1) * T(a.gap || 0.25) + T(0.3); }
    case 'charge': { const S = a.salvos || 1; for (let s = 0; s < S; s++) mk(B, u, a, 'charge', { len: a.len, wid: a.w, yaw, dl: s * T(a.gap || 0.6) + (s ? T(0.4) * s : 0), aim: 1, lay: a.lay || def, a: T(0.42), a0: T(0.42) }); return W + T(0.5) + (S - 1) * (T(a.gap || 0.6) + T(0.4)); }
    case 'half': { u.v.side = a.rev ? -(u.v.side || 1) : rnd(B) < 0.5 ? 1 : -1; mk(B, u, a, 'half', { side: u.v.side, yaw: PI, lay: 7 }); return W + T(0.4); }
    case 'netwall': for (let i = 0; i < n; i++) { const d = T((B.R * 2) / a.spd); mk(B, u, a, 'wall', { yaw: PI, spd: a.spd, pos: 0, gapw: a.gapw, gapc: rndRange(B, -0.45, 0.45) * B.R, lay: 7, dl: i * gap, a: d, a0: d }); } return W + (n - 1) * gap;
    case 'flare': mk(B, u, a, 'flare', { lay: 7, r: B.R * 2 }); return W + T(0.5);
    case 'pull': mk(B, u, a, 'pull', { r: a.r, lay: 7, a: T(a.dur), a0: T(a.dur) }); return W + T(a.dur);
    case 'burst': mk(B, u, a, 'circle', { r: a.r, at: 'self', lay: 7, die: 1 }); return W + 5;
    case 'satgun': {
      const left = Math.max(1, 6 - (a.pw || 0));
      if (a.wpn === 'burn') mk(B, u, { ...a, dmg: a.dmg }, 'sweep', { len: B.R * 2.2, wid: 4 + left * 1.1, y0: PI - 0.95, arc: 1.9, yaw: PI - 0.95, lay: 3, ff: 1, a: T(4.2), a0: T(4.2), big: 1 });
      else if (a.wpn === 'tide') { mk(B, u, { ...a, dmg: 0.02 }, 'pull', { r: B.R * 2.4, lay: 7, a: T(2.4), a0: T(2.4), big: 1, ff: 1 }); for (const l of [1, 2, 4].slice(0, 1 + Math.ceil(left / 3))) mk(B, u, { ...a, wind: 4 + l * 0.45, dmg: 0.24 }, 'ring', { r: B.R * 2, spd: 34, rad: 6, lay: l, a: T((B.R * 2) / 34), a0: T((B.R * 2) / 34), ff: 1, big: 1 }); }
      else for (let i = 0; i < 3 + left; i++) mk(B, u, { ...a, wind: 2.6 + i * 0.3, dmg: 0.3 }, 'circle', { r: 11, at: i < 3 ? 'tgt' : 'rand', lay: 7, dl: i * T(0.25), ff: 1, big: 1 });
      ev(B, 'satgun', { id: u.id, wpn: a.wpn, t: W }); return 0;
    }
    default: // 立即型：召唤、治疗、护盾、熄灯、潜没、宣判、残响、回收、砌墙、翻面、倒拨、过秤
      mk(B, u, a, 'cast', { do: a.k, p: a, lay: 0, a: 1 }); return W + T(0.3);
  }
}

function place(B, h) {
  const u = byId(B, h.src); if (!u) { h.dead = 1; return; }
  if (h.s === 'circle') {
    let v = h.who ? byId(B, h.who) : h.at === 'hot' ? hottest(B, u) : h.at === 'self' ? u : byId(B, u.tgt);
    if (h.at === 'rand') { const a = rndRange(B, 0, TAU), d = rndRange(B, 0, B.R * 0.8); h.x = dsin(a) * d; h.z = dcos(a) * d; return; }
    if (!v) v = u;
    const lead = h.at === 'self' ? 0 : 0.35, j = h.j ? 4 : 0;
    h.x = v.x + v.vx * lead + (j ? rndRange(B, -j, j) : 0); h.z = v.z + v.vz * lead + (j ? rndRange(B, -j, j) : 0);
    if (!h.lay) h.lay = h.at === 'self' ? bit(layerOf(u)) | (u.r > 6 ? 1 : 0) : bit(layerOf(v));
  } else if (h.aim) { const t = byId(B, u.tgt); h.x = u.x; h.z = u.z; if (t) { h.yaw = datan2(t.x - u.x, t.z - u.z) + (h.off || 0); if (h.s === 'charge') h.lay = bit(layerOf(t)) | bit(layerOf(u)); } }
}

export function inside(h, x, z, rr = 0) {
  const dx = x - h.x, dz = z - h.z;
  if (h.s === 'circle') return dx * dx + dz * dz < (h.r + rr) * (h.r + rr);
  if (h.s === 'cone') { const d = Math.sqrt(dx * dx + dz * dz); return d < h.r + rr && (d < 3 + rr || Math.abs(wrap(datan2(dx, dz) - h.yaw)) < h.ang * 0.5 + rr / (d + 1)); }
  if (h.s === 'line' || h.s === 'charge') { const s = dsin(h.yaw), c = dcos(h.yaw), f = dx * s + dz * c, l = Math.abs(dx * c - dz * s); return f > -rr && f < h.len + rr && l < h.wid + rr; }
  if (h.s === 'half') { const s = dsin(h.yaw), c = dcos(h.yaw); return (dx * c - dz * s) * h.side > -rr; }
  return false;
}
const lineHit = (h, yaw, x, z, rr) => { const dx = x - h.x, dz = z - h.z, s = dsin(yaw), c = dcos(yaw), f = dx * s + dz * c; return f > 0 && f < h.len && Math.abs(dx * c - dz * s) < h.wid * 0.5 + rr; };

function victims(B, h) { return B.units.filter((v) => v.alive && !v.hide && v.id !== h.src && (h.ff ? v.kind !== 'sat' && v.kind !== 'boss' : v.team !== h.team)); }
const layOk = (h, v) => { const l = layerOf(v); if (h.lay & bit(l)) return true; return v.h > 14 && v.kind !== 'frame' && (h.lay & 3) !== 0; };

function strike(B, h, v, mul = 1) {
  const src = byId(B, h.src);
  if (v.team === 0 || v.kind === 'frame') foeHit(B, src, v, h.dmg * mul, { haz: 1, heat: h.heat, slow: h.slow });
  else foeHit(B, src, v, h.dmg * mul * 1.6, {});
}

function castNow(B, h) {
  const u = byId(B, h.src), p = h.p; if (!u || !u.alive) return;
  switch (h.do) {
    case 'summon': for (let i = 0; i < (p.n || 1); i++) { const a = rndRange(B, 0, TAU), d = u.r + rndRange(B, 6, 16); addEnemy(B, p.d, clamp(u.x + dsin(a) * d, -B.R + 4, B.R - 4), clamp(u.z + dcos(a) * d, -B.R + 4, B.R - 4), u.team); } break;
    case 'heal': if (p.self) { heal(B, u, u.mhp * p.amt); break; } for (const v of B.units) if (v.team === u.team && v.alive && dist(u, v) < p.r + v.r) heal(B, v, v.mhp * p.amt * (v.kind === 'mob' ? 1 : 0.4)); break;
    case 'guard': u.b.guard = T(p.dur); break;
    case 'scale': { const t = byId(B, u.tgt); if (t) { addHeat(B, t, p.heat, true); ev(B, 'say', { id: u.id, s: '还差四十五点。' }); } break; }
    case 'dark': B.dark = T(p.dur); ev(B, 'dark', { t: B.dark }); break;
    case 'submerge': u.hide = true; u.b.sub = T(p.dur); ev(B, 'sub', { id: u.id }); startAttack(B, u, { k: 'circle', at: 'hot', r: 9, n: Math.floor(p.dur / 1.1), gap: 1.1, wind: 1.1, dmg: 0.13, c: 2 }, true); break;
    case 'verdict': { const L = ['plate', 'mirror', 'bare'].filter((x) => x !== u.arm); u.arm = pick(B, L); ev(B, 'verdict', { id: u.id, arm: u.arm }); break; }
    case 'echo': { let c = 0; for (const v of B.units) if (v.alive && v.def === 'canxiang') c++; const F = B.units.filter((v) => v.kind === 'frame' && v.team !== u.team); for (let i = 0; i < p.n && c < p.max && F.length; i++, c++) { const f = pick(B, F), a = rndRange(B, 0, TAU); addEnemy(B, 'canxiang', u.x + dsin(a) * 18, u.z + dcos(a) * 18, u.team, { hpMul: 0.3, echo: f.f }); } break; }
    case 'absorb': { let c = 0; for (const v of B.units) if (v.alive && v.def === 'canxiang' && v.team === u.team) { die(B, v, null); c++; } if (c) heal(B, u, u.mhp * 0.035 * c); break; }
    case 'build': for (let i = 0; i < p.n; i++) { const a = u.yaw + (i - (p.n - 1) / 2) * 0.5, d = rndRange(B, 24, 40); B.props.push({ id: B.nid++, x: u.x + dsin(a) * d, z: u.z + dcos(a) * d, r: 4.4, h: 15, yaw: a, v: 9, t: T(20), hp: 16, team: u.team }); } break;
    case 'flip': B.flipT = 1; ev(B, 'flip', {}); break;
    case 'rewind': heal(B, u, u.mhp * p.amt); break;
  }
}

export function cancelOrange(B, t, all = false) {
  let any = false;
  B.haz = B.haz.filter((h) => { if (h.src !== t.id || h.w <= 0) return true; if (h.c === 1) { any = true; return false; } return !all; });
  if (any || all) t.busy = Math.min(t.busy, T(0.7));
  return any;
}

export function updateHaz(B) {
  if (!B.haz.length) return;
  const now = B.haz; B.haz = [];
  const out = [];
  for (const h of now) {
    const src = byId(B, h.src);
    if (h.dl > 0) { if (--h.dl === 0) place(B, h); if (!h.dead) out.push(h); continue; }
    if (h.w > 0) {
      if (src && src.alive && h.s !== 'circle' && h.s !== 'wall' && h.s !== 'charge') { h.x = src.x; h.z = src.z; }
      if (h.at === 'self' && src && src.alive) { h.x = src.x; h.z = src.z; }
      if (--h.w > 0) { out.push(h); continue; }
      ev(B, 'strike', { s: h.s, x: h.x, z: h.z, yaw: h.yaw, r: h.r, len: h.len, wid: h.wid, ang: h.ang, c: h.c, lay: h.lay, src: h.src, up: h.up, big: h.big, side: h.side });
      if (h.s === 'cast') { castNow(B, h); continue; }
      if (h.s === 'circle' || h.s === 'cone' || h.s === 'line' || h.s === 'half') {
        for (const v of victims(B, h)) if (inside(h, v.x, v.z, v.kind === 'frame' ? 0.8 : v.r * 0.6) && layOk(h, v)) strike(B, h, v);
        if (h.pool) B.zones.push({ k: 'fire', x: h.x, z: h.z, r: h.r * 0.9, t: T(h.pool), team: h.team });
        if (h.die && src) die(B, src, null);
        continue;
      }
      if (h.s === 'flare') { for (const v of victims(B, h)) if (v.kind !== 'ward' && !(v.kind === 'frame' && shaded(B, v))) strike(B, h, v); continue; }
      if (h.s === 'charge' && src) { src.v.cx = dsin(h.yaw) * (h.len / 0.4); src.v.cz = dcos(h.yaw) * (h.len / 0.4); src.v.ct = h.a; }
      out.push(h); continue;
    }
    // 生效中
    if (src && src.alive && h.s !== 'wall' && h.s !== 'ring') { h.x = src.x; h.z = src.z; }
    if (h.s === 'emit') {
      if (src && src.alive && (h.a0++ % h.gap) === 0) {
        const t = h.hot ? hottest(B, src) : byId(B, src.tgt);
        if (t) { for (let i = 0; i < h.n; i++) shoot(B, src, t, { frac: h.dmg, spd: h.spd, rng: 90, off: (i - (h.n - 1) / 2) * (h.n > 1 ? (h.spread * 2) / (h.n - 1) : 0), home: h.home, heat: h.heat, r: 1, kind: 'foe', part: -1 }); ev(B, 'fire', { id: src.id, type: 'foe' }); }
      }
    } else if (h.s === 'ring') {
      h.rad += h.spd * DT;
      for (const v of victims(B, h)) { const d = Math.sqrt((v.x - h.x) * (v.x - h.x) + (v.z - h.z) * (v.z - h.z)); if (Math.abs(d - h.rad) < 1.6 + (v.kind === 'frame' ? 0.6 : v.r * 0.5) && layOk(h, v) && !h.hits.includes(v.id)) { h.hits.push(v.id); strike(B, h, v); } }
      if (h.rad > h.r) h.a = 0;
    } else if (h.s === 'sweep' || h.s === 'dial') {
      if (h.s === 'sweep') h.yaw = h.y0 + h.arc * (1 - h.a / h.a0); else h.yaw += h.spd * DT;
      const n = h.s === 'dial' ? h.n : 1;
      for (const v of victims(B, h)) {
        const k = h.hits.find((q) => q[0] === v.id); if (k && B.t - k[1] < 24) continue; if (!layOk(h, v)) continue;
        for (let i = 0; i < n; i++) if (lineHit(h, h.yaw + (i * TAU) / n, v.x, v.z, v.kind === 'frame' ? 0.8 : v.r * 0.5)) {
          if (h.big && v.kind === 'frame' && covered(B, h, v)) break;
          if (k) k[1] = B.t; else h.hits.push([v.id, B.t]); strike(B, h, v); break;
        }
      }
    } else if (h.s === 'charge') {
      for (const v of victims(B, h)) if (!h.hits.includes(v.id) && src && dist(src, v) < src.r + h.wid * 0.6 + 1.6 && layOk(h, v)) { h.hits.push(v.id); strike(B, h, v); }
    } else if (h.s === 'wall') {
      h.pos += h.spd * DT; const s = dsin(h.yaw), c = dcos(h.yaw);
      for (const v of victims(B, h)) { const dx = v.x - h.x, dz = v.z - h.z, f = dx * s + dz * c, l = dx * c - dz * s; if (Math.abs(f - h.pos) < 1.8 && Math.abs(l - h.gapc) > h.gapw * 0.5 && !h.hits.includes(v.id)) { h.hits.push(v.id); strike(B, h, v); } }
    } else if (h.s === 'pull') {
      for (const v of victims(B, h)) { if (v.kind !== 'frame' && v.kind !== 'mob') continue; const dx = h.x - v.x, dz = h.z - v.z, d = Math.sqrt(dx * dx + dz * dz) + 0.1; if (d < h.r && d > 8 && v.inv <= 0) { const f = 13 * DT; v.x += (dx / d) * f; v.z += (dz / d) * f; if (h.a % 20 === 0) strike(B, h, v); } }
    }
    if (--h.a > 0) out.push(h); else if (h.s === 'charge' && src) { delete src.v.cx; }
  }
  B.haz = out.concat(B.haz);
}
function covered(B, h, v) {
  const dx = v.x - h.x, dz = v.z - h.z, d = Math.sqrt(dx * dx + dz * dz) + 1e-6;
  for (const p of B.props) { const f = ((p.x - h.x) * dx + (p.z - h.z) * dz) / d; if (f < 4 || f > d - 1) continue; if (Math.abs((p.x - h.x) * dz - (p.z - h.z) * dx) / d < p.r && v.y < p.h - 3) return true; }
  return false;
}

// 站在 (x,z,层) 上，hor 个 tick 内预计会吃到多少（基准生命比例）
// pass：true 只看会扫过去的（环、扫射、网墙），false 只看固定范围的，省略则全看
const SWEEPING = { ring: 1, sweep: 1, dial: 1, wall: 1 };
export function danger(B, u, x, z, ly, hor, pass) {
  let sum = 0;
  for (const h of B.haz) {
    if (h.dl > 0 || (h.team === u.team && !h.ff) || h.src === u.id) continue;
    if (h.s === 'emit' || h.s === 'cast') continue;
    if (pass !== undefined && pass !== !!SWEEPING[h.s]) continue;
    if (h.lay && !(h.lay & bit(ly))) continue;
    let on = false;
    const dx = x - h.x, dz = z - h.z;
    if (h.s === 'circle' || h.s === 'cone' || h.s === 'line' || h.s === 'half' || (h.s === 'charge' && h.w > 0)) on = h.w <= hor && inside(h, x, z, 1.6);
    else if (h.s === 'ring') { const d = Math.sqrt(dx * dx + dz * dz), t = h.w + ((d - h.rad) / h.spd) * HZ; on = d < h.r + 2 && t > -4 && t < hor; }
    else if (h.s === 'sweep') {
      if (h.w <= hor) { const d = Math.sqrt(dx * dx + dz * dz); if (d < h.len) { const pad = (h.wid * 0.5 + 2) / (d + 1), cur = h.w > 0 ? h.y0 : h.yaw, sg = h.arc > 0 ? 1 : -1, rest = Math.abs(h.arc) * (h.w > 0 ? 1 : h.a / h.a0); let r = wrap(datan2(dx, dz) - cur) * sg; if (r < -pad) r += TAU; on = r < rest + pad && (h.w + (r / Math.abs(h.arc)) * h.a0) < (hor > 8 ? hor + 20 : hor); } }
    } else if (h.s === 'dial') {
      if (h.w <= hor) { const d = Math.sqrt(dx * dx + dz * dz); if (d < h.len) { const pad = (h.wid * 0.5 + 2) / (d + 1), sg = h.spd > 0 ? 1 : -1, st = TAU / h.n; let r = wrap(datan2(dx, dz) - h.yaw) * sg; r = r - Math.floor((r + pad) / st) * st; on = h.w + (r / Math.abs(h.spd)) * HZ < Math.min(hor, 26); } }
    } else if (h.s === 'wall') { const s = dsin(h.yaw), c = dcos(h.yaw), f = dx * s + dz * c, l = dx * c - dz * s, t = h.w + ((f - h.pos) / h.spd) * HZ; on = t > -3 && t < (hor > 8 ? hor + 10 : hor) && Math.abs(l - h.gapc) > h.gapw * 0.5 - 2; }
    else if (h.s === 'flare') on = h.w <= Math.max(hor, T(3.2)) && !shaded(B, { x, z, y: ly * 15 });
    if (on) sum += h.dmg * (h.c === 2 ? 1.4 : 1) + (h.heat > 10 ? 0.03 : 0);
  }
  if (pass !== true) for (const zn of B.zones) if (zn.k === 'fire' && zn.team !== u.team && ly === 0) { const dx = x - zn.x, dz = z - zn.z; if (dx * dx + dz * dz < zn.r * zn.r) sum += 0.05; }
  return sum;
}
