// Depth-tested sky for the low inspection camera. A single quad far beyond
// the playable terrain stays behind every tower, bird, flag and foreground mesh.
import { Mesh3D,createQuadGeometry3D,createUnlitMaterial3D } from '@egret/engine/world3d';
import { loadTexture3D } from '@egret/engine/webgl2/world3d';
import { gameAssetUrl } from '../launch-paths.mjs';

export function createHorizon(camera){
  let mesh=null,pending=false,active=false,retired=false;
  const abort=new AbortController();
  function place(){
    if(!mesh||!active)return;
    const z=700,screen=2*z*Math.tan(camera.fov*Math.PI/360);
    const aspect=camera.aspect;
    const width=Math.max(aspect,1.52);
    const height=Math.min(.51,.323+width*.04);
    mesh.setScale(screen*width,screen*height,1);
    // Retain the sun to the right of the commander on portrait screens.
    mesh.setPosition((aspect-width)*screen*.255,screen*(.5+height*.41-.309),-z);
  }
  function set(on){
    active=on;
    if(mesh){mesh.visible=active;place();return;}
    if(!active||pending||retired)return;
    pending=true;
    void loadTexture3D(gameAssetUrl('horizon.webp').href,{colorSpace:'srgb',signal:abort.signal}).then(map=>{
      if(retired){map.dispose();return;}
      mesh=new Mesh3D(createQuadGeometry3D(),createUnlitMaterial3D({map,fog:false,depthWrite:true,side:'double'}));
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
