// Shared draws for trays, central keys, margin keys and glyphs.
// The collision plane comes from the simulation, including the
// depression of the key. All animation follows that same plane.
import {
  Object3D, InstancedMesh3D, Mesh3D, createStandardMaterial3D, createSurfaceMaterial3D,
  createUnlitMaterial3D, createCustomShader3D, disposeSubtree3D, mat4Compose, quatFromEuler
} from '@egret/engine/world3d';
import { platform, typeface, sealCase, wingCase, markPlane, linear, boat, escapement } from './press/die.mjs';
import { plates, stain, dryBrush } from './press/grain.mjs';
import { compose, sortMesh, drawCells, cellAt, stepCells } from './press/composition.mjs';
import { makeFolds } from './press/fold.mjs';
import { randomFrom } from './press/cuts.mjs';

const ink=linear(0x1a3d43), cinnabar=linear(0xb62218), fresh=linear(0x172330);
const jade=linear(0x095661), gold=[2.9,1.24,.18], warm=[1.18,.98,.76];
// Egret tracks instance transforms and colours independently. Compare the
// actual float32 values in this slot, even when a scroll reorders the pool.
const flat=new Float32Array(16),tilted=new Float32Array(16);
flat[15]=1;
function place(mesh,x,y,z,w,h,d,tint,rot) {
  const i=mesh.count++,m=mesh.instanceMatrices,j=i*16;
  const next=rot?tilted:flat;
  if(rot)mat4Compose(tilted,[x,y,z],rot,[w,h,d]);
  else {
    flat[0]=w;flat[5]=h;flat[10]=d;
    flat[12]=x;flat[13]=y;flat[14]=z;
  }
  // A glyph slot can switch from a rotating seal to a flat impression.
  for(let k=14;k>=0;k--)if(m[j+k]!==next[k]){
    mesh.setMatrixAt(i,next);
    break;
  }
  if(tint){
    const c=mesh.instanceColors,k=i*3;
    if(c[k]!==Math.fround(tint[0])||c[k+1]!==Math.fround(tint[1])||c[k+2]!==Math.fround(tint[2]))
      mesh.setColorAt(i,tint[0],tint[1],tint[2]);
  }
}
function underfoot(state) {
  if (state.grounded && state.standing>=0) return state.tiles[state.standing];
  let near;
  for (const t of state.tiles) {
    if (!t.visible || !t.active || state.y<t.y-.02 || state.y-t.y>3.6) continue;
    if (Math.abs(t.z-state.z)<=t.d/2 && Math.abs(t.x-state.x)<=t.w/2 && (!near||near.y<t.y)) near=t;
  }
  return near;
}
function powder(root,batch,reduced,plane,layouts){
  const offset=(t,x,z)=>layouts[t.id]?cellAt(layouts[t.id],x,z).height:0;
  const decal=(name,order)=>{
    const node=new Mesh3D(plane,createUnlitMaterial3D({
      map:stain(name),alphaMode:'blend',depthWrite:false,fog:false
    }));
    node.material.shader=createCustomShader3D({
      key:'press-wash-edge',
      glsl:`
        vec4 customFragment(vec4 color, vec3 wp, vec3 normal, vec2 uv) {
          vec2 side=uCustom[0].zw-abs(wp.xz-uCustom[0].xy);
          return vec4(color.rgb, color.a*smoothstep(0.,.062,min(side.x,side.y)));
        }`,
      wgsl:`
        fn customFragment(color:vec4f, wp:vec3f, normal:vec3f, uv:vec2f) -> vec4f {
          let side=material.custom[0].zw-abs(wp.xz-material.custom[0].xy);
          return vec4f(color.rgb, color.a*smoothstep(0.,.062,min(side.x,side.y)));
        }`
    });
    node.visible=false;
    node.name=name;
    node.renderOrder=order;
    node.receiveShadow=false;
    return root.addChild(node);
  };
  const shadow=decal('shadow',5);
  const wash=decal('ink',4);
  const flakes=batch('Flecks',plane,createUnlitMaterial3D({side:'double'}),64,true);
  const rng=randomFrom(31976);
  const bits=Array.from({length:64},()=>({life:0}));
  let printing=false, next=0, oldId=-1, lastZ=0, oldTime=-1, wasDown=false, hit=-1, age=1, dx=0,dz=0;
  function burst(x,y,z,kind) {
    const gilded=kind==='seal'||kind==='perfect';
    const count=reduced?2:gilded?9:5;
    for(let j=0;j<count;j++){
      const a=Math.PI*2*(j+.4*rng())/count;
      const speed=(gilded?2.45:1.68)*(.58+.65*rng());
      const p=bits[next++%bits.length];
      p.x=x+.21*Math.cos(a);p.y=y+.12;p.z=z+.17*Math.sin(a);
      p.vx=Math.cos(a)*speed;p.vz=Math.sin(a)*speed;
      p.vy=(kind==='perfect'?.7:1.3)+rng()*1.45;
      p.life=p.span=(reduced?.17:.31)+rng()*.12;
      p.turn=a;p.size=.018+rng()*.03;
      p.color=gilded ? (j%4?gold:warm) : kind==='jump'||j%3===0 ? warm:ink;
    }
  }
  function update(dt,state){
    const {x,y,z,time,mode,standing,grounded}=state;
    if(mode==='pause')dt=0;
    const reset=oldTime<0||time<oldTime||Math.abs(z-lastZ)>4||mode==='fall';
    if(reset){
      age=1;
      for(const p of bits)p.life=0;
    }
    const tile=underfoot(state);
    shadow.visible=!!tile;
    if(tile) {
      const h=Math.max(0,y-tile.y), size=.52/(1+.15*h);
      shadow.setPosition(x,tile.y+offset(tile,x-tile.x,z-tile.z)+.035,z+.008).setScale(size,1,size*.72);
      shadow.material.shader.uniforms.set([tile.x,tile.z,tile.w*.49,tile.d*.49]);
      shadow.material.opacity=.98/(1+.42*h);
    }
    age+=dt;
    if((state.stamp??0)>.5) {
      if(!printing && tile) {
        hit=tile.id;age=0;dx=x-tile.x+.22;dz=z-tile.z+.35;
        burst(tile.x+dx,tile.y,tile.z+dz,'perfect');
      }
      printing=true;
    }else printing=false;
    if(!reset && mode==='play'){
      if(grounded && (!wasDown||standing!==oldId) && tile){
        hit=tile.id;age=0;dx=x-tile.x;dz=z-tile.z;
        const perfect=Math.abs(dx)<tile.w*.32 && Math.abs(dz)<tile.d*.34;
        burst(x,tile.y,z,perfect?'perfect':'ink');
      }else if(wasDown && !grounded && state.vy>0)burst(x,y,z,'jump');
    }
    oldId=standing;wasDown=grounded;lastZ=z;oldTime=time;
    wash.visible=age<.34 && hit>=0;
    if(wash.visible){
      const hitTile=state.tiles[hit], k=age/.34;
      const radius=.34+(reduced?.36:hit===0?1.6:.76)*(1-(1-k)**3);
      wash.setPosition(hitTile.x+dx,hitTile.y+offset(hitTile,dx,dz)+.03,hitTile.z+dz).setScale(radius,1,radius*.88);
      wash.material.shader.uniforms.set([hitTile.x,hitTile.z,hitTile.w*.49,hitTile.d*.49]);
      wash.material.opacity=.85*(1-k*k);
    }
    const q=[0,0,0,1];
    for(const p of bits){
      if(p.life<=0)continue;
      p.life-=dt;
      if(p.life<=0)continue;
      const a=p.span-p.life, r=p.size*Math.sqrt(p.life/p.span);
      quatFromEuler(q,p.turn+a*9,p.turn+a*7,a*8);
      place(flakes,p.x+p.vx*a,p.y+p.vy*a-4.25*a*a,p.z+p.vz*a,r,1,r*1.74,p.color,q);
    }
  }
  return {burst,update};
}

const behind=15,forward=80;
// Course rows are ordered by decreasing z. Budget the busiest fixed span,
// plus every moving platform in case it crosses either edge of the span.
function windowCapacity(tiles){
  const fixed=tiles.filter(t=>t.motion==='fixed');
  let first=0,peak=0;
  for(let last=0;last<fixed.length;last++){
    while(fixed[first].z-fixed[last].z>behind+forward)first++;
    peak=Math.max(peak,last-first+1);
  }
  return peak+(tiles.length-fixed.length);
}

export function createPress(scene,course,{reduced=false}={}) {
  const {chapter=0,tiles}=course;
  const root=new Object3D();
  root.name='Skybound · type chase';
  scene.addChild(root);
  const batches=[],slots=windowCapacity(tiles);
  function batch(name,geometry,material,capacity=slots,colored=false){
    const mesh=new InstancedMesh3D(geometry,material,capacity);
    mesh.name=name;
    mesh.count=0;
    mesh.visible=false;
    if(colored) mesh.setColorAt(0,1,1,1);
    root.addChild(mesh);batches.push(mesh);
    return mesh;
  }
  const maps=plates();
  const board=createStandardMaterial3D({
    name:'Pearwood and brass',vertexColors:true,side:'double',roughness:1,metallic:1,
    ...maps, normalScale:.68,environmentIntensity:.67
  });
  const pigment=createStandardMaterial3D({
    name:'Ink relief',vertexColors:true,map:dryBrush(),alphaMode:'mask',alphaCutoff:.64,roughness:.78,metallic:.025,side:'double'
  });
  const layouts=tiles.map(t=>compose(t,chapter));
  const centres=batch('Book hand',sortMesh(false),board,slots*3,true);
  const margins=batch('Commentary',sortMesh(true),board,slots*8,true);
  // Keep the distant types in separate batches so the shadow frustum can
  // reject them. Both ranges share the same geometry, material and level of detail.
  const farCentres=batch('Distant book hand',centres.geometry,board,slots*3,true);
  const farMargins=batch('Distant commentary',margins.geometry,board,slots*8,true);
  const bodies=new Map(),letters=new Map();
  const groupKey=t=>layouts[t.id]?t.kind+'-tray':t.kind;
  function letter(glyph) {
    if(!letters.has(glyph))letters.set(glyph,batch('Type · '+glyph,typeface(glyph),pigment,slots*3+3,true));
    return letters.get(glyph);
  }
  for(const t of tiles){
    const key=groupKey(t);
    if(!bodies.has(key))bodies.set(key,batch('Chase · '+key,platform(t.kind,chapter,!!layouts[t.id]),board));
    if(layouts[t.id])for(const cell of layouts[t.id])letter(cell.glyph);
    letter(t.glyph);
    if(t.stamp)letter(t.stamp);
    if(t.well?.glyph)letter(t.well.glyph);
  }
  const basic=bodies.get('type-tray');
  const farTypes=basic&&batch('Chase · distant type-tray',basic.geometry,board);
  const wings=batch('Winged type',wingCase(),createUnlitMaterial3D({vertexColors:true,side:'double'}),9);
  // Keep the chased grain on each seal as it rocks. Retain the painted brass
  // and vermilion plates and their roughness, shared with the type trays.
  const chased=createSurfaceMaterial3D({
    name:'Engraved seal',surface:'metal',space:'object',scale:3.1,strength:.55,bump:.31,
    vertexColors:true,side:'double',roughness:1,metallic:1,...maps,normalScale:.68,environmentIntensity:.67
  });
  const cases=batch('Floating seal',sealCase(),chased);
  const ferry=chapter===1 ? batch('Lantern boat',boat(),board) : null;
  const dial=chapter===2 ? batch('Escapement',escapement(),board) : null;
  const plane=markPlane();
  const dust=powder(root,batch,reduced,plane,layouts);
  const folds=makeFolds(batch,place,board,reduced,slots,chapter);
  const present=new Uint8Array(tiles.length);
  let live=true;
  function update(dt,state){
    if(!live)return;
    const time=reduced?0:state.time;
    for(const pool of batches)pool.count=0;
    folds.start(state,dt);
    const rotation=[0,0,0,1];
    for(const t of state.tiles){
      const {x,y,z,w,d,kind,press=0}=t;
      const ahead=state.z-z;
      if(!t.visible||ahead>forward||ahead< -behind)continue;
      if(!folds.visible(t))continue;
      const layout=layouts[t.id];
      if(ahead>=-6 && ahead<10)folds.wet(t,time,!!layout);
      if(layout){
        const idle=y+.1*Math.sin(press*Math.PI);
        const near=ahead<34;
        place(!near&&kind==='type'?farTypes:bodies.get(groupKey(t)),x,idle-.22,z,w/4,1,d/5);
        stepCells(layout,state.mode==='pause'?0:dt,t,state,reduced);
        drawCells(layout,place,near?centres:farCentres,near?margins:farMargins,letters,t,near,t.row>=state.row&&t.row<=state.row+2);
      }else{
        place(bodies.get(kind),x,y,z,w/4,1-.08*Math.sin(press*Math.PI),d/5);
      }
      if(ferry && t.motion==='ferry')place(ferry,x,y,z,w/4,1,d/5);
      if(dial && (t.motion==='orbit'||t.motion==='tide')){
        quatFromEuler(rotation,0,t.motion==='orbit'?time*.53:-time*.17,0);
        const radius=Math.min(w,d*.92)/4;
        place(dial,x,y-.83,z,radius,1,radius,undefined,rotation);
      }
      const red=kind==='checkpoint'||kind==='finish'||kind==='gift'||kind==='start';
      const tint=press>.46?gold:t.ink?fresh:red?cinnabar:kind==='wind'?jade:ink;
      if(!layout){
        const width=Math.min(w*.55,d*.489);
        place(letters.get(t.glyph),x,y,z,width,1,Math.min(width*1.18,d*.62),tint);
      }
      const well=t.well;
      if(well?.glyph&&ahead<37&&ahead> -4&&!(state.glyphs&(1<<well.slot))){
        const bob=time*3.4+well.id;
        const height=y+2.28+.085*Math.sin(bob);
        quatFromEuler(rotation,1.29,0,.085*Math.cos(bob));
        place(wings,x+well.x,height,z+well.z,1,1,1,undefined,rotation);
        place(letters.get(well.glyph),x+well.x,height,z+well.z,.78,1,.78,gold,rotation);
      }
      if(!t.stamp)continue;
      if(t.taken) {
        if(present[t.id])dust.burst(x,y+1,z,'seal');
        present[t.id]=0;
      }else{
        present[t.id]=1;
        const float=y+1.02+.108*Math.sin(time*2.73+t.id);
        quatFromEuler(rotation,1.34,0,.145*Math.cos(time*1.94));
        place(cases,x,float,z,1,1,1,undefined,rotation);
        place(letters.get(t.stamp),x,float,z,.546,1,.546,[2.5,1.72,.66],rotation);
      }
    }
    folds.signal(state,time);
    dust.update(dt,state);
    for(const pool of batches)pool.visible=pool.count>0;
  }
  return {root,update,dispose(){
    if(!live)return;
    live=false;
    disposeSubtree3D(root);
  }};
}
