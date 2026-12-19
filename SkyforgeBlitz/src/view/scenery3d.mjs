// The sky and cloud palette are expressed in linear colour. Perspective depth
// separates painted cirrus, the island chain, the airship and the combat plane.
import {
  Mesh3D, Object3D, createCustomShader3D, createPlaneGeometry3D,
  createUnlitMaterial3D, createWater3D, disposeSubtree3D
} from '@egret/engine/world3d';
import { Cast, TAU, painted, enamel, joint, gold, gild, iron, copper } from './atelier3d.mjs';

const SKY_GLSL = `
vec4 customFragment(vec4 base, vec3 p, vec3 n, vec2 uv) {
  vec4 data = uCustom[0];
  vec2 q = (p.xy + vec2(0.0,data.w)) / data.z;
  float y = q.y + 0.058 * sin(q.x * 4.0);
  vec3 zenith = vec3(0.04,0.243,0.39);
  vec3 mist = vec3(1.32,0.53,0.218);
  vec3 low = vec3(0.49,0.167,0.146);
  if(data.y>0.5) {
    zenith = vec3(0.046,0.012,0.045);
    mist = vec3(0.925,0.155,0.034);
    low = vec3(0.105,0.014,0.034);
  }
  if(data.y>1.5) {
    zenith = vec3(0.032,0.028,0.19);
    mist = vec3(0.345,0.632,1.0);
    low = vec3(0.108,0.19,0.39);
  }
  vec3 c = mix(mist,zenith,smoothstep(0.016,0.479,y));
  c = mix(c,low,1.0-smoothstep(-0.52,-0.005,y));
  vec2 v = q - vec2(0.56,0.261);
  float d = length(v);
  float disc = 1.0-smoothstep(0.082,0.084,d);
  float shafts = 0.039 * pow(abs(cos(17.0 * v.x / max(0.001,d))), 2.0);
  c += vec3(1.0,0.58,0.179) * (3.0*disc + 0.91*exp(-d*6.5) + shafts*exp(-d*2.4));
  if (data.w < 1.0) {
    float ripple = sin(q.x * 10.0 + sin(q.x * 5.2)) * 0.024;
    float jet = q.y - ripple - sin(q.x * 3.72) * 0.077;
    float wisp = max(0.0,1.0-abs(jet - 0.44)*12.0);
    c += vec3(0.086,0.122,0.141)*wisp*wisp;
    float lower = smoothstep(0.26,0.85,-q.y);
    c = mix(c,zenith*0.25,0.88*lower);
    c += vec3(0.59,0.315,0.135) * (1.0-smoothstep(0.0,0.002,abs(d-0.122)));
  }
  return vec4(c,1.0);
}`;

const SKY_WGSL = `
fn customFragment(base: vec4f, p: vec3f, n: vec3f, uv: vec2f) -> vec4f {
  let data = material.custom[0];
  let q = (p.xy + vec2f(0.0,data.w)) / data.z;
  let y = q.y + 0.058 * sin(q.x * 4.0);
  var zenith = vec3f(0.04,0.243,0.39);
  var mist = vec3f(1.32,0.53,0.218);
  var low = vec3f(0.49,0.167,0.146);
  if(data.y>0.5) {
    zenith = vec3f(0.046,0.012,0.045);
    mist = vec3f(0.925,0.155,0.034);
    low = vec3f(0.105,0.014,0.034);
  }
  if(data.y>1.5) {
    zenith = vec3f(0.032,0.028,0.19);
    mist = vec3f(0.345,0.632,1.0);
    low = vec3f(0.108,0.19,0.39);
  }
  var c = mix(mist,zenith,smoothstep(0.016,0.479,y));
  c = mix(c,low,1.0-smoothstep(-0.52,-0.005,y));
  let v = q - vec2f(0.56,0.261);
  let d = length(v);
  let disc = 1.0-smoothstep(0.082,0.084,d);
  let shafts = 0.039 * pow(abs(cos(17.0 * v.x / max(0.001,d))), 2.0);
  c += vec3f(1.0,0.58,0.179) * (3.0*disc + 0.91*exp(-d*6.5) + shafts*exp(-d*2.4));
  if (data.w < 1.0) {
    let ripple = sin(q.x * 10.0 + sin(q.x * 5.2)) * 0.024;
    let jet = q.y - ripple - sin(q.x * 3.72) * 0.077;
    let wisp = max(0.0,1.0-abs(jet - 0.44)*12.0);
    c += vec3f(0.086,0.122,0.141)*wisp*wisp;
    let lower = smoothstep(0.26,0.85,-q.y);
    c = mix(c,zenith*0.25,0.88*lower);
    c += vec3f(0.59,0.315,0.135) * (1.0-smoothstep(0.0,0.002,abs(d-0.122)));
  }
  return vec4f(c,1.0);
}`;

const LAVA_GLSL = `
float lavaHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float lavaNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(lavaHash(i), lavaHash(i + vec2(1.0, 0.0)), f.x),
    mix(lavaHash(i + vec2(0.0, 1.0)), lavaHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
vec4 customFragment(vec4 base, vec3 p, vec3 n, vec2 uv) {
  float t = uCustom[0].x;
  vec2 q = p.xz * 0.24 + vec2(t * 0.09, -t * 0.05);
  float n1 = lavaNoise(q * 2.2);
  float n2 = lavaNoise(q * 5.6 + vec2(n1 * 1.4, t * 0.22));
  float flow = n1 * 0.58 + n2 * 0.42;
  float crust = smoothstep(0.46, 0.72, flow);
  vec3 magma = mix(vec3(2.58, 0.878, 0.108), vec3(1.29, 0.143, 0.021), smoothstep(0.15, 0.55, flow));
  vec3 rock = vec3(0.1, 0.06, 0.07);
  vec3 col = mix(magma, rock, crust * 0.85);
  return vec4(col, 1.0);
}
`;

const LAVA_WGSL = `
fn lavaHash(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}
fn lavaNoise(p: vec2f) -> f32 {
  let i = floor(p);
  var f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(lavaHash(i), lavaHash(i + vec2f(1.0, 0.0)), f.x),
    mix(lavaHash(i + vec2f(0.0, 1.0)), lavaHash(i + vec2f(1.0, 1.0)), f.x),
    f.y
  );
}
fn customFragment(base: vec4f, p: vec3f, n: vec3f, uv: vec2f) -> vec4f {
  let t = material.custom[0].x;
  let q = p.xz * 0.24 + vec2f(t * 0.09, -t * 0.05);
  let n1 = lavaNoise(q * 2.2);
  let n2 = lavaNoise(q * 5.6 + vec2f(n1 * 1.4, t * 0.22));
  let flow = n1 * 0.58 + n2 * 0.42;
  let crust = smoothstep(0.46, 0.72, flow);
  let magma = mix(vec3f(2.58, 0.878, 0.108), vec3f(1.29, 0.143, 0.021), smoothstep(0.15, 0.55, flow));
  let rock = vec3f(0.1, 0.06, 0.07);
  let col = mix(magma, rock, crust * 0.85);
  return vec4f(col, 1.0);
}
`;

function dirigible(parent) {
  const hull = joint(parent), spin = joint(hull,-3.72,0,0), b = new Cast(0.8);
  const shaft = (c,x,y,z,length,r,end=r) => b.rod(c,[x,y,z],[x+length,y,z],r,end,24);
  b.orb(0xffc983,0,0,0,3.48,1.308,1.312,0,32);
  // Crown-to-keel fabric panels and tension straps.
  for (let i=-4; i<=4; i++) {
    const x = i*0.722;
    const r = t => 1.334*Math.sqrt(1-t*t/12.2);
    shaft(i%2 ? 0xb6271c : iron,x-0.121,0,0,0.242,r(x-0.121),r(x+0.121));
    for(const s of [-1,1]) {
      const u = x+s*0.113;
      shaft(gold,u-0.032,0,0,0.064,r(u-0.032)+0.012,r(u+0.032)+0.012);
    }
  }
  shaft(iron,3.159,0,0,0.354,0.663,0.368);
  shaft(gold,3.45,0,0,0.414,0.395,0.063);
  shaft(copper,-3.761,0,0,0.66,0.193,0.54);
  for (const s of [-1,1]) {
    b.plate(0xc32616,[[-2.04,0.72*s],[-3.095,1.717*s],[-3.73,1.69*s],[-3.209,0.352*s]],0,0.175);
    b.rod(gild,[-2.04,0.72*s,0],[-3.095,1.717*s,0],0.075);
    b.rod(iron,[s*1.233,-1.984,0.312],[s*2.315,-0.203,1.015],0.047);
    b.rod(iron,[s*0.494,-1.773,0.412],[s*0.747,-0.774,1.029],0.042);
    b.box(0xa82619,-2.937,0,s*1.131,0.735,0.132,1.793);
  }
  b.plate(0x58272a,[[-1.95,-1.579],[1.943,-1.579],[1.219,-2.28],[-1.22,-2.28]],0,0.95);
  b.box(gold,0,-1.588,0,3.991,0.142,1.077);
  b.box(iron,0,-2.241,0,2.637,0.136,0.846);
  b.box(copper,0,-1.353,0,1.92,0.491,0.799);
  for(let i=-3;i<=3;i++) b.orb(0xffca68,i*0.374,-1.912,0.477,0.117,0.132,0.025,0,9);
  b.box(iron,0,-2.099,0,0.918,0.156,3.743);
  shaft(iron,-0.573,-2.073,1.845,1.112,0.223,0.291);
  shaft(gold,0.537,-2.073,1.845,0.36,0.291,0.023);
  const m = enamel();
  b.mesh(hull,m);
  const blades = new Cast();
  for(let i=0;i<3;i++) {
    const t = i*TAU/3, y=Math.sin(t), z=Math.cos(t);
    blades.rod(iron,[0,0,0],[0,y*1.21,z*1.21],0.069,0.172,7);
    blades.rod(gild,[0,y*1.21,z*1.21],[0,y*1.424,z*1.424],0.173,0.139,7);
  }
  blades.orb(gold,0,0,0,0.299);
  blades.mesh(spin,m);
  return {hull,spin};
}

// Floating observatory. The rings, aqueducts and sails share the island batch.
function observatory(batch, x, y, z, r, lava, storm) {
  const bronze = lava ? 0x6d3546 : storm ? 0x575887 : 0x86636c;
  const sun = lava ? 0xff8637 : storm ? 0x94f3ef : 0xffcd83;
  const keel = lava ? 0x963739 : storm ? 0x60538b : 0xb57868;
  const glass = lava ? 0xffb552 : storm ? 0xb1fdff : 0x76c7cb;
  const plate = (c, pts, depth=0) => batch.plate(c, pts.map(([u,v])=>[x+u*r,y+v*r]),z+depth,0.08);
  const beam = (c, u, v, w, h, a=0, depth=0) => batch.box(c,x+r*u,y+r*v,z+depth,r*w,r*h,0.08,a);
  for (let i=0; i<40; i++) {
    const a = TAU*i/40;
    const u = Math.cos(a), v = Math.sin(a);
    beam(bronze,u,v,0.168,0.075,a+Math.PI/2);
    if (i%5!==4) beam(sun,u*0.904,v*0.904,0.15,0.022,a+Math.PI/2,0.07);
    if (i%2===0) beam(i%10===0?sun:bronze,u*1.085,v*1.085,i%10===0?0.26:0.093,0.069,a);
  }
  for (const side of [-1,1]) {
    beam(keel,side*0.58,-0.69,0.125,0.87,side*-0.23,0.13);
    beam(sun,side*0.68,-0.33,0.174,0.054,0,0.21);
    beam(bronze,side*0.68,-0.29,0.03,0.4,0,0.14);
    for (let i=0;i<3;i++) {
      const u=side*(1.09+i*0.17);
      const length=0.61-i*0.127;
      beam(keel,u,-1.03-length/2,0.09,length,0,0.12);
      beam(sun,u,-1.04-length,0.08,0.08,Math.PI/4,0.16);
    }
  }
  beam(bronze,0,-1,2.97,0.115,0,0.17);
  beam(sun,0,-0.943,3.05,0.024,0,0.22);
  plate(glass,[[0,0.66],[-0.267,0],[0,-0.53],[0.267,0]],0.37);
  plate(sun,[[0,0.66],[-0.267,0],[0,0.047]],0.41);
  plate(bronze,[[0,0.047],[-0.267,0],[0,-0.53]],0.41);
  beam(sun,0,0,1.142,0.019,0,0.44);
}

function archipelago(parent,showcase,lava,storm) {
  const land = new Cast(0.48), fog = new Cast(0.46);
  let seed=37;
  const random = () => (seed = seed * 16807 % 2147483647)/2147483647;
  // The battlements deliberately use less contrast with each plane of depth.
  function isle(x,y,z,r,far) {
    const stone = lava ? [0x893336,0x77343b,0x9c3934] : storm ?
      [0x4f487b,0x676496,0x596a98] : far ?
      [0xc57c6b,0xb07972,0xd18a6b] : [0x8a626a,0x936969,0xa9746a];
    const roof = lava ? 0x73313d : far?0x9c736e:0x5e7272;
    const cap = lava ? 0xbd5138 : storm?0x7ce8ff:far?0xf5a05a:0xc69154;
    for(let i=-4; i<=4; i++) {
      const u=i/4, d=(1.147-u*u*0.631)*r;
      const X=x+u*r, Y=y+random()*r*0.119, Z=z+random()*r*0.41;
      land.rod(stone[Math.floor(random()*3)],[X-u*r*0.362,Y-d*(1.216+random()),Z],[X,Y,Z],0.024*r,0.365*r,9);
      land.orb(cap,X,Y,Z,r*0.324,r*0.119,r*0.239);
      if (i%2===0) {
        land.orb(lava?roof:far?0xaa735c:0x516c4b,X,Y+r*0.09,Z,r*0.179,r*0.24,r*0.19);
        land.rod(stone[0],[X,Y-d*1.62,Z],[X,Y-d*1.91,Z],0.081*r,0.004*r,6);
      }
    }
    if (!showcase && !far && (x < -23 || Math.abs(x)<10)) {
      observatory(land,x,y+r*1.21,z+r*0.58,r*1.06,lava,storm);
      return;
    }
    for(let j=-1; j<=1; j++) {
      const X=x+j*r*0.506, h=r*(j===0?1.016:0.347+random()*0.37);
      const from = y+h, radius = (j===0?0.304:0.189)*r;
      land.rod(lava?stone[1]:0xe5ac79,[X,y,z],[X,from,z],radius,radius*0.87,10);
      land.rod(roof,[X,from,z],[X,from+radius*1.49,z],radius*1.231,lava?radius:0.008,10);
      land.rod(stone[1],[X,from-0.111*r,z],[X,from,z],radius,radius,10);
      for(const s of [-1,1]) land.box(lava?0xff6e1b:roof,X+s*radius*0.37,from-radius*0.786,z+radius*0.914,r*0.065,r*0.153,0.028);
      if(!j) {
        land.rod(roof,[X,from,z],[X,from+r*0.998,z],r*0.028);
        land.plate(0xe04124,[[X,from+r*0.983],[X-r*0.531,from+r*0.898],[X,from+r*0.773]],z,0.034);
      }
    }
  }
  const specs = showcase ?
    [[-3,-6,-18,2.07],[8.92,-5.248,-15,1.553],[11.1,-3.791,-19,0.698],[-0.61,-4.596,-28,0.821]] :
    [[-31,5.453,-26,4.553],[-9,1.506,-32,2.746],[19,1.18,-29,1.702],[34,8.665,-23,3.678],[9,1.106,-19,1.165]];
  for(const [x,y,z,r] of specs) isle(x,y,z,r,false);
  for(let i=-5;i<=5;i++) {
    const x=i*7.289;
    isle(x,(showcase ? -11.511 : -7.688)+Math.cos(i*2)*2.858,-40,1.2+random()*2.936,true);
  }
  if (!showcase) {
    // Low, mist-lit viaduct spans give the islands a sense of distance.
    const sienna = lava ? 0x8c3240 : storm ? 0x67629a : 0xc8826a;
    for (const s of [-1,1]) for(let i=0;i<6;i++) {
      const x = s*(8+i*4.43), y=-3.01-i*0.13, z=-38;
      land.box(sienna,x,y,z,4.69,0.43,0.33,-s*0.03);
      land.box(sienna,x,y-3.64,z,0.51,7.2,0.3);
      for (const side of [-1,1]) land.box(sienna,x+side*0.79,y-1.06,z,2.21,0.48,0.32,side*0.83);
    }
  }
  land.mesh(parent,painted());

  // Layered, sunlit cumulus banks. A shared gradient keeps each bank cohesive.
  const light = lava?[0.971,0.174,0.029]:storm?[0.249,0.382,0.712]:[1.95,0.949,0.361];
  const dark = lava?[0.096,0.019,0.038]:storm?[0.091,0.123,0.256]:[0.404,0.165,0.215];
  function cloud(x,y,z,r,layer) {
    const k=fog.rgb.length;
    fog.orb(0xffffff,x,y,z,r,r*(0.236+0.31*random()),r*0.585,0,18);
    for(let i=k; i<fog.rgb.length; i+=3) {
      const t=Math.min(1,Math.max(0,0.582+fog.n[i+1]*0.467+fog.n[i]*0.184-layer*0.09));
      for(let j=0;j<3;j++) fog.rgb[i+j]=dark[j]+(light[j]-dark[j])*t*t;
    }
  }
  for(let layer=0;layer<3;layer++) for(let i=-10;i<=10;i++) {
    const z=[-45,-34,-14][layer], scale=showcase?0.546:1;
    const x = i*4.04*scale;
    const y = (showcase?z*0.111:-1.81)+scale*(-3.686-layer*6.621+Math.sin(i*0.62)*3.353);
    cloud(x,y,z,(3.496+random()*4.12)*scale,layer);
    cloud(x+2*scale,y+1.597*scale,z+1.934,scale*(1.233+random()*3.387),layer);
  }
  for(let i=0;i<18;i++) {
    const x = random()*96-48, y = random()*11+(showcase?0:7.392);
    fog.orb(lava?0x9a4434:storm?0x7874af:0xffc483,x,y,-42,random()*4.763+0.842,0.03+random()*0.124,0.174,0.016);
  }
  return fog.mesh(parent,painted());
}
export function createArenaScenery3D(scene,theme,showcase=false) {
  const root = new Object3D();
  root.name = 'SkyforgeBackdrop3D';
  scene.addChild(root);
  const lava = theme.liquidKind==='lava', storm = theme.liquidKind==='storm_sea';
  const mat = createUnlitMaterial3D({ color:0xffffff, fog:false, depthWrite:false });
  mat.shader = createCustomShader3D({
    key:'skyforge-sunset-v4', glsl:SKY_GLSL, wgsl:SKY_WGSL,
    uniforms:[0,lava?1:storm?2:0,showcase?33.3:57.5,showcase?5.4:0]
  });
  const sky = new Mesh3D(createPlaneGeometry3D({width:360,height:172}),mat);
  sky.setPosition(0,0,-48);
  root.addChild(sky);
  const clouds = archipelago(root,showcase,lava,storm);
  const ship = lava ? null : dirigible(root);

  let water = null;
  let lavaShader = null;

  if (theme.liquidKind === 'lava') {
    const lavaMat = createUnlitMaterial3D({ color: 0xffffff });
    lavaShader = createCustomShader3D({
      key: 'skyforge-molten-lava-sea-v1',
      glsl: LAVA_GLSL,
      wgsl: LAVA_WGSL,
      uniforms: [0, 0, 0, 0]
    });
    lavaMat.shader = lavaShader;
    const lavaPlane = new Mesh3D(createPlaneGeometry3D({ width: 130, height: 64 }), lavaMat);
    lavaPlane.setRotation(-Math.PI / 2, 0, 0);
    lavaPlane.setPosition(0, -8.85, -8);
    root.addChild(lavaPlane);
  } else if (theme.liquidKind === 'storm_sea') {
    water = createWater3D({
      width: 130,
      depth: 64,
      color: 0x164a84,
      deepColor: 0x091d3a,
      waveHeight: 0.26,
      waveSpeed: 1.15
    });
    water.setPosition(0, -8.9, -8);
    root.addChild(water);
  }

  return {
    root,
    update(dt,t,wind=0,aspect=1.78) {
      if (lavaShader) lavaShader.uniforms[0] = t;
      water?.update?.(dt);
      clouds.setPosition(Math.sin(t*0.073)*1.683,0,0);
      if (ship) {
        const portrait = showcase && aspect<1;
        const size = portrait ? 0.229 : showcase ? 0.428 : 1.265;
        const x = portrait ? 1.461 : showcase ? 0.067 : 7.871;
        const y = portrait ? 3.645 : showcase ? 2.513 : 11.228;
        ship.hull.setPosition(x+Math.sin(t*0.157)*size*0.511,y+Math.sin(t*0.89)*0.17*size,showcase?-9.753:-13);
        ship.hull.setScale(size,size,size);
        ship.hull.setRotation(0.114,-0.32,0.104+Math.sin(t*0.79)*0.036);
        ship.spin.setRotation((4+Math.abs(wind)*2.8)*t,0,0);
      }
    },
    dispose() {
      disposeSubtree3D(root);
    }
  };
}
