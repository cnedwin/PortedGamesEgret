import {
  Mesh3D, createGeometry3D, createCustomShader3D, createUnlitMaterial3D
} from '@egret/engine/world3d';
import { createDetailBatch, releaseBatch, wallFrame, screenWindow } from './dream-craft.mjs';
import { submapBuildingKind, submapWallAxis, submapDecorationKind } from './submap-layout.mjs';
import { submapElevation, submapPicture } from './native-submap-terrain.mjs';

// Tint only the light. Clothing, event sprites and tile art retain their own colours.
export function courtDaylight(id,cave) {
  if(cave) return [0xb7ddf4,0x8998c4,1.89,1.47];
  if([8,16,28,63].includes(id)) return [0xffd48b,0xc3d7ff,3.26,1.59];
  if([19,43,68].includes(id)) return [0xffefcc,0x9acfee,2.86,1.83];
  if([33,75,20].includes(id)) return [0xffdfd1,0xc1c7ff,3.12,1.91];
  if([26,11,12,37].includes(id)) return [0xffb369,0xadbdde,2.34,1.56];
  if([27,29,31,57,58].includes(id)) return [0xffdb9e,0xb5d4eb,3.33,1.69];
  return [0xffedd5,0xd9f1ff,2.63,1.95];
}

// The same four vertices supply a light pool, a lantern halo, or a slice of
// sun. The fourth kind is the shadow of the lattice on the floor. All are
// depth tested together in one draw, outside picking and shadow lists.
const light = `
vec4 customFragment(vec4 c, vec3 p, vec3 n, vec2 uv) {
  float kind=floor(uv.x/2.);
  float x=uv.x-2.*kind, h=uv.y;
  float t=uCustom[0].x;
  float shimmer=.98+.021*sin(2.8*t+floor(p.x)+.09*floor(p.z));
  if(kind < 1.5) {
    vec2 delta=2.*vec2(x,h)-1.;
    float d=dot(delta,delta);
    float falloff=pow(max(0.,1.-d),3.);
    float intensity=kind<.5 ? .105*falloff : .24*falloff+.49*exp(-d*22.);
    return vec4(vec3(1.,.424,.097),intensity*shimmer);
  }
  float soft=smoothstep(.0,.18,min(x,1.-x));
  float vertical=smoothstep(.0,.15,min(h,1.-h));
  float slat=smoothstep(.031,.104,abs(fract(x*4.+.5)-.5));
  float lit=soft*vertical;
  if(kind<2.5) {
    float dust=sin(37.*x+.56*sin(5.*h+.53*t));
    return vec4(vec3(1.,.82,.48),lit*(.032+.056*h)*(.42+.58*slat+.19*dust));
  }
  float rail=smoothstep(.038,.11,abs(fract(h*3.+.5)-.5));
  return vec4(vec3(1.,.764,.431),lit*(.034+.11*slat*rail));
}`;

export function lightCourt(scene,map,cave) {
  const {width,height,layers}=map;
  const walls=Array.from(layers.building,id=>submapBuildingKind(submapPicture(id)));
  const positions=[],uvs=[],indices=[];
  const fixtures=createDetailBatch();
  let extras=0,lamps=0,windows=0;
  function quad(kind,a,b,c,d) {
    const i=positions.length/3;
    positions.push(...a,...b,...c,...d);
    const u=2*kind;
    uvs.push(u,0,u+1,0,u+1,1,u,1);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function lamp(x,h,z,base) {
    lamps++;
    const y=base+.018;
    const r=1.62;
    quad(0,[x-r,y,z-r],[x+r,y,z-r],[x+r,y,z+r],[x-r,y,z+r]);
    const face=(s,t)=>[x+.17+.59*s-.22*t,h+.14+.739*t,z+.17-.59*s-.22*t];
    quad(1,face(-1,-1),face(1,-1),face(1,1),face(-1,1));
  }
  const wall=i=>walls[i]?.endsWith('-wall')||walls[i]==='gate'||walls[i]==='door';
  for(let z=1;z<height-1;z++)for(let x=1;x<width-1;x++){
    const i=z*width+x;
    const h=submapElevation(layers.buildingHeight[i]);
    const deco=submapPicture(layers.decoration[i]);
    if(submapDecorationKind(deco)==='lamp')lamp(x,submapElevation(layers.decorationHeight[i])+.97,z,h);
    const kind=walls[i];
    if(cave || !['plaster-wall','brick-wall','timber-wall','bamboo-wall'].includes(kind))continue;
    const across=Number(wall(i-1))+Number(wall(i+1));
    const along=Number(wall(i-width))+Number(wall(i+width));
    if(!(across+along)||across&&along)continue;
    const side=along>across||along===across&&submapWallAxis(submapPicture(layers.building[i]))==='z';
    const stride=side?1:width;
    if(wall(i+stride)||!layers.earth[i+stride])continue;
    const post=(side?z:x)%4;
    const frame=wallFrame(fixtures,x,h,z,side);
    const {at}=frame;
    const extra=kind==='timber-wall'||kind==='bamboo-wall';
    if(post===0){
      if(extra){
        if(layers.decoration[i] > 0)continue;
        extras++;
        frame.beam(.37,1.55,.275,.087,.069,.49,0x8e5128);
        fixtures.lantern(...at(.37,1.244,.451));
      }
      lamp(...at(extra ? .37:.426,extra?1.244:1.42,extra ? .451:.57),h);
    }else if(post===2 && side && !layers.decoration[i] && z%8===2) {
      if(extra){extras++;screenWindow(frame,0,.59,.13,.762,.79);}
      windows++;
      quad(2,at(-.81,.039,3.08),at(.38,.039,3.08),at(.39,1.41,.24),at(-.39,1.41,.24));
      if(!wall(i+2*stride)&&!wall(i+3*stride)) {
        quad(3,at(-.54,.015,1.34),at(.43,.015,1.34),at(.33,.015,3.7),at(-.87,.015,3.7));
      }
    }
  }
  if(!positions.length)return;
  const fittings=extras?scene.addChild(fixtures.finish('Window lattice and hanging lanterns')):undefined;
  const material=createUnlitMaterial3D({alphaMode:'blend',side:'double',depthWrite:false,blending:'additive'});
  material.shader=createCustomShader3D({key:'court-window-glow',glsl:light});
  material.touch();
  const glow=scene.addChild(new Mesh3D(createGeometry3D({positions,uvs,indices}),material));
  glow.castShadow=glow.pickable=glow.receiveShadow=false;
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  return { lamps,windows,glow,
    update(ms){material.shader.uniforms[0]=still?.matches?0:(ms%120000)*.001;},
    dispose(){if(fittings)releaseBatch(fittings);releaseBatch(glow);}
  };
}
