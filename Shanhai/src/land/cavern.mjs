import {Object3D} from '@egret/engine/world3d';
import {createGallery} from './gallery.mjs';
import {ROOMS,LINKS} from '../sim/cavern-map.mjs';
import {CORRIDOR,walkable} from '../sim/level.mjs';
import {Batch,random,TAU} from './batch.mjs';
import {shelf} from './shelves.mjs';
import {cavernLight} from './cavern-light.mjs';

const grotto={chapter:2};
const basalt=0x293744,bronze=0x926345,ochre=0xce9560,slate=0x495c60;
const pearl=[.19,1.37,1.81],ember=[2.34,.67,.089];

function halo(fx,x,y,z,r,hot=false){
  fx.face([hot?1:0,0,1],[[x-r,y-r,z+r*.72],[x+r,y-r,z+r*.72],
    [x+r,y+r,z-r*.72],[x-r,y+r,z-r*.72]]);
}

// Irregular fluted columns. The pendant and the rising spike have separate
// roots and lengths, leaving gaps for the backlit veil and mineral drops.
function needle(b,x,y,z,r,h,rng,tone){
  const side=TAU*rng(),lean=(rng()-.5)*r*.73;
  let last;
  for(const f of [0,.21,.7,1]){
    const rim=[];
    for(let j=0;j<7;j++){
      const a=side+TAU*j/7;
      const radius=(.58+.52*rng())*r*(1.-f*.87-.13*Math.sin(f*3.14));
      rim.push([x+lean*f+Math.cos(a)*radius,y+h*(f+.04*rng()),z+Math.sin(a)*radius]);
    }
    if(last)h>0?b.band(tone,last,rim):b.band(tone,rim,last);
    last=rim;
  }
  b.face(tone,h>0?last.reverse():last,null);
}

function outcrop(b,fx,x,z,rng,low){
  const tall=4.3+6.1*rng();
  needle(b,x,-2,z,1.82,tall,rng,basalt);
  for(let j=0;j<(low?5:9);j++){
    const a=TAU*j/9,d=.63+rng();
    const X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;
    needle(b,X,-1.8,Z,.27+rng()*.58,1.46+tall*(.15+.46*rng()),rng,j%2?0x304a4f:0x385562);
    if(j%2===0)needle(b,X,14,Z,.53+.53*rng(),-6-rng()*5,rng,0x2a444a);
  }
  for(let k=0;k<5;k++){
    const X=x+1.35*Math.sin(k*1.34), Z=z+1.35*Math.cos(k*1.34);
    needle(b,X,-1.12,Z,.23,1.64+rng()*1.37,rng,k%3===1?pearl:0x239688);
    if(k%3===1)halo(fx,X,.71,Z,1.26);
  }
}

function lamp(b,fx,x,z,h,hot){
  b.column(basalt,x,h*.38-.9,z,.37,h*.76+1.8,.19,6);
  b.column(bronze,x,h*.76,z,.24,.17,.36,6);
  b.column(hot?ember:pearl,x,h*.9,z,.14,h*.26,.096,6);
  b.column(ochre,x,h*1.08,z,.35,h*.19,.071,6);
  halo(fx,x,h*.9,z,h*.92,hot);
}

// Raised ridges on each feather catch the light separately. A ring of
// suspended droplets hangs from the leading edges of the wings.
function wing(b,fx,x,z,sign,s){
  const at=(u,v,depth=0)=>[x+u*sign*s,v*s,z+depth*s];
  b.column(basalt,x,.42*s-.9,z,1.05*s,.84*s+1.8,.78*s);
  b.column(bronze,x,.96*s,z,.83*s,.24*s,.71*s);
  b.column(slate,x,2.02*s,z,.63*s,2.1*s,.36*s,6);
  b.column(ochre,x,2.88*s,z,.65*s,.27*s,.76*s);
  for(let j=0;j<7;j++){
    const a=.03+.21*j,w=4.23-.041*(j-4)**2;
    const U=Math.cos(a),V=Math.sin(a);
    const point=(f,edge,p)=>at(U*w*f-V*edge,2.31+V*w*f+U*edge+f*f*.77,p-.46*f);
    const base=point(.04,0,.24),tip=point(1,0,.08);
    const rib=point(.56,0,.53),l=point(.58,-.31,.23),r=point(.58,.31,.23);
    b.face(0x59402c,[base,l,rib]);b.face(bronze,[rib,l,tip]);
    b.face(0x936f47,[r,base,rib]);b.face(ochre,[tip,r,rib]);
    b.bar(ochre,base,rib,.065*s);b.bar(0xd3a663,rib,tip,.045*s);
    if(j===0||j===2){
      const [X,Y,Z]=tip, end=[X,Y-(1.97+j*.42)*s,Z];
      b.bar(bronze,tip,end,.054*s);
      b.column(pearl,X,end[1],Z,.107*s,.48*s,.012*s,5);
      halo(fx,...end,.74*s);
    }
  }
  // Nested open bronze aureoles framing a floating, faceted pupil.
  for(let i=0;i<22;i++){
    const mark=(k,r)=>at(Math.cos(k*TAU/22)*r,3+Math.sin(k*TAU/22)*r,.82);
    b.bar(ochre,mark(i,.99),mark(i+1,.99),.105*s);
    if(i%4!==1)b.bar(ember,mark(i,.82),mark(i+1,.82),.034*s);
  }
  b.column(ember,x,3.32*s,z+.91*s,.31*s,.64*s,.01*s,5);
  b.column(ember,x,2.68*s,z+.91*s,.01*s,.64*s,.31*s,5);
  halo(fx,x,3*s,z+.91*s,1.81*s,true);
}

function bridge(b,fx,a,c){
  const len=Math.hypot(c.x-a.x,c.z-a.z), dx=(c.x-a.x)/len,dz=(c.z-a.z)/len,w=CORRIDOR;
  const start=Math.sqrt(a.r*a.r-w*w)-.03,end=len-Math.sqrt(c.r*c.r-w*w)+.03;
  const at=(u,v,y)=>[a.x+dx*u+dz*v,y,a.z+dz*u-dx*v];
  b.face(0x4a595e,[at(start,-w,-.049),at(end,-w,-.049),at(end,w,-.049),at(start,w,-.049)],
    [[9,start],[9,end],[11,end],[11,start]],[0,1,0]);
  for(const side of [-1,1]){
    const v=w*side;
    b.bar(basalt,at(start,v,-.38),at(end,v,-.38),.26,.68);
    b.bar(bronze,at(start,v,.04),at(end,v,.04),.19,.13);
    const count=Math.max(1,Math.round((end-start)/3.4));
    let prev;
    for(let j=0;j<=count;j++){
      const p=at(start+(end-start)*j/count,v,.47);
      if(j===0||j===count)lamp(b,fx,p[0],p[2],.98,true);
      else b.column(slate,p[0],-.44,p[2],.28,2.04,.15,6);
      if(prev)b.bar(0x776047,prev,p,.088);
      prev=p;
    }
  }
}

function chamber(root,materials,i,low){
  const room=ROOMS[i],{x,z,r}=room,rng=random(9731+i*131);
  const node=root.addChild(new Object3D());
  node.name=room.id;
  const b=new Batch(4096),fx=new Batch();
  const at=(a,d,y)=>[x+Math.cos(a)*d,y,z+Math.sin(a)*d];
  const uv=a=>[4+Math.cos(a),Math.sin(a)];
  const sides=r>9?56:40;
  shelf(b,2,i,sides,r,at,(x,z,size)=>!walkable(x,z,-size,grotto));
  for(let j=0;j<sides;j++){
    const a=j*TAU/sides,c=(j+1)*TAU/sides;
    b.face([3,5].includes(i)?0x40766c:0x485e62,[[x,-.018,z],at(c,r,-.018),at(a,r,-.018)],
      [[4,0],uv(c),uv(a)],[0,1,0]);
    const [X,,Z]=at(a,r+.32,0);
    if(walkable(X,Z,-.28,grotto))continue;
    if(j%11===1)lamp(b,fx,X,Z,1.38,true);
    else if(j%3!==0){
      // Faceted green fans meet a few pearl fruit at the waterline.
      const near=Math.sin(a)>.17, height=(near?.69:1.67)*(.39+.88*rng());
      for(let k=0;k<(low?2:4);k++){
        const A=a+.09*(rng()-.5),[u,,v]=at(A,r+.24+rng()*.49,0);
        const h=height*(.63+.73*rng());
        b.column(k===0?0x6dc5a7:0x396f78,u,h*.34-.21,v,.19+h*.11,.69*h+.74,.124,5);
        b.column(k===1?0x8eeae2:0x4db8af,u,.8*h+.16,v,.124,.22*h,.003,5);
      }
      if(j%4!==0)continue;
      for(let k=0;k<(low?2:5);k++){
        const h=rng()*.48+.09;
        const u=X+.54*(rng()-.5),v=Z+.54*(rng()-.5);
        b.column(0x62918c,u,h*.5-.82,v,.037,h+1.64,.025,4);
        b.column(k%2?0x499a94:pearl,u,h,v,.06+h*.15,.092,.03,6);
      }
      halo(fx,X,.4,Z,.74);
    }
  }
  for(const [a,c] of LINKS)if(c===i)bridge(b,fx,ROOMS[a],room);

  // Keep rock and gold outside every walkable lane, including diagonal
  // passages to the adjacent room. Southern edges stay low for the camera.
  for(let j=0;j<7;j++){
    const a=-Math.PI+(j+.5)*Math.PI/7;
    const [X,,Z]=at(a,r+3.42,0);
    if(!walkable(X,Z,-2.54,grotto))outcrop(b,fx,X,Z,rng,low);
  }
  const shrine=i===3||i===5;
  if(shrine||i===0||i===4||i===8||i===13||i===18){
    for(const sign of [-1,1]){
      const scale=i===5?1.98:shrine?1.06:i===4?.68:.93;
      const X=x+sign*(i===5?5.61:r*.69),Z=z-r*(i===5?1.02:.91);
      if(!walkable(X,Z,-.84,grotto))wing(b,fx,X,Z,sign,scale);
    }
  }
  for(let k=0;k<(low?21:45);k++){
    const [X,Y,Z]=at(rng()*TAU,Math.sqrt(rng())*r,.17+rng());
    const h=.019+.041*rng();
    fx.face([rng(),rng(),0],[[X-h,Y-h,Z+h],[X+h,Y-h,Z+h],[X+h,Y+h,Z-h],[X-h,Y+h,Z-h]]);
  }
  for(const sign of [-1,1]){
    const X=x+sign*r*.79,Z=z-r*.41,d=r*(sign<0?.34:.23);
    fx.face([rng(),sign<0?.75:.62,2],[[X-d,0,Z],[X+d,0,Z],[X+d*.62+sign*2.41,13,Z-5.1],[X-d*.62+sign*2.41,13,Z-5.1]]);
  }
  b.mesh(node,materials.stone,'Jade gallery',!low);
  fx.mesh(node,materials.air,'Subterranean light');
  return node;
}


const luwu={
  name:'Luwu',rooms:ROOMS,chamber,light:cavernLight,water:'Pearl Spring',
  fog:[.007,.068,.082],sky:0xbce6f7,bounce:0x638582,key:0xbeffea,fill:0xffb67d
};
export function createCavern(scene,options={}){
  return createGallery(scene,options,luwu);
}
