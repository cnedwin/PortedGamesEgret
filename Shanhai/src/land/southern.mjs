import {OLD_LANE,PASSAGE} from '../sim/city-map.mjs';
import {TAU} from './batch.mjs';
import {arch,brass,cliff,coal,flame,frontier,halo,ice,sheet} from './frontier.mjs';
import {faultFan,scorchedRoad,streamBed,sunBird,tideWings,trestle} from './southern-trails.mjs';

const intact=s=>!s.drained,opened=s=>!!s.drained;

// Zhang'e. The orange quartz of the tuning stones shatters when the eastern
// gate drops. Their footings stay in place as a landmark on the return trip.
function resonator(ctx,x,z,s){
  const {b,conditional}=ctx;
  b.column(0x482f2b,x,-.43,z,1.36*s,2.74,1.08*s,7);
  b.column(brass,x,1.01,z,1.17*s,.29,.97*s,7);
  conditional(intact,(stone,air)=>{
    for(const side of [-1,1]){
      const X=x+side*.72*s;
      stone.column(0x6b3e2c,X,1+1.38*s,z,.41*s,2.86*s,.17*s,5);
      stone.column(brass,X,1+2.59*s,z,.29*s,.18*s,.26*s,5);
    }
    arch(stone,x,z,1+1.56*s,.76*s,brass,.13*s);
    stone.column(flame,x,1+1.89*s,z,.32*s,.71*s,.02*s,5);
    stone.column(flame,x,1+1.19*s,z,.026*s,.71*s,.32*s,5);
    halo(air,x,1+1.56*s,z+.22,1.47*s);
  },'Echo stone');
  conditional(opened,stone=>{
    for(let j=0;j<7;j++){
      const angle=TAU*j/7,dx=Math.cos(angle)*s,dz=Math.sin(angle)*s;
      stone.bar(j%2?0x59342e:brass,[x+.36*dx,1.02,z+.36*dz],[x+dx,1.23+.31*Math.sin(j),z+dz],.37*s);
    }
  },'Split quartz');
}

// Sandstone erodes at different rates within a single bedding plane.
// Keep the seams continuous around each bluff, varying their pitch by bluff.
function bluff({b,rng,low},x,z,h,w){
  const angle=rng()*TAU,shift=(rng()-.5)*.31,tilt=(rng()-.5)*1.17;
  const sides=low?7:10;
  const rim=Array.from({length:sides},(_,j)=>{
    const a=angle+j*TAU/sides,d=.79+.21*rng();
    return [Math.cos(a)*d,Math.sin(a)*d];
  });
  let last;
  for(const [height,size,tone] of [
    [0,1.02],[.47,.86,0x733322],[.52,.91,0xb36130],[.71,.77,0x984321],
    [.73,.81,0xe2964c],[.87,.75,0x672922],[.92,.87,0xa64324],
    [.97,.86,0xe28547],[1,.76,0xffb668]
  ]){
    if(low&&(height===.47||height===.87||height===.97))continue;
    const ring=rim.map(([u,v])=>[x+w*(size*u+shift*height),
      -2.35+(h+2.35)*height+(u+.23*v)*tilt,z+w*size*v]);
    if(last)b.band(tone,last,ring);
    last=ring;
  }
  b.face(0xbf6735,last.reverse(),null,[0,1,0]);
}

function gorge(ctx){
  const {b,fx,room:{x,z,r},rng,open,i,low}=ctx;
  if(i===5||i===3||i===0)faultFan(ctx);
  for(let j=0;j<11;j++){
    const a=TAU*(j+.24*rng())/11,X=x+Math.cos(a)*(r+3.33),Z=z+Math.sin(a)*(r+3.33);
    if(!open(X,Z,2.9))continue;
    const h=(Z>z?1.36:6.9)*(.52+.9*rng());
    bluff(ctx,X,Z,h,2.64);
    for(let k=0;k<(low?1:3);k++){
      const u=X+1.76*Math.cos(k*2.3),v=Z+1.76*Math.sin(k*2.3);
      b.column(k%2?0xac542e:0x803a27,u,h*.24-.93,v,1.14,h*.48+1.86,.74,6,a);
    }
    if(Z<z&&j%2===0){
      const mast=[X,h+2.89,Z];
      b.bar(coal,[X,h-.16,Z],mast,.11);
      b.face(0xb5291b,[mast,[X-2.57,h+2.26,Z+.57],[X-2.1,h+1.78,Z+.52],[X,h+2.14,Z]]);
    }
  }
  // Split slabs and little clusters of faceted quartz along the inner scarp.
  const n=low?12:23;
  for(let k=0;k<n;k++){
    const a=(k+rng()*.6)*TAU/n,c=Math.cos(a),s=Math.sin(a),X=x+c*(r+.96),Z=z+s*(r+.96);
    if(!open(X,Z,.86))continue;
    const h=.38+(s>0?.48:2.31)*rng();
    b.column(0x7d3924,X,h*.5-.84,Z,.97,h+1.68,.79,6,a);
    b.column(0xc86e39,X,h-.071,Z,.82,.22,.65,6,a);
    for(let j=-1;j<=1;j++){
      const m=h*(j?.43:.71);
      b.column(j?0xc57838:0xefa851,X-c*.59-s*.31*j,m*.5,Z-s*.59+c*.31*j,.22,m,.037,4,a);
    }
    if(!low)for(let j=0;j<3;j++){
      const d=.98+rng()*.59,u=(rng()-.5)*2.3,t=.05+rng()*.16;
      b.column(j%2?0xc38246:0x713523,X-c*d-s*u,.007,Z-s*d+c*u,t,t*.57,t*.71,4,a+u);
    }
  }
  for(const sign of [-1,1]){
    const X=x+sign*.68*r,Z=z-r*.93;
    if(open(X,Z,1.06))resonator(ctx,X,Z,i===5?1.77:1.08);
  }
  if(i===5){
    // A natural arch with a narrow slit through the centre. The five
    // hanging vanes mark the skyline even from the approach to the arena.
    const Z=z-r-2.56;
    for(const side of [-1,1])bluff(ctx,x+4.52*side,Z,5.4,2.42);
    for(let j=-2;j<=2;j++){
      const X=x+j*1.67,Y=4.84-j*j*.17;
      b.column(0x733728,X,Y,Z,1.18,1.56,1.33,6,.16*j);
      b.column(0xc87a4e,X,Y+.85,Z,1.34,.36,1.07,6,.16*j);
      b.bar(brass,[X,Y+.44,Z+1.31],[X,Y-1.32,Z+1.31],.062);
      b.face(0xa52c1d,[[X-.37,Y+.38,Z+1.34],[X+.37,Y+.38,Z+1.34],
        [X+.25,Y-1.56,Z+1.57],[X-.56,Y-2.15,Z+1.67]]);
      b.column(flame,X,Y-1.86,Z+1.63,.11,.41,.026,4);
      halo(fx,X,Y-1.89,Z+1.72,.81);
    }
  }
  if(i===5||i===0||i===3){
    // Five tapering trails along the ridge anticipate Zheng's five tails.
    const span=i===5?1.62:.92;
    for(const sign of [-1,1]){
      const X=x+sign*.65*r,Z=z-r*.77;
      if(!open(X,Z,.62))continue;
      for(let k=0;k<5;k++){
        let a=[X,0,Z];
        for(let j=1;j<=7;j++){
          const u=j/7,point=[X+sign*span*(k*.79*u+1.58*Math.sin(3.17*u)),span*(6.81-k*.76)*u,Z-.54*k*u];
          b.bar(j===6?brass:j===7?flame:0x7d4233,a,point,span*(.44-.32*u));
          a=point;
        }
        halo(fx,...a,.63*span);
      }
    }
  }
}

export const createGorge=frontier({
  chapter:4,name:'Zhange',water:'Saffron dust',fog:[.207,.087,.053],
  sky:0xd4c4b6,bounce:0xa54c35,key:0xffd094,fill:0x8cafff,
  floor:0x955a44,dais:0x815043,path:0x694234,base:0x4c302c,trim:brass,gem:flame,lane:trestle,scenery:gorge
});

function rampart(ctx,x,z,s,burn){
  const {b,fx,rng,low}=ctx;
  const pos=(dx,y,dz)=>[x+dx*s,y*s,z+dz*s];
  b.column(0x47333a,x,1.31*s-.86,z,1.81*s,2.62*s+1.72,1.38*s,4,TAU/8);
  for(let k=0;k<5;k++){
    const u=(k%2?-.41:.41)*.14;
    for(let j=-1;j<=1;j++){
      const X=.71*j+u,Y=.31+.48*k,Z=1.24-.041*k;
      b.face(k%2?0x49353a:0x594044,[pos(X-.34,Y-.23,Z),pos(X+.34,Y-.23,Z),
        pos(X+.34,Y+.23,Z),pos(X-.34,Y+.23,Z)]);
    }
  }
  b.block(0x372431,...pos(0,2.59,0),2.73*s,.28*s,2.73*s);
  for(const sign of [-1,1]){
    const X=sign*.88;
    b.bar(0x793530,pos(X,2.67,.78),pos(X,4.17,.78),.21*s);
    b.bar(brass,pos(X,3.88,.78),pos(X,4.04,.78),.31*s);
    b.block(flame,...pos(X*.47,3.21,.52),.51*s,.94*s,.37*s);
    for(let j=-1;j<=1;j++)b.bar(coal,pos(X*.47+.16*j,2.73,.73),pos(X*.47+.16*j,3.73,.73),.043*s);
  }
  b.block(0x602d31,...pos(0,3.91,0),2.76*s,.28*s,2.43*s);
  for(const side of [-1,1]){
    const n=low?3:5;
    const roof=(j,f)=>{
      const a=j/n;
      return pos(1.69*a,4.03+.96*f*f+.48*a**4,1.61*side*(1-f));
    };
    for(let j=-n;j<n;j++){
      for(const u of [0,.5])b.face(0x38313c,[roof(j,u),roof(j+1,u),roof(j+1,u+.5),roof(j,u+.5)]);
      b.bar(brass,roof(j,0),roof(j+1,0),.064*s);
      if(!low)b.bar(0x5b4850,roof(j,0),roof(j,1),.054*s);
    }
  }
  if(burn){
    for(let k=0;k<4;k++)sheet(fx,5,...pos(1.86*rng()-.93,3.64,.26),1.51*s,(2.34+1.84*rng())*s,rng());
    halo(fx,...pos(0,4.12,.71),2.02*s);
  }
}

// Both fire lanes are built once. The real graph, map legend, path finder
// and these two curtains all read the same switch without a visual delay.
function burnLane(ctx,lane){
  scorchedRoad(ctx,lane);
  const {pair,start,end,at,dx,dz}=lane;
  if(pair!==PASSAGE&&pair!==OLD_LANE)return;
  ctx.conditional(pair===PASSAGE?intact:opened,(b,fx)=>{
    for(const u of [start+.65,end-.65]){
      for(let j=0;j<5;j++){
        const a=at(u-.18,j*1.26-2.48,.02);
        sheet(fx,5,...a,2.32,2.81+.61*Math.sin(j),.17*j,Math.atan2(-dx,dz));
        halo(fx,...a,1.29);
      }
      for(const v of [-1,1])b.bar(0x40262a,at(u,-2.93,.62+v*.51),at(u,2.93,.62-v*.51),.23);
    }
    for(let j=0;j<7;j++)sheet(fx,5,...at(start+(end-start)*j/7,1.96*Math.sin(j*2.42),.01),1.91,2.63,.33*j);
  },'Firebreak');
}

function city(ctx){
  const {b,fx,room:{x,z,r},open,rng,i,low}=ctx;
  if(i===5||i===3||i===0)sunBird(ctx);
  // The palace survives as broken wall courses above a slow lava channel.
  // Brick shards trail onto the paving, with no tall debris on the route.
  const n=Math.round(4*r);
  for(let j=0;j<n;j++){
    const a=j*TAU/n,c=Math.cos(a),s=Math.sin(a),X=x+c*(r+.82),Z=z+s*(r+.82);
    if(!open(X,Z,.72))continue;
    const at=(d,u,y)=>[X-c*d-s*u,y,Z-s*d+c*u];
    const h=.17+rng()**2*(s>0?.46:1.21);
    b.block(0x4b3031,...at(0,0,h*.5-.92),1.21,h+1.84,1.67,-a);
    if(j%5===1){
      b.block(flame,...at(.63,0,h*.51),.08,h*.75,.21,-a);
      sheet(fx,5,...at(.46,0,h-.22),1.82,1.42+rng()*1.03,rng());
    }else{
      b.face(0x83503d,[at(.65,-.78,h-.11),at(.65,.78,h-.11),at(.65,.78,h),at(.65,-.78,h)]);
      b.face(0x73423d,[at(.65,-.78,h+.008),at(.65,.78,h+.008),at(-.65,.78,h+.008),at(-.65,-.78,h+.008)]);
    }
    if(low||j%3)continue;
    for(let k=0;k<3;k++){
      const d=.9+1.26*rng(),u=1.81*rng()-.93;
      b.block(k%2?0x69414a:0x3b2a32,...at(d,u,.023),.21,.113,.29+.36*rng(),a+u);
    }
  }
  for(const side of [-1,1]){
    const X=x+side*r*.76,Z=z-r*.92;
    if(open(X,Z,1.82))rampart(ctx,X+.61*side,Z-.79,i===5?1.77:1.14,i%2===0||side===-1);
    const U=x+side*(r+1.38),V=z-.17*r;
    if(open(U,V,1.16)&&open(U,V-2.16,1.04)&&open(U,V+2.16,1.04)){
      b.block(0x4c3239,U,.07,V,1.99,3.45,4.41);
      b.block(0x7d4935,U,1.71,V,2.17,.16,4.67);
      for(let j=-2;j<=2;j++){
        b.block(0x5e4246,U,2.03,V+j*.91,1.87,.67,.58);
        if(j%2===0)sheet(fx,5,U,2.04,V+j,1.34,2.46,rng());
        if(!low)b.bar(j%2?brass:coal,[U-.78*side,1.9,V+j*.91],[U-.78*side,2.36,V+j*.91],.11);
      }
    }
  }
  if(i===5){
    const Z=z-r-1.51;
    // The flanking colonnades sit behind the boss like a broken city gate.
    for(const sign of [-1,1]){
      for(let j=0;j<3;j++){
        const X=x+sign*(5.18+j*1.47),height=4.2-j*.76,Z1=Z+j*.61;
        b.column(0x832c26,X,height*.5-.85,Z1,.53,height+1.7,.42,7);
        b.column(brass,X,height-.28,Z1,.55,.31,.78,7);
        b.block(coal,X,height+.11,Z1,1.93,.47,1.49,-sign*.29);
        b.block(0x8c4333,X,height+.39,Z1,1.89,.14,1.6,-sign*.29);
      }
    }
    arch(b,x,Z,4.81,4.36,brass,.45);
    arch(b,x,Z+.16,4.81,3.96,flame,.097);
    for(let k=0;k<19;k++){
      const a=k*TAU/19;
      const p=d=>[x+d*Math.cos(a),4.81+d*Math.sin(a),Z];
      b.bar(brass,p(4.36),p(5.67),.19);
      sheet(fx,5,...p(4.52),1.81,2.88,rng());
    }
  }
  if(i===8)for(const side of [-1,1]){
    const X=x+side*5.04,Z=z-9.74;
    b.column(coal,X,.72,Z,.89,4.72,.52,6);
    b.column(brass,X,3.17,Z,.59,.41,.94,6);
    ctx.conditional(intact,(_,air)=>sheet(air,5,X,3.2,Z,2.52,3.71),'Lit beacon');
  }
}

export const createCity=frontier({
  chapter:5,name:'Fentian',water:'Molten trenches',fog:[.126,.031,.032],
  sky:0xc2b1c9,bounce:0xda4a29,key:0xf4ad85,fill:0x9099ef,
  floor:0x574852,dais:0x65443c,path:0x674747,base:coal,trim:brass,gem:flame,lane:burnLane,scenery:city
});

// The front lip is the anchor. Place the rock face behind the spray so
// that a wide waterfall never crosses onto the hero's fighting plane.
function waterfall({b,fx,rng,low},x,z,h,w,divert){
  b.block(0x193a46,x,h*.5-.91,z-1.46,w*.95,h+1.82,1.94);
  for(const side of [-1,1]){
    const X=x+.48*side*w,d=Math.min(1.78,w*.29);
    const H=h*(1.04+.26*rng());
    if(divert&&!low)cliff(b,X,z-.67*d,d,H,0x325558,rng);
    else b.column(0x325558,X,H*.5-.89,z-.67*d,d,H+1.78,d*.64,6,X);
    if(!low)b.column(0x447469,X+.68*side,h*.33-.89,z-.41,d*.75,h*.66+1.78,d*.48,6,X+.38);
    b.column(0x54886a,X,h*.78,z-.62,d,.58,d*.91,5,X);
    b.column(0x4e7664,X,h*.33,z-.54,d*1.22,.38,d*1.13,5,X);
  }
  sheet(fx,4,x,-1.61,z,w,h+1.87,divert?1:0);
  if(!low){
    sheet(fx,6,x,-.88,z+.37,w,2.34,rng());
  }
  for(const side of [-1,1])halo(fx,x+side*.31*w,.19,z+.41,.84);
  if(divert){
    b.block(brass,x,h-.26,z,w,.27,.41);
    for(let j=0;j<6;j++)b.block(0x35656b,x,h-.39*j,z-.37,w*.61,.31,.36);
  }
}
function plume(b,x,z,h,sign){
  const tip=(a,v)=>[x+sign*h*(a+.11*v),h*(.45+a*a*.81+v),z-a*.46];
  b.column(0x2c595a,x,h*.23-.83,z,.71,.46*h+1.66,.49,6);
  for(let j=0;j<7;j++){
    const f=j/7;
    const a=tip(.01,.04*j),c=tip(.76-f*.46,.4*f+.096);
    b.face(j%2?0x6c9c89:0x487772,[a,c,tip(1.-f*.59,.46*f),tip(.28,.041*j)]);
    b.bar(j%3?brass:ice,a,c,.074);
  }
}
function falls(ctx){
  const {b,fx,room:{x,z,r},i,rng,open,low}=ctx;
  if(i===5||i===0||i===3)tideWings(ctx);
  // Irregular calf-high clumps. The stems rise outside the waterline,
  // and the two low rows of wet gravel extend onto the shallows.
  const n=Math.ceil(r*(low?.92:1.27));
  for(let k=0;k<n;k++){
    const a=TAU*(k+rng()*.91)/n,c=Math.cos(a),s=Math.sin(a),D=r+.59+rng()*.74;
    const X=x+c*D,Z=z+s*D;
    if(!open(X,Z,.55))continue;
    const h=.24+rng()*.28,w=.43+rng()*.54;
    b.column(0x407268,X,h*.5-.83,Z,1.24*w,h+1.66,.87*w,5,a);
    const tx=X-.23*c,tz=Z-.23*s;
    for(let j=0;j<(low?7:17);j++){
      const d=2.4*j,T=.29+rng()*.67,dx=Math.sin(d),dz=Math.cos(d);
      const q=.19*rng(),u=tx+dx*q,v=tz+dz*q;
      b.face([0x54864f,0x89b56e,0xc1ca71][j%3],[
        [u-.122*dz,h-.11,v+.122*dx],[u+.122*dz,h-.11,v-.122*dx],
        [u+dx*T*.64,h+T,v+dz*T*.64]]);
    }
    if(k%4===0){
      b.column(0x6d9571,tx,h+.43,tz,.034,1.03,.029,4);
      b.column(0xffdd96,tx,h+1.04,tz,.084,.42,.046,5);
      if(!low)halo(fx,tx,h+1.14,tz,.31);
    }
    if(!low)for(const j of [-1,1]){
      const d=.94+rng()*.84,w=.12+rng()*.42;
      b.column(j===1?0x759487:0x46726b,X-c*d-s*.61*j,.01,Z-s*d+c*.61*j,w,w*.38,.76*w,5,a+j);
    }
  }
  for(const side of [-1,1]){
    const X=x+side*(.73*r+1.04),Z=z-.94*r-.92;
    if((i<6||i%3===1||side===1)&&open(X,Z,3.19))waterfall(ctx,X,Z,5.16+3.46*rng(),4.26,false);
    const U=x+side*(r+1.86),V=z-.23*r;
    if(open(U,V,1.63)){
      if(!low&&i<6)cliff(b,U,V,1.81,1.73,0x386665,rng);
      else b.column(0x386665,U,-.11,V,1.76,3.63,1.05,7,V);
      if((i===5||i===8||i===13||i===18)&&open(U+side*3.71,V-.44,.24))plume(b,U,V,3.71,side);
    }
  }
  if(i===5||i===8){
    // The eastern road bends past the spillway, so its cascade sits west.
    const X=i===8?x-.82:x,Z=z-r-.89;
    waterfall(ctx,X,Z,9.79,i===5?12.44:4.09,true);
    for(const side of [-1,1])plume(b,X+side*(i===5?5.13:1.84),Z+.71,i===5?5.46:2.01,side);
  }
  if(i===0||i===5||i===3)for(const side of [-1,1])plume(b,x+side*.67*r,z-.87*r,3.84,side);
}
export const createFalls=frontier({
  chapter:6,name:'Chongwu',water:'The floodplain',fog:[.078,.158,.187],
  sky:0xd7ebff,bounce:0x406578,key:0xd0fcff,fill:0xffcc96,
  floor:0x4e6971,dais:0x46696a,path:0x4a6a69,base:0x29474f,trim:0x86a795,gem:ice,lane:streamBed,scenery:falls
});
