// World-space guide marks. Simulation owns the contacts and the collection
// ledger. The renderer only reads the few rows the runner can see ahead.
import {
 Object3D,InstancedMesh3D,createStandardMaterial3D,createUnlitMaterial3D,
 Texture3D,createGeometry3D,disposeSubtree3D,quatFromEuler
} from '@egret/engine/world3d';
import {beadMesh,wellMesh} from './press/motifs.mjs';
import {markPlane} from './press/die.mjs';
import {createFlight} from './fox/flight.mjs';

// The fold catches the light at a different angle on each side. Both
// pickup glints and the flying gold leaf use this single four-face kite.
function leaf(){
 return createGeometry3D({
  positions:[-1,0,0,0,0,-1,1,0,0,0,0,1,0,.03,0],
  colors:[.52,.37,.28, 1,.97,.8, .8,.58,.36, 1,1,1, 1.4,1.22,1.12],
  indices:[0,1,4,1,2,4,2,3,4,3,0,4]
 });
}

function softness(){
 const n=64,data=new Uint8Array(n*n*4).fill(255);
 for(let y=0,i=3;y<n;y++)for(let x=0;x<n;x++,i+=4){
  const r=Math.hypot(x-31.5,y-31.5)/32;
  data[i]=255*Math.max(0,1-r*r)**3;
 }
 return new Texture3D({width:n,height:n,data},{mipmaps:true,wrapS:'clamp',wrapT:'clamp'});
}

const ribbon=[.015,.32,.31],crest=[.055,.59,.57];
const tips=[[-1,quatFromEuler([0,0,0,1],0,-.55,0)],[1,quatFromEuler([0,0,0,1],0,.55,0)]];
const white=[2.1,1.76,.91],shadow=[.042,.012,.018],mist=[.12,1.08,.88];
const q=[0,0,0,1],flat=[0,0,0,1],front=[0,0,0,1];
quatFromEuler(front,1.11,0,0);
const at=[0,0,0],scale3=[1,1,1];
function place(pool,x,y,z,rot,sx,sy,sz,color){
 if(pool.count===pool.capacity)return;
 const i=pool.count++;
 at[0]=x;at[1]=y;at[2]=z;
 scale3[0]=sx;scale3[1]=sy;scale3[2]=sz;
 pool.setTransformAt(i,at,rot,scale3);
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
 const flecks=batch('Gold inlay',leaf(),createUnlitMaterial3D({side:'double',vertexColors:true}),152,true);
 const flight=createFlight(root,(x,y,z,size,length,angle,color)=>{
  quatFromEuler(q,1.12,angle,.19*Math.sin(angle));
  place(flecks,x,y,z,q,size,1,size*length,color);
 });
 function update(s,show,reduced){
  root.visible=show;
  if(!show){flight.reset();return;}
  if(!reduced&&(s.mode==='pause'||s.mode==='settings'))return;
  for(const p of pools)p.count=0;
  const clock=reduced?0:s.time;
  for(let r=Math.max(0,s.row-2);r<Math.min(s.course.rows.length,s.row+8);r++){
   for(const id of s.course.rows[r]){
    const t=s.tiles[id];
    if(!t.visible||!t.active||t.z>s.z+9||t.z<s.z-46)continue;
    // Draw wind chevrons on the two borders, with the existing ink/leaf pools.
    // Keep the path centre clear for the contact shadow even with the wings open.
    if(t.lane===1){
     const travel=reduced?.5:(clock*1.32+t.laneStep*.2)%1;
     for(let edge=-1;edge<=1;edge+=2){
      const x=t.x+edge*t.w*.38,z=t.z+1.95-travel*3.9;
      place(flecks,x,t.y+.059,t.z,flat,.045,1,t.d*.39,ribbon);
      for(const [dir,rot] of tips)
       place(flecks,x+.115*dir,t.y+.075,z,rot,.088,1,.31,crest);
     }
    }
    if(t.stamp&&!t.taken)place(light,t.x,t.y+.06,t.z,flat,.87,1,.51,shadow);
    const w=t.well;
    if(w?.glyph&&!(s.glyphs&(1<<w.slot)))place(light,t.x+w.x,t.y+.06,t.z+w.z,flat,.92,1,.52,shadow);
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
     if(s.collected.has(p.id))continue;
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
  flight.update(s,reduced);
  for(const p of pools)p.visible=p.count>0;
 }
 return {update,dispose:()=>disposeSubtree3D(root)};
}
