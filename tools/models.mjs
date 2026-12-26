// node tools/models.mjs [目录] [帆机 id ...]。默认导出全部帆机，保持与检视默认姿态一致。
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {Assembly} from '../public/src/render/assembly.js';
import {encodeGLB} from '../public/src/render/glb.js';
import {FRAME_IDS, FRAMES} from '../shared/frames.js';
import {VOLUMES} from '../shared/stages.js';
const [dest='tests/out/models', ...ids] = process.argv.slice(2);
mkdirSync(dest,{recursive:true});
for(const id of ids.length?ids:FRAME_IDS) {
  if(!FRAME_IDS.includes(id)) throw new Error('未知帆机 '+id);
  const f=FRAMES[id];
  const m=new Assembly(id,null,id==='dengxin'?'#415268':VOLUMES[f.vol-1].pal.mid);
  const data=encodeGLB(m,id);
  writeFileSync(join(dest, 'cindersail-'+id+'.glb'),data);
  console.log(id,f.n,Object.keys(m.parts).length,m.triangles,data.length);
  m.dispose();
}
