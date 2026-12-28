import { weaponDesign } from './dream-weapons.mjs';
import { blend, clamp, curve, dye, jade, leather, mix, porcelain, side, sides, smooth, turn } from './dream-loom.mjs';

const broad = new Set(['cloud','lotus','monk','mantle']);
const trunk = y => y<108 ? blend('Hips','Spine',smooth((y-95)/13)) : blend('Spine','Chest',smooth((y-108)/14));
const darken = c => dye(c,0x17202b,.43);

export function tailor(g,r) {
  const {grid,loft,jewel,strand}=g;
  const {width:w,main,trim,gold,sash,skin,detail,cut,fine}=r;
  const wide=broad.has(cut), brocade=darken(main);
  const covered=['armor','fur','mantle','scarf','patch','monk'].includes(cut);
  const waist=15*w+(r.width>1.1?1:0), chest=18.6*w, deep=12.3*w;
  const profile=[
    [88,17.5*w,12.5*w],[95,waist+.7,11*w],[101,waist,10.5*w],
    [104,waist+1.45,11.8*w],[107,waist+.84,11.21*w],[112,waist+1.26,11.65*w],
    [119,chest-.87,deep],[125,chest,deep+(fine?1.4:.55)],[130,chest+.6,deep+.35],
    [135,chest+.84,deep-.83],[138,chest-1.7,deep-2.36],[141,12*w,8*w],[143,6.77*w,6.95*w],
  ];
  function chestZ(x,y) {
    let j=1;
    while (j<profile.length-1 && profile[j][0]<y) j++;
    const [y1,r1,d1]=profile[j-1], [y2,r2,d2]=profile[j],t=clamp((y-y1)/(y2-y1));
    return Math.sqrt(Math.max(.02,1-(x/mix(r1,r2,t))**2))*mix(d1,d2,t);
  }
  loft(profile,main,trunk,36,([x,y,z],a,j,c,b)=>{
    const pleat=Math.sin(a*9+.17*y)*.35+Math.cos(5*a-.26*y)*.46;
    const l=.92+pleat*.19-.28*Math.exp(-(((y-101)/4)**2))-.27*Math.max(0,Math.abs(x)/chest-.52);
    return [[x,y,z+Math.cos(a)*pleat],cut==='rider'&&Math.abs(x)>chest*.74?brocade:c,b,l];
  });
  g.surface('skin');
  loft([[135,7,6.8],[141,5.3*w,5.54],[147,5.11*w,5.24,1],[151,6.4*w,6.22,1]],skin,
    y=>y<143?blend('Chest','Neck',smooth((y-136)/6)):blend('Neck','Head',smooth((y-143)/8)),22,
    (p,a,j,c,b)=>[p,c,b,.48+.23*Math.max(0,Math.cos(a))+.08*j]);
  g.surface('cloth');
  loft([[132,13.42*w,11],[137,11.2*w,10.17],[141,8.72*w,8.77],[143.3,7.64*w,7.86,0,0,.68],
    [143.62,7.48*w,7.64,0,0,1,porcelain],[143.69,5.1*w,5.39,0,0,.4]],trim,'Chest',24,([x,y,z],a,j,c,b,l)=>[[x,y-3.3*Math.cos(a),z],c,b,l]);

  // Sew the underlap first. Each lapel has a folded return, an ivory facing,
  // a narrow gilt cord, the broad silk band and a dark cast edge.
  for (const s of [1,-1]) {
    const over=s<0;
    const points=over?[[7,141.12],[5.6,135],[1.41,127],[-5.75,116],[-12.2*w,105],[-13*w,99]]
      :[[7,141.12],[5.4,135],[1.5,127],[.28,125],[.02,124.46]];
    if (!over && !covered) {
      grid(10,14,(u,v)=>{
        const x=(u-.5)*2*(.64+6.23*v), y=123+17.59*v-.56*Math.cos(u*turn)*v;
        const facing=dye(trim,porcelain,.81*smooth((v-.24)/.71));
        return [[x,y,chestZ(x,y)+1.06],facing,trunk(y),.76+.23*u];
      },false);
    }
    const bands=[[-3.1,.36,brocade],[-2.91,1.08,porcelain],[-1.47,1.2,porcelain],[-1.26,1.16,brocade],
      [-.94,1.54,trim],[1.69,1.53,trim],[1.95,1.87,gold],[2.52,1.78,gold],[2.78,1.48,brocade],[3.52,.21,brocade]];
    grid(bands.length-1,22,(u,t,i)=>{
      const [offset,rise,c]=bands[i], [cx,y]=curve(points,t), x=s*(cx+offset*w*(over?1:1-smooth((t-.59)/.41)));
      const cover=covered?smooth((y-110)/6):0;
      const wrap=smooth((y-134)/7);
      return [[x,y+.27*wrap,chestZ(x,y)+rise+(over?.94:.37)+wrap*(1.92-offset*.44)-cover*8],c,trunk(y),.87+.13*Math.cos(t*14)];
    },false,s>0);
    if (detail==='braid') {
      for (const k of sides) {
        const path=[];
        for (let i=0;i<=40;i++) {
          const t=i/40,[cx,y]=curve(points,t), x=(cx+4.15+.56*k*Math.cos(36*t))*s;
          path.push([x,y,chestZ(x,y)+1.93+.46*k*Math.sin(36*t),.78]);
        }
        strand(path,k===1?sash:dye(sash,porcelain,.26),(t,p)=>trunk(p[1]),5,48);
      }
    }
  }

  // Brocade belt, woven diagonals, gilt clasp, pierced jade ring and tassel.
  const belt=(a,y,pad=0)=>[(waist+2.26+pad)*Math.sin(a),y+.68*Math.sin(a+.36),(12.34*w+pad)*Math.cos(a)];
  const bands=[[93.2,.24,leather],[93.9,.69,gold],[94.63,.73,gold],[95,.57,brocade],
    [96,.87,sash],[98.57,1.1,sash],[100,.84,sash],[100.41,.86,gold],[101.18,.84,gold],[102,.39,leather]];
  grid(36,bands.length-1,(u,t,i,j)=>{
    const [y,z,c]=bands[j];
    return [belt(turn*u,y,z),c,'Hips',.78+.23*Math.cos(5*u)];
  });
  for (let i=-7;i<8;i++) for (const s of sides) {
    const a=i*.222;
    strand([[...belt(a,95.4,.99),.14],[...belt(a+.111*s,97.91,1.21),.22],[...belt(a+.222*s,100,1),.13]],
      dye(gold,sash,.31),'Hips',4,3);
  }
  g.surface('bronze');
  const zB=12.34*w+1.7;
  jewel(0,97.76,zB,4.72,4.02,1.16,gold,'Hips',10);
  jewel(0,97.8,zB+1.03,2.72,2.55,.94,jade,'Hips',10);
  jewel(-.55,98.79,zB+1.85,.74,.63,.26,porcelain,'Hips');
  const knot=t=>blend('Hips','Pendant',smooth(t*1.73));
  for(const s of sides)
    strand([[0,96,zB,.51],[6,94,14*w,.55],[10+s,91,14.9*w,.37],[10,87,16*w,.29]],s===1?gold:sash,knot);
  grid(7,20,(u,t)=>{
    const a=turn*t, d=2.79+.76*Math.cos(u*turn);
    return [[10+d*Math.cos(a),84+d*Math.sin(a),16*w+.9*Math.sin(u*turn)],jade,'Pendant',.93+.3*Math.sin(a)];
  });
  jewel(10,80,16*w,.86,1.34,1,gold,'Pendant');
  g.surface('cloth');
  for(let j=-2;j<=2;j++)
    strand([[10,79.5,16*w,.29],[10+j*.39,75,16.2*w,.59],[11+j*.74,68+Math.abs(j),16.9*w,.22]],
      j===0?gold:sash,'Pendant',5,5);

  for (const s of sides) {
    leg(g,r,s);
    arm(g,r,s,wide);
  }
  g.surface('cloth');
  skirts(g,r,wide);
  if (covered) {
    const scarf=cut==='scarf', monk=cut==='monk', large=cut==='mantle', fur=cut==='fur';
    const col=scarf||fur?trim:monk?sash:brocade;
    const levels=[[0,6,6.85,col],[.087,10,10.4,col],[.16,11.7,11.19,col],[.22,13,12.68,col],
      [.31,14.85,13.35,col],[.43,17.85,14.63,col],[.52,20,15.48,col],[.81,25,16.22,col],
      [.848,25.4,16.3,brocade],[.91,25.76,16.44,gold],[1,26.4,16.58,col]];
    grid(42,levels.length-1,(u,t,i,j)=>{
      const [v,x,z,c]=levels[j],a=u*turn;
      const y=144-v*(scarf?15:large?23:18)-Math.cos(a)**4*v*(scarf?8:10)
        +(monk?9:3)*Math.sin(a+.44)*v+(fur?.72*Math.sin(16*a):0);
      const bind=blend('Chest',side(Math.sin(a))+'Arm',v*.73*Math.abs(Math.sin(a))**4);
      return [[(x+(large?3*v:0))*w*Math.sin(a),y,(z*Math.max(.98,w)+v*.73*Math.sin(12*a)+.45*Math.sin(j*3.6+a*2))*Math.cos(a)],
        c,bind,.8+.13*Math.cos(12*a)+.17*v+.11*Math.sin(j*3.6+a*2)];
    });
    if (scarf || large) {
      const path=[[-9*w,141,7.7,1.64],[-1,137.2,14.88,2.76],[8*w,135,12.7,2.72],
        [12*w,134.4,10,2.19],[15*w,135.4,4,.44]];
      strand(path,col,'Chest',9,14,.63);
      strand(path.map(([x,y,z])=>[x,y-2,z+.84,.29]),gold,'Chest',5,14);
    }
    if (fur) for(let i=0;i<38;i++) {
      const a=i*turn/38,x=Math.sin(a),z=Math.cos(a);
      const y=131-7*z**4+3*Math.sin(a+.44);
      strand([[21*x*w,y+3,13*z*w,1.34],[24*x*w,y-.66,16.7*z*w,3.46],[28*x*w,y-6-2*Math.sin(i*5),19*z*w,.09]],
        dye(trim,leather,.1+.18*Math.sin(i)**2),blend('Chest',side(x)+'Arm',.71*x**4),6,5,.76);
    }
    if (scarf || large) for (const s of sides) {
      const path=[[5*s,140,-7,3.3],[10*s,133,-15,5.24],[16*s,114,-19,6.53],[21*s,84,-26,7.64],[17*s,67+7*s,-33,.09]];
      strand(path,col,t=>blend('Chest','Train',smooth(t*1.6)),9,16,.18);
    }
  }
  g.surface('bronze');
  if (detail==='beads') for(let i=-10;i<=10;i++){
    const a=i*.153;
    jewel(16*w*Math.sin(a),139-23*Math.cos(a),17.5*w*Math.cos(a),2.01,2.24,2.12,
      i%5===0?gold:0x53372b,'Chest',8,5);
  }
  if (detail==='yin' || cut==='armor' || detail==='herb' || detail==='flower') {
    const x=12*w,z=covered?14.49*Math.max(w,.98):chestZ(x,128)+2.07;
    jewel(x,128,z,3.91,3.92,.89,gold,'Chest',14);
    jewel(x,128,z+.64,3.3,3.3,.74,brocade,'Chest',14);
    for(let i=0;i<6;i++) {
      const a=turn*i/6;
      jewel(x+1.81*Math.sin(a),128+1.81*Math.cos(a),z+1.35,.81,.91,.57,
        detail==='yin'&&i<3?porcelain:gold,'Chest',6,4);
    }
    jewel(x,128,z+1.69,1.05,1.28,.54,jade,'Chest');
  }
}

function leg(g,r,s) {
  const {loft,strand}=g, d=side(s), thigh=d+'UpLeg', shin=d+'Leg', foot=d+'Foot';
  const {width:w,gold,sash,trim}=r;
  g.surface('cloth');
  const x=g.anchors[foot][0], trouser=darken(trim);
  const skin=y=>blend(shin,thigh,smooth((y-41)/17));
  loft([[21,5.5,5.72],[28,6.51,7],[33,8.39,7.6],[36,8.66,8.6],[38,7.34,7.64],[41,8.17,8.15],
    [46,7.38,7.8],[49,7.48,8.11],[53,7.97,8.23],[63,9.01,9.36],[77,9.29,10.57],[89,8.53,9.8],[94,7.1,7.34]],
    trouser,skin,14,([px,y,z],a,j,c,b)=>[[x+px*w,y,z*w+.47*Math.cos(6*a+y*.35)],c,b,.72+.14*Math.cos(5*a+.4*y)]);
  g.surface('leather');
  const boot=dye(leather,r.main,.18);
  loft([[0,.57,1,5],[0,5.68,12.04,5],[.73,6.09,12.67,5],[1.87,6.23,12.86,5,0,1,0x171925],
    [2.27,6.19,12.87,5,0,1,0x997955],[2.87,6.09,12.8,5],[4.71,6.12,12.63,5],
    [6.37,5.9,11.9,4.93],[7.96,5.69,9.35,2.85],[10.5,5.4,6.92,.42],
    [12.05,5.84,6.48,0,0,.72],[14.31,5.63,6.29],[17.1,5.96,6.36],[24,6.76,7.46],
    [28.1,7.02,7.74,0,0,1,sash],[30.9,7.57,8.23,0,0,1,sash],[31.77,7.6,8.34,0,0,1,gold],
    [32.46,7.64,8.44,0,0,.93,gold],[32.71,6.2,7]],boot,y=>blend(foot,shin,smooth((y-7)/9)),18,
    ([px,y,z],a,j,c,b,l)=>[[x+px*(1+.1*Math.cos(a)),y+smooth((z-10)/7)*smooth((y-2)/5)*2.26,z],c,b,l]);
  for(const sign of sides)
    strand([[x+sign*6,26,1,.4],[x+sign*4.5,23.2,5.66,.61],[x,20+sign*.48,7.11,.77],
      [x-sign*5,16.6,3.51,.55],[x-sign*5.23,14.2,1,.43]],sash,shin,5,8);
}

function arm(g,r,s,wide) {
  const {loft,strand,jewel}=g, d=side(s), arm=d+'Arm', fore=d+'ForeArm', hand=d+'Hand', fingers=d+'Fingers';
  const {main,trim,gold,sash,skin,width:w,cut}=r;
  g.surface('cloth');
  const x=g.anchors[arm][0];
  const bind=y=>y>131?blend(arm,d+'Shoulder',smooth((y-131)/11)*.82)
    :y>93?blend(fore,arm,smooth((y-99)/18)):blend(hand,fore,smooth((y-78)/10));
  const cuff=wide?84:cut==='rider'||cut==='armor'?101:94;
  const bell=wide?12.1:9.32;
  const col=cut==='rider'||cut==='monk'?trim:main;
  const inner=darken(trim), brocadeBand=darken(main);
  const sleeve=[[139.3,2.31],[138.64,5.46],[135.9,7.6],[131.9,8.41],[129,8.33],
    [125,8.16],[122,8.8],[119,8.12],[115,8.68],[113,9.17],[110,8.13],[108,8.45],[106,9.02],[cuff+3.69,bell*.96],[cuff+2.57,bell,trim],
    [cuff+1.44,bell*1.026,trim],[cuff+1.07,bell*1.032,gold],[cuff+.29,bell*1.033,gold],
    [cuff,bell*.98,inner],[cuff+.27,bell*.83,inner],[cuff+4,5.64,inner]];
  loft(sleeve.map(([y,radius,c])=>[y,radius*w,radius*1.02,0,0,1,c??col]),col,bind,18,
    ([px,y,z],a,j,c,b)=>{
      const flare=wide?smooth((112-y)/27):0, wave=Math.sin(a*5-y*.25)+.69*Math.sin(a*9+y*.58)+.46*Math.cos(a*3+y*.97);
      return [[x+s*(flare*1.9+.47-4.92*smooth((y-127)/12))+px*(1+.047*wave),y-s*px*.26*smooth((y-122)/16)+flare*(z*.31-s*px*.27),
        z*(1+.36*flare+.066*wave)-flare*4.96],j===5?dye(c,brocadeBand,.62):j===6?dye(c,gold,.43):c,b,.85+.14*wave-.23*smooth((j-17)/2)-.16*smooth((y-130)/9)];
    });
  if (cut==='armor' || cut==='rider') g.surface('leather');
  loft([[103,6.5,7.2],[97,6.46,6.63],[94.39,5.98,6.2],[94,5.87,5.97,0,0,1,gold],[93,5.77,5.86,0,0,1,gold],[92.74,5.69,5.78],
    [91,5.77,5.67],[89,5.39,5.38],[88,5.2,5.25],[86,5.63,5.66,0,0,1,trim],
    [83.41,5.22,5.28,0,0,1,trim],[82.85,5.13,5.17,0,0,1,gold],[82.2,5,4.97],[82,3.46,3.61]],sash,bind,14,
    ([px,y,z],a,j,c,b,l)=>[[x+px,y,z],c,b,l]);
  for(let i=0;i<2;i++) strand([[x-s*5.67,92-i*3,0,.33],[x,91-i*3,6.1,.57],
    [x+s*5.53,89-i*3,0,.39]],i?gold:inner,fore,5,7);
  // Metacarpal arch, four tapered digits with flexion across the knuckles,
  // and an opposed thumb. The hand bones double as native equipment sockets.
  g.surface('skin');
  loft([[86,3.14,3.2],[82,2.85,3.45],[79.4,2.64,4.39],[76,2.28,4.76],
    [73.12,1.98,4.5],[72,1.31,4.02]],skin,bind,12,([px,y,z],a,j,c,b)=>[[x+px,y,z],c,b,.83+.13*Math.cos(a)]);
  for(let i=0;i<4;i++){
    const z=3.25-i*2.14, length=[6.98,7.62,7.09,5.73][i]*(r.fine?.94:1);
    const grip=weaponDesign(r) && s===(r.id===58?1:-1);
    const curl=grip?2.51:0;
    strand([[x,74.64,z,1.14],[x,72.3,z,1.07],[x-s*.42,72-length*.52,z+.12,1],
      [x-s*(1.45+.38*curl),72-length*.88+curl,z+.31,.83],[x-s*(2.15+curl),72-length+1.93*curl,z+.45,.27]],skin,
      t=>blend(hand,fingers,smooth(t*2.04)),7,9,.93);
  }
  strand([[x,79.41,2.07,1.86],[x-s*1.31,77.84,4.21,1.73],[x-s*2.62,75.25,5.44,1.34],
    [x-s*3.61,72.94,5.26,.91],[x-s*3.75,72.52,5.14,.31]],skin,hand,8,9);
  g.surface('bronze');
  jewel(x+s*5.27,88.5,.13,.66,1.01,1.34,gold,fore);
  jewel(x,89.33,5.64,.77,.71,.3,gold,fore);
}

function skirts(g,r,wide) {
  const {grid,strand}=g, {main,trim,gold,sash,cut,width:w}=r;
  const short=['rider','patch','armor','apron'].includes(cut);
  const length=short?43:wide?72:61, dark=darken(main);
  // The front is split along a curved diagonal. Drag the panels behind their
  // respective knees, blending into separate fabric bones toward the hem.
  for (const s of sides) {
    const d=side(s), thigh=d+'UpLeg', shin=d+'Leg', tail=d+'Skirt';
    function panel(u,t,pad=0) {
      const opening=(short?.62:.36)*smooth(t),a=s*(u*(Math.PI+.19-opening)+opening-.11);
      const ca=Math.cos(a),sa=Math.sin(a), behind=clamp(-ca*2);
      const drop=length+6-12*ca+(wide?3:1.7)*Math.sin(4*a+.65*s);
      const fold=Math.cos(13*a+t*1.51)+.42*Math.cos(21*a-t*2);
      const swell=smooth(t*4), radius=(.47+1.17*t)*fold+pad;
      const y=98-t*drop;
      const x=(17*w+swell*3.42+(wide?10:6.63)*t+radius)*sa+s*t*t*1.78;
      const z=(12.1*w+swell*2.21+(wide?6:4.54)*t+radius)*ca-6.24*t*t*behind;
      const drag=mix(.12+.24*smooth((54-y)/16),.95,behind)*smooth((97-y)/25);
      const bent=smooth((55-y)/16)*(1-behind)*.96;
      const bind=y>78 ? ['Hips',thigh,smooth((97-y)/19),tail,drag] :
        [thigh,shin,bent,tail,drag];
      return [[x,y,z],bind, .83+.14*fold+.09*ca];
    }
    const rows=[[0,main],[.09,main],[.18,main],[.29,main],[.4,main],[.51,main],[.61,main],
      [.7,main],[.82,main],[.866,main],[.88,gold],[.894,gold],[.906,dark],[.96,dark],[.974,trim],[.99,trim],[1,gold]];
    grid(36,rows.length-1,(u,v,i,j)=>{
      const [t,c]=rows[j],[p,b,l]=panel(u,t);
      return [p,i===0?gold:i===1?dark:c,b,l];
    },false,s>0);
    for(let i=0;i<7;i++){
      const path=[];
      for(let j=0;j<=4;j++) {
        const u=(i+.5+.42*Math.sin(j*Math.PI/2))/7, t=.931+.022*Math.cos(j*Math.PI/2);
        path.push([...panel(u,t,.37)[0],.26]);
      }
      strand(path,i%2?gold:trim,()=>panel((i+.5)/7,.93)[1],4,6);
    }
    // Separate, narrower hanging silk ends beneath the belt.
    const scarf=cut==='apron', end=scarf?51:wide?54:35;
    grid(6,13,(u,t,i,j)=>{
      const x=s*(scarf?6:5+t*3.4)+(u-.5)*(scarf?12:5.64)+1.81*Math.sin(5*t);
      const y=94-t*end+2.54*u*t, z=13.7*w+5.8*t+1.2*Math.sin(5*t)+.61*Math.cos(6*u);
      const bind=['Hips',thigh,smooth(t*3.8),tail,.12+.41*smooth((t-.47)/.53)];
      return [[x,y,z],i===0||i===6||j===12?gold:scarf?porcelain:s<0?sash:trim,bind,.85+.19*Math.cos(6*u)];
    },false,true);
  }
}
