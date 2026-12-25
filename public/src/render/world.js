// 战场：天空、恒星、远景剪影、地面纹样、掩体。每卷一种地貌，全部程序化。
import { THREE, env, printMat, COMMON, OUT } from './engine.js';
import { Kit } from './geo.js';
const H = Math.PI / 2, hx = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

const STYLE = { ice: 0, dust: 1, reef: 2, field: 3, scrap: 4, ridge: 5, under: 6, star: 7 };
const GROUND = /* glsl */`
uniform vec3 uMid; uniform float uR,uKind,uWarn; in vec3 vP; in float vD;
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.55+ns(p*2.1)*.28+ns(p*4.3)*.17; }
vec2 vor(vec2 p){ vec2 n=floor(p),f=fract(p); float a=8.,b=8.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),o=h2(n+g); float d=length(g+o-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return vec2(a,b-a); }
float line(float v,float w){ float d=abs(fract(v)-.5); float a=fwidth(v)*.7; return smoothstep(w+a,w,.5-d); }
void main(){ vec2 p=vP.xz; vec2 fc=gl_FragCoord.xy; float d=vD; float r=length(p); float det=1.-smoothstep(90.,230.,d); float big=fb(p*.022+uKind*7.); float t=big, ln=0., glow=0.;
 if(uKind<.5){ vec2 v=vor(p*.045); ln=1.-smoothstep(.015,.05,v.y); t=big+.12*step(.5,v.x)-.1; ln*=.8; }
 else if(uKind<1.5){ float w=p.y*.16+sin(p.x*.06+big*5.)*1.6+big*6.+uTime*.12; ln=line(w,.045)*.75; t=big+.22*(fract(w)-.5); }
 else if(uKind<2.5){ float c=big*11.; ln=line(c,.03); t=big*.9+floor(c)*.03-.1; }
 else if(uKind<3.5){ float s=floor(big*4.); float a=s*1.1+.4; float w=(p.x*cos(a)+p.y*sin(a))*.34; ln=line(w,.12)*.7; t=big*.7+.18*step(.5,fract(w))+.08*s; }
 else if(uKind<4.5){ vec2 q=p*.07; q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q),i=floor(q); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); ln=1.-smoothstep(.012,.035,e); t=hash(i)*.75+big*.3; ln=max(ln,step(length(f-.12),.025)); }
 else if(uKind<5.5){ float w=p.y*.1+big*3.; float s=ns(vec2(p.x*.02-uTime*.5,p.y*.5)); ln=smoothstep(.72,.8,s)*.55; t=big+.1*line(w,.2); }
 else if(uKind<6.5){ vec2 q=p*.065; vec2 s=vec2(1.,1.732); vec2 a=mod(q,s)-s*.5,b=mod(q-s*.5,s)-s*.5; vec2 g=dot(a,a)<dot(b,b)?a:b; vec2 id=q-g; g=abs(g); float e=.5-max(g.x,dot(g,normalize(vec2(1.,1.732)))); ln=1.-smoothstep(.012,.035,e); t=hash(id*3.)*.7+big*.35; glow=step(.93,hash(id*5.))*(1.-smoothstep(.0,.07,e))*.8; }
 else { vec2 v=vor(p*.038); float e=1.-smoothstep(.01,.05,v.y); ln=e; float a=atan(p.x,p.y); t=big*.8+.1*step(.5,fract(a*6.)); glow=e*smoothstep(.42,.7,fb(p*.03+uTime*.03)); }
 float q=dotp(fc,5.,.5); float k=t+(.5-q)*.26; vec3 c=k>.62?mix(uMid,uLight,.34):k>.34?uMid:mix(uMid,uDeep,.55); c=mix(c,uInk,ln*det*.62);
 float R=uR; float ring=abs(r-R); float seg=step(.35,fract(atan(p.x,p.y)*R/9.)); float edge=smoothstep(.5,.3,ring)*seg; c=mix(c,uLight,edge*.85); c=mix(c,mix(uDeep,uMid,.35),step(R,r)*(.35+.3*step(q,.42)));
 float w=smoothstep(R-9.,R,r)*(1.-step(R,r))*uWarn; c=mix(c,uHeatC,w*step(q,.36)*.8);
 if(glow>0.) c=mix(c,heatRamp(glow),glow*det);
 c=mix(c,c*vec3(.34,.38,.48),uDark*.8); c=fogged(c,d,fc); oC=vec4(c,glow*.35*det); oN=vec4(.5,1.,.5,d>300.?300.:d); }`;
const GVS = `out vec3 vP; out float vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vec4 v=viewMatrix*w; vD=-v.z; gl_Position=projectionMatrix*v; }`;
// 天空：分层晕染 + 恒星圆盘 + 网点云带
const SKY = /* glsl */`
uniform vec3 uMid,uSunC,uSunP; uniform float uKind; in vec3 vP; 
float ns3(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 d=normalize(vP); vec2 fc=gl_FragCoord.xy; float r=dotp(fc,5.,.5); float h=d.y; float a=atan(d.x,d.z);
 float b=smoothstep(-.02,.75,h); b=floor(b*7.+(.72-r)*.95)/7.; vec3 c=mix(uSky,uDeep,clamp(b,0.,1.)); c=mix(c,uMid,(1.-smoothstep(.0,.1,h))*.4);
 vec3 s=uSunP; float g=dot(d,s); float ang=acos(clamp(g,-1.,1.)); float big=uKind>6.5?.42:uKind>5.5?.11:.17;
 float cor=smoothstep(big*2.5,big,ang); c=mix(c,uSunC,step(r,cor*.62)*.55*step(big,ang)); float disc=1.-smoothstep(big,big+.004,ang); vec3 sc=mix(uSunC,vec3(1.,.96,.86),.35); float band=step(.5,fract((d.y-s.y)*34.))*step(d.y,s.y)*.5; c=mix(c,mix(sc,uHeatC,band),disc);
 float n=ns3(vec2(a*4.+uTime*.006,h*26.))*.6+ns3(vec2(a*9.-uTime*.01,h*50.))*.4; float cl=smoothstep(.56,.66,n)*smoothstep(-.01,.06,h)*(1.-smoothstep(.2,.42,h)); c=mix(c,mix(uSky,uLight,.42),step(r,cl*.7)*.75*(1.-disc*.4));
 if(uKind>.5&&uKind<7.5){ vec2 q=vec2(a*60.,h*70.); float st=step(.992,hash(floor(q)))*step(length(fract(q)-.5),.16)*smoothstep(.25,.5,h); c=mix(c,uLight,st*.8); }
 c=mix(c,c*vec3(.3,.34,.44),uDark*.8); oC=vec4(c,disc*.5*(1.-uDark)); oN=vec4(d*.02+.5,300.); }`;

const PROP = {
  ice: [(k, r, h) => k.lathe([[r, 0], [r * 0.92, h * 0.3], [r * 0.55, h * 0.8], [0, h]], 'a', { n: 6 }).lathe([[r * 0.5, 0], [r * 0.4, h * 0.4], [0, h * 0.6]], 'b', { n: 5, x: r * 0.7, z: r * 0.3 }), (k, r, h) => k.box(r * 1.5, h * 0.75, r * 1.5, 'b', { y: h * 0.37, t: [0.8, 0.8], rz: 0.05 }).box(r * 1.7, h * 0.12, r * 1.7, 'a', { y: h * 0.8 }).cyl(r * 0.3, r * 0.4, h * 0.3, 'd', { y: h * 0.95, n: 8 }), (k, r, h) => k.lathe([[r, 0], [r * 1.02, h * 0.2], [r * 0.7, h * 0.55], [r * 0.75, h * 0.9], [0, h]], 'a', { n: 7 })],
  dust: [(k, r, h) => k.hull([[-r * 1.3, r * 0.3, h * 0.3, h * 0.4], [0, r * 0.85, h * 0.5, h * 0.42], [r * 1.3, r * 0.2, h * 0.3, h * 0.6]], 'b', { sq: 0.5 }).strut([0, h * 0.6, 0], [r * 0.3, h * 1.3, 0], 0.4, 'd'), (k, r, h) => k.lathe([[r, 0], [r * 0.7, h * 0.4], [r * 0.95, h * 0.7], [r * 0.3, h]], 'a', { n: 8 }), (k, r, h) => k.cyl(r * 0.5, r * 0.8, h, 'b', { y: h / 2, n: 8 }).ring(r * 0.75, 0.4, 'd', { y: h * 0.7 }).ball(r * 0.6, 'a', { y: h })],
  reef: [(k, r, h) => k.lathe([[r * 1.1, 0], [r, h * 0.3], [r * 1.15, h * 0.34], [r * 0.7, h * 0.7], [r * 0.85, h * 0.74], [r * 0.3, h]], 'b', { n: 8 }), (k, r, h) => k.box(r * 1.9, h * 0.6, r * 1.3, 'a', { y: h * 0.3, t: [0.85, 0.7] }).box(r * 1.5, h * 0.12, r * 0.5, 'd', { y: h * 0.52, z: r * 0.45 }).box(r * 1.1, h * 0.25, r * 0.9, 'b', { y: h * 0.72 }), (k, r, h) => k.strut([-r * 0.6, 0, 0], [r * 0.3, h, 0], r * 0.55, 'b', { r2: r * 0.2 }).strut([r * 0.6, 0, 0.5], [-r * 0.4, h * 0.8, 0], r * 0.45, 'a', { r2: r * 0.2 })],
  field: [(k, r, h) => k.lathe([[r, 0], [r * 1.05, h * 0.25], [r * 0.9, h * 0.6], [0, h]], 'a', { n: 10 }).ring(r, 0.25, 'd', { y: h * 0.3 }), (k, r, h) => k.cyl(r * 0.85, r * 0.85, h * 0.8, 'b', { y: h * 0.4, n: 12 }).lathe([[r, 0], [0, h * 0.25]], 'a', { y: h * 0.8, n: 12 }), (k, r, h) => k.box(r * 1.7, h * 0.45, r * 1.5, 'a', { y: h * 0.22 }).box(r * 1.3, h * 0.35, r * 1.2, 'b', { y: h * 0.62, ry: 0.4 })],
  scrap: [(k, r, h) => { for (let i = 0; i < 5; i++) k.box(r * (1.7 - i * 0.24), h * 0.2, r * (1.5 - i * 0.16), ['b', 'a', 'm', 'd', 'b'][i], { y: h * (0.1 + i * 0.2), ry: i * 0.7, rz: (i % 2) * 0.1 }); }, (k, r, h) => k.strut([-r * 0.7, 0, 0], [r * 0.2, h, 0], 0.7, 'm').strut([r * 0.7, 0, 0], [0, h * 0.9, 0], 0.6, 'd').box(r * 1.4, h * 0.5, 1.2, 'b', { y: h * 0.45, rz: 0.2 }), (k, r, h) => k.cyl(r * 0.8, r * 0.8, r * 2, 'm', { y: r * 0.8, rz: H, n: 12 }).cyl(r * 0.6, r * 0.6, h * 0.7, 'b', { y: h * 0.6, n: 10 })],
  ridge: [(k, r, h) => k.lathe([[r * 1.1, 0], [r * 0.6, h * 0.5], [r * 0.2, h]], 'b', { n: 5 }).lathe([[r * 0.6, 0], [0, h * 0.6]], 'a', { n: 5, x: r * 0.7 }), (k, r, h) => k.box(r * 0.8, h, r * 1.6, 'a', { y: h / 2, t: [0.5, 0.5], sh: -r * 0.6 }), (k, r, h) => k.cyl(0.4, 0.6, h * 1.2, 'd', { y: h * 0.6, n: 6 }).box(r * 1.6, h * 0.5, r * 1.4, 'b', { y: h * 0.25 }).plate([[0, h * 0.8], [r * 1.4, h], [0, h * 1.15]], 0.15, 'a')],
  under: [(k, r, h) => { for (let i = 0; i < 4; i++) k.cyl(r * 0.52, r * 0.52, h * (0.5 + ((i * 7) % 4) * 0.16), i % 2 ? 'a' : 'b', { x: Math.sin(i * H) * r * 0.55, z: Math.cos(i * H) * r * 0.55, y: h * (0.25 + ((i * 7) % 4) * 0.08), n: 6 }); }, (k, r, h) => k.cyl(r * 0.9, r * 0.9, h * 0.8, 'b', { y: h * 0.4, n: 6 }).cyl(r * 0.6, r * 0.6, h * 0.3, 'a', { y: h * 0.9, n: 6 }), (k, r, h) => k.lathe([[r * 0.3, 0], [r * 0.4, h * 0.6], [r, h * 0.85], [r * 0.9, h]], 'a', { n: 6 })],
  star: [(k, r, h) => k.lathe([[r, 0], [r * 0.8, h * 0.6], [r * 0.95, h * 0.66], [0, h]], 'd', { n: 6 }).box(0.5, h * 0.5, 0.5, 's', { y: h * 0.3, z: r * 0.8, glow: 0.8 }), (k, r, h) => k.box(r * 1.5, h, r * 0.9, 'b', { y: h / 2, t: [0.7, 0.8], rz: 0.06 }), (k, r, h) => k.ring(r * 0.9, r * 0.24, 'b', { rx: H, y: h * 0.5, n: 14, arc: 5.2 }).box(r * 1.5, h * 0.2, r, 'd', { y: h * 0.1 })],
};
const WALL = { 8: (k, r, h) => k.box(r * 1.9, h, 1.4, 'a', { y: h / 2, t: [0.92, 0.9] }).box(r * 1.5, h * 0.12, 1.7, 'd', { y: h * 0.75 }).box(r * 1.5, h * 0.12, 1.7, 'd', { y: h * 0.3 }).cyl(0.7, 0.7, 1.9, 's', { y: h * 0.52, rx: H, n: 8, glow: 0.9 }), 9: (k, r, h) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) k.cyl(r * 0.42, r * 0.42, 1.7, (i + j) % 2 ? 'a' : 'b', { rx: H, n: 6, x: (i - 1) * r * 0.76 + (j % 2) * r * 0.38, y: r * 0.4 + j * h * 0.24 }); } };
// 远景：每种地貌一种剪影
const FAR = {
  ice: (k, i, s) => (i % 4 ? k.lathe([[s, 0], [s * 0.6, s * 0.9], [0, s * 1.7]], i % 2 ? 'a' : 'b', { n: 5 }) : k.lathe([[s * 0.4, 0], [s * 0.24, s * 1.8], [s * 0.36, s * 1.9], [s * 0.36, s * 2.2], [0, s * 2.6]], 'b', { n: 8 }).cyl(s * 0.2, s * 0.2, s * 0.3, 's', { y: s * 2.05, glow: 0.9, n: 8 })),
  dust: (k, i, s) => (i % 3 ? k.hull([[-s * 1.6, s * 0.2, s * 0.3, s * 0.3], [0, s * 0.6, s * 0.5, s * 0.3], [s * 1.6, s * 0.1, s * 0.3, s * 0.6]], 'b').strut([0, s * 0.6, 0], [s * 0.1, s * 2, 0], s * 0.05, 'd') : k.lathe([[s * 0.8, 0], [s * 0.3, s * 1.4], [s * 0.5, s * 1.5], [0, s * 1.9]], 'b', { n: 7 })),
  reef: (k, i, s) => k.lathe([[s * 1.2, 0], [s, s * 0.4], [s * 1.1, s * 0.45], [s * 0.7, s * 0.9], [s * 0.8, s * 0.95], [s * 0.3, s * 1.3]], i % 2 ? 'b' : 'a', { n: 8 }),
  field: (k, i, s) => (i % 3 ? k.cyl(s * 0.5, s * 0.5, s * 1.3, 'b', { y: s * 0.65, n: 12 }).lathe([[s * 0.6, 0], [0, s * 0.5]], 'a', { y: s * 1.3, n: 12 }) : k.box(s * 2, s * 0.6, s, 'b', { y: s * 0.3 }).plate([[-s * 1.1, 0], [s * 1.1, 0], [0, s * 0.7]], s * 1.1, 'a', { y: s * 0.6 })),
  scrap: (k, i, s) => (i % 3 ? k.box(s * 1.6, s * 0.7, s, 'b', { y: s * 0.35, rz: 0.12 }).box(s * 0.8, s * 1.4, s * 0.6, 'd', { y: s * 0.6, x: s * 0.4, rz: -0.25 }) : k.strut([0, 0, 0], [0, s * 2.4, 0], s * 0.09, 'd').strut([-s * 1.4, s * 2.2, 0], [s * 0.8, s * 2.3, 0], s * 0.08, 'd').strut([-s * 1.2, s * 2.2, 0], [-s * 1.2, s * 1.4, 0], s * 0.04, 'd')),
  ridge: (k, i, s) => k.lathe([[s * 1.4, 0], [s * 0.7, s * 1.1], [s * 0.2, s * 2.1], [0, s * 2.2]], i % 2 ? 'b' : 'a', { n: 5 }),
  under: (k, i, s) => (i % 2 ? k.lathe([[0, -s], [s * 0.5, -s * 0.3], [s, 0]], 'b', { n: 6, y: s * 2.6 }) : k.cyl(s * 0.6, s * 0.6, s * (1 + hx(i) * 1.6), 'b', { y: s * 0.6, n: 6 })),
  star: (k, i, s) => (i % 3 ? k.lathe([[s, 0], [s * 0.7, s], [s * 0.8, s * 1.1], [0, s * 1.8]], 'd', { n: 6 }) : k.ring(s * 1.3, s * 0.16, 'b', { rx: H, y: s * 0.7, arc: 2.6, a0: -1.3, n: 14 })),
};

export class World {
  constructor(E, vol, R) {
    this.E = E; this.g = new THREE.Group(); E.scene.add(this.g); const P = vol.pal; this.P = P; this.style = vol.style; E.palette(P); env.uDark.value = 0; env.uFreeze.value = 0;
    env.uFog.value.set(R * 1.5, R * 5.4); const kind = STYLE[vol.style], mid = new THREE.Color(P.mid), sunC = new THREE.Color(P.sun);
    const big = new THREE.CircleGeometry(R * 6, 48); big.rotateX(-H);
    this.gm = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: GVS, fragmentShader: `${OUT}\n${COMMON}\n${GROUND}`, uniforms: { ...env, uMid: { value: mid }, uR: { value: R }, uKind: { value: kind }, uWarn: { value: 0 } } });
    const ground = new THREE.Mesh(big, this.gm); ground.renderOrder = -5; this.g.add(ground);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 40, 20), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.BackSide, depthWrite: false, vertexShader: `out vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); }`, fragmentShader: `${OUT}\n${COMMON}\n${SKY}`, uniforms: { ...env, uMid: { value: mid }, uSunC: { value: sunC }, uKind: { value: kind } } }));
    sky.renderOrder = -10; sky.frustumCulled = false; this.g.add(sky);
    this.mat = printMat({ heat: 0.62 }); this.thin = printMat({ heat: 0.62 }); this.thin.uniforms.uFx.value.z = 1.25; this.pal = { a: mixHex(P.mid, P.light, 0.45), b: mixHex(P.mid, P.deep, 0.35), d: P.ink, m: mixHex(P.mid, '#8b8b8b', 0.5), s: '#2a1512' };
    const far = new Kit({ ...this.pal, a: mixHex(P.mid, P.deep, 0.3), b: mixHex(P.mid, P.deep, 0.6) }), all = new THREE.Group(); const fmat = printMat({ heat: 0.7 });
    for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283 + hx(i) * 0.2, d = R * (1.7 + hx(i, 1) * 2.4), s = R * (0.12 + hx(i, 2) * 0.2) * (1 + d / (R * 4)), k = new Kit(far.pal); FAR[vol.style](k, i, s); const m = new THREE.Mesh(k.flat(), fmat); m.position.set(Math.sin(a) * d, -1, Math.cos(a) * d); m.rotation.y = hx(i, 3) * 6.28; m.updateMatrix(); m.matrixAutoUpdate = false; all.add(m); }
    // 天上漂着穹顶的碎片
    for (let i = 0; i < 9; i++) { const k = new Kit(far.pal), s = 10 + hx(i, 5) * 22; k.lathe([[0, -s * 0.5], [s * 0.6, -s * 0.2], [s, 0], [s * 0.96, s * 0.08], [0, s * 0.1]], i % 2 ? 'a' : 'b', { n: 6 + (i % 3) }); const m = new THREE.Mesh(k.flat(), fmat), a = hx(i, 6) * 6.283, d = R * (2.4 + hx(i, 7) * 2); m.position.set(Math.sin(a) * d, 60 + hx(i, 8) * 110, Math.cos(a) * d); m.rotation.set(hx(i) * 0.5, hx(i, 9) * 6, hx(i, 4) * 0.4); m.userData.f = hx(i, 3) * 6; all.add(m); (this.float ||= []).push(m); }
    this.g.add(all); this.props = new Map();
  }
  prop(p) {
    let m = this.props.get(p.id); if (m) { m.userData.live = 1; return; }
    const k = new Kit(p.v === 8 ? { ...this.pal, a: this.P.light, b: this.P.mid } : p.v === 9 ? { ...this.pal, a: this.P.foe2, b: this.P.foe } : this.pal); (p.v >= 8 ? WALL[p.v] : PROP[this.style][p.v])(k, p.r, p.h); m = new THREE.Mesh(k.flat(), this.mat); m.position.set(p.x, p.t >= 0 ? -p.h : 0, p.z); m.rotation.y = p.yaw; m.userData = { live: 1, p }; this.g.add(m); this.props.set(p.id, m);
  }
  // 相机到主角之间有东西挡着，就换成半透明网点
  clear(cam, me) { if (!me) return; const dx = me.x - cam.x, dz = me.z - cam.z, L = Math.hypot(dx, dz) || 1; for (const m of this.props.values()) { const p = m.userData.p, ax = p.x - cam.x, az = p.z - cam.z, f = (ax * dx + az * dz) / L, s = Math.abs(ax * dz - az * dx) / L, hit = f > -p.r && f < L - 1 && s < p.r + 2.4 && cam.y + (me.y + 6 - cam.y) * Math.max(0, Math.min(1, f / L)) < p.h + 3 || Math.hypot(ax, az) < p.r + 20 && cam.y < p.h + 10; /* 贴着镜头的也让开 */ const w = hit ? this.thin : this.mat; if (m.material !== w) m.material = w; } }
  update(B, dt, t) {
    for (const m of this.props.values()) m.userData.live = 0; for (const p of B.props) this.prop(p);
    for (const [id, m] of this.props) { if (m.userData.live) { if (m.position.y < 0) m.position.y = Math.min(0, m.position.y + dt * 60); } else { m.position.y -= dt * 30; if (m.position.y < -26) { this.g.remove(m); m.geometry.dispose(); this.props.delete(id); } } }
    env.uDark.value += ((B.dark > 0 ? 1 : 0) - env.uDark.value) * Math.min(1, dt * 2.4); for (const m of this.float || []) { m.position.y += Math.sin(t * 0.2 + m.userData.f) * dt * 0.8; m.rotation.y += dt * 0.01; }
  }
  dispose() { this.E.scene.remove(this.g); this.g.traverse((o) => { o.geometry?.dispose(); if (o.material?.dispose) o.material.dispose(); }); this.thin.dispose(); }
}
export function mixHex(a, b, t) { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
