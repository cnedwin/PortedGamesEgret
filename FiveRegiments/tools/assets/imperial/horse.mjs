import { horseHead } from './horse-head.mjs';
// A bay gelding in the units used by the riding solver. Existing joint names are
// contractual. The mesh and all tack are drafted from profiles below.
import { PI, tau, sin, cos, abs, mix, smooth, chain, weights, add } from './mesh.mjs';
const flanks=[-1,1];
const bone=n=>'tripo::'+n;
const spine=i=>bone('Spine_'+i),head=i=>bone('Head_'+i);
const lengthwise=chain([[-74,spine(3)],[51,spine(2)],[159,spine(1)],[312,spine(0)],[411,'bone_16']]);
function horseLeg(g,s,fore) {
  const {loft,lod}=g;
  const k=s<0?'Left':'Right';
  const limb=i=>bone((fore?'0_':'1_')+k+'_Limb_'+i);
  const upper=fore?s<0?spine(4):'bone_12':s<0?'bone_17':'bone_20';
  const shin=fore?limb(1):s<0?limb(1):limb(0);
  const toe=fore?limb(2):shin;
  const front=[[40,toe],[90,shin],[171,shin],[215,limb(0)],[325,limb(0)],[408,upper]];
  const rear=[[195,shin],[260,limb(0)],[310,limb(0)],[393,upper]];
  const skin=fore?chain(front):s<0?chain(rear):chain([[310,shin],[393,upper]]);
  const z=fore?-163:363,x=s*(fore?68:76);
  const rows=fore?[
    [28,21,22,-171],[53,19,23,-160],[65,22,21,-157],[80,18,20,-159],[131,15,17,-167],
    [174,19,20,-174],[193,22,23,-176],[209,23,25,-174],[235,23,27,-166],[277,31,39,-163],
    [326,47,50,-156],[362,51,58,-152],[395,54,71,-157],[452,56,83,-163],[512,28,50,-151]
  ]:[
    [27,22,24,355],[54,23,24,369],[73,23,24,375],[103,17,19,380],[163,17,19,389],
    [205,23,25,393],[230,27,32,394],[247,28,33,390],[270,35,41,370],[295,43,59,354],
    [333,57,91,339],[366,67,107,339],[407,72,109,333],[470,65,95,336],[535,39,71,317]
  ];
  const route=rows.map(([y,w,d,z],i)=>[y,w,d,z,x+s*6*sin(i*.37)]);
  loft('portrait',route,p=>skin(p[1]),lod(26,18,10),{warp:(p,a,v)=>add(p,[1.9*sin(a*4+v),0,3*sin(3*a-v)])});
  const foot=fore?-179:345;
  loft('boot',[[0,.2,.3,foot,x],[.5,33,39,foot,x],[6,34,41,foot,x],[26,29,32,foot+4,x],[38,24,25,foot+8,x],[42,15,20,foot+9,x]],toe,lod(21,13,8));
  loft('hide',[[41,24,24,z-4,x],[52,25,26,z,x],[61,24,25,z+2,x]],toe,lod(16,10,7));
  const shank=route.slice(fore?2:3,fore?7:7).map(([y,w,d,a,x])=>[y,w+4,d+5,a,x]);
  loft('hide',shank,p=>skin(p[1]),lod(18,12,7));
  for(const i of [0,shank.length-1]) {
    const [y,w,d,z,x]=shank[i];
    loft('boot',[[y-9,w,d,z,x],[y-4,w+4,d+3,z,x],[y+5,w+3,d+4,z,x]],p=>skin(p[1]),lod(16,10,6));
  }
}
function neck(g) {
  const {low,lod,loft,seam,oval,patch}=g;
  const n=lod(36,22,13),skin=p=>weights(spine(3),head(0),smooth(467,603,p[1]));
  const neckShape=[[453,60,58,-164],[469,96,97,-161],[505,103,133,-165],[557,99,127,-172],[606,90,121,-192],[644,81,106,-221],[684,72,91,-251],[714,63,81,-283],[738,51,63,-314],[751,26,46,-323]];
  loft('portrait',neckShape,skin,n);
  for(let i=1;i<5;i++) {
    const lo=neckShape[i+1],hi=neckShape[i+2];
    const layer=([y,w,d,z],e)=>[y,w+e,d+e,z];
    const pieces=lod(32,18,9);
    const options={warp:(p,a,v)=>add(p,[3*sin(a*8),7*sin(2*a),0])};
    loft('scales',[layer(lo,12),layer(hi,5)],skin,pieces,options);
    if(i===1||i===4||!low) loft(i===4?'gilt':'hide',[layer(lo,15),layer([lo[0]+7,...lo.slice(1)],15)],skin,pieces,options);
  }
  const strands=lod(37,24,11);
  for(let i=0;i<strands;i++){
    const u=i/strands, s=i%2===0?1:-1;
    const y=746-193*u*u,z=-337+308*u,d=sin(i*34.55);
    seam('hair',[[[0,y-11,z-6],14,19],[[4*s,y+7,z],13,18],[[17*s,y+10+9*d,z+9],13,23],[[38*s,y+1,z+21+d*5],13,21],[[s*(51+d*4),y-26,z+27+d*11],11,21],[[s*(76+d*13),y-84+40*d,z+74+d*21],.4,.5]],skin,lod(9,6,4));
  }
  horseHead(g,head,spine);
}
export function saddler(g) {
  const {seam,patch,oval,loft,lod}=g;
  const barrel=[
    [-273,457,24,32],[-252,450,71,80],[-210,455,112,113],[-159,462,130,126],
    [-114,459,137,136],[-65,453,138,131],[0,441,141,127],[73,433,146,133],
    [140,432,150,137],[204,449,146,126],[253,465,134,119],[305,468,136,121],
    [356,465,132,118],[399,462,114,107],[433,466,81,83],[451,461,39,42],[453,460,.5,.7]
  ];
  const body=p=>lengthwise(p[2]);
  function band(mat,rows,range,segments=lod(40,24,14)) {
    patch(mat,segments,rows.length-1,(u,v,i,j)=>{
      const [z,y,a,b]=rows[j],theta=mix(...range,u);
      return {p:[a*sin(theta),y-b*cos(theta),z+sin(2*theta)*3]};
    },body,{closed:range[1]-range[0]>tau-.0001});
  }
  band('portrait',barrel,[-PI,PI]);
  for (const s of flanks) {
    horseLeg(g,s,true); horseLeg(g,s,false);
    const a=s===1?.45:PI+.15, b=s===1?PI-.15:tau-.45;
    for(const section of [[1,2,3,4],[9,10,11,12,13,14]]) {
      for(let k=1;k<section.length;k++) {
        const lo=barrel[section[k-1]],hi=barrel[section[k]];
        band('scales',[[lo[0],lo[1],lo[2]+14,lo[3]+15],[hi[0],hi[1],hi[2]+11,hi[3]+11]],[a,b],lod(24,14,8));
      }
    }
  }
  const blanket=[[326,148,118],[343,155,126],[379,162,143],[430,171,152],[484,167,155],[538,139,164],[571,112,171]];
  for(const s of flanks) {
    const panel=(key,rows,offset)=>patch(key,lod(20,13,8),rows.length-1,(u,v,i,j)=>{
      const [y,w,d]=rows[j],f=u*2-1;
      return {p:[s*(w-24*f*f+offset+2*sin(17*u)),y+23*f*f,58+d*f]};
    },spine(2),{closed:false,reverse:s===1});
    panel('robe',blanket,0);
    panel('braid',blanket.slice(0,2),2);
    panel('hide',blanket.slice(5),2);
  }
  // A saddle shell with a valley under the pelvis, and raised front and rear arches.
  const seat=[[551,77,144,63],[569,108,156,63],[599,94,147,64],[603,74,138,64],[601,.5,.5,64]];
  loft('hide',seat,spine(2),lod(38,21,13),{warp:(p,a,v)=>add(p,[0,29*cos(a)**4*abs(p[2]-63)/150,0])});
  for(const s of flanks) {
    const z=66+s*136;
    seam('boot',[[[-104,530,z],13,14],[[-85,588,z],19,15],[[-54,627,z],18,14],[[0,636,z],16,15],[[54,627,z],18,14],[[85,588,z],19,15],[[104,530,z],13,14]],spine(2),lod(14,8,6));
    for(const t of [-1,1]) oval('gilt',[s*159,459,60+t*94],[11,17,16],spine(2));
  }
  band('boot',[[-32,445,145,140],[-7,442,146,139]],[-PI,PI]);
  const count=lod(22,14,5);
  for(let i=0;i<count;i++){
    const f=(i/(count-1)-.5)*2,j=Math.sin(2*i);
    seam('hair',[[[f*22,515,410],14,15],[[f*39,527,460],14,22],[[f*42,492,493+j*11],16,29],[[f*43,429,517+j*21],16,29],[[f*46,366,535+j*23],14,30],[[f*47,278,540+j*23],13,27],[[f*47,205,546+j*31],8,21],[[f*47,136+j*32,569+j*34],.6,1]],'bone_16',lod(9,6,4));
  }
  neck(g);
}
