import { createRequire } from 'node:module';
import { portrait, pigments } from "./portrait.mjs";
import { tau, PI, abs, min, max, mix, sin, cos, pow, hypot, clamp, smooth, pattern, edge } from './mesh.mjs';
const jpeg=createRequire(import.meta.url)('jpeg-js');
const palettes={
  yulin:   ['233651','343e45','a0845b','553d2b','81322b','342d2a','241e1d','451c19','ddbd87'],
  tiger:   ['923821','573423','a67d4c','573120','ad522d','382622','201a19','833123','b5986c'],
  vanguard:['634537','393740','bc8757','4e2e26','883425','292122','1e1a1c','5d3324','cfb488'],
  plume:   ['ddd3b7','8b9194','c89b57','61402e','315372','49342d','28201e','e2d7b9','ddd2b2'],
  archer:  ['435a45','775132','be8751','614127','823729','443027','2a2121','68422f','d8c193'],
  horse:   ['642a22','333943','ba8552','46291c','812f25','352522','18171a','932a20','ddbb8e']
};
const rgb=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16));
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],clamp(t)));
const shade=(a,t)=>a.map(x=>x*t);
const frac=x=>x-Math.floor(x);
const colourNoise=(x,y)=>{
  const seed=Math.imul(374761393,x)+Math.imul(668265263,y);
  const h=Math.imul(seed^(seed>>>13),1274126177);
  return ((h^(h>>>16))>>>0)/4294967296-.5;
};
function noise(x,y) {
  const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);
  return mix(mix(colourNoise(i,j),colourNoise(i+1,j),u),mix(colourNoise(i,j+1),colourNoise(i+1,j+1),u),v);
}

function sample(id,key,u,v,colours,n) {
  const [robe,iron,gold,leather,sash,boot,hair,crest,braid]=colours;
  const grain=colourNoise(Math.floor(u*n),Math.floor(v*n));
  const patina=noise(u*10,v*12)*.8+noise(u*65,v*55)*.45+noise(u*32,v*32)*.55;
  const wear=.32*patina+.16*grain;
  if(id==='horse'&&key==='skin'){
    // The top part follows both halves of the facial profile. The final
    // strips are shared swatches for the recessed folds and the wet iris.
    if(v>.823){
      // V only selects this strip. U runs continuously from pupil to lid
      // or from the deep nostril to the rim, with no UVs crossing the face.
      const iris=smooth(.115,.19,u)*(1-smooth(.23,.29,u));
      const gloss=1-smooth(.29,.37,u);
      const edge=smooth(.52,.93,u);
      const dark=blend([10,8,9],[56,31,16],iris);
      const fold=blend([9,7,7],v>.916?[86,46,32]:[50,40,35],edge);
      return [shade(blend(fold,dark,gloss),1+wear*.44),.93-.52*gloss+.07*patina,0,.018*grain*(1-gloss)];
    }
    const t=322*v/.8-63,a=u*PI;
    const mark=(x,y)=>Math.exp(-x*x-y*y);
    const whorl=u+.037*sin(8*v+u*4)+.016*sin(13*v-u*7)+.008*patina;
    const fibres=noise(whorl*218,v*41)*.8+noise(whorl*117,v*17)*.5;
    const socket=mark((t-55)/22,(a-1.05)/.28);
    const brow=mark((t-39)/23,(a-.81)/.25);
    const cheek=mark((t-78)/42,(a-1.76)/.41);
    const crest=mark((t-95)/42,(a-1.43-.003*(t-90))/.086);
    const shadow=mark((t-141)/45,(a-1.21)/.29);
    const groove=mark((t-137)/47,(a-1.94)/.17);
    const velvet=smooth(167,232,t+7*patina+3*fibres);
    const light=.94+wear*.49+.186*fibres*(1-velvet)+.08*cos(a)+.19*cheek-.39*socket+.16*brow
      -.31*shadow+.12*crest-.18*groove-.19*mark((t+15)/23,a/.69);
    let c=blend([93,51,35],[47,39,36],velvet);
    const stripe=smooth(.09,.015,a-.09*mark((t-33)/27,0)-.022*sin(.092*t)+patina*.04+fibres*.05);
    c=blend(c,[185,162,132],stripe*smooth(-1,31,t)*smooth(163,117,t));
    return [shade(c,light),.805+.047*velvet+.097*patina+.135*fibres,0,.061*fibres+.031*patina+.017*grain];
  }
  if(key==='portrait'&&id==='horse') {
    const whorl=u+.017*patina+.023*sin(9*v+7*u);
    const hair=noise(whorl*334,v*105)+.56*noise(whorl*215,v*52);
    const bay=shade([89,49,33],1+.085*grain+.162*patina+.16*hair+.105*cos(tau*u));
    return [bay,.805+.086*patina+.117*hair,0,.042*hair+.027*patina];
  }
  if(key==='portrait') return portrait(id,u,v,grain,patina,noise);
  const rim=min(v,1-v);
  if(key==='scales') {
    // Iron and hide lamellae share the same holes. Raised bevels follow the clipped corners.
    v=clamp((v-.365)/.27);
    const ix=Math.floor(u*8),x=frac(u*8),vx=min(x,1-x), russet=id==='tiger'||id==='archer';
    const corner=max(0,.18-vx)*.78;
    const cut=min(v-.048-corner,vx-.028,1-v-corner*.4);
    const lip=smooth(.043,.006,abs(cut-.041));
    const border=smooth(.029,.007,abs(cut-.089));
    const brushed=noise(u*278+v*14,v*32), scratch=smooth(.16,.44,noise(119*u-56*v,220*v));
    const grooves=smooth(.039,.004,min(abs(vx-.131),abs(vx-.15)))*smooth(.06,.16,cut);
    const tint=1.16+wear*1.47+.36*colourNoise(ix,24)+.23*cos((x-.3)*PI)-.35*smooth(.57,1,v)+.19*brushed;
    const metal=blend(gold,[181,176,155],russet?.18:.64);
    let c=shade(iron,tint);
    c=blend(c,metal,.61*lip+.38*border+.43*scratch*smooth(.07,.006,cut));
    c=shade(c,(.19+.81*smooth(-.012,.029,cut))*(1-.18*grooves));
    const studs=min(hypot((vx-.215)*.94,v-.71),hypot((vx-.215)*.94,v-.28));
    const cavity=smooth(.116,.065,studs);
    const shine=smooth(.069,.017,studs);
    c=shade(c,1-.81*cavity);
    c=blend(c,shade(gold,.83+.84*shine),smooth(.069,.043,studs));
    const lace=abs(v-.47-.04*sin(22*x));
    const tie=smooth(.045,.023,lace)*smooth(.23,.15,vx);
    c=blend(c,shade(russet?braid:sash,.8+.47*tie+grain*.3),tie);
    const height=.38*smooth(0,.08,cut)+.17*lip+.05*border+.45*shine-.11*cavity+.2*tie+.064*grain-.06*grooves;
    return [c,(russet?.65:.48)-.14*lip+.14*patina,russet?.07:.54,height];
  }
  if(key==='robe'||key==='sash'||key==='braid') {
    const border=key==='braid', base=key==='robe'?robe:key==='sash'?sash:braid;
    const gathering=sin(6*tau*u+sin(7*v)+noise(9*u,5*v)*2.45);
    const fold=gathering*.103+cos(15*tau*u+v*3)*.067-.147*pow(max(0,gathering),6);
    const ridges=sin(8*tau*v+cos(8*u+v)*6+noise(8*u,5*v)*3);
    const crease=pow(max(0,ridges),5)*(.1+.21*smooth(.3,.04,rim));
    const woven=sin(220*tau*u)*sin(116*tau*v),warp=sin(v*102*tau);
    let c=shade(base,1+wear+fold-crease+.06*woven+.025*warp-.34*smooth(.23,0,rim));
    let height=fold-crease+.055*woven+.024*warp;
    if(border||key==='sash'){
      const diamond=abs(frac(9*u+.5)-.5)+.6*abs(v-.5), line=abs(diamond-.269);
      const borderMark=max(smooth(.036,.008,line),smooth(.03,.009,abs(rim-.11)));
      c=blend(c,border?leather:gold,.92*borderMark);height+=.12*borderMark;
    }
    return [c,.86,.025,height];
  }
  if(key==='gilt'||key==='iron'){
    const scratch=smooth(.28,.47,noise(u*46+v*82,v*174));
    const edgeMark=smooth(.08,.01,rim);
    const brightness=1+.36*patina+.17*grain+.14*scratch+.17*edgeMark;
    const c=shade(key==='gilt'?gold:iron,brightness);
    return [c,.43+.18*patina-.09*edgeMark,key==='gilt'?.72:.58,grain*.045+patina*.055+scratch*.09];
  }
  if(key==='skin') {
    const neck=u<.635;
    const turn=abs(u/.61-.5);
    const tendon=abs(turn-(.068+.17*v));
    const throat=.81-.138*smooth(.38,.63,v)-.13*smooth(.36,.18,v)
      -.064*smooth(.048,0,tendon)+.053*smooth(.046,0,abs(tendon-.045));
    const fold=smooth(.055,0,min(abs(v-.37),abs(v-.64)));
    const finger=.885-.077*fold-.14*smooth(.39,0,v);
    let c=shade(pigments[id],(neck?throat:finger)+wear*.29);
    c[0]*=.956; c[2]*=1.027;
    if(neck) {
      const shadeUnderJaw=smooth(.51,.69,v)*smooth(.38,.16,turn);
      const hairline=smooth(.22,.37,turn)*smooth(.5,.72,v+.06*patina+.057*grain);
      c=blend(shade(c,1-.18*shadeUnderJaw),[32,20,16],.85*hairline);
    }
    return [c,.82+.078*patina,0,grain*.037+.034*patina-(neck?0:.055*fold)];
  }
  if(key==='hair') {
    const locks=sin(u*77*tau+sin(5*v)*.73+noise(u*16,v*3)*5);
    return [shade(hair,1+.17*locks+wear*1.4),.65,.03,.1*locks+.04*patina];
  }
  const line=smooth(.039,.012,abs(rim-.099)),stitch=line*smooth(.21,.32,abs(frac(32*u)-.5));
  const grainLines=sin(14*tau*v+5*sin(u*13+v*6)+noise(8*u,9*v)*4);
  const distress=key==='boot'?.18*pow(max(0,grainLines),3):0;
  const fades=1+wear*1.52+.19*smooth(.08,.005,rim)-.19*line-distress;
  const c=shade(key==='boot'?boot:leather,fades);
  return [blend(c,braid,key==='boot'?.1*stitch:.69*stitch),.72+.09*patina,.03,grain*.06+patina*.13-.08*line+.18*stitch-distress];
}
export function atlas(id,quality) {
  const size=quality==='high'?1440:quality==='mid'?896:512, colours=palettes[id].map(rgb);
  const maps=Array.from({length:3},()=>Buffer.alloc(4*size*size,255));
  const heights=new Float32Array(size*size);
  const b=x=>Math.round(255*clamp(x));
  for(const [key,[cx,cy,w,h]] of Object.entries(pattern)) {
    for(let y=cy*size/4;y<(cy+h)*size/4;y++) for(let x=cx*size/4;x<(cx+w)*size/4;x++) {
      const u=clamp(((x+.5)*4/size-cx-edge)/(w-2*edge)), v=clamp(((y+.5)*4/size-cy-edge)/(h-2*edge));
      const [c,r,m,e]=sample(id,key,u,v,colours,size);
      const index=y*size+x;
      heights[index]=e;
      for(let k=0;k<3;k++) maps[0][4*index+k]=b(c[k]/255);
      maps[2][4*index+1]=b(r);maps[2][4*index+2]=b(m);
    }
  }
  for(let i=0;i<size*size;i++){
    const dx=((heights[i-1]??0)-(heights[i+1]??0))*1.7;
    const dy=((heights[i-size]??0)-(heights[i+size]??0))*1.7;
    const z=.5/hypot(dx,dy,1);
    maps[1][4*i]=b(.5+z*dx);maps[1][4*i+1]=b(.5+z*dy);maps[1][4*i+2]=b(.5+z);
  }
  return maps.map((data,i)=>jpeg.encode({data,width:size,height:size},[89,75,69][i]).data);
}
