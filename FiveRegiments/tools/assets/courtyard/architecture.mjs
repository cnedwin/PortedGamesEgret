import { abs, min, max, sin, cos, PI, tau, mix, opposite, shade } from './mesh.mjs';

export const red=0x89382b, dark=0x512c24, wood=0x875134, stone=0xa69f91, slate=0x46505b, gold=0xd6ab70, cream=0xeed9af;
const jade=0x3b504b;
const ink=0x293037;

// A hipped roof with continuous corner lift. The four skirts share a ridge, not a pyramid apex.
// Carve the dark underside in a second band so the silhouette still reads at phone scale.
export function roof(m,x,y,z,w,d,h,finish=slate,ornate=true) {
  const {patch,tube,box,lod}=m, rx=max(.04,(w-d)*.45), rz=.035;
  const lip=h*.142, n=lod(12,8,6), rows=lod(5,4,3);
  const tile=finish===cream?'wood':'tile';
  for(let k=0;k<4;k++) {
    const a=k*PI/2, odd=k%2;
    function edge(u,v,offset=0,reach=1) {
      const t=2*u-1, s=1-v;
      const horiz=t*mix((odd?d:w)*.5*reach,odd?rz:rx,v);
      const depth=mix((odd?w:d)*.5*reach,odd?rx:rz,v);
      const lift=h*(.191*abs(t)**3*s*s+v*(.54+.46*v));
      return [x+horiz*cos(a)+depth*sin(a),y+lift+offset,z+depth*cos(a)-horiz*sin(a)];
    }
    patch(n,rows,edgeForTiles,finish,tile);
    function edgeForTiles(u,v) { return edge(u,v); }
    patch(n,1,(u,v)=>edge(u,0,mix(-lip,0,v)),shade(finish,.81),'wood');
    patch(n,1,(u,v)=>edge(1-u,v,-lip),dark,'wood');
    patch(n,1,(u,v)=>edge(u,0,mix(-lip*1.24,-lip*.84,v),.996),ornate?gold:red,'metal');
    if(ornate||lod(1,1,0)) {
      // Rounded hip rolls step out above each corner and end in a lifted terminal.
      let p=edge(1,1);
      const steps=lod(5,4,2);
      for(let i=1;i<=steps;i++) {
        const q=edge(1,1-i/steps);
        tube(p,q,h*.052,h*.052,shade(finish,1.3),tile,5,false);p=q;
      }
      const e=edge(1,0,h*.12,1.035);
      tube(p,e,h*.066,h*.034,ornate?gold:finish,tile,6);
      if(ornate&&lod(1,1,0)) {
        tube([p[0]*.955+x*.045,p[1]-lip,p[2]*.955+z*.045],
          [p[0]*.955+x*.045,p[1]-lip-.36,p[2]*.955+z*.045],.054,.09,gold,'metal',6);
      }
    }
  }
  const ridge=max(rx,w*.045);
  box(x,y+h,z,ridge*2+.18,h*.13,.22,shade(finish,1.21),tile);
  if(ornate) for(const s of opposite) {
    const a=[x+s*ridge,y+h,z], b=[x+s*(ridge+.21*h),y+1.12*h,z], c=[b[0]-.06*h*s,y+1.206*h,z];
    tube(a,b,.105*h,.087*h,finish,tile,6,false);
    tube(b,c,.087*h,.035*h,gold,'metal',6);
  }
}

function hall(m,x,y,z,w,d,h,bays,open=false) {
  const {box,tube,lod}=m, r=min(.208,h*.067);
  box(x,y+.105,z,w+.48,.21,d+.46,stone,'rock');
  if(!open) box(x,y+h*.48,z,w-.13,h*.93,d-.12,dark);
  box(x,y+h-.22,z,w+.79,.33,d+.63,dark);
  box(x,y+h-.38,z,w+.42,.118,d+.45,red);
  box(x,y+h-.102,z,w+.8,.081,d+.65,gold,'metal');
  for(const side of opposite) {
    const sz=z+d*.5*side;
    const n=side===1?bays:min(bays,3);
    for(let i=0;i<=n;i++) {
      const px=x+w*(i/n-.5);
      tube([px,y+.12,sz],[px,y+h-.36,sz],r,r*.89,red,'wood',lod(10,8,6),false);
      box(px,y+.26,sz,r*2.65,.21,r*2.65,shade(stone,.84),'rock');
      box(px,y+h-.51,sz,.64,.21,.54,jade);
      if(lod(1,1,0)) {
        box(px,y+h-.42,sz,.92,.1,.81,gold,'metal');
        box(px,y+h-.285,sz,.61,.17,1,red);
        tube([px,y+h-.76,sz],[px,y+h-.67,sz],r*.97,r*.97,gold,'metal',8,false);
      }
      if(i<n&&!open) {
        const bw=w/n, ox=px+bw*.5;
        box(ox,y+h*.52,sz,bw-.09,h*.57,.125,0xe7dfcc,'fret');
        box(ox,y+h*.22,sz,bw-.18,.11,.145,red);
        if(lod(1,1,0)) box(ox,y+h*.645,sz+.069*side,bw-.18,.084,.071,red);
      }
    }
  }
}

function doors(m,w,h,z,regal) {
  const {box,tube,lod}=m;
  const panel=regal?0x953527:0x703628;
  box(0,h*.5,z-.31,w+.56,h,.42,ink);
  for(const s of opposite) {
    box(s*w*.25,h*.49,z,w*.49,h*.98,.28,panel);
    box(s*w*.24,h-.12,z+.155,w*.49,.2,.13,ink);
    box(s*w*.474,h*.5,z+.157,.19,h,.22,dark);
    box(s*.105,h*.49,z+.141,.095,h*.96,.13,dark);
    const rows=lod(5,4,3), cols=lod(4,3,2);
    for(let j=0;j<rows;j++) {
      const y=h*(.15+j*.695/(rows-1));
      if(j===0||j===rows-1) box(s*w*.25,y,z+.154,w*.46,h*.036,.03,ink);
      for(let i=0;i<cols;i++) {
        const x=s*w*(.077+i*.332/(cols-1));
        tube([x,y,z+.179],[x,y,z+.235],.073,.049,gold,'metal',5,false);
      }
    }
    const cx=s*w*.089;
    tube([cx,h*.47,z+.17],[cx,h*.47,z+.31],.254,.225,0xcf9748,'metal',8);
    tube([cx,h*.47,z+.31],[cx,h*.47,z+.36],.17,.145,ink,'metal',8);
    if(lod(1,1,0)) for(let j=0;j<8;j++) {
      const p=t=>[cx+.155*sin(t*PI/4), h*.44+.17*cos(t*PI/4),z+.37];
      tube(p(j),p(j+1),.034,.034,gold,'metal',5,false);
    }
  }
}

export function gate(m) {
  const {box,tube,lod}=m;
  // Flanking walls are slightly battered at the foot and recessed behind the timber portal.
  for(const s of opposite) {
    const x=7.8*s;
    box(x,2.89,0,9.6,5.78,5.9,0x8a8378,'ashlar');
    box(x,.39,0,9.74,.78,6.24,0x78797a,'ashlar');
    box(x,.85,0,9.8,.17,6.27,0xb7b3a7,'rock');
    box(x,5.57,0,9.81,.25,6.22,0x7b8285,'rock');
    box(x,5.86,0,9.93,.24,6.27,0xc5bba3,'rock');
    for(let i=0;i<5;i++) {
      const px=s*(4.5+i*1.8);
      box(px,6.37,2.81,1.08,.87,.54,stone,'ashlar');
      if(lod(1,1,0)) box(px,6.79,2.81,1.18,.13,.67,0x787775,'rock');
    }
    for(const k of [3.07,4.13]) {
      const px=s*k;
      box(px,2.9,3.07,.57,5.8,.67,dark);
      tube([px,0,3.44],[px,5.81,3.44],.32,.266,red,'wood',lod(10,8,6));
      box(px,.391,3.32,.79,.78,.94,stone,'rock');
      box(px,4.97,3.39,.96,.34,1.3,jade);
      box(px,5.21,3.53,1.18,.18,1.5,gold,'metal');
    }
    if(lod(1,1,0)) {
      for(const px of [5.36,10.62]) box(s*px,2.95,2.99,.48,5.4,.35,shade(stone,.91),'ashlar');
    }
  }
  box(0,5.4,.09,7,1.23,5.9,dark);
  doors(m,5.81,4.84,2.55,false);
  box(0,5.42,3.48,9.1,.54,.79,red);
  box(0,5.41,3.92,3.84,.93,.17,gold,'metal');
  box(0,5.41,4.04,3.66,.79,.14,ink);
  for(const x of [-1.12,0,1.12]) tube([x,5.4,4.11],[x,5.4,4.155],.31,.269,gold,'metal',4);
  hall(m,0,5.98,0,14,5.35,3.3,7);
  roof(m,0,9.27,0,19.1,8.5,2.14);
  hall(m,0,10.55,0,10.56,4.43,2.31,5);
  roof(m,0,12.84,0,15.28,7.46,2.35);
}

export function wall(m) {
  const {box,lod}=m;
  box(0,2.48,0,12.7,4.96,2.61,0x948778,'ashlar');
  box(0,.43,0,12.79,.86,2.97,0x868478,'ashlar');
  box(0,4.72,0,12.79,.21,2.86,0x7d7465,'rock');
  box(0,4.94,0,12.79,.25,2.96,stone,'rock');
  for(let i=-3;i<4;i++) {
    box(i*1.81,5.5,0,1.15,.93,1.81,0x948e81,'ashlar');
    if(lod(1,1,0)) box(i*1.81,5.96,0,1.27,.14,1.96,slate,'rock');
  }
  if(lod(1,1,0)) for(const s of opposite) for(const k of opposite)
    box(s*4.45,2.61,k*1.36,.65,4.59,.43,0xa99c85,'ashlar');
}

export function gatehouse(m) {
  const {box,orient,lod}=m;
  for(const s of opposite) {
    const x=s*4.43;
    box(x,2.86,0,3.89,5.72,3.35,stone,'ashlar');
    box(x,.44,0,3.99,.88,3.56,0x77716a,'ashlar');
    box(x,5.49,0,4.14,.43,3.65,dark);
    for(const k of opposite) box(x+k*1.65,2.93,1.71,.33,5.51,.35,dark);
    hall(m,x,5.69,0,3.16,2.91,2.02,2);
    roof(m,x,7.67,0,5.25,4.42,1.65,slate,false);
    if(lod(1,1,0)) for(const j of opposite) box(x+j*.54,3.85,1.71,.22,.89,.14,ink);
  }
  doors(m,5,4.48,.83,false);
  box(0,4.75,0,5.44,.64,3.61,red);
  box(0,5.13,0,5.57,.17,3.8,slate);
  for(const s of opposite) {
    for(let j=-2;j<=2;j++) box(j,5.67,s*1.6,.14,1.06,.14,red);
    box(0,5.99,s*1.6,5.77,.13,.16,red);
  }
  orient(-PI/2);
}

export function watchtower(m) {
  const {box,tube,lod}=m;
  for(const s of opposite) for(const k of opposite) {
    box(1.45*s,3.01,1.45*k,.31,6.02,.31,dark);
    box(1.45*s,.31,1.45*k,.56,.62,.56,stone,'rock');
    tube([1.45*s,.81,1.45*k],[-1.45*s,5.41,1.45*k],.102,.111,wood,'wood',5,false);
    tube([1.45*s,.81,1.45*k],[1.45*s,5.41,-1.45*k],.102,.111,wood,'wood',5,false);
    if(lod(1,1,0)) box(1.45*s,5.58,1.45*k,.48,.27,.48,red);
  }
  box(0,5.93,0,4.08,.42,4.08,wood);
  hall(m,0,6.11,0,3.19,3.19,2.44,2,true);
  for(const s of opposite) {
    box(0,6.69,s*1.63,3.27,1.01,.16,wood);
    box(s*1.63,6.69,0,.16,1.01,3.27,wood);
    box(0,7.17,s*1.63,3.49,.18,.25,red);
    box(s*1.63,7.17,0,.25,.18,3.49,red);
  }
  roof(m,0,8.47,0,5.59,5.59,1.88,slate,false);
}

export function palace(m) {
  const {box,tube,lod}=m;
  box(0,1.05,-1.7,32.3,2.1,10.3,cream,'ashlar');
  box(0,2.22,-1.7,32.6,.24,10.5,0xffeed0,'rock');
  for(let i=0;i<11;i++) box(0,(11-i)*.106,3.65+.416*i,8,(11-i)*.212,.45,cream,'rock');
  for(const side of opposite) {
    tube([4.12*side,2.36,3.41],[4.12*side,.21,8.04],.24,.24,cream,'rock',6);
    for(let i=0;i<9;i++) {
      const x=side*(4.69+1.4*i);
      box(x,2.96,3.44,.27,1.45,.29,cream,'rock');
      if(lod(1,1,0)) tube([x,3.64,3.44],[x,3.94,3.44],.243,.096,gold,'metal',8);
    }
    box(side*10.26,3.41,3.44,11.42,.152,.18,cream,'rock');
    box(side*10.26,2.77,3.44,11.35,.57,.15,stone,'fret');
  }
  hall(m,0,2.32,-1.7,25.57,8.95,6.56,9);
  const start=m.pos.length;
  doors(m,5.7,5.86,3.05,true);
  for(let i=start+1;i<m.pos.length;i+=3)m.pos[i]+=2.32;
  roof(m,0,8.96,-1.7,33.82,13.01,3.96,0x595858);
  hall(m,0,11.91,-1.7,21.75,6.63,2.86,9);
  roof(m,0,14.76,-1.7,28.51,11.38,4.21,0x626363);
}

export function pavilion(m) {
  const {box,tube,lod}=m;
  box(0,.2,0,5.72,.4,5.72,stone,'ashlar');
  hall(m,0,.39,0,4.65,4.65,3.88,2,true);
  for(let k=0;k<4;k++) {
    const a=k*PI/2, s=sin(a), c=cos(a);
    for(const j of opposite) {
      const pos=(x,y,z)=>[x*c+z*s,y,z*c-x*s];
      const x=j*1.79;
      box(...pos(x,.92,2.39),1.12,.63,.12,jade,'fret',a);
      box(...pos(x,1.32,2.39),1.32,.17,.19,red,'wood',a);
      box(...pos(j*1.18,1.01,2.39),.15,1.06,.15,red);
      if(lod(1,1,0)) tube(pos(j*2.24,3.38,2.36),pos(j*1.44,3.98,2.36),.119,.119,red,'wood',6);
    }
  }
  roof(m,0,4.27,0,7.43,7.43,2.78);
  m.lathe(0,7.03,0,[[0,.19],[.21,.29],[.54,.036]],gold);
}

export function beacon(m) {
  const {box,tube,patch}=m;
  for(let i=0;i<4;i++) {
    const a=i*PI/2;
    patch(3,2,(u,v)=>[(3.3-1.23*v)*((2*u-1)*cos(a)+sin(a)),7.9*v,
      (3.3-1.23*v)*(cos(a)-(2*u-1)*sin(a))],0xae9b81,'ashlar');
    box(2.33*sin(a),8.5,2.33*cos(a),4.8,1.04,.41,stone,'ashlar',a);
    box(2.33*sin(a),9.04,2.33*cos(a),5,.14,.54,cream,'rock',a);
  }
  box(0,7.97,0,5.38,.42,5.38,dark);
  box(0,.55,0,6.78,1.1,6.78,stone,'ashlar');
  tube([0,8.12,0],[0,9.68,0],1.07,1.61,ink,'metal',12);
  tube([0,9.61,0],[0,9.91,0],1.67,1.67,gold,'metal',12);
  for(let i=-2;i<=2;i++) m.oval(i*.49,10,0,.48,.74-.11*abs(i),.7,0xf77327,'linen');
}
