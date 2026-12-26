// 模型展台。复用游戏的 WebGL 上下文，独立相机和光照，静止时不重画。
import { THREE } from './engine.js';
import { Assembly } from './assembly.js';

const shadow = /* glsl */`
uniform mat4 lightVP;
uniform sampler2D depthMap;
float shade(vec3 p, float bias, float radius) {
  vec3 v = (lightVP*vec4(p,1.)).xyz*.5+.5;
  if(any(greaterThan(abs(v.xy-.5),vec2(.497)))) return 1.;
  float a = 0.;
  for(int i=-1; i<=1; ++i) for(int j=-1; j<=1; ++j) {
    a += smoothstep(-.0006,.0006,texture(depthMap,v.xy+vec2(i,j)*radius).x - v.z + bias);
  }
  return a/9.;
}`;
const vs = /* glsl */`
in vec3 tone, surface;
in float glow;
out vec3 world, n, base, spec;
out float depth, heat;
void main(){
  vec4 p = modelViewMatrix*vec4(position,1.);
  gl_Position = projectionMatrix*p;
  world=(modelMatrix*vec4(position,1.)).xyz;
  depth=-p.z;
  n=normalize(normalMatrix*normal);
  base=tone; spec=surface; heat=glow;
}`;
const fs = /* glsl */`
layout(location=0) out vec4 color;
layout(location=1) out vec4 dataOut;
in vec3 world, n, base, spec;
in float depth, heat;
uniform vec3 sun;
${shadow}
float hash21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
// 摄影棚反射环境：顶部柔光、正面主灯、冷色轮廓灯条、暖色侧灯与地面反光。
vec3 studioEnv(vec3 r, float blur) {
  vec3 e = mix(vec3(.024,.03,.042), vec3(.15,.19,.26), smoothstep(-.72,.6,r.y));
  e += vec3(1.2,1.1,.96)*smoothstep(.54-blur,.98,r.y)*.42;
  e += vec3(3.3,3.12,2.86)*smoothstep(.86-blur,.992,dot(r, normalize(vec3(-.5,.46,.74))));
  e += vec3(2.1,2.5,3.1)*smoothstep(.9-blur,.994,dot(r, normalize(vec3(.86,.16,.48))))*smoothstep(.02,.55,r.y*.7+.2);
  e += vec3(1.7,1.1,.62)*smoothstep(.92-blur,.996,dot(r, normalize(vec3(-.88,-.12,-.46))));
  e += vec3(1.1,1.16,1.24)*smoothstep(.95-blur,.998,dot(r, normalize(vec3(.12,.82,-.56))))*.75;
  e += vec3(.2,.15,.11)*smoothstep(-.15,-.85,r.y)*.55;
  return e;
}
void main(){
  vec3 N=normalize(n)*(gl_FrontFacing ? 1. : -1.);
  vec3 V=vec3(0.,0.,1.), L=mat3(viewMatrix)*sun;
  float nv=max(.0,N.z), nl=max(0.,dot(N,L)), metal=spec.x, rough=spec.y;
  vec3 albedo=pow(base,vec3(2.2));
  // 金属漆微颗粒、拉丝与粗糙度起伏
  float grain=hash21(floor(world.xy*190.+world.z*137.))-.5;
  float brush=sin(world.y*260.+world.x*48.)*.5+.5;
  float micro=mix(grain,brush-.5,.34)*.055;
  float mr=clamp(rough+micro*(.6+metal*.8),.06,.86);
  float metalness=clamp(metal+micro*.2,0.,1.);
  vec3 F0=mix(vec3(.04),albedo,metalness);
  float vis=shade(world,.00053+.00163*(1.-nl),.00059);
  vec3 nw=N*mat3(viewMatrix);
  vec3 amb=mix(vec3(.06,.065,.078),vec3(.34,.42,.55),.5+.5*nw.y);
  vec3 sunC=vec3(1.56,1.44,1.29);
  vec3 diffuse=albedo*(1.-metalness*.92)*(amb+sunC*vis*nl*.48);
  vec3 R=reflect(-V,N);
  vec3 F=F0+(max(vec3(1.-mr),F0)-F0)*pow(1.-nv,5.);
  vec3 env=studioEnv(R,mr*.5);
  vec3 col=diffuse+F*env*(.72+.28*vis);
  // 直接光高光
  vec3 Hv=normalize(L+V);
  float nh=max(0.,dot(N,Hv)), a=max(.025,mr*mr);
  float D=a*a/(3.14159*pow(nh*nh*(a*a-1.)+1.,2.));
  col+=mix(vec3(.04),albedo,metalness)*min(D,80.)*nl*vis*.82;
  // 漆面清漆层
  float coat=(1.-smoothstep(.38,.82,metal))*(.35+.65*(1.-smoothstep(.12,.42,rough)));
  vec3 envC=studioEnv(reflect(-V,N),.012+mr*.1);
  float Fc=.04+(1.-.04)*pow(1.-nv,5.);
  col+=envC*(Fc*.95+vec3(.03))*coat;
  col+=vec3(.17,.36,.66)*pow(max(0.,dot(N,normalize(vec3(.84,.44,-.49)))),2.)*(1.-nv)*(.42+.34*metalness);
  col+=vec3(.42,.24,.10)*pow(max(0.,dot(N,normalize(vec3(-.97,.26,-.47)))),3.)*(.32+.28*metalness);
  col+=vec3(1.,.32,.035)*heat*.16;
  col=mix(col,albedo*1.93+base*.04,spec.z*.92);
  col=pow(col/(col+.6)*1.28,vec3(.485));
  color=vec4(col,spec.z);
  // 将深度的整数与小数分开，近看平面时半精度贴图也不易出现暗带。
  dataOut=vec4(N.xy*.5+.5,fract(depth),floor(depth)/64.);
}`;
const vsQuad = 'out vec2 uv0; void main(){ uv0=uv; gl_Position=vec4(position.xy,0.,1.); }';
const compose = /* glsl */`
uniform sampler2D tColor, tData;
uniform vec3 center, rightDir, upDir, eyeDir;
uniform vec2 extent, px;
uniform float showAO;
in vec2 uv0;
out vec4 finalColor;
${shadow}
float sq(float x){return x*x;}
vec3 floorColor(vec2 uv) {
  vec2 k=uv-.5;
  vec3 c=vec3(.038,.059,.086)+vec3(.16,.216,.267)*exp(-4.2*dot(k,k));
  if(eyeDir.y<=.005) return c;
  vec3 q=center+rightDir*k.x*extent.x+upDir*k.y*extent.y;
  vec3 p=q-eyeDir*((q.y+.025)/eyeDir.y);
  float d=length(p.xz), fade=1.-smoothstep(8.,24.,d);
  float line=max(.012, fwidth(d)*.55);
  float rim=1.-smoothstep(line,line*2., min(abs(d-6.8),abs(d-7.12)));
  float a=atan(p.z,p.x);
  float tick=(1.-smoothstep(.015,.05,abs(fract(a*18./3.14159265+.5)-.5)))*step(6.56,d)*step(d,6.78);
  float arc=step(.76,cos(4.*a))*step(6.85,d)*step(d,6.98);
  vec3 floorC=vec3(.149,.188,.226)+vec3(.068,.093,.133)*exp(-sq(d*.14));
  floorC+=vec3(.17,.22,.26)*rim+vec3(.8,.37,.086)*(arc+tick);
  floorC*=.42+.58*smoothstep(0.,4.2,d);
  if (d<13.) floorC*=.53+.47*shade(p,.00081,.0025);
  return mix(c,floorC,fade*smoothstep(.02,.16,eyeDir.y));
}
void main(){
  vec4 t=texture(tData,uv0);
  vec3 c=floorColor(uv0);
  float occ=0.;
  if(t.a>.001){
    vec4 base=texture(tColor,uv0);
    vec2 norm=t.xy*2.-1.;
    vec3 N=vec3(norm,sqrt(max(0.,1.-dot(norm,norm))));
    if(showAO>.5) {
      vec2 dir=vec2(1.,0.);
      for(int j=0;j<16;j++){
        float s=.035+.42*sq(float(j)/15.);
        vec2 v=dir*s;
        vec2 z=texture(tData,uv0+v/extent).ba;
        vec3 l=vec3(v,dot(t.ba-z,vec2(1.,64.)));
        float r=length(l);
        occ+=max(0.,dot(N,l)/r-.089)*(1.-smoothstep(.1,.96,r));
        dir=mat2(-.737,.675,-.675,-.737)*dir;
      }
    }
    c=base.rgb*(1.-min(.59,occ*.096)*(1.-base.a));
  }
  vec3 glow=vec3(0.);
  for(int i=0;i<8;i++){
    vec2 dir=vec2(cos(float(i)*2.4),sin(float(i)*2.4));
    vec4 g=texture(tColor,uv0+dir*px*(1.4+float(i)*1.6));
    glow+=g.rgb*g.a;
  }
  c+=glow*.032;
  float noise=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.545);
  finalColor=vec4(c*(1.-.41*dot(uv0-.5,uv0-.5))+.009*(noise-.5),1.);
}`;

// 动作演示的循环脚本：按秒播放，at 以 30 Hz 战斗帧计。
const CLIPS = [
  { name: '待机', act: '', dur: 1.5 },
  { name: '步行', act: '', dur: 1.9, spd: 0.62 },
  { name: '主炮', act: 'light', dur: 0.6, ad: 12 },
  { name: '重炮', act: 'heavy', dur: 1.25, ad: 33, hw: 18 },
  { name: '近战一', act: 'melee', dur: 0.85, ad: 18, combo: 0 },
  { name: '近战二', act: 'melee', dur: 0.85, ad: 18, combo: 1 },
  { name: '近战三', act: 'melee', dur: 1.0, ad: 20, combo: 2 },
  { name: '机体技', act: 'skill', dur: 0.7, ad: 15 },
  { name: '冲刺', act: 'dash', dur: 0.6, ad: 9 },
  { name: '展帆散热', act: 'vent', dur: 1.25, ad: 9999 },
  { name: '受击反冲', act: '', dur: 0.8, ad: 27, stag: 1 },
  { name: '过热', act: 'over', dur: 1.15, ad: 105 },
];
const CLIP_TOTAL = CLIPS.reduce((s, c) => s + c.dur, 0);

export class Studio {
  constructor(E) {
    this.E = E;
    this.scene = new THREE.Scene();
    this.cam = new THREE.OrthographicCamera(-8,8,8,-8,.1,64);
    this.light = new THREE.OrthographicCamera(-15,15,15,-15,.5,58);
    const sun = new THREE.Vector3(-.55,.89,.68).normalize();
    this.light.position.copy(sun).multiplyScalar(28);
    this.light.position.y += 7;
    this.light.lookAt(0,7,0);
    this.light.updateMatrixWorld();
    const size = E.mobile ? 1024 : 2048;
    this.map = new THREE.WebGLRenderTarget(size,size,{depthTexture:new THREE.DepthTexture(size,size)});
    this.depth = new THREE.MeshBasicMaterial({side:THREE.DoubleSide, colorWrite:false});
    const shadowU = {lightVP:{value:new THREE.Matrix4().multiplyMatrices(this.light.projectionMatrix,this.light.matrixWorldInverse)},depthMap:{value:this.map.depthTexture}};
    this.material = new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:vs,fragmentShader:fs,
      side:THREE.DoubleSide,uniforms:{sun:{value:sun},...shadowU}});
    const V = () => ({value:new THREE.Vector3()});
    this.post = new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:vsQuad,fragmentShader:compose,depthTest:false,depthWrite:false,
      uniforms:{...shadowU,tColor:{value:null},tData:{value:null},center:V(),eyeDir:V(),rightDir:V(),upDir:V(),
        extent:{value:new THREE.Vector2()},px:{value:new THREE.Vector2()},showAO:{value:E.type===THREE.HalfFloatType?1:0}}});
    this.playing = ''; this.build = 0; this.buildT = 0; this.actionT = 0;
    this.onPlayEnd = null; this.onTick = null;
  }
  load(id, accent) {
    if (this.playing) { this.playing = ''; this.onPlayEnd?.(''); }
    this.model?.dispose();
    this.model = new Assembly(id,this.material,accent);
    this.scene.add(this.model.root);
    this.reset();
  }
  reset() {
    this.spin = false; this.yaw = .48; this.pitch = .183; this.zoom = 1; this.panX = this.panY = 0;
    this.pose(.84,0);
  }
  stopPlay(restore = true) {
    if (!this.playing) return;
    const was = this.playing;
    this.playing = '';
    if (restore && this.model) this.model.pose(this.open, this.split);
    this.dirty = true;
    this.onPlayEnd?.(was);
  }
  pose(open,split) {
    if (this.playing) this.stopPlay(false);
    this._shape(open, split);
  }
  _shape(open, split) {
    this.split=split; this.open=open;
    this.model.pose(open,split);
    this.measure();
  }
  measure() {
    const box = new THREE.Box3().setFromObject(this.model.root,true);
    this.size = box.getSize(new THREE.Vector3());
    this.mid = box.getCenter(new THREE.Vector3());
    if (this.model.parts.breech) this.mid.x = this.mid.z = 0;
    // 旋转时取外接圆柱的直径，避免手机竖屏把后掠帆尖裁掉。
    const v=new THREE.Vector3();
    let radius2=0;
    this.model.root.traverse(obj=>{
      if (!obj.isMesh) return;
      const a=obj.geometry.attributes.position;
      for(let i=0;i<a.count;i++) {
        v.fromBufferAttribute(a,i).applyMatrix4(obj.matrixWorld).sub(this.mid);
        radius2=Math.max(radius2,v.x*v.x+v.z*v.z);
      }
    });
    this.width=2*Math.sqrt(radius2);
    this.shadowDirty = this.dirty = true;
  }
  startBuild() {
    if (!this.model) return;
    if (this.playing) this.stopPlay(false);
    this._shape(this.open, 0);
    this.build = 0; this.buildT = 0; this.playing = 'build';
    this.model.pose(this.open, 0, 0);
    this.dirty = true;
    this.onTick?.('build', this.model.stageAt(0));
  }
  startAction() {
    if (!this.model?.kit?.motion) return;
    if (this.playing) this.stopPlay(false);
    this._shape(this.open, 0);
    this.playing = 'action'; this.actionT = 0;
    this.model.phase = 0; this.model.driver.spin = 0;
    this.dirty = true;
    this._advanceAction(0);
  }
  _advanceAction(dt) {
    this.actionT += dt;
    let t = this.actionT % CLIP_TOTAL, i = 0;
    while (i < CLIPS.length - 1 && t >= CLIPS[i].dur) { t -= CLIPS[i].dur; i++; }
    const clip = CLIPS[i], local = Math.min(t, clip.dur);
    const at = Math.min(local * 30, clip.ad || 18);
    this.model.applyMotion(clip.act, at, clip.ad || clip.dur * 30, clip, this.open, dt);
    this.onTick?.('action', clip.name);
  }
  resize() {
    const E = this.E;
    this.w = E.w; this.h = E.h;
    const scale = Math.min(E.mobile?1.55:1.65,Math.sqrt((E.mobile?1.65e6:3.3e6)/(E.w*E.h)));
    const w = Math.round(E.w*scale), h = Math.round(E.h*scale);
    this.rt?.dispose();
    this.rt = new THREE.WebGLRenderTarget(w,h,{count:2,type:E.type});
    const u = this.post.uniforms;
    u.tColor.value=this.rt.textures[0]; u.tData.value=this.rt.textures[1]; u.px.value.set(1/w,1/h);
    this.dirty = true;
  }
  frame(dt) {
    if(this.w!==this.E.w || this.h!==this.E.h) this.resize();
    if(!this.dirty && !this.spin && !this.playing) return;
    const r=this.E.r, c=this.cam, u=this.post.uniforms;
    if (this.spin) this.yaw+=dt*.36;
    if (this.playing === 'build') {
      this.buildT = Math.min(1, this.buildT + dt / 3.2);
      this.build = this.buildT;
      this.model.pose(this.open, 0, this.build);
      this.onTick?.('build', this.model.stageAt(this.build));
      if (this.buildT >= 1) { this.playing = ''; this.onPlayEnd?.('build'); }
    } else if (this.playing === 'action') {
      this._advanceAction(dt);
    }
    const yaw=this.yaw, pitch=this.pitch;
    const dir = u.eyeDir.value.set(Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch));
    const right = u.rightDir.value.set(Math.cos(yaw),0,-Math.sin(yaw)), up=u.upDir.value.crossVectors(dir,right);
    const center = u.center.value.copy(this.mid).addScaledVector(right,this.panX).addScaledVector(up,this.panY);
    const aspect = this.w/this.h, sz=this.size;
    const portrait=this.w<=530 && this.h>510;
    const free = this.h<510 ? .68 : portrait ? Math.max(.39,1-332/this.h) : this.w<=900 ? .69 : .772;
    const height = Math.max((sz.y+sz.z*.11)/free, this.width*1.067/aspect, this.width*Math.abs(Math.sin(pitch))/free) / this.zoom;
    if(portrait) center.addScaledVector(up,-height*40/this.h);
    u.extent.value.set(height*aspect,height);
    this.units=height/this.h;
    c.left = -(c.right = height*aspect/2); c.bottom = -(c.top = height/2);
    c.position.copy(center).addScaledVector(dir,32); c.lookAt(center); c.updateProjectionMatrix();
    r.info.reset();
    if(this.shadowDirty) {
      this.scene.overrideMaterial=this.depth;
      r.setRenderTarget(this.map); r.clear(); r.render(this.scene,this.light);
      this.scene.overrideMaterial=null;
      this.shadowDirty=false;
    }
    r.setRenderTarget(this.rt); r.setClearColor(0,0); r.clear(); r.render(this.scene,c);
    this.E.pass(this.post,null);
    this.dirty=false;
  }
  dispose() {
    this.playing = ''; this.onPlayEnd = this.onTick = null;
    this.model?.dispose(); this.material.dispose(); this.post.dispose(); this.depth.dispose();
    this.map.dispose(); this.rt?.dispose();
  }
}
