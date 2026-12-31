import {Mesh3D} from '@egret/engine/world3d';

// Request only passes the opening camera can use. In particular a lit floor
// with a shadow map never needs a second unshadowed program on this renderer.
export function prepareVisible(renderer,scene,root=scene){
  const requests=[];
  const fog=scene.fog!==undefined,environment=!!scene.environment;
  root.traverse(mesh=>{
    if(!mesh.visible)return false;
    if(!(mesh instanceof Mesh3D))return;
    for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
      requests.push({mesh,material,fog,environment,receiveShadows:renderer.shadowsEnabled&&mesh.receiveShadow});
      if(renderer.shadowsEnabled&&mesh.castShadow)requests.push({mesh,material,pass:'shadow'});
    }
  });
  // Submit the largest surface shaders first so smaller jobs can overlap.
  requests.sort((a,b)=>(b.material.shader?.glsl?.length??0)-(a.material.shader?.glsl?.length??0));
  return renderer.preparePrograms(requests);
}
