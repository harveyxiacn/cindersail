// 霜轭的雪橇避震与测天的经纬仪总成。饰件固接到原有四足、三脚及炮座节点。
import { tau,H,sides,dark,iron,steel,silver,brass,gold,cream,red,orange,eye,lamp,
  panel,axle,piston,hose,grille,stripe } from './fittings.js';

export function snowRig(k) {
  for(let i=0;i<4;i++) {
    const s=i%2?-1:1,f=i<2?1:-1;
    k.on('leg'+i);
    axle(k,s*.53,0,0,.61,s);
    panel(k,[[-.72,.04],[-.36,.91],[.68,.86],[.84,.21],[.45,-.74],[-.39,-.86]],.44,'b',
      {x:s*.62,y:-.95,z:f*.1,ry:s*H,flip:s*f<0},.095);
    piston(k,[s*.72,-.84,-f*.27],[s*.86,-2,f*.16],.155);
    k.on('shin'+i);
    axle(k,s*.46,0,0,.45,s);
    k.box(.83,1.39,.83,'a',{y:-1.17,t:[1.18,1.31],k:.166})
      .box(.98,.18,1.06,orange,{y:-.75})
      .box(.86,.28,.86,iron,{y:-1.9});
    panel(k,[[-.45,.58],[.45,.58],[.52,.05],[.22,-.68],[-.27,-.68],[-.53,.03]],.34,'b',{y:-.34,z:.51,rx:.25});
    k.box(.85,.11,2.48,steel,{y:-2.54,z:.23})
      .box(.72,.25,1.41,'b',{y:-2.31,z:.28,t:[.81,.72]});
    if(k.fine) {
      axle(k,s*.38,-2.19,.02,.27,s);
      for (let j=0;j<2;j++) piston(k,[(j-.5)*.5,-.12,-.43],[(j-.5)*.5,-2.33,-.57],.116);
      stripe(k,0,-.21,.728,s,cream);
      for(let j=0;j<3;j++) k.box(.065,.087,.46,iron,{x:s*.462,y:-1.18-.147*j});
    }
  }
  for(const [s,n] of sides) {
    k.on('torso');
    for(let j=0;j<4;j++) {
      panel(k,[[-.71,.44],[-.42,.86],[.69,.71],[.56,-.6],[-.27,-.83],[-.69,-.52]],.45,j===0?'b':'a',
        {x:1.37*s,y:.19,z:1.94-j*1.42,ry:s*H,flip:s<0});
      if(k.fine) for(let h=0;h<3;h++) k.box(.05,.39,.12,iron,{x:s*1.602,y:.1,z:1.79-j*1.42+.21*h,rx:.3});
    }
    k.node('yoke'+n,'torso',s*2.58,-.42,3.01);
    axle(k,0,0,0,.49,s);
    k.box(.57,.95,.83,'a',{y:.61,t:[1.16,.86],rz:-s*.2})
      .cyl(.253,.257,.29,iron,{x:s*.1,y:.68,z:.46,rx:H,n:10})
      .cyl(.149,.166,.08,eye,{x:s*.1,y:.68,z:.62,rx:H,n:10});
    panel(k,[[-.32,.86],[.33,.86],[.43,1.61],[.26,2.33],[-.17,2.7],[-.45,1.52]],.48,'b',{x:s*.21,flip:s<0});
    k.box(.69,.17,.56,orange,{x:s*.21,y:1.31});
    if(k.fine) grille(k,s*.21,1.79,.25,.42,.46,4);
    k.on('head');
    panel(k,[[-.65,.01],[.35,.54],[1.22,.42],[1.47,-.19],[1.17,-.54],[-.28,-.64]],.39,'b',
      {x:s*.56,y:-.06,z:.95,ry:-s*H,flip:s<0});
    k.strut([s*.57,.24,.5],[s*.92,.97,-.18],.172,steel,{r2:.055})
      .box(.228,.18,1.47,cream,{x:s*.44,y:.29,z:.74,rx:.28});
    hose(k,[[s*.55,-.37,1.44],[s*.84,-.81,.99],[s*.87,-.89,.12],[s*.67,-.32,-.55]],.117);
    k.on('torso').cyl(.52,.44,1.36,dark,{x:s*.66,z:-3.31,rx:H})
      .cyl(.35,.44,.099,lamp,{x:s*.66,z:-4.01,rx:H,glow:.83});
  }
  k.on('head').box(1.35,.51,.49,dark,{y:.053,z:1.31,t:[.86,.83]})
    .box(1.27,.138,.41,eye,{y:.11,z:1.39})
    .box(.71,.31,.62,iron,{y:-.44,z:1.95});
  grille(k,0,-.44,2.28,.53,.26,3);
  for(let i=0;i<5;i++) {
    const h=[1.9,2.7,3.1,2.6,1.8][i];
    k.on('sail'+i);
    for(const [s] of sides) {
      k.strut([s*.68,.09,0],[s*1.043,h*.55,0],.087,iron)
        .strut([s*1.043,h*.55,0],[s*.55,h,0],.092,'b')
        .box(1.53,.23,.21,steel,{y:h*.41,z:s*.056})
        .box(1.14,.21,.22,'b',{y:h,z:s*.05});
      for (let j=0;j<4;j++) k.box(1.42,.081,.199,iron,{y:h*(.23+j*.15),z:s*.039});
      panel(k,[[0,.29],[.33,.09],[.27,h*.72],[0,h+.12],[-.27,h*.72],[-.33,.09]],.18,'b',{z:s*.152});
    }
  }
}

export function observatory(k) {
  for (let i=0;i<3;i++) {
    const a=i*tau/3+Math.PI,x=Math.sin(a),z=Math.cos(a);
    k.on('leg'+i);
    const P=(f,t=0) => [x*f+z*t,-f*2.63,z*f-x*t];
    for(const [s] of sides) piston(k,P(.1,s*.37),P(1.35,s*.32),.155);
    k.box(.91,1.78,.82,'a',{x:x*.55,y:-1.44,z:z*.55,rx:-.37,ry:a,t:[1.2,1.06]})
      .box(1,.21,.88,brass,{x:x*.64,y:-1.74,z:z*.64,rx:-.37,ry:a});
    k.on('shin'+i).cyl(.43,.43,.96,iron,{rz:H,n:12})
      .box(.74,1.6,.65,iron,{x:x*.49,y:-1.25,z:z*.49,rx:-.37,ry:a,t:[1.15,1]})
      .box(.57,1.12,.19,'a',{x:x*.92,y:-1.31,z:z*.92,rx:-.37,ry:a})
      .cyl(.42,.67,.23,iron,{x:x*1.25,y:-3.38,z:z*1.25,n:8});
    axle(k,(i===1?-1:1)*.46,0,0,.39,i===1?-1:1);
    k.on('sail'+i);
    const b=a+Math.PI/3;
    for (const [s] of sides) {
      const u=b+s*.93;
      k.strut([Math.sin(u)*1.2,0,Math.cos(u)*1.2],[Math.sin(u)*2.41,-3.61,Math.cos(u)*2.41],.087,iron);
    }
  }
  k.on('root').cyl(1.46,1.46,.18,steel,{y:6.85,n:24})
    .cyl(1.35,1.35,.27,dark,{y:7.17,n:24});
  for(let i=0;i<(k.fine?48:12);i++) {
    const a=i*tau/(k.fine?48:12);
    k.box(.069,i%4?.1:.2,.08,i%4?cream:gold,{x:Math.sin(a)*1.353,z:Math.cos(a)*1.353,y:7.22,ry:a});
  }
  for(const [s] of sides) {
    k.on('torso').box(.71,1.52,1.04,'a',{x:s*1.16,y:1,t:[.84,.82]})
      .box(.76,.24,1.12,red,{x:s*1.16,y:.84});
    grille(k,s*1.16,1.22,.519,.45,.42,4);
    k.on('gun');
    axle(k,s*1.49,0,0,.91,s);
    k.ring(1.27,.094,brass,{x:s*1.57,rz:H,n:24});
    if(k.fine) for(let j=0;j<40;j++) {
      const a=tau*j/40;
      k.box(.04,j%5?.109:.26,.053,j%5?dark:red,{x:s*1.674,y:Math.cos(a)*1.065,z:Math.sin(a)*1.065,rx:a});
    }
    piston(k,[s*.41,-.25,.27],[s*.47,-.29,2.84],.12);
    hose(k,[[s*.56,-.23,-1.11],[s*.76,-.87,-1.21],[s*.63,-.9,.09],[s*.4,-.53,.79]],.107);
  }
  k.on('gun');
  for(let j=0;j<6;j++) k.cyl(.57,.57,.085,iron,{z:1.22+j*.24,rx:H,n:18});
  k.cyl(.76,.76,.138,brass,{z:3.37,rx:H,n:24})
    .ring(.53,.089,dark,{z:3.5,rx:H,n:24})
    .cyl(.37,.48,.25,'#064a65',{z:3.52,rx:H,n:24})
    .cyl(.24,.33,.06,eye,{z:3.66,rx:H,n:24})
    .cyl(.16,.16,1.53,iron,{y:.68,z:1.09,rx:H,n:12})
    .cyl(.12,.12,.09,lamp,{y:.68,z:1.87,rx:H,n:10,glow:.8});
}
