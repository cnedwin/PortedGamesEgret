import { InstancedMesh3D } from '@egret/engine/world3d';
import { F, TAU, workshop, random, tint } from './workshop.mjs';

const trunk=0x544236;

// Shells have an irregular scalloped fringe. Each fringe has its own weight in
// the wind shader, while the middle of the crown stays attached to the branch.
function spray(m,rand,x,y,z,size,color,willow,low) {
  const n=low?6:8, h=size*(willow?.72:.94);
  const top=[x+size*.11,y+h,z,.43], center=[x,y-size*.44,z,.36];
  const leaves=[];
  for(let j=0;j<n;j++){
    const a=j*TAU/n, r=(.82+rand()*.34)*size;
    leaves.push([x+r*Math.cos(a),y+h*(rand()-.5)*.62,z+r*Math.sin(a),.65]);
  }
  for(let j=0;j<n;j++){
    const a=leaves[j],b=leaves[(j+1)%n];
    const side=tint(color,.8+rand()*.29);
    m.tri(side,a,b,top,F.leaf);
    if(!low||willow)m.tri(tint(side,.72),a,b,center,F.leaf);
    const count=low?(willow?1:0):2;
    for(let i=0;i<count;i++) {
      const f=rand(), X=a[0]+(b[0]-a[0])*f, Z=a[2]+(b[2]-a[2])*f, Y=a[1]+(b[1]-a[1])*f;
      const dx=(X-x)*.32,dz=(Z-z)*.32;
      const drop=willow?(7+rand()*13):h*(.24+rand()*.55);
      const c=tint(color,.85+.42*rand());
      const A=[X-dz*.28,Y,Z+dx*.28,.62],B=[X+dz*.37,Y+.55,Z-dx*.37,.63];
      if(willow) {
        const C=[X+dx-dz*.28,Y-drop*.32,Z+dz+dx*.28,1.18],D=[X+dx+dz*.27,Y-drop*.32,Z+dz-dx*.27,1.18];
        m.face(c,A,B,D,C,F.leaf);
        m.tri(tint(c,1.12),C,D,[X+dx*1.17,Y-drop,Z+dz*1.03,2.53],F.leaf);
      } else m.tri(c,A,B,[X+dx,Y-drop,Z+dz,1.45],F.leaf);
    }
  }
}
function tree(m,variant,low) {
  const rand=random(329+variant*87),willow=variant===0,small=variant===3;
  const tones=[0x688f42,0x467b53,0xc48c39,0x739243];
  if(!small){
    m.beam(trunk,[0,-.4,0],[1.6,11,-1],2.5,1.93,6);
    m.beam(trunk,[1.6,11,-1],[-1.1,22,2],1.85,1.22,5);
    m.beam(trunk,[.2,15,0],[5.1,24,-2],1.8,.88,5);
  }
  const n=low?(small?2:willow?9:6):(small?3:willow?11:9);
  for(let i=0;i<n;i++){
    const a=2.39996*i,r=Math.sqrt(i/n)*(small?6:willow?13:12);
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    const y=small?2.8+rand()*3:(willow?33:30)-i*.88+rand()*4;
    if(!small) {
      const elbow=[x*.66+1.8,y-7,z*.52-.6];
      m.beam(trunk,[.4,15,-.1],elbow,1.21,.83);
      m.beam(trunk,elbow,[x,y,z],.8,.47);
    }
    const size=(small?3.7:willow?5.83:7.1)*(1+rand()*.36);
    spray(m,rand,x,y,z,size,tint(tones[variant],1.14-i*.035),willow,low);
    if(!small && !low) spray(m,rand,x+3,y+3,z+3,size*.52,tint(tones[variant],1.28-i*.033),false,true);
  }
}

// Hundreds of saplings share four crown meshes. Only river-facing instances
// acquire a second transform in the reflection batch.
export function groves(scene,lighting,low,views) {
  const sets=[[],[],[],[]];
  function add(kind,x,z,size,angle,mirror=false) {
    sets[kind].push({x,z,size,angle,mirror});
  }
  function build() {
    sets.forEach((items,kind)=>{
      if(!items.length)return;
      const m=workshop();
      tree(m,kind,low);
      const g=m.geometry();
      function batch(list,mat,reflected) {
        if(!list.length)return;
        const mesh=new InstancedMesh3D(g,mat,list.length);
        mesh.name=reflected?'Overhanging branches':'Riverside garden '+kind;
        mesh.castShadow=!reflected;
        list.forEach(({x,z,size,angle},i)=>{
          mesh.setTransformAt(i,[x,0,z],[0,-Math.sin(angle*.5),0,Math.cos(angle*.5)],size);
        });
        scene.addChild(mesh);
        views.grove(mesh,list,reflected);
      }
      batch(items,lighting.solid,false);
      batch(items.filter(p=>p.mirror),lighting.mirror,true);
    });
  }
  return {add,build};
}
export function reeds(m,rand,count) {
  for(let i=0;i<count;i++){
    const x=rand()*9,z=rand()*4,y=3+rand()*6;
    const c=i%3===0?0x779436:i%3===1?0xa1ab4d:0x647d41;
    const a=x-2+rand()*5;
    m.tri(c,[x,0,z],[x+.9,0,z+.55],[a,y,z+rand()*3,1],F.leaf);
  }
}
