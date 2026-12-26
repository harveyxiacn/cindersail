// 归航塔的两代帆机。+Z 朝前，活动节点以各自的转轴为原点。
// 大件沿用战斗配色。细节件随模型档位生成，固定件在 Kit.build 时随所属关节合批。
import {tau,H,sides,dark,iron,steel,silver,brass,gold,copper,cream,red,orange,eye,lamp,
  panel,axle,piston,hose,grille,stripe} from './fittings.js';

// 在斜面上铺设实体钢印，导出时无需额外字体或贴图。
function stencil(k,heavy) {
  const bars=[[0,.16],[.09,.08],[.09,-.08],[0,-.16],[-.09,-.08],[-.09,.08],[0,0]];
  const digits=['012345','12','01346'];
  (heavy?[2,2]:[0,1]).forEach((digit,j)=>{
    for(const b of digits[digit]) {
      const [x,y]=bars[b];
      k.box(x?.052:.158,x?.133:.044,.018,iron,
        {x:x+(j-.5)*.276,y:-1.22+y,z:.763+y*.203,rx:.2,k:.004});
    }
  });
}

function leg(k,s,n,heavy) {
  const trim = heavy ? brass : red;
  k.node('leg'+n,'root',s*.94,5.55,0).ball(.58,iron)
    .strut([0,0,0],[s*.29,-2.55,.27],.37,dark)
    .box(1.06,1.55,1.04,'a',{x:s*.18,y:-1.17,z:.14,t:[1.12,1.23],k:.22,rz:s*.12})
    .box(.94,.25,.99,iron,{x:s*.22,y:-2,z:.22,t:[1.12,1]});
  panel(k,[[-.47,.6],[.47,.6],[.39,-.45],[.19,-.68],[-.32,-.62]],.27,cream,{x:s*.2,y:-1.23,z:.69,flip:s<0,rx:-.08});
  piston(k,[s*.56,-.53,-.38],[s*.69,-2.43,-.05],.143);
  if (k.fine) {
    k.box(.19,.81,.06,'b',{x:s*.48,y:-1.26,z:.84,rx:-.08});
    for (let j=0;j<3;j++) k.box(.92,.105,.43,steel,{x:s*.22,y:-1.55-j*.16,z:-.36});
  }
  k.node('shin'+n,'leg'+n,s*.29,-2.55,.27)
    .cyl(.46,.46,1.13,dark,{rz:H,n:12})
    .strut([0,0,0],[s*.12,-2.44,-.45],.36,iron)
    .box(heavy?1.48:1.19,1.73,1.31,'a',{x:s*.09,y:-1.25,z:-.17,t:[1.15,1.22],rx:.18,k:.22});
  axle(k,s*.58,0,0,.424,s);
  for (const t of [-1,1]) piston(k,[t*.37,-.45,-.91],[t*.34,-2.5,-.68],.148);
  panel(k,[[-.58,.54],[.58,.54],[.49,-.7],[0,-1.09],[-.45,-.71]],.34,'b',{y:-1.1,z:.46,rx:.2});
  panel(k,[[-.45,.55],[.45,.55],[.35,-.63],[0,-.92],[-.38,-.71]],.26,'a',{y:-1.16,z:.63,rx:.2});
  panel(k,[[-.56,.21],[-.32,.53],[.32,.53],[.56,.21],[.44,-.41],[0,-.64],[-.44,-.41]],.49,iron,{y:-.04,z:.58,rx:.21});
  panel(k,[[-.47,.2],[-.26,.44],[.26,.44],[.47,.2],[.37,-.34],[0,-.52],[-.37,-.34]],.23,heavy ? brass : 'a',{y:-.02,z:.86,rx:.21});
  k.box(.54,.1,.12,trim,{y:-.11,z:.96,rx:.21})
    .box(.86,.16,.89,iron,{y:-2.12,z:-.37});
  const side = {x:s*(heavy?.85:.72),y:-1.17,z:-.28,ry:s*H,flip:s<0};
  panel(k,[[-.52,.56],[.04,.88],[.82,.71],[.52,-.53],[.18,-.99],[-.35,-.73]],heavy?.45:.24,heavy?'b':'a',side);
  if (k.fine) {
    k.box(.04,.99,.14,trim,{x:side.x+s*(heavy?.23:.13),y:-1.01,z:-.53,rx:.25});
    for(let i=0;i<4;i++) k.box(.19,.089,.51,iron,{x:s*.73,y:-1.08-.135*i,z:.055-.04*i,rx:.19});
    if(s>0) stencil(k,heavy);
    else stripe(k,.02,-1.11,.79,s,iron);
    for(const t of [-1,1]) k.cyl(.047,.047,.036,steel,{x:t*.33,y:-.888,z:.827,rx:H+.2,n:6});
  }
  k.node('foot'+n,'shin'+n,s*.13,-2.4,-.45).ball(.37,steel)
    .box(1.3,.23,2.13,dark,{y:-.485,z:.22,t:[1,.96],k:.21})
    .box(1.29,.15,2.08,trim,{y:-.35,z:.22,t:[.95,.91],k:.18})
    .box(1.05,.59,.97,'b',{y:-.08,z:-.29,t:[.72,.84]})
    .box(1.18,.4,1.32,'a',{y:-.15,z:.56,sh:-.24,t:[.79,.64],k:.2})
    .box(.69,.21,.79,iron,{y:.06,z:.45,rx:.33,t:[.8,.84]});
  if (k.fine) {
    axle(k,s*.51,0,-.14,.29,s);
    for(let i=0;i<6;i++) k.box(1.32,.11,.15,iron,{z:-.59+.32*i,y:-.542});
    for(let i=0;i<3;i++) k.box(.58,.062,.09,steel,{y:.2-i*.06,z:.25+i*.17,rx:.34});
    k.box(.52,.083,.12,trim,{y:-.234,z:1.14,rx:.65});
  }
}

function waist(k,heavy) {
  k.on('root').box(2.41,1.04,1.45,dark,{y:5.55,t:[.93,1.1],k:.31})
    .cyl(.89,.82,.74,steel,{y:5.99,n:12});
  for(let j=0;j<3;j++) k.cyl(.97,.98,.13,j===1?brass:iron,{y:5.86+j*.19,n:14});
  panel(k,[[-.51,.36],[.51,.36],[.34,-.34],[0,-.62],[-.34,-.34]],.44,iron,{z:.82,y:5.61});
  panel(k,[[0,.24],[.23,0],[0,-.29],[-.23,0]],.12,brass,{z:1.07,y:5.6});
  for(const [s,n] of sides) {
    k.node('skirt'+n,'root',s*.82,5.84,.73);
    const o = {x:s*.07,rx:-.34,rz:s*.21,ry:s*.16,flip:s<0};
    panel(k,[[-.49,0],[.48,0],[.63,-1.41],[-.25,-1.65],[-.52,-1.37]],.32,iron,o);
    panel(k,[[-.41,-.04],[.46,-.04],[.59,-1.33],[-.26,-1.56],[-.46,-1.33]],.26,heavy?'b':'a',{...o,z:.23});
    panel(k,[[-.44,-.15],[.41,-.15],[.42,-.34],[-.42,-.34]],.084,heavy?brass:red,{...o,z:.393});
    if (k.fine) for(let j=0;j<3;j++) k.box(.51,.04,.07,iron,{x:s*(.35+.023*j),y:-.89-j*.111,z:.72+.036*j,rz:s*.21,ry:s*.16,rx:-.34});
    k.on('root');
    panel(k,[[-.7,0],[.57,.06],[.84,-1.28],[.48,-1.82],[-.79,-1.38]],.56,heavy?'b':'a',
      {x:s*1.42,y:5.73,ry:s*H,rz:s*.39,flip:s<0});
    k.box(1.28,1.38,.53,'b',{x:s*.84,y:5.14,z:-1.01,rx:.28,rz:s*.14,t:[.79,1]});
    axle(k,s*1.88,5.37,0,.39,s);
    grille(k,s*.87,4.9,-1.36,.78,.54,4,-1);
  }
}

function chamber(k,heavy) {
  k.node('torso','root',0,6.23,0)
    .box(2.53,2.67,1.72,iron,{y:1.36,z:-.14,t:[1.29,1.1],k:.34})
    .box(4.74,.72,1.44,dark,{y:2.29,z:-.1,k:.23})
    .cyl(1.35,1.0,.41,'b',{y:.23,n:10})
    .cyl(.63,.81,.67,iron,{y:2.84,n:14});
  for(const [s] of sides) {
    const mirror = {flip:s<0};
    panel(k,[[.2,2.47],[1.56,2.87],[2.01,2.52],[1.49,1.34],[.44,.81]],1.53,'a',{...mirror,z:.26},.12);
    panel(k,[[.31,2.51],[1.61,2.8],[1.87,2.51],[1.61,1.92],[.94,1.64],[.46,1.85]],.28,heavy?'b':cream,{...mirror,z:1.13,rx:-.05});
    panel(k,[[1.13,1.78],[1.68,1.99],[1.52,1.51],[1.02,1.24]],.2,heavy?brass:red,{...mirror,z:1.02});
    panel(k,[[.36,.24],[.82,.14],[1.42,.59],[1.52,1.23],[.71,1.13]],.48,'b',{...mirror,z:.74});
    k.box(.28,1.31,.89,steel,{x:s*1.37,y:1.18,z:-.27,rz:-.18*s})
      .box(1.16,.25,1.54,'a',{x:s*1.26,y:2.8,z:-.18,rz:.15*s,t:[1,.8]});
    hose(k,[[s*1.6,2.11,-.31],[s*1.78,1.69,-.42],[s*1.6,.87,-.55],[s*.8,.29,-.71]],.137);
    if (k.fine) {
      grille(k,s*1.33,2.29,1.308,.55,.43,4);
      k.box(.48,.084,.1,brass,{x:s*1.32,y:2.62,z:1.29,rz:s*.18});
      for (let j=0;j<3;j++) k.box(.33,.083,.22,steel,{x:s*1.21,y:.65+j*.16,z:.96,rz:s*.53});
    }
  }
  // 灯室内的分层透镜与防护格栅
  const r = heavy ? 1.0 : .8;
  k.node('lamp','torso',0,1.4,.83)
    .cyl(r*.85,r*.85,1.85,lamp,{glow:.93,n:20})
    .cyl(r*1.26,r*1.13,.26,dark,{y:-.97,n:16})
    .cyl(r*1.3,r*1.21,.21,heavy?brass:'a',{y:.97,n:16});
  for (const s of [-1,1]) {
    k.cyl(r*1.17,r*1.17,.1,brass,{y:.81*s,n:16})
      .cyl(r,r,.11,copper,{y:.71*s,n:16});
    if (k.fine) k.ring(r*1.16,.041,steel,{y:.9*s,n:20,m:4});
  }
  for(let i=-3;i<=3;i++) {
    const a = (i+.5)*.51;
    k.cyl(.053,.053,1.65,dark,{x:Math.sin(a)*r*1.034,z:Math.cos(a)*r*1.034,n:6});
  }
  for(let j=-3;j<=3;j++) {
    const w = r*(.94-.008*j*j);
    k.cyl(w-.031,w,.149,j%2 ? gold : '#ffe4a3',{y:j*.18,glow:.78,n:k.fine?24:12});
  }
  if(heavy) for(const y of [-.37,.37]) k.ring(1.04,.048,brass,{y,n:20});
  k.on('torso').box(1.78,.21,1.71,dark,{y:2.55,z:.81})
    .box(1.41,.24,1.32,'b',{y:2.71,z:.97,t:[.87,.8]});
  k.node('pack','torso',0,1.68,-1.22).box(2.48,2.32,1.03,iron,{t:[1,.93],k:.22})
    .box(1.17,2.56,.78,'a',{z:-.55,t:[.81,.87]});
  for (const [s] of sides) {
    k.cyl(.32,.4,2.35,'b',{x:s*.98,z:-.32,n:10})
      .cyl(.3,.48,.57,dark,{x:s*.98,z:-.32,y:-1.23,n:12})
      .cyl(.32,.34,.08,orange,{x:s*.98,z:-.32,y:-1.54,n:12,glow:.68})
      .box(.31,1.97,.15,red,{x:s*.98,z:-.65});
    piston(k,[s*.65,-.94,-.83],[s*1.15,.61,-.82],.12);
  }
  grille(k,0,.48,-.927,.78,.77,6,-1);
  grille(k,0,-.57,-.961,.78,.77,6,-1);
}
function helmet(k,heavy) {
  // 灯罩下悬挂的横向光学头，两端为耳轴。
  k.node('head','torso',0,3.21,.07)
    .cyl(.68,.59,.72,iron,{n:12})
    .box(1.26,.78,1.27,dark,{z:.17,t:[1.28,1],k:.22})
    .box(1.38,.14,.23,eye,{y:.18,z:.853})
    .box(.31,.24,.21,'#eaffff',{y:.17,z:.92});
  panel(k,[[-.46,.05],[.46,.05],[.3,-.4],[0,-.53],[-.3,-.4]],.36,'b',{z:.772,rx:-.15});
  grille(k,0,-.207,1.008,.38,.28,3);
  for(const [s] of sides) {
    axle(k,s*.75,0,.11,.438,s);
    panel(k,[[.58,.18],[.9,.22],[.89,-.26],[.48,-.53],[.37,-.3]],.53,heavy?'b':'a',{z:.46,flip:s<0});
    k.box(.08,.29,.13,brass,{x:s*.66,y:-.11,z:.76,rz:-s*.2});
    for(let i=0; i<3; i++) k.box(.23,.31,1.01,'b',{x:s*(.94+i*.04),z:-.33,y:.12-i*.25,rz:s*.22,t:[.72,1]});
  }
  const R = heavy?1.66:1.42;
  k.node('crown','head',0,.34,0)
    .lathe([[0,-.11],[R*.79,-.11],[R,.01],[R,.12],[R*.57,.59],[.41,.79],[0,.81]],dark,{n:16})
    .cyl(R*.98,R,.071,heavy?brass:red,{y:.13,n:16});
  // 逐片拼合伞盖，板间留出接缝。
  for (let j=0;j<12;j++) {
    const a = tau*(j-.5)/12;
    k.lathe([[R,.155],[R*.94,.244],[R*.56,.62],[.37,.836]],j%3===1 && heavy?'b':'a',
      {a0:a+.01,a1:a+tau/12-.01,n:k.fine?3:1});
    if (k.fine) k.strut([Math.sin(a)*R,.177,Math.cos(a)*R],[Math.sin(a)*.4,.803,Math.cos(a)*.4],.024,steel,{n:5});
  }
  k.cyl(.38,.58,.15,iron,{y:.791,n:12})
    .cyl(.29,.41,.21,heavy?brass:'a',{y:.93,n:12})
    .cyl(.21,.29,.14,brass,{y:1.09,n:12});
  if (!heavy) k.ring(.291,.063,iron,{rx:H,y:1.4,n:20,m:6}).ring(.293,.032,brass,{rx:H,y:1.4,z:.047,n:20,m:5});
  else k.cyl(.18,.25,.65,iron,{y:1.52,n:12}).cyl(.086,.13,.71,brass,{y:2.03,n:10}).ball(.126,eye,{y:2.4});
}
function shoulder(k,s,n,heavy) {
  const x = heavy?2.49:2.18;
  k.node('arm'+n,'torso',s*x,2.39,0).ball(.66,iron,{n:12,m:7})
    .strut([0,0,0],[s*.44,-2.04,0],.38,dark)
    .box(.92,1.23,.99,'a',{x:s*.25,y:-1.08,t:[1.12,1.14],rz:s*.2,k:.18})
    .cyl(.52,.47,.24,'b',{x:s*.36,y:-1.64,rz:s*.16,n:10});
  piston(k,[s*.48,-.29,-.51],[s*.72,-1.94,-.37],.13);
  axle(k,s*.9,-1.17,0,.31,s);
  k.node('mantle'+n,'arm'+n,s*.35,.22,0);
  const mirror = {flip:s<0};
  panel(k,[[-.78,.24],[-.38,.77],[.81,.7],[1.36,-.07],[1.1,-.57],[-.71,-.41]],1.76,iron,mirror,.14);
  panel(k,[[-.87,.29],[-.4,.89],[.92,.8],[1.47,-.03],[1.21,-.22],[-.82,-.04]],1.97,heavy?'b':'a',mirror,.125);
  panel(k,[[-.71,-.13],[1.36,-.29],[1.14,-.57],[-.6,-.43]],1.88,heavy?brass:red,mirror);
  for (let j=0;j<(heavy?3:2);j++) {
    const opt = {x:s*(1.16-j*.11),y:-.59-j*.4,ry:s*H,rz:s*.3,flip:s<0};
    panel(k,[[-.81,.32],[.81,.32],[.91,-.23],[-.68,-.37]],.32,j===1?'b':'a',opt);
    if(k.fine) k.box(.064,.077,1.25,iron,{x:opt.x+s*.19,y:opt.y-.1,rz:s*.3});
  }
  if (k.fine) {
    grille(k,s*.11,.38,.993,.64,.35,3);
    stripe(k,s*.723,.338,.993,s,heavy?gold:red);
    for(const t of [-.51,.93]) k.cyl(.054,.054,.042,brass,{x:s*t,y:.075,z:.996,n:6,rx:H});
    k.box(.38,.08,1.46,'b',{y:.828,x:s*.34,rz:-s*.064});
    k.box(.19,.12,.64,heavy?gold:red,{y:.831,z:.25,x:s*.34});
  }
  if(heavy) panel(k,[[-.46,.69],[1.23,.84],[1.78,.27],[1.55,.04],[-.66,.34]],1.52,'a',{...mirror,y:.42},.09);
  k.node('fore'+n,'arm'+n,s*.44,-2.04,0)
    .cyl(.49,.49,1.14,dark,{rz:H,n:12})
    .box(.94,.94,1.85,'b',{z:1,k:.14,t:[.88,1]});
  axle(k,s*.56,0,0,.45,s);
  panel(k,[[-1.91,.27],[-.78,.63],[-.32,.41],[-.46,-.34],[-1.63,-.63],[-1.93,-.39]],.315,'a',
    {x:s*.48,ry:s*H,flip:s<0});
  k.box(.91,.18,1.37,'a',{y:.48,z:1.03,rx:.11}).cyl(.41,.46,.36,steel,{rx:H,z:1.935,n:10});
  for(let i=0;i<3;i++) k.box(.47,.05,.085,iron,{y:.6-.017*i,z:.65+.168*i,rx:.11});
}

function tools(k,heavy) {
  k.node('wrist','foreL',0,0,2.16)
    .box(.82,.82,.8,iron,{z:.24,t:[1,.86]})
    .box(.23,.79,.79,'a',{x:.39,z:.19});
  for (let i=0;i<4;i++) {
    const y = (i-1.5)*.21;
    k.box(.57,.174,.34,steel,{x:.04,y,z:.67,ry:.19})
      .box(.24,.178,.44,iron,{x:-.26,y,z:.633,ry:.41});
    if(k.fine) k.cyl(.065,.065,.055,brass,{x:.23,y,z:.832,rx:H,n:6});
  }
  k.box(.29,.3,.53,steel,{x:-.41,y:.31,z:.29,ry:-.22});
  if(heavy) {
    k.node('shield','foreL',1.04,0,1.49);
    const shape = [[-1.09,2.31],[.98,2.31],[1.43,1.79],[1.32,-1.67],[0,-2.8],[-1.29,-1.78],[-1.45,1.85]];
    for(const [x,c,s] of [[0,iron,1],[.28,brass,.97],[.49,'b',.91]]) panel(k,shape,.39,c,{x,ry:H,s});
    // 盾面沿竖轴错层
    k.cyl(.83,.88,.44,dark,{rz:H,x:.67,n:12}).cyl(.67,.73,.24,brass,{rz:H,x:.92,n:12})
      .cyl(.41,.41,.26,lamp,{rz:H,x:1,n:12,glow:.84});
    for(const t of [-1,1]) {
      for(const s of [-1,1]) panel(k,[[0,1.44],[0,1.92],[.95,.93],[.87,.91]],.085,cream,{x:.69,ry:H,rx:t>0?0:Math.PI,flip:s<0},.017);
      if(k.fine) {
        k.box(.082,2.31,.063,brass,{x:.673,z:t*1.02});
        for(let j=-2;j<=2;j++) k.cyl(.066,.067,.06,steel,{x:.697,y:j*.72,z:t*1.116,rz:H,n:6});
      }
    }
    if(k.fine) for(let i=0;i<12;i++) k.box(.062,.123,.057,gold,{x:1.05,y:.562*Math.cos(i*tau/12),z:.562*Math.sin(i*tau/12),rx:i*tau/12});
  }
  k.on('foreR').box(.48,.76,1.09,iron,{z:2.38})
    .box(1.29,1.14,2.5,dark,{z:2.24,k:.22})
    .box(1.18,.32,2.85,heavy?brass:'a',{z:2.36,y:.52,t:[.77,.94]});
  for (const [s] of sides) {
    panel(k,[[-3.71,.19],[-3.22,.55],[-1.44,.52],[-.81,.16],[-1.27,-.49],[-3.5,-.39]],.28,heavy?'b':'a',
      {x:s*.61,ry:s*H,flip:s<0});
    k.box(.04,.67,.22,heavy?brass:red,{x:s*.754,z:3.04});
    if (k.fine) for(let i=0;i<6;i++) k.box(.042,.44,.111,iron,{x:s*.759,z:1.56+i*.19,rx:.39});
  }
  k.box(.32,.32,1.25,iron,{y:.78,z:2.21}).cyl(.23,.19,1.23,iron,{y:.93,z:2.31,rx:H,n:10})
    .cyl(.162,.162,.063,eye,{y:.93,z:2.93,rx:H,n:10});
  hose(k,[[0,-.4,.69],[0,-.83,1.08],[0,-.96,1.75],[0,-.84,2.51],[0,-.41,2.86]],.144);
  k.node('breech','foreR',0,0,3.29);
  const tube = (z,r,l,c) => k.cyl(r,r,l,c,{z,rx:H,n:k.fine?16:10});
  tube(1.23,.31,2.91,steel); tube(.2,.55,.44,iron); tube(.49,.48,.17,brass);
  for(let j=0;j<5;j++) tube(.69+j*.189,.401,.103,dark);
  tube(2.15,.39,1.02,iron); tube(2.41,.439,.27,heavy?brass:red);
  if(k.fine) for(let j=0;j<4;j++) k.box(.13,.19,1.58,steel,{x:.368*Math.sin(j*H),y:.368*Math.cos(j*H),z:1.39,rz:-j*H});
  k.lathe([[.32,2.46],[.47,2.57],[.47,3.09],[.38,3.19],[.275,3.19],[.275,2.61]],dark,{rx:H,n:14})
    .cyl(.242,.242,.024,lamp,{z:2.736,rx:H,n:12,glow:.97});
  k.mz(-2.62,6.59,6.48);
}
function wings(k,s,n,heavy) {
  const opt = {flip:s<0};
  if (heavy) {
    for (const t of [-1,1]) {
      const name = 'sail'+n+(t>0?'A':'B');
      k.node(name,'pack',s*1.45,t*.86,-.81);
      const pts = [[0,.46],[1.3,.64],[3.58,.38],[4.35,-.21],[3.69,-1.41],[.37,-.96]];
      const o = {...opt,rx:t<0?Math.PI:0};
      panel(k,pts,.34,dark,o);
      for(const f of [-1,1]) {
        panel(k,pts,.22,'b',{...o,z:f*.17,s:.96});
        panel(k,[[.36,.29],[3.55,.15],[3.97,-.19],[.32,-.25]],.1,brass,{...o,z:f*.306});
        for(let i=0;i<8;i++) k.box(.183,.49,.054,lamp,{x:s*(.72+i*.39),y:-t*(.58+i*.021),z:f*.3,rz:-t*s*.26,glow:.72});
      }
      k.sail(name,'z',t*s*1.37,t*s*.39);
    }
    return;
  }
  const name = 'sail'+n;
  k.node(name,'pack',s*.97,.34,-.93);
  axle(k,0,0,0,.49,s);
  const spars = [[.49,1.21,5.26,3.73,4.72,1.59],[.31,-.09,4.81,1.47,4.19,-.51],[-.29,-1.44,4.19,-.69,3.08,-3.12]];
  for (const [j,[y,v,x,h,u,w]] of spars.entries()) {
    // 三道相叠的折叶，每道由一根通长桁梁和独立斜肋支撑。
    const a = [0,Math.max(y,v)], b = [x,h], c = [u,w], d = [0,Math.min(y,v)];
    const pos = (f,g) => [0,1].map(i => (a[i]*(1-f)+b[i]*f)*(1-g)+(c[i]*f+d[i]*(1-f))*g);
    const section = (l,r,t,p) => [pos(l,t),pos(r,t),pos(r,p),pos(l,p)];
    panel(k,section(0,1,0,1),.127,copper,opt,.025);
    for (let i=0;i<5;i++) {
      const l=i*.2+.004,r=l+.192;
      for(const z of [-.094,.094]) {
        panel(k,section(l,r,.051,.945),.078,i%2?red:'#e53e19',{...opt,z,glow:.26},.016);
        if (k.fine) k.plate(section(l,r,.104,.133),.019,orange,{...opt,z:z*1.51,glow:.38});
        if (i===4) k.plate(section(.846,.881,.07,.942),.024,cream,{...opt,z:z*1.51});
      }
    }
    k.strut([0,a[1],0],[x*s,h,0],.131,iron,{r2:.055}).strut([0,d[1],0],[u*s,w,0],.121,dark,{r2:.044});
    for(const f of [.18,.6,1]) {
      const [X,Y] = pos(f,0), [U,V] = pos(f,1);
      k.strut([X*s,Y,0],[U*s,V,0],.082,iron,{r2:.057,n:5});
    }
    k.strut([0,a[1],0],[x*s*.41,h*.41+a[1]*.59,0],.17,cream,{r2:.138})
      .cyl(.274,.274,.49,iron,{x:s*.17,y:y,z:0,rx:H,n:10});
    if(k.fine) for(const t of [-1,1]) k.cyl(.139,.139,.05,brass,{x:s*.17,y,z:t*.26,rx:H,n:6});
    if(j!==2) piston(k,[0,-1.14,-.225],[s*1.72,(a[1]+h)*.46,-.25],.097);
  }
  k.strut([0,-1.72,0],[0,1.39,0],.204,dark)
    .sail(name,'y',s*1.32,s*.18);
}
export function lantern(k, heavy=false) {
  waist(k,heavy);
  for (const [s,n] of sides) leg(k,s,n,heavy);
  chamber(k,heavy);
  helmet(k,heavy);
  for (const [s,n] of sides) { shoulder(k,s,n,heavy); wings(k,s,n,heavy); }
  tools(k,heavy);
}
