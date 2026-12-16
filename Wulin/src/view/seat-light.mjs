// The courtyard has a flat floor. On shadow-map-free devices only, project
// eaves, trees and moving figures onto it without re-rendering the scene.
import { Mesh3D, InstancedMesh3D, createGeometry3D, createUnlitMaterial3D, createPointLight3D, quatFromEuler } from '@egret/engine/world3d';

import { LANDMARK_AT } from '../core/seat-layout.mjs';

const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
export function lanternStrength(hour) {
  return Math.max(smooth((6.8-hour)/1.45),smooth((hour-16.8)/2.05));
}
const transparent=(color,opacity)=>createUnlitMaterial3D({color,opacity,vertexColors:true,alphaMode:'blend',depthWrite:false,side:'double'});
function effect(scene,mesh){
  mesh.castShadow=mesh.receiveShadow=mesh.pickable=false;
  scene.addChild(mesh);
  return mesh;
}

function falloff(bands,vertical=false) {
  const positions=[],colors=[],indices=[],segments=16;
  for(const [radius,alpha] of bands){
    const base=positions.length/3;
    for(let i=0;i<segments;i++){
      const angle=i*Math.PI*2/segments;
      const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
      if(vertical)positions.push(x,z,0);
      else positions.push(x,0,z);
      colors.push(1,1,1,alpha);
      const a=base+i,b=base+(i+1)%segments;
      if(base)indices.push(a-segments,b,a,a-segments,b-segments,b);
    }
  }
  return createGeometry3D({positions,colors,indices});
}
const shade=falloff([[0,1],[.56,.87],[.83,.51],[1,0]]);
const halo=falloff([[0,1],[.18,.7],[.4,.23],[.7,.056],[1,0]],true);

// The room and the tiled eaves project onto different parts of the paving.
// Use the real local geometry to find the heights and widths once per rebuild.
export function lightFootprint(root, at, turn, scale) {
  let w=0,d=0,h=0;
  root.updateWorldMatrices();
  root.traverse(part=>{
    if(!part.geometry||!part.castShadow)return;
    const b=part.geometry.boundingBox,m=part.matrixWorld;
    for(let i=0;i<8;i++){
      const x=b[i&1?3:0],y=b[i&2?4:1],z=b[i&4?5:2];
      const wx=m[0]*x+m[4]*y+m[8]*z+m[12]-at.x;
      const wz=m[2]*x+m[6]*y+m[10]*z+m[14]-at.z;
      w=Math.max(w,Math.abs(wx));d=Math.max(d,Math.abs(wz));
      h=Math.max(h,m[1]*x+m[5]*y+m[9]*z+m[13]);
    }
  });
  const s=Math.sin(turn),c=Math.cos(turn);
  const lamps=(root.lanterns??[]).map(([x,y,z])=>[
    at.x+(c*x+s*z)*scale,root.position[1]+y*scale,at.z+(c*z-s*x)*scale,s,c
  ]);
  return {x:at.x,z:at.z,w,d,h,lamps};
}

function cross(a,b,p){return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);}
export function silhouette({x,z,w,d,h},dx,dz) {
  const points=[];
  for(const a of [-1,1])for(const b of [-1,1]){
    points.push([x+a*w*.66,z+b*d*.66],
      [x+a*w+dx*h*.62,z+b*d+dz*h*.62],
      [x+a*w*.56+dx*h,z+b*d*.45+dz*h]);
  }
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const edge=seq=>{
    const side=[];
    for(const p of seq){
      while(side.length>1&&cross(side.at(-2),side.at(-1),p)<=0) side.pop();
      side.push(p);
    }
    side.pop();
    return side;
  };
  return edge(points).concat(edge(points.reverse()));
}

function eaveShadows(scene,roofs) {
  if(!roofs.length)return ()=>{};
  // One reusable feathered fan per roof. Repeat the last point to collapse
  // unused triangles as the direction changes. No new GPU buffers per frame.
  const positions=[],colors=[],indices=[];
  for(const roof of roofs){
    const base=positions.length/3;
    positions.push(roof.x,.114,roof.z);colors.push(1,1,1,1);
    for(let i=0;i<12;i++){
      const a=base+1+2*i,b=base+1+2*((i+1)%12);
      positions.push(roof.x,.114,roof.z,roof.x,.114,roof.z);
      colors.push(1,1,1,.95,1,1,1,0);
      indices.push(base,b,a,a,b,b+1,a,b+1,a+1);
    }
  }
  const geo=createGeometry3D({positions,colors,indices}),pos=geo.getAttribute('position');
  pos.dynamic=true;
  const material=transparent(0x0d2036,.45);
  const mesh=effect(scene,new Mesh3D(geo,material));
  mesh.frustumCulled=false;
  return (dx,dz,strength)=>{
    mesh.visible=strength>.02;
    material.opacity=.54*strength;
    if(!mesh.visible)return;
    let n=0;
    for(const roof of roofs){
      const hull=silhouette(roof,dx,dz);
      const x=roof.x+dx*roof.h*.46,z=roof.z+dz*roof.h*.46;
      pos.data[n]=x;pos.data[n+2]=z;n+=3;
      for(let i=0;i<12;i++){
        const [u,v]=hull[Math.min(i,hull.length-1)];
        const fade=Math.min(.23,.45/Math.max(.01,Math.hypot(u-x,v-z)));
        pos.data[n]=u+(x-u)*fade;pos.data[n+2]=v+(z-v)*fade;
        pos.data[n+3]=u+(u-x)*fade;pos.data[n+5]=v+(v-z)*fade;n+=6;
      }
    }
    pos.touch();
  };
}

export function courtSun(scene,roofs,trees,people) {
  const drawRoof=eaveShadows(scene,roofs.filter(r=>r.h>2&&r.w>0&&r.d>0));
  const mat=transparent(0x102438,.55);
  const forms=effect(scene,new InstancedMesh3D(shade,mat,people+trees.length,4));
  const rot=new Float32Array(4);
  let last=NaN,lastDepth=NaN;
  return (light,actors)=>{
    const [x,y,z]=light.travels;
    const inv=1/Math.max(.38,-y),dx=x*inv,dz=z*inv;
    const strength=light.night?.17:smooth((light.hour-5.08)/1.2)*smooth((19.4-light.hour)/1.3);
    const slope=Math.hypot(dx,dz);
    mat.opacity=.58*strength;
    forms.visible=strength>.02;
    quatFromEuler(rot,0,Math.atan2(dx,dz),0);
    if(!(Math.abs(last-dx)<.0025 && Math.abs(lastDepth-strength)<.012)){
      drawRoof(dx,dz,strength);
      last=dx;lastDepth=strength;
      trees.forEach(([tx,tz,size],i)=>{
        forms.setTransformAt(i,[tx+dx*2.4*size,.113,tz+dz*2.4*size],rot,[size*1.85,1,size*(1.72+1.4*slope)]);
        forms.setColorAt(i,1,1,1,.83);
      });
    }
    let n=trees.length;
    for(const actor of actors.values()){
      if(!actor.figure.node.visible)continue;
      const mid=actor.figure.action==='sit'?.58:1.19;
      forms.setTransformAt(n++,[actor.x+dx*mid,.122,actor.z+dz*mid],rot,[.43,1,.32+slope*mid]);
    }
    forms.count=n;
  };
}

// Small, local sources illuminate the actual timber, steps and passing people.
// The distant rows only need the soft spill and a translucent warm centre.
export function courtLamps(scene,buildings,avenue,low) {
  const paper=buildings.flatMap(b=>b.lamps);
  const locations=[...paper,...avenue];
  if(!locations.length)return ()=>{};
  const lights=[];
  const hall=buildings.find(s=>s.x===0&&s.z<0);
  for(const [x,y,z,s,c] of hall?.lamps.slice(0,2)??[]){
    const source=createPointLight3D({color:0xff9840,range:7.6});
    source.setPosition(x+s*.56,y-.36,z+c*.56);
    scene.addChild(source);
    lights.push(source);
  }
  let ember;
  if(hall) {
    // Bounce from the amber coals onto nearby faces.
    ember=createPointLight3D({color:0xffb879,range:5.8});
    ember.setPosition(hall.x,2.3,hall.z+12.4);
    scene.addChild(ember);
    lights.push(ember);
  }
  if(!low){
    for(const [x,y,z] of avenue.slice(0,4)){
      const source=createPointLight3D({color:0xffab58,range:5});
      source.setPosition(x-Math.sign(x)*.48,y+.08,z);
      scene.addChild(source);
      lights.push(source);
    }
  }
  const haze=transparent(0xff9b3d,0),radii=transparent(0xff9639,0);
  const glows=effect(scene,new InstancedMesh3D(halo,haze,locations.length));
  const spills=effect(scene,new InstancedMesh3D(shade,radii,Math.max(1,paper.length)));
  spills.count=paper.length;
  paper.forEach(([x,,z,s,c],i)=>{
    spills.setTransformAt(i,[x+s*1.13,.126,z+c*1.13],[0,0,0,1],[2.27,1,2.27]);
  });
  const rot=new Float32Array(4);
  let lastYaw=Infinity;
  return (hour,yaw,clock,target)=>{
    const strength=lanternStrength(hour);
    glows.visible=spills.visible=strength>.002;
    const pulse=strength*(1+.024*Math.sin(clock*3.76)+.012*Math.sin(clock*6.31));
    lights.forEach((p,i)=>{p.visible=glows.visible;p.intensity=(i<2?8.6:i===2?4.3:2.3)*pulse;});
    if(!glows.visible)return;
    // Move the existing fill to the stone lanterns for the east garden.
    // Fade across the cut rather than adding another per-pixel light.
    if(ember){
      const k=target ? smooth((12-Math.hypot(target[0]-LANDMARK_AT.x,target[2]-LANDMARK_AT.z))/11) : 0;
      if(k>.5)ember.setPosition(LANDMARK_AT.x,3.45,LANDMARK_AT.z+2);
      else ember.setPosition(hall.x,2.3,hall.z+12.4);
      ember.intensity=(k>.5?10.2:4.3)*pulse*Math.abs(2*k-1);
    }
    haze.opacity=pulse*.62;
    radii.opacity=pulse*.34;
    if(Math.abs(lastYaw-yaw)<.015)return;
    lastYaw=yaw;
    quatFromEuler(rot,0,yaw,0);
    locations.forEach(([x,y,z],i)=>{
      const r=i<paper.length?1.56:1;
      glows.setTransformAt(i,[x+Math.sin(yaw)*.16,y,z+Math.cos(yaw)*.16],rot,[r,r*.98,1]);
    });
  };
}
