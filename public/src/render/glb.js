// 当前装配姿态导出为自包含 glTF 2.0，右手系、Y 向上、单位米。
// 按表面拆分 primitive，在各节点内焊接位置与法线相同的顶点，保留硬边。
const linear = x => (x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
const align = n => Math.ceil(n/4)*4;
export function encodeGLB(model, name) {
  const nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], chunks=[];
  const gltf={asset:{version:'2.0',generator:'Cindersail'},scene:0,scenes:[{name,nodes:[0]}],
    nodes,meshes,materials,accessors,bufferViews,buffers:[{byteLength:0}]};
  let length=0;
  function buffer(array, type, bounds={}, animation=false) {
    const components={SCALAR:1,VEC3:3,VEC4:4}[type];
    const target=animation ? undefined : type==='VEC3'?34962:34963;
    const bufferView=bufferViews.push({buffer:0,byteOffset:length,byteLength:array.byteLength,target})-1;
    chunks.push(new Uint8Array(array.buffer,array.byteOffset,array.byteLength));
    length+=align(array.byteLength);
    return accessors.push({bufferView,componentType:array instanceof Float32Array?5126:array.BYTES_PER_ELEMENT===2?5123:5125,
      count:array.length/components,type,...bounds})-1;
  }
  const matIDs=new Map();
  function material({tone,surface},v) {
    const rgb=[tone.getX(v),tone.getY(v),tone.getZ(v)].map(linear);
    const glow=surface.getZ(v), id=rgb.join()+'@'+glow;
    if(!matIDs.has(id)) {
      const pbrMetallicRoughness={baseColorFactor:[...rgb,1],metallicFactor:surface.getX(v),roughnessFactor:surface.getY(v)};
      const hex=Array.from(tone.array.subarray(v*3,v*3+3),n=>n.toString(16).padStart(2,'0')).join('');
      const m={name:(glow?'Lens':'Panel')+'_'+hex,pbrMetallicRoughness,doubleSided:true};
      if(glow) m.emissiveFactor=rgb;
      matIDs.set(id,materials.push(m)-1);
    }
    return matIDs.get(id);
  }
  function mesh(geo,name) {
    const a=geo.attributes,p=a.position.array,n=a.normal.array;
    const map=new Map(), groups=new Map(), positions=[],normals=[];
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<p.length;i+=9) {
      if(Math.hypot(n[i],n[i+1],n[i+2])<.99) continue;
      const mat=material(a,i/3);
      if(!groups.has(mat)) groups.set(mat,[]);
      const indices=groups.get(mat);
      for(let j=i;j<i+9;j+=3) {
        const key=[p[j],p[j+1],p[j+2],n[j],n[j+1],n[j+2]].join();
        if(!map.has(key)) {
          map.set(key,positions.length/3);
          for(let t=0;t<3;t++) {
            positions.push(p[j+t]); normals.push(n[j+t]);
            min[t]=Math.min(min[t],p[j+t]); max[t]=Math.max(max[t],p[j+t]);
          }
        }
        indices.push(map.get(key));
      }
    }
    if(!positions.length) return;
    const attributes={POSITION:buffer(new Float32Array(positions),'VEC3',{min,max}),NORMAL:buffer(new Float32Array(normals),'VEC3')};
    const Index=map.size<65535 ? Uint16Array : Uint32Array;
    const primitives=[...groups].map(([material,list])=>({attributes,material,indices:buffer(new Index(list),'SCALAR')}));
    return meshes.push({name,primitives})-1;
  }
  const objects=[];
  function add(obj) {
    objects.push(obj);
    const node={name:obj.name || name,translation:obj.position.toArray(),rotation:obj.quaternion.toArray(),scale:obj.scale.toArray()};
    const id=nodes.push(node)-1;
    for(const child of obj.children) {
      if(child.isMesh) node.mesh=mesh(child.geometry,node.name);
      else (node.children ||= []).push(add(child));
    }
    return id;
  }
  add(model.root);
  // 运动片段独立保存，默认节点变换仍是玩家正在看的姿态。
  const {open,split}=model;
  function clip(name, poses) {
    const samplers=[], channels=[];
    const frames=poses.map(([t,o,s])=>{
      model.pose(o,s);
      return objects.map(obj=>({translation:obj.position.toArray(),rotation:obj.quaternion.toArray(),scale:obj.scale.toArray()}));
    });
    let input;
    for(let node=0;node<nodes.length;node++) for(const path of ['translation','rotation','scale']) {
      const samples=frames.map(frame=>frame[node][path]);
      if(samples.every(v=>v.every((x,i)=>x===samples[0][i]))) continue;
      input ??= buffer(new Float32Array(poses.map(p=>p[0])),'SCALAR',{min:[0],max:[poses.at(-1)[0]]},true);
      const output=buffer(new Float32Array(samples.flat()),path==='rotation'?'VEC4':'VEC3',{},true);
      const sampler=samplers.push({input,output,interpolation:'LINEAR'})-1;
      channels.push({sampler,target:{node,path}});
    }
    if(channels.length) (gltf.animations ||= []).push({name,samplers,channels});
  }
  try {
    clip('Sails',[[0,open,split],[1,0,split],[2.5,1,split],[3.5,open,split]]);
    clip('Assembly',[[0,open,split],[2,open,1],[3,open,1],[5,open,0],[6,open,split]]);
  } finally { model.pose(open,split); }
  gltf.buffers[0].byteLength=length;
  const json=new TextEncoder().encode(JSON.stringify(gltf)),size=align(json.length);
  const file=new Uint8Array(28+size+length), header=new DataView(file.buffer);
  const word=(i,v)=>header.setUint32(i,v,true);
  word(0,0x46546c67); word(4,2); word(8,file.length); word(12,size); word(16,0x4e4f534a);
  file.fill(32,20,20+size); file.set(json,20);
  word(20+size,length); word(24+size,0x004e4942);
  let offset=28+size;
  for(const chunk of chunks) { file.set(chunk,offset); offset+=align(chunk.length); }
  return file;
}
export function downloadGLB(model,id) {
  const file=new Blob([encodeGLB(model,id)],{type:'model/gltf-binary'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(file);
  link.download='cindersail-'+id+'.glb';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
