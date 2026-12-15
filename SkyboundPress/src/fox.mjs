// 小墨狸 · The typesetter. Bind coordinates in metres, looking toward -Z.
import { Bone3D, Mesh3D, Object3D, Skeleton3D } from '@egret/engine/world3d';
import { Surface } from './fox/surface.mjs';
import { coat, brush } from './fox/coat.mjs';
import { head, coatMap } from './fox/head.mjs';
import { motion } from './fox/motion.mjs';

function rig() {
  const root=new Object3D(), bones=[], origins=[];
  root.name='ink-fox';
  function joint(name,parent,x,y,z) {
    const node=new Bone3D(), at=origins[parent]??[0,0,0];
    node.name=name;
    (bones[parent]??root).addChild(node);
    node.setPosition(x-at[0],y-at[1],z-at[2]);
    origins.push([x,y,z]);
    return bones.push(node)-1;
  }
  const pelvis=joint('pelvis',null,0,.42,0);
  const spine=joint('spine',pelvis,0,.475,0);
  const neck=joint('head',spine,0,.832,0);
  const j={pelvis,spine,head:neck,seal:joint('seal',pelvis,-.156,.493,.183),tail:[],cape:[]};
  for(const s of [-1,1]) {
    const name=s===1?'left':'right';
    const arm=joint(name+'Shoulder',spine,s*.178,.713,0);
    const leg=joint(name+'Hip',pelvis,s*.103,.42,0);
    const knee=joint(name+'Knee',leg,s*.103,.245,0);
    j[s]={arm,leg,knee,
      ankle:joint(name+'Ankle',knee,s*.103,.07,0),
      elbow:joint(name+'Elbow',arm,s*.236,.546,.004),
      ear:joint(name+'Ear',neck,s*.216,1.247,.023),
      eye:joint(name+'Eye',neck,s*.134,1.069,-.24),
      brow:joint(name+'Brow',neck,s*.134,1.2,-.19),
    };
  }
  for(const [i,[x,y,z]] of brush.entries()) j.tail.push(joint('tail'+i,j.tail.at(-1)??pelvis,x,y,z));
  for(let i=0;i<4;i++) j.cape.push(joint('cape'+i,j.cape.at(-1)??spine,0,.8-i*.094,.128+i*.041));
  const skeleton=new Skeleton3D(bones);
  const update=motion(bones,j);
  update(0,{});
  return {root,j,skeleton,update};
}

export function createFox() {
  const {root,j,skeleton,update}=rig();
  const layers={fur:new Surface(),skull:new Surface(),silk:new Surface(),metal:new Surface(),gloss:new Surface()};
  head(layers,j);
  coat(layers,j);
  const map=coatMap();
  const options={skull:{map},fur:{},metal:{roughness:.37,metallic:.38,side:'double'},
    silk:{roughness:.7,side:'double'},gloss:{roughness:.32}};
  const meshes=Object.entries(layers).map(([name,surface])=>surface.build(root,skeleton,name,options[name]));
  // A replay borrows immutable bind-space buffers from the player. Binding
  // a fresh rig also avoids copying a moving player's pose as its rest pose.
  let ghost;
  function createGhost() {
    if(ghost)return ghost;
    if(map.isDisposed)throw new Error('Cannot replay a disposed fox');
    const pose=rig();
    pose.root.name='ink-fox-replay';
    pose.root.visible=false;
    const parts=meshes.map(source=>{
      const material=source.material.clone();
      Object.assign(material,{opacity:.21,alphaMode:'blend',depthWrite:false});
      const mesh=new Mesh3D(source.geometry,material).bind(pose.skeleton);
      mesh.name=source.name;
      mesh.castShadow=false;
      return pose.root.addChild(mesh);
    });
    const actor={root:pose.root,update:pose.update,
      prepare(renderer,scene) {
        return renderer.preparePrograms(parts.map(mesh=>({
          mesh,material:mesh.material,pass:'color',
          fog:!!scene.fog,environment:!!scene.environment,
          receiveShadows:renderer.shadowsEnabled&&mesh.receiveShadow,
        })));
      },
      dispose(){
        if(ghost!==actor)return;
        ghost=undefined;
        pose.root.removeFromParent();
        for(const mesh of parts)mesh.material.dispose();
      },
    };
    ghost=actor;
    return actor;
  }
  return {root,update,createGhost,dispose() {
    ghost?.dispose();
    root.removeFromParent();
    for(const mesh of meshes) {
      mesh.material.dispose();
      mesh.geometry.dispose();
    }
    map.dispose();
  }};
}
