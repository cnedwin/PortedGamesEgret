// The main approach shares the hall's stone, silk and bronze atlas.
// Jointed risers and reliefs read at the low camera angle in the portrait view.
import { BOX, BALL, ROD, shade, mix } from './shapes.mjs';
import { BRONZE, STONE, SILK, WOOD, crafted } from './craft.mjs';
import { votive, pavementSeal } from './seat-relics.mjs';
import { cloisters } from './seat-cloisters.mjs';
import { gardenPath } from './seat-approach.mjs';
import { pave } from './seat-garden.mjs';

export function processionalCourt(hallZ,censerZ,region,lit){
  const parts=[];
  pave(parts,region);
  const timber=['caobang','gaibang'].includes(region.id);
  for(const p of parts)p[5]=timber&&Math.abs(p[1][0])<2.52 ? WOOD : STONE;
  pavementSeal(parts,region);
  gardenPath(parts,region,lit);
  cloisters(parts,lit,region,hallZ);
  const stone=(x,y,z,w,h,d,tint)=>parts.push([BOX,[x,y,z],[w,h,d],mix(tint,region.slate,.58),null,STONE]);
  stone(0,.3,hallZ-1,22,.6,15,0x86877c);
  stone(0,.56,hallZ-1,22.4,.12,15.4,0xa8ab9d);
  for(let i=0;i<3;i++){
    const y=.5-i*.2,z=hallZ+6.8+i*.45;
    stone(0,y-.025,z,9,.15,.48,0x77786c);
    for(let j=-3;j<=3;j++) {
      stone(j*1.28,y+.062,z,1.268,.076,.55,(i+j)%2?0xbec2af:0xb6bcad);
    }
  }
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const x=s*(5+j*1.2),z=hallZ+6.4;
      stone(x,.93,z,.17,.76,.17,0xb8bfac);
      stone(x,.7,z,.26,.19,.26,0x848878);
      stone(x,1.27,z,.25,.086,.25,0xb8bfac);
      parts.push([BALL,[x,1.38,z],[.102,.14,.102],0xc4c8ae,null,STONE]);
      if(j<5) {
        stone(x+s*.6,.81,z,1.06,.28,.092,0x9ba398);
        stone(x+s*.6,1.12,z,1.15,.097,.145,0xbebdaa);
        stone(x+s*.6,.81,z+.059,.8,.12,.035,0x798781);
      }
    }
  }
  const relic=votive(parts,lit,region.id,censerZ);
  if(!relic.classic)return {mesh:crafted(parts),smoke:relic.smoke};
  stone(0,.196,censerZ,1.54,.31,1.54,0x74796e);
  stone(0,.37,censerZ,1.7,.09,1.7,0xb1af96);
  const bronze=(shape,x,y,dz,scale,c)=>parts.push([shape,[x,y,censerZ+dz],scale,c,null,BRONZE]);
  bronze(BALL,0,.98,0,[.73,.49,.73],0x526457);
  const rim=0xb69252;
  for(const [y,r,h,c] of [[.68,.56,.07,rim],[.99,.745,.16,0x323e38],[1.09,.738,.028,rim],[.9,.737,.028,rim],[1.25,.6,.19,0x605c3c],[1.37,.77,.084,rim],[1.415,.68,.018,0x575146]]){
    bronze(ROD,0,y,0,[r,h,r],c);
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    bronze(BALL,.73*Math.sin(a),.99,.73*Math.cos(a),[.046,.056,.046],rim);
  }
  for(const s of [-1,1]){
    for(const dx of [.66,.93])bronze(BOX,s*dx,1.38,0,[.067,.41,.1],rim);
    for(const y of [1.18,1.57])bronze(BOX,s*.795,y,0,[.34,.065,.1],rim);
  }
  for(const a of [0,2.094,4.189]) {
    bronze(ROD,Math.sin(a)*.47,.57,Math.cos(a)*.47,[.084,.34,.084],0x685433);
    bronze(ROD,Math.sin(a)*.127,1.62,Math.cos(a)*.127,[.012,.45,.012],0x754027);
    bronze(BALL,Math.sin(a)*.127,1.85,Math.cos(a)*.127,.02,0xff9856);
  }
  return {mesh:crafted(parts),smoke:relic.smoke};
}

export function banner(color,region) {
  const parts=[],gold=region.accent,ink=shade(region.border,.58);
  function stripe(x,y,w,h,d,tint,roll=0){
    parts.push([BOX,[x,y,0],[w,h,d],tint,[0,0,roll],SILK]);
  }
  stripe(.5,0,1,2,.033,shade(color,.86));
  for(const s of [-1,1]){
    stripe(.5+s*.44,0,.03,1.85,.04,gold);
    stripe(.5,s*.92,1,.13,.046,ink);
    stripe(.5,s*.84,1,.031,.05,gold);
    stripe(.5,s*.53,.053,.32,.04,gold);
  }
  if(region.id==='wudang'||region.id==='quanzhen'){
    for(let i=-1;i<=1;i++)stripe(.5,i*.18,.67,.074,.06,gold);
    stripe(.5,0,.094,.088,.071,ink);
  }else if(['huashan','kunlun','mingjiao'].includes(region.id)){
    for(let i=-1;i<=1;i++)stripe(.5+i*.21,0,.085,i?.42:.86,.058,gold,-i*.32);
  }else{
    const spin=region.id==='caobang'||region.id==='gaibang'?0:Math.PI/4;
    stripe(.5,0,.57,.57,.05,gold,spin);
    stripe(.5,0,.486,.486,.059,ink,spin);
    stripe(.5,0,.23,.23,.068,gold,spin);
    stripe(.5,0,.092,.092,.074,ink);
  }
  return crafted(parts);
}
