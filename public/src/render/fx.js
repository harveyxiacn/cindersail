// 特效：预兆图形、弹体、光束、爆烟、火花、冲击环、影子。全部用对象池，不在战斗中新建材质。
import { THREE, env, printMat, glowMat, Inst, COMMON, OUT } from './engine.js';
const H = Math.PI / 2, LY = [0, 15, 30], tone = (g) => { const n = g.attributes.position.count; g.setAttribute('tone', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('glow', new THREE.BufferAttribute(new Float32Array(n), 1)); return g; };
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// 一张大平面，形状全在片元里用距离场画，所以边缘永远清楚
const HAZ_VS = `out vec3 vP; out float vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vec4 v=viewMatrix*w; vD=-v.z; gl_Position=projectionMatrix*v; }`;
const HAZ = /* glsl */`
in vec3 vP; in float vD; uniform float uS,uYaw,uProg,uAct,uLvl,uFaint; uniform vec2 uO; uniform vec4 uA,uB; uniform vec4 uCov[8]; uniform float uArena;
float wrapA(float a){ return mod(a+3.14159265,6.2831853)-3.14159265; }
float rect(float f,float l,float len,float w){ return max(abs(l)-w,max(-f,f-len)); }
void main(){ vec2 p=vP.xz-uO; float s=sin(uYaw),c=cos(uYaw); float f=p.x*s+p.y*c,l=p.x*c-p.y*s; float d=length(p); float sd=1e3,fill=0.,soft=1e3; vec2 st=vec2(f,l);
 if(uS<1.5){ sd=d-uA.x; fill=d/uA.x; }
 else if(uS<2.5){ float a=abs(wrapA(atan(p.x,p.y)-uYaw)); sd=max(d-uA.x,(a-uA.y*.5)*max(d,2.)); fill=d/uA.x; }
 else if(uS<3.5){ sd=rect(f,l,uA.x,uA.y); fill=f/uA.x; }
 else if(uS<4.5){ sd=uAct>.5?abs(d-uA.z)-1.4:d-6.*uProg-2.; soft=abs(d-uA.x)-.25; fill=0.; }
 else if(uS<5.5){ float a=wrapA(atan(p.x,p.y)-uA.z); if(uA.w<0.) a=-a; if(a<-.1) a+=6.2831853; float ar=abs(uA.w); soft=max(d-uA.x,max(-a,a-ar)*max(d,2.)); sd=rect(f,l,uA.x,uA.y*.5); fill=1.; }
 else if(uS<6.5){ sd=1e3; for(int i=0;i<4;i++){ if(float(i)>=uB.x) break; float a=uYaw+float(i)*6.2831853/uB.x; float ff=p.x*sin(a)+p.y*cos(a),ll=p.x*cos(a)-p.y*sin(a); float q=rect(ff,ll,uA.x,uA.y*.5); if(q<sd){ sd=q; st=vec2(ff,ll); } } fill=1.; }
 else if(uS<7.5){ sd=max(-(l*uA.x),length(vP.xz)-uArena); fill=abs(l)/uArena; }
 else if(uS<8.5){ float q=abs(l-uA.z)-uA.y*.5; sd=max(max(abs(f-uA.x)-1.5,-q),length(vP.xz)-uArena); soft=max(max(-(f-uA.x),f-uA.x-26.),-q); fill=1.; }
 else if(uS<9.5){ sd=d-uA.x; fill=fract(d*.09+uTime*1.6); }
 else if(uS<10.5){ sd=length(vP.xz)-uArena; float sh=0.; for(int i=0;i<8;i++){ if(uCov[i].z<=0.) continue; vec2 q=uCov[i].xy-uO; float L=length(q); vec2 n=q/L; float ff=dot(p,n)-L,ll=abs(p.x*n.y-p.y*n.x); if(ff>0.&&ff<20.&&ll<uCov[i].z+.6) sh=1.; } if(sh>.5) sd=2.; fill=1.; }
 else { sd=d-uA.x; fill=1.; }
 float r=dotp(gl_FragCoord.xy,4.6,.35); vec3 ink=uInk; vec3 col=uLvl<.5?uLight:uLvl<1.5?vec3(1.,.55,.12):uLvl<2.5?vec3(1.,.16,.2):uLvl<3.5?vec3(1.,.42,.1):uLvl<4.5?mix(uLight,vec3(.4,.95,.9),.6):vec3(.62,.66,1.); float a=0.; vec3 o=col;
 if(sd<0.){ float edge=smoothstep(-.75,-.35,sd); float inn=step(fill,uProg); float hatch=uLvl<.5?step(r,.24):uLvl<1.5?step(.5,fract((st.x+st.y)*.34-uTime*1.5)):uLvl<2.5?step(.34,fract((st.x-st.y)*.42)):step(r,.34);
  a=max(edge,mix(.2,.72,inn)*mix(.55,1.,hatch)); if(uAct>.5){ a=max(a,.86); o=mix(col,vec3(1.,.97,.9),.35+.3*step(r,.4)); } else { o=mix(mix(ink,col,.25+.75*hatch),col,.4); o=mix(o,mix(vec3(1.),col,uLvl<.5?0.:.25),edge); } }
 else if(sd<.45) { a=.75; o=ink; } else if(soft<0.){ a=.2*step(r,.34)+smoothstep(-.6,-.1,soft)*.5; }
 a*=mix(1.,.3,uFaint)*(uS>10.5?.75:1.); if(a<.02) discard; o=mix(o,uSky,smoothstep(uFog.x,uFog.y,vD)*.4); oC=vec4(o,a); oN=vec4(0.); }`;
const CODE = { circle: 1, cone: 2, line: 3, ring: 4, sweep: 5, dial: 6, half: 7, wall: 8, pull: 9, flare: 10, charge: 3 };

// 烟团和火光：永远朝向镜头的纸片，扇贝边、墨线、网点。iFx = 寿命进度、随机种子、—、形状（0 烟团 1 星芒）；iCol.a = 发热
const CLOUD_VS = `in vec4 iFx; in vec4 iCol; uniform vec3 uSun; out vec2 vU; out vec4 vF,vK; out vec3 vS; out float vD;
void main(){ vec4 v=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.); float s=min(length(instanceMatrix[0].xyz),-v.z*.21/max(projectionMatrix[0][0],projectionMatrix[1][1])); /* 贴着镜头时不许糊住画面 */ v.xy+=position.xy*s*1.25; v.z+=s*.35; vU=position.xy; vF=iFx; vK=iCol; vS=normalize((viewMatrix*vec4(uSun,0.)).xyz); vD=-v.z; gl_Position=projectionMatrix*v; }`;
const CLOUD = /* glsl */`
in vec2 vU; in vec4 vF,vK; in vec3 vS; in float vD;
void main(){ float q=vF.x,sd=vF.y,L=length(vU),a=atan(vU.y,vU.x)+sd*6.283; vec2 fc=gl_FragCoord.xy; float r=dotp(fc,4.4,.5); vec3 c=vK.rgb; float e=0.;
 if(vF.w>.5){ float n=9.+floor(sd*5.); float k=pow(abs(cos(a*n*.5)),5.)*(.55+.45*fract(sin(floor(a*n/6.283+.5)*12.9+sd*40.)*437.)); float ed=(.3+.68*k)*(1.-q*.55); if(L>ed) discard; vec3 h=L<ed*.62?vec3(1.,.98,.9):c; oC=vec4(L>ed-.035?mix(uInk,c,.35):h,.95*(1.-q)); oN=vec4(.5,.5,1.,vD); return; }
 float n=5.+floor(sd*4.); float ed=.7+.24*abs(sin(a*n*.5))+.05*sin(a*2.+sd*20.); if(L>ed) discard;
 if(q>.42&&r<(q-.42)*1.35) discard;
 float w=L/ed; vec3 nn=vec3(vU/ed,sqrt(max(0.,1.-w*w))); float nl=dot(nn,vS); vec3 dark=mix(c*.42,uDeep,.45); vec3 o=mix(dark,c,step(r,smoothstep(-.15,.7,nl)*.8));
 if(vK.a>0.){ float t=vK.a*(1.3-w*.75)*(1.-smoothstep(.05,.8,q)*1.05)+(.36-r)*.3; vec3 hc=t>.78?vec3(1.,.97,.86):t>.36?c:mix(uInk,c,.3); o=hc; e=vK.a*smoothstep(.3,.8,t)*(1.-q*.5); }
 float line=smoothstep(.0,.03,.06-(ed-L)); o=mix(o,uInk,line*.92); e*=1.-line; o=fogged(o,vD,fc); oC=vec4(o,e); oN=vec4(.5,.5,1.,vD); }`;
const cloudMat = () => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: CLOUD_VS, fragmentShader: `${OUT}\n${COMMON}\n${CLOUD}`, uniforms: { ...env } });

export class Fx {
  constructor(E, P, R) {
    this.E = E; this.R = R; const S = (this.S = E.scene); this.heat = rgb(P.heat); this.light = rgb(P.light); this.foe = [1, 0.3, 0.24]; this.ink = rgb(P.ink); this.foe2 = rgb(P.foe2); this.mid = rgb(P.mid);
    const plane = new THREE.PlaneGeometry(2, 2); plane.rotateX(-H); this.plane = plane; this.cov = Array.from({ length: 8 }, () => new THREE.Vector4());
    this.haz = Array.from({ length: 54 }, () => { const m = new THREE.Mesh(plane, glowMat(HAZ, { vs: HAZ_VS, u: { uS: { value: 1 }, uYaw: { value: 0 }, uProg: { value: 0 }, uAct: { value: 0 }, uLvl: { value: 0 }, uFaint: { value: 0 }, uO: { value: new THREE.Vector2() }, uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uCov: { value: this.cov }, uArena: { value: R } } })); m.material.blending = THREE.CustomBlending; m.material.blendSrc = THREE.SrcAlphaFactor; m.material.blendDst = THREE.OneMinusSrcAlphaFactor; m.material.blendSrcAlpha = THREE.ZeroFactor; m.material.blendDstAlpha = THREE.OneFactor; m.visible = false; m.frustumCulled = false; m.renderOrder = 2; S.add(m); return m; });
    const bolt = tone(new THREE.OctahedronGeometry(1, 0)), box = tone(new THREE.BoxGeometry(1, 1, 1)); this.shots = new Inst(S, bolt, 260); this.puffs = new Inst(S, new THREE.PlaneGeometry(2, 2), 260, cloudMat()); this.bits = new Inst(S, box, 320);
    const disc = tone(new THREE.CircleGeometry(1, 20)); disc.rotateX(-H); this.shade = new Inst(S, disc, 70); this.stem = new Inst(S, box, 70); this.beamI = new Inst(S, tone(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(H)), 40); this.ringI = new Inst(S, tone(new THREE.TorusGeometry(1, 0.06, 4, 40).rotateX(H)), 40);
    this.P = []; this.Bt = []; this.Bm = []; this.Rg = [];
  }
  // —— 发射 ——
  puff(x, y, z, r, c, life = 0.6, v = null, em = 0) { if (this.P.length > 240) this.P.shift(); this.P.push({ x, y, z, r, c, life, t: 0, vx: v ? v[0] : 0, vy: v ? v[1] : 1.5, vz: v ? v[2] : 0, sd: Math.random(), k: 0, em }); }
  star(x, y, z, r, c, life = 0.16) { this.puff(x, y, z, r, c, life, [0, 0, 0], 1); this.P.at(-1).k = 1; }
  bit(x, y, z, c, sp, n, em = 0.9, life = 0.45, g = 26, s = 0.24) { for (let i = 0; i < n; i++) { if (this.Bt.length > 300) this.Bt.shift(); const a = Math.random() * 6.283, b = Math.random() * 1.9 - 0.5, q = sp * (0.4 + Math.random()); this.Bt.push({ x, y, z, vx: Math.cos(a) * q * Math.cos(b), vy: Math.sin(b) * q, vz: Math.sin(a) * q * Math.cos(b), c, t: 0, life: life * (0.6 + Math.random() * 0.8), em, g, s: s * (0.6 + Math.random()) }); } }
  spark(x, y, z, foe) { this.bit(x, y, z, foe ? this.foe : this.heat, 13, 4); }
  boom(x, y, z, r, c = 0) { const hot = c === 1 ? this.foe : this.heat, n = Math.min(11, 4 + (r / 2) | 0); this.ring(x, y, z, r, c === 1 ? this.foe : [1, 0.95, 0.84], 0.38); this.star(x, y + r * 0.25, z, r * 1.15, hot, 0.14 + r * 0.006); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + Math.random(), d = r * (0.12 + Math.random() * 0.5), f = i % 2 === 0; this.puff(x + Math.cos(a) * d, y + r * 0.12 + Math.random() * r * 0.4, z + Math.sin(a) * d, r * (f ? 0.2 + Math.random() * 0.14 : 0.24 + Math.random() * 0.18), f ? hot : i % 4 === 1 ? this.mid : this.light, (f ? 0.42 : 0.62) + Math.random() * 0.35, [Math.cos(a) * r * 0.9, 2.5 + Math.random() * 5, Math.sin(a) * r * 0.9], f ? 1 : 0); } this.bit(x, y, z, hot, 12 + r * 1.6, Math.min(14, 5 + r), 0.95, 0.5); }
  ring(x, y, z, r, c, life = 0.45, em = 1) { if (this.Rg.length > 36) this.Rg.shift(); this.Rg.push({ x, y, z, r, c, life, t: 0, em }); }
  beam(x, y, z, x2, y2, z2, w, c, life = 0.3) { if (this.Bm.length > 34) this.Bm.shift(); this.Bm.push({ x, y, z, x2, y2, z2, w, c, life, t: 0 }); }
  burst(x, y, z, r) { this.ring(x, y + 5, z, r, this.heat, 0.5); this.ring(x, y + 5, z, r * 0.8, [1, 0.97, 0.88], 0.36); for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; this.puff(x + Math.cos(a) * 3, y + 4 + (i % 3), z + Math.sin(a) * 3, 1.5, i % 2 ? this.heat : [1, 0.95, 0.8], 0.5, [Math.cos(a) * r * 2, 2, Math.sin(a) * r * 2], 0.95); } }
  // —— 每帧 ——
  hazards(B, me, al, vis) {
    let n = 0; const L = me && me.alive ? (me.y < 7.5 ? 0 : me.y < 22.5 ? 1 : 2) : 0; let cv = 0; if (B.haz.some((h) => h.s === 'flare')) for (const p of B.props) if (cv < 8) this.cov[cv++].set(p.x, p.z, p.r, 1); while (cv < 8) this.cov[cv++].set(0, 0, 0, 0);
    const put = (code, h, y, lvl, prog, act, faint, a, b, ext, x = h.x, z = h.z) => { const m = this.haz[n++]; if (!m) return; const u = m.material.uniforms; m.visible = true; m.position.set(x, y, z); m.scale.set(ext, 1, ext); u.uS.value = code; u.uO.value.set(h.x, h.z); u.uYaw.value = h.yaw || 0; u.uProg.value = prog; u.uAct.value = act; u.uLvl.value = lvl; u.uFaint.value = faint; u.uA.value.set(a[0], a[1] || 0, a[2] || 0, a[3] || 0); u.uB.value.set(b || 0, 0, 0, 0); };
    for (const zn of B.zones) put(11, zn, zn.y || 0.12, zn.k === 'fire' ? 3 : zn.k === 'beacon' ? 4 : 5, 1, 0, zn.team ? 0 : 0.45, [zn.r], 0, zn.r + 1);
    for (const h of B.haz) {
      if (h.dl > 0 || !CODE[h.s]) continue; const act = h.w <= 0 ? 1 : 0, prog = 1 - Math.max(0, h.w - al) / h.w0, lay = h.lay || 7, mine = lay & (1 << L); let a, ext = h.r || h.len || this.R; const src = vis.get(h.src), o = { ...h }; if (src && h.s !== 'circle' && h.s !== 'ring' && h.s !== 'wall' && !(h.s === 'charge' && !act)) { o.x = src.x; o.z = src.z; } if (h.at === 'self' && src) { o.x = src.x; o.z = src.z; }
      switch (h.s) { case 'circle': case 'pull': a = [h.r]; break; case 'cone': a = [h.r, h.ang]; break; case 'line': case 'charge': a = [h.len, h.wid]; ext = h.len + 2; break; case 'ring': a = [h.r, 0, h.rad + (act ? (h.spd / 30) * (al - 1) : 0)]; break; case 'sweep': a = [h.len, h.wid, h.y0, h.arc]; ext = h.len + 2; if (act) o.yaw = h.yaw - (h.arc / h.a0) * (1 - al); else o.yaw = h.y0; break; case 'dial': a = [h.len, h.wid]; ext = h.len + 2; if (act) o.yaw = h.yaw - (h.spd / 30) * (1 - al); break; case 'half': a = [h.side]; ext = this.R * 2; break; case 'wall': a = [h.pos + (act ? (h.spd / 30) * (al - 1) : -this.R * 0.55), h.gapw, h.gapc]; ext = this.R * 2.2; break; case 'flare': ext = this.R * 2; a = [0]; break; }
      const lowest = lay & 1 ? 0 : lay & 2 ? 1 : 2; const lv = h.ff && h.c < 2 ? 2 : h.c; put(CODE[h.s], o, LY[lowest] + (lowest ? 1.5 : 0.16) + n * 0.004, lv, prog, act, mine ? (L === lowest ? 0 : 0.45) : 0.75, a, h.n, ext + 2, h.s === 'half' || h.s === 'flare' || h.s === 'wall' ? 0 : o.x, h.s === 'half' || h.s === 'flare' || h.s === 'wall' ? 0 : o.z); if (mine && L !== lowest) put(CODE[h.s], o, LY[L] + 1.2 + n * 0.004, lv, prog, act, 0, a, h.n, ext + 2, h.s === 'half' || h.s === 'flare' || h.s === 'wall' ? 0 : o.x, h.s === 'half' || h.s === 'flare' || h.s === 'wall' ? 0 : o.z);
      if (act && (h.s === 'sweep' || h.s === 'dial')) for (let i = 0; i < (h.n || 1); i++) { const y = o.yaw + (i * 6.28318) / (h.n || 1), by = LY[lowest] + 4; this.beamNow(o.x, by, o.z, o.x + Math.sin(y) * h.len, by, o.z + Math.cos(y) * h.len, h.wid * 0.22, h.big ? this.heat : this.foe); if (lay & 2 && lowest === 0) this.beamNow(o.x, 18, o.z, o.x + Math.sin(y) * h.len, 18, o.z + Math.cos(y) * h.len, h.wid * 0.2, this.foe); }
    }
    for (; n < this.haz.length; n++) this.haz[n].visible = false;
  }
  beamNow(x, y, z, x2, y2, z2, w, c) { const dx = x2 - x, dy = y2 - y, dz = z2 - z, L = Math.hypot(dx, dy, dz) || 1, yaw = Math.atan2(dx, dz), pit = -Math.asin(dy / L); (this.live ||= []).push([(x + x2) / 2, (y + y2) / 2, (z + z2) / 2, pit, yaw, w, L, c]); }
  update(B, dt, al) {
    this.shots.begin(); for (const s of B.shots) { const ax = s.x + s.vx * (al - 1), ay = s.y + s.vy * (al - 1), az = s.z + s.vz * (al - 1), h = Math.hypot(s.vx, s.vz), foe = s.team !== 0, big = s.big || s.kind === 'heavy' ? 1.7 : 1, w = (foe ? 0.52 : 0.3) * big, L = (foe ? 1.5 : 2.5) * big; this.shots.put(ax, ay, az, -Math.atan2(s.vy, h), Math.atan2(s.vx, s.vz), 0, w, w, L, 0, 0, 0, 0, foe ? this.foe : [1, 0.94, 0.8], foe ? 0.92 : 1); if (big > 1 && Math.random() < dt * 40) this.puff(ax, ay, az, 0.7, foe ? this.foe : this.heat, 0.35, [0, 1, 0], 0.8); } this.shots.end();
    this.puffs.begin(); this.P = this.P.filter((p) => { p.t += dt; const q = p.t / p.life; if (q >= 1) return false; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 - dt * 3.4; p.vz *= 1 - dt * 3.4; p.vy *= 1 - dt * 1.4; const r = p.r * (0.5 + 0.9 * Math.sqrt(q)); const s = p.k ? p.r * (0.75 + 0.25 * q) : r; this.puffs.put(p.x, p.y, p.z, 0, 0, 0, s, s, s, q, p.sd, 0, p.k, p.c, p.em); return true; }); this.puffs.end();
    this.bits.begin(); this.Bt = this.Bt.filter((p) => { p.t += dt; if (p.t > p.life || p.y < -1) return false; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const h = Math.hypot(p.vx, p.vz), k = 1 - p.t / p.life; this.bits.put(p.x, p.y, p.z, -Math.atan2(p.vy, h), Math.atan2(p.vx, p.vz), 0, p.s * k, p.s * k, p.s * (1.4 + h * 0.07), 0, 0, 0, 0, p.c, p.em); return true; }); this.bits.end();
    this.beamI.begin(); for (const [x, y, z, p, yw, w, L, c] of this.live || []) { this.beamI.put(x, y, z, p, yw, 0, w * 1.25, w * 1.25, L, 0, 0, 0.3, 0, c, 0.95); this.beamI.put(x, y, z, p, yw, 0, w * 0.55, w * 0.55, L, 0, 0, 0, 0, [1, 0.97, 0.88], 1); } this.live = [];
    this.Bm = this.Bm.filter((b) => { b.t += dt; const q = b.t / b.life; if (q >= 1) return false; const dx = b.x2 - b.x, dy = b.y2 - b.y, dz = b.z2 - b.z, L = Math.hypot(dx, dy, dz) || 1, yaw = Math.atan2(dx, dz), pit = -Math.asin(dy / L), w = b.w * (q < 0.15 ? 1.25 : 1 - (q - 0.15) * 1.1); this.beamI.put((b.x + b.x2) / 2, (b.y + b.y2) / 2, (b.z + b.z2) / 2, pit, yaw, 0, w, w, L, 0, 0, q * 0.9, 0, b.c, 0.95); this.beamI.put((b.x + b.x2) / 2, (b.y + b.y2) / 2, (b.z + b.z2) / 2, pit, yaw, 0, w * 0.45, w * 0.45, L, 0, 0, q > 0.6 ? q : 0, 0, [1, 0.98, 0.9], 1); return true; }); this.beamI.end();
    this.ringI.begin(); this.Rg = this.Rg.filter((r) => { r.t += dt; const q = r.t / r.life; if (q >= 1) return false; const s = r.r * (0.25 + 0.75 * (1 - (1 - q) * (1 - q))); this.ringI.put(r.x, r.y, r.z, 0, 0, 0, s, r.r * 0.5 * (1 - q) + 0.3, s, 0, 0, q * 0.8, 0, r.c, r.em); return true; }); this.ringI.end();
  }
  // 影子圆片和高度杆：让人一眼看出谁在哪一层
  shadows(list) { this.shade.begin(); this.stem.begin(); for (const [x, y, z, r, team, me] of list) { this.shade.put(x, 0.1, z, 0, 0, 0, r, 1, r, 0, 0, y > 2 ? 0.35 : 0.12, 0, team && y > 2 ? [this.ink[0] + 0.25, this.ink[1], this.ink[2]] : this.ink, 0.5); if (y > 3) this.stem.put(x, y / 2, z, 0, 0, 0, me ? 0.12 : 0.07, y, me ? 0.12 : 0.07, 0, 0, 0.3, 0, team ? this.foe2 : this.light, 0.9); } this.shade.end(); this.stem.end(); }
  dispose() { for (const m of this.haz) { this.S.remove(m); m.material.dispose(); } this.plane.dispose(); for (const i of [this.shots, this.puffs, this.bits, this.shade, this.stem, this.beamI, this.ringI]) i.dispose(); }
}
