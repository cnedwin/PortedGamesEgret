import { createCustomShader3D } from '@egret/engine/world3d';
import { createRiverLod } from './river-lod.mjs';
import { fringeMeadows, seatPeaks } from './dream-landscape.mjs';
import { releaseBatch } from './dream-craft.mjs';
import { createWorldPlacements } from './world-placement.mjs';
import { worldHaze } from './world-map-data.mjs';
import { plantWindVertex } from './native-plant-wind.mjs';
import { mounts } from './river-mounts.mjs';
import { createTownMesh } from './river-towns.mjs';
import { createWildMesh } from './river-wilds.mjs';
import { createMooredMesh } from './native-world-ship.mjs';
import { dressRoads } from './river-meadows.mjs';

const motion = {
  'tree-broad': [.085, .022], 'tree-tall': [.068, .016], 'tree-slim': [.10, .031],
  'snow-pine': [.055, .012], palm: [.125, .042], bare: [.046, .011], brush: [.19, .04],
  reeds: [.22, .043], 'flowers-yellow': [.153, .036], 'flowers-red': [.17, .034],
};
// The third and fourth vectors share the terrain's haze parameters. The
// final component carries the feet of the moving hero. Only occluders
// between the hero and the lens receive a softly stippled cutout.
const sceneFragment=worldHaze+`
vec4 customFragment(vec4 lit, vec3 world, vec3 normal, vec2 uv) {
  vec2 delta = world.xz - uCustom[2].xy;
  float front = dot(delta,vec2(.566,.824));
  if (front > .04 && front < 9.0) {
    float side = dot(delta,vec2(.824,-.566));
    float rise = world.y - uCustom[3].w - front * uCustom[1].w;
    vec2 outside = vec2(side, rise-clamp(rise,.46,2.04));
    float d2=dot(outside,outside);
    if (d2 < 1.0) {
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      if(noise>smoothstep(.29,.97,d2))discard;
    }
  }
  // Fold warm highlights and cool shadow into the original vertex palette.
  float height = uCustom[1].x;
  // Rake the canopy from behind. Break up the flat colour of sunlit
  // leaves without another material, texture or shadow map.
  if (uCustom[0].w>0.0) {
    float glint=dot(normal,vec3(-.30,.71,-.635));
    float edge=1.-abs(dot(normal,normalize(uCameraPosition.xyz-world)));
    lit.rgb+=vec3(.175,.11,.027)*max(0.,glint)*edge*edge;
  }
  float flank = clamp(dot(normal,vec3(-.54,.74,-.39)),0.,1.);
  if (height < 0.) {
    float fold=sin(dot(world,vec3(7.6,1.7,-3.8))+.47*cos(world.z*7.3+world.x));
    float veins=sin(dot(world,vec3(11.7,-2.15,7.67))+1.51*fold);
    lit.rgb*=.95+.065*fold+.026*veins;
  }
  lit.rgb*=mix(vec3(.81,.93,1.06),vec3(1.12,1.025,.89),flank);
  return vec4(landscape(lit.rgb,world),lit.a);
}`;

export function buildSceneryKit() {
  const templates=new Map(), dimensions=new Map();
  const dispose=()=>{for(const mesh of templates.values())releaseBatch(mesh);templates.clear();};
  try {
    for(const [name,box] of Object.entries(mounts)){
      const mesh=createTownMesh(name,box)??createWildMesh(name,box)??createMooredMesh(name,box);
      if(!mesh)throw Error('Missing landscape geometry: '+name);
      mesh.pickable=false;
      templates.set(name,mesh);
      const [a,b,c,d,e,f]=box;
      const height=e-b;
      dimensions.set(name,{x:d-a,y:height,z:f-c});
      const wind=motion[name];
      const material=mesh.material;
      material.shader=createCustomShader3D(wind
        ? {key:'river-wind',glslVertex:plantWindVertex,glsl:sceneFragment,uniforms:[0,...wind,1/height,height,1,b]}
        : {key:'river-wall',glsl:sceneFragment,uniforms:[0,0,0,0,name==='mountain'?-height:height]});
      material.touch();
    }
    return {templates,dimensions,dispose};
  }catch(error){dispose();throw error;}
}

export function createNativeWorldScenery(world,data) {
  const kit=buildSceneryKit();
  const {templates,dimensions}=kit;
  const lod=createRiverLod(templates);
  const place=createWorldPlacements(world,data,dimensions);
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  function chunk(left,top,right,bottom) {
    const placements=place(left,top,right,bottom);
    fringeMeadows(placements,data,world);
    dressRoads(placements,world,data,left,top,right,bottom);
    seatPeaks(placements.get('mountain'),dimensions.get('mountain'),data.heightAt);
    return lod.chunk(placements);
  }

  return {
    chunk,templates,prepare:lod.prepare,get windEnabled(){return !reducedMotion.matches;},
    tick(time,haze,foot,camera){
      const enabled=Number(!reducedMotion.matches);
      const p=camera.position;
      const slope=(p[1]-foot-1.05)/Math.max(1,Math.hypot(p[0]-haze[0],p[2]-haze[1]));
      for(const {material} of templates.values()){
        const u=material.shader.uniforms;
        u[0]=time;u[5]=enabled;u[7]=slope;u.set(haze,8);u[15]=foot;
      }
    },
    dispose(){lod.dispose();kit.dispose();},
  };
}
