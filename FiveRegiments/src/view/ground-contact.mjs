// Low quality has no shadow-map pass. One feathered quad per actor grounds
// the feet and stretches away from the sun. No canvas or extra fetch.
import { Mesh3D, Texture3D, createPlaneGeometry3D, createUnlitMaterial3D } from '@egret/engine/world3d';
let shared;
function source() {
  const width=64, height=128, data=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const u=(x+.5)/width-.5,v=(y+.5)/height-.22;
    const foot=Math.exp(-u*u*18-v*v*90);
    const body=Math.exp(-u*u*25-14*(v-.24)**2);
    const edge=Math.min(1,x/5,(width-x-1)/5,y/5,(height-y-1)/10);
    const k=(y*width+x)*4;
    data[k]=data[k+1]=data[k+2]=255;
    data[k+3]=Math.round(255*edge*Math.min(1,foot*.82+body*.56));
  }
  const map=new Texture3D({width,height,data},{flipY:false,mipmaps:false});
  return {map,geo:createPlaneGeometry3D({width:1.48,height:2.65}),refs:0};
}

export function groundContact(world,light) {
  const data=shared??=source();
  data.refs++;
  const material=createUnlitMaterial3D({color:0x170f14,map:data.map,opacity:.68,blending:'normal',depthWrite:false,side:'double'});
  const mesh=new Mesh3D(data.geo,material);
  const k=-1/(Math.hypot(light[0],light[2])||1), dx=light[0]*k,dz=light[2]*k;
  mesh.name='actor-ground-contact';
  mesh.setRotation(-Math.PI/2,0,Math.atan2(dx,dz));
  mesh.castShadow=mesh.receiveShadow=false;
  world.addChild(mesh);
  return {
    update(m,x,z,air) {
      const spread=m.mounted?1.4:1;
      mesh.visible=!m.waiting;
      mesh.setPosition(x+dx*.74*spread,(m.floor??0)+.027,z+dz*.74*spread);
      mesh.setScale(spread,spread,1);
      material.opacity=.7*Math.max(.18,1-air*1.55);
    },
    dispose(){
      mesh.removeFromParent();material.dispose();
      if(!--data.refs){data.geo.dispose();data.map.dispose();shared=null;}
    }
  };
}
