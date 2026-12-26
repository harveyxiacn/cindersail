// 渲染管线：场景一次画进两张贴图（颜色+发热、法线+深度），合成时描墨线、加热源辉光和纸纹。
import * as THREE from '../../vendor/three/three.module.js';
THREE.ColorManagement.enabled = false;
export { THREE };
const col = (h) => new THREE.Color(h);

// 所有材质共用的一组颜色与光照，换战场时只改这里
export const env = {
  uSun: { value: new THREE.Vector3(-0.52, 0.66, -0.42).normalize() }, uSunP: { value: new THREE.Vector3(0.5, 0.34, 0.86).normalize() }, uInk: { value: col('#101c2b') }, uDeep: { value: col('#1d3247') }, uLight: { value: col('#c9d8d8') }, uHeatC: { value: col('#ff8a2a') }, uSky: { value: col('#24435a') },
  uTime: { value: 0 }, uPx: { value: 1 }, uFog: { value: new THREE.Vector2(90, 420) }, uDark: { value: 0 }, uFreeze: { value: 0 },
};
export const OUT = `layout(location=0) out vec4 oC; layout(location=1) out vec4 oN;`;
export const COMMON = /* glsl */`
uniform vec3 uSun,uInk,uDeep,uLight,uHeatC,uSky; uniform float uTime,uPx,uDark,uFreeze; uniform vec2 uFog;
float dotp(vec2 fc,float s,float a){ float c=cos(a),d=sin(a); vec2 q=mat2(c,-d,d,c)*fc/(uPx*s); q=fract(q)-.5; return length(q); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 heatRamp(float h){ vec3 a=mix(uInk,vec3(.55,.09,.04),.7); vec3 b=uHeatC; vec3 c=mix(uHeatC,vec3(1.,.97,.86),.82); return h<.5?mix(a,b,smoothstep(.12,.5,h)):mix(b,c,smoothstep(.55,1.,h)); }
vec3 fogged(vec3 c,float d,vec2 fc){ float f=smoothstep(uFog.x,uFog.y,d); float r=dotp(fc,5.,.5); f=floor(f*5.+(.72-r)*.9)/5.; return mix(c,mix(uSky,uDeep,uDark*.7),clamp(f,0.,.86)); }
`;
const VS = /* glsl */`
in vec3 tone; in float glow;
#ifdef USE_INSTANCING
in vec4 iFx; in vec4 iCol;
#endif
uniform vec4 uFx; uniform float uGrow;
out vec3 vN,vC,vW; out float vG,vD,vE; out vec4 vF;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vF=uFx; vC=tone; vE=0.;
#ifdef USE_INSTANCING
 p=instanceMatrix*p; n=mat3(instanceMatrix)*n; vF=iFx; vC=tone*iCol.rgb; vE=iCol.a;
#endif
 vec4 w=modelMatrix*p; vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); vG=glow; vec4 v=viewMatrix*w; vD=-v.z; gl_Position=projectionMatrix*v; }`;
// uFx/iFx: x 热量 0-1  y 受击闪白  z 透明网点（隐身、投影） w 染色强度（取 uTint）
const FS = /* glsl */`
${OUT}
${COMMON}
uniform vec3 uTint; in vec3 vN,vC,vW; in float vG,vD,vE; in vec4 vF;
void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec2 fc=gl_FragCoord.xy;
 if(vF.z>0.){ if(dotp(fc,3.4,.4)<vF.z*.62) discard; }
 vec3 alb=mix(vC,vC*.45+uTint*.55,vF.w);
 float nl=dot(n,uSun); float r=dotp(fc,4.4,.52);
 float lit=smoothstep(-.12,.5,nl); float ht=step(r,lit*.78); ht=nl>.5?1.:nl<-.12?0.:ht;
 vec3 sh=mix(alb*.42,uDeep,.42); vec3 c=mix(sh,alb,ht);
 c=mix(c,mix(alb,uLight,.55),step(.86,nl)*.6);
 vec3 V=normalize(cameraPosition-vW); float rim=1.-max(dot(n,V),0.); c=mix(c,mix(uLight,uHeatC,.25),step(.74,rim)*step(-.3,nl)*.5);
 float spec=pow(max(dot(reflect(-uSun,n),V),0.),30.); c+=mix(vec3(1.,.97,.9),vC,.55)*spec*.34;
 c+=mix(vec3(1.,.98,.94),vC,.65)*pow(rim,3.)*.08;
 c=mix(c,c*vec3(.32,.36,.45),uDark*.75);
 float e=0.; if(vE>0.){ c=mix(c,vC,vE); e=vE*.55; } if(vG>0.){ float h=vF.x; vec3 hc=heatRamp(h); float k=vG*smoothstep(.08,.3,h); c=mix(c,hc,k); e=max(e,vG*smoothstep(.3,1.,h)); }
 c=fogged(c,vD,fc); c=mix(c,vec3(1.,.98,.92),vF.y); e=max(e,vF.y*.4);
 oC=vec4(c,e); oN=vec4(n*.5+.5,vD); }`;
export function printMat(o = {}) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, side: o.side ?? THREE.DoubleSide,
    uniforms: { ...env, uFx: { value: new THREE.Vector4(o.heat ?? 0.2, 0, 0, 0) }, uTint: { value: col(o.tint || '#ffffff') }, uGrow: { value: 0 } } });
}
// 自发光、叠加型特效
export function glowMat(fs, o = {}) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, depthTest: o.depth ?? true,
    vertexShader: o.vs, fragmentShader: `${OUT}\n${COMMON}\n${fs}`, uniforms: { ...env, ...(o.u || {}) } });
}

const QVS = `out vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const quad = (fs, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: QVS, fragmentShader: `out vec4 o; in vec2 vU;\n${fs}`, uniforms: u });

export class Engine {
  constructor(canvas, quality = 'auto') {
    this.canvas = canvas; const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' }));
    r.autoClear = false; r.info.autoReset = false; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(52, 1, 0.5, 900); this.mobile = matchMedia('(pointer:coarse)').matches; this.setQuality(quality);
    const ext = r.getContext().getExtension('EXT_color_buffer_float') || r.getContext().getExtension('EXT_color_buffer_half_float'); this.type = ext ? THREE.HalfFloatType : THREE.UnsignedByteType;
    this.flash = { value: 0 }; this.shakeN = 0; this.fq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.fq.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.fq); this.qc = new THREE.Camera();
    this.blur = quad(`uniform sampler2D t; uniform vec2 d; void main(){ vec4 s=vec4(0.); float w[5]=float[](.227,.194,.121,.054,.016); for(int i=-4;i<=4;i++){ vec4 c=texture(t,vU+d*float(i)); s+=c*w[abs(i)]; } o=s; }`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.pick = quad(`uniform sampler2D t; void main(){ vec4 c=texture(t,vU); o=vec4(c.rgb*c.a,c.a); }`, { t: { value: null } });
    this.comp = quad(`uniform sampler2D c,n,b; uniform vec2 px; uniform vec3 uInk,uLight,uDeep; uniform float uTime,uPx,flash,uFreeze,uLine;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec2 e=px*uLine; vec4 m=texture(n,vU),a=texture(n,vU+vec2(e.x,0.)),d=texture(n,vU+vec2(0.,e.y)),f=texture(n,vU-vec2(e.x,0.)),g=texture(n,vU-vec2(0.,e.y));
        float z=max(m.a,.5); float dz=abs(a.a+f.a-2.*m.a)+abs(d.a+g.a-2.*m.a); float ed=smoothstep(.035,.09,dz/z);
        float nn=length(a.xyz-f.xyz)+length(d.xyz-g.xyz); float en=smoothstep(.55,1.1,nn)*step(m.a,260.);
        float near=1.-smoothstep(130.,330.,min(m.a,min(a.a,min(d.a,min(f.a,g.a)))));
        vec4 s=texture(c,vU+px*vec2(.9,-.6)); vec3 col=s.rgb; float ink=max(ed,en*.8)*near*(1.-smoothstep(.25,.7,s.a)); col=mix(col,uInk,ink*.92);
        vec4 bl=texture(b,vU); col+=bl.rgb*.95; col=mix(col,vec3(1.,.985,.94),clamp(bl.a*.12,0.,.5)*step(.5,s.a));
        vec2 fc=gl_FragCoord.xy/uPx; float gr=hash(floor(fc)); float fib=hash(floor(fc*vec2(.09,.9))); col*=.965+.05*gr+.018*fib;
        vec2 q=vU-.5; float v=smoothstep(.35,.95,length(q*vec2(1.05,1.)));
        float r=length(fract(mat2(.87,-.5,.5,.87)*fc/5.)-.5); col=mix(col,uInk,step(r,v*.62)*.55);
        if(uFreeze>0.){ float L=dot(col,vec3(.3,.59,.11)); col=mix(col,mix(uDeep,uLight,smoothstep(.05,.85,L)),uFreeze*.42); }
        col=mix(col,vec3(1.,.97,.9),flash); o=vec4(col,1.); }`,
      { c: { value: null }, n: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, uInk: env.uInk, uLight: env.uLight, uDeep: env.uDeep, uTime: env.uTime, uPx: env.uPx, uFreeze: env.uFreeze, flash: this.flash, uLine: { value: 1 } });
    addEventListener('resize', () => this.resize()); this.resize(); this.times = []; this.stat = { calls: 0, tris: 0 };
  }
  setQuality(q) { this.q = q; const low = q === 'low' || (q === 'auto' && this.mobile); this.maxPR = low ? 1.15 : q === 'high' ? 2 : 1.6; this.samples = low ? 0 : 4; this.auto = q === 'auto'; this.scale = 1; if (this.rt) this.resize(); }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, pr = Math.min(devicePixelRatio || 1, this.maxPR) * this.scale; this.w = w; this.h = h;
    this.r.setPixelRatio(pr); this.r.setSize(w, h, false); const W = Math.max(2, Math.floor(w * pr)), H = Math.max(2, Math.floor(h * pr)); env.uPx.value = Math.max(0.75, pr);
    for (const t of [this.rt, this.b1, this.b2]) t?.dispose();
    this.rt = new THREE.WebGLRenderTarget(W, H, { count: 2, samples: this.samples, type: this.type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.rt.textures[1].minFilter = this.rt.textures[1].magFilter = THREE.NearestFilter;
    const bw = Math.max(2, W >> 2), bh = Math.max(2, H >> 2), o = { type: this.type, depthBuffer: false }; this.b1 = new THREE.WebGLRenderTarget(bw, bh, o); this.b2 = new THREE.WebGLRenderTarget(bw, bh, o);
    this.comp.uniforms.px.value.set(1 / W, 1 / H); this.comp.uniforms.uLine.value = Math.max(1, pr * 0.8); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.onresize?.(w, h);
  }
  pass(mat, target) { this.fq.material = mat; this.r.setRenderTarget(target); this.r.render(this.qs, this.qc); }
  render(dt) {
    const r = this.r; env.uTime.value += dt; r.info.reset();
    r.setRenderTarget(this.rt); r.setClearColor(0x000000, 0); r.clear(); r.render(this.scene, this.cam); this.stat.calls = r.info.render.calls; this.stat.tris = r.info.render.triangles;
    this.pick.uniforms.t.value = this.rt.textures[0]; this.pass(this.pick, this.b1);
    const d = this.blur.uniforms; d.t.value = this.b1.texture; d.d.value.set(1.3 / this.b1.width, 0); this.pass(this.blur, this.b2); d.t.value = this.b2.texture; d.d.value.set(0, 1.3 / this.b1.height); this.pass(this.blur, this.b1);
    const u = this.comp.uniforms; u.c.value = this.rt.textures[0]; u.n.value = this.rt.textures[1]; u.b.value = this.b1.texture; this.pass(this.comp, null);
    this.flash.value = Math.max(0, this.flash.value - dt * 2.4);
    if (this.auto) { this.times.push(dt); if (this.times.length > 90) { const a = this.times.sort((x, y) => x - y)[45]; this.times = []; if (a > 1 / 42 && this.scale > 0.6) { this.scale = Math.max(0.6, this.scale - 0.14); this.resize(); } else if (a < 1 / 57 && this.scale < 1) { this.scale = Math.min(1, this.scale + 0.07); this.resize(); } } }
  }
  palette(p) { env.uInk.value.set(p.ink); env.uDeep.value.set(p.deep); env.uLight.value.set(p.light); env.uHeatC.value.set(p.heat); env.uSky.value.set(p.sky); }
}

// 实例化网格：一次画很多个同样的东西。put(x,y,z, 朝向四元数或 yaw, 缩放, fx, 颜色, 自发光)
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
export class Inst {
  constructor(scene, geo, max, mat = printMat()) {
    this.g = geo.clone(); this.max = max; this.fx = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.col = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); for (const a of [this.fx, this.col]) a.setUsage(THREE.DynamicDrawUsage);
    this.g.setAttribute('iFx', this.fx); this.g.setAttribute('iCol', this.col); this.m = new THREE.InstancedMesh(this.g, mat, max); this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.m.frustumCulled = false; this.m.count = 0; this.scene = scene; scene.add(this.m); this.n = 0;
  }
  begin() { this.n = 0; }
  put(x, y, z, rx, ry, rz, sx, sy, sz, heat = 0, flash = 0, fade = 0, tint = 0, c = null, em = 0) {
    if (this.n >= this.max) return; const i = this.n++; _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); _m.toArray(this.m.instanceMatrix.array, i * 16);
    const f = this.fx.array, k = this.col.array, j = i * 4; f[j] = heat; f[j + 1] = flash; f[j + 2] = fade; f[j + 3] = tint; if (c) { k[j] = c[0]; k[j + 1] = c[1]; k[j + 2] = c[2]; } else k[j] = k[j + 1] = k[j + 2] = 1; k[j + 3] = em;
  }
  end() { this.m.count = this.n; this.m.visible = this.n > 0; if (!this.n) return; for (const a of [this.m.instanceMatrix, this.fx, this.col]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } }
  dispose() { this.scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); this.m.dispose(); }
}
