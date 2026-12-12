import {CHAIN,pillars} from '../sim/prison-map.mjs';
import {ICE_SPAN} from '../sim/night-map.mjs';
import {CORRIDOR,iceOpen,coldCycle} from '../sim/level.mjs';
import {TAU} from './batch.mjs';
import {arch,brass,coal,frontier,halo,sheet} from './frontier.mjs';

const bone=0xc9af88,iron=0x43373d,soul=[1.04,.23,1.77],amber=[1.61,.91,.22];
const shut=s=>!s.drained;
const boss=s=>s.enemies?.find(e=>e.kind==='kui');

// Sweep one tube through the bend. Adjacent sections meet on a common
// tilted rim, even at the tips of horns and where roots curl into mud.
function tine(b,base,tip,curve,r,tone,n=7){
  const [x,y,z]=tip.map((v,i)=>v-base[i]),[u,v,w]=curve;
  const axis=[y*w-z*v,z*u-x*w,x*v-y*u];
  const len=Math.hypot(...axis);
  if(len<1e-6){b.bar(tone,base,tip,r);return}
  const [a,c,d]=axis.map(j=>j/len);
  let prev;
  for(let j=0;j<=n;j++){
    const t=j/n,f=t*(1-t)*4,s=4-8*t;
    const p=base.map((x,k)=>x+(tip[k]-x)*t+f*curve[k]);
    const X=x+u*s,Y=y+v*s,Z=z+w*s;
    const k=r*.63*(1.-.94*t*t),m=k/Math.hypot(X,Y,Z);
    const jx=(c*Z-d*Y)*m,jy=(d*X-a*Z)*m,jz=(a*Y-c*X)*m;
    const rim=[[p[0]+k*a,p[1]+k*c,p[2]+k*d],[p[0]+jx,p[1]+jy,p[2]+jz],
      [p[0]-k*a,p[1]-k*c,p[2]-k*d],[p[0]-jx,p[1]-jy,p[2]-jz]];
    if(prev)b.band(tone,prev,rim);
    prev=rim;
  }
}

// Inlaid segments lie below both ground shadows and danger marks. Each
// group is baked into its room's existing opaque mesh at construction.
function inlay(b,tone,[x,z],[u,v],a,c=a,y=.003){
  const d=Math.hypot(u-x,v-z);
  if(d<.001)return;
  const dx=(v-z)/d,dz=(x-u)/d;
  const edge=[[x-dx*a,y,z-dz*a],[u-dx*c,y,v-dz*c],[u+dx*c,y,v+dz*c],[x+dx*a,y,z+dz*a]];
  b.face(tone,c?edge:[edge[0],edge[1],edge[3]],null,[0,1,0]);
}

// The angled shoulders of a broken ledge. A sloping cap and the dark
// exposed face below it keep the banks readable without shadow maps.
function ledge(b,x,z,y,w,d,a,wall,cap,summit=0){
  const at=(u,v,h)=>[x+w*u*Math.cos(a)-d*v*Math.sin(a),h,z+w*u*Math.sin(a)+d*v*Math.cos(a)];
  const rim=[at(-1,.24,y-.16),at(-.53,-.83,y-.07),at(.45,-1,y),at(1,.13,y-.13),at(.32,.96,y-.21)];
  const foot=rim.map(([u,,v])=>[u,-2.1,v]);
  // Kunlun's cloud spires draw from the same ten wall and five cap
  // triangles as the terraces. Keep the gate and pagoda pads level.
  if(summit)for(let j=0;j<5;j++){
    const v=rim[j],lean=.26+((j*3)%5)*.084;
    v[0]+=(x-v[0])*lean;
    v[1]-=summit*(.09+.057*((j*7)%5));
    v[2]+=(z-v[2])*lean;
  }
  b.band(wall,foot,rim);
  const peak=at(-.13,-.12,y+.09+summit);
  for(let j=0;j<5;j++)b.face(cap,[rim[j],peak,rim[(j+1)%5]]);
}

function ribs(ctx,{at,start,end}){
  const {b,open,low}=ctx;
  const n=Math.ceil((end-start)/(low?3.18:2.39));
  for(let j=0;j<n;j++)for(const side of [-1,1]){
    const u=start+(j+.5)*(end-start)/n;
    const [x,,z]=at(u,side*(CORRIDOR+.75),0);
    if(!open(x,z,.48))continue;
    const h=1.03+.48*Math.sin(j+ctx.i*3+side);
    b.column(iron,x,-.38,z,.45,1.74,.36,5);
    tine(b,[x,.32,z],at(u-.39,side*3.26,h+.43),[0,.11,.33],.41,bone,4);
  }
}

function chain(b,a,c,count){
  const point=t=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t-3*t*(1-t),a[2]+(c[2]-a[2])*t];
  for(let j=0;j<count;j++){
    const p=point(j/count),q=point((j+1)/count),middle=point((j+.5)/count);
    for(const side of [-1,1]){
      const m=middle.slice();
      m[j%2?1:2]+=.137*side;
      b.bar(iron,p,m,.079);b.bar(iron,m,q,.079);
    }
  }
}
function boneGate(ctx,span){
  ribs(ctx,span);
  const {pair,at,start,end}=span;
  if(pair!==CHAIN)return;
  const u=(start+end)*.5;
  for(const side of [-1,1]){
    const [x,,z]=at(u,side*3.04,0);
    ctx.b.column(iron,x,1.13,z,.54,5.68,.29,6);
    ctx.b.column(bone,x,4.54,z,.42,1.31,.012,5);
  }
  ctx.conditional(shut,(b,fx)=>{
    for(const j of [-1,1]){
      chain(b,at(u,-3,2.14+j*1.41),at(u,3,2.14-j*1.41),13);
      for(let k=-2;k<=2;k++)b.bar(bone,at(u,k,.01),at(u,k,3.34-.41*Math.abs(k)),.104);
    }
    const [X,Y,Z]=at(u,0,1.39);
    b.column(soul,X,Y,Z,.48,.87,.23,5);
    halo(fx,X,Y,Z,1.98);
  },'Bone chains');
}
function pillar(ctx,{x,z},id){
  const broken=s=>!!((boss(s)?.broken??0)&(1<<id));
  const {b}=ctx;
  b.column(iron,x,.047,z,1.16,.12,1.03,8);
  b.column(brass,x,.14,z,1.01,.086,.96,8);
  for(let j=0;j<8;j++){
    const a=j*TAU/8+.31*id,dx=Math.cos(a),dz=Math.sin(a);
    const u=x+dx*1.57,v=z+dz*1.57;
    inlay(b,coal,[x+dx*.94,z+dz*.94],[u,v],.19,.072);
    inlay(b,0x30212f,[u,v],[u+dx*.86+dz*.37,v+dz*.86-dx*.37],.073,0);
    if(j%2)inlay(b,0x9959a7,[x+dx*1.05,z+dz*1.05],[u,v],.054,.016,.016);
  }
  ctx.conditional(s=>!broken(s),(solid,fx)=>{
    solid.column(iron,x,1.05,z,.72,1.86,.56,6);
    for(let j=0;j<6;j++){
      const dx=Math.cos(TAU*j/6),dz=Math.sin(TAU*j/6);
      tine(solid,[x+.82*dx,.13,z+.82*dz],[x+.49*dx,2.56,z+.49*dz],[.12*dx,.07,.12*dz],.32,bone,5);
    }
    for(const h of [.51,1.79])solid.column(brass,x,h,z,.98,.19,.93,8);
    solid.column(soul,x,2.14,z,.53,.62,.13,6);
    halo(fx,x,2.14,z,1.26);
  },'Intact pillar '+id);
  ctx.conditional(broken,solid=>{
    for(let j=0;j<8;j++){
      const dx=Math.cos(TAU*j/8),dz=Math.sin(TAU*j/8);
      solid.bar(j%3?bone:iron,[x+.32*dx,.17,z+.32*dz],
        [x+(1.05+.49*(j%2))*dx,.16+.27*Math.abs(dx),z+1.27*dz],.239);
    }
  },'Bone rubble '+id);
}
function gaol(ctx){
  const {b,fx,room:{x,z,r},i,open,low,rng}=ctx;
  // Claws have raked chips out of the basalt, in sets of three. The
  // striations point toward the prisoner, rather than forming a trim ring.
  for(let k=0;k<(i===5?7:3);k++){
    const theta=TAU*(k+.23*rng())/(i===5?7:3)+i;
    const dx=Math.cos(theta),dz=Math.sin(theta);
    const at=(u,v)=>[x+dx*u-dz*v,z+dz*u+dx*v];
    for(let j=-1;j<=1;j++){
      const run=r*(.41+.17*rng()),v=j*.31;
      inlay(b,0x2f202d,at(.94*r,v+.64),at(.75*r,v),.023,.114);
      inlay(b,0x2f202d,at(.75*r,v),at(run,v-.16),.113,0);
      inlay(b,0x92716c,at(.75*r,v+.116),at(run,v-.16),.032,0,.014);
    }
  }
  // Short arcs of fossil vertebrae, partly exposed by the collapse.
  const count=i===5?24:14;
  for(let j=0;j<count;j++){
    const a=TAU*(j+.2)/count,dx=Math.cos(a),dz=Math.sin(a);
    const X=x+(r+.82)*dx,Z=z+(r+.82)*dz;
    if(!open(X,Z,.74))continue;
    const peak=Math.max(0,-dz),height=.21+rng()*(.36+peak);
    ledge(b,X,Z,height,1.19,1.66,a,0x281c2a,0x513850);
    if(j%3===1){
      b.column(iron,X,height+.11,Z,.52,.38,.43,6);
      b.column(soul,X,height+.44,Z,.21,.65,.018,4);
      halo(fx,X,height+.49,Z,.91);
      continue;
    }else{
      tine(b,[X,height-.18,Z],[X+dx*.36,height+.48+peak,Z+dz*.36],[dx*.31,.14,dz*.31],.58,bone,4);
    }
    const length=r*(.1+rng()*.23),curl=.19*Math.cos(j*2.4);
    for(let k=0;k<3;k++){
      const u=r-.15-k*length/3,v=r-.15-(k+1)*length/3;
      const p=[x+dx*u-dz*curl*k*k,z+dz*u+dx*curl*k*k];
      const q=[x+dx*v-dz*curl*(k+1)**2,z+dz*v+dx*curl*(k+1)**2];
      inlay(b,0x927a69,p,q,.18-k*.049,.13-k*.049,.021);
    }
  }
  for(const side of [-1,1]){
    const X=x+side*r*.79,Z=z-r*.81,h=i===5?7.91:4.73;
    if(open(X,Z,1.28)){
      b.column(coal,X,h*.5-1,Z,1.37,h+2,.56,7);
      for(let j=0;j<4;j++){
        const y=h*(.27+j*.181);
        b.column(iron,X,y,Z,1.21-j*.106,.34,1.24-j*.106,6);
        tine(b,[X,y,Z],[X+side*(2.33-.34*j),y+2.82,Z-.84],[side*.69,-.19,-.23],.39,bone);
      }
      b.column(soul,X,h,Z,.76,1.19,.12,7);halo(fx,X,h,Z,1.98);
    }
    for(let j=0;j<(low?5:8);j++){
      const a=(j-2)*.18;
      const u=x+side*(r+1.46)*Math.cos(a),v=z-(r+1.46)*Math.sin(a);
      if(!open(u,v,.86))continue;
      const H=1.53+j*.64+.6*rng();
      tine(b,[u,-.73,v],[u-side*.87,H,v-.94],[side*1.68,.38,0],.73,bone,low?5:8);
      b.column(iron,u,.23,v,.61,.64,.52,6);
    }
  }
  if(i===5){
    pillars.forEach((p,k)=>pillar(ctx,p,k));
    const Z=z-r-3.37;
    for(let j=-4;j<=4;j++){
      const X=x+j*4.76,Y=2.67+rng()*5.27,v=Z-5-rng()*4;
      ledge(b,X,v,Y,3.67,2.83,j,0x22182c,0x513851);
      tine(b,[X,Y-.37,v],[X-j*.71,Y+4.33,v-.66],[.97,.27,.37],1.93,0x44304a,5);
    }
    // A vaulted jaw, with the restraining chains suspended from its horns.
    b.column(bone,x,5.74,Z,2.14,4.53,3.36,7);
    b.column(bone,x,3.26,Z+.33,1.42,1.73,2.18,6);
    b.column(iron,x,1.1,Z,2.07,5.54,2.37,8);
    b.block(coal,x,4.04,Z+2.37,.67,.83,.29);
    for(const side of [-1,1]){
      const X=x+1.34*side;
      b.block(coal,X,5.43,Z+2.48,1.66,1.23,.48,side*.27);
      b.column(soul,X,5.42,Z+2.83,.37,.59,.12,4);
      b.bar(0xe0c9a1,[x+side*.33,5.78,Z+2.79],[x+side*2.66,6.73,Z+2.23],.42,.63);
      tine(b,[x+side*1.51,3.83,Z+1.61],[x+side*1.16,.84,Z+2.66],[side*.53,-.12,.26],.69,bone);
      halo(fx,X,5.42,Z+3,1.74);
      tine(b,[x+side*2.49,6.91,Z],[x+side*5.67,12,Z-1.71],[side*1.79,-.64,1.1],1.21,bone,11);
      chain(b,[x+side*4.32,7.71,Z],[x+side*r*.79,7.29,z-r*.81],18);
      for(let j=0;j<3;j++)b.column(bone,x+side*(j*.47+.28),1.97,Z+1.58,.018,2.27-.46*j,.26,5);
    }
  }
}

export const createPrison=frontier({
  chapter:7,name:'Guishan',water:'Soul chasm',fog:[.052,.023,.086],
  sky:0xbbb7df,bounce:0x80547f,key:0xf5d8b6,fill:0xa98aff,
  floor:0x655160,dais:0x63545e,path:0x514051,base:iron,trim:bone,gem:soul,lane:boneGate,scenery:gaol
});

const marble=0xabaea4,jade=0x45746b;
// White jade scallops and gold bosses echo the brass sky dial. Keep
// every petal outside the nine-cell telegraph in the centre of the court.
function skyMosaic({b,room:{x,z,r},i,low}){
  const count=i===5?18:9;
  for(let j=0;j<count;j++){
    const a=TAU*j/count,dx=Math.cos(a),dz=Math.sin(a);
    const at=(u,v=0)=>[x+r*(dx*u-dz*v),z+r*(dz*u+dx*v)];
    const w=i===5?.096:.126,tip=i===5?.645:.57;
    const A=at(.962),B=at(.794,w),C=at(tip),D=at(.794,-w);
    const fill=(tone,Y,...points)=>b.face(tone,points.map(([u,v])=>[u,Y,v]),null,[0,1,0]);
    fill(0x45645e,.002,A,D,C,B);
    fill(0x698a81,.007,at(.938),at(.796,-w*.71),at(tip+.042),at(.796,w*.71));
    inlay(b,brass,B,C,.022,.026,.013);
    inlay(b,brass,C,D,.026,.022,.013);
    fill(0xddc997,.016,at(.839),at(.794,-.025),at(.736),at(.794,.025));
    if(!low||i===5)for(const side of [-1,1]){
      const E=at(.933,w*.34*side),F=at(.807,w*.81*side);
      inlay(b,0xceb987,E,F,.034,.009,.021);
    }
  }
}

function cloudSpan({b,open},{at,start,end}){
  if(end-start<1.7)return;
  for(const sign of [-1,1]){
    const count=Math.ceil((end-start)/4.8);
    for(let k=0;k<count;k++){
      const u=start+(end-start)*(k+.5)/count,v=sign*(CORRIDOR+.69);
      const [x,,z]=at(u,v,0);
      if(!open(x,z,.47))continue;
      b.column(marble,x,-.51,z,.31,2.31,.37,6);
      b.column(jade,x,.72,z,.45,.28,.26,6);
      b.column(brass,x,1,z,.19,.39,.028,6);
      for(const side of [-1,1])b.bar(marble,at(u,v,-1.29),at(u+side*1.46,v,-.17),.22);
    }
  }
}

function palaceGate(ctx,x,z,s){
  const {b,fx}=ctx;
  const at=(u,y,v)=>[x+s*u,s*y,z+s*v];
  for(const side of [-1,1]){
    const u=side*1.46;
    b.column(marble,...at(u,.36,0),.62*s,2.91*s,.42*s,8);
    b.column(jade,...at(u,2.91,0),.36*s,3.51*s,.28*s,8);
    for(const y of [1.23,1.61,3.93,4.24])b.column(brass,...at(u,y,0),.44*s,.114*s,.41*s,8);
    b.column(amber,...at(u,2.53,.36),.096*s,1.11*s,.096*s,6);
    halo(fx,...at(u,2.53,.41),s*.92);
  }
  b.block(marble,...at(0,4.27,0),3.77*s,.46*s,.81*s);
  b.block(jade,...at(0,4.53,0),3.92*s,.38*s,1.25*s);
  b.block(brass,...at(0,4.35,.62),1.41*s,.61*s,.17*s);
  for(const sign of [-1,1]){
    const roof=(j,t)=>{
      const u=j/6;
      return at(2.66*u,4.76+.91*t*t+.66*u**4,sign*1.17*(1.-t));
    };
    for(let j=-6;j<6;j++){
      for(const t of [0,.5])b.face(j%2?0x4b746c:0x416a68,[roof(j,t),roof(j+1,t),roof(j+1,t+.5),roof(j,t+.5)]);
      b.bar(brass,roof(j,0),roof(j+1,0),.073*s);
      b.bar(j%3?jade:brass,roof(j,0),roof(j,1),.063*s);
    }
    const edge=sign*2.54;
    b.bar(brass,at(sign*2.23,5.32,1.08),at(sign*2.96,5.96,1.32),.13*s);
    b.bar(brass,at(edge,5.56,1.21),at(edge,4.83,1.21),.043*s);
    b.column(amber,...at(edge,4.71,1.21),.16*s,.29*s,.08*s,5);
    b.column(0x9c3e2c,...at(edge,4.25,1.21),.096*s,.67*s,.047*s,5);
  }
  b.column(brass,...at(0,6.03,0),.22*s,.86*s,.052*s,6);
}
function stars(ctx){
  const {b,fx,i,room:{x,z,r},open,rng,low}=ctx;
  skyMosaic(ctx);
  // Faceted mountain shoulders emerge through a saddle of clouds. Leave
  // a sharp inward notch in each group for the suspended jade causeways.
  for(let j=0;j<8;j++){
    const a=j*TAU/8+.41,u=x+Math.cos(a)*(r+2.19),v=z+Math.sin(a)*(r+2.19);
    if(!open(u,v,1.62))continue;
    const height=(v<z?1.94:.27)*(.61+rng());
    ledge(b,u,v,height,1.77,1.41,a,0x284d53,0x8ba698,.43);
    ledge(b,u+Math.cos(a),v+Math.sin(a),height+.48,.96,1.26,a+.27,0x4c7771,marble,.74+.16*j);
    b.column(brass,u,height+.68,v,.27,.33,.41,6);
    b.column(amber,u,height+1.03,v,.27,.53,.011,6);
    if(v<z)sheet(fx,6,u,-1.41,v,8.42,3.43,rng());
  }
  if(i===5)for(let j=-4;j<=4;j++){
    const u=x+j*5.1,v=z-r-10-rng()*5,h=2.17+rng()*5.3;
    const spire=Math.abs(j)===2?.14:1.2+.57*Math.abs(j)+.97*Math.cos(j*1.91);
    ledge(b,u,v,h,3.96,3.37,j,0x3e686a,0x9db2a0,spire);
    if(Math.abs(j)===2){
      for(let k=0;k<3;k++){
        const y=h+1.86*k,w=1.52-k*.29;
        b.column(marble,u,y+.79,v,w,1.76,w*.91,6);
        b.column(jade,u,y+1.84,v,w*1.61,.82,w*.67,6);
      }
      b.column(brass,u,h+6.64,v,.27,1.93,.016,5);
    }
    sheet(fx,6,u,h*.17,v+3.72,10.53,5.87);
  }
  for(const side of [-1,1]){
    const X=x+side*.84*r,Z=z-.91*r;
    const mainGate=[0,2,3,5,8,13,18].includes(i);
    if((mainGate||(!low&&side===(i%2?1:-1)))&&open(X,Z,1.76))palaceGate(ctx,X,Z,i===5?1.35:.91);
    for(let j=0;j<4;j+=low&&i!==5?2:1){
      const u=x+side*(r+1.71),v=z+(j-2)*3.11;
      if(!open(u,v,.93))continue;
      const h=(.41+.59*Number(v<=z))*(1.71+rng()*3.46);
      b.column(marble,u,h*.5-1.31,v,.78,h+2.62,.43,8);
      b.column(brass,u,h-.33,v,.52,.12,.52,8);
      b.column(jade,u,h,v,.68,.42,.54,8);
      b.column(amber,u,h+.35,v,.31,.66,.011,6);
      halo(fx,u,h+.41,v,1.13);
      if(j%2===0)sheet(fx,6,u,-.82,v,6.1,2.71);
    }
  }
  if(i===5||i===8){
    const Z=z-r-2.14,s=i===5?1.71:.93;
    if(!open(x,Z,1.16))return;
    for(const side of [-1,1]){
      const u=x+side*s*3.21;
      b.column(marble,u,s*.54,Z,.81*s,3.14*s,.58*s,6);
      b.column(jade,u,s*2.19,Z,.73*s,.56*s,.86*s,6);
      b.column(brass,u,s*2.54,Z,.56*s,.19*s,.59*s,6);
      for(let j=0;j<4;j++)tine(b,[u,s*2.56,Z],[u+side*s*(.42+j*.37),s*(5.74-j*.34),Z],
        [s*side*(.68+j*.17),-.34,0],s*(.29-j*.035),j%2?brass:marble,6);
    }
    for(const r of [1.51,2.16,2.56])arch(b,x,Z,s*2.87,s*r,brass,.11*s);
    // The outer ring of the star pivot locks into its lattice when aligned.
    for(let j=0;j<9;j++){
      const a=TAU*j/9,dx=Math.cos(a)*s,dz=Math.sin(a)*s;
      b.bar(marble,[x+dx*2.14,s*2.87+dz*2.14,Z],[x+dx*2.83,s*2.87+dz*2.83,Z],.116*s);
      halo(fx,x+dx*2.56,s*2.87+dz*2.56,Z+.23,s*.81);
    }
    for(const aligned of [false,true])ctx.conditional(s=>!!s.drained===aligned,solid=>{
      for(let j=0;j<9;j++){
        const a=j%3-1,c=Math.floor(j/3)-1,t=aligned?0:.55;
        const u=a*Math.cos(t)+c*Math.sin(t),v=c*Math.cos(t)-a*Math.sin(t);
        solid.block(j===4?amber:marble,x+s*u*.74,s*(2.87+v*.74),Z,.61*s,.61*s,.21*s);
      }
    },'Star pivot');
  }
}
function markExit(rig,s){
  rig.materials.stone.shader.uniforms[8]=s.hazards?.find(h=>h.source==='kui'&&h.palace)?.exit??-1;
}
export const createPalace=frontier({
  chapter:8,name:'Kunlun',water:'Celestial cloud sea',fog:[.178,.233,.256],
  sky:0xdceaff,bounce:0x907a63,key:0xffe6ae,fill:0x92c7ff,
  floor:0x768583,dais:0x61726f,path:0x727c78,base:jade,trim:brass,gem:amber,lane:cloudSpan,scenery:stars,update:markExit
});

const bark=0x36372e,venom=[.43,1.33,.103];
// Split lily leaves, drying seed stalks and folded blades cluster around
// the high-water line. Even in low mode the banks have distinct silhouettes.
function reeds({b,rng,low},x,z,scale){
  for(let j=0;j<(low?10:17);j++){
    const a=j*2.39,dx=Math.cos(a),dz=Math.sin(a);
    const width=.071*scale,H=scale*(.31+rng()*.76);
    const point=(u,v,h)=>[x+u*dx-v*dz,h,z+u*dz+v*dx];
    const tip=point(.71*H,.06,H),mid=point(.32*H,0,H*.63);
    b.face(j%3?0x586a39:0x99a25d,[point(.16,-width,-.14),mid,tip,point(.16,width,-.14)]);
    if(j===0||j===5){
      const end=point(.72*H,.06,H+.23);
      b.bar(0xb68a44,tip,end,.092);
    }
  }
  for(let k=0;k<(low?2:4);k++){
    const a=k*2.13+1,h=.082+.033*k,u=x+Math.cos(a)*scale*.68,v=z+Math.sin(a)*scale*.68;
    const p=j=>[u+.47*scale*Math.cos(a+.897*j),h+.056*Math.sin(j),v+.41*scale*Math.sin(a+.897*j)];
    for(let j=0;j<6;j++)b.face(j%2?0x4d7d54:0x658850,[p(j),[u,h-.076,v],p(j+1)]);
    if(!k)for(let j=0;j<5;j++){
      const dx=Math.cos(j*1.257)*.16,dz=Math.sin(j*1.257)*.16;
      b.face(j%2?0xe69b9b:0xf8ceaa,[[u-dz*.57,h,v+dx*.57],[u+dx,h+.23,v+dz],[u+dz*.57,h,v-dx*.57]]);
    }
  }
}

function stiltWalk(ctx,{at,start,end}){
  const {b,open}=ctx;
  const n=Math.ceil((end-start)/3.4);
  for(let j=0;j<n;j++)for(const side of [-1,1]){
    const u=start+(j+.5)*(end-start)/n,v=side*(CORRIDOR+.41);
    const [x,,z]=at(u,v,0);
    if(!open(x,z,.31))continue;
    const h=.36+.27*Math.sin(u);
    b.bar(0x524438,at(u,v,-1.74),at(u+.13,v,h),.27);
    b.bar(0x745940,at(u-1.12,v,-.91),at(u+.21,v,.03),.19);
    b.bar(0x8d6747,at(u,v+side*.57,-.136),at(u,v-side*.48,-.136),.23);
    if(j%2===0)reeds(ctx,x,z,.68);
  }
}

function willow(ctx,x,z,h){
  const {b,fx,rng,low}=ctx;
  const fork=[x+.23*h,.64*h,z-.13*h];
  tine(b,[x,-1.56,z],fork,[-.92,0,.33],.91,bark,7);
  for(let j=0;j<(low?5:8);j++){
    const a=j*2.39,w=.69+.61*rng(),dx=w*Math.cos(a),dz=w*Math.sin(a);
    tine(b,[x+.19,.78,z],[x+dx*2.38,-1.3,z+dz*2.38],[.26*dx,.42,.31*dz],.36,bark,4);
    const end=[fork[0]+2.66*dx,h*(.76+.32*rng()),fork[2]+2.66*dz];
    tine(b,fork,end,[-.18*dx,.72,-.13*dz],.32,bark,5);
    for(let k=0;k<5;k++){
      const u=end[0]+rng()-.5,v=end[2]+rng()-.5,drop=.29+h*.56*rng();
      const c=k===0?0x476238:0x344c31;
      b.face(c,[[u-.19,end[1],v],[u+.23,end[1],v],[u-.09,end[1]-drop,v+.47]]);
      if(j%3===1&&k===0){
        b.column(venom,u-.09,end[1]-drop,v+.47,.097,.22,.079,5);
        halo(fx,u-.09,end[1]-drop,v+.47,.72);
      }
    }
  }
}

// Nine serpent shrines face inward. Their heads remain outside the walkable
// rim. The existing combat bit for each crest still owns its single flare.
function serpent(ctx,j){
  const {b,room:{x,z,r},low}=ctx;
  const a=(j-4)*.27,X=x+Math.sin(a)*(r+2.52),Z=z-Math.cos(a)*(r+2.52);
  const at=(u,y,v)=>[X+Math.cos(a)*u-Math.sin(a)*v,y,Z+Math.sin(a)*u+Math.cos(a)*v];
  const h=2.27+1.87*(1+Math.cos((j-1)*TAU/3));
  let prev;
  for(const [y,v,w] of [[-1,-.74,1.02],[h*.48,-1.28,.57],[h-.64,-.55,.83],[h,.43,.57]]){
    const rim=Array.from({length:6},(_,k)=>at(w*Math.cos(k*TAU/6),y,v+w*Math.sin(k*TAU/6)));
    if(prev)b.band(0x315443,prev,rim);
    prev=rim;
  }
  for(const sign of [-1,1]){
    b.face(0x506644,[at(.27*sign,h-.17,.74),at(1.27*sign,h+.42,-.47),at(.56*sign,h-1.74,-.24)]);
    b.bar(0x6a8053,at(.72*sign,h+.21,.39),at(.08*sign,h+.05,1.74),.38,.51);
    b.column(venom,...at(.45*sign,h+.43,.94),.089,.161,.066,4);
    b.column(0xcbbf8d,...at(.25*sign,h-.33,1.43),.008,.53,.096,4);
  }
  b.bar(0x715a44,at(0,h-.38,.37),at(0,h-.69,1.58),.62,.21);
  if(!low)tine(b,at(0,h,.38),at(0,h+.71,-.25),[0,.18,.23],.44,0x8c964d,4);
  const eye=at(0,h+.18,1.31);
  ctx.conditional(s=>s.hazards?.some(a=>a.venom&&a.head===j&&a.t>0),
    (_,air)=>halo(air,...eye,1.76),'Venom crest '+j);
}

function bog(ctx){
  const {b,fx,room:{x,z,r},i,rng,open,low}=ctx;
  const count=i===5?24:14;
  for(let j=0;j<count;j++){
    const a=TAU*(j+rng()*.26)/count,dx=Math.cos(a),dz=Math.sin(a);
    const X=x+(r+.71)*dx,Z=z+(r+.71)*dz;
    if(!open(X,Z,.68))continue;
    ledge(b,X,Z,.11+rng()*.16,1.27,1.83,a,0x473d31,0x4c5834);
    if(j%2===0||i===5)reeds(ctx,X-dx*.74,Z-dz*.74,1.18);
    const at=(u,v)=>[x+dx*u-dz*v,z+dz*u+dx*v];
    const length=r*(.12+rng()*.28);
    // Two forks vanish under the peat, too low to cover warning rings.
    const A=at(r+.1,0),B=at(r-length*.31,.45),C=at(r-length*.67,.33);
    inlay(b,bark,A,B,.21,.127,.018);
    inlay(b,bark,B,C,.127,.096,.018);
    inlay(b,0x7f6a49,B,at(r-length*.69,1.12),.071,0,.031);
    inlay(b,bark,C,at(r-length,-.27),.096,0,.018);
    inlay(b,0x644c3c,C,at(r-length*.94,.61),.071,0,.026);
  }
  for(let j=0;j<12;j++){
    const a=TAU*j/12+.17,X=x+(r+1.79)*Math.cos(a),Z=z+(r+1.79)*Math.sin(a);
    if(!open(X,Z,1.36))continue;
    if(Z<z&&j%2===0&&i!==5)willow(ctx,X,Z,4.22+rng()*2.36);
    else{
      ledge(b,X,Z,.27,1.62,1.36,a,0x2a4139,0x435832);
      if(!low||j%2)reeds(ctx,X,Z,1.56);
      if(j%2===1)sheet(fx,6,X,-.99,Z,7.74,3.26);
    }
  }
  if(i===5){
    for(const side of [-1,1])willow(ctx,x+side*8.8,z-r-6.5,7.56+rng());
    for(let j=0;j<9;j++)serpent(ctx,j);
  }
  if(i===8){
    const X=x-5.7,Z=z-9.94;
    ctx.conditional(shut,(stone,air)=>{
      stone.block(bark,X,1.26,Z,4.43,2.47,.44);
      for(let j=-2;j<=2;j++)stone.block(brass,X+j,1.26,Z+.26,.13,2.64,.12);
      sheet(air,6,X,-.74,Z,7.66,4.31);
    },'Silt gate');
  }
}
export const createMarsh=frontier({
  chapter:9,name:'Gonggong',water:'Venom marsh',fog:[.037,.093,.056],
  sky:0xb6dece,bounce:0x759451,key:0xe4eeab,fill:0xb28ed8,
  floor:0x576052,dais:0x5d6047,path:0x605046,base:bark,trim:0x9a8752,gem:venom,lane:stiltWalk,scenery:bog
});

const dial=[.53,.77,2.71],obsidian=0x29344f;
// Each plate has a dark basal seam, split faces and an off-axis white
// break. The gold-blue edge is linked to the same sun as the gnomon.
function shard(b,x,z,w,h,a,lit){
  const c=Math.cos(a),s=Math.sin(a);
  const point=(u,y,v)=>[x+w*(u*c-v*s),y,z+w*(u*s+v*c)];
  const foot=[point(-.87,-1,-.32),point(.26,-1,-1),point(.81,-1,.21),point(-.22,-1,.87)];
  const knee=[point(-.44,.61*h,-.43),point(.64,.79*h,-.61),point(.96,.66*h,.21),point(.23,.49*h,.67)];
  const peak=point(1.17,h,.08),gash=point(.42,.17*h,.82);
  b.face(0x2e538b,[foot[0],knee[0],knee[1],foot[1]]);
  b.face(0x5788b8,[foot[1],knee[1],knee[2],foot[2]]);
  b.face(0x597fa6,[foot[2],knee[2],gash,foot[3]]);
  b.face(0x90bdd5,[gash,knee[2],knee[3],foot[3]]);
  b.face(0x40699b,[foot[3],knee[3],knee[0],foot[0]]);
  for(let j=0;j<4;j++)b.face([0x719fc8,0xa2d0df,0xd2e8ea,0x6993b7][j],[knee[j],peak,knee[(j+1)%4]]);
  if(lit)b.face(dial,[point(.27,.49*h,.72),point(.93,.67*h,.34),point(.42,.17*h,.87)]);
}

function frozenPass(ctx,{at,start,end}){
  const {b,open,rng}=ctx;
  const n=Math.ceil((end-start)/2.13);
  for(let j=0;j<n;j++)for(const sign of [-1,1]){
    const u=start+(j+.5)*(end-start)/n,v=sign*(CORRIDOR+.54);
    const [x,,z]=at(u,v,0);
    if(!open(x,z,.51))continue;
    ledge(b,x,z,.19,.57,.78,u,0x3a5684,0x96b6d5);
    shard(b,x,z,.46,.62+rng()*.71,u,j%3===1);
  }
}

function glacier(ctx){
  const {b,fx,room:{x,z,r},i,open,rng,low}=ctx;
  const count=i===5?18:11;
  for(let j=0;j<count;j++){
    const a=TAU*(j+rng()*.39)/count,c=Math.cos(a),s=Math.sin(a);
    const X=x+(r+2.33)*c,Z=z+(r+2.33)*s;
    if(!open(X,Z,1.71))continue;
    const H=(.96+Math.max(0,-s)*4.53)*(.69+.76*rng());
    ledge(b,X,Z,.54,1.84,1.76,a,obsidian,0x739cc3);
    ledge(b,X-c*1.34,Z-s*1.34,.33,.86,1.62,a,0x3d547d,0xbaceda);
    for(let k=0;k<(low?4:7);k++){
      const u=X+1.23*Math.cos(k*2.43),v=Z+1.23*Math.sin(k*2.43);
      const h=H*(.45+.73*rng());
      shard(b,u,v,.53+rng()*.56,h,a+.93*Math.sin(k),k===1);
    }
    if(Z<z&&j%3===0)sheet(fx,7,X,1.34,Z,18.54,8.31,rng());
    // Thin flakes extend onto the ice. A fork of exposed blue ice
    // interrupts the white lip and leads the eye toward the central dial.
    const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
    const len=r*(.11+.24*rng());
    const A=at(r,0),B=at(r-.37*len,.41),C=at(r-.49*len,.27),D=at(r-len,.14);
    inlay(b,0x9ebacd,A,B,.58,.14,.008);
    inlay(b,0x9ebacd,B,C,.14,.085,.008);
    inlay(b,0x9ebacd,C,D,.085,0,.008);
    inlay(b,0x34577a,B,D,.079,0,.021);
    inlay(b,0x86c1cf,C,at(r-len*.78,-.65),.056,0,.018);
  }
  if(i===5||i===8||i===3){
    for(let k=0;k<24;k++){
      const a=k*TAU/24,c=Math.cos(a),s=Math.sin(a);
      const at=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
      const n=k%3===0;
      inlay(b,0x314262,at(.64*r,0),at(.84*r,0),n?.23:.116,n?.31:.15,.012);
      inlay(b,n?dial:brass,at((n?.62:.71)*r,0),at(.831*r,0),.018,n?.106:.056,.028);
    }
  }
  if(i===5||i===8){
    const Z=z-r-1.64,s=i===5?1.83:1;
    for(const radius of [1.64,2.27,2.73])arch(b,x,Z,3.14*s,s*radius,brass,.116*s);
    for(let k=0;k<24;k++){
      const a=k*TAU/24,at=r=>[x+s*Math.cos(a)*r,s*(3.14+Math.sin(a)*r),Z];
      b.bar(k%3?brass:dial,at(2.32),at(k%3?2.64:3.16),.119*s);
    }
    for(const aligned of [true,false])ctx.conditional(s=>!!s.drained===aligned,solid=>{
      const d=aligned?0:.79;
      solid.bar(dial,[x-d*s,1.84*s,Z],[x+d*s,4.44*s,Z],s*.26);
      solid.column(dial,x,3.15*s,Z,.49*s,.89*s,.43*s,6);
    },'Gnomon');
    halo(fx,x,3.15*s,Z+.51,2.14*s);
    if(i===5)for(const sign of [-1,1]){
      const X=x+sign*8.7;
      const base=[X,0,Z+2.41];
      for(let k=0;k<5;k++){
        const v=k*.47;
        tine(b,base,[X+sign*(3.86-v),6.21+3.21*v,Z+1.33],[-sign*(1.37+v),0,-1.74],.64,k%2?brass:dial,9);
      }
    }
  }
}
function dayNight(rig,s,dt){
  // Exploration follows the simulation tick. Inside the arena it is the
  // dragon's cast (including the reversed final beat) that commands the sun.
  let day=!coldCycle(s);
  if(s.phase){
    const beat=s.hazards?.find(h=>h.source==='kui'&&h.eclipse&&h.t>0);
    const move=boss(s)?.moveNo??0;
    day=beat?.day??(move===0||move%2===1);
  }
  const goal=day||s.victory?1:0;
  rig.sun=rig.sun===undefined?goal:rig.sun+(goal-rig.sun)*Math.min(1,dt*4.31);
  const a=rig.sun;
  rig.key.color[0]=.32+.84*a;rig.key.color[1]=.51+.19*a;rig.key.color[2]=1.-.61*a;
  rig.color[0]=.029+.13*a;rig.color[1]=.042+.029*a;rig.color[2]=.13-.064*a;
  for(const m of [rig.materials.stone,rig.materials.air,rig.materials.water])m.shader.uniforms[7]=a;
}
export const createNight=frontier({
  chapter:10,name:'Zhongshan',water:'Aurora ice',fog:[.056,.064,.153],
  sky:0xbfc8ff,bounce:0x736da6,key:0xb5d4ff,fill:0xaaacf3,
  floor:0x495b77,dais:0x525674,path:0x587799,base:obsidian,trim:0x95b5dc,gem:dial,
  dynamic:ICE_SPAN,active:iceOpen,lane:frozenPass,scenery:glacier,update:dayNight
});
