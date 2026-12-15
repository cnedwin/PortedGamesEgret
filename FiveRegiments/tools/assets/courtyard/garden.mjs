import { PI, tau, mix, point, opposite, shade, max, min, abs, sin, cos } from './mesh.mjs';
import { stone,slate,dark,gold,wood,cream } from './architecture.mjs';

// Irregular rock strata with a moss line or an overhanging snow cap. The base stays
// centred so the small versions agree with their cylindrical collision proxies.
export function boulder(m,snow=false) {
  const {patch,lod}=m;
  const profile=[[0,.463],[.177,.556],[.444,.57],[.566,.543],[.733,.452],[.935,.316],[1,.153],[1.009,.002]];
  const count=lod(23,16,10);
  const drift=t=>1+.098*sin(4*t+.34)+.06*sin(7*t+2)+.051*cos(9*t+.2);
  patch(count,profile.length-1,(u,v,i,j)=>{
    const [y,r]=profile[j], a=tau*u;
    const radius=r*drift(a+.041*j)*(1+.033*sin(j*3.5+a*3));
    const h=y+min(y,1-y)*(.14*cos(3*a+1.7)+.081*sin(a*6));
    return [radius*sin(a)+.052*v,h,.926*radius*cos(a)+.061*sin(1.2*v)];
  },(u,v,i,j)=>{
    const base=0x848485, k=.77+.22*v+.14*sin(u*13*tau+v);
    if(snow&&j>=4)return shade(0xe0ebf4,.87+.12*v);
    if(!snow&&j>=4&&sin(u*tau*2)>.16)return shade(0x78804c,k);
    return shade(base,k);
  },'rock',true);
  if(snow) patch(count,3,(u,v)=>{
    const a=tau*u,r=(.482-.479*v)*drift(a+.187);
    return [r*sin(a)+.037,.73+.317*(1-(1-v)**2)+.079*(1-v)*sin(4*a),.926*r*cos(a)+.052];
  },(u,v)=>shade(0xe7edf8,.89+.11*v),'rock',true);
}
export const snowrock=m=>boulder(m,true);

function leaves(m,x,y,z,w,h,d,color,seed,n) {
  const profile=[[-.88,.017],[-.55,.704],[-.09,1],[.62,.751],[1,.018]];
  m.patch(n,4,(u,v,i,j)=>{
    const [py,r]=profile[j], a=tau*u+v*.46;
    const angle=seed+3*a, k=r*(1+.168*sin(angle)+.105*cos(5*a+seed));
    return [x+k*w*sin(a),y+h*(py+.21*sin(angle)*r),z+k*d*cos(a)];
  },(u,v)=>shade(color,.703+.332*v+.061*sin(tau*u*2+seed)),'rock',true);
}

export function peach(m,young=false) {
  const {tube,lod,rand,face}=m;
  const bark=0x56372e, flower=young?0xffbdc0:0xf7939e, tint=young?0xfce4d9:0xffc8c2;
  const stem=young?.097:.132, rise=young?1.35:1.08;
  const trunk=[[0,0,0],[-.045,.796,.09],[.137,1.445,-.094],[.015,2.11,.031]];
  for(let i=0;i<3;i++) tube(trunk[i],trunk[i+1],stem*(1.38-.16*i),stem*(1.24-.15*i),bark,'wood',lod(9,7,6));
  for(let i=0;i<5;i++) {
    const a=i*tau/5;
    tube([.329*sin(a),.05,.304*cos(a)],[-.017,.282,.04],.042,stem*.79,dark,'wood',5,false);
  }
  const n=young?6:8, forks=lod(3,2,1);
  for(let i=0;i<n;i++) {
    const a=tau*i/n+.23*cos(i*3.08), height=2.11+rise*(i/n)+.13*sin(7*a);
    const spread=(young?.85:1.07)*(1.38-.65*(i/n)**3);
    const elbow=[.51*spread*sin(a),height-.853,.51*spread*cos(a)];
    const tip=[spread*sin(a),height,spread*cos(a)];
    tube(trunk[i<3?2:3],elbow,.094,.064,bark,'wood',6,false);
    tube(elbow,tip,.068,.024,bark,'wood',5,false);
    leaves(m,...tip,.739,.52,.726,flower,a,lod(11,9,7));
    for(let j=0;j<forks;j++) {
      const p=point(elbow,tip,.31+.14*j);
      const b=a+1.19*(j===0?-1:1), r=j===2?.79:.58;
      const q=[p[0]+r*sin(b),height+.27*cos(a+j*2.07),p[2]+r*cos(b)];
      tube(p,q,.043,.018,bark,'wood',4,false);
      leaves(m,...q,.535,.391,.528,tint,a+j,lod(8,6,5));
      if(lod(1,1,0)) {
        // Petal sprays break the outline without alpha cutouts or sorted foliage.
        for(let k=0;k<lod(12,5,0);k++) {
          const theta=rand()*tau,x=q[0]+sin(theta)*.446,y=q[1]+rand()*.366,z=q[2]+cos(theta)*.446;
          const axis=rand()*tau, size=.065+rand()*.11;
          const ox=sin(axis)*size,oz=cos(axis)*size;
          face([[x-ox,y,z-oz],[x,y-.055,z],[x+ox,y+.043,z+oz],[x,y+size,z]],k%3?0xffddd4:0xdf6676,'linen');
        }
      }
    }
  }
  leaves(m,.02,3.45,0,.786,.542,.765,flower,1.618,lod(10,8,6));
}
export const peach2=m=>peach(m,true);

export function bamboo(m) {
  const {tube,face,rand,lod}=m;
  const count=lod(8,7,6), sprays=lod(6,5,4);
  for(let i=0;i<count;i++) {
    const a=i*2.3999632297, r=i===0?0:.25+.053*(i%4), h=9.13-.442*(i%5);
    const node=t=>[(r+1.075*t*t)*sin(a),h*t,(r+.893*t*t)*cos(a)];
    const tint=shade(0x729048,.84+.11*cos(i*3.044));
    tube(node(0),node(1),.078,.031,tint,'wood',lod(6,5,4),false);
    const knots=lod(9,6,3);
    for(let j=1;j<knots;j++) {
      const p=j/knots, foot=point(node(0),node(1),p);
      tube(foot,[foot[0],foot[1]+.044,foot[2]],.098-.046*p,.094-.041*p,0xadb668,'wood',5,false);
    }
    for(let j=0;j<sprays;j++) {
      const t=.43+.538*j/(sprays-1), start=point(node(0),node(1),t);
      const b=a+j*2.36, len=.92+.61*sin(PI*t);
      const end=[start[0]+len*sin(b),start[1]+.168+.527*rand(),start[2]+len*cos(b)];
      tube(start,end,.026,.011,0x698245,'wood',4,false);
      for(let k=0;k<lod(12,10,8);k++) {
        const frac=.14+rand()*.853;
        const [x,y,z]=point(start,end,frac), c=b+(.27+rand()*1.26)*(k%2?1:-1);
        const width=lod(.126,.171,.211), l=.527+rand()*.706;
        const dx=l*sin(c), dy=.173-.735*rand(), dz=l*cos(c);
        const p=s=>[x+dx*.41+s*width*cos(c),y+.15+dy*.42,z+dz*.41-s*width*sin(c)];
        face([[x,y,z],p(1),[x+dx,y+dy,z+dz],p(-1)],shade(k%3?0x456e37:0x89a34b,.836+.297*rand()),'linen');
      }
    }
  }
}

export function pine(m) {
  const {tube,patch,lod}=m;
  tube([0,0,0],[.172,9.94,0],.31,.053,0x543229,'wood',8);
  const count=lod(11,9,7);
  for(let j=0;j<count;j++) {
    const t=j/count, y=1.75+7.94*t, radius=(1-t*.77)*(1.751+.33*cos(j*3.03));
    const n=lod(23,15,11), seed=j*2.37;
    const crown=(extra,u,v)=>{
      const a=tau*u+seed,k=radius*(1-.992*v)*(1+.142*cos(a*5)+.118*sin(a*8+seed));
      return [k*sin(a)+t*.17,y+.193*sin(a*6+seed)*(1-v)+2.07*v+extra,k*cos(a)];
    };
    patch(n,2,(u,v)=>crown(0,u,v),(u,v)=>shade(0x305047,.76+.31*v+.15*sin(u*tau*8)),'wood',true);
    patch(n,2,(u,v)=>crown(.11,u,.136+.863*v),0xd7e3ef,'rock',true);
  }
}

export function bridge(m) {
  const {box,tube,patch,lod}=m;
  const arch=t=>1.535-1.369*(2*t-1)**2;
  const n=lod(20,14,10), pillars=lod(10,8,6);
  patch(n,1,(u,v)=>[9*(u-.5),arch(u),2.41*(.5-v)],stone,'ashlar');
  patch(n,1,(u,v)=>[9*(u-.5),max(0,arch(u)-.495),2.41*(v-.5)],slate,'rock');
  for(const s of opposite) {
    patch(n,1,(u,v)=>[9*(u-.5),mix(max(0,arch(u)-.495),arch(u),v),1.205*s],stone,'ashlar');
    for(let j=0;j<=pillars;j++) {
      const t=j/pillars, x=9*(t-.5), y=arch(t), z=1.148*s;
      box(x,y+.413,z,.211,1.041,.218,0xb8b2a1,'rock');
      box(x,y+.931,z,.296,.128,.271,stone,'rock');
      if(lod(1,1,0)) tube([x,y+.963,z],[x,y+1.146,z],.143,.087,stone,'rock',7);
      if(j<pillars) {
        const u=(j+1)/pillars;
        for(const h of [.244,.755])tube([x,y+h,z],[9*(u-.5),arch(u)+h,z],.076,.077,stone,'rock',6,false);
      }
    }
  }
}

export function lion(m) {
  const {box,oval,tube,lod}=m;
  const gray=0xbcb6a5, mane=0x888880;
  box(0,.124,0,1.61,.248,1.78,stone,'rock');
  box(0,.363,0,1.452,.252,1.63,shade(stone,.835),'ashlar');
  box(0,.552,0,1.606,.149,1.789,gray,'rock');
  oval(0,1.183,-.123,.522,.632,.623,gray);
  oval(0,1.568,.162,.473,.582,.456,gray);
  oval(0,1.978,.263,.587,.551,.563,gray);
  oval(0,1.783,.709,.362,.168,.187,mane);
  oval(0,1.73,.747,.272,.057,.18,slate);
  for(const s of opposite) {
    oval(s*.364,1.024,-.372,.268,.432,.396,stone);
    tube([s*.304,.684,.399],[s*.351,1.395,.202],.167,.21,gray,'rock',9);
    oval(s*.346,.772,.562,.251,.16,.262,gray);
    oval(s*.212,1.928,.733,.222,.169,.181,gray);
    oval(s*.226,2.138,.711,.147,.132,.111,mane);
    oval(s*.219,2.144,.778,.073,.081,.073,slate);
    oval(s*.403,2.372,.152,.175,.21,.166,mane);
    if(lod(1,1,0)) for(let j=-1;j<=1;j++)oval(s*.346+j*.106,.747,.788,.066,.087,.066,stone,'rock',6,4);
  }
  oval(0,1.99,.874,.159,.093,.098,slate);
  const curls=lod(15,12,9);
  for(let i=0;i<curls;i++) {
    const a=tau*i/curls, x=.55*sin(a), y=2.027+.516*cos(a);
    oval(x,y,.147,.167,.174,.229,mane,'rock',lod(8,6,5),4);
    if(lod(1,1,0)) oval(x,y,.314,.091,.097,.087,gray,'rock',6,4);
  }
  tube([0,1.454,.569],[0,1.454,.664],.179,.153,gold,'metal',9);
}
