import {Object3D} from '@egret/engine/world3d';
import {ROOMS,LINKS,PHANTOMS} from '../sim/mirror-map.mjs';
import {CORRIDOR,walkable} from '../sim/level.mjs';
import {Batch,random,TAU} from './batch.mjs';
import {createGallery} from './gallery.mjs';
import {shelf} from './shelves.mjs';
import {mirrorLight} from './mirror-light.mjs';

const garden={chapter:3},gold=0xdca163,vermilion=0x92393f,rose=0x964b65;
const ember=[2.63,.71,.15],light=[1.7,.63,.93],tile=0x473648,ink=0x37243b;

// A false bridge must remain visible even though it is absent from collision.
const mirages=PHANTOMS.map(([a,b])=>{
  const {x,z}=ROOMS[a],dx=ROOMS[b].x-x,dz=ROOMS[b].z-z;
  return {x,z,dx,dz,inv:1/(dx*dx+dz*dz)};
});
function open(x,z,r){
  if(walkable(x,z,-r,garden))return false;
  return !mirages.some(line=>{
    const a=x-line.x,b=z-line.z,u=(a*line.dx+b*line.dz)*line.inv;
    return u>0&&u<1&&(a-u*line.dx)**2+(b-u*line.dz)**2<(CORRIDOR+r)**2;
  });
}

function glow(fx,x,y,z,r,hot=false){
  fx.face([hot?1:0,0,1],[[x-r,y-r,z+r*.76],[x+r,y-r,z+r*.76],
    [x+r,y+r,z-r*.76],[x-r,y+r,z-r*.76]]);
}

function lantern(b,x,z,h){
  b.column(ink,x,h*.32-.9,z,.17,h*.64+1.8,.12,5);
  b.column(gold,x,h*.64,z,.13,.13,.28,6);
  b.column(ember,x,h*.78,z,.21,h*.23,.21,6);
  b.column(vermilion,x,h*.98,z,.37,h*.18,.071,6);
}

function span(b,echo,fx,a,c){
  const length=Math.hypot(c.x-a.x,c.z-a.z),dx=(c.x-a.x)/length,dz=(c.z-a.z)/length,w=CORRIDOR;
  const start=Math.sqrt(a.r*a.r-w*w)-.03,end=length-Math.sqrt(c.r*c.r-w*w)+.03;
  const at=(u,v,y)=>[a.x+dx*u+dz*v,y,a.z+dz*u-dx*v];
  b.face(0x785863,[at(start,-w,-.047),at(end,-w,-.047),at(end,w,-.047),at(start,w,-.047)],
    [[9,start],[9,end],[11,end],[11,start]],[0,1,0]);
  for(const side of [-1,1]){
    const edge=side*w,mid=(start+end)*.5;
    const radius=Math.min(1.39,(end-start)*.31);
    for(const part of echo?[b,echo]:[b]){
      part.bar(vermilion,at(start,edge,-.12),at(end,edge,-.12),.21,.39);
      part.bar(gold,at(start,edge,.38),at(end,edge,.38),.074);
      for(const u of [start,end]){
        const [x,,z]=at(u,edge,0);
        lantern(part,x,z,1.38);
        if(echo&&part===b)glow(fx,x,1.14,z,1.08,true);
      }
      // A small moon gate on each parapet. The reflection of the upper
      // arc completes the circle beneath the bridge. A mirage has a crack.
      const arc=t=>at(mid+radius*Math.cos(t),edge,.12+radius*Math.sin(t));
      for(let j=0;j<12;j++){
        if(!echo&&j===6)continue;
        part.bar(j%3===0?gold:light,arc(j*Math.PI/12),arc((j+1)*Math.PI/12),.117);
      }
    }
  }
}

function blossom(b,echo,x,z,h,rng,low){
  const lean=rng()>.5?1:-1;
  const trunk=[x+lean*.12*h,h*.52,z+.09*h];
  b.bar(ink,[x,-1.7,z],trunk,.097*h);
  echo.bar(ink,[x,0,z],trunk,.097*h);
  for(let k=0;k<6;k++){
    const a=k*2.39,r=h*(.21+.34*rng());
    const l=[trunk[0]+Math.cos(a)*r*.57,trunk[1]+h*(.27*rng()-.03),trunk[2]+Math.sin(a)*r*.5];
    const end=[trunk[0]+Math.cos(a)*r,h*(.76+.36*rng()),trunk[2]+Math.sin(a)*r];
    b.bar(ink,trunk,l,h*.057);b.bar(ink,l,end,h*.038);
    const shade=[0xb94f6d,0xf891a4,0xe6798b,0xf8bec1][k%4];
    echo.column(shade,...end,.27*h,h*.32,.19*h,5);
    for(let j=0;j<(low?7:14);j++){
      const d=(.055+.108*rng())*h,theta=j*2.39;
      const u=end[0]+Math.cos(theta)*h*.23*rng(),v=end[2]+Math.sin(theta)*h*.23*rng();
      const y=end[1]+(.34*rng()-.16)*h;
      const tone=j%4?shade:0xffc5c1;
      // Little folded whorls keep a pink silhouette at steep camera angles.
      const m=[u,y+d*.53,v];
      b.face(tone,[[u-d,y,v],[u,y+.06,v+d],m]);
      b.face(tone,[m,[u,y+.06,v+d],[u+d,y,v]]);
      b.face(tone,[[u-d,y,v],m,[u,y-.13,v-d]]);
      b.face(tone,[m,[u+d,y,v],[u,y-.13,v-d]]);
    }
  }
}

function pavilion(b,fx,x,z,s,tiers){
  const at=(u,v,y)=>[x+s*u,s*y,z+s*v];
  b.column(tile,x,-.61,z,2.1*s,2.35,1.7*s,8);
  for(let k=0;k<tiers;k++){
    const y=.57+k*1.95,r=1.81-.21*k;
    b.block(vermilion,...at(0,0,y+.92),r*1.21*s,1.94*s,r*1.21*s);
    for(const sign of [-1,1]){
      b.bar(gold,at(sign*r*.62,.63*r,y),at(sign*r*.62,.63*r,y+1.91),.121*s);
      b.block(ember,...at(sign*r*.31,.614*r,y+.96),.58*s,1.012*s,.032*s);
      for(const u of [-.17,0,.17])
        b.block(ink,...at(sign*r*.31+u,.638*r,y+.96),.034*s,1.015*s,.026*s);
      if(!k)glow(fx,...at(sign*r*.31,.72*r,y+.96),1.39*s,true);
    }
    // Sweeping corners on four roof slopes with separate gilded ridge tiles.
    const edge=(i,j,t)=>{
      const a=TAU*i/4,u=(j/4-1)*r,v=r*(1.-t*.75);
      return at((Math.cos(a)*u+Math.sin(a)*r)*v/r,(Math.cos(a)*r-Math.sin(a)*u)*v/r,
        y+1.81+1.02*t*t+.34*(u/r)**4);
    };
    for(let i=0;i<4;i++)for(let j=0;j<8;j++){
      for(const t of [0,.5])b.face(tile,[edge(i,j,t),edge(i,j+1,t),edge(i,j+1,t+.5),edge(i,j,t+.5)]);
      b.bar(gold,edge(i,j,0),edge(i,j+1,0),s*.063);
      if(j%2===0)b.bar(0x735464,edge(i,j,0),edge(i,j,1),s*.058);
    }
  }
  b.column(gold,x,(2.11+tiers*1.95)*s,z,.42*s,1.76*s,.012*s,6);
}

function moonGate(b,fx,x,z,r){
  const at=(i,s,d)=>[x+Math.cos(TAU*i/48)*r*s,r*(.76+Math.sin(TAU*i/48)*s),z+d];
  for(let i=0;i<48;i++){
    const p=(j,s)=>at(j,s,.18);
    b.face(i%3===0?rose:vermilion,[p(i,.87),p(i+1,.87),p(i+1,1.03),p(i,1.03)]);
    b.bar(gold,p(i,1.04),p(i+1,1.04),.101);
    b.bar(light,p(i,.877),p(i+1,.877),.087);
    if(i%4===0)b.bar(gold,p(i,.86),p(i,1.09),.085);
  }
  for(const sign of [-1,1]){
    const X=x+sign*r*.94;
    b.column(tile,X,r*.21-.9,z,.72,r*.42+1.8,.45,6);
    b.column(gold,X,r*.44,z,.65,.19,.47,6);
    glow(fx,X,r*.8,z+.22,1.57);
  }
}

function court(root,m,i,low){
  const node=root.addChild(new Object3D()),room=ROOMS[i],{x,z,r}=room;
  node.name=room.id;
  const b=new Batch(4096),fx=new Batch(),echo=new Batch(),ghost=new Batch(),rng=random(i*9769+8191);
  const point=(a,d,y)=>[x+Math.cos(a)*d,y,z+Math.sin(a)*d],uv=a=>[4+Math.cos(a),Math.sin(a)];
  const n=r>9?56:40;
  shelf(b,3,i,n,r,point,open);
  for(let j=0;j<n;j++){
    const a=j*TAU/n,c=(j+1)*TAU/n;
    b.face(i===3||i===5?0x745763:0x655868,[[x,-.018,z],point(c,r,-.018),point(a,r,-.018)],
      [[4,0],uv(c),uv(a)],[0,1,0]);
    const [X,,Z]=point(a,r+.43,0);
    if(!open(X,Z,.34))continue;
    // An uneven garland, with lanterns at just the outer tips. The
    // drifts float below both the casting marks and the actor shadows.
    const w=.52+.41*Math.cos(a*9.);
    for(let k=0;k<(low?4:9);k++){
      const t=a+(c-a)*rng(),d=.057+.112*rng();
      const [u,,v]=point(t,r*(.99-.13*rng()*w),0);
      const y=.001+rng()*.012, shade=[0xffc6c0,0xe596a2,0xd45c81,0x973763][k%4];
      b.face(shade,[[u-d,y,v],[u,y+.02,v+d*.53],[u+d,y,v+d*.32],[u,y+.026,v-d*.51]]);
    }
    if(w>.68&&j%2===1){
      lantern(b,X,Z,1.21);lantern(echo,X,Z,1.21);
      glow(fx,X,1,Z,.89,true);
    }
  }
  for(const [a,c] of LINKS)if(c===i)span(b,echo,fx,ROOMS[a],room);
  for(const [a,c] of PHANTOMS)if(c===i)span(ghost,null,fx,ROOMS[a],room);
  const palace=[3,5,8,13,18].includes(i);
  for(const sign of [-1,1]){
    const X=x+sign*(r+(i===4?3:1.16)),Z=z-.38*r;
    if(open(X,Z,1.46))blossom(b,echo,X,Z,4.3+1.3*rng(),rng,low);
    const u=x+sign*.71*r,v=z-.93*r;
    if(open(u,v,1.61)){
      if(palace||i===0)pavilion(b,fx,u,v,i===5?1.76:1.09,i===5?3:2);
      else blossom(b,echo,u,v,5.6,rng,low);
    }
    const [A,,B]=point(sign>0?.28:Math.PI-.28,r+1.33,0);
    if(open(A,B,.96))blossom(b,echo,A,B,2.76,rng,low);
  }
  if(i===5||i===3||i===0){
    // Drape flowering branches behind the sanctuary. The pavilion
    // remains visible between the boughs from the combat camera.
    for(const side of [-1,1]){
      const u=x+side*r*.43,v=z-r-1.47;
      if(open(u,v,1.35))blossom(b,echo,u,v,i===5?4.86:3.1,rng,low);
    }
  }
  if(i===5){
    // Nine luminous tails curve around the moon behind the sanctuary.
    const Z=z-r-1.3;
    for(let k=-4;k<=4;k++){
      const tip=(t,w)=>[x+2.31*k*Math.sin(t*1.52)+Math.cos(t*6.28+k)*1.27*t+w,
        t*(12.-.36*k*k),Z-2.2-.38*Math.abs(k)+t*.71];
      for(let j=0;j<14;j++){
        const a=j/14,c=(j+1)/14,u=.71*Math.sin(a*Math.PI),v=.71*Math.sin(c*Math.PI);
        b.face(j<11?0xbe5876:light,[tip(a,-u),tip(a,u),tip(c,v),tip(c,-v)]);
        b.bar(gold,tip(a,-u),tip(c,-v),.078);
      }
    }
    moonGate(b,fx,x,Z,5.38);
  }else if(i===3||i===0||i===4)moonGate(b,fx,x,z-r-.56,3.97);
  for(let j=0;j<(low?25:57);j++){
    const [X,Y,Z]=point(TAU*rng(),r*Math.sqrt(rng()),.09+rng());
    const h=.051+.062*rng();
    fx.face([rng(),rng(),0],[[X-h,Y-h,Z+h],[X+h,Y-h,Z+h],[X+h,Y+h,Z-h],[X-h,Y+h,Z-h]]);
  }
  // Mirror only lanterns, arches and simplified trees. Shadows and collision
  // use the real deck exclusively. Vertical drift follows the drained lake.
  for(let j=1;j<echo.vertices*3;j+=3)echo.pos[j]=-1.72-Math.max(-.85,echo.pos[j]);
  b.mesh(node,m.stone,'Moon garden',!low);
  echo.mesh(node,m.echo,'Reflected court');
  ghost.mesh(node,m.phantom,'Mirage');
  fx.mesh(node,m.air,'Falling blossoms');
  return node;
}

const qingqiu={
  name:'Qingqiu',rooms:ROOMS,chamber:court,light:mirrorLight,water:'Mirror lake',
  fog:[.087,.041,.111],sky:0xead3fe,bounce:0x9c6c87,key:0xffdcdd,fill:0xbfceff
};
export function createMirror(scene,options={}){
  return createGallery(scene,options,qingqiu);
}
