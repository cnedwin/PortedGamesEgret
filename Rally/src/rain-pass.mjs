// Jiangnan surface maps are baked once with tools/bake-rain.mjs. Use the same
// Egret texture loaders and ownership rules on both World3D backends.
import { Mesh3D, createGeometry3D, createUnlitMaterial3D, InstancedMesh3D } from '@egret/engine/world3d';
import { quads, scatterSource, paintTexture } from './shapes.mjs';

import { courseById } from './rally-courses.mjs';

async function loadLayer(loadTexture,key,sky) {
  const url=new URL('../assets/jiangnan/'+key+'.jpg',import.meta.url);
  return loadTexture(url,{ colorSpace:sky||key==='slate'?'srgb':'linear',
    // Leave the per-layer fallback enough time for a checked mirror retry.
    maxBytes:600000,signal:AbortSignal.timeout(30000),anisotropy:sky?1:8,
    wrapS:sky?'repeat':'clamp',wrapT:sky?'clamp':'repeat' });
}

export async function loadRainPass(loadTexture,scope,id='jiangnan'){
  const maps={},sky=courseById(id).sky;
  await Promise.all([sky,'slate','cut','wet'].map(async key=>{
    try{
      maps[key]=scope.use(await loadLayer(loadTexture,key,key===sky));
    }catch{ /* Each layer can fall back to the procedural scene independently. */ }
  }));
  return maps;
}

// Deduplicate two rapid menu selections. Only fetch a course panorama once
// a player previews the route. An old completion cannot replace the live sky.
export function requestHorizon(loadTexture,scope,maps) {
  const pending=new Map();
  return id=>{
    const key=courseById(id).sky;
    if (maps[key])return Promise.resolve(maps[key]);
    if (!pending.has(key))pending.set(key,loadLayer(loadTexture,key,true)
      .then(texture=>maps[key]=scope.use(texture)).finally(()=>pending.delete(key)));
    return pending.get(key);
  };
}

// A distant 360° skyline with a continuous horizon, independent of lap position.
// World objects and nearer ridges retain parallax, distant haze has no camera bob.
export function addHorizon(scene, map) {
  if(!map)return;
  const positions=[],uvs=[],indices=[];
  for(let i=0;i<=144;i++) {
    const u=i/144,a=(u-.5)*Math.PI*2;
    for(const y of [-.16,1]){
      positions.push(Math.cos(a)*800, y*800, Math.sin(a)*800);
      uvs.push(u,(y+.16)/1.16);
    }
    const j=2*i;
    if(i)indices.push(j-2,j,j-1,j-1,j,j+1);
  }
  const mesh=new Mesh3D(createGeometry3D({positions,uvs,indices}),
    createUnlitMaterial3D({map,color:0xffffff,side:'double',fog:false,depthWrite:true}));
  mesh.name='Southern ranges';
  mesh.frustumCulled=false;
  mesh.castShadow=mesh.receiveShadow=false;
  mesh.renderOrder=-15;
  scene.addChild(mesh);
  return mesh;
}

// A volume of local drizzle. Each strip follows a continuous world-space
// trajectory between wraps, independent of camera rotation and frame rate.
export function addRain(scene) {
  const random=scatterSource(1610);
  const n=350, data=new Float32Array(n*4);
  const rain=new InstancedMesh3D(quads([[[0,0,0],[.007,0,0],[-.023,.162,.002]],[[0,0,0],[0,0,.007],[-.023,.162,.002]]]),
    createUnlitMaterial3D({color:0xf8f8ef,opacity:.26,alphaMode:'blend',side:'double',depthWrite:false}),n);
  rain.castShadow=rain.receiveShadow=false;
  rain.frustumCulled=false;
  rain.name='Lake drizzle';
  for(let k=0;k<n;k++) {
    const j=4*k;
    data[j]=random()*38;data[j+1]=random()*13;data[j+2]=random()*38;data[j+3]=.6+random()*.6;
    rain.setTransformAt(k,[0,0,0],undefined,data[j+3]);
  }
  scene.addChild(rain);
  const loop=(a,m)=>a-m*Math.floor(a/m);
  return (camera,time,enabled)=>{
    rain.visible=enabled;
    if(!enabled)return;
    const p=camera.position,m=rain.instanceMatrices;
    for(let k=0;k<n;k++){
      const j=4*k,i=16*k;
      const x=loop(data[j]-p[0]+time*1.12,38)-19;
      const z=loop(data[j+2]-p[2],38)-19;
      m[i+12]=p[0]+x;
      m[i+14]=p[2]+z;
      m[i+13]=p[1]+(x*x+z*z<5?10:loop(data[j+1]-time*8.9*data[j+3],13)-5);
    }
    rain.instanceVersion++;
  };
}

// Clip only an arch that straddles the segment between the camera and driver.
// Its logical boost trigger stays active. Looking back reverses the segment.
export function crossesGate(eye, driver, gate) {
  const x = eye[0] - gate.x, z = eye[2] - gate.z;
  if (x*x + z*z > 14*14 || Math.abs(driver.y - gate.y) > 5) return false;
  const nx = Math.sin(gate.heading), nz = Math.cos(gate.heading);
  const cameraSide = x*nx + z*nz;
  const kartSide = (driver.x - gate.x)*nx + (driver.z - gate.z)*nz;
  if (Math.abs(cameraSide) > .85 && cameraSide*kartSide > 0) return false;
  const distance = cameraSide - kartSide;
  const t = Math.abs(distance) > .001 ? Math.min(1, Math.max(0, cameraSide / distance)) : 0;
  const along = (x + t*(driver.x - eye[0]))*nz - (z + t*(driver.z - eye[2]))*nx;
  return Math.abs(along) < gate.halfWidth + 2;
}

// Keep all simulation objects. Only compact immutable instance lists, and only
// after the camera has travelled far enough to cross a conservative guard band.
export function sceneryWindow(scene, gates = [], gateMeshes) {
  const pools=[];
  for(const m of scene.children){
    if(!m.isInstanced || !m.count || m.name?.startsWith('Jiangnan-'))continue;
    const source=m.instanceMatrices.slice(0,m.count*16), colors=m.instanceColors?.slice(),n=m.count;
    const radius=m.geometry.boundingSphere?.[3]??0;
    const guard=Math.max(32,Math.min(100,radius+20));
    pools.push({m,source,colors,n,guard,isGate:gateMeshes?.has(m),last:new Int32Array(n).fill(-1)});
  }
  let x0=Infinity,z0=Infinity,heading=Infinity,aspect=0,fov=0;
  const hidden = new Uint8Array(gates.length);
  return (camera, driver)=>{
    let visibilityChanged = false;
    for (let i=0; i<gates.length; i++) {
      const next = driver && crossesGate(camera.position, driver, gates[i]) ? 1 : 0;
      if (hidden[i] !== next) { hidden[i] = next; visibilityChanged = true; }
    }
    const {position:[x,,z],matrixWorld:w}=camera;
    const yaw=Math.atan2(-w[8],-w[10]);
    const stationary = Math.abs(x-x0)+Math.abs(z-z0)<4 && Math.abs(heading-yaw)<.055 &&
      aspect===camera.aspect && Math.abs(fov-camera.fov)<3;
    if (stationary && !visibilityChanged) return;
    if (!stationary) { x0=x;z0=z;heading=yaw;aspect=camera.aspect;fov=camera.fov; }
    const fx=Math.sin(yaw), fz=Math.cos(yaw);
    const half=Math.atan(aspect*Math.tan(fov*Math.PI/360))+.13;
    const sine=Math.sin(half),cosine=Math.cos(half);
    for(const {m,source,colors,n,guard,isGate,last} of pools){
      if (stationary && !isGate) continue;
      let count=0,changed=false;
      for(let j=0;j<n;j++){
        if (isGate && hidden[j]) continue;
        const i=j*16,dx=source[i+12]-x,dz=source[i+14]-z;
        const d2=dx*dx+dz*dz;
        if(d2>(326+guard)**2)continue;
        // Include shadow casters and potential lake reflections just outside the frustum.
        if(d2>62*62 && Math.abs(dx*fz-dz*fx)*cosine-(dx*fx+dz*fz)*sine>guard)continue;
        if(last[count]!==j){
          last[count]=j;
          for(let q=0;q<16;q++)m.instanceMatrices[16*count+q]=source[i+q];
          if(colors)for(let q=0;q<m.instanceColorSize;q++)m.instanceColors[m.instanceColorSize*count+q]=colors[j*m.instanceColorSize+q];
          changed=true;
        }
        count++;
      }
      m.count=m.splitDetail?.(x,z,count) ?? count;
      if(changed)m.instanceVersion++;
    }
  };
}

// Reuse a single, slope-matched strip for the lanterns' light on the wet
// stone. Never draw a second world camera to reflect a small light source.
export function addLamplight(scene,track,markers) {
  const positions=[],uvs=[],indices=[];
  for (const centre of markers) {
    for(let i=0;i<=10;i++){
      const s=centre+(i-5)*2.8;
      const half=track.halfWidth[track.sample(s,0,{}).index];
      const base=positions.length/3;
      for (const side of [-1,1]) {
        const p=track.sample(s,half*side,{});
        positions.push(p.x,p.y+.056,p.z);
        uvs.push((side+1)*.5,i/10);
      }
      if(i)indices.push(base-2,base-1,base,base-1,base+1,base);
    }
  }
  const random=scatterSource(927);
  const ripple=Array.from({length:256},()=>random()-.5);
  const map=paintTexture(256,256,(x,y)=>{
    const u=x/127.5-1,v=y/127.5-1,dy=ripple[y];
    const d=Math.abs(u)+dy*.076+(random()-.5)*.042;
    const edge=Math.min(1,12*(1-Math.abs(u)));
    const streak=Math.exp(-(((d-.78)*10)**2))*.46+Math.exp(-(((d-.58)*16)**2))*.34;
    const light=(.12+.17*d+streak)*Math.exp(-v*v*5)*edge*(.82+.62*dy);
    return [255,139,54,Math.round(light*248)];
  });
  const glow=new Mesh3D(createGeometry3D({positions,uvs,indices}),
    createUnlitMaterial3D({color:[1.12,.86,.7],map,side:'double',alphaMode:'blend',blending:'additive',depthWrite:false}));
  glow.name='Light beneath the moon gates';
  glow.castShadow=glow.receiveShadow=false;
  scene.addChild(glow);
}
