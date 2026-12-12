// Vector ornament drawn on Egret's overlay, all measurements in logical pixels.
export const ink=0x071620,gold=0xe9bf78,pale=0xffedcd,cyan=0x78eee7,dim=0xb3c8c9,red=0xc44527;
export function line(g,c,w,a,...pts){
  g.lineStyle(w,c,a,{caps:'round',joints:'round'}).moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
  g.lineStyle(0);
}
export function poly(g,c,a,...pts){
  g.beginFill(c,a).moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
  g.endFill();
}
export function circle(g,x,y,r,c,a=1){if(r>0)g.beginFill(c,a).drawCircle(x,y,r).endFill()}
export function ring(g,x,y,r,c=gold,a=.9,w=1.2){
  g.lineStyle(w,c,a).drawCircle(x,y,r).lineStyle(0);
}
export function arc(g,x,y,r,t,c,a=1,w=3){
  if(t>0)g.lineStyle(w,c,a).drawArc(x,y,r,-Math.PI/2,Math.PI*(2*Math.min(.9999,t)-.5)).lineStyle(0);
}
export function rect(g,x,y,w,h,c,a=1){if(w>0&&h>0)g.beginFill(c,a).drawRect(x,y,w,h).endFill()}
export function diamond(g,x,y,r,c=gold,a=1){poly(g,c,a,x,y-r,x+r,y,x,y+r,x-r,y)}
export function plaque(g,x,y,w,h,primary=false){
  const path=d=>{const l=x-w/2+d,b=y+h/2-d,r=x+w/2-d,t=y-h/2+d,k=Math.min(11,h*.19);
    return [l+k,t,r-k,t,r,t+k,r,b-k,r-k,b,l+k,b,l,b-k,l,t+k,l+k,t]};
  poly(g,ink,.91,...path(-2));poly(g,primary?0x8a2d21:0x10242b,.94,...path(0));
  if(primary)poly(g,0xf57e38,.18,x-w/2+10,y-h/2+2,x+w/2-10,y-h/2+2,x+w/2-3,y-h/2+11,x+w/2-3,y-4,x-w/2+3,y+8,x-w/2+3,y-h/2+11);
  line(g,gold,1.55,primary?1:.62,...path(0));
  line(g,gold,.75,primary?.73:.26,...path(4));
  if(primary)for(const side of [-1,1]){diamond(g,x+side*w*.5,y,6);diamond(g,x+side*w*.5,y,3,ink)}
}
export function rule(g,x,y,w){
  for(const d of [-1,1]){
    line(g,gold,1,.7,x+8*d,y,x+w*d,y);
    diamond(g,x+d*(w-6),y,2.8);
    line(g,gold,.9,.44,x+d*13,y+3,x+d*27,y+3,x+d*30,y);
  }
  diamond(g,x,y,5);diamond(g,x,y,2,ink);
}
export function icon(g,type,x,y,r,c=pale){
  const path=(...a)=>a.map((p,i)=>(i%2?y:x)+p*r);
  const l=(...p)=>line(g,c,Math.max(1.55,r*.089),1,...path(...p));
  const f=(...p)=>poly(g,c,.97,...path(...p));
  switch(type){
    case 'attack':
      for(let i=0;i<4;i++){
        const a=-.78+i*.4,b=[-.61,-.86,-.9,-.74][i];
        f(a,b+.07,a+.12,b,a+.31,b+.04,a+.31,-.17,a+.18,-.1,a,-.16);
      }
      f(-.79,-.06,-.54,.04,.71,.01,.6,.42,.36,.68,-.36,.68,-.72,.33);
      f(-1,-.32,-.84,-.42,-.47,.1,.1,.09,-.03,.31,-.6,.34);
      l(-.35,.85,.36,.85);break;
    case 'dodge':
      for(const d of [-.45,.15]) f(d-.51,-.7,d+.48,0,d-.51,.7,d-.1,0);
      break;
    case 'skill':
      f(-.02,-1,.55,-1,.04,-.19,.64,-.23,-.43,1,-.11,.15,-.61,.22);
      l(-.45,-.72,-.86,0,-.55,.61);l(.71,-.53,.9,.03,.52,.56);break;
    case 'potion':
      l(-.33,-.85,.33,-.85,.2,-.4,.64,.1,.67,.4,.31,.82,-.31,.82,-.67,.4,-.64,.1,-.2,-.4,-.33,-.85);
      l(-.43,-.47,.39,-.47);f(-.49,.17,.49,.09,.5,.36,.25,.63,-.25,.63,-.5,.36);break;
    case 'pause': for(const d of [-.32,.32])rect(g,x+d*r-r*.1,y-r*.62,r*.2,r*1.24,c);break;
    case 'bag':l(-.77,-.45,.77,-.45,.77,.67,-.77,.67,-.77,-.45);l(-.39,-.45,-.26,-.81,.26,-.81,.39,-.45);
      l(-.74,-.18,0,.16,.74,-.18);diamond(g,x,y+r*.17,r*.16,c);break;
    case 'sound': case 'mute':
      f(-.9,-.25,-.53,-.25,-.05,-.7,-.05,.7,-.53,.25,-.9,.25);
      if(type==='sound'){l(.24,-.4,.43,0,.24,.4);l(.56,-.7,.85,0,.56,.7)}
      else{l(.31,-.22,.82,.25);l(.31,.25,.82,-.22)}break;
    case 'close':l(-.55,-.55,.55,.55);l(-.55,.55,.55,-.55);break;
    case 'compass': f(0,-1,.51,.62,0,.35,-.51,.62);break;
    case 'guide':l(0,-.49,-.8,-.75,-.8,.53,0,.76,.8,.53,.8,-.75,0,-.49,0,.76);break;
  }
}
