// Weather belongs to the current field. Nothing here owns the scanned maps,
// GLB geometry or simulated ground. Men, projectiles and cameras still use
// the authored terrain in describePlace().
import {
  Attribute3D, Geometry3D, Mesh3D, PlanarReflection3D, Texture3D, createGeometry3D,
  createDirectionalLight3D, createPointLight3D, createStandardMaterial3D, createUnlitMaterial3D
} from '@egret/engine/world3d';

import { fieldLight } from './field-art.mjs';
import { missionBoundary } from './mission-ring.mjs';
import { fieldLife } from './field-life.mjs';

const tau = 2 * Math.PI;
const waterY = .009;

// Reconstruct the wet patches from the same deterministic field used to
// bake county_clay (tools/assets/courtyard/weather.mjs). The edge follows
// the existing colour, relief and roughness down to the small stone flecks.
// No decoded texture readback, new asset or per-frame texture upload.
export function rainMask() {
  if (mask) return mask;
  const width = 128, data = new Uint8Array(width * width * 4);
  const values = new Float32Array(256 * 256);
  let seed = 62481;
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    values[i] = seed / 4294967296;
  }
  const field = (u, v, w, h) => {
    const x = w*u, y = h*v;
    const i = x|0, j = y|0, a = (i+1)%w, b = (j+1)%h;
    const sx = (x-i)**2 * (3-2*(x-i)), sy = (y-j)**2 * (3-2*(y-j));
    return (1-sy)*((1-sx)*values[i+j*256] + sx*values[a+j*256]) +
      sy*((1-sx)*values[i+b*256] + sx*values[a+b*256]);
  };
  for (let i = 0; i < width * width; i++) {
    const u = ((i % width)+.5) / width, v = (((i / width)|0)+.5) / width;
    const water = .39*field(u,v,5,8) + .26*field(u,v,12,19) + .15*field(u,v,21,36)
      + .105*field(u,v,51,72) + .056*field(u,v,189,235);
    const t = Math.max(0, Math.min(1, (water - .515) / .126));
    data[i*4] = data[i*4+1] = data[i*4+2] = 255;
    data[i*4+3] = Math.round(255*t*t*(3-2*t));
  }
  return mask = { width, height: width, data };
}
let mask;

export function rainPools() {
  const positions = [], normals = [], uvs = [], colors = [], indices = [];
  for (let row = 0; row <= 16; row++) for (let col = 0; col <= 16; col++) {
    const x = (col - 8) * 2.5, z = (row - 8) * 2.5;
    positions.push(x, waterY, z);
    normals.push(0, 1, 0);
    uvs.push(800 + x, 800 - z);
    const edge = Math.min(1, Math.max(0, (20 - Math.hypot(x,z)) / 6));
    colors.push(1, 1, 1, edge*(.78 + .22*Math.sin(x*.51)*Math.cos(z*.36)));
    if (col === 16 || row === 16) continue;
    const a = row*17 + col;
    indices.push(a,a+17,a+1, a+17,a+18,a+1);
  }
  return { positions, normals, uvs, colors, indices };
}

// Ground mist with a sunward tint and a broken upper edge. A single open
// cylinder, outside the playable area, gives depth without a fullscreen pass.
const banks = {
  county:  [0xc6d9ea, 0xffd19d, .23, 5.8],
  peach:   [0xf3c6c4, 0xffe1c2, .21, 4.4],
  bamboo:  [0x9bbbbb, 0xe6edbf, .14, 6.3],
  snow:    [0xb9cbe9, 0xe1edf7, .27, 4.8],
  palace:  [0x9f91c8, 0xffad74, .19, 3.8],
  pass:    [0x95c4c0, 0xd8e8c5, .25, 7.1],
  depot:   [0xb39173, 0xffcf8c, .21, 3.1],
  citadel: [0xb2a4d4, 0xffb382, .23, 5.2]
};

export function valleyMist(name, look, layout = []) {
  const [cool, warm, alpha, height] = banks[name];
  const [sx,,sz] = look.sun.dir, sun = Math.atan2(sx, sz);
  const positions = [], colors = [], indices = [];
  const n = 96;
  for (let i = 0; i < n; i++) {
    const a = tau * i / n;
    const k = Math.max(0, Math.cos(a - sun)) ** 3;
    const peak = height * (.96 + .19 * Math.sin(5*a) + .09 * Math.cos(13*a));
    const opacity = alpha * (.53 + .14 * Math.sin(19*a) + .21 * Math.sin(3*a) + .31 * k);
    const radius = look.radius + 1.6 + .6 * Math.sin(5*a);
    const at = (y, density, radiusOffset = 0) => {
      positions.push((radius + radiusOffset) * Math.sin(a), y, (radius + radiusOffset) * Math.cos(a));
      for (const shift of [16,8,0]) {
        const b = ((cool >> shift) & 255) / 255, l = ((warm >> shift) & 255) / 255;
        colors.push((b + k * (l - b)) ** 2.2);
      }
      colors.push(density * opacity);
    };
    const j = 4 * i, next = 4 * ((i + 1) % n);
    at(.015, 0, -2.8); at(.68, 1); at(peak * .45, .52); at(peak, 0);
    for (let row = 0; row < 3; row++) {
      const x = j + row, y = next + row;
      indices.push(x, y, x + 1, x + 1, y, y + 1);
    }
  }
  // Contact shade on the ground plane uses the same soft, unlit batch.
  // Vertex alpha softens the widening penumbra without a separate decal.
  const span = { tent:4.45, drum:1.9, banner:.94, supplies:2.1, haycart:2.6, bamboo:1.69,
    peach:1.98, peach2:1.81, boulder:1.67, snowrock:1.69, pine:1.6, brazier:1.29,
    watchtower:4.3, lion:2.2, hut:4.16, rack:1.58, campfire:1.2 };
  for (const item of layout) {
    const width = span[item.prop];
    if (!width) continue;
    const j = positions.length / 3;
    positions.push(item.x, .023, item.z);
    colors.push(.018, .019, .026, .52);
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12, x = width * Math.cos(a), z = .83 * width * Math.sin(a);
      positions.push(item.x + x, .023, item.z + z);
      colors.push(.018, .019, .026, 0);
      indices.push(j, j+i+1, j+(i+1)%12+1);
    }
  }
  return { positions, colors, indices };
}

// All copies of a standard share a streaming position buffer. Keep the
// cached prop untouched so menus and a later stage still get its rest shape.
export function clothWind(banners, owned) {
  const source = banners[0].geometry;
  const geometry = new Geometry3D();
  for (const [key, value] of source.attributes) if (key !== 'position') geometry.setAttribute(key, value);
  const rest = source.getAttribute('position').data;
  const position = new Attribute3D(new Float32Array(rest), 3);
  position.dynamic = true;
  geometry.setAttribute('position', position);
  if (source.index) geometry.setIndex(source.index.data);
  owned.push(geometry);
  // In camp.mjs the pole lies at z=0, cloth hangs in front of it below
  // the 6.43 m crossbar. Include the two streamers and the sewn fringe.
  const loose = [];
  for (let i = 0; i < rest.length; i += 3) {
    const x = rest[i], y = rest[i + 1], z = rest[i + 2];
    if (y < 1.8 || y >= 6.33 || (Math.abs(x) < .105 && z < .108)) continue;
    const slack = (6.33 - y) / 4.45;
    loose.push({ i, slack, phase: x * 3.2 + slack * 5.1 });
  }
  return {
    enable(active) { for (const mesh of banners) mesh.geometry = active ? geometry : source; },
    update(time) {
      const data = position.data;
      const gust = .22 + Math.sin(time * .86) * .11;
      for (const { i, slack, phase } of loose) {
        const bend = slack * Math.sin(phase - time * 2.82);
        data[i] = rest[i] + slack * gust + .07 * bend;
        data[i + 1] = rest[i + 1] + .066 * bend;
        data[i + 2] = rest[i + 2] + slack * gust * .66 + .17 * bend;
      }
      position.touch();
    }
  };
}

export function fieldWeather({ scene, root, renderer, name, look, layout, quality, ground, sun, hemi, banners, owned }) {
  const life = fieldLife(root, name, quality, owned);
  const drift = fieldDrift(root, name, quality, look.radius, layout, owned);
  const updateRing = missionBoundary(root, owned);
  if (name === 'citadel' || name === 'palace') {
    // The sunset is behind the north gate. Keep blue steel readable from
    // the south and let the existing orange firelight model the foreground.
    const court = createDirectionalLight3D({
      color: 0xc7dafa, intensity: name === 'citadel' ? .62 : .42, castShadow: false
    });
    court.name='court-fill';
    court.setPosition(-5, 3.2, 8);
    court.lookAt(0,1.3,0);
    root.addChild(court);
  }
  const haze = valleyMist(name, look, layout);
  fieldLight(haze, name, look, layout);
  const mistGeo = createGeometry3D(haze);
  const mistMat = createUnlitMaterial3D({ vertexColors: true, alphaMode: 'blend', side: 'double', depthWrite: false, fog: false });
  const mist = new Mesh3D(mistGeo, mistMat);
  mist.name = 'field-mist';
  mist.visible = name === 'county';
  root.addChild(mist);
  owned.push(mistGeo, mistMat);
  const cloth = banners.length ? clothWind(banners, owned) : null;
  let water, reflection, fill;
  const sunlight = sun.intensity, bounce = hemi.intensity, rough = ground.roughness;
  if (name === 'county') {
    fill=createPointLight3D({color:0xffe9d8, intensity:27, range:12, castShadow:false});
    fill.name='lineup-fill';
    fill.setPosition(-.4,3.15,4.75);
    root.addChild(fill);
    const shape = createGeometry3D(rainPools());
    const map = new Texture3D(rainMask(), { colorSpace:'linear', wrapS:'repeat', wrapT:'repeat', flipY:false, mipmaps:true });
    map.repeat.set(ground.map.repeat);
    owned.push(map);
    const material = createStandardMaterial3D({
      color: 0x3f3936, roughness: .41, metallic: .28, opacity: .76, map,
      vertexColors: true, depthWrite: false, normalMap: ground.normalMap, normalScale: .32
    });
    water = new Mesh3D(shape, material);
    water.name = 'rain-pools';
    water.visible = false;
    water.receiveShadow = true;
    shape.getAttribute('normal').dynamic = true;
    root.addChild(water);
    owned.push(shape, material);
  }
  let playing = false, time = 0, last = -1;
  const hidden = [root], plane = [0,1,0,-waterY];
  return function updateWeather(dt, game, camera, still) {
    const active = Boolean(game);
    life(dt, still);
    drift(dt, still);
    updateRing(game);
    if (active !== playing) {
      playing = active;
      cloth?.enable(active);
      mist.visible = active || name === 'county';
      if (water) {
        fill.visible = !active;
        water.visible = active;
        // Preserve the menu exposure when reusing this field. In the fight
        // bring up the silhouette on the shaded side of the character and
        // broaden the grazing specular lobe on the damp clay.
        sun.intensity = active ? sunlight * .78 : sunlight;
        hemi.intensity = active ? bounce * 1.38 : bounce;
        ground.roughness = active ? rough * 1.38 : rough;
      }
    }
    if (!playing) return;
    if (!still) time += dt;
    if (time - last >= 1/30 - 1e-6) {
      last = time;
      cloth?.update(time);
      if (water && quality !== 'low') {
        const normal = water.geometry.getAttribute('normal'), data = normal.data;
        for (let i = 0; i < data.length; i += 3) {
          const t = time*2.25 + i*.285;
          data[i] = .014*Math.sin(t) + .007*Math.cos(.54*t);
          data[i+2] = .006*Math.cos(time*1.94 + i*.95);
        }
        normal.touch();
      }
      mistMat.opacity = .91 + .09 * Math.sin(time * .57);
    }
    if (water && camera && quality === 'high' && renderer?.renderReflectionPass) {
      if (!reflection) {
        // A single small reflection for every pool. Hide the entire ground,
        // fortifications and incidental props, and skip all shadow passes.
        reflection = new PlanarReflection3D({ width: 320, height: 180 });
        reflection.shadows = false;
        water.material.reflectionMap = reflection.texture;
        water.material.reflectionDistortion = .064;
        water.material.reflectionStrength = 1.08;
        water.material.touch();
        owned.push(reflection);
      }
      if (!renderer.isContextLost) reflection.render(renderer, scene, camera, plane, hidden);
    }
  };
}

// A soft noise mask for blowing snow, drifting pollen and smoke. All cells
// share a single texture and material, even when a signal fire is alight.
function cloudMask(){
  const width=96,data=new Uint8Array(width*width*4);
  let seed=326199;
  const noise=Float32Array.from({length:64*64},()=>{
    seed=Math.imul(seed,1664525)+1013904223>>>0;
    return seed/4294967296;
  });
  const at=(u,v)=>{
    const x=u|0,y=v|0,k=x+y*64;
    const a=u-x,b=v-y;
    return (noise[k]*(1-a)+noise[k+1]*a)*(1-b)+(noise[k+64]*(1-a)+noise[k+65]*a)*b;
  };
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const u=x/(width-1),v=y/(width-1);
    const edge=Math.max(0,1-(u*2-1)**2-(v*2-1)**2);
    const n=at(u*6,v*6)*.51+at(u*13,v*13)*.27+at(u*27,v*27)*.14+at(u*61,v*61)*.08;
    const k=(x+y*width)*4;
    data[k]=data[k+1]=data[k+2]=255;
    data[k+3]=Math.round(255*edge*edge*Math.max(0,Math.min(1,(n-.21)*1.88)));
  }
  return {width,height:width,data};
}

const driftPalette={
  county:[0xffcf92,.21,1.3], peach:[0xffdfcf,.38,1.24], bamboo:[0xb9e5d0,.29,1.84],
  snow:[0xf4faff,.57,.73], palace:[0xffb172,.18,1.1], pass:[0xafb7a1,.32,1.5],
  depot:[0xfccb80,.42,.85], citadel:[0x928dbd,.38,1.45]
};

function fieldDrift(root,name,quality,radius,layout,owned){
  const positions=[],indices=[],colors=[],uvs=[],clouds=[];
  const [hue,alpha,altitude]=driftPalette[name];
  const low=quality==='low',gust=name==='snow'||name==='depot';
  const add=(cloud,tint)=>{
    const j=positions.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      positions.push(0,0,0);
      uvs.push(u,v);
      for(const shift of [16,8,0])colors.push((((tint>>shift)&255)/255)**2.2);
      colors.push(0);
    }
    indices.push(j,j+1,j+2,j+2,j+3,j);
    clouds.push(cloud);
  };
  const count=low?13:31;
  for(let i=0;i<count;i++){
    const a=2.39996*i,reach=radius+1.68+1.12*Math.sin(i*14.2);
    const c=Math.cos(a),s=Math.sin(a);
    add({x:reach*c,z:reach*s,y:altitude*(.61+.35*Math.sin(i*8.4)),phase:(.767*i)%1,
      dx:-s,dz:c,span:4.3+1.44*Math.cos(i*12.4),speed:(gust?.138:.062)*(.95+.22*s)},hue);
  }
  for(const item of layout){
    const beacon=item.prop==='beacon';
    if(!beacon&&!item.fire)continue;
    const steps=beacon?(low?6:12):(low?3:6);
    const k=1/Math.hypot(item.x,item.z);
    for(let j=0;j<steps;j++){
      add({x:item.x,z:item.z,y:beacon?item.height-.4:item.fire+.12,
        dx:-item.z*k,dz:item.x*k,phase:j/steps+.37*item.x,
        smoke:true,span:beacon?2.88:1.34,speed:beacon?.157:.29},
        beacon?0x464345:name==='county'?0xb49b89:0x675660);
    }
  }
  const pose=(points,rgba,t)=>{
    let i=0,v=3;
    for(const p of clouds){
      const t0=p.phase+p.speed*t,u=t0-Math.floor(t0);
      const w=p.smoke?p.span*(.28+u):p.span;
      const h=p.smoke?w*1.27:altitude*(1.36+.39*Math.sin(p.phase*6+t*.64));
      const offset=p.smoke?.34*Math.sin(9*u+p.phase)+u*u*2.14:(u-.5)*(gust?14:6.5);
      const x=p.x+p.dx*offset,z=p.z+p.dz*offset;
      const y=p.y+(p.smoke?u*p.span*2.92:.24*Math.sin(p.phase*9+t));
      const density=Math.sin(u*Math.PI)*(p.smoke?(p.span>2?.61:.28):alpha);
      for(let j=0;j<4;j++){
        const r=j===1||j===2?w:-w;
        points[i++]=x+p.dx*r;
        points[i++]=y+(j<2?-h:h);
        points[i++]=z+p.dz*r;
        rgba[v]=density;
        v+=4;
      }
    }
  };
  pose(positions,colors,0);
  const map=new Texture3D(cloudMask(),{colorSpace:'linear',flipY:false,mipmaps:true});
  const material=createUnlitMaterial3D({map,vertexColors:true,alphaMode:'blend',side:'double',depthWrite:false,fog:false});
  const geometry=createGeometry3D({positions,indices,uvs,colors});
  const drift=new Mesh3D(geometry,material);
  drift.name='field-drift';
  drift.castShadow=drift.receiveShadow=false;
  root.addChild(drift);
  owned.push(geometry,material,map);
  const points=geometry.getAttribute('position'),rgba=geometry.getAttribute('color');
  points.dynamic=rgba.dynamic=true;
  let time=0,last=0;
  return (dt,still)=>{
    if(still)return;
    time+=dt;
    if(time-last<1/(low?16:24)-1e-6)return;
    last=time;
    pose(points.data,rgba.data,time);
    points.touch();rgba.touch();
  };
}
