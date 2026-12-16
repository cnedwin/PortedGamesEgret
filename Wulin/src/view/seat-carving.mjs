// Decoration is baked into the existing joinery / silk batches. Use the
// local hall datum and keep the landing, steps and central light unobstructed.
import { BOX, ROD, SPIKE, TAPER, beam, mix, shade, grad } from './shapes.mjs';
import { BRONZE, STONE, PAINT, WOOD, SILK } from './craft.mjs';

const brass=0xcc9d52;
const sides=[-1,1];
const cold=0xd8bea1;

export function carvedStair(parts,lit,{id,level,front,platform,stone,wood,seal}){
  const dark=shade(stone,.52),cap=shade(stone,1.07);
  const bronze=id==='huashan'||id==='kunlun'?cold:brass;
  const band=mix(stone,seal,.54);
  const add=(shape,x,y,z,w,h,d,tint,mat=STONE,turn)=>parts.push([shape,[x,y,z],[w,h,d],tint,turn,mat]);
  const box=(...args)=>add(BOX,...args);
  const rail=(a,b,thickness,c,mat=STONE)=>{
    const p=beam(a,b,thickness,c,BOX);
    p[5]=mat;parts.push(p);
  };
  const topZ=front+.612, footZ=topZ+1.77;
  for(const s of sides){
    // Rusticated foundation. Shadows in the recessed blind panels are
    // baked for mobile, including the narrow occlusion below the coping.
    const z=front+.608;
    for(let i=0;i<3;i++){
      const x=s*(2.087+i*1.07);
      box(x,.623,z,1.042,.474,.069,grad(stone,.58,1));
      box(x,.638,z+.038,.889,.371,.055,band);
      box(x,.648,z+.068,.746,.231,.037,shade(stone,.88));
      box(x,.653,z+.105,.242,.242,.063,dark,STONE,[0,0,Math.PI/4]);
      box(x,.653,z+.139,.148,.148,.049,bronze,BRONZE,[0,0,Math.PI/4]);
    }
    // Ramped side rails replace the two solid square cheek walls.
    const x=s*1.377;
    rail([x,platform-.155,topZ],[x,.01,footZ],.342,dark);
    rail([x,platform+.043,topZ],[x,.172,footZ],.391,stone);
    if(level<2)continue;
    for(const t of [0,.5,1]){
      const rz=topZ+(footZ-topZ)*t, y=platform*(1-t)+.16*t;
      box(x,y+.24,rz,.194,.83,.194,grad(stone,.65,1.07));
      box(x,y+.213,rz,.274,.088,.263,band);
      box(x,y+.61,rz,.256,.088,.268,cap);
      add(TAPER,x,y+.719,rz,.133,.152,.133,bronze,BRONZE);
    }
    rail([x,platform+.47,topZ],[x,.63,footZ],.108,cap);
    rail([x,platform+.38,topZ],[x,.54,footZ],.057,band);
    // A pair of votive lights on the newel posts. They share the lamp
    // sheet and do not consume point lights.
    const px=s*1.385;
    const h=id==='tangmen' ? .392:.285;
    box(px,.966,footZ,.436,.104,.436,wood,WOOD);
    box(px,1.034,footZ,.454,.038,.454,bronze,BRONZE);
    lit.push([ROD,[px,1.056+h/2,footZ],[.173,h,.173],0xffdab2,null,SILK]);
    const y=1.056+h;
    for(const sign of sides)box(px+.154*sign,1.048+h/2,footZ+.099,.036,h,.044,wood,WOOD);
    box(px,y,footZ,.402,.055,.402,band);
    if(id==='kunlun'||id==='tangmen'||id==='caobang') {
      box(px,y+.052,footZ,.488,.071,.488,bronze,BRONZE);
      box(px,y+.157,footZ,.265,.152,.265,seal,WOOD);
    }else{
      add(SPIKE,px,y+.126,footZ,.35,.242,.35,seal,WOOD);
    }
    add(TAPER,px,y+.268,footZ,.067,.142,.067,bronze,BRONZE);
  }
}

// A tiered cap rail, painted timber aprons and a copper bell on each end.
// Lower ranks have the plate and braces but no suspended finials.
export function gallery(parts,{level,front,width,top,wood,seal,roof}){
  const add=(shape,x,y,z,w,h,d,tint,cell=WOOD,turn)=>parts.push([shape,[x,y,z],[w,h,d],tint,turn,cell]);
  const lintel=top-.224;
  const lacquer=shade(seal,1.15);
  for(const sign of sides){
    // Fretted spandrels above the entrance.
    for(let i=0;i<2;i++){
      const x=sign*(1.68+1.68*i);
      add(BOX,x,lintel-.045,front+.216,1.34,.332,.101,lacquer);
      add(BOX,x,lintel-.042,front+.277,1.285,.274,.043,0xf9e1b3,PAINT);
      add(BOX,x,lintel-.231,front+.252,1.374,.053,.157,brass,BRONZE);
    }
    if(level<4)continue;
    const end=sign*(width*.5+.776),z=front+1.04;
    const y=top-.4;
    // Bridge from a load-bearing post to the bell yoke instead of floating
    // under the eave on tall sweeping corners.
    const bracket=beam([sign*width*.5,top-.645,front],[end,top-.07,z],.12,wood,BOX);
    bracket[5]=WOOD;parts.push(bracket);
    add(BOX,sign*(width*.5+.4),top-.067,z,1.17,.128,.158,brass,BRONZE);
    add(ROD,end,y,z,.024,.684,.024,brass,BRONZE);
    add(TAPER,end,y-.382,z,.204,.31,.204,brass,BRONZE);
    add(ROD,end,y-.52,z,.233,.062,.233,brass,BRONZE);
    add(TAPER,end,y-.69,z,.066,.244,.066,seal);
    if(level<5)continue;
    // The upper gallery sits clear of the lower hip. Its bracket apron
    // adds weight to the highest rank without increasing the roof height.
    const height=roof==='hip'?top+.142:top-.039;
    add(BOX,sign*(width*.5+.49),height,0,.283,.155,front*2+1.98,lacquer);
    for(let j=-2;j<=2;j++){
      const x=sign*(width*.5+.49);
      add(BOX,x,height-.142,j*1.21,.271,.29,.31,brass,BRONZE);
      add(BOX,x,height-.274,j*1.21,.32,.083,.432,wood);
    }
  }
  if(level>=5){
    add(BOX,0,top+.08,front+1.041,width+1.86,.212,.209,seal);
    for(let i=-4;i<=4;i++)add(BOX,i*1.09,top+.08,front+1.153,1.06,.188,.035,0xffffff,PAINT);
  }
}

// The upper doorway opens onto a real gallery. The drum connects the
// projecting floor slab to the lower pitch, including on a flat parapet.
export function upperBalcony(parts,{level,y,w,d,seal,wood}){
  const front=d*.31+.62,half=w*.31+.57;
  const box=(x,h,z,sx,sy,sz,c,m=WOOD,rz=0)=>
    parts.push([BOX,[x,y+h,z],[sx,sy,sz],c,rz?[0,0,rz]:null,m]);
  box(0,-.451,0,half*2-.31,1.131,front*2-.46,grad(wood,.43,.9));
  box(0,.107,0,half*2+.15,.124,front*2+.11,seal);
  box(0,.164,0,half*2+.201,.041,front*2+.167,brass,BRONZE);
  const count=6;
  for(let i=0;i<=count;i++){
    const x=(i*2/count-1)*half;
    box(x,.49,front,.108,.698,.115,wood);
    box(x,.846,front,.132,.087,.138,brass,BRONZE);
    if(i===count)continue;
    const mid=x+half/count;
    if(level>=5){
      box(mid,.412,front,.99,.284,.081,0xffffff,PAINT);
      box(mid,.589,front,.966,.035,.094,brass,BRONZE);
    }else{
      box(mid,.463,front,.078,.373,.078,wood);
    }
  }
  for(const h of [.292,.729]){
    box(0,h,front,half*2+.17,.08,.1,seal);
    for(const s of sides)box(s*half,h,0,.098,.08,front*2+.04,seal);
  }
  for(const s of sides) {
    for(const dz of [-1,0])box(s*half,.49,front*dz,.108,.698,.115,wood);
    for(let j=0;j<3;j++){
      // Brackets visible underneath the overhang.
      box(s*(j+.47),-.085,front-.188,.134,.304,.546,wood);
      box(s*(j+.47),-.072,front+.089,.132,.152,.04,brass,BRONZE);
    }
  }
}
