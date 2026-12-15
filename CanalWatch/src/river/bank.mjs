// Riverside trades and gardens. Small cargo stacks, ropes and shop signs appear
// in the same district batch as the timber under them.
import { both, F, TAU, tint } from './workshop.mjs';
import { lantern, pennant, roof, house } from './architecture.mjs';

const walnut=0x623a2a, amber=0xe6ae62, bark=0x544234, ink=0x363239, red=0xb83923;
const pottery=[0x4c7277,0x8b472d,0x304a54];
const canvas=[0x4c7e77,0x9a422c,0xe2b475,0x8a592a,0x557178,0xd7bc83,0xaa753a];

function rope(m,a,b) {
  const c=[(a[0]+b[0])/2,(a[1]+b[1])/2-1.38,(a[2]+b[2])/2];
  m.beam(0xbf995c,a,c,.26);m.beam(0xbf995c,c,b,.26);
}

export function stores(m,rand,amount) {
  for(let i=0;i<amount;i++){
    const x=i%3*5.6-5.6,z=Math.floor(i/3)*5.3;
    if(rand()>.42) {
      const h=4+rand()*3;
      m.box(0xa16a39,x,h/2,z,4.9,h,4.7);
      for(const side of both) {
        m.box(amber,x+side*1.62,h*.5,z,.48,h+.27,4.95);
        m.box(walnut,x,h*.5,z+side*2.4,4.95,.44,.2);
      }
    } else {
      const c=pottery[(rand()*pottery.length)|0];
      m.beam(c,[x,0,z],[x,3.7,z],1.57,2.35,7);
      m.beam(c,[x,3.7,z],[x,5,z],2.33,1.28,7);
      m.beam(0xb33d23,[x,5,z],[x,5.8,z],1.39,1.14,6);
    }
  }
}
export function jetty(m,rand) {
  for(let i=0;i<8;i++) {
    m.box(tint(0x936142,.95+rand()*.2),i*3-10.5,.27,2,2.87,1.5,24);
  }
  for(const side of both) {
    for(const z of [-7,12]) {
      m.beam(0x593529,[side*10,-13,z],[side*10,5,z],1.36,1.24,6);
      m.beam(amber,[side*10,2,z],[side*10,3,z],1.58,1.58,6);
    }
    rope(m,[side*10,3,-7],[side*10,3,12]);
  }
  m.at(-1,1,-4,0,()=>stores(m,rand,5));
  m.box(walnut,-10,10,3,1.18,20,1.18);
  m.box(walnut,-6,19,3,10,.87,.87);
  lantern(m,-3,15.9,3,1.9);
  m.lamps.at(-1).push(true);
}
export function strand(m,w,count) {
  let prev;
  for(let i=0;i<=count;i++) {
    const x=(i/count-.5)*w,y=16+(i/count-.5)**2*21;
    const p=[x,y,0];
    if(prev)m.beam(walnut,prev,p,.28);
    if(i===0||i===count) m.beam(walnut,[x,0,0],[x,y+2,0],.81,.62);
    else lantern(m,x,y-2.2,0,1.42);
    prev=p;
  }
}
export function bollards(m,width) {
  const n=Math.round(width/11);
  for(let i=0;i<=n;i++) {
    const x=i*width/n-width/2;
    m.box(0x7c6048,x,2.7,0,1.6,5.4,1.6);
    m.box(0xc6a87e,x,5.4,0,2.1,1.1,2.1);
    if(i)rope(m,[x,4,0],[x-width/n,4,0]);
  }
}

// Strokes cut into a suspended shop tablet. Rice, tea and hill inns each use
// their own mark, legible when the player zooms all the way into the street.
const marks=[
  [[-3,0,3,0],[0,-3,0,3],[-2,2,-1,1],[1,1,2,2],[0,0,-3,-2.5],[0,0,3,-2.5]],
  [[-3,2,3,2],[-1,1,-1,3],[1,1,1,3],[0,1.5,-3,-.3],[0,1.5,3,-.3],[-2,-1,2,-1],[0,0,0,-3],[-1,-1,-2,-3],[1,-1,2,-3]],
  [[-2,2,-2,-2],[2,2,2,-2],[0,3,0,-2],[-2,-2,2,-2]]
];
export function tablet(m,kind) {
  m.box(walnut,0,10,0,1.3,22,1.3);
  m.box(walnut,3.5,20,0,12,1,1);
  m.box(0xdca65c,5.5,13.6,0,7.5,12,.72);
  m.box(kind===1?0x225054:0x902816,5.5,13.6,0,6.62,10.94,1);
  for(const [a,b,c,d] of marks[kind]) m.beam(0xffdb81,[5.5+a*.82,14+b,.62],[5.5+c*.82,14+d,.62],.43,.36);
  for(const x of [3.5,5.5,7.5]) m.beam(red,[x,8,0],[x,4,0],.38);
}
export function parasol(m,r,color) {
  m.beam(walnut,[0,0,0],[0,14,0],.59);
  for(let i=0;i<12;i++){
    const a=TAU*i/12,b=TAU*(i+1)/12;
    const A=[r*Math.sin(a),10.5,r*Math.cos(a)], B=[r*Math.sin(b),10.5,r*Math.cos(b)];
    m.tri(tint(color,i%2?.97:1.11),A,B,[0,14,0]);
    m.tri(tint(color,.79),A,B,[(A[0]+B[0])/2,10,(A[2]+B[2])/2]);
  }
  m.beam(amber,[0,14,0],[0,15,0],.69);
}
export function booth(m,rand,kind) {
  const cloth=canvas[Math.floor(rand()*canvas.length)];
  m.box(0x674233,0,2.2,1,18,4.4,7);
  for(const s of both) {
    m.box(walnut,s*8.5,7.7,-4,1,15.4,1);
    m.box(walnut,s*8.5,6.4,6,1,12.8,1);
  }
  for(let i=0;i<5;i++) {
    const x=-10+4*i, c=tint(cloth,1-.04*(i%2));
    const a=i=>[i,15.6-.6*Math.cos(i*.2),-5], b=i=>[i,13.4-1.2*Math.cos(i*.17),.5], d=i=>[i,11.8-.78*Math.cos(i*.3),7];
    m.face(c,a(x),a(x+4),b(x+4),b(x));
    m.face(c,b(x),b(x+4),d(x+4),d(x));
    m.face(tint(c,.85),d(x),d(x+4),[x+4,9.6,7,.4],[x,9.6,7,.42],F.silk);
    m.box(0xe5bd80,x+2,10,7.08,3.92,.31,.3);
  }
  if(kind%3===1) m.at(0,4.4,.67,0,()=>stores(m,rand,3),.73);
  else for(let i=-2;i<=2;i++) {
    m.beam(i%2?0x9b5a29:0xc46f2a,[i*3.5,4.4,2],[i*3.5,5.1,2],1.42,1.84,6);
    m.beam([0xe48120,0x92a236,0xbd3733][(i+2)%3],[i*3.5,5.1,2],[i*3.5,6.4,2],1.6,.95,6);
  }
  if(kind%2===0) lantern(m,8.5,9.2,6.9,1.28);
  else pennant(m,-8.5,0,-3,.72,cloth);
}
export function court(m,w,d) {
  for(const side of both) {
    m.box(0xc5af89,side*w/2,3,0,1.7,6,d,F.wall);
    m.box(0x47545a,side*w/2,6,0,2.61,1.52,d+.9);
    for(const t of both) {
      const width=w*.34;
      m.box(0xe0cbab,side*(w-width)/2,3,d/2*t,width,6,1.7,F.wall);
      m.box(0x43535a,side*(w-width)/2,6,d/2*t,width+1.5,1.4,2.7);
    }
  }
}
export function pagoda(m,stories) {
  const paint=0xb64829;
  m.beam(0xd6c7a0,[0,0,0],[0,5,0],23,21,8,F.wall);
  for(let k=0;k<stories;k++){
    const radius=20-1.8*k, y=5+k*15;
    m.beam(0xf0d8b0,[0,y,0],[0,y+12,0],radius*.71,radius*.66,8);
    for(let i=0;i<8;i++){
      const a=(i+.5)*TAU/8;
      m.at(0,y,0,a,()=>{
        m.box(paint,0,6,radius*.67,1.87,13,1.87);
        m.box(0x5b352e,radius*.23,6,radius*.59,radius*.31,7,1);
        m.box(0xf1c994,radius*.23,6,radius*.60,radius*.22,5,1.14,F.window);
      });
    }
    m.beam(paint,[0,y+10,0],[0,y+12,0],radius-.5,radius+.5,8);
    m.beam(0x30545b,[0,y+12,0],[0,y+19,0],radius+2,radius*.49,8);
    for(const side of both) {
      const x=side*radius*.87;
      m.beam(gold,[x*.76,y+13,x*.76],[x,y+15,x*.36],.68);
      if(k%2===0) lantern(m,x,y+9,7,1.63);
    }
  }
  const h=5+15*stories+3;
  m.beam(0x204750,[0,h,0],[0,h+11,0],8,.52,8);
  m.beam(gold,[0,h+9,0],[0,h+24,0],1.78,.3,7);
  for(let i=0;i<3;i++) m.beam(gold,[0,h+10+3*i,0],[0,h+11+3*i,0],3-i*.6,2.6-i*.6,8);
}
const gold=0xf4bf58;
export function tavern(m) {
  m.box(0xb8a587,0,1,0,89,2,54,F.wall);
  for(const s of both) {
    m.at(s*29,2,0,s*Math.PI/2,()=>house(m,36,21,1,0x435968,0x8c3927));
    m.at(s*21,0,25,0,()=>tablet(m,s===1?1:0));
  }
  m.at(0,2,0,0,()=>house(m,43,34,2,0x2e4c57,0xac3825));
  m.at(0,2,25,0,()=>strand(m,46,7));
}
export function waterwheel(m) {
  const rim=0x754229;
  for(let i=0;i<14;i++) {
    const a=TAU*i/14,b=a+TAU/14;
    const x=Math.sin(a)*14,y=Math.cos(a)*14;
    for(const s of both) {
      m.beam(rim,[x,y,s*3],[Math.sin(b)*14,Math.cos(b)*14,s*3],1.18);
      if(i%2===0) m.beam(0x94603e,[0,0,s*3],[x,y,s*3],.8);
    }
    m.beam(amber,[x,y,-4],[x,y,4],1.4);
  }
  m.beam(walnut,[0,0,-7],[0,0,7],2.4,2.4,8);
}
