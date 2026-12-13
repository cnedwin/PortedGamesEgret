import {
  Object3D, createHemisphereLight3D, createDirectionalLight3D, createPointLight3D, disposeSubtree3D
} from '@egret/engine/world3d';
import {surfaceResponse} from './surface-response.mjs';
import {Batch} from './batch.mjs';

function lock(root,mat,x,z,w,side=false,h=2.1){
  const b=new Batch(),p=(sign,y)=>side?[x,y,z+sign*w]:[x+sign*w,y,z];
  b.face([0,0,3],[p(-1,0),p(1,0),p(1,h),p(-1,h)]);
  return b.mesh(root,mat,'Golden seal');
}

// One rig and streaming policy for the inland maps. Each layout supplies
// its own geometry builder, materials and lighting palette.
export function createGallery(scene,{low=false,reduced=false},layout){
  const {rooms,chamber}=layout;
  const root=scene.addChild(new Object3D()),materials=layout.light(),surfaces=Object.values(materials);
  root.name=layout.name;
  const previous={fog:scene.fog,background:scene.background};
  const color=layout.fog.slice(),fog={kind:'linear',near:17,far:47,color};
  scene.background=color;scene.fog=fog;
  root.addChild(createHemisphereLight3D({color:layout.sky,groundColor:layout.bounce,intensity:.46}));
  const key=root.addChild(createDirectionalLight3D({color:layout.key,intensity:1.79,castShadow:!low}));
  Object.assign(key.shadow,{mapSize:1280,extent:21,near:1,far:88,radius:1.5,bias:.00044,normalBias:.025});
  const fill=root.addChild(createDirectionalLight3D({color:layout.fill,intensity:.57}));
  fill.setPosition(-9,6,8);fill.lookAt(0,0,0);
  // The local bounce picks up the realm's key colour rather than a
  // universal blue flash, sharing one lamp across all combat actions.
  const pulse=root.addChild(createPointLight3D({color:layout.key,intensity:0,range:6}));
  const wave=surfaceResponse(low,reduced);
  const b=new Batch();
  b.face(0xffffff,[[-130,0,-130],[-130,0,130],[130,0,130],[130,0,-130]]);
  const water=b.mesh(root,materials.water,layout.water);
  water.renderOrder=materials.water.isTransparent?-9:9;
  const seal=lock(root,materials.air,0,-11.5,3.16,false,3.41);
  const south=lock(root,materials.air,0,6,4.16);
  const east=lock(root,materials.air,9,-2,3.16,true);
  const arena=lock(root,materials.air,0,-24.5,3.51);
  const nodes=Array(rooms.length),rig={key,fill,color,materials,water};
  let built=0,visible=0,t=0,danger=0,dawn=0,drain=0;
  function build(i){
    built++;
    return nodes[i]=chamber(root,materials,i,low);
  }
  function emit(e){
    if(reduced||!Number.isFinite(e.x)||!Number.isFinite(e.z))return;
    wave.emit(e);
    const intensity=e.type==='ultimate'?6:e.type==='skill'?4:e.type==='perfect'?3:
      e.type==='impact'&&(e.riposte||e.combo===3)?2.1:0;
    if(intensity>pulse.intensity){
      pulse.setPosition(e.x,1.76,e.z);
      pulse.intensity=intensity;
    }
  }
  function update(s,dt,{x,z,seesBox}){
    if(!reduced)t+=dt;
    const warning=!!s.hazards?.length;
    danger+=((warning?1:0)-danger)*Math.min(1,dt*(warning?14:4));
    dawn+=((s.victory?1:0)-dawn)*Math.min(1,dt);
    drain+=((s.drained?1:0)-drain)*Math.min(1,dt);
    water.setPosition(0,-.86-.74*drain,0);
    pulse.intensity=Math.max(0,pulse.intensity-dt*17);
    key.setPosition(x+8,19,z-14);key.lookAt(x,0,z);
    fill.intensity=.57+dawn*.82;
    seal.visible=s.power<0;
    south.visible=east.visible=s.power>=0&&!s.phase;
    arena.visible=s.phase>0&&!s.victory;
    wave.update(s.player,dt);
    for(const mat of surfaces){
      const u=mat.shader.uniforms;
      u[0]=t;u[1]=danger;u[2]=s.player.x;u[3]=s.player.z;u[4]=dawn;u[5]=drain;
      if(mat===materials.stone||mat===materials.air){
        u[12]=wave.x;u[13]=wave.z;u[14]=wave.age;u[15]=low&&mat===materials.air?0:wave.power;
      }
    }
    layout.update?.(rig,s,dt);
    visible=0;
    const before=built;
    let next=-1,nearest=Infinity;
    for(let i=0;i<rooms.length;i++){
      const room=rooms[i],dx=room.x-x,dz=room.z-z;
      if(Math.abs(dx)<36+room.r&&Math.abs(dz)<25+room.r){
        const node=nodes[i]??build(i);
        node.visible=true;
        for(const mesh of node.children){
          const cast=mesh.castShadow;
          mesh.visible=(!mesh.when||mesh.when(s))&&
            (!seesBox||seesBox(mesh.geometry.boundingBox,cast?8/19:0,cast?14/19:0));
        }
        visible++;
      }else if(nodes[i])nodes[i].visible=false;
      // Warm only the next eight metres around the camera. A stationary
      // player should not pay to build all 21 rooms behind distant gates.
      else if(Math.abs(dx)<36+room.r+8&&Math.abs(dz)<25+room.r+8&&dx*dx+dz*dz<nearest){
        next=i;nearest=dx*dx+dz*dz;
      }
    }
    // A locked arena never returns to exploration during a duel. Avoid
    // constructing unreachable wings while animating a boss or a menu.
    // The visibility branch above handles teleport, revival and resume.
    if(next>=0&&before===built&&!s.phase&&!s.trial&&dt>0&&dt<.034&&
      (!low||nearest<54*54))build(next).visible=false;
  }
  function dispose(){
    disposeSubtree3D(root);
    if(scene.fog===fog)scene.fog=previous.fog;
    if(scene.background===color)scene.background=previous.background;
  }
  return {update,emit,dispose,info:()=>({built,total:rooms.length,visible})};
}
