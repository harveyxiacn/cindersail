import { G } from '../game.js';
import { Studio } from '../render/studio.js';
import { FRAMES, FRAME_IDS, ROLES } from '../../shared/frames.js';
import { VOLUMES } from '../../shared/stages.js';
import { h } from './dom.js';

const limit = (v,min,max) => Math.max(min,Math.min(max,v));
const two = i => String(i).padStart(2,'0');
export function inspect(id) {
  if(!G.E || G.studio) return;
  const studio = G.studio = new Studio(G.E);
  let index=FRAME_IDS.indexOf(id);
  const title=h('h1'), kind=h('div.kit-kind'), serial=h('div.kit-serial'), bio=h('p');
  const slider = (name,value) => h('input',{type:'range',min:0,max:100,value,'aria-label':name,
    oninput:()=>studio.pose(+sail.value/100,+split.value/100)});
  const sail=slider('展帆',84), split=slider('分解',0);
  const spin = h('button.chip',{onclick:()=>setSpin(!studio.spin)},'自动旋转');
  const setSpin = active => { studio.spin=active; spin.classList.toggle('on',active); spin.setAttribute('aria-pressed',String(active)); };
  const buildBtn = h('button.chip',{title:'按说明书分件顺序逐件组装',onclick:()=>togglePlay('build')},'组装回放');
  const actBtn = h('button.chip',{title:'循环预览待机、步行、射击、近战与受击动作',onclick:()=>togglePlay('action')},'动作演示');
  const play = h('div.kit-play',{hidden:''});
  const syncPlay = () => {
    const mode = studio.playing;
    play.hidden = !mode; if (!mode) play.textContent = '';
    for (const [b, k] of [[buildBtn,'build'],[actBtn,'action']]) {
      b.classList.toggle('on', mode === k); b.setAttribute('aria-pressed', String(mode === k));
    }
  };
  const togglePlay = kind => {
    if (studio.playing === kind) { studio.stopPlay(); return; }
    split.value = 0; setSpin(false);
    if (kind === 'build') studio.startBuild(); else studio.startAction();
    syncPlay();
  };
  studio.onPlayEnd = () => syncPlay();
  studio.onTick = (mode, label) => { play.hidden = false; play.textContent = (mode === 'build' ? '组装 · ' : '动作 · ') + label; };
  const reset = () => { studio.reset(); setSpin(false); sail.value=84; split.value=0; syncPlay(); };
  const load = delta => {
    index=(index+delta+FRAME_IDS.length)%FRAME_IDS.length;
    const id=FRAME_IDS[index], data=FRAMES[id];
    studio.load(id, id==='dengxin' ? '#415268' : VOLUMES[data.vol-1].pal.mid);
    title.textContent=data.n;
    serial.textContent='CS  /  '+two(index+1)+'   —   '+two(FRAME_IDS.length);
    kind.textContent=ROLES[data.role].n+'  ·  '+data.sail;
    bio.textContent=data.from;
    setSpin(false); sail.value=84; split.value=0;
    buildBtn.hidden = !(studio.model?.kit?.skeletal);
    actBtn.hidden = !(studio.model?.kit?.motion);
    syncPlay();
  };
  const turn = (y,p=.1) => { setSpin(false); studio.yaw=y; studio.pitch=p; studio.panX=studio.panY=0; studio.dirty=true; };
  const zoom = factor => { studio.zoom=limit(studio.zoom*factor,.55,5); studio.dirty=true; };
  const arrow = (d,label) => h('button.kit-arrow.'+(d<0?'prev':'next'),{'aria-label':label,onclick:()=>load(d)},d<0?'‹':'›');
  const view = h('div.kit-surface',{'aria-label':'拖动旋转，滚轮或双指缩放，右键或双指拖动平移'});
  const help = h('p.kit-help',G.E.mobile ? '拖动旋转 · 双指缩放与平移' : '左键旋转　右键平移　滚轮缩放');
  const dialog = h('dialog.model-studio',{'aria-label':'模型检视'},
    view, h('header.kit-id',serial,title,kind,bio),
    h('div.kit-actions', h('button.chip.kit-save',{onclick:async () => {
      const {downloadGLB}=await import('../render/glb.js');
      downloadGLB(studio.model,FRAME_IDS[index]);
    }},'导出 GLB'),h('button.btn.sm.kit-close',{onclick:()=>dialog.close()},'返回机库')),
    arrow(-1,'上一台'),arrow(1,'下一台'),
    h('div.kit-zoom',h('button',{'aria-label':'放大',onclick:()=>zoom(1.2)},'＋'),h('button',{'aria-label':'缩小',onclick:()=>zoom(1/1.2)},'−')),
    help, h('footer',h('div.kit-options',
      h('button.chip',{onclick:()=>turn(0)},'正面'),h('button.chip',{onclick:()=>turn(Math.PI)},'背面'),
      spin,buildBtn,actBtn,h('button.chip',{onclick:reset},'复位')),
      h('div.kit-sliders',h('label','展帆',sail),h('label','分解',split))), play);
  const points = new Map(), span=() => {const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y);};
  view.oncontextmenu=e=>e.preventDefault();
  view.onwheel=e=>{e.preventDefault(); zoom(Math.exp(-e.deltaY*.0015));};
  view.onpointerdown=e=>{
    setSpin(false); view.setPointerCapture(e.pointerId);
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  };
  view.onpointermove=e=>{
    const pt = points.get(e.pointerId); if(!pt) return;
    const dx=e.clientX-pt.x, dy=e.clientY-pt.y, pinch=points.size===2, dist=pinch?span():0;
    pt.x=e.clientX; pt.y=e.clientY;
    if(pinch && dist>2) zoom(span()/dist);
    if(pinch || e.buttons===2 || e.shiftKey) {
      const m=studio.units*(pinch?.5:1);
      studio.panX=limit(studio.panX-dx*m,-10,10); studio.panY=limit(studio.panY+dy*m,-11,11);
    } else {
      studio.yaw-=dx*.009; studio.pitch=limit(studio.pitch+dy*.009,-1.4,1.4);
    }
    studio.dirty=true;
  };
  view.onlostpointercapture=e=>points.delete(e.pointerId);
  dialog.onkeydown=e=>{
    if(e.target.tagName==='INPUT') return;
    if(e.key==='ArrowLeft') load(-1);
    if(e.key==='ArrowRight') load(1);
    if(e.key==='0') reset();
    if(e.key==='+' || e.key==='=') zoom(1.2);
    if(e.key==='-') zoom(1/1.2);
  };
  dialog.onclose=()=>{
    studio.onPlayEnd = studio.onTick = null;
    G.studio=null; studio.dispose(); dialog.remove();
    document.body.classList.remove('inspecting');
  };
  load(0);
  document.body.append(dialog);
  document.body.classList.add('inspecting');
  dialog.showModal();
  studio.frame(0);
}
