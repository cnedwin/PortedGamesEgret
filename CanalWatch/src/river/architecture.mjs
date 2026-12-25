import { createSdfGeometry3D, sdfSweep } from '@egret/engine/world3d';
import { F, both, tint } from './workshop.mjs';

const oak = 0x774232, red = 0xa74329, ash = 0x53413d, gold = 0xf1ba60;
export function lantern(m,x,y,z,r=2) {
  m.beam(0xe8461d,[x,y-r,z],[x,y+r,z],r,r,7,F.light);
  m.beam(gold,[x,y+r,z],[x,y+1.5*r,z],.52*r,.52*r,6);
  m.beam(red,[x,y-r,z],[x,y-1.95*r,z],.45*r,.14*r);
  m.lamps?.push(m.point(x,y,z));
}

export function pennant(m,x,y,z,sz=1,color=0xbe3720) {
  m.beam(oak,[x,y,z],[x,y+28*sz,z],.81*sz,.55*sz);
  m.beam(gold,[x,y+27*sz,z],[x,y+30*sz,z],1.19*sz,.1);
  let prev;
  for(let i=0;i<=4;i++) {
    const f=i/4, X=x-f*17*sz, Y=y+(26-2*f+Math.sin(f*5))*sz, Z=z+Math.sin(f*7)*1.3*sz;
    const curr = [[X,Y,Z,2*f],[X,Y-(10-4*f)*sz,Z,.97*f]];
    if(prev) m.face(color,prev[0],curr[0],curr[1],prev[1],F.silk);
    prev=curr;
  }
}

// Curved, pitched tile planes with rising corner rafters and a separate hip.
export function roof(m,y,w,d,h,tile=0x3e5968,ornate=true) {
  const ridge = Math.max(2,w*.5-d*.31);
  const cuts=ornate ? [0,.24,.55,.79,1] : [0,.54,1];
  const span=ornate ? [-1,-.83,-.55,0,.55,.83,1] : [-1,-.67,.67,1];
  function p(u,v,side) {
    const x=u*(ridge+(w*.5-ridge)*v), z=side*d*.5*v;
    return [x,y+h*((1-v)**1.57 + Math.abs(u)**5*(.065+.24*v*v)),z,x];
  }
  for (const sign of both) {
    for(let k=1;k<cuts.length;k++) {
      const a=cuts[k-1], b=cuts[k];
      for(let i=1;i<span.length;i++) {
        const l=span[i-1], r=span[i];
        const A=p(l,a,sign), B=p(r,a,sign), C=p(r,b,sign), D=p(l,b,sign);
        m.face(tint(tile,.86+.17*b),A,B,C,D,F.tile);
        if (b===1) {
          const low = ([x,Y,z]) => [x,Y-1.7,z];
          m.face(0x263843,C,D,low(D),low(C));
          if(ornate) m.face(0x789494,C,D,[D[0],D[1]+.61,D[2]],[C[0],C[1]+.61,C[2]]);
        }
      }
      const edge=(u,v) => {
        const [x,Y,z] = p(sign,v,u);
        return [x,Y-(1-u*u)*h*v*.12,z,z];
      };
      if (a===0) m.tri(tile,edge(0,a),edge(-1,b),edge(1,b),F.tile);
      else for (const side of both) m.face(tile,edge(0,a),edge(side,a),edge(side,b),edge(0,b),F.tile);
      if (ornate) for (const side of both) m.beam(0x829899,edge(side,a),edge(side,b),.84);
    }
    if (ornate) {
      const x=sign*ridge;
      m.beam(0x516b72,[x*.81,y+h,0],[x+3*sign,y+h+2,0],1.22,1.5);
      m.beam(gold,[x+3*sign,y+h+2,0],[x+3.2*sign,y+h+4.6,0],1.24,.29);
    }
  }
  m.box(0x6d8182,0,y+h+.63,0,ridge*2+.7,1.9,2.2);
  m.box(ash,0,y-.91,0,w*.88,1.9,d*.85,0,true);
}

export function house(m,w,d,stories,tile,trim=oak,detail=true) {
  const floor=16.5;
  // Inset frames and rice-paper panes share a flush facade. Posts, sills,
  // galleries and brackets remain full solids and cast their own shadows.
  function panel(color,x,y,z,w,h,finish=0) {
    m.face(color,[x-w*.5,y-h*.5,z],[x+w*.5,y-h*.5,z],[x+w*.5,y+h*.5,z],[x-w*.5,y+h*.5,z],finish);
  }
  function end(color,x,y,z,d,h,finish=0) {
    m.face(color,[x,y-h*.5,z-d*.5],[x,y-h*.5,z+d*.5],[x,y+h*.5,z+d*.5],[x,y+h*.5,z-d*.5],finish);
  }
  m.box(0x958475,0,1,0,w+3,2,d+3,F.wall);
  for (let j=0;j<stories;j++) {
    const y=2+j*floor, a=w*.5, b=d*.5;
    m.box(j?0xeacab0:0xf6dea8,0,y+7,0,w-1,14,d-1);
    for (const side of both) {
      m.box(trim,0,y+12,b*side,w,2,1.2);
      m.box(ash,0,y+2,b*side,w,3,1);
      m.box(trim,a*side,y+7,0,1,15.6,1.7+d);
      end(0xecc586,(a+.65)*side,y+7,0,d-4,8,F.window);
      for(let k=-1;k<=1;k++) end(ash,(a+.85)*side,y+7,d*.25*k,1,9);
      const bays=Math.max(2,Math.round(w/11)), step=w/bays;
      for(let i=0;i<=bays;i++) {
        const x=-a+i*step;
        if(detail || i===0 || i===bays) m.box(trim,x,y+7,b*side,1.75,15,1.75);
        else panel(trim,x,y+7,(b+.87)*side,1.75,15);
        if(i===bays) break;
        const center=x+step/2, door=!j && i===Math.floor(bays/2);
        panel(ash,center,y+(door?5.4:7),(b+.41)*side,step-2,door?11:8);
        if(!door) {
          panel(0xebc697,center,y+7,(b+.73)*side,step-3.4,6.4,F.window);
          panel(trim,center,y+7,(b+.94)*side,.75,6.8);
        }
      }
    }
    if (j+1<stories) {
      m.box(0x4c626a,0,y+14.1,0,w+7,2.4,d+8);
      m.box(0xd99558,0,y+15.5,0,w+6,1.4,d+7);
      if(detail) {
        m.box(red,0,y+19,b+3,w+4,1,1);
        for(let i=0;i<=10;i++) m.box(trim,-a+w*i/10,y+17.4,b+3,.85,3.4,.85);
      }
    }
  }
  const eaves=2+stories*floor-2;
  roof(m,eaves,w+11,d+12,d*.46,tile,detail);
  if(!detail) return;
  for(const side of both) {
    lantern(m,side*(w*.5-1),eaves-5,d*.5+3,2.15);
    m.box(0xcaa07d,0,.82,side*(d*.5+3),w*.43,1.7,4,F.wall);
  }
  m.box(gold,0,12,d*.5+1.5,14,5,1);
  m.box(0x373337,0,12,d*.5+2.2,13.1,4.3,.5);
  for (const x of [-3.6,0,3.6]) {
    panel(gold,x,12,d*.5+2.6,.75,2.8);
    panel(gold,x,12.3,d*.5+2.6,2.35,.6);
  }
  if (stories>1) pennant(m,w*.5+2,3,d*.5+5,1.2);
}

// Four cast-bronze cloud scrolls mark the ramps. Mesh one curved profile per
// district, then bake both pairs into the same visible, reflected and shadow batches.
export function bridgeScroll() {
  const curl = sdfSweep([[0,0,0], [0,4,1], [0,5,5], [0,2,6], [0,1,4]], [1.7,1.5,1.35,1,.77]);
  return createSdfGeometry3D(curl, { resolution: 10 });
}

export function bridge(m) {
  const arch = z => 26.5*(1-(z/74)**2)+1.25;
  const scroll = bridgeScroll();
  try {
    const vertices = scroll.getAttribute('position').data, indices = scroll.index.data;
    const vertex = i => vertices.subarray(3*i, 3*i+3);
    for (const end of both) for (const side of both) {
      m.at(11*side, arch(74)+5, 74*end, end < 0 ? Math.PI : 0, () => {
        for (let i=0;i<indices.length;i+=3) {
          m.tri(gold,vertex(indices[i]),vertex(indices[i+1]),vertex(indices[i+2]));
        }
      });
    }
  } finally {
    scroll.dispose();
  }
  for(let i=0;i<24;i++) {
    const z=-74+148*i/24, next=z+148/24, a=arch(z), b=arch(next);
    m.face(i%2?0xc68b57:0xd79b65,[-11,a,z],[11,a,z],[11,b,next],[-11,b,next]);
    for(const side of both) {
      const x=11*side;
      m.face(ash,[x,a,z],[x,b,next],[x,b-4,next],[x,a-4,z]);
      m.beam(red,[x,a+5,z],[x,b+5,next],.98);
      m.beam(gold,[x,a+5.7,z],[x,b+5.7,next],.35);
      if(i%2===0) m.box(red,x,a+2.8,z,1.25,7,1.25);
      if(i%4===0) {
        m.box(0x693933,x,a+5,z,1.5,13,1.5);
        lantern(m,x,a+10,z,1.82);
        if(Math.abs(z)<50)m.lamps.at(-1).push(true);
        if(i===4 || i===20) pennant(m,x,a,z,.89);
      }
    }
  }
}
export function sluice(m) {
  for(const side of both) {
    m.box(0x8e7963,0,1,side*39,17,24,14,F.wall);
    m.box(0xe2ceaa,0,12,side*39,20,2,16,F.wall);
    for(const x of both) m.box(red,x*5,20,side*39,2.8,16,8);
    roofAt(m,side*39);
    lantern(m,5,23,side*33,1.95);
    m.lamps.at(-1).push(true);
    pennant(m,-4,22,side*39,.75);
  }
  for(const x of both) {
    m.box(ash,x*3,22,0,2.5,4,70);
    m.box(gold,x*3,24,0,2.8,.74,70);
  }
}
function roofAt(m,z) {m.at(0,0,z,0,()=>roof(m,27,22,20,7,0x28535c));}
export function shutter(m) {
  for (let i=0;i<5;i++) m.box(i%2?oak:red,0,1.6+i*3,0,4,2.9,69);
  for(const z of [-30,-15,0,15,30]) m.box(ash,0,7.5,z,5,15,1.6);
  m.box(gold,0,15,0,5.5,1,70);
}

export function plot(m) {
  m.beam(0x7e6d53,[0,-2,0],[0,1,0],19,18,8,F.wall);
  m.beam(0xeac98b,[0,1,0],[0,2.2,0],18,17,8,F.wall);
  m.beam(0x936444,[0,2.2,0],[0,2.4,0],15,15,8);
  for (const side of both) for (const end of both) {
    m.box(ash,side*12,2,end*12,2.7,5,2.7);
    m.box(gold,side*12,5,end*12,2.9,1.1,2.9);
  }
}
