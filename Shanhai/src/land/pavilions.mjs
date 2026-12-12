// Pavilions use the same timbers and concave roof profiles at both scales.
// The curved ridge continues past the wall line to form upturned copper tips.
import {TAU} from './batch.mjs';

const stone=0x647775, ebon=0x251e20, russet=0x823827, cedar=0x492724;
const bronze=0xae8350, tile=0x274353, lip=0x476876, gold=0xdfb470;
const paper=[2.8,.71,.135], interior=[1.2,.31,.068];

export function roof(b,x,y,z,w,depth,h,detail=true) {
  const half=w*.5;
  for (let side=0;side<4;side++) {
    const right=side%2===1, sign=side<2?1:-1;
    const surface=(a,t,dy=0)=> {
      const u=right?sign:a,v=right?a:sign;
      const xx=u*half*(1-.73*t),zz=v*depth*.5*(1-.975*t);
      const arc=Math.pow(Math.abs(a),3)*(1-t)*.32;
      const lift=h*(.52*t+.48*t*t+arc)+dy;
      return [x+xx,y+lift,z+zz];
    };
    const pieces=detail?14:8;
    for(let j=0;j<pieces;j++){
      const a=j*2/pieces-1, d=(j+1)*2/pieces-1;
      const layers=detail?3:2;
      for(let k=0;k<layers;k++){
        const l=k/layers,t=(k+1)/layers;
        const pts=[surface(a,l),surface(d,l),surface(d,t),surface(a,t)];
        if((side===1||side===2)) pts.reverse();
        const slope=sign*h*(.52+.48*(l+t))/(right?w*.365:depth*.4875);
        const fy=1/Math.hypot(1,slope);
        b.face(j%2?tile:0x2f4a54,pts,undefined,right?[slope*fy,fy,0]:[0,fy,slope*fy]);
        if(detail && j%2===0) b.bar(lip,surface(a,l,.015*h),surface(a,t,.015*h),.035*h);
      }
      b.bar(ebon,surface(a,0,-.072*h),surface(d,0,-.072*h),h*.14,h*.18);
      b.bar(bronze,surface(a,0),surface(d,0),h*.052);
      if(detail) b.bar(cedar,surface(a,.04,-.21*h),surface(d,.04,-.21*h),h*.105);
    }
    const signA=right===true?-sign:sign;
    for(let i=0;i<4;i++)b.bar(bronze,surface(signA,i/4,.025*h),surface(signA,(i+1)/4,.025*h),.09*h);
    const a=surface(signA,0), tip=[a[0]+(a[0]-x)*.045,a[1]+.27*h,a[2]+(a[2]-z)*.045];
    b.bar(gold,a,tip,.061*h);
    b.column(gold,a[0],a[1]-.38*h,a[2],.068*h,.165*h,.035*h,5);
    b.column(cedar,a[0],a[1]-.2*h,a[2],.011*h,.31*h,.011*h,4);
  }
  b.block(lip,x,y+h,z,half*.72,.135*h,.14*h);
  b.block(bronze,x,y+h*1.08,z,half*.75,.032*h,.072*h);
}

export function tower(b,x,y,z,size,floors=3,detail=false,shore=false){
  const width=size*4.8;
  b.block(stone,x,y+.28*size,z,width*.72,size*.68,width*.72);
  b.block(ebon,x,y+.61*size,z,width*.83,size*.19,width*.83);
  y+=.68*size;
  for(let i=0;i<floors;i++) {
    const w=size*(1-.087*i), h=w*(i?1.21:1.48), d=w*1.33;
    b.block(cedar,x,y+h*.48,z,d*2,h,d*2);
    for(const axis of [-1,1]) {
      for(let j=-2;j<=2;j++) {
        const f=j*d*.38;
        const c=j===0?paper:interior;
        // The title camera never passes the towers. Their far windows
        // and mullions stay behind solid cedar even at the widest reveal.
        if(!shore||axis===1){
          b.block(c,x+f,y+h*.51,z+axis*d*1.008,d*.28,h*.56,d*.02);
          if(detail)b.block(ebon,x+f,y+h*.51,z+axis*d*1.03,d*.022,h*.62,d*.03);
        }
        if(!shore||x*axis<0){
          b.block(c,x+axis*d*1.008,y+h*.51,z+f,d*.02,h*.56,d*.28);
          if(detail)b.block(ebon,x+axis*d*1.03,y+h*.51,z+f,d*.03,h*.62,d*.022);
        }
      }
      for(let j=-1;j<=1;j++) {
        b.block(russet,x+j*d,y+h*.5,z+axis*d*1.087,d*.12,h*1.07,d*.13);
        b.block(russet,x+axis*d*1.087,y+h*.5,z+j*d,d*.13,h*1.07,d*.12);
        b.block(bronze,x+j*d,y+h*.88,z+axis*d*1.087,d*.29,h*.08,d*.175);
      }
      if(detail) {
        b.block(cedar,x,y+h*.56,z+axis*d*1.045,d*2,h*.035,d*.03);
        b.block(cedar,x+axis*d*1.045,y+h*.56,z,d*.03,h*.035,d*2);
      }
    }
    b.block(ebon,x,y+.95*h,z,d*2.72,h*.163,d*2.72);
    roof(b,x,y+h*1.13,z,w*5.41,w*4.48,w*1.24,detail);
    y+=h*1.04+w*.86;
  }
  b.column(gold,x,y+.71*size,z,.115*size,1.22*size,.02*size,6);
  for(let i=0;i<3;i++) b.column(bronze,x,y+(.38+i*.21)*size,z,(.275-.058*i)*size,.10*size,.055*size,6);
}

export function gate(b,x,z,scale,canopy){
  const s=scale;
  for(const side of [-1,1]){
    const px=x+3.27*s*side;
    b.block(stone,px,.37*s,z,1.18*s,.99*s,1.12*s);
    b.block(bronze,px,.9*s,z,1.04*s,.16*s,1.03*s);
    b.column(russet,px,2.69*s,z,.372*s,3.55*s,.328*s,10);
    for(const y of [1.02,1.34,3.78,4.03]){
      b.column(bronze,px,y*s,z,.404*s,.105*s,.41*s,10);
    }
    b.block(cedar,px,4.15*s,z,1.56*s,.28*s,1.26*s);
    // The roof slides out of view on approach. A recessed bronze boss
    // still presents a finished silhouette from the overhead camera.
    b.block(0x75563a,px,4.32*s,z,1.91*s,.13*s,1.39*s);
    b.block(tile,px,4.394*s,z,1.79*s,.046*s,1.27*s);
    b.column(bronze,px,4.464*s,z,.514*s,.109*s,.415*s,8,TAU/16);
    b.column(0x203139,px,4.512*s,z,.356*s,.064*s,.31*s,8,TAU/16);
    b.block(gold,px,4.551*s,z,.263*s,.033*s,.263*s,TAU/8);
    for(const dx of [-.73,.73]){
      b.block(bronze,px+dx*s,4.422*s,z,.067*s,.03*s,1.3*s);
    }
    b.bar(cedar,[px,3.04*s,z],[x+side*2.15*s,4.1*s,z],.2*s);
    b.bar(bronze,[px,3.35*s,z+.08*s],[x+side*2.45*s,4.12*s,z+.08*s],.08*s);
    lamp(b,px,3.13*s,z+.49*s,s*.83);
  }
  b=canopy;
  b.block(cedar,x,4.49*s,z,9.44*s,.54*s,1.5*s);
  b.block(bronze,x,4.28*s,z,9.65*s,.067*s,1.55*s);
  b.block(bronze,x,4.68*s,z,9.84*s,.04*s,1.57*s);
  for(let j=-10;j<=10;j++){
    const px=x+j*.414*s;
    b.block(0x33474c,px,4.51*s,z+.74*s,.24*s,.24*s,.14*s);
    b.block(bronze,px,4.51*s,z+.82*s,.1*s,.1*s,.05*s);
  }
  roof(b,x,4.96*s,z,10.08*s,3.9*s,1.59*s);
  b.block(bronze,x,4.43*s,z+.88*s,1.92*s,1.27*s,.09*s);
  b.block(0x122d37,x,4.43*s,z+.95*s,1.82*s,1.17*s,.09*s);
  for(let i=0;i<8;i++){
    const pos=k=>[x+Math.sin(TAU*k/8)*.46*s,(4.43+Math.cos(TAU*k/8)*.46)*s,z+1.015*s];
    b.bar(gold,pos(i),pos(i+1),.05*s);
  }
  for(const a of [-1,1]) {
    b.bar(gold,[x,4.43*s,z+1.03*s],[x+a*.23*s,(4.43+.078*a)*s,z+1.03*s],.08*s);
    b.bar(gold,[x+a*.23*s,(4.43+.078*a)*s,z+1.03*s],[x,(4.43-.31*a)*s,z+1.03*s],.08*s);
  }
}

export function lamp(b,x,y,z,s=1) {
  b.column(ebon,x,y+.43*s,z,.019*s,s*.51,.019*s,4);
  b.column(paper,x,y,z,.195*s,.42*s,.195*s,8);
  for(const i of [-1,1]){
    b.column(bronze,x,y+.224*s*i,z,.22*s,.058*s,.21*s,8);
    b.column(ebon,x,y+.163*s*i,z,.203*s,.015*s,.207*s,8);
  }
  if(s>1)for(let j=0;j<8;j++) {
    const a=j*TAU/8;
    b.column(ebon,x+.193*s*Math.cos(a),y,z+.193*s*Math.sin(a),.012*s,.416*s,.012*s,4);
  }
  b.column(russet,x,y-.394*s,z,.054*s,.34*s,.025*s,5);
}

export function brazier(b,x,z,s=1){
  b.block(0x415762,x,.18*s,z,1.06*s,.56*s,1.06*s,.12);
  b.block(0x806044,x,.46*s,z,1.01*s,.12*s,1.01*s,.12);
  b.column(stone,x,.72*s,z,.42*s,.56*s,.29*s);
  b.column(bronze,x,.97*s,z,.32*s,.066*s,.29*s);
  b.column(ebon,x,.61*s,z,.43*s,.088*s,.40*s);
  b.column(0x322d28,x,1.14*s,z,.19*s,.37*s,.56*s);
  b.column(bronze,x,1.32*s,z,.58*s,.075*s,.56*s);
  b.column(paper,x,1.39*s,z,.44*s,.10*s,.35*s);
  for (let j=0;j<5;j++){
    const u=Math.cos(j*TAU/5),v=Math.sin(j*TAU/5);
    b.column(bronze,x+u*.55*s,1.39*s,z+v*.55*s,.062*s,.33*s,.017*s,4);
    b.column(j%2?[3.61,.41,.027]:paper,x+u*.21*s,1.45*s,z+v*.21*s,.13*s,(.11+.07*(j%3))*s,.017*s,5);
  }
}

// A broken bronze standard. The two streamers catch a crosswind along the cliff.
export function standard(b,x,z,s,sign,cloth=0x8d3026){
  const p=(u,h,d=0)=>[x+u*s*sign,h*s,z+d*s];
  b.block(stone,x,.24*s,z,.85*s,.63*s,.82*s);
  b.column(ebon,x,2.62*s,z,.083*s,4.72*s,.052*s,8);
  b.column(gold,x,5.07*s,z,.14*s,.47*s,.004*s,5);
  for(const y of [.56,.79,2.28,3.82,4.69,4.85])
    b.column(bronze,x,y*s,z,.13*s,.083*s,.115*s,7);
  b.bar(gold,p(-.26,4.56),p(1.58,4.56),s*.085);
  const at=(u,v)=>p(.21+u*1.184+v*v*.37,4.52-(2.14+u*.43)*v,
    .036+.15*Math.sin(u*7.+v*5.)+.074*Math.cos(v*4.+u*4.));
  for(let j=0;j<7;j++){
    const a=j/7, c=(j+1)/7;
    for(let k=0;k<6;k++){
      const v=k/6;
      const tail=(k===5?Math.sin(j*52.68)*.095:0), e=(k+1)/6+tail;
      b.face(cloth,[at(a,v),at(c,v),at(c,e),at(a,e)]);
      if(!j||j===6)b.bar(bronze,at(a,v),at(a,e),.032*s);
    }
  }
  const f=(u,v)=>{
    const [x,y,z]=at(u,v);
    return [x,y,z+.063*s];
  };
  const glyph=[[.5,.21],[.77,.4],[.5,.59],[.23,.4],[.5,.21],[.51,.39],[.33,.4],[.56,.32],[.51,.49],[.63,.43]];
  for(let i=1;i<glyph.length;i++)b.bar(gold,f(...glyph[i-1]),f(...glyph[i]),.046*s);
}

// Paired spirals and fangs cut into a rain-darkened bronze mask.
export function mask(b,x,y,z,s){
  b.block(0x263a3b,x,y,z,1.14*s,.92*s,.07*s);
  for(const side of [-1,1]){
    const at=(a,h,d=.08)=>[x+side*a*s,y+h*s,z+s*d];
    b.bar(bronze,at(.04,.38),at(.61,.38),.063*s);
    b.bar(bronze,at(.51,.4),at(.53,-.44),.052*s);
    const line=[[.08,.15],[.48,.29],[.43,-.08],[.19,-.12],[.16,.06],[.28,.09]];
    for(let i=1;i<line.length;i++)b.bar(gold,at(...line[i-1]),at(...line[i]),.064*s);
    b.block([2.02,.39,.056],x+side*.307*s,y-.011*s,z+.095*s,.112*s,.09*s,.043*s);
    b.bar(bronze,at(.12,-.24),at(.44,-.21),.069*s);
    b.bar(bronze,at(.38,-.23),at(.3,-.44),.078*s);
    b.bar(gold,at(.08,.26),at(.04,-.24),.045*s);
  }
}

export function drums(b,x,z,s){
  for(const side of [-1,1]){
    const a=x+side*4.08*s;
    b.block(0x333c42,a,.31*s,z,1.98*s,.65*s,1.58*s);
    b.block(bronze,a,.63*s,z,1.97*s,.064*s,1.56*s);
    b.column(cedar,a,1.36*s,z,.82*s,1.47*s,.82*s,12);
    for(const y of [.79,1.93,1.02,1.68])b.column(gold,a,y*s,z,.85*s,.044*s,.85*s,12);
    b.column(0xd4b385,a,2.05*s,z,.78*s,.055*s,.78*s,12);
    mask(b,a,1.34*s,z+.83*s,.78*s);
  }
}
