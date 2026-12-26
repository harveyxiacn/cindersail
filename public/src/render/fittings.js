// 活动骨架使用的共用轴承、液压杆、钣金和表面细节。
export const tau = 2 * Math.PI, H = Math.PI / 2;
export const dark = '#151c29', iron = '#374456', steel = '#8494a0', silver = '#c6d1d3';
export const brass = '#c58440', gold = '#ffc36b', copper = '#80391e', cream = '#f5efe1';
export const red = '#c83018', orange = '#f45826', eye = '#53f7f8', lamp = '#ffac25';
export const sides = [[1, 'L'], [-1, 'R']];

// 凸多边形装甲。沿各棱法线等宽内缩，前后端面分别接一圈斜切面。
export function panel(k, points, depth, color, o = {}, cut = 0.055) {
  const p = [...points], prev = i => (i + p.length - 1) % p.length;
  if (p.reduce((a, [x,y], i) => a + p[prev(i)][0]*y - p[prev(i)][1]*x, 0) < 0) p.reverse();
  const w = Math.min(depth * .38, cut), z = depth / 2;
  if (!k.fine || w <= .005) return k.plate(p, depth, color, o);
  const normals = p.map(([x,y], i) => {
    const [a,b] = p[prev(i)], len = Math.hypot(x-a, y-b);
    return [(b-y)/len, (x-a)/len];
  });
  const inset = p.map(([x,y],i) => {
    const [a,b] = normals[i], [c,d] = normals[(i+1)%p.length];
    const m = w / Math.max(.45, 1+a*c+b*d);
    return [x+(a+c)*m,y+(b+d)*m];
  });
  const ring = (pts, t) => pts.map(([x,y]) => [x,y,t]);
  const layers = [ring(inset,-z),ring(p,w-z),ring(p,z-w),ring(inset,z)], tris = [];
  for (let r = 1; r < 4; r++) {
    const A = layers[r-1], B = layers[r];
    for (let i=0;i<p.length;i++) { const j = prev(i); tris.push(A[j], A[i], B[i], A[j], B[i], B[j]); }
  }
  const [back,,,front] = layers;
  for (let i=2;i<p.length;i++) tris.push(front[0],front[i-1],front[i],back[0],back[i],back[i-1]);
  return k.push(tris, color, o);
}
export function axle(k,x,y,z,r,s) {
  const disk = (t,rad,d,c,n=12) => k.cyl(r*rad,r*rad,r*d,c,{x:x+s*t*r,y,z,rz:H,n});
  disk(0,1,.64,dark); disk(.33,.83,.14,steel); disk(.43,.67,.18,iron); disk(.55,.32,.14,brass,6);
  if (!k.fine) return;
  disk(.64,.18,.05,dark,6);
  for (let i=0;i<6;i++) k.cyl(r*.066,r*.066,r*.07,silver,{x:x+s*r*.53, y:y+Math.sin(i*tau/6)*r*.52,z:z+Math.cos(i*tau/6)*r*.52,rz:H,n:6});
}
export function piston(k,a,b,r) {
  const at = f => a.map((v,i) => v+(b[i]-v)*f);
  k.strut(a,b,r*.55,silver,{n:8}).strut(a,at(.58),r,iron,{n:8})
    .strut(at(.5),at(.59),r*1.15,brass,{n:8}).strut(at(.91),b,r,dark);
}
// 电缆的端点和中途的束线箍
export function hose(k,pts,r) {
  if (!k.fine) return;
  for (let i=1;i<pts.length;i++) {
    k.strut(pts[i-1],pts[i],r,dark);
    if (i<pts.length-1) k.ball(r*1.09, i===2 ? brass : iron,{x:pts[i][0],y:pts[i][1],z:pts[i][2],n:7,m:4});
  }
}
export function grille(k, x,y,z, w,h,count, face=1) {
  k.box(w,h,.075,dark,{x,y,z});
  if (k.fine) for (let i=0;i<count;i++) k.box(w*.88,h/count*.48,.1,steel,{x,y:y+h*(.5-(i+.5)/count),z:z+face*.04,rx:-face*.32});
}
export function stripe(k,x,y,z,s=1,c=red) {
  if (k.fine) for(let i=0;i<3;i++) k.box(.069,.185,.025,c,{x:x+(i-1)*.124,y,z,rz:-s*.45,k:0});
}

