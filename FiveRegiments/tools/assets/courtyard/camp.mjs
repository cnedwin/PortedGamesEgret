import { abs, max, min, sin, cos, PI, tau, mix, point, opposite, shade } from './mesh.mjs';
import { red, dark, wood, stone, slate, gold, cream, roof } from './architecture.mjs';

const ink=0x292531, straw=0xe7b463, bronze=0x95714f, green=0x406964;

// Hanging fabric bulges away from its pole. The emblem follows the same curved surface,
// with narrow tails hanging lower than the hem. The base pivot stays on the post.
export function banner(m) {
  const {tube,patch,lathe,lod}=m;
  lathe(0,0,0,[[0,.296],[.17,.296],[.26,.211],[.51,.172],[.65,.102]],bronze,'metal',8);
  tube([0,.16,0],[0,7.09,0],.086,.057,dark);
  tube([-1.18,6.426,0],[1.18,6.426,0],.056,.055,gold,'metal',8);
  lathe(0,6.41,0,[[0,.114],[.127,.114],[.17,.071],[.294,.179],[.405,.173],[.543,.064],[.727,.032]],gold,'metal',8);
  const cloth=(u,v)=>{
    const t=1-v, warp=t*(.19+.13*sin(5*v)), x=(u-.5)*1.75;
    return [x+warp,2.64+3.76*v+t*(.13*sin(x*4.7+v*2.2)+.19*x+.38*(1-abs(x))),.129+t*.35+.08*sin(7*u+v*4)+.039*sin(21*u+v*3)];
  };
  patch(lod(12,10,7),lod(15,10,6),cloth,0xfce8db,'seal');
  for(const s of opposite) {
    tube([s*.971,6.43,0],[s*1.17,6.43,0],.097,.098,gold,'metal',6);
    patch(2,lod(11,7,5),(u,v)=>[s*(.943+.122*u)+.3*(1-v)+.062*sin(v*9),
      1.93+v*4.5+(1-v)*.29*u,.13+.36*(1-v)+.11*sin(9*v+s)],s>0?red:ink,'linen');
  }
  for(let i=0;i<5;i++) {
    const x=(i-2)*.41;
    tube([x,6.31,.144],[x,6.456,0],.035,.037,bronze,'metal',5,false);
  }
  if(lod(1,1,0)) for(let i=0;i<11;i++) {
    const [x,y,z]=cloth((i+.5)/11,0);
    tube([x,y+.036,z],[x+.076,y-.24+.051*sin(i),z+.05],.033,.012,gold,'linen',4,false);
  }
}

// Tension folds on the canopy, parted front flaps and a dark, recessed interior.
export function tent(m) {
  const {patch,tube,box,face,lod}=m;
  box(0,1.013,-1.89,5.04,2.026,.097,0x783833,'linen');
  box(0,.047,-.08,4.93,.094,3.66,dark);
  for(const s of opposite) {
    box(2.47*s,1.009,0,.09,2.018,3.85,0x9a3727,'linen');
    box(2.49*s,.218,0,.09,.238,3.84,gold,'linen');
    for(const k of opposite) {
      const p=[2.49*s,2.16,1.9*k], foot=[2.936*s,.085,2.28*k];
      tube([p[0],0,p[2]],p,.084,.063,dark);
      tube(p,foot,.024,.024,cream,'linen',4,false);
      tube([foot[0],0,foot[2]],[foot[0]+s*.07,.25,foot[2]+k*.06],.049,.041,dark,'wood',5);
    }
    patch(lod(8,6,4),4,(u,v)=>[s*mix(1.62-.84*v,2.49,u),.056+2.027*v,
      1.921+.104*sin(19*u+.4*v)+.072*sin(PI*v)],(u)=>u<.16?gold:red,'linen');
    face([[s*.83,2.18,1.96],[s*1.6,.18,1.97],[s*1.83,.35,1.978]],cream,'linen');
    tube([s*1.27,1.01,1.87],[s*2.44,1.09,2.03],.047,.037,gold,'linen',6);
    tube([s*1.33,0,1.78],[s*1.33,2.15,1.78],.061,.053,dark);
    tube([s*.986,3.21,0],[s*.986,3.59,0],.059,.068,dark);
  }
  for(let k=0;k<4;k++) {
    const a=PI*k/2, axis=k%2;
    function canopy(u,v) {
      const offset=(u*2-1)*mix(axis?2.08:2.69,axis?.068:1.356,v);
      const reach=mix(axis?2.69:2.08,axis?1.356:.068,v);
      return [offset*cos(a)+reach*sin(a),2.098+v*(1.03+.29*v)+.076*sin(5*PI*u)*sin(PI*v),reach*cos(a)-offset*sin(a)];
    }
    patch(lod(11,8,5),lod(5,4,2),canopy,(u,v)=>v>.95?gold:cream,'linen');
    patch(lod(18,12,6),2,(u,v)=>{
      const [x,y,z]=canopy(u,0);
      return [x,y-(1-v)*(.258+.086*sin(9*PI*u)**2),z];
    },(u,v)=>v===0?gold:red,'linen');
    tube(canopy(0,0),canopy(0,1),.054,.043,red,'linen',5,false);
  }
  box(0,3.422,0,2.86,.113,.174,dark);
}

export function stable(m,enclosed=false) {
  const {box,tube,lod}=m;
  const h=2.86;
  box(0,1.37,-1.81,6.39,2.74,.18,enclosed?cream:dark,enclosed?'rock':'wood');
  for(const s of opposite) {
    if(enclosed) box(3.06*s,1.37,0,.24,2.74,3.65,cream,'rock');
    else {
      box(3*s,.623,0,.14,1.24,3.58,wood);
      box(3*s,1.403,0,.151,.14,3.61,dark);
    }
    for(const x of [-3,-.98,1.02,3]) {
      box(x,1.45,1.786*s,.23,2.9,.23,dark);
      box(x,.214,1.786*s,.334,.428,.33,stone,'rock');
      if(lod(1,1,0)) tube([x,2.19,1.786*s],[x-(x>0?.58:-.58),2.687,1.786*s],.104,.105,wood,'wood',5);
    }
    box(0,h-.16,1.8*s,6.86,.26,.27,dark);
  }
  if(enclosed) {
    box(0,1.367,1.67,6.14,2.733,.204,cream,'rock');
    box(0,1.111,1.843,1.782,2.222,.162,dark);
    for(const s of opposite) {
      box(s*1.99,1.398,1.84,1.33,1.17,.233,cream,'fret');
      box(s*1.99,.826,1.92,1.41,.124,.227,wood);
      box(s*.424,1.129,1.94,.802,2.11,.082,wood);
      box(s*.116,1,2.01,.082,.35,.09,gold,'metal');
    }
  } else {
    box(0,.066,.01,5.81,.132,3.54,straw,'linen');
    for(const i of [-1,0,1]) {
      box(1.99*i,.71,1.742,1.85,.39,.55,wood);
      box(1.99*i,.92,1.764,1.77,.06,.474,straw,'linen');
      for(const s of opposite) box(1.99*i+s*.72,.31,1.74,.134,.62,.145,dark);
    }
  }
  roof(m,0,h+.01,0,7.64,4.92,1.677,enclosed?slate:cream,false);
}
export const hut=m=>stable(m,true);

function wheel(m,x,y,z,r) {
  const {tube,patch,lod}=m;
  const n=lod(16,12,8);
  for(const s of opposite) {
    patch(n,1,(u,v)=>[x+.068*s,y+(r-.12*v)*sin(u*tau),z+(r-.12*v)*cos(u*tau)],wood,'wood',true);
  }
  patch(n,1,(u,v)=>[x+.136*(v-.5),y+r*sin(u*tau),z+r*cos(u*tau)],slate,'metal',true);
  tube([x-.16,y,z],[x+.16,y,z],.12,.12,bronze,'metal',8);
  for(let i=0;i<n/2;i++) {
    const p=s=>[x,y+(r-.068)*s*sin(tau*i/n),z+(r-.068)*s*cos(tau*i/n)];
    tube(p(-1),p(1),.042,.042,wood,'wood',4,false);
  }
}

export function haycart(m) {
  const {box,tube,lod,oval}=m;
  box(0,.773,0,1.66,.208,2.713,dark);
  for(const s of opposite) {
    wheel(m,s*.987,.65,0,.65);
    for(let i=0;i<3;i++) box(.802*s,.948+i*.184,0,.091,.16,2.63,wood);
    for(const k of opposite) box(.823*s,1.087,k*1.196,.124,.908,.123,dark);
    box(0,1.13,1.32*s,1.55,.54,.094,wood);
  }
  for(let i=0;i<3;i++) {
    const y=i===0?1.86:1.294, x=[0,.4,-.4][i];
    tube([x,y,-1.16],[x,y,1.16],.436,.434,shade(straw,.924+i*.036),'wood',lod(14,12,8));
    for(const s of opposite) {
      tube([x,y,.74*s],[x,y,.74*s+.087],.446,.446,bronze,'linen',12,false);
      if(lod(1,1,0)) oval(x+.085,y+.118,s*1.12,.194,.193,.141,cream,'linen',7,4);
    }
  }
  if(lod(1,1,0)) for(const s of opposite) {
    tube([-.8,1.36,s*.43],[0,2.346,s*.43],.042,.042,dark,'linen',5);
    tube([0,2.346,s*.43],[.8,1.36,s*.43],.042,.042,dark,'linen',5);
  }
}

function jar(m,x,y,z,s,color) {
  const profile=[[0,.255],[.088,.34],[.51,.428],[.666,.392],[.736,.224],[.831,.204],[.886,.261],[.915,.191]];
  m.lathe(x,y,z,profile.map(([h,r])=>[h*s,r*s]),color,'rock');
  m.tube([x,y+.866*s,z],[x,y+.929*s,z],.213*s,.225*s,0xbf472d,'linen',9);
}
export function supplies(m) {
  const {box,tube,lod}=m;
  function chest(x,y,z,w,h,d) {
    box(x,y+h*.5,z,w,h,d,wood);
    for(const s of opposite) {
      box(x,y+h*.5+s*(h*.5-.062),z,w+.036,.122,d+.048,dark);
      box(x+s*w*.34,y+h*.5,z,.116,h+.017,d+.055,bronze,'metal');
    }
    if(lod(1,1,0)) for(const s of opposite)
      tube([x-w*.45,y+.09,z+s*(d*.5+.015)],[x+w*.45,y+h-.09,z+s*(d*.5+.015)],.052,.054,dark,'wood',5);
    box(x,y+h*.61,z+d*.515,.123,.205,.04,gold,'metal');
  }
  chest(-.412,0,-.2,1.35,.942,1.22);
  chest(-.464,.948,-.25,1.103,.821,1.02);
  jar(m,.693,0,-.461,1.29,green);
  jar(m,.642,0,.58,1.06,0x9f6a43);
  jar(m,-.322,0,.788,.934,green);
  for(const x of [-.84,-.516]) {
    tube([x,1.914,-.686],[x,1.914,.197],.152,.153,straw,'wood',lod(10,7,5));
    tube([x,1.914,-.447],[x,1.914,-.339],.162,.162,red,'linen',8,false);
  }
}

export function rack(m) {
  const {box,tube,patch,lod}=m;
  for(const s of opposite) {
    box(.68*s,1.037,0,.16,2.074,.164,dark);
    box(.68*s,.078,0,.249,.156,1.018,wood);
    for(const k of opposite) tube([.68*s,.167,.42*k],[.68*s,.78,0],.058,.058,wood,'wood',4);
    box(.68*s,2.05,0,.226,.178,.212,gold,'metal');
  }
  box(0,1.89,0,1.87,.139,.161,wood);
  box(0,.43,0,1.52,.137,.148,wood);
  for(const s of opposite) {
    const shade=s===1?0x484643:0x9e6549;
    patch(5,5,(u,v)=>[s*.286+(u-.5)*.448,.63+1.23*v-.05*cos(6*u),.131+.046*sin(u*12+v)],shade,'linen');
    box(.286*s,.838,.184,.441,.045,.019,cream,'linen');
  }
}

export function dummy(m) {
  const {tube,lathe,oval,lod}=m;
  tube([0,0,0],[0,1.75,0],.117,.087,dark);
  lathe(0,0,0,[[0,.354],[.143,.344],[.244,.143]],stone,'rock',8);
  tube([-.71,1.316,0],[.71,1.316,0],.117,.117,straw,'wood',8);
  lathe(0,0,0,[[.67,.312,.235],[.864,.237,.186],[1.197,.293,.243],[1.375,.382,.249],[1.513,.129]],straw,'wood');
  oval(0,1.701,0,.208,.249,.198,straw,'wood');
  for(const i of [0,1,2,3]) {
    const [y,r]=[[.798,.274],[.933,.259],[1.251,.343],[1.681,.22]][i];
    tube([0,y,0],[0,y+.068,0],r,r,i===3?red:bronze,'linen',lod(12,8,6),false);
  }
  for(const s of opposite)tube([s*.548,1.316,0],[s*.604,1.316,0],.126,.126,red,'linen',8,false);
}

export function drum(m) {
  const {tube,box,patch,lod}=m;
  for(const s of opposite) {
    box(s*.778,.833,0,.13,1.666,.142,dark);
    box(s*.778,.08,0,.221,.16,1.64,wood);
    for(const k of opposite) tube([s*.778,.08,k*.669],[s*.778,.962,0],.083,.079,red,'wood',5);
    const n=lod(16,12,8);
    tube([0,1.55,.482*s],[0,1.55,.55*s],.782,.755,cream,'linen',n);
    tube([0,1.55,.55*s],[0,1.55,.56*s],.143,.147,bronze,'linen',n);
    patch(n,2,(u,v)=>[sin(tau*u)*(.789-.061*v*v),1.55+cos(tau*u)*(.789-.061*v*v),.524*v*s],red,'wood',true);
    for(let j=0;j<n;j++) {
      const r=.701, x=r*sin(j*tau/n), y=1.55+r*cos(j*tau/n);
      tube([x,y,s*.531],[x,y,s*.58],.033,.029,gold,'metal',5);
    }
  }
  box(0,.369,0,1.68,.153,.157,dark);
}

// Decorative perimeter screens. Legacy asset IDs keep existing requests stable.
export function fence(m,rich=false) {
  const {tube,box,lod}=m, width=rich?4.43:5.32;
  for(let i=-2;i<=2;i++) {
    const x=i*width/4;
    const h=1.38+.044*sin(2.6*i);
    tube([x,0,0],[x,h,0],.102,.096,dark,'wood',lod(8,6,5));
    if(rich) tube([x,h-.148,0],[x,h+.042,0],.114,.123,gold,'metal',6);
  }
  for(const h of [.369,1.05]) box(0,h,.12,width+.25,.179,.15,rich?red:wood);
  if(rich) for(let i=-2;i<2;i++) {
    const x=i*width/4;
    box(x+width/8,.701,.043,width/4-.11,.549,.074,cream,'fret');
  }
  m.orient(-PI/2);
}
export const juma=m=>fence(m,true);

export function palisade(m) {
  const {tube,box,lod}=m;
  const count=lod(18,15,13);
  for(let i=0;i<count;i++) {
    const x=7.3*(i/(count-1)-.5), h=3.13+.097*sin(i*18.31);
    const r=3.73/(count-1);
    tube([x,0,0],[x,h,0],r*1.04,r,shade(wood,.765+.193*cos(i*4.26)),'wood',lod(7,6,4));
    if(lod(1,1,0)) tube([x,h-.116,0],[x,h+.032,0],r*1.02,r*.844,bronze,'wood',6);
  }
  for(const h of [.67,2.46]) for(const s of opposite) box(0,h,s*.221,7.73,.246,.17,dark);
  m.orient(-PI/2);
}

export function campfire(m) {
  const {tube,oval,lathe,lod}=m;
  const count=lod(10,8,6);
  for(let i=0;i<count;i++) {
    const x=.58*sin(tau*i/count), z=.58*cos(tau*i/count);
    oval(x,.113,z,.169,.147,.176,shade(stone,.68+.24*sin(i*4.6)),'rock',7,4);
  }
  for(let i=0;i<3;i++) {
    const a=tau*i/3;
    tube([.78*sin(a),0,.78*cos(a)],[0,1.79,0],.047,.04,wood,'wood',6);
    tube([.42*sin(a),.12,.42*cos(a)],[-.44*sin(a),.19,-.44*cos(a)],.119,.128,dark,'wood',7);
  }
  tube([0,.235,0],[0,.343,0],.41,.33,0xfa6123,'linen',9);
  tube([0,.9,0],[0,1.67,0],.022,.023,slate,'metal',5);
  lathe(0,.67,0,[[0,.085],[.062,.231],[.252,.301],[.31,.267],[.373,.317],[.384,.022]],slate);
}

export function brazier(m,ceremonial=false) {
  const {box,tube,lathe,lod}=m;
  for(let j=0;j<3;j++) {
    const a=tau*j/3, p=(y,r)=>[r*sin(a),y,r*cos(a)];
    tube(p(0,.476),p(.42,.292),.117,.079,green,'metal',8);
    tube(p(.408,.292),p(.752,.389),.074,.148,bronze,'metal',8);
    tube(p(.054,.46),p(.129,.421),.123,.115,gold,'metal',7);
  }
  lathe(0,0,0,[[.49,.142],[.656,.411],[.866,.544],[1.072,.595],[1.25,.622],[1.334,.559],[1.28,.042]],green,'metal',lod(18,12,9));
  for(const [h,r] of [[.82,.549],[1.065,.609],[1.249,.631]])
    tube([0,h,0],[0,h+.057,0],r,r,gold,'metal',lod(18,12,9),false);
  if(ceremonial) for(const s of opposite) {
    for(const k of opposite) box(s*.432,1.521,k*.165,.109,.476,.119,bronze,'metal');
    box(s*.432,1.753,0,.128,.104,.42,gold,'metal');
  } else {
    tube([0,1.272,0],[0,1.329,0],.549,.557,0xf27526,'linen',12);
    for(let j=0;j<6;j++) m.oval(.336*sin(j),1.32,.313*cos(j),.148,.097,.127,0xfe9743,'rock',6,4);
  }
}
export const ding=m=>brazier(m,true);

// The ceremonial roadside lantern and elevated signal platforms use no combat models.
export function ballista(m) {
  const {box,tube,lathe}=m;
  box(0,.165,0,3.12,.33,1.421,stone,'ashlar');
  box(0,.45,0,2.734,.245,1.14,dark);
  for(const x of [-1,0,1]) {
    tube([x,.52,0],[x,1.284,0],.091,.079,red);
    lathe(x,1.234,0,[[0,.211],[.129,.331],[.516,.341],[.672,.235]],x?red:cream,'linen');
    for(const y of [1.248,1.886]) tube([x,y,0],[x,y+.083,0],.238,.233,gold,'metal',9);
  }
  roof(m,0,2.03,0,3.66,1.626,.609);
}

export function trebuchet(m) {
  const {box,tube}=m;
  box(0,.451,0,5.23,.902,5.23,stone,'ashlar');
  for(const s of opposite) for(const k of opposite) {
    tube([1.89*s,.764,1.89*k],[1.243*s,6.79,1.243*k],.206,.183,dark);
    tube([1.89*s,.874,1.89*k],[-1.243*s,5.38,1.243*k],.104,.094,wood);
    tube([1.89*s,.874,1.89*k],[1.243*s,5.38,-1.243*k],.104,.094,wood);
  }
  box(0,5.36,0,4.61,.416,4.61,dark);
  m.lathe(0,5.53,0,[[0,.65],[.44,.884],[1.181,1.182]],bronze);
  roof(m,0,6.77,0,4.87,4.87,1.512);
}
