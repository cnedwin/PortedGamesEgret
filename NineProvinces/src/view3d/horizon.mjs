// Depth-tested sky for the low inspection camera. A single quad far beyond
// the playable terrain stays behind every tower, bird, flag and foreground mesh.
import { createCustomShader3D,Mesh3D,createQuadGeometry3D,createUnlitMaterial3D } from '@egret/engine/world3d';
import { loadTexture3D } from '@egret/engine/webgl2/world3d';
import { gameAssetUrl } from '../launch-paths.mjs';

export function createHorizon(camera){
  let mesh=null,pending=false,active=false,retired=false,light=0;
  const abort=new AbortController();
  function place(pitch=0,drift=0){
    if(!mesh||!active)return;
    mesh.material.shader.uniforms[0]=light;
    const z=700,screen=2*z*Math.tan(camera.fov*Math.PI/360);
    const aspect=camera.aspect;
    // Keep the mountain chain just above the mathematical horizon. Put the
    // lower edge well behind the land even on a low tracking shot or a slope.
    const skyline=.5-Math.tan(pitch)/(2*Math.tan(camera.fov*Math.PI/360));
    const width=Math.max(aspect*1.1,2.05);
    const height=Math.max(.77,width*.306);
    const side=Math.max((aspect-width)*.5,Math.min((width-aspect)*.5,aspect*.224-width*.237+drift*.58));
    mesh.setScale(screen*width,screen*height,1);
    mesh.setPosition(side*screen,screen*(.5-skyline+height*.266),-z);
  }
  function set(on,mode=0){
    active=on;light=mode;
    if(mesh){mesh.visible=active;place();return;}
    if(!active||pending||retired)return;
    pending=true;
    void loadTexture3D(gameAssetUrl('horizon.webp').href,{colorSpace:'srgb',signal:abort.signal}).then(map=>{
      if(retired){map.dispose();return;}
      mesh=new Mesh3D(createQuadGeometry3D(),createUnlitMaterial3D({map,color:[.85,.62,.54],fog:false,depthWrite:true,side:'double'}));
      // The underlying panorama is painted in amber. Pull its dark clouds
      // into a cool penumbra without bleaching the solar disc.
      mesh.material.shader=createCustomShader3D({key:'nine-evening-sky',uniforms:[0,0,0,0],glsl:`
        vec4 customFragment(vec4 color,vec3 wp,vec3 n,vec2 uv){
          vec3 c=color.rgb;
          float v=dot(c,vec3(.23,.68,.09));
          vec3 dusk=mix(vec3(.59,.73,1.04),vec3(1.,.96,.86),smoothstep(.025,.42,v));
          c=mix(c,vec3(v),.28)*dusk;
          c+=vec3(.0017,.0045,.0103)*(1.-smoothstep(.02,.16,v));
          float mood=uCustom[0].x;
          if(mood>.5){
            float haze=sqrt(max(0.,v));
            c=mood<1.5 ? mix(vec3(.085,.225,.43),vec3(1.,.92,.79),haze)
              : mix(vec3(.009,.018,.06),vec3(.23,.31,.49),haze);
          }
          return vec4(c,color.a);
        }`,wgsl:`
        fn customFragment(color:vec4f, wp:vec3f, n:vec3f, uv:vec2f)->vec4f{
          let v=dot(color.rgb,vec3f(.23,.68,.09));
          let dusk=mix(vec3f(.59,.73,1.04),vec3f(1.,.96,.86),smoothstep(.025,.42,v));
          var c=mix(color.rgb,vec3f(v),.28)*dusk+vec3f(.0017,.0045,.0103)*(1.-smoothstep(.02,.16,v));
          let mood=material.custom[0].x;
          if(mood>.5){
            let haze=sqrt(max(0.,v));
            c=select(mix(vec3f(.009,.018,.06),vec3f(.23,.31,.49),haze),
              mix(vec3f(.085,.225,.43),vec3f(1.,.92,.79),haze),mood<1.5);
          }
          return vec4f(c,color.a);
        }`});
      mesh.pickable=false;mesh.name='battle-horizon';
      mesh.castShadow=false;mesh.receiveShadow=false;
      mesh.visible=active;camera.addChild(mesh);place();
    },()=>{pending=false;}); // Keep the normal sky cube if the artwork is unavailable.
  }
  function dispose(){
    retired=true;abort.abort();
    if(!mesh)return;
    mesh.removeFromParent();
    mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();mesh=null;
  }
  return {set,place,dispose};
}
