// A second Egret surface under play's transparent HUD. One clock, owned by play.
import { Scene3D, createOrthographicCamera3D, disposeSubtree3D } from '@egret/engine/world3d';
import { createWebGL2Renderer3D } from '@egret/engine/webgl2/world3d';
import { createActors } from './actors.mjs';
import { createLens } from './lens.mjs';
import { createDaylight } from './light.mjs';
import { buildDistrict } from './district.mjs';

export async function createRiverScene(canvas,{quality,onError}={}) {
  const mobile=navigator.maxTouchPoints>0;
  const low=quality==='low'||(!quality&&mobile);
  const size=low?1024:2048;
  const renderer=createWebGL2Renderer3D({canvas,antialias:true,shadowAtlasSize:size,toneMapping:'none',onError});
  const camera=createOrthographicCamera3D({near:1,far:5300});
  const lens=createLens(camera);
  let scene, district, light, actors, mapKey, time=0;
  function resize(layout) {
    lens.resize(layout);
    const w=canvas.clientWidth||layout.width, h=canvas.clientHeight||layout.height;
    const ratio=Math.min(devicePixelRatio||1,(low?1430:2350)/Math.max(w,h));
    renderer.setSize(w,h,ratio);
  }
  resize({width:canvas.clientWidth||960,height:canvas.clientHeight||540});
  function render(world,{dt=0,reducedMotion=false,events=[],onGong}={}) {
    const data=world?.campaign;
    const key=data?.chapter??-1;
    if(!scene || key!==mapKey) {
      if(scene) disposeSubtree3D(scene);
      scene=new Scene3D();
      light=createDaylight(scene,size);
      district=buildDistrict(scene,light,world,low);
      actors=createActors(scene,light,district,low);
      mapKey=key;
    }
    district.views.update(camera,lens);
    const height=data ? -8+data.water*.059 : -4.8;
    if(!reducedMotion) time+=Math.min(dt,.15);
    const mist=data?.chapter===0 && data.light==='day' && data.weather==='clear' ? .31 : 0;
    light.update(time,lens.angle,height,data?.weather,data?.light,mist);
    district.waterMesh.setPosition(0,height,0);
    if(district.floodMesh) district.floodMesh.visible=data.floodLeft>0;
    for(let i=0;i<district.boards.length;i++) {
      const m=district.boards[i],goal=world?.gates[i].shutLeft>0?height-1:-26;
      m.setPosition(m.position[0],m.position[1]+(goal-m.position[1])*(reducedMotion ? 1 : Math.min(1,dt*8)),m.position[2]);
    }
    if(data) {
      district.setDock(data.dock.level);
      for(const wheel of district.wheels) wheel.setRotation(0,Math.PI/2,-time*.58);
    }
    actors(world,time,lens.angle,height,dt,events,reducedMotion,onGong);
    return renderer.render(scene,camera);
  }
  function dispose(){
    if(scene) disposeSubtree3D(scene);
    renderer.dispose();
  }
  return {resize,render,dispose,project:lens.project,unproject:lens.unproject,zoomAt:lens.zoomAt,
    pan:lens.pan,reset:lens.reset,get zoom(){return lens.zoom;},get scale(){return lens.scale;},
    get info(){return renderer.info;}};
}
