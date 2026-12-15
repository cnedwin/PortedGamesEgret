// World-space guide marks. Simulation owns the contacts and the collection
// ledger. The renderer only reads the few rows the runner can see ahead.
import {
 Object3D,InstancedMesh3D,createStandardMaterial3D,createUnlitMaterial3D,
 Texture3D,disposeSubtree3D,quatFromEuler
} from '@egret/engine/world3d';
import {beadMesh,wellMesh} from './press/motifs.mjs';
import {markPlane} from './press/die.mjs';

function softness(){
 const n=64,data=new Uint8Array(n*n*4).fill(255);
 for(let y=0,i=3;y<n;y++)for(let x=0;x<n;x++,i+=4){
  const r=Math.hypot(x-31.5,y-31.5)/32;
  data[i]=255*Math.max(0,1-r*r)**3;
 }
 return new Texture3D({width:n,height:n,data},{mipmaps:true,wrapS:'clamp',wrapT:'clamp'});
}

const white=[2.1,1.76,.91],gold=[2.45,1.18,.12],shadow=[.042,.012,.018],mist=[.12,1.08,.88];
const q=[0,0,0,1],flat=[0,0,0,1],front=[0,0,0,1];
quatFromEuler(front,1.11,0,0);
function place(pool,x,y,z,rot,sx,sy,sz,color){
 const i=pool.count++;
 pool.setTransformAt(i,[x,y,z],rot,[sx,sy,sz]);
 if(color)pool.setColorAt(i,...color);
}
export function createTrail(scene){
 const root=scene.addChild(new Object3D());
 const pools=[];
 function batch(name,g,m,cap,colors=false){
  const pool=new InstancedMesh3D(g,m,cap);
  pool.name=name;pool.count=0;pool.castShadow=false;pool.frustumCulled=false;
  pool.visible=false;
  if(colors)pool.setColorAt(0,1,1,1);
  root.addChild(pool);pools.push(pool);
  return pool;
 }
 const metal={vertexColors:true,side:'double'};
 const gems=batch('Ink drops',beadMesh(),createStandardMaterial3D({
  ...metal,roughness:.29,metallic:.21,emissive:[.025,.095,.071]
 }),48);
 const wells=batch('Inkstones',wellMesh(),createStandardMaterial3D({...metal,roughness:.52,metallic:.13}),12);
 const plane=markPlane();
 const light=batch('Ink underlight',plane,createUnlitMaterial3D({
  map:softness(),alphaMode:'blend',opacity:.61,depthWrite:false,side:'double'
 }),96,true);
 light.renderOrder=3;
 const flecks=batch('Gold inlay',plane,createUnlitMaterial3D({side:'double'}),112,true);
 function update(s,show,reduced){
  root.visible=show;
  if(!show)return;
  for(const p of pools)p.count=0;
  const clock=reduced?0:s.time;
  for(let r=Math.max(0,s.row-2);r<Math.min(s.course.rows.length,s.row+8);r++){
   for(const id of s.course.rows[r]){
    const t=s.tiles[id];
    if(!t.visible||!t.active||t.z>s.z+9||t.z<s.z-46)continue;
    const w=t.well;
    if(w){
     const u=s.spent.has(w.id)?w.id===s.bump?Math.min(1,s.bumpAge*6):1:0;
     if(u<1){
      const x=t.x+w.x,z=t.z+w.z,scale=1-u*u;
      place(wells,x,t.y-.04,z,flat,w.w,w.h*scale,w.d);
      place(light,x,t.y+.055,z,flat,w.w*.83*scale,1,w.d*.85,shadow);
     }
    }
    for(const p of t.drops){
     const x=t.x+p.x,y=t.y+p.y,z=t.z+p.z;
     if(s.collected.has(p.id)){
      if(!reduced&&s.beadPulse>0&&s.lastDrop===p.id){
       const f=s.beadPulse,age=1-f;
       for(let i=0;i<10;i++){
        const theta=i*2.4,rad=.17+age*(.73+i*.042),size=.043*f;
        quatFromEuler(q,1.19,0,theta);
        place(flecks,x+Math.sin(theta)*rad,y+age+Math.cos(theta)*rad*.74,z-.6*age,q,size,1,size*1.67,i%2?gold:mist);
       }
      }
      continue;
     }
     const phase=p.id*1.39+clock*3.4;
     const h=y+(reduced?0:.052*Math.cos(phase)),far=Math.min(1,Math.max(0,(s.z-z-4)/20));
     const k=1.48+far*.36;
     quatFromEuler(q,-.19,.49*Math.sin(phase),.068*Math.sin(phase*.8));
     place(gems,x,h,z,q,k,k,k);
     place(light,x,h,z-.06,front,.54,1,.58,mist);
     if(p.y<1&&p.z>-t.d*.5+.45)place(light,x,t.y+.064,z,flat,.34,1,.21,shadow);
     if(s.z-z>18)continue;
     const twinkle=.024+.077*Math.max(0,Math.cos(phase*1.18))**6;
     place(flecks,x-.155,h+.20,z+.067,front,twinkle,1,.015,white);
     place(flecks,x-.155,h+.20,z+.067,front,.013,1,twinkle*1.42,white);
    }
   }
  }
  if(!reduced&&s.started&&s.speed>7&&(s.draft>0||s.wind>0)){
   const tail=Math.min(1,Math.max(s.wind,s.draft)*3);
   for(let i=0;i<12;i++){
    const u=(i*.618+clock*1.75)%1;
    const dx=(i%2?1:-1)*(.62+.049*i);
    const y=s.y+.18+(.43*i)%1.12;
    place(flecks,s.x+dx,y,s.z-.86+u*3.08,flat,.012*tail*Math.sin(u*Math.PI),1,.16+u*.19,i%3?white:mist);
   }
  }
  for(const p of pools)p.visible=p.count>0;
 }
 return {update,dispose:()=>disposeSubtree3D(root)};
}
