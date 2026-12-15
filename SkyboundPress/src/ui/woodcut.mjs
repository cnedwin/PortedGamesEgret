// Native vector plates. Ornament is cut once in local coordinates and retained.
export const paper=0xfff1ce, ink=0x103438, jade=0x195352, cinnabar=0xae2c1a, gilt=0xe2b66b, muted=0x53706b;
export function box(g,x,y,w,h,c,a=1) { g.beginFill(c,a).drawRect(x,y,w,h).endFill(); }
export function dot(g,x,y,r,c,a=1) { g.beginFill(c,a).drawCircle(x,y,r).endFill(); }
export function polygon(g,pts) {
  g.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2) g.lineTo(pts[i],pts[i+1]);
  g.lineTo(pts[0],pts[1]).endFill();
}
export function stroke(g,pts,c,width=1,alpha=1) {
  g.lineStyle(width,c,alpha).moveTo(pts[0],pts[1]);
  for(let k=2;k<pts.length;k+=2) g.lineTo(pts[k],pts[k+1]);
  g.lineStyle(0);
}
export function lozenge(g,x,y,r,c,a=1) {
  g.beginFill(c,a);polygon(g,[x,y-r,x+r,y,x,y+r,x-r,y]);
}
export function gradient(g,x,y,w,h,stops,vertical=false) {
  g.beginLinearGradientFill(x,y,vertical?x:x+w,vertical?y+h:y,stops.map(([offset,color,alpha=1])=>({offset,color,alpha})));
}
function plate(g,w,h,gap,step=7,dy=0) {
  const l=gap,t=gap+dy,r=w-gap,b=h-gap+dy,d=step;
  polygon(g,[l+d,t,r-d,t,r-d,t+d*.5,r-d*.5,t+d*.5,r-d*.5,t+d,r,t+d,r,b-d,
    r-d*.5,b-d,r-d*.5,b-d*.5,r-d,b-d*.5,r-d,b,l+d,b,l+d,b-d*.5,l+d*.5,b-d*.5,
    l+d*.5,b-d,l,b-d,l,t+d,l+d*.5,t+d,l+d*.5,t+d*.5,l+d,t+d*.5]);
}
export function cloud(g,x,y,scale,color,alpha=1) {
  const path=[-29,7,24,7,29,4,28,-1,24,-4,18,-4,13,0,14,3,20,3,22,1];
  const outer=[-17,3,-5,3,1,-1,2,-7,-3,-13,-9,-14,-16,-10,-19,-5,-25,-6,-29,-2];
  for(const p of [path,outer])stroke(g,p.map((v,i)=>(i%2?y:x)+scale*v),color,2*scale,alpha);
  stroke(g,[x-12*scale,y-3*scale,x-8*scale,y-6*scale,x-5*scale,y-4*scale],color,1.7*scale,alpha);
}
export function face(g,w,h,{primary=false,flat=false,locked=false,focused=false,held=false,hover=false}={}) {
  g.clear();
  const hot=focused;
  if(hot) {
    g.beginFill(cinnabar,.85);plate(g,w,h,-4,8);
    g.beginFill(0xffdf89);plate(g,w,h,-3,8);
  }
  const top=locked?0x637a71:primary?0xe34525:hover?0x548980:flat?0x47776b:0x285b58;
  const base=locked?0x586b64:primary?0x9d1e15:hover?0x1f5255:flat?0x264d4d:0x0d3238;
  g.beginFill(0x142327,.65);plate(g,w,h,0,8,3);
  g.beginFill(hot?0xfff0c2:0xd6ab63);plate(g,w,h,0,8);
  gradient(g,0,0,w,h,[[0,held?base:top],[1,held?top:base]],true);plate(g,w,h,1.5,7);
  if(primary) {
    g.beginFill(0xffcc7a,.68);plate(g,w,h,5,8);
    gradient(g,0,0,w,h,[[0,held?base:hover?0xed552c:0xd53b20],[1,held?top:0xb12b1b]],true);plate(g,w,h,6,7);
    for(let n=0;n<18;n++) {
      const x=10+(n*71)%(w*.62),y=9+(n*43)%(h-17);
      g.beginFill(n%2?0xffac70:0x8f1b12,.16);
      polygon(g,[x,y,x+25,y-.7,x+w*.22,y+.6,x+17,y+.5]);
    }
    for(const d of [-1,1]) {
      const x=w/2+d*(w/2-23);
      lozenge(g,x,h/2,4,gilt);
      stroke(g,[x-5*d,h/2-6,x-11*d,h/2,x-5*d,h/2+6],gilt,1.6);
    }
  }
}
export function sheet(g,w,h) {
  g.beginFill(0x0a252a,.35);plate(g,w,h,-6,10,4);
  g.beginFill(ink);plate(g,w,h,-3,9);
  g.beginFill(gilt);plate(g,w,h,-1,8);
  gradient(g,0,0,w,h,[[0,0xe9c994],[.035,0xf8e7bd],[.43,0xfff6df],[.98,0xf5e1b6],[1,0xe3bf82]],true);
  plate(g,w,h,1,8);
  for(const k of [9,13])g.lineStyle(k===9?1.5:.8,0x8d622f,.82).drawRect(k,k,w-2*k,h-2*k).lineStyle(0);
  for(const x of [11,w-11])for(const y of [11,h-11])lozenge(g,x,y,5,0x9e6a2f);
}
export function emblem(g,kind,x,y,c) {
  if(kind==='book') {
    for(const s of [-1,1]) {
      stroke(g,[x,y+9,x+5*s,y+6,x+12*s,y+6,x+12*s,y-8,x+5*s,y-8,x,y-5,x,y+9],c,1.8);
      stroke(g,[x+4*s,y-2,x+9*s,y-3],c,1.3);
    }
  } else if(kind==='settings') {
    const pts=[];
    for(let i=0;i<=32;i++){
      const a=i*Math.PI/16, r=i%4<2?11.8:8.9;
      pts.push(x+Math.cos(a)*r,y+Math.sin(a)*r);
    }
    stroke(g,pts,c,1.7);
    g.lineStyle(1.8,c).drawCircle(x,y,3.6).lineStyle(0);
  } else if(kind==='pause') {
    for(const d of [-1,1])box(g,x+5*d-2.2,y-9,4.4,18,c);
  } else if(kind==='lock') {
    g.lineStyle(1.7,c).drawCircle(x,y-3,4.5).lineStyle(0);
    box(g,x-7,y-2,14,10,c);
    dot(g,x,y+2,1.5,muted);
  }
}
export function board(g,w,h) {
  g.beginFill(ink,.91);plate(g,w,h,0,6);
  for(const y of [2,h-3])box(g,9,y,w-18,.9,gilt,.74);
}
