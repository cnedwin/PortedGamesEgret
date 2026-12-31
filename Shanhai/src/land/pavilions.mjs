// Pavilions use the same timbers and concave roof profiles at both scales.
// The curved ridge continues past the wall line to form upturned copper tips.
import {TAU} from './batch.mjs';

const stone=0x647775, ebon=0x251e20, russet=0x823827, cedar=0x492724;
const bronze=0xae8350, tile=0x274353, lip=0x476876, gold=0xdfb470;
const paper=[2.8,.71,.135], interior=[1.2,.31,.068];
const glaze=[0x385664,0x2c4757,0x324e60,0x274353], patina=0x396565;

export function roof(b,x,y,z,w,depth,h,detail=true) {
  const half=w*.5;
  for (let side=0;side<4;side++) {
    const right=side%2===1, sign=side<2?1:-1;
    const surface=(a,t,dy=0)=> {
      const u=right?sign:a,v=right?a:sign;
      const xx=u*half*(1-.73*t),zz=v*depth*.5*(1-.975*t);
      const arc=Math.pow(Math.abs(a),3.5)*(1-t)*.39;
      const lift=h*(.43*t+.57*t*t+arc)+dy;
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
        // Let the actual curved tile faces turn the moonlight at the hips.
        b.face(glaze[(j+side+2*k)%4],pts);
        if(detail && j%2===0) b.bar(lip,surface(a,l,.015*h),surface(a,t,.015*h),.035*h);
      }
      // Share the eave profile at each tile joint. The underside is visible
      // from the shore, while the chase camera sees the copper drip edge.
      const fascia=(color,l,t,back=0)=>{
        const row=[surface(a,back,l*h),surface(d,back,l*h),surface(d,0,t*h),surface(a,0,t*h)];
        if(side===1||side===2)row.reverse();
        b.face(color,row);
      };
      fascia(cedar,-.37,-.16,.21);
      fascia(ebon,-.16,-.062);
      fascia(j%2?bronze:gold,-.062,0);
      if(detail) {
        b.bar(j%2?russet:cedar,surface(a,0,-.157*h),surface(a,.18,-.408*h),h*.086);
        if(!(j%2))b.block(bronze,...surface(a,0,-.135*h),h*.069,h*.077,h*.068);
      }
    }
    const signA=right===true?-sign:sign;
    for(let i=0;i<4;i++)b.bar(bronze,surface(signA,i/4,.025*h),surface(signA,(i+1)/4,.025*h),.09*h);
    const a=surface(signA,0), horn=(d,v)=>[a[0]+(a[0]-x)*d,a[1]+v*h,a[2]+(a[2]-z)*d];
    b.bar(bronze,a,horn(.051,.093),.116*h);
    b.bar(gold,horn(.051,.093),horn(.068,.291),.069*h);
    b.column(bronze,a[0],a[1]-.37*h,a[2],.088*h,.14*h,.029*h,6);
    b.column(ebon,a[0],a[1]-.2*h,a[2],.014*h,.31*h,.014*h,4);
    if(detail)b.column(gold,a[0],a[1]-.463*h,a[2],.023*h,.063*h,.037*h,5);
  }
  b.block(lip,x,y+h,z,half*.72,.135*h,.14*h);
  b.block(bronze,x,y+h*1.08,z,half*.75,.032*h,.072*h);
  for(const side of [-1,1]){
    const end=x+half*.35*side;
    b.bar(patina,[end,y+h,z],[end+side*.17*h,y+1.21*h,z],.127*h);
    b.bar(gold,[end+side*.17*h,y+1.21*h,z],[end+side*.107*h,y+1.32*h,z],.063*h);
  }
}

// Each window sits on an opaque wall. Only the front faces of its paper,
// transom and lattice are needed, even when the whole tower can be circled.
function windowBay(b,x,y,z,side,alongX,f,d,h,j,floor,detail){
  const at=(a,t,depth)=>{
    const p=f+a*d,q=side*d*depth;
    return [x+(alongX?p:q),y+t*h,z+(alongX?q:p)];
  };
  const pane=(color,l,r,bottom,top,depth)=>{
    const row=[at(l,bottom,depth),at(r,bottom,depth),at(r,top,depth),at(l,top,depth)];
    if((side<0)===alongX)row.reverse();
    b.face(color,row);
  };
  const glow=j===0?paper:(floor+j+side)%3?interior:[.58,.16,.054];
  pane(glow,-.143,.143,.218,.618,1.017);
  pane(interior,-.143,.143,.65,.791,1.017);
  if(detail){
    pane(ebon,-.012,.012,.218,.791,1.024);
    pane(bronze,-.158,.158,.18,.212,1.035);
  }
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
        // The title camera never passes the towers. Their far windows
        // and mullions stay behind solid cedar even at the widest reveal.
        if(!shore||axis===1)windowBay(b,x,y,z,axis,true,f,d,h,j,i,detail);
        if(!shore||x*axis<0)windowBay(b,x,y,z,axis,false,f,d,h,j,i,detail);
      }
      for(let j=-1;j<=1;j++) {
        b.block(russet,x+j*d,y+h*.5,z+axis*d*1.087,d*.12,h*1.07,d*.13);
        b.block(russet,x+axis*d*1.087,y+h*.5,z+j*d,d*.13,h*1.07,d*.12);
        // Outward arms carry the eave beyond the lacquered columns.
        b.block(bronze,x+j*d,y+h*.827,z+axis*d*1.087,d*.31,h*.09,d*.175);
        b.bar(patina,[x+j*d,y+h*.81,z+axis*d*1.09],[x+j*d,y+h*.97,z+axis*d*1.48],d*.132);
        b.bar(patina,[x+axis*d*1.09,y+h*.81,z+j*d],[x+axis*d*1.48,y+h*.97,z+j*d],d*.132);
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
  // Stepped cantilevers above the paired posts belong to the retracting
  // canopy. They disappear with it before the player crosses the gate.
  for(const side of [-1,1]){
    const px=x+side*3.27*s;
    b.block(patina,px,4.79*s,z,1.32*s,.17*s,1.95*s);
    b.block(russet,px,4.91*s,z,2.04*s,.15*s,2.19*s);
    for(const hand of [-1,1]){
      const end=px+hand*.68*s;
      b.bar(cedar,[px,4.28*s,z+.78*s],[end,4.85*s,z+1.11*s],.165*s);
      b.block(gold,end,4.86*s,z+1.11*s,.225*s,.132*s,.135*s);
      b.bar(patina,[end,4.87*s,z+1.04*s],[end+hand*.24*s,4.79*s,z+1.61*s],.122*s);
    }
  }
  for(let j=-10;j<=10;j++){
    if(Math.abs(j)<3)continue;
    const px=x+j*.414*s;
    b.block(patina,px,4.51*s,z+.74*s,.24*s,.24*s,.14*s);
    b.face(bronze,[[px-.085*s,4.51*s,z+.82*s],[px,4.421*s,z+.82*s],
      [px+.085*s,4.51*s,z+.82*s],[px,4.599*s,z+.82*s]]);
  }
  roof(b,x,4.96*s,z,10.08*s,3.9*s,1.59*s);
  b.block(bronze,x,4.43*s,z+.88*s,1.92*s,1.27*s,.09*s);
  b.block(0x122d37,x,4.43*s,z+.95*s,1.82*s,1.17*s,.09*s);
  // Inlaid stepped corners leave the original eight-sided seal legible.
  for(const a of [-1,1])for(const c of [-1,1]){
    const corner=(u,v)=>[x+a*u*s,(4.43+c*v)*s,z+1.009*s];
    b.bar(gold,corner(.48,.504),corner(.81,.504),.035*s);
    b.bar(gold,corner(.81,.504),corner(.81,.19),.035*s);
    b.bar(bronze,corner(.81,.305),corner(.637,.305),.057*s);
    b.bar(bronze,corner(.637,.305),corner(.637,.397),.057*s);
  }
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
  // Bellied silk shade. Folded ends are darker than the lit centre.
  const ring=(height,radius)=>Array.from({length:8},(_,j)=>{
    const a=j*TAU/8;
    return [x+radius*s*Math.cos(a),y+height*s,z+radius*s*Math.sin(a)];
  });
  const rings=[ring(-.215,.145),ring(-.112,.217),ring(.112,.217),ring(.215,.145)];
  for(let i=0;i<3;i++){
    b.band(i===1?paper:interior,rings[i],rings[i+1]);
  }
  for(const i of [-1,1]){
    b.column(bronze,x,y+.226*s*i,z,.166*s,.055*s,.167*s,8);
    if(s>1)b.band(ebon,ring(.106*i-.009,.221),ring(.106*i+.009,.221));
  }
  if(s>1)for(let j=0;j<8;j++){
    // A folded rib follows the shoulders as well as the straight waist.
    const a=j*TAU/8,c=Math.cos(a),d=Math.sin(a);
    const rib=(i,side)=>{
      const [u,v,w]=rings[i][j];
      return [u+s*(.003*c-.009*d*side),v,w+s*(.003*d+.009*c*side)];
    };
    for(let i=0;i<3;i++)b.face(ebon,[rib(i,-1),rib(i+1,-1),rib(i+1,1),rib(i,1)]);
  }
  b.column(gold,x,y-.286*s,z,.044*s,.067*s,.071*s,4);
  b.column(russet,x,y-.44*s,z,.065*s,.255*s,.018*s,5);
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
