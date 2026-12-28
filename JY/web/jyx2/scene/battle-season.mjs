import { createCustomShader3D } from '@egret/engine/world3d';
import { battleAir } from './battle-air.mjs';
import { fitBattleLandmark } from './battle-landmarks.mjs';
import { frostPines, bloomSprays } from './battle-bowers.mjs';
import { insertGroundTufts } from './battle-surfaces.mjs';
import { createDetailBatch } from './dream-craft.mjs';
import { battleCellSeed } from './native-battle-terrain.mjs';

// Sun, bounce, leaf, scatter density. Indexed by terrain (shared across
// encounters), never by the story or by the currently selected hero.
const seasons = [
  [0xfff1dc,0x9bc8ea,0xcce9ff,3], [0xffe1ac,0x82a593,0xc1ca69,5],
  [0xffdaa0,0x93b4c8,0xd58b3c,5], [0xffe6be,0x98afc3,0xa79b71,2],
  [0xffc179,0xa89385,0xcc8544,3], [0xffdea5,0x94b4be,0xd49446,3],
  [0xffe6be,0x82aba8,0x9eb951,2], [0xffeacf,0x97bfa0,0xf5cba8,4],
  [0xffce87,0x7c93b4,0xd18434,4], [0xffedd2,0x7bc6cd,0x91a95a,3],
  [0xffedcd,0xacc1e3,0xe6c48a,2], [0xffe1c2,0x91b6b2,0xffc1bd,6],
  [0xffdda9,0x8bbdc9,0x9ab562,2], [0xffca86,0x90baa7,0xbda14d,3],
  [0xffeecd,0x93c5d2,0xc69d5e,1], [0xffd89f,0x8a9cb8,0xad935a,1],
  [0xffbc66,0x98abc8,0x99876a,2], [0xceecf4,0x899bc4,0x9eafb4,2],
  [0xa7e7ff,0x817ca0,0x9e9faf,2], [0xffbf78,0xa49cc2,0xdfb970,1],
  [0xffddc4,0xb3badc,0xeaa8ab,2], [0xffe6b9,0x858fb2,0xbe9859,3],
  [0xffc182,0x99afb6,0xda8043,2], [0xff964f,0x958eab,0xc05035,3],
  [0xffcc80,0x85aa94,0xb1b557,6], [0xffcc89,0x92a3bd,0xcd9564,1],
];
export function seasonFor(id) {
  const [sun, sky, leaf, density] = seasons[id];
  return { sun, sky, leaf, density };
}

// Ground detail, shadow-casting scenery and airborne accents have different
// passes. Batch each once, before the renderer prepares its opening programs.
export function dressBattlefield(scene, spec, own) {
  const {width:w,height:h,layers,battlefieldId:id} = spec;
  const {leaf,density} = seasonFor(id);
  const batch=createDetailBatch(), architecture=createDetailBatch(), lights=[];
  const blossoms=bloomSprays(scene,own);
  fitBattleLandmark(spec,architecture,batch,lights,blossoms);
  blossoms.finish();
  insertGroundTufts(batch,spec);
  const yard=id===2, shrub=id===1 || yard || id===11 || id===24;
  const scatter=![0,12,13,14,19,20,23,25].includes(id);
  if(scatter) for(let z=1;z<h-1;z++) for(let x=1;x<w-1;x++) {
    const cell=x+z*w;
    if(layers.earth[cell]<=0) continue;
    let seed=battleCellSeed(x,z);
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const prop=layers.building[cell]/2;
    // Skip solid off-board masks, indoor rooms and water. Keep blossom
    // scatter on the playable side of the orchard, not beneath its hedges.
    if(prop && (id===11 || id===24 || prop===1143 || prop===1144)) continue;
    const near=prop>0 || [1,-1,w,-w].some(i=>layers.building[cell+i]>0);
    const s=shrub && near ? 1 : id===11 ? .066 : .18;
    if(random()<s*density/5) {
      const count=near?4:2;
      for(let i=0;i<count;i++) {
        const px=x+random()-.5, pz=z+random()-.5;
        const length=.04+random()*.092, angle=random()*Math.PI*2;
        const a=Math.cos(angle)*length,b=Math.sin(angle)*length;
        const tint=random()<.45 ? leaf : (id===11 ? 0xffedef : 0x977343);
        batch.face(tint, [px-a,.011,pz-b],[px+.32*b,.008,pz-.32*a],
          [px+a,.024,pz+b],[px-.4*b,.012,pz+.4*a],id===11?0xd57583:0x826953);
      }
    }
    if(near && shrub && random()<.6) for(let i=0;i<7;i++) {
      const px=x+random()-.5,pz=z+random()-.5,r=.012+random()*.022;
      batch.triangle(0x344b2a,[px-r,.006,pz],[px+r,.006,pz],
        [px+random()*.18-.09,.06+random()*.22,pz+.07],i%3?0x85924d:0xcbbc60);
    }
    if(yard && prop>=1505 && prop<=1522 && (x+z)%4===0) {
      batch.turn(x,0,z,7,[[0,.16,0x453028],[.28,.123,0x776040],[1.24,.102,0x673e27],
        [1.28,.146,0xcf9656],[1.35,.106,0x69472c],[1.4,0,0xb99165]]);
      if((x+z)%8===0) batch.lantern(x,1.69,z);
    }
  }
  const add=(group,name,castShadow)=>{
    if(group.empty)return;
    const detail=group.finish(name);
    detail.castShadow=castShadow;
    if(!castShadow && id===14) {
      detail.material.shader=createCustomShader3D({key:'jy-wudang-inlay',glsl:`
        vec4 customFragment(vec4 c,vec3 p,vec3 n,vec2 uv) {
          float grain=sin(62.*p.z+3.1*sin(2.1*p.x+p.z))+sin(33.*p.x+54.*p.z);
          float wear=smoothstep(.62,1.7,grain+.4*sin(p.x*3.2));
          float strip=smoothstep(.39,.5,abs(fract(p.z*2.)-.5));
          vec3 old=mix(c.rgb,vec3(.063,.048,.039),wear*.38+strip*.28);
          return vec4(old*(.86+.11*grain+.09*sin(dot(p.xz,vec2(4.2,-2.62)))),c.a);
        }`});
      detail.material.touch();
    } else if(castShadow && (id===16||id===17||id===18)) {
      detail.material.shader=createCustomShader3D({key:'jy-cavern-rim',glsl:`
        vec4 customFragment(vec4 c,vec3 p,vec3 n,vec2 uv) {
          float grain=.81+.091*sin(27.*p.y+1.09*sin(11.*p.z)+1.65*sin(9.*p.x));
          grain+=.073*sin(47.*p.x+53.*p.y+39.*p.z);
          float mist=smoothstep(.15,2.86,-p.y);
          vec3 wall=c.rgb*grain;
          return vec4(mix(wall,vec3(.00605,.0137,.02122),mist),c.a);
        }`});
      detail.material.touch();
    } else if(!castShadow && (id===8||id===9)) {
      detail.material.shader=createCustomShader3D({key:'jy-old-paving',glsl:`
        vec4 customFragment(vec4 c,vec3 p,vec3 n,vec2 uv) {
          float fissure=abs(sin(10.61*p.x+3.91*p.z+sin(15.5*p.z)));
          float seam=1.-smoothstep(.01,.11,fissure);
          float sheen=sin(48.*p.z+4.6*sin(4.6*p.x)+.9*cos(28.4*p.x));
          return vec4(c.rgb*(.97+.15*sheen+.29*fissure-.27*seam),c.a);
        }`});
      detail.material.touch();
    }
    own(detail.geometry); own(detail.material);
    scene.addChild(detail);
  };
  add(batch,'Scattered leaves, thatch and inlay',false);
  add(architecture,'Battle landmark '+id,true);
  const frost=id===0?frostPines(scene):undefined;
  const drift=battleAir(scene,spec,own,lights);
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  return { tick(seconds){frost?.();drift?.(seconds,motion?.matches??false);} };
}
