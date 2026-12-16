// Local ceremonial objects at the foot of the stairs. Everything in this
// file is baked into the same geometry and material as the courtyard.
import { createGeometry3D } from '@egret/engine/world3d';
import { BOX, BALL, ROD, TAPER, SPIKE, beam, grad, shade } from './shapes.mjs';
import { BRONZE, STONE, WOOD, PAINT, PLASTER, SILK } from './craft.mjs';

import { petal } from './pavilion-craft.mjs';

const tau=Math.PI*2;
function annulus(inner,outer,start=0,end=tau,count=36){
  const positions=[],normals=[],uvs=[],indices=[];
  for(let i=0;i<=count;i++){
    const t=start+(end-start)*i/count;
    for(const r of [inner,outer]) {
      const x=r*Math.sin(t),z=r*Math.cos(t);
      positions.push(x,0,z);normals.push(0,1,0);uvs.push(.5+x*.5,.5+z*.5);
    }
    const j=i*2;
    if(i<count)indices.push(j,j+1,j+3,j,j+3,j+2);
  }
  return createGeometry3D({positions,normals,uvs,indices});
}
const circle=annulus(0,1), half=annulus(0,1,0,Math.PI,24), ring=annulus(.94,1), band=annulus(.87,1);
const brass=0xb99452,jade=0x356358,ink=0x233537,ivory=0xe5daca;
const finial=0xd7ad61;
const petals=(parts,center,y,rise,scale,count,color)=>{
  for(let i=0;i<count;i++){
    const a=tau*i/count;
    parts.push([petal,[Math.sin(a)*scale*.26,y-.21,center+Math.cos(a)*scale*.26],
      [scale*.117,rise*1.61,scale*.26],grad(color,.72,1.15),[0,a+Math.PI/2,.77],PLASTER]);
  }
};

// Set stone inlays just above the highest slab, below mobile shadows.
// Shapes use a common set of indexed sectors instead of image decals.
export function pavementSeal(parts,region,center=-7.7){
  const {id,border,accent}=region;
  const add=(shape,r,y,c,x=0,z=0,turn=0)=>parts.push([shape,[x,y,center+z],[r,1,r],c,[0,turn,0],STONE]);
  const dash=(a,r,w,d,y,c)=>parts.push([BOX,[Math.sin(a)*r,y,center+Math.cos(a)*r],[w,.003,d],c,[0,a,0],STONE]);
  if(id==='gaibang'||id==='caobang')return;
  add(circle,2.12,.088,border);
  add(ring,2.06,.092,accent);
  add(ring,1.54,.092,accent);
  if(id==='wudang'){
    add(half,1.42,.092,ink);add(half,1.42,.092,ivory,0,0,Math.PI);
    for(const s of [-1,1]){
      add(circle,.71,.096,s===1?ivory:ink,0,s*.71);
      add(circle,.168,.101,s===1?ink:ivory,0,s*.71);
    }
    // Broken and unbroken lines around the central yin-yang.
    for(let i=0;i<8;i++)for(let j=0;j<3;j++){
      const a=i*Math.PI/4,r=1.61+j*.13;
      if([7,3,5,1,0,4,2,6][i]&(1<<j))dash(a,r,.83,.067,.093,ivory);
      else for(const s of [-1,1])dash(a+s*.138,r,.324,.067,.093,ivory);
    }
  }else if(id==='quanzhen'){
    const stars=[[-.84,-.73],[-.79,-.04],[-.16,.21],[.22,-.25],[.65,-.15],[.98,.21],[.84,.81]];
    stars.forEach(([x,z],i)=>{
      add(circle,.113,.102,ivory,x,z);
      if(i){const [u,v]=stars[i-1];parts.push(beam([u,.095,center+v],[x,.095,center+z],.032,accent));}
    });
  }else{
    const count={shaolin:8,emei:12,tangmen:6,mingjiao:9,huashan:5,chongsheng:3,yaowang:7,kunlun:4}[id]??8;
    const skew=id==='tangmen' ? .64:id==='mingjiao' ? .34:0;
    add(band,.48,.093,accent);add(circle,.22,.096,accent);
    for(let j=0;j<count;j++){
      const a=tau*j/count;
      dash(a,1.76,.09,.23,.093,accent);
      if(id==='huashan'||id==='shaolin')dash(a,.95,.1,.86,.093,accent);
      else for(const s of [-1,1]) {
        const angle=a+s*.118;
        parts.push([BOX,[Math.sin(angle)*.97,.094,center+Math.cos(angle)*.97],
          [.083,.003,.76],accent,[0,angle+skew-s*.43,0],STONE]);
      }
      add(circle,.103,.098,id==='kunlun'?0xa1382c:accent,1.28*Math.sin(a),1.28*Math.cos(a));
    }
  }
}

export function votive(parts,lit,id,z){
  function piece(shape,x,y,dz,scale,c,turn=null,cell=BRONZE){
    parts.push([shape,[x,y,z+dz],scale,c,turn,cell]);
  }
  const drum=(y,r,h,c,cell)=>piece(ROD,0,y,0,[r,h,r],c,null,cell);
  const line=(a,b,w,c,cell=BRONZE)=>{
    const p=beam([a[0],a[1],z+a[2]],[b[0],b[1],z+b[2]],w,c);
    p[5]=cell;parts.push(p);
  };
  const gem=(x,y,dz,r,c)=>piece(BALL,x,y,dz,r,c);
  const foot=(r=.83)=>{
    drum(.178,r,.18,0x586266,STONE);
    drum(.31,r*.91,.10,brass);
    drum(.4,r*.88,.1,0x4b504d,STONE);
  };
  const coals=(y,r)=>{
    lit.push([ROD,[0,y,z],[r,.05,r],0xff923d]);
    for(let i=0;i<8;i++){
      const a=i*2.4;
      lit.push([SPIKE,[Math.sin(a)*r*.45,y+r*.46,z+Math.cos(a)*r*.45],[r*.31,r*(1+i*.13),r*.32],i%2?0xff762c:0xffc45a,[0,a+Math.PI/2,.21]]);
    }
  };
  switch(id){
    case 'shaolin': return {classic:true,smoke:1.86};
    case 'wudang': {
      // An open bronze armillary sphere, mounted on a jade baluster.
      foot();drum(.63,.32,.37,jade);drum(.82,.48,.085,brass);
      for(const [pitch,turn] of [[0,0],[1.57,0],[1.05,.92],[1.57,1.57]]){
        const point=a=>[.71*(Math.cos(turn)*Math.sin(a)+Math.sin(turn)*Math.cos(a)*Math.cos(pitch)),
          1.58+.71*Math.cos(a)*Math.sin(pitch),.71*(Math.cos(turn)*Math.cos(a)*Math.cos(pitch)-Math.sin(turn)*Math.sin(a))];
        for(let i=0;i<20;i++)line(point(i*tau/20),point((i+1)*tau/20),.043,finial);
      }
      line([-.44,.85,0],[.44,2.31,0],.046,brass);
      gem(0,1.58,0,.22,jade);gem(.44,2.31,0,.083,finial);
      break;
    }
    case 'emei': case 'chongsheng': {
      foot();
      const hue=id==='emei'?0xfa9fa9:0xe3a046;
      drum(.66,.32,.53,ivory,STONE);drum(.95,.76,.13,brass);
      petals(parts,z,1.12,.54,.95,12,hue);
      petals(parts,z,1.36,.45,.62,8,ivory);
      gem(0,1.44,0,.28,brass);
      lit.push([BALL,[0,1.71,z],[.132,.26,.132],0xffc673]);
      if(id==='chongsheng')for(const x of [-.98,.98]) {
        piece(ROD,x,.58,0,[.093,.96,.093],brass);
        piece(TAPER,x,1.04,0,[.27,.14,.27],brass);
        lit.push([BALL,[x,1.24,z],[.088,.2,.088],0xffb138]);
      }
      break;
    }
    case 'kunlun': {
      foot(.94);
      drum(1.14,.5,1.23,0x923c2a,PAINT);
      for(const y of [.52,.7,1.56,1.75])drum(y,.58,.11,finial);
      for(let i=0;i<12;i++){
        const a=tau*i/12;
        piece(BOX,Math.sin(a)*.5,1.13,.5*Math.cos(a),[.14,.58,.052],brass,[0,a,0]);
        gem(.54*Math.sin(a),1.13,.54*Math.cos(a),.082,0x59bfbd);
      }
      piece(SPIKE,0,1.99,0,[.66,.4,.66],brass);gem(0,2.2,0,.114,finial);
      break;
    }
    case 'tangmen': {
      foot();
      drum(.86,.27,.9,ink);drum(1.31,.44,.11,brass);
      for(let j=0;j<2;j++){
        const r=.69-j*.27;
        for(let i=0;i<16;i++){
          const a=tau*i/16,x=r*Math.sin(a),y=1.66+r*Math.cos(a);
          piece(BOX,x,y,.24*j,[r*.42,.088,.106],j?jade:brass,[0,0,-a]);
          if(i%2===0)piece(BOX,x,y,.24*j,[.105,.23,.14],finial,[0,0,-a]);
        }
      }
      for(let i=0;i<6;i++)piece(BOX,0,1.66,.05,[.068,1.44,.088],brass,[0,0,i*Math.PI/6]);
      gem(0,1.66,.14,.215,0x976497);
      break;
    }
    case 'huashan': {
      foot();
      for(const s of [-1,1,0]){
        const h=s?1.17:2;
        piece(TAPER,s*.38,h*.5+.36,.04,[.21,h,.18],grad(0x95a4b4),[.04,0,-.19*s],STONE);
        piece(BOX,s*.38,h*.51+.39,.25,[.055,h*.79,.028],brass,[.04,0,-.19*s]);
      }
      break;
    }
    case 'gaibang': case 'mingjiao': {
      const high=id==='mingjiao';
      const y=high?1.31:.52;
      foot(high ? .89:1.04);
      if(high){
        drum(.84,.4,.92,ink);
        for(const y of [.51,.99,1.17])drum(y,.47,.066,finial);
        for(let i=0;i<6;i++){
          const a=tau*i/6;
          piece(SPIKE,.67*Math.sin(a),1.36,.67*Math.cos(a),[.15,.91,.15],finial,[0,a+Math.PI/2,.34]);
        }
      }
      piece(TAPER,0,y-.09,0,[.8,.38,.8],ink,[Math.PI,0,0]);drum(y+.07,.81,.064,brass);
      coals(y+.12,high ? .65:.39);
      if(!high) {
        for(let i=0;i<3;i++){
          const a=tau*i/3;
          line([Math.sin(a)*1.06,.12,Math.cos(a)*1.06],[0,2.04,0],.083,0x594026,WOOD);
        }
        line([0,2,0],[0,1.38,0],.032,ink);
        gem(0,1.14,0,[.43,.295,.43],ink);
        drum(1.28,.46,.064,0x584434);
      }
      return {smoke:high?2.1:1.43};
    }
    case 'caobang': {
      foot();drum(.56,.66,.29,0x693f29,WOOD);
      for(let i=-1;i<=1;i++){
        const a=i*1.03;
        piece(ROD,.53*Math.sin(a),1.16,.53*Math.cos(a),[.071,1.69,.071],0x5b382b,null,WOOD);
        for(const y of [.69,1.68])piece(ROD,.53*Math.sin(a),y,.53*Math.cos(a),[.091,.176,.091],brass);
      }
      for(let i=0;i<4;i++)piece(BOX,-.06+.11*i,1.01+i*.231,-.06,[1.1-i*.153,.22,.1],i%2?0xe1cca1:ivory,[0,.22,-.09],SILK);
      break;
    }
    case 'yaowang':
      foot();drum(.63,.48,.41,0x6d4936,WOOD);
      gem(0,1.08,0,[.54,.56,.54],0xa08744);
      gem(0,1.68,0,[.34,.42,.34],0xb59851);drum(1.42,.355,.115,0x9d3934);
      drum(2.05,.092,.26,brass);
      for(let i=0;i<5;i++)piece(TAPER,.3,1.58,.08,[.098,.48,.089],0x558552,[.5,i*1.25,1],PAINT);
      return {smoke:2.16};
    case 'quanzhen':
      foot();drum(.84,.21,.86,0x57576f,STONE);drum(1.26,.44,.14,brass);
      piece(TAPER,0,1.51,0,[.52,.49,.52],0x55546b);
      for(let i=0;i<7;i++){
        const a=tau*i/7,x=.6*Math.sin(a),d=.6*Math.cos(a),y=1.69+.32*Math.cos(a);
        line([0,1.23,0],[x,y,d],.039,brass);
        lit.push([BALL,[x,y,z+d],.097,0xffce86]);
      }
      gem(0,1.98,0,.145,finial);
      break;
  }
  return {smoke:0};
}
