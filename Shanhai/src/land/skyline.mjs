import {createCustomShader3D,createUnlitMaterial3D,disposeSubtree3D} from '@egret/engine/world3d';
import {loadTexture3D} from '@egret/engine/webgl2/world3d';
import {Batch} from './batch.mjs';

// Interior 544 × 306 texels of each view, with a guard band on all sides.
// A single World3D texture stays with the stage across chapter switches.
const left=[6,564,1121],top=[3,316,630];
const atmosphere={
  key:'shanhai-far-ridge',
  glslVertex:`
out vec2 vRidge;
vec3 customVertex(vec3 p,vec3 local,vec3 normal,vec2 uv,vec4 color){
  vRidge=uv;
  return p;
}`,
  glsl:`
in vec2 vRidge;
vec4 customFragment(vec4 lit,vec3 p,vec3 n,vec2 uv){
  vec4 mist=uCustom[0];
  vec2 a=vRidge;
  vec2 sampleUV=uCustom[1].xy+a*vec2(544./1672.,306./941.);
  vec3 ridge=texture(uMap,sampleUV).rgb;
  // Fade at the edge of the valley, independently from the sky above.
  float edge=smoothstep(.0,.087,min(a.x,1.-a.x))*smoothstep(.0,.075,1.-a.y);
  float fog=smoothstep(.48,.72,a.y);
  float exposure=uCustom[1].z*(.49+.47*fog);
  vec3 litSky=ridge*exposure;
  litSky+=mist.rgb*.24*(1.-fog);
  return vec4(mix(mist.rgb,litSky,mist.w*edge*(.046+.954*fog)),1.);
}`};
const light=[.84,.74,.94,1.04,.68,.81,.79,.68,.96];

// This stage owns the bitmap, rather than any individual chamber. A
// failed fetch leaves the procedural horizon in place and never blocks
// input or boss loading. Avoid even allocating the mesh on the coast.
export function skyline(scene,{reduced=false,load}={}){
  let job,mesh,texture,pending,closed=false,fade=0,chapter=0,attempt=0;
  async function fetchSky(){
    const controller=new AbortController();
    job=controller;
    try{
      const map=await load(controller.signal);
      if(closed){map.dispose();return}
      texture=map;
      const mat=createUnlitMaterial3D({side:'double',map,fog:false});
      mat.shader=createCustomShader3D(atmosphere);
      const b=new Batch();
      // A shallow arc beyond the furthest playable shore. The relief,
      // clouds and lanterns in front of it remain true depth-tested meshes.
      // Preserve the aspect of the moon and eclipse in the centre.
      // Broaden only the peripheral clouds on ultrawide screens.
      const at=(t,y)=>[(t-.5)*57+20*(2*t-1)**3,y,-66+5*(2*t-1)**2];
      for(let j=0;j<12;j++){
        const a=j/12,c=(j+1)/12;
        b.face(0xffffff,[at(a,-16.5),at(c,-16.5),at(c,15.5),at(a,15.5)],[[a,0],[c,0],[c,1],[a,1]]);
      }
      mesh=b.mesh(scene,mat,'Nine horizons');
      mesh.visible=false;mesh.renderOrder=8;
    }catch{
      texture?.dispose();texture=null;
    }finally{job=null}
  }
  return {
    get pending(){return pending},
    get ready(){return !!mesh},
    update(s,dt,target){
      const next=target.title?1:s.chapter??1;
      if(next!==chapter){
        chapter=next;
        if(!mesh&&!job&&load&&next>=2&&attempt<2){
          attempt++;
          pending=fetchSky();
        }
      }
      if(!mesh)return;
      const {x,z,seesBox}=target;
      const active=next>=2&&z<-16&&Math.abs(x)<19;
      mesh.visible=active&&(!seesBox||seesBox(mesh.geometry.boundingBox));
      if(!active)return;
      fade=reduced||target.scenic?1:Math.min(1,fade+dt*2.62);
      const slot=chapter-2,u=mesh.material.shader.uniforms,sky=scene.background;
      u[0]=sky[0];u[1]=sky[1];u[2]=sky[2];
      u[3]=fade*Math.min(1,(-z-16)/8,(19-Math.abs(x))/5);
      u[4]=left[slot%3]/1672;u[5]=1-(top[Math.floor(slot/3)]+306)/941;
      u[6]=light[slot];
    },
    dispose(){
      closed=true;job?.abort();
      if(mesh)disposeSubtree3D(mesh);
      if(texture&&!texture.isDisposed)texture.dispose();
      mesh=null;texture=null;
    }
  };
}

export function loadSky(signal){
  const url=typeof INLINE_SKY==='string'?INLINE_SKY:new URL('./assets/realms.webp',document.baseURI).href;
  return loadTexture3D(url,{signal,name:'Nine horizons',maxBytes:384*1024,mipmaps:false});
}
