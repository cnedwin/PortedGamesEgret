// All hulls and walkers face +X in their own space. A model has its own origin on
// the waterline, pavement or building platform, so every copy can share a mesh.
import { F, both, tint, TAU, workshop } from './workshop.mjs';
import { towerSocket } from './towers.mjs';
import { lantern, pennant, roof } from './architecture.mjs';

const umber=0x603423, dark=0x342531, gilt=0xf3b54e, copper=0xbc5228, scarlet=0xca2718;
const coats=[0x937455,0x478582,0x919a68,0xa95d41,0x6b6385,0x4c6176];

export function porter(m,kind,hostile=false) {
  const shirt=hostile?(kind==='shield'?0x82202c:scarlet):coats[kind%coats.length];
  for(const side of both) {
    m.beam(dark,[0,4.7,.91*side,0],[0,.36,1.22*side,side*1.37],1.05,.78,4,F.stride);
    m.beam(shirt,[0,7,side*1.6,0],[1,4.6,side*2.1,-side],1.4,.93,4,F.stride);
  }
  m.beam(shirt,[0,3,0],[0,7.5,0],2.59,1.73,7,hostile?F.livery:0);
  m.beam(dark,[0,5.1,0],[0,5.95,0],2.36,2.33,7);
  m.beam(0xe3a26c,[0,7.4,0],[0,9.7,0],1.34,1.63,6);
  m.beam(dark,[0,9.4,0],[0,10.9,0],1.84,1.25,6);
  if (hostile) {
    m.beam(scarlet,[0,9.4,0],[0,10,0],1.97,1.84,6);
    m.tri(scarlet,[-1.5,10,0],[-1.5,8.7,0],[-7,10,-.5,1.2],F.silk);
    if(kind==='shield'){
      m.beam(0x62535a,[0,9.8,0],[0,11.9,0],2.36,.72,7);
      m.beam(gilt,[2.25,4.72,1],[3.28,4.72,1],3.68,3.68,9);
      m.beam(0x872520,[3.29,4.72,1],[3.53,4.72,1],3.2,3.2,9);
      m.beam(gilt,[3.54,4.72,1],[4.35,4.72,1],1.18,.68,6);
    } else m.beam(0xcec7a3,[1,4.6,2.1],[5.2,8.4,2.1],.53,.1);
  } else if(kind%2===0) {
    m.beam(0xe4b665,[0,10,0],[0,11.7,0],3.32,.4,9);
    m.beam(umber,[0,7,-5],[0,7,5],.31);
    for(const z of [-4.6,4.6]) {
      m.beam(umber,[0,7,z],[0,4,z],.14);
      m.beam(0xaf6a35,[0,1.9,z],[0,4,z],1.46,2.11,6);
    }
  } else m.beam(dark,[0,10.5,0],[0,12,0],.73,.78,5);
}

function sail(m,x,y,h,w,cloth,mark) {
  m.beam(umber,[x,y,0],[x,y+h+5,0],.87,.54,6);
  // The battens follow the belly. One edge is lashed much closer to the mast.
  for(const dir of both) {
    const corner=(f,k)=>{
      const width=(1-f*.32)*w*(dir===1?.66:.34);
      return [x+1.2+Math.sin(f*2.73)*3-k*dir*width*.52, y+f*h+dir*k*1.3, k*dir*width, .53*k];
    };
    for(let j=0;j<6;j++){
      const a=j/6,b=(j+1)/6;
      m.face(j===1?mark:tint(cloth,1-.061*(j%2)),corner(a,0),corner(a,1),corner(b,1),corner(b,0),F.silk);
      m.beam(umber,corner(b,0),corner(b,1),.34,.26);
    }
  }
  m.tri(mark,[x,y+h+4,0],[x,y+h+.9,0],[x-11,y+h+3,2,1.8],F.silk);
}

function canopy(m,x,y,w,d,color) {
  for(let i=0;i<8;i++) {
    const edge=(side,j)=>{
      const a=Math.PI*j/8;
      return [x+side*w*.5,y+Math.sin(a)*d*.44,Math.cos(a)*d*.5];
    };
    m.face(tint(color,i%2?.95:1.07),edge(-1,i),edge(1,i),edge(1,i+1),edge(-1,i+1));
    for(const side of both) m.beam(umber,edge(side,i),edge(side,i+1),.43);
  }
}

export function vessel(m,kind) {
  const patrol=kind==='skiff', flag=kind==='flagship', trade=kind==='merchant', grain=kind==='barge';
  const small=trade||patrol;
  const color=trade?0xcba76a:grain?0x078f85:scarlet;
  const plank=trade||grain?0x955832:0x482831;
  const len=small?17:flag?31:24, width=small?5.1:flag?11:8, height=small?3.2:flag?7:5;
  const lengths=[-1,-.85,-.4,.44,.8,1], widths=[.6,.85,1,.95,.6,.04], heights=[.79,.25,.01,.07,.47,1];
  for(const side of both) {
    const curve=(i,t)=>{
      const raise=heights[i]*height*.73;
      return [len*lengths[i]*(.91+.09*t),-2+(height+raise+2)*t,widths[i]*width*side*(.66+.34*t)];
    };
    for(let i=0;i<5;i++) {
      const a=curve(i,1), b=curve(i+1,1);
      m.face(plank,curve(i,0),curve(i+1,0),b,a);
      m.face(color,curve(i,.58),curve(i+1,.58),b,a,F.livery);
      m.face(0xb97b40,a,b,[b[0],b[1],0],[a[0],a[1],0]);
      m.beam(gilt,a,b,.52,.52);
      if(!small && i>0 && i<4){
        m.box(umber,a[0],a[1]+1.2,a[2],.9,3,.9);
        m.beam(copper,[a[0],a[1]+2,a[2]],[b[0],b[1]+2,b[2]],.49);
      }
    }
  }
  m.box(plank,-len+.65,height*.69,0,1.55,height*1.77,width*1.13);
  if(trade){
    canopy(m,-2,height,15,9,0x927353);
    m.at(9,height+.64,0,0,()=>porter(m,1),.73);
    m.beam(umber,[5,10,1],[16,0,6],.35);
    lantern(m,6,7,-3,1.08);
    return;
  }
  if(patrol) {
    m.at(-5,height,0,0,()=>porter(m,'raider',true),.9);
    m.at(6,height,0,0,()=>porter(m,'raider',true),.78);
    pennant(m,-8,height,0,.79,scarlet);
    for(const side of both) m.beam(0xead2a3,[1,6,0],[-6,0,13*side],.39,.76);
    return;
  }
  if(grain) {
    canopy(m,-10,height,14,13,0xe5bf79);
    for(const side of both) for(let i=0;i<3;i++) {
      m.box(0xe4b565,5+i*4,height+1.7,side*3,3.7,3.2,5.2);
      m.box(0x9a542c,5+i*4,height+1.7,side*3,.56,3.35,5.47);
    }
  } else {
    m.box(0x773228,-len*.44,height+3,0,len*.46,6,width*1.53);
    roofAtStern(m,-len*.44,height+6,width);
    if(flag) {
      sail(m,-15,18,24,19,0xb81b20,gilt);
      for(const s of both) pennant(m,-23,10,s*7,.89);
    }
  }
  sail(m,2,height+4,flag?32:22,flag?34:26,grain?0xffefbb:0xde3828,grain?color:gilt);
  for(const side of both) {
    lantern(m,len*.75,height+3,side*width*.59,1.43);
    m.at(-len*.72,height+2,side*width*.48,0,()=>porter(m,grain?3:'raider',!grain),.74);
  }
}
function roofAtStern(m,x,y,w) {
  m.at(x,y,0,0,()=>roof(m,0,w*1.87,w*1.95,5,0x393745,false));
}

const ink=0x22303b, enamel=0x087578, brass=0xd48435, jade=0x24c4aa, ivory=0xffe6af;
const plum=0x382d62, iris=0x7653cb, lilac=0xc198ff, lacquer=0xaf211b;

// Sweep only the exposed bands. Each [radius, height, color, finish] describes
// the edge of one band, with neither hidden caps nor stacked coplanar discs.
function relief(m,n,profile,point=(x,y,z)=>[x,y,z]) {
  const edge=(i,[r,h])=>point(Math.sin(i)*r,h,Math.cos(i)*r);
  for(let i=0;i<n;i++) {
    const left=(i-.5)*TAU/n, right=(i+.5)*TAU/n;
    let a=edge(left,profile[0]),b=edge(right,profile[0]);
    for(let j=1;j<profile.length;j++) {
      const ring=profile[j], c=edge(right,ring),d=edge(left,ring);
      if(ring[0]===0) m.tri(ring[2],a,b,c,ring[3]);
      else m.face(ring[2],a,b,c,d,ring[3]);
      a=d; b=c;
    }
  }
}

// A folded leaf with two creases, used for feathers, flower tips and gilding.
function leaf(m,a,b,c,d,crest,color,highlight,finish=F.livery) {
  m.tri(color,a,b,crest,finish);
  m.tri(highlight,b,c,crest,finish);
  m.tri(tint(highlight,.85),c,d,crest,finish);
  m.tri(tint(color,.68),d,a,crest,finish);
}

function hip(m,y,half,high,rich) {
  const cuts=[-1,-.64,0,.64,1];
  for(let i=0;i<4;i++)m.at(0,y,0,i*TAU/4,()=>{
    function line(u,r,h,flare) {
      return [r*u,h+Math.abs(u)**5*flare,r,u*half];
    }
    for(let j=1;j<cuts.length;j++) {
      const p=cuts[j-1],q=cuts[j];
      const a=line(p,half,0,3.9), b=line(q,half,0,3.9);
      const c=line(q,half*.67,high*.21,1.55), d=line(p,half*.67,high*.21,1.55);
      const e=line(p,4,high,0), f=line(q,4,high,0);
      m.face(0x158882,a,b,c,d,F.tile);
      m.face(enamel,d,c,f,e,F.tile);
      const below=([x,h,z],drop)=>[x,h-drop,z];
      const l=below(a,.78),r=below(b,.78);
      m.face(rich?gilt:jade,a,l,r,b,F.livery);
      m.face(ink,l,below(a,2.1),below(b,2.1),r);
      if(j===1) {
        m.beam(rich?gilt:jade,e,d,.64,.79);
        m.beam(rich?gilt:jade,d,a,.79,.94);
        m.beam(gilt,a,[-half-.76,a[1]+2.55,half+.76],1.16,0);
      }
    }
  });
}

function hall(m,l) {
  const h=towerSocket('crossbow',l).height,y=h-14;
  m.beam(0x626d74,[0,2.35,0],[0,8,0],15.6,12.6,8,F.wall);
  m.box(ink,0,8,0,22,2.6,22);
  m.box(brass,0,9.4,0,22.6,.84,22.6);
  m.box(0xa15c3b,0,(y+9)/2,0,16,y-9,16,F.window);
  for(let i=0;i<4;i++)m.at(0,0,0,i*TAU/4,()=>{
    m.box(0x733327,8.3,(y+9)/2,8.3,2.6,y-9,2.6);
    m.box(enamel,8.3,y-2.6,8.3,4.2,3.7,4.2);
    m.box(gilt,8.3,y-4.5,8.3,3.1,1,3.1);
    for(const x of [-3.2,0,3.2]) m.face(umber,[x-.48,9,8.1],[x+.48,9,8.1],
      [x+.48,y,8.1],[x-.48,y,8.1]);
    m.box(0x754028,0,y-3.5,8.4,16,1.25,1.3);
    if(l===2) {
      m.beam(brass,[13.6,y-2,13.6],[13.6,y+3.5,13.6],.45);
      lantern(m,13.6,y-4,13.6,1.82);
    }
  });
  if(l>0)hip(m,14,12.2+l,5,l===2);
  m.box(umber,0,y-.8,0,22,2,22);
  hip(m,y,13.15+l*.77,8,l>0);
  m.beam(ink,[0,h-6.6,0],[0,h-3,0],6.24,5.15,8);
  m.beam(gilt,[0,h-3,0],[0,h-2,0],5.4,5.4,8);
}

function feathers(m,l) {
  const {height:h,reach}=towerSocket('crossbow',l);
  m.box(0x6a2720,-1,h-1,0,18,2.3,4);
  for(const s of both) {
    const tip=[-3.8,h+1.8,(13.5+2.15*l)*s];
    const joint=[2.5,h,7*s];
    m.beam(brass,[5,h-1,0],joint,2,1.7);
    m.beam(gilt,joint,tip,1.7,.84);
    m.beam(ivory,[-8,h+.3,0],tip,.32,.32);
    for(let j=0;j<=l;j++) {
      const z=s*(6+j*3.3),x=-5-3.3*j;
      const point=[x,h+3+3*j,z+4.35*s], fold=[1-j*2,h+2.1+j*1.5,z];
      leaf(m,[4,h-1,0],[-4-j*2,h+1,z-s],point,[3.5-j,h+.6,z+2*s],
        fold,enamel,j===2?0x63ffee:jade);
      if(l===2) m.beam(0x95ffe0,fold,point,.61,.21,4,F.light);
    }
    if(l===2) leaf(m,[0,h+1,8*s],[2,h,12*s],[6,h+5,19*s],[5,h+2,13*s],
      [3.3,h+2.6,12*s],brass,gilt);
    leaf(m,[-6,h,.1*s],[-12,h+1,s],[-14,h+3,4.6*s],[-9,h+2,3.7*s],[-10,h+2,2*s],brass,gilt);
  }
  m.beam(ivory,[-11,h+.9,0],[reach-4,h+.3,0],1,1,6,F.livery);
  m.beam(gilt,[reach-5.8,h+.35,0],[reach,h,0],2.4,0,5,F.light);
  m.beam(0x6fffea,[3,h+.6,0],[3,h+3,0],2,0,6,F.light);
}

// The repeated chevrons of the parapet reappear on the mountain standard.
function fort(m,l) {
  const y=towerSocket('trebuchet',l).height-20;
  relief(m,8,[[15.8,2.36],[15,5,ink],[14.6,6,brass],[13.4,y-4,0x666075,F.wall],
    [16,y-3.8,ink],[16.4,y-1,plum],[16.5,y,gilt],[0,y,0x482e42]]);
  for(let i=0;i<8;i++)m.at(0,y,0,i*TAU/8,()=>{
    m.box(ink,0,1.15,13.15,8.3,3,4);
    m.box(iris,0,3,13.15,8.8,1.4,4.5,F.livery);
    const d=3+l*3;
    m.face(iris,[-4,-2,15.3],[4,-2,15.3],[4,-d,15],[0,-d-2.6,14.5],F.livery);
    m.tri(iris,[-4,-2,15.3],[0,-d-2.6,14.5],[-4,-d,15],F.livery);
    for(const s of both)m.tri(gilt,[0,-d-1.1,14.91],[3*s,-d+.85,15.4],[0,-d+.35,15.3],F.livery);
    if(l===2) {
      leaf(m,[0,-d+.4,15.2],[-2.2,-5.9,15.4],[0,-3,15.7],[2.2,-5.9,15.4],[0,-5.9,16],
        0xaa6b2a,gilt);
      m.box(gilt,0,3.1,13.15,1.4,1.62,4.7);
    }
  });
  relief(m,8,[[10,y],[9,y+3,0x8f4b2d],[9.4,y+4,brass],[0,y+4,ink]]);
}

function mountain(m,l) {
  const {height:h,reach:x}=towerSocket('trebuchet',l);
  const y=h-16,r=6+l;
  m.beam(0x693228,[0,y-3,0],[0,y+.5,0],7,8,8);
  for(const s of both) {
    m.beam(brass,[6,y,4*s],[6,y+4,4*s],1.37,1.25,5);
    m.beam(gilt,[6,y,4*s],[8,y+3,0],.8,.95);
  }
  for(const s of both) {
    const z=6*s;
    for(const end of both) m.beam(0x98422c,[7*end,y,z],[0,y+8,z],1.9,1.5);
    m.beam(brass,[0,y+7,z],[0,y+7,9*s],4.35,4.35,8);
    m.beam(plum,[0,y+7,9*s],[0,y+7,9.6*s],3.55,3.35,8);
    m.beam(0x9e7bfa,[0,y+7,9.6*s],[0,y+7,10.8*s],2,1.12,5,F.light);
    if(l>0) {
      const top=h+(l===2?4:-2),pole=[-7,top,9*s];
      m.beam(umber,[-6,y,5*s],pole,.96,.7);
      m.beam(gilt,pole,[-7.3,top+3,9.67*s],1.65,0);
      const fold=[-12,top-1.8,13.5*s,.41],corner=[-11.6,top-11,12*s,.3];
      const peak=[-14,top-5.8,15*s,.9],hem=[-13,top-11.5,17*s,.91];
      m.face(iris,pole,fold,corner,[-6.7,top-10,7*s],F.silk);
      m.tri(0x9268d9,fold,[-13.5,top,17*s,1.3],peak,F.silk);
      m.tri(0x9268d9,fold,peak,corner,F.silk);
      m.tri(l===2?gilt:0xad85e5,peak,hem,corner,F.silk);
      if(l===2) {
        m.beam(gilt,[-6.7,top-10,7*s],[-6.9,top-8,7.5*s],1.37,1.37,5);
        m.tri(gilt,pole,fold,[-9,top-5,10.6*s,.18],F.silk);
      }
    }
  }
  m.beam(umber,[-10,y+1,0],[x,h-4,0],3.4,2.5);
  m.box(plum,-9,y+3,0,6.4,6.5,7.6);
  m.box(gilt,-9,y+5,0,7,1.4,8);
  m.at(x,h,0,0,()=>{
    relief(m,8,[[3,-6],[r,-4,brass],[r+.55,-2,gilt],[r,-1,plum],[r+.25,0,0x725db8],
      [r,.88,lilac,F.light],[r*.84,r*.64,plum],[r*.47,r*.86,0x70689d],[0,r,0x968ec2]]);
    if(l===2)for(let i=0;i<6;i++)m.at(0,0,0,i*TAU/6,()=>{
      leaf(m,[0,-5,5],[-4.5,-2,8],[0,5.4,11.8],[4.5,-2,8],[0,.6,10.8],brass,gilt);
    });
  });
}

// Nested, staggered whorls leave the luminous heart visible at 45° elevation.
function lotus(m,l) {
  const h=towerSocket('fire',l).height, lip=h-8;
  relief(m,10,[[15.6,2.38],[14,5,0x733327],[12.2,6.3,gilt],[10.5,8,ink],
    [8.4,lip-12,lacquer,F.livery],[8.4,lip-11,gilt],[7.8,lip-8,lacquer],[10,lip-7,ink],
    [11,lip-4,0x961638],[10,lip-2,brass],[10.8,lip-1,gilt],[9.7,lip,scarlet],[0,lip,0xec3810,F.light]]);
  for(let i=0;i<8;i++)m.at(0,lip,0,i*TAU/8,()=>{
    leaf(m,[0,-8,7],[-4.7,-3,9],[0,5+l,13],[4.7,-3,9],[0,-2,12.6],0xba112a,0xff4a28);
    m.beam(gilt,[0,-2,12.65],[0,5.25+l,13],.72,.28);
    if(l>0)leaf(m,[0,8-lip,10.4],[-3,10-lip,10.3],[0,-11,8.9],[3,10-lip,10.3],
      [0,12-lip,10.5],0xa2221c,0xf47724);
    if(l>0) m.at(0,-4,0,TAU/16,()=>{
      leaf(m,[0,-5,7],[-5,0,12],[0,5,17],[5,0,12],[0,.4,15.3],0x930f23,0xfe5722);
    });
    if(l===2) m.at(0,0,0,TAU/16,()=>{
      m.beam(brass,[0,-5,13],[0,6,17],1.8,.87);
      m.beam(0xff8120,[0,5,17],[0,10+(i%2)*3,18],1.8,0,5,F.fire);
    });
  });
  for(let i=0;i<6;i++)m.at(0,lip,0,i*TAU/6,()=>{
    const height=11+3*(i%3)+l;
    m.beam(0xfd3d0a,[0,-1,6],[.6,5,7,.53],4.15,2.8,5,F.fire);
    m.beam(0xff5d0c,[.6,5,7,.53],[3.8,height,9,1.67],2.8,0,5,F.fire);
  });
  m.beam(0xff760d,[0,lip,0],[-1,h,0,.7],6.7,6,7,F.fire);
  m.beam(0xffab12,[-1,h,0,.7],[1.6,h+6,-1,.8],6,4.2,7,F.fire);
  m.beam(0xffc52c,[1.6,h+6,-1,.8],[-1,h+11+l,-2,1.32],4.2,2.6,7,F.fire);
  m.beam(0xffec7a,[-1,h+11+l,-2,1.32],[-2,h+16+2*l,-3,2.4],2.6,0,7,F.fire);
}

function gong(m,l) {
  const h=towerSocket('gong',l).height,r=10+l,beam=h+r+2;
  m.box(0x583d33,0,4,0,27,3.4,14);
  m.box(brass,0,6,0,28,1.2,15);
  m.box(ink,0,7,0,27,1.6,11);
  m.box(0x894928,0,7.7,0,21,.8,9.4);
  for(let i=0;i<3;i++) {
    m.box(0x894928,0,7-i*1.55,5.7+i*2.6,14-i*1.7,1.8,3.3);
    m.box(brass,0,7.8-i*1.55,6.8+i*2.6,14.35-i*1.7,.53,1.35);
  }
  for(const s of both) {
    const x=(r+2.3)*s;
    m.box(0x852922,x,beam*.5+3,0,3.4,beam-5,4.5);
    m.box(ink,x,9,0,4.5,6,6);
    for(const d of both) m.beam(0xa64024,[x,7,d*5],[x,16,0],1.75,1.45);
    for(const y of [11.8,beam-4.2]) m.box(gilt,x,y,0,4.8,1.4,5.2);
    m.beam(brass,[x,beam-5,0],[x*.52,beam-1,0],1.65,1.3);
    m.beam(umber,[x*.57,beam,-1],[s*4,h+7,-2],.59,.64);
    m.beam(ink,[x*.83,beam,0],[x+s*5,beam+3,0],2.6,2.2);
    m.beam(gilt,[x+s*4,beam+3,0],[x+s*6,beam+8,0],2.1,0);
    const edge=x+s*4.1;
    m.beam(gilt,[edge,beam+3,0],[edge,beam-4,0],.54);
    m.beam(0xff8e13,[edge,beam-4,0],[edge,beam-7,0],1.76,1.44,6,F.light);
    m.beam(scarlet,[edge,beam-7,0],[edge,beam-12-l*2,0],.8,1.7,5,F.livery);
    if(l===2) {
      m.beam(gilt,[edge,beam-16,0],[edge,beam-17,0],1.78,1.78,5);
      m.beam(0xe72e14,[edge,beam-17,0],[edge+s*1.25,beam-25,1],.95,2,6,F.livery);
      leaf(m,[x,beam,0],[x,beam+4,1],[s*21,beam+12,0],[s*20,beam+5,0],
        [s*18,beam+5.7,2],brass,gilt);
    }
  }
  m.box(ink,0,beam,0,2*r+6,4,5);
  m.box(gilt,0,beam+1.8,0,2*r+6,.8,5.7);
  if(!l) {
    m.box(0x387475,0,beam+2.9,0,2*r+4,1.6,5.2);
    for(const s of both) m.beam(gilt,[s*9,beam+3.3,0],[s*14,beam+5.8,0],1.25,.5);
    m.beam(gilt,[0,beam+3.6,0],[0,beam+6.6,0],2.8,0,7);
  }
  // Tip the face up towards the oblique camera. Concentric bevels, a gold
  // field and the embossed vermilion boss catch light independently.
  const disc=(x,d,v)=>[x,h+.918*v+.397*d,.918*d-.397*v];
  relief(m,16,[[r-.6,-1.8],[r,.5,0x7d3a1b],[r-1,1.5,gilt,F.livery],
    [r-2,.7,0x9d4f16],[r-3,1,gilt],[5.3,1.78,0xffad19,F.light],
    [4.6,2.25,0xffef92,F.light],[4,2.6,0x7e3016],[3,3.6,lacquer,F.livery],[0,4.1,0xff5f19,F.livery]],disc);
  if(l>0){
    for(let i=0;i<8;i++) {
      const a=i*TAU/8,x=Math.sin(a)*(r-1),v=Math.cos(a)*(r-1);
      m.beam(ivory,disc(x,1,v),disc(x,2.55,v),.88,0,5,F.light);
    }
    m.at(0,0,-1.5,0,()=>roof(m,beam+3.2,28+(l-1)*6,10,4.2,0x286066,false));
    m.beam(gilt,[0,beam+8,-1.5],[0,beam+12,-1.5],2.68,.8,7);
  }
  if(l===2) {
    for(const s of both) {
      leaf(m,[0,beam+7,-1],[5*s,beam+7,0],[14*s,beam+15,-1],
        [4*s,beam+10,-1],[6*s,beam+9,1],brass,gilt);
    }
    m.beam(0xffb122,[0,beam+9,-1.5],[0,beam+17,-1.5],3.8,0,7,F.light);
    m.beam(gilt,disc(0,3.9,0),disc(0,5.2,0),2.2,0,6,F.light);
  }
}

// Each independent assembly occupies a single instanced geometry. The two
// rotating crowns share their plot and level with an immobile hall or fort.
const towers={crossbow:feathers,trebuchet:mountain,fire:lotus,gong,hall,fort};

export function buildModel(kind,level=0) {
  const m=workshop();
  if (kind in towers) towers[kind](m,level);
  else if(kind==='raider'||kind==='shield') porter(m,kind,true);
  else if(typeof kind==='number') porter(m,kind);
  else vessel(m,kind);
  return m.geometry();
}
